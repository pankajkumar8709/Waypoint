/**
 * Pure state transitions for Waypoint. Every function takes the current PersistedState and returns the next one
 * (optionally with a result). No React, no side effects, no Date.now(): the provider computes results from the
 * latest state OUTSIDE React updaters, so StrictMode double-invocation cannot corrupt anything.
 */
import {
  DEMO_PERSONAS,
  DEPARTMENTS_META,
  createDefaultConsent,
} from '../data/seedData';
import {
  ALL_PASSPORT_FIELDS,
  buildHandoverNote,
  getStaffCaseView,
} from '../engine/careTeam';
import {
  bookSlotInRoster,
  buildBackfillOffer,
  createBookingReference,
  evaluateBridgeCheckIn,
  findEarliestMatchingSlot,
  selectBestStudentForBackfill,
} from '../engine/scheduler';
import { buildTemplatePassportSummary, evaluateTriage } from '../engine/triage';
import {
  AuditEntry,
  BackfillOffer,
  CaseClosureOutcome,
  CaseInvolvement,
  CaseTask,
  CheckInFeeling,
  ConsentBasis,
  DepartmentConsent,
  DepartmentId,
  MessageItem,
  PassportField,
  QuizAnswers,
  Referral,
  StaffAlert,
  StaffUser,
  StudentCase,
  TimelineEvent,
  UrgencyTier,
} from '../types/waypoint';
import {
  dayLabelForAdvance,
  findSlot,
  firstName,
  friendlyDate,
  isSlotBookableFor,
  makeId,
  ms,
  releaseIfOwned,
  shiftDays,
  shiftHours,
} from './helpers';
import { PersistedState } from './state';

/* ---------- shared types ---------- */

export interface ActionResult {
  ok: boolean;
  message: string;
}
export interface Out<T> {
  state: PersistedState;
  result: T;
}
export interface BackfillHighlight {
  id: string;
  freedSlotLabel: string;
  counsellorName: string;
  freedBy: string;
  offeredTo: string;
  beforeLabel: string;
  afterLabel: string;
}

const fail = (state: PersistedState, message: string): Out<ActionResult> => ({
  state,
  result: { ok: false, message },
});
const ok = (state: PersistedState, message: string): Out<ActionResult> => ({
  state,
  result: { ok: true, message },
});

/* ---------- small builders ---------- */

export function teamName(id: DepartmentId): string {
  return DEPARTMENTS_META.find((d) => d.id === id)?.name ?? id;
}
export function teamShort(id: DepartmentId): string {
  return DEPARTMENTS_META.find((d) => d.id === id)?.shortName ?? id;
}

export function getActiveStaff(s: PersistedState): StaffUser | undefined {
  return s.staffUsers.find((u) => u.id === s.activeStaffId);
}

function updateCase(s: PersistedState, id: string, fn: (c: StudentCase) => StudentCase): PersistedState {
  return { ...s, cases: s.cases.map((c) => (c.id === id ? fn(c) : c)) };
}

function mkAudit(
  s: PersistedState,
  actor: string,
  action: string,
  details: string,
  reason?: string,
  suffix = ''
): AuditEntry {
  return { id: makeId(`aud${suffix}`, s.simulatedNow), timestamp: s.simulatedNow, actor, action, details, ...(reason ? { reason } : {}) };
}

function mkEvent(s: PersistedState, e: Omit<TimelineEvent, 'id' | 'timestamp'>): TimelineEvent {
  return { id: makeId('tl', s.simulatedNow), timestamp: s.simulatedNow, ...e };
}

/** Timeline is chronological (oldest first), matching the seed data. */
function withEvent(c: StudentCase, ev: TimelineEvent): StudentCase {
  return { ...c, timeline: [...c.timeline, ev] };
}

function mkMessage(
  s: PersistedState,
  studentId: string,
  channel: MessageItem['channel'],
  title: string,
  body: string,
  actionType?: MessageItem['actionType']
): MessageItem {
  return {
    id: makeId('msg', s.simulatedNow),
    studentId,
    channel,
    title,
    body,
    sentAt: s.simulatedNow,
    read: false,
    ...(actionType ? { actionType } : {}),
  };
}

/** Consent starts OFF for everyone. Students opt in, team by team. */
export function createOptInConsent(): Record<DepartmentId, DepartmentConsent> {
  const base = createDefaultConsent('counselling', []);
  (Object.keys(base) as DepartmentId[]).forEach((k) => {
    base[k] = { enabled: false, sharedFields: ['summary', 'topics'] };
  });
  return base;
}

function defaultStaffNameFor(s: PersistedState, team: DepartmentId): string {
  return s.staffUsers.find((u) => u.team === team)?.name ?? 'Awaiting assignment';
}

/**
 * Make sure `team` is on the case without disturbing anyone else.
 * - Never reactivates a 'declined' involvement and never demotes an existing lead (only transferLead moves the lead).
 * - If the team is already involved it is left as is (unless the case has no lead at all, then it becomes lead).
 * - If it is not involved it joins as the lead when the case has none, otherwise as an 'invited' contributing team.
 */
export function ensureLead(
  s: PersistedState,
  involvements: CaseInvolvement[],
  team: DepartmentId
): CaseInvolvement[] {
  const hasLead = involvements.some((i) => i.role === 'lead' && i.status !== 'declined');
  const existing = involvements.find((i) => i.team === team);
  if (existing) {
    if (hasLead || existing.status === 'declined') return involvements;
    return involvements.map((i) =>
      i.team === team ? { ...i, role: 'lead' as const, status: i.status === 'invited' ? ('active' as const) : i.status } : i
    );
  }
  return [
    ...involvements,
    {
      team,
      role: hasLead ? ('contributing' as const) : ('lead' as const),
      status: hasLead ? ('invited' as const) : ('active' as const),
      staffName: defaultStaffNameFor(s, team),
      joinedAt: s.simulatedNow,
    },
  ];
}

/** The lead team's staff, or someone holding a live emergency grant on this case. */
export function isLeadStaffOrEmergency(c: StudentCase, staff: StaffUser, now: string): boolean {
  const lead = c.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  if (lead && lead.team === staff.team) return true;
  return c.emergencyAccess.some((g) => g.staffId === staff.id && ms(g.expiresIso) > ms(now));
}

/** Teams that run the duty desk and may act on alerts for any student. */
const DUTY_TEAMS: DepartmentId[] = ['counselling', 'health'];

/** Alerts and same-day confirmations: lead team staff or duty-desk staff. */
export function canActOnAlerts(c: StudentCase | undefined, staff: StaffUser): boolean {
  if (DUTY_TEAMS.includes(staff.team)) return true;
  const lead = c?.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  return !!lead && lead.team === staff.team;
}

/** Who may read the audit trail: the lead team's staff or a live emergency grant holder. */
export function canViewAudit(c: StudentCase | undefined, staff: StaffUser | undefined, now: string): boolean {
  return !!c && !!staff && isLeadStaffOrEmergency(c, staff, now);
}
/** Can this staff member write to this case? Active involvement or a live emergency grant. */
export function canStaffWrite(c: StudentCase, staff: StaffUser, now: string): boolean {
  if (c.involvements.some((i) => i.team === staff.team && i.status === 'active')) return true;
  return c.emergencyAccess.some((g) => g.staffId === staff.id && ms(g.expiresIso) > ms(now));
}

/* ============================================================
   Staff identity
   ============================================================ */

export function setActiveStaffId(s: PersistedState, id: string): PersistedState {
  if (!s.staffUsers.some((u) => u.id === id) || id === s.activeStaffId) return s;
  return { ...s, activeStaffId: id };
}

/* ============================================================
   Referrals
   ============================================================ */

export interface CreateReferralInput {
  caseId: string;
  toTeam: DepartmentId;
  reason: string;
  consentBasis: ConsentBasis;
  handoverNoteOverride?: string;
}

export function createReferral(s: PersistedState, input: CreateReferralInput): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === input.caseId);
  if (!c) return fail(s, 'That case could not be found.');
  const { toTeam, consentBasis } = input;
  const reason = input.reason.trim();
  const fromTeam = staff.team;

  if (toTeam === fromTeam) return fail(s, `You are already on ${teamName(toTeam)}. Pick a different team to refer to.`);
  if (c.status === 'resolved') return fail(s, 'This case is closed. Reopen support before referring.');
  if (!canStaffWrite(c, staff, s.simulatedNow)) {
    return fail(s, `${teamShort(fromTeam)} is not currently involved in this case, so you cannot refer on from it.`);
  }
  const existing = c.involvements.find((i) => i.team === toTeam);
  if (existing && (existing.status === 'invited' || existing.status === 'active')) {
    return fail(s, `${teamName(toTeam)} is already ${existing.status === 'invited' ? 'invited to' : 'working on'} this case.`);
  }
  if (s.referrals.some((r) => r.caseId === c.id && r.toTeam === toTeam && r.status === 'pending')) {
    return fail(s, `A referral to ${teamName(toTeam)} is already waiting for a reply.`);
  }

  if (consentBasis === 'student_consent' && !c.consentByDepartment[toTeam]?.enabled) {
    return fail(
      s,
      `${firstName(c)} has not chosen to share with ${teamName(toTeam)} yet. Please ask ${firstName(
        c
      )} first, and once they turn it on in their Passport you can send the referral. We only pass things on with their say-so.`
    );
  }
  if (consentBasis === 'student_consent') {
    const fields = c.consentByDepartment[toTeam]?.sharedFields ?? [];
    if (!fields.includes('summary') && !fields.includes('topics')) {
      return fail(
        s,
        `${firstName(c)} has not chosen to share their summary or topics with ${teamName(toTeam)}, so a handover note cannot be passed on. Ask ${firstName(c)} to turn one of those on in their Passport first.`
      );
    }
  }
  if ((consentBasis === 'necessary' || consentBasis === 'emergency') && reason.length === 0) {
    return fail(
      s,
      `Please write why this referral goes ahead without ${firstName(c)}'s opt-in. It is recorded in their audit trail.`
    );
  }

  const handoverNote = input.handoverNoteOverride?.trim()
    ? input.handoverNoteOverride.trim()
    : buildHandoverNote(c, fromTeam, toTeam, consentBasis);
  // Emergency-basis referrals carry the same prefix as emergency access log notes so the UI can mark them.
  const finalReason =
    consentBasis === 'emergency'
      ? `Emergency access: ${reason.replace(/^Emergency access:\s*/i, '')}`
      : reason || 'Support requested with the student’s agreement';

  const referral: Referral = {
    id: makeId('ref', s.simulatedNow),
    caseId: c.id,
    fromTeam,
    toTeam,
    fromStaffName: staff.name,
    createdAt: s.simulatedNow,
    reason: finalReason,
    handoverNote,
    consentBasis,
    status: 'pending',
  };

  const basisText =
    consentBasis === 'student_consent'
      ? 'Student consent in place'
      : consentBasis === 'necessary'
      ? 'Shared without opt-in: necessary for the student’s support'
      : 'Shared without opt-in: emergency';

  const involvement: CaseInvolvement = {
    team: toTeam,
    role: 'contributing',
    status: 'invited',
    staffName: defaultStaffNameFor(s, toTeam),
    joinedAt: s.simulatedNow,
  };

  const event = mkEvent(s, {
    team: fromTeam,
    actorName: staff.name,
    kind: 'referral',
    title: `${teamShort(fromTeam)} asked ${teamShort(toTeam)} to help`,
    detail: finalReason,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(
    s,
    staff.name,
    `Referral to ${teamName(toTeam)} (${basisText})`,
    `Handover note sent so ${firstName(c)} does not have to retell their story.`,
    finalReason,
    '-ref'
  );
  const basisForStudent =
    consentBasis === 'student_consent'
      ? `You chose to share with ${teamName(toTeam)}, so we are passing on a short handover note.`
      : consentBasis === 'necessary'
      ? `We are passing on a short handover note without waiting for your opt-in, because ${teamShort(fromTeam)} judged it necessary for your support: "${finalReason}".`
      : `We are passing on a short handover note without your opt-in because of an emergency: "${finalReason}".`;
  const msg = mkMessage(
    s,
    c.id,
    'app',
    `${teamShort(toTeam)} has been asked to help`,
    `${teamName(toTeam)} has been asked to support you. ${basisForStudent} You do not need to repeat your story. If you have questions about this, you can ask ${teamShort(fromTeam)} at any time. You can see who has access in your Passport.`
  );

  const next = updateCase(s, c.id, (cc) => ({
    ...withEvent(cc, event),
    involvements: [...cc.involvements.filter((i) => i.team !== toTeam), involvement],
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return {
    state: { ...next, referrals: [referral, ...s.referrals], messages: [msg, ...s.messages] },
    result: { ok: true, message: `Referral sent to ${teamName(toTeam)}. ${firstName(c)} has been told.` },
  };
}

export function respondToReferral(
  s: PersistedState,
  referralId: string,
  decision: 'accept' | 'decline',
  declineReason?: string
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const ref = s.referrals.find((r) => r.id === referralId);
  if (!ref) return fail(s, 'That referral could not be found.');
  if (ref.status === 'withdrawn') {
    return fail(s, 'This referral was withdrawn, so there is nothing to answer. The student has stopped sharing or the case was closed.');
  }
  if (ref.status !== 'pending') return fail(s, 'This referral has already been answered.');
  if (staff.team !== ref.toTeam) {
    return fail(s, `Only ${teamName(ref.toTeam)} staff can answer this referral. You are acting as ${teamShort(staff.team)}.`);
  }
  const c = s.cases.find((x) => x.id === ref.caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (c.status === 'resolved') return fail(s, 'This case has been closed, so the referral can no longer be answered. The lead team can reopen it first.');
  const now = s.simulatedNow;

  if (decision === 'decline') {
    const why = (declineReason ?? '').trim();
    if (!why) return fail(s, 'Please say briefly why you are declining so the referring team can try another route.');
    const event = mkEvent(s, {
      team: staff.team,
      actorName: staff.name,
      kind: 'referral_declined',
      title: `${teamShort(staff.team)} could not take this referral`,
      detail: why,
      sensitivity: 'shared',
      studentVisible: true,
    });
    const audit = mkAudit(s, staff.name, `Declined referral from ${teamName(ref.fromTeam)}`, `Reason recorded.`, why, '-refdec');
    const msg = mkMessage(
      s,
      c.id,
      'app',
      `${teamShort(ref.toTeam)} is not the right fit just now`,
      `${teamName(ref.toTeam)} could not take this on. ${teamShort(ref.fromTeam)} is still with you and will look at other options. You do not need to do anything.`
    );
    const next = updateCase(s, c.id, (cc) => ({
      ...withEvent(cc, event),
      involvements: cc.involvements.map((i) => (i.team === ref.toTeam ? { ...i, status: 'declined' as const, declinedBy: 'team' as const } : i)),
      auditTrail: [audit, ...cc.auditTrail],
    }));
    return {
      state: {
        ...next,
        referrals: s.referrals.map((r) =>
          r.id === ref.id
            ? { ...r, status: 'declined' as const, respondedAt: now, respondedByName: staff.name, declineReason: why }
            : r
        ),
        messages: [msg, ...s.messages],
      },
      result: { ok: true, message: 'Referral declined. The referring team has been told why.' },
    };
  }

  const task: CaseTask = {
    id: makeId('task', now),
    caseId: c.id,
    team: staff.team,
    title: `First contact with ${c.name}`,
    ownerName: staff.name,
    createdAt: now,
    dueIso: shiftDays(now, 2),
    status: 'open',
  };
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'referral_accepted',
    title: `${teamShort(staff.team)} accepted and is on it`,
    detail: `${staff.name} will make first contact.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, staff.name, `Accepted referral from ${teamName(ref.fromTeam)}`, 'Read the handover note; no need to ask the student to repeat themselves.', undefined, '-refacc');
  const msg = mkMessage(
    s,
    c.id,
    'app',
    `${teamShort(ref.toTeam)} is now helping`,
    `${staff.name} from ${teamName(ref.toTeam)} has taken this on and will be in touch soon. They have already read the handover note, so you will not need to explain everything again.`
  );
  const next = updateCase(s, c.id, (cc) => ({
    ...withEvent(cc, event),
    involvements: cc.involvements.map((i) =>
      i.team === ref.toTeam ? { ...i, status: 'active' as const, staffName: staff.name } : i
    ),
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return {
    state: {
      ...next,
      referrals: s.referrals.map((r) =>
        r.id === ref.id ? { ...r, status: 'accepted' as const, respondedAt: now, respondedByName: staff.name } : r
      ),
      tasks: [task, ...s.tasks],
      messages: [msg, ...s.messages],
    },
    result: { ok: true, message: `Accepted. A first-contact task is due ${friendlyDate(task.dueIso)}.` },
  };
}

/* ============================================================
   Timeline, outreach, tasks, next actions
   ============================================================ */

export function addTimelineNote(
  s: PersistedState,
  caseId: string,
  text: string,
  sensitivity: 'shared' | 'restricted',
  studentVisible: boolean
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  const body = text.trim();
  if (!body) return fail(s, 'Write something first.');
  if (!canStaffWrite(c, staff, s.simulatedNow)) return fail(s, `${teamShort(staff.team)} is not involved in this case.`);
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'note',
    title: sensitivity === 'restricted' ? `Private note (${teamShort(staff.team)} only)` : `Note from ${teamShort(staff.team)}`,
    detail: body,
    sensitivity,
    studentVisible: sensitivity === 'restricted' ? false : studentVisible,
  });
  return ok(updateCase(s, caseId, (cc) => withEvent(cc, event)), sensitivity === 'restricted' ? 'Private note saved.' : 'Note added to the shared timeline.');
}

export function logOutreach(s: PersistedState, caseId: string, channel: string, text: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (!canStaffWrite(c, staff, s.simulatedNow)) return fail(s, `${teamShort(staff.team)} is not involved in this case.`);
  const body = text.trim();
  if (!body) return fail(s, 'Say what happened so others do not repeat the contact.');
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'outreach',
    title: `${teamShort(staff.team)} contacted ${firstName(c)} (${channel})`,
    detail: body,
    sensitivity: 'shared',
    studentVisible: true,
  });
  return ok(updateCase(s, caseId, (cc) => withEvent(cc, event)), 'Outreach logged for every involved team.');
}

export interface AddTaskInput {
  caseId: string;
  title: string;
  dueIso: string;
  ownerName?: string;
}

export function addTask(s: PersistedState, input: AddTaskInput): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === input.caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (!canStaffWrite(c, staff, s.simulatedNow)) return fail(s, `${teamShort(staff.team)} is not involved in this case.`);
  if (!input.title.trim()) return fail(s, 'Give the task a short title.');
  const task: CaseTask = {
    id: makeId('task', s.simulatedNow),
    caseId: c.id,
    team: staff.team,
    title: input.title.trim(),
    ownerName: input.ownerName?.trim() || staff.name,
    createdAt: s.simulatedNow,
    dueIso: input.dueIso,
    status: 'open',
  };
  return ok({ ...s, tasks: [task, ...s.tasks] }, 'Task added.');
}

export function completeTask(s: PersistedState, taskId: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const t = s.tasks.find((x) => x.id === taskId);
  if (!t) return fail(s, 'That task could not be found.');
  if (t.status === 'done') return fail(s, 'That task is already done.');
  if (t.team !== staff.team) return fail(s, `This task belongs to ${teamShort(t.team)}.`);
  const c = s.cases.find((x) => x.id === t.caseId);
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'action',
    title: `Done: ${t.title}`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const next: PersistedState = {
    ...s,
    tasks: s.tasks.map((x) => (x.id === taskId ? { ...x, status: 'done' as const, completedAt: s.simulatedNow } : x)),
  };
  return ok(c ? updateCase(next, c.id, (cc) => withEvent(cc, event)) : next, 'Task completed.');
}

export function setInvolvementNextAction(
  s: PersistedState,
  caseId: string,
  team: DepartmentId,
  nextAction: string,
  dueIso: string
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (staff.team !== team) return fail(s, `You can only set the next step for your own team (${teamShort(staff.team)}).`);
  if (!c.involvements.some((i) => i.team === team)) return fail(s, `${teamShort(team)} is not involved in this case.`);
  return ok(
    updateCase(s, caseId, (cc) => ({
      ...cc,
      involvements: cc.involvements.map((i) =>
        i.team === team ? { ...i, nextAction: nextAction.trim(), nextActionDueIso: dueIso } : i
      ),
    })),
    'Next step saved.'
  );
}

/* ============================================================
   Emergency access, closure, lead transfer
   ============================================================ */

/** Emergency grants one staff member may open on one case per simulated day. */
export const MAX_EMERGENCY_GRANTS_PER_DAY = 2;

export function requestEmergencyAccess(s: PersistedState, caseId: string, reason: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  const why = reason.trim();
  if (why.length < 10) return fail(s, 'Please give a clear reason (at least 10 characters). The student will see it.');
  const now = s.simulatedNow;
  const today = now.slice(0, 10);
  const grantsToday = c.emergencyAccess.filter((g) => g.staffId === staff.id && g.grantedAt.slice(0, 10) === today).length;
  if (grantsToday >= MAX_EMERGENCY_GRANTS_PER_DAY) {
    return fail(
      s,
      `You have already used emergency access on this case ${MAX_EMERGENCY_GRANTS_PER_DAY} times today. Please ask the lead team to share what you need, or try again tomorrow.`
    );
  }
  const expires = shiftHours(now, 4);
  const grant = {
    id: makeId('ema', now),
    staffId: staff.id,
    team: staff.team,
    staffName: staff.name,
    reason: why,
    grantedAt: now,
    expiresIso: expires,
  };
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'access',
    title: `Emergency access used by ${staff.name} (${teamShort(staff.team)})`,
    detail: `${why}. Expires in 4 hours.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, staff.name, 'Emergency access granted (4 hours)', `Opened all Passport fields for ${teamName(staff.team)}.`, why, '-ema');
  const msg = mkMessage(
    s,
    c.id,
    'app',
    'A staff member opened your record in an emergency',
    `${staff.name} (${teamName(staff.team)}) used emergency access because: "${why}". It ends automatically after 4 hours, and you can see it in your care-team timeline.`
  );
  const next = updateCase(s, caseId, (cc) => ({
    ...withEvent(cc, event),
    emergencyAccess: [grant, ...cc.emergencyAccess],
    departmentAccessLog: [
      {
        id: makeId('acc', now),
        timestamp: now,
        departmentId: staff.team,
        staffName: staff.name,
        viewedFields: [...ALL_PASSPORT_FIELDS],
        note: `Emergency access: ${why}`,
      },
      ...cc.departmentAccessLog,
    ],
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return {
    state: { ...next, messages: [msg, ...s.messages] },
    result: { ok: true, message: 'Emergency access granted for 4 hours. It is logged and the student has been told.' },
  };
}

export function closeCase(
  s: PersistedState,
  caseId: string,
  outcome: CaseClosureOutcome,
  reason: string,
  followUpDueIso?: string
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (c.status === 'resolved') return fail(s, 'This case is already closed.');
  const lead = c.involvements.find((i) => i.role === 'lead');
  if (!lead || lead.team !== staff.team) {
    return fail(
      s,
      `Only the lead team (${lead ? teamShort(lead.team) : 'none set'}) can close this case. Ask them, or have the lead transferred to you first.`
    );
  }
  const why = reason.trim();
  if (!why) return fail(s, 'Please say why the case is being closed.');
  const now = s.simulatedNow;
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'closure',
    title: 'Case closed',
    detail: followUpDueIso ? `${why} Follow-up planned for ${friendlyDate(followUpDueIso)}.` : why,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, staff.name, `Case closed (${outcome})`, `Closed by lead team ${teamName(staff.team)}.`, why, '-close');
  const msg = mkMessage(
    s,
    c.id,
    'app',
    'Your support case has been wrapped up',
    `Your care team has closed this case. ${
      followUpDueIso ? `Someone will check in with you around ${friendlyDate(followUpDueIso)}. ` : ''
    }You can start a new check-in whenever you need.`
  );
  const openTasks = s.tasks.filter((t) => t.caseId === caseId && t.status === 'open');
  const pendingRefs = s.referrals.filter((r) => r.caseId === caseId && r.status === 'pending');
  const extraEvents: TimelineEvent[] = [];
  if (pendingRefs.length > 0) {
    extraEvents.push(
      mkEvent(s, {
        team: staff.team,
        actorName: staff.name,
        kind: 'action',
        title: pendingRefs.length === 1 ? 'Withdrew a waiting referral because the case closed' : `Withdrew ${pendingRefs.length} waiting referrals because the case closed`,
        detail: pendingRefs.map((r) => `To ${teamShort(r.toTeam)}`).join(', '),
        sensitivity: 'shared',
        studentVisible: true,
      })
    );
  }
  if (openTasks.length > 0) {
    extraEvents.push(
      mkEvent(s, {
        team: staff.team,
        actorName: staff.name,
        kind: 'action',
        title: openTasks.length === 1 ? 'Closed 1 open task because the case closed' : `Closed ${openTasks.length} open tasks because the case closed`,
        detail: openTasks.map((t) => t.title).join('; '),
        sensitivity: 'shared',
        studentVisible: false,
      })
    );
  }
  const next = updateCase(s, caseId, (cc) => ({
    ...cc,
    timeline: [...cc.timeline, event, ...extraEvents],
    status: 'resolved',
    closure: { outcome, reason: why, closedAt: now, closedByName: staff.name, ...(followUpDueIso ? { followUpDueIso } : {}) },
    involvements: cc.involvements.map((i) =>
      i.status === 'active'
        ? { ...i, status: 'completed' as const }
        : i.status === 'invited'
        ? { ...i, status: 'declined' as const, declinedBy: 'team' as const }
        : i
    ),
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return {
    state: {
      ...next,
      referrals: s.referrals.map((r) =>
        r.caseId === caseId && r.status === 'pending'
          ? { ...r, status: 'withdrawn' as const, respondedAt: now, respondedByName: staff.name }
          : r
      ),
      tasks: s.tasks.map((t) =>
        t.caseId === caseId && t.status === 'open' ? { ...t, status: 'done' as const, completedAt: now } : t
      ),
      messages: [msg, ...s.messages],
    },
    result: { ok: true, message: 'Case closed.' },
  };
}

/** Brings completed teams back and picks a sensible status. Shared by reopenCase and a new check-in on a closed case. */
function reopenFields(c: StudentCase): Pick<StudentCase, 'status' | 'involvements'> {
  const status: StudentCase['status'] = c.booking
    ? 'booked'
    : c.urgency === 'safety'
    ? 'immediate_care'
    : c.suggestedSlot
    ? 'suggested_slot'
    : 'self_guided';
  return {
    status,
    involvements: c.involvements.map((i) => (i.status === 'completed' ? { ...i, status: 'active' as const } : i)),
  };
}

function withoutClosure(c: StudentCase): StudentCase {
  const { closure: _closure, ...rest } = c;
  return rest;
}

export function reopenCase(s: PersistedState, caseId: string, reason: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  if (c.status !== 'resolved') return fail(s, 'This case is already open.');
  const lead = c.involvements.find((i) => i.role === 'lead');
  if (!lead || lead.team !== staff.team) {
    return fail(s, `Only the lead team (${lead ? teamShort(lead.team) : 'none set'}) can reopen this case.`);
  }
  const why = reason.trim();
  if (!why) return fail(s, 'Please say why the case is being reopened.');
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'action',
    title: 'Case reopened',
    detail: why,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, staff.name, 'Case reopened', `Reopened by lead team ${teamName(staff.team)}.`, why, '-reopen');
  const msg = mkMessage(
    s,
    c.id,
    'app',
    'Your support case is open again',
    `${teamName(staff.team)} has reopened your case so you can keep getting support. You do not need to repeat your story.`
  );
  const next = updateCase(s, caseId, (cc) => ({
    ...withEvent(withoutClosure(cc), event),
    ...reopenFields(cc),
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return { state: { ...next, messages: [msg, ...s.messages] }, result: { ok: true, message: 'Case reopened.' } };
}

export function transferLead(s: PersistedState, caseId: string, toTeam: DepartmentId): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const c = s.cases.find((x) => x.id === caseId);
  if (!c) return fail(s, 'That case could not be found.');
  const lead = c.involvements.find((i) => i.role === 'lead');
  if (!lead || lead.team !== staff.team) {
    return fail(s, `Only the current lead (${lead ? teamShort(lead.team) : 'none set'}) can hand over the lead.`);
  }
  if (toTeam === lead.team) return fail(s, `${teamShort(toTeam)} is already the lead.`);
  const target = c.involvements.find((i) => i.team === toTeam);
  if (!target || target.status !== 'active') {
    return fail(s, `${teamName(toTeam)} needs to have accepted a referral and be actively involved before taking the lead.`);
  }
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'action',
    title: `Lead moved from ${teamShort(staff.team)} to ${teamShort(toTeam)}`,
    detail: `${target.staffName} is now the main point of contact.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, staff.name, `Lead transferred to ${teamName(toTeam)}`, `Previous lead ${teamName(staff.team)} remains involved.`, undefined, '-lead');
  const msg = mkMessage(
    s,
    c.id,
    'app',
    `${teamShort(toTeam)} is now your main contact`,
    `${target.staffName} at ${teamName(toTeam)} is now leading your support. ${teamShort(staff.team)} is still part of your care team.`
  );
  const next = updateCase(s, caseId, (cc) => ({
    ...withEvent(cc, event),
    assignedTeam: toTeam,
    involvements: cc.involvements.map((i) =>
      i.team === toTeam ? { ...i, role: 'lead' as const } : i.role === 'lead' ? { ...i, role: 'contributing' as const } : i
    ),
    auditTrail: [audit, ...cc.auditTrail],
  }));
  return { state: { ...next, messages: [msg, ...s.messages] }, result: { ok: true, message: `${teamName(toTeam)} is now the lead.` } };
}

/* ============================================================
   Consent
   ============================================================ */

/**
 * The student has taken back sharing with `deptId`. Pending student_consent referrals to that team are withdrawn
 * (the handover note is no longer readable) and a merely-invited team is dropped. Active teams stay; the engine locks their fields.
 */
function withdrawSharing(s: PersistedState, c: StudentCase, deptId: DepartmentId): PersistedState {
  const pending = s.referrals.filter(
    (r) => r.caseId === c.id && r.toTeam === deptId && r.status === 'pending' && r.consentBasis === 'student_consent'
  );
  if (pending.length === 0) return s;
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(c),
    kind: 'consent',
    title: `You withdrew sharing with ${teamShort(deptId)}; the handover note is no longer available`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(
    s,
    'Student (Passport)',
    `Withdrew pending referral to ${teamName(deptId)}`,
    'Sharing was switched off, so the handover note can no longer be read.',
    undefined,
    '-withdraw'
  );
  const next = updateCase(s, c.id, (cc) => ({
    ...withEvent(cc, event),
    involvements: cc.involvements.map((i) =>
      i.team === deptId && i.status === 'invited' ? { ...i, status: 'declined' as const, declinedBy: 'student' as const } : i
    ),
    auditTrail: [audit, ...cc.auditTrail],
  }));
  const ids = new Set(pending.map((r) => r.id));
  return {
    ...next,
    referrals: s.referrals.map((r) => (ids.has(r.id) ? { ...r, status: 'withdrawn' as const, respondedAt: s.simulatedNow } : r)),
  };
}

export function toggleDepartmentConsent(s: PersistedState, studentId: string, deptId: DepartmentId): PersistedState {
  const c = s.cases.find((x) => x.id === studentId);
  if (!c) return s;
  const current = c.consentByDepartment[deptId] ?? { enabled: false, sharedFields: ['summary', 'topics'] as PassportField[] };
  const enabled = !current.enabled;
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(c),
    kind: 'consent',
    title: `${firstName(c)} ${enabled ? 'turned on' : 'turned off'} sharing with ${teamShort(deptId)}`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const audit = mkAudit(s, 'Student (Passport)', `${enabled ? 'Granted' : 'Revoked'} Passport sharing with ${deptId}`, 'Per-department consent toggle updated by student.', undefined, '-passport');
  const next = updateCase(s, studentId, (cc) => ({
    ...withEvent(cc, event),
    consentByDepartment: { ...cc.consentByDepartment, [deptId]: { ...current, enabled } },
    auditTrail: [audit, ...cc.auditTrail],
  }));
  if (enabled) return next;
  return withdrawSharing(next, next.cases.find((x) => x.id === studentId) ?? c, deptId);
}

export function toggleDepartmentField(
  s: PersistedState,
  studentId: string,
  deptId: DepartmentId,
  field: PassportField
): PersistedState {
  const c = s.cases.find((x) => x.id === studentId);
  if (!c) return s;
  const current = c.consentByDepartment[deptId] ?? { enabled: false, sharedFields: [] as PassportField[] };
  const has = current.sharedFields.includes(field);
  const sharedFields = has ? current.sharedFields.filter((f) => f !== field) : [...current.sharedFields, field];
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(c),
    kind: 'consent',
    title: `${firstName(c)} ${has ? 'stopped sharing' : 'started sharing'} "${field}" with ${teamShort(deptId)}`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const next = updateCase(s, studentId, (cc) => ({
    ...withEvent(cc, event),
    consentByDepartment: { ...cc.consentByDepartment, [deptId]: { ...current, sharedFields } },
  }));
  if (has && (field === 'summary' || field === 'topics')) {
    return withdrawSharing(next, next.cases.find((x) => x.id === studentId) ?? c, deptId);
  }
  return next;
}
/** Records what the ACTIVE staff member can really see (from the engine), not what the UI claims. */
export function staffRecordPassportView(s: PersistedState, studentId: string, _deptId?: DepartmentId, _staffName?: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  const c = s.cases.find((x) => x.id === studentId);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  if (!c) return fail(s, 'That case could not be found.');
  const view = getStaffCaseView(c, staff, s.simulatedNow);
  const viewedFields = ALL_PASSPORT_FIELDS.filter((f) => view.fieldAccess[f]);
  if (viewedFields.length === 0) return fail(s, 'Nothing is shared with your team, so nothing was logged.');
  const last = c.departmentAccessLog[0];
  if (
    last &&
    last.staffName === staff.name &&
    last.timestamp === s.simulatedNow &&
    last.viewedFields.join() === viewedFields.join()
  ) {
    return ok(s, 'Already logged');
  }
  const event = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'access',
    title: `${staff.name} (${teamShort(staff.team)}) viewed the Passport`,
    detail: `Fields: ${viewedFields.join(', ')}${view.emergencyAccessActive ? ' (emergency access)' : ''}`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const logged = updateCase(s, studentId, (cc) => ({
    ...withEvent(cc, event),
    departmentAccessLog: [
      {
        id: makeId('acc', s.simulatedNow),
        timestamp: s.simulatedNow,
        departmentId: staff.team,
        staffName: staff.name,
        viewedFields,
        note: view.emergencyAccessActive ? 'Viewed under emergency access' : 'Reviewed shared Tell-It-Once Passport summary',
      },
      ...cc.departmentAccessLog,
    ],
  }));
  return ok(logged, `Logged: ${teamShort(staff.team)} viewed ${viewedFields.join(', ')}`);
}

/* ============================================================
   Backfill
   ============================================================ */

/** Offer a free slot to the best eligible student, skipping `excludeIds`. */
export function offerFreedSlot(
  s: PersistedState,
  slotId: string,
  freedByName: string,
  excludeIds: string[],
  cascade: boolean
): { state: PersistedState; highlight: BackfillHighlight | null } {
  const found = findSlot(s.counsellors, slotId);
  if (!found || found.slot.status === 'booked') return { state: s, highlight: null };
  const pool = s.cases.filter((c) => !excludeIds.includes(c.id));
  const recipient = selectBestStudentForBackfill(pool, found.slot);
  if (!recipient) return { state: s, highlight: null };
  const now = s.simulatedNow;
  const built = buildBackfillOffer(found.slot, found.counsellor, recipient, freedByName, now);
  const offer: BackfillOffer = { ...built, id: makeId(cascade ? 'backfill-casc' : 'backfill', now) };
  const msg = mkMessage(
    s,
    recipient.id,
    'sms',
    `Earlier slot opened: ${offer.slotLabel}!`,
    `A cancellation freed up ${offer.slotLabel} with ${offer.counsellorName}. Tap Accept to move from ${
      recipient.booking?.slotLabel ?? 'the waitlist'
    } into this earlier time.`,
    'accept_backfill'
  );
  const audit = mkAudit(
    s,
    'Scheduler (Smart Backfill)',
    `Offered freed slot ${offer.slotLabel}`,
    `Selected as highest-priority waiting student (${recipient.urgency}) ahead of ${recipient.booking?.slotLabel ?? 'waitlist'}.`,
    undefined,
    '-bfo'
  );
  const next = updateCase(s, recipient.id, (c) => ({ ...c, auditTrail: [audit, ...c.auditTrail] }));
  return {
    state: { ...next, backfillOffers: [offer, ...s.backfillOffers], messages: [msg, ...s.messages] },
    highlight: {
      id: offer.id,
      freedSlotLabel: offer.slotLabel,
      counsellorName: offer.counsellorName,
      freedBy: freedByName,
      offeredTo: recipient.name,
      beforeLabel: recipient.booking?.slotLabel ?? 'Waitlist',
      afterLabel: offer.slotLabel,
    },
  };
}

function idsToExcludeForSlot(s: PersistedState, offer: BackfillOffer): string[] {
  const ids = new Set<string>([offer.offeredToStudentId]);
  s.backfillOffers.filter((o) => o.slotId === offer.slotId && o.createdAt === offer.createdAt).forEach((o) => ids.add(o.offeredToStudentId));
  const freedBy = s.cases.find((c) => c.name === offer.freedByStudentName);
  if (freedBy) ids.add(freedBy.id);
  return [...ids];
}

/** Decline (or expire) an offer, then offer the slot onward ONCE (cascade offers do not cascade again). */
function declineAndCascade(s: PersistedState, offerId: string): PersistedState {
  const offer = s.backfillOffers.find((o) => o.id === offerId && o.status === 'pending');
  if (!offer) return s;
  const declined: PersistedState = {
    ...s,
    backfillOffers: s.backfillOffers.map((o) => (o.id === offerId ? { ...o, status: 'declined' as const } : o)),
  };
  if (offer.id.startsWith('backfill-casc')) return declined;
  return offerFreedSlot(declined, offer.slotId, offer.freedByStudentName, idsToExcludeForSlot(s, offer), true).state;
}

export function declineBackfillOffer(s: PersistedState, offerId: string): PersistedState {
  return declineAndCascade(s, offerId);
}

export function acceptBackfillOffer(s: PersistedState, offerId: string): Out<ActionResult> {
  const offer = s.backfillOffers.find((o) => o.id === offerId && o.status === 'pending');
  if (!offer) return fail(s, 'That offer is no longer available.');
  const recipient = s.cases.find((c) => c.id === offer.offeredToStudentId);
  if (!recipient) return fail(s, 'That student could not be found.');
  const found = findSlot(s.counsellors, offer.slotId);
  if (!found || !isSlotBookableFor(found.slot, recipient.urgency)) {
    const msg = mkMessage(
      s,
      recipient.id,
      'app',
      'That earlier time was just taken',
      `Sorry, ${offer.slotLabel} was taken a moment before you tapped. Nothing has changed with your current plan${
        recipient.booking ? `: you are still booked for ${recipient.booking.slotLabel}` : ''
      }. We will tell you if another earlier time opens up.`
    );
    return {
      state: {
        ...s,
        backfillOffers: s.backfillOffers.map((o) => (o.id === offerId ? { ...o, status: 'declined' as const } : o)),
        messages: [msg, ...s.messages],
      },
      result: { ok: false, message: 'That slot was just taken. Your current plan is unchanged.' },
    };
  }
  let counsellors = releaseIfOwned(s.counsellors, recipient.booking?.slotId, recipient.id);
  counsellors = bookSlotInRoster(counsellors, offer.slotId, recipient.id, recipient.name);
  const newBooking = createBookingReference(
    found.counsellor,
    found.slot,
    recipient.triageResult?.recommendedChannel ?? 'counsellor',
    true
  );
  const audit = mkAudit(
    s,
    'Student',
    `Accepted Smart Backfill slot (${newBooking.slotLabel})`,
    `Moved from ${offer.previousStudentBookingLabel ?? 'waitlist'} to ${newBooking.slotLabel} with ${found.counsellor.name}.`,
    undefined,
    '-bfacc'
  );
  const event = mkEvent(s, {
    team: 'system',
    actorName: 'Waypoint',
    kind: 'appointment',
    title: `Moved to an earlier session: ${newBooking.slotLabel}`,
    detail: `With ${found.counsellor.name}.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const msg = mkMessage(
    s,
    recipient.id,
    'sms',
    `Moved up! Confirmed for ${newBooking.slotLabel}`,
    `Great news: your slot with ${found.counsellor.name} is now ${newBooking.slotLabel}.`
  );
  const next = updateCase(s, recipient.id, (c) => ({
    ...withEvent(c, event),
    status: 'booked',
    booking: newBooking,
    suggestedSlot: null,
    auditTrail: [audit, ...c.auditTrail],
  }));
  // The slot the student gave up is now free: offer it onward (only once down the chain).
  let state: PersistedState = {
    ...next,
    counsellors,
    backfillOffers: s.backfillOffers.map((o) => (o.id === offerId ? { ...o, status: 'accepted' as const } : o)),
    messages: [msg, ...s.messages],
  };
  if (recipient.booking && !offer.id.startsWith('backfill-casc')) {
    state = offerFreedSlot(
      state,
      recipient.booking.slotId,
      recipient.name,
      [recipient.id, ...idsToExcludeForSlot(s, offer)],
      true
    ).state;
  }
  return ok(state, `Moved to ${newBooking.slotLabel}.`);
}

export function runCancelWithBackfill(
  s: PersistedState,
  studentId: string,
  reason = "Student selected 'I'm fine' / cancelled booking"
): { state: PersistedState; highlight: BackfillHighlight | null } {
  const target = s.cases.find((c) => c.id === studentId);
  if (!target || !target.booking) return { state: s, highlight: null };
  const freedSlotId = target.booking.slotId;
  const freedSlotLabel = target.booking.slotLabel;
  const counsellors = releaseIfOwned(s.counsellors, freedSlotId, studentId);
  const audit = mkAudit(s, 'Student', `Cancelled slot (${freedSlotLabel})`, 'Slot released back to pool and evaluated for Smart Slot Backfill.', reason, '-cancel');
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(target),
    kind: 'appointment',
    title: `Appointment cancelled (${freedSlotLabel})`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const msg = mkMessage(
    s,
    studentId,
    'sms',
    `Cancelled: ${freedSlotLabel}`,
    `Your ${freedSlotLabel} session is cancelled. Self-help tools and check-ins remain available 24/7 whenever you need them.`
  );
  let state: PersistedState = {
    ...updateCase({ ...s, counsellors }, studentId, (c) => ({
      ...withEvent(c, event),
      booking: null,
      suggestedSlot: null,
      status: 'self_guided',
      auditTrail: [audit, ...c.auditTrail],
    })),
    messages: [msg, ...s.messages],
  };
  const offered = offerFreedSlot(state, freedSlotId, target.name, [studentId], false);
  state = offered.state;
  return { state, highlight: offered.highlight };
}

export function cancelBooking(
  s: PersistedState,
  studentId: string,
  reason?: string
): { state: PersistedState; highlight: BackfillHighlight | null } {
  return runCancelWithBackfill(s, studentId, reason);
}

export function triggerDemoCancelSlot(s: PersistedState): { state: PersistedState; highlight: BackfillHighlight | null; result: ActionResult } {
  const preferred = ['stu-tessa', 'stu-omar', 'stu-noah'];
  const candidate = s.cases.find((c) => preferred.includes(c.id) && c.booking) ?? s.cases.find((c) => c.booking);
  if (!candidate || !candidate.booking) {
    return { state: s, highlight: null, result: { ok: false, message: 'No booked slot available to cancel.' } };
  }
  const { state, highlight } = runCancelWithBackfill(s, candidate.id, 'Demo highlight: Student cancelled booked session');
  return {
    state,
    highlight,
    result: {
      ok: true,
      message: highlight
        ? `${highlight.freedBy}'s ${highlight.freedSlotLabel} slot was cancelled and immediately offered to ${highlight.offeredTo}.`
        : `${candidate.name}'s slot was cancelled and returned to available calendar inventory.`,
    },
  };
}

/* ============================================================
   Quiz / booking flows
   ============================================================ */

const QUIZ_URGENCY_RANK: Record<UrgencyTier, number> = { mild: 1, moderate: 2, severe: 3, safety: 4 };

/** True when the student's confirmed summary is visible to at least one team (consent enabled). */
function hasSharedSummary(c: StudentCase): boolean {
  return (
    c.passportSummaryConfirmed &&
    Object.values(c.consentByDepartment ?? {}).some((d) => d?.enabled)
  );
}

/**
 * On a retake of a case whose summary is already shared, the stored summary is never replaced silently.
 * The summary is only flagged for review (unconfirmed) when the text would change and no team can see it.
 */
function protectSharedSummary(
  prev: PersistedState,
  target: StudentCase,
  newSummary: string
): { summary: string; confirmed: boolean; event: TimelineEvent | null } {
  const changed = newSummary !== target.passportSummary;
  const teamHasSummaryAccess = Object.values(target.consentByDepartment ?? {}).some(
    (d) => d?.enabled && d.sharedFields.includes('summary')
  );
  const event = changed
    ? mkEvent(prev, {
        team: 'student',
        actorName: firstName(target),
        kind: 'intake',
        title: 'You updated your check-in; your shared summary was not changed until you review it',
        sensitivity: 'shared',
        studentVisible: true,
      })
    : null;
  return {
    summary: target.passportSummary,
    confirmed: changed && !teamHasSummaryAccess ? false : target.passportSummaryConfirmed,
    event,
  };
}

/** Case already has an active lead and at least two involved teams: a retake must not invite more. */
function hasEstablishedCareTeam(c: StudentCase): boolean {
  const live = c.involvements.filter((i) => i.status !== 'declined');
  return live.some((i) => i.role === 'lead' && i.status === 'active') && live.length >= 2;
}

function suggestedTeamEvent(prev: PersistedState, target: StudentCase, team: DepartmentId): TimelineEvent | null {
  if (c_isInvolved(target, team)) return null;
  const fn = firstName(target);
  return mkEvent(prev, {
    team: 'system',
    actorName: 'Waypoint',
    kind: 'action',
    title: `Suggested additional support: ${teamName(team)} (ask ${fn} or refer)`,
    sensitivity: 'shared',
    studentVisible: false,
  });
}

function c_isInvolved(c: StudentCase, team: DepartmentId): boolean {
  return c.involvements.some((i) => i.team === team && i.status !== 'declined');
}

export function applyQuizSubmission(
  prev: PersistedState,
  studentId: string,
  answers: QuizAnswers,
  consentToShareQuiz: boolean
): PersistedState {
  const target = prev.cases.find((c) => c.id === studentId);
  if (!target) return prev;

  const triage = evaluateTriage(answers, prev.rulesConfig);
  const summary = buildTemplatePassportSummary(target.name, target.year, answers, triage);
  const now = prev.simulatedNow;
  const fn = firstName(target);

  // Retake on a case whose summary is already shared: never silently lower urgency or change the shared summary.
  const sharedBefore = hasSharedSummary(target);
  const newRank = QUIZ_URGENCY_RANK[triage.urgency];
  const oldRank = QUIZ_URGENCY_RANK[target.urgency];
  const closedBefore = target.status === 'resolved' || !!target.closure;
  const lowerScore = sharedBefore && newRank < oldRank;
  // Same tier with a held/suggested slot: keep that booking instead of re-running scheduling. Safety always re-runs.
  const holdSchedule =
    sharedBefore && newRank === oldRank && triage.urgency !== 'safety' && (!!target.booking || !!target.suggestedSlot);
  if (!closedBefore && (lowerScore || holdSchedule)) {
    const prot = protectSharedSummary(prev, target, summary);
    const evs: TimelineEvent[] = [
      mkEvent(prev, {
        team: 'student',
        actorName: fn,
        kind: 'intake',
        title: `${fn} completed a check-in`,
        detail: lowerScore
          ? 'Lighter answers than before: urgency, booking and care team were kept as they were. Only a higher score changes them.'
          : 'Same level as before: booking, care team and shared summary were kept.',
        sensitivity: 'shared',
        studentVisible: true,
      }),
    ];
    if (prot.event) evs.push(prot.event);
    const audits: AuditEntry[] = [
      mkAudit(
        prev,
        'Rules Engine',
        `Retake evaluated: ${prev.rulesConfig.tierLabels[triage.urgency].title} (${triage.score}/${triage.maxScore})`,
        lowerScore
          ? 'Score is lower than the current level on a shared case. Urgency, booking and teams not auto-lowered; staff can review.'
          : 'Same level as the current case. Existing booking and shared summary kept.',
        undefined,
        '-retake'
      ),
    ];
    const held: StudentCase = {
      ...target,
      quizCompleted: true,
      quizAnswers: lowerScore ? target.quizAnswers : answers,
      triageResult: lowerScore ? target.triageResult : triage,
      passportSummary: prot.summary,
      passportSummaryConfirmed: prot.confirmed,
      timeline: [...target.timeline, ...evs],
      auditTrail: [...audits, ...target.auditTrail],
    };
    return {
      ...prev,
      cases: prev.cases.map((c) => (c.id === studentId ? held : c)),
      selectedStaffCaseId: studentId,
    };
  }

  // BUG FIX: free anything this student already held, so re-submitting never orphans slots.
  let nextCounsellors = releaseIfOwned(prev.counsellors, target.booking?.slotId, studentId);
  nextCounsellors = releaseIfOwned(nextCounsellors, target.suggestedSlot?.slotId, studentId);

  let nextBooking = null as StudentCase['booking'];
  let nextSuggestedSlot = null as StudentCase['suggestedSlot'];
  let nextStatus = target.status;
  const newMessages: MessageItem[] = [];
  const newAlerts: StaffAlert[] = [];
  const newAudits: AuditEntry[] = [];
  const newEvents: TimelineEvent[] = [];
  const st = { ...prev, counsellors: nextCounsellors };

  // Never touch the student's sharing choices on a re-submission. First time ever: everything starts OFF.
  const hasConsent = Object.keys(target.consentByDepartment ?? {}).length > 0;
  const nextConsent = hasConsent ? target.consentByDepartment : createOptInConsent();
  const wasClosed = target.status === 'resolved' || !!target.closure;

  newAudits.push(
    mkAudit(prev, 'Rules Engine', `Triage evaluated: ${prev.rulesConfig.tierLabels[triage.urgency].title} (${triage.score}/${triage.maxScore})`, triage.routingReasonPlain, undefined, '-triage')
  );
  newAudits.push(
    mkAudit(
      prev,
      'Student',
      consentToShareQuiz ? 'Student chose to share their summary (team sharing unchanged)' : 'Sharing consent withheld (answers kept private)',
      consentToShareQuiz
        ? 'Student agreed to share a summary. Existing team sharing choices were kept; no team is switched on automatically.'
        : 'Student chose private check-in; staff will not see quiz details unless enabled later.',
      undefined,
      '-consent'
    )
  );
  newEvents.push(
    mkEvent(prev, {
      team: 'student',
      actorName: fn,
      kind: 'intake',
      title: `${fn} completed a check-in`,
      detail: `Routed to ${teamName(triage.recommendedTeam)} (${prev.rulesConfig.tierLabels[triage.urgency].title}).`,
      sensitivity: 'shared',
      studentVisible: true,
    })
  );

  if (wasClosed) {
    newEvents.push(
      mkEvent(prev, {
        team: 'student',
        actorName: fn,
        kind: 'action',
        title: 'Case reopened',
        detail: `${fn} started a new check-in.`,
        sensitivity: 'shared',
        studentVisible: true,
      })
    );
    newAudits.push(mkAudit(prev, 'Student', 'Case reopened by new check-in', 'A new check-in on a closed case reopens it.', undefined, '-reopen'));
  }

  if (triage.urgency === 'safety') {
    nextStatus = 'immediate_care';
    newAlerts.push({
      id: makeId('alert-safety', now),
      studentId,
      studentName: target.name,
      type: 'safety_flag',
      message: `Immediate Care: ${target.name} flagged safety check during check-in. Crisis resources displayed; immediate human outreach required.`,
      createdAt: now,
      acknowledged: false,
    });
    newMessages.push(
      mkMessage(prev, studentId, 'app', 'You do not have to carry this alone: support is open now', 'We showed immediate talk-now lines and alerted our duty team so a real person can reach out right away.', 'safety')
    );
    newEvents.push(
      mkEvent(prev, {
        team: 'system',
        actorName: 'Waypoint',
        kind: 'action',
        title: 'Duty team alerted for immediate outreach',
        sensitivity: 'shared',
        studentVisible: true,
      })
    );
  } else if (triage.urgency === 'severe') {
    const match = findEarliestMatchingSlot(nextCounsellors, answers.topics, 'severe');
    if (match) {
      nextCounsellors = bookSlotInRoster(nextCounsellors, match.matchedSlot.id, studentId, target.name);
      nextBooking = createBookingReference(match.counsellor, match.matchedSlot, triage.recommendedChannel, true);
      nextStatus = 'booked';
      newAudits.push(
        mkAudit(
          prev,
          'Scheduler',
          `Auto-held earliest slot (${nextBooking.slotLabel})`,
          `Checked ${match.checkedSlotsCount} slots across roster.${match.usedEmergencyReserve ? ' Used reserved emergency slot.' : ''} Flagged for same-day staff confirmation.`,
          undefined,
          '-book'
        )
      );
      newAlerts.push({
        id: makeId('alert-severe', now),
        studentId,
        studentName: target.name,
        type: 'severe_auto_book',
        message: `${target.name} auto-held ${nextBooking.slotLabel} with ${match.counsellor.name}. Human same-day confirmation needed.`,
        createdAt: now,
        acknowledged: false,
      });
      newMessages.push(
        mkMessage(prev, studentId, 'sms', `Time held with ${match.counsellor.name}`, `Hi ${fn}, based on your check-in we held ${nextBooking.slotLabel} with ${match.counsellor.name}. Reply CANCEL anytime if you do not need it.`),
        mkMessage(prev, studentId, 'email', 'Your Waypoint support details & calming tools', `Session: ${nextBooking.slotLabel} (${match.counsellor.name}). A duty team member will also confirm with you today so you are never waiting alone.`)
      );
      newEvents.push(
        mkEvent(prev, {
          team: 'system',
          actorName: 'Waypoint',
          kind: 'appointment',
          title: `Session held: ${nextBooking.slotLabel}`,
          detail: `With ${match.counsellor.name}. A staff member will confirm today.`,
          sensitivity: 'shared',
          studentVisible: true,
        })
      );
    } else {
      nextStatus = 'waiting_for_slot';
    }
  } else if (triage.urgency === 'moderate') {
    const match = findEarliestMatchingSlot(nextCounsellors, answers.topics, 'moderate');
    if (match) {
      nextSuggestedSlot = createBookingReference(match.counsellor, match.matchedSlot, triage.recommendedChannel, false);
      nextStatus = 'suggested_slot';
      newAudits.push(
        mkAudit(prev, 'Scheduler', `Suggested slot: ${nextSuggestedSlot.slotLabel} (${match.counsellor.name})`, `Checked ${match.checkedSlotsCount} slots (excluding emergency reserves). Awaiting student 1-tap confirmation.`, undefined, '-suggest')
      );
      newMessages.push(
        mkMessage(prev, studentId, 'app', `Suggested session: ${nextSuggestedSlot.slotLabel}`, `Confirm with one tap to hold ${nextSuggestedSlot.slotLabel} with ${match.counsellor.name}, or try calming tools right now.`, 'confirm_slot')
      );
    } else {
      nextStatus = 'waiting_for_slot';
    }
  } else {
    nextStatus = 'self_guided';
    newMessages.push(
      mkMessage(prev, studentId, 'app', 'Calming tools & light support options ready', triage.routingReasonPlain)
    );
  }

  const reopened = wasClosed ? reopenFields({ ...target, status: nextStatus }) : null;
  const baseInvolvements = reopened ? reopened.involvements : target.involvements;
  const protectTeams = sharedBefore && !wasClosed && hasEstablishedCareTeam({ ...target, involvements: baseInvolvements });
  const nextInvolvements = protectTeams ? baseInvolvements : ensureLead(prev, baseInvolvements, triage.recommendedTeam);
  const prot = sharedBefore ? protectSharedSummary(prev, target, summary) : null;
  if (prot?.event) newEvents.push(prot.event);
  if (protectTeams) {
    const note = suggestedTeamEvent(prev, target, triage.recommendedTeam);
    if (note) newEvents.push(note);
  }
  const leadTeam = nextInvolvements.find((i) => i.role === 'lead' && i.status !== 'declined')?.team ?? triage.recommendedTeam;
  const updatedCase: StudentCase = {
    ...withoutClosure(target),
    urgency: triage.urgency,
    status: nextStatus,
    assignedTeam: leadTeam,
    quizCompleted: true,
    quizAnswers: answers,
    triageResult: triage,
    consentToShareQuiz,
    passportSummary: prot ? prot.summary : summary,
    passportSummaryConfirmed: prot ? prot.confirmed : consentToShareQuiz,
    consentByDepartment: nextConsent,
    booking: nextBooking,
    suggestedSlot: nextSuggestedSlot,
    involvements: nextInvolvements,
    timeline: [...target.timeline, ...newEvents],
    auditTrail: [...newAudits.reverse(), ...target.auditTrail],
  };

  return {
    ...st,
    counsellors: nextCounsellors,
    cases: prev.cases.map((c) => (c.id === studentId ? updatedCase : c)),
    messages: [...newMessages, ...prev.messages],
    alerts: [...newAlerts, ...prev.alerts],
    selectedStaffCaseId: studentId,
  };
}

export function confirmSuggestedSlot(s: PersistedState, studentId: string): PersistedState {
  const target = s.cases.find((c) => c.id === studentId);
  if (!target || !target.suggestedSlot) return s;
  const suggested = target.suggestedSlot;
  const found = findSlot(s.counsellors, suggested.slotId);
  if (!found || !isSlotBookableFor(found.slot, target.urgency)) {
    // Someone else took it: do not double-book. Tell the student kindly.
    const msg = mkMessage(
      s,
      studentId,
      'app',
      'That time has just been taken',
      'Sorry, someone confirmed that slot a moment earlier. We are looking for the next best time and will message you.'
    );
    return {
      ...updateCase(s, studentId, (c) => ({ ...c, suggestedSlot: null, status: c.booking ? c.status : 'waiting_for_slot' })),
      messages: [msg, ...s.messages],
    };
  }
  let counsellors = releaseIfOwned(s.counsellors, target.booking?.slotId, studentId);
  counsellors = bookSlotInRoster(counsellors, suggested.slotId, studentId, target.name);
  const confirmed = { ...suggested, confirmedByStudent: true };
  const audit = mkAudit(s, 'Student', `Confirmed suggested slot (${confirmed.slotLabel})`, `Booked with ${confirmed.counsellorName} via one-tap confirmation.`, undefined, '-conf');
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(target),
    kind: 'appointment',
    title: `Appointment confirmed: ${confirmed.slotLabel}`,
    detail: `With ${confirmed.counsellorName}.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const sms = mkMessage(s, studentId, 'sms', `Confirmed: ${confirmed.slotLabel}`, `Hi ${firstName(target)}, your Waypoint session with ${confirmed.counsellorName} is confirmed for ${confirmed.slotLabel}. We will check in with you along the way.`);
  const email = mkMessage(s, studentId, 'email', 'Appointment & Bridge Support Plan', `Confirmed with ${confirmed.counsellorName} on ${confirmed.slotLabel}. Need to reschedule or cancel? One tap in Waypoint handles it.`);
  return {
    ...updateCase({ ...s, counsellors }, studentId, (c) => ({
      ...withEvent(c, event),
      status: 'booked',
      booking: confirmed,
      suggestedSlot: null,
      auditTrail: [audit, ...c.auditTrail],
    })),
    messages: [sms, email, ...s.messages],
  };
}

export function acknowledgeSafetySelfGuided(s: PersistedState, studentId: string): PersistedState {
  const audit = mkAudit(
    s,
    'Student',
    "Student selected 'I'm fine for now'",
    'Switched to self-guided calming tools (cold-water tip remains hidden; staff alert remains logged for awareness).',
    undefined,
    '-safeok'
  );
  return updateCase(s, studentId, (c) => ({ ...c, status: 'self_guided', auditTrail: [audit, ...c.auditTrail] }));
}

export function rescheduleBooking(s: PersistedState, studentId: string, newSlotId: string): PersistedState {
  const target = s.cases.find((c) => c.id === studentId);
  if (!target) return s;
  const found = findSlot(s.counsellors, newSlotId);
  if (!found || !isSlotBookableFor(found.slot, target.urgency)) return s;
  let counsellors = releaseIfOwned(s.counsellors, target.booking?.slotId, studentId);
  counsellors = bookSlotInRoster(counsellors, newSlotId, studentId, target.name);
  const booking = createBookingReference(found.counsellor, found.slot, target.triageResult?.recommendedChannel ?? 'counsellor', true);
  const audit = mkAudit(s, 'Student', `Rescheduled to ${booking.slotLabel}`, `Moved to ${found.counsellor.name}.`, undefined, '-resched');
  const event = mkEvent(s, {
    team: 'student',
    actorName: firstName(target),
    kind: 'appointment',
    title: `Appointment moved to ${booking.slotLabel}`,
    detail: `With ${found.counsellor.name}.`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const msg = mkMessage(s, studentId, 'sms', `Rescheduled: ${booking.slotLabel}`, `Your session is now set for ${booking.slotLabel} with ${found.counsellor.name}.`);
  return {
    ...updateCase({ ...s, counsellors }, studentId, (c) => ({
      ...withEvent(c, event),
      status: 'booked',
      booking,
      suggestedSlot: null,
      auditTrail: [audit, ...c.auditTrail],
    })),
    messages: [msg, ...s.messages],
  };
}

export function submitBridgeCheckIn(s: PersistedState, studentId: string, feeling: CheckInFeeling, note?: string): PersistedState {
  const target = s.cases.find((c) => c.id === studentId);
  if (!target) return s;
  const decision = evaluateBridgeCheckIn(target.urgency, feeling);
  const now = s.simulatedNow;
  const fn = firstName(target);

  let counsellors = s.counsellors;
  let nextBooking = target.booking;
  let nextSuggested = target.suggestedSlot;
  let nextStatus = target.status;
  let nextTriage = target.triageResult;
  const newAlerts: StaffAlert[] = [];
  const newMessages: MessageItem[] = [];
  const events: TimelineEvent[] = [];

  events.push(
    mkEvent(s, {
      team: 'student',
      actorName: fn,
      kind: 'check_in',
      title: `${fn} checked in: ${feeling === 'okay' ? 'doing okay' : feeling === 'struggling' ? 'struggling a bit' : feeling === 'harder' ? 'finding it harder' : 'needs urgent help'}`,
      sensitivity: 'shared',
      studentVisible: true,
    })
  );

  if (decision.triggerSafety) {
    nextStatus = 'immediate_care';
    if (nextTriage) nextTriage = { ...nextTriage, urgency: 'safety', safetyTriggered: true, hideColdWaterTip: true };
    newAlerts.push({
      id: makeId('alert-chk-safety', now),
      studentId,
      studentName: target.name,
      type: 'safety_flag',
      message: `${target.name} tapped "Need urgent help" in bridge check-in. Immediate Care safety screen & duty alert active.`,
      createdAt: now,
      acknowledged: false,
    });
    newMessages.push(mkMessage(s, studentId, 'app', 'Immediate support resources opened', 'Crisis helplines are visible on your screen and a duty staff member has been alerted.', 'safety'));
    events.push(
      mkEvent(s, { team: 'system', actorName: 'Waypoint', kind: 'action', title: 'Safety alert raised: duty team notified', sensitivity: 'shared', studentVisible: true })
    );
  } else if (decision.escalated) {
    newAlerts.push({
      id: makeId('alert-worsen', now),
      studentId,
      studentName: target.name,
      type: 'worsening_checkin',
      message: `${target.name}'s bridge check-in worsened ("Getting harder"). Priority raised to ${s.rulesConfig.tierLabels[decision.newUrgency].title}.`,
      createdAt: now,
      acknowledged: false,
    });
    events.push(
      mkEvent(s, {
        team: 'system',
        actorName: 'Waypoint',
        kind: 'check_in',
        title: `Priority raised to ${s.rulesConfig.tierLabels[decision.newUrgency].title}`,
        sensitivity: 'shared',
        studentVisible: true,
      })
    );
    const maxAllowedDay = target.booking ? target.booking.dayOffset - 1 : 7;
    const earlier = findEarliestMatchingSlot(counsellors, target.quizAnswers?.topics ?? ['overwhelmed'], decision.newUrgency);
    if (earlier && earlier.matchedSlot.dayOffset <= maxAllowedDay) {
      if (decision.newUrgency === 'severe') {
        counsellors = releaseIfOwned(counsellors, nextBooking?.slotId, studentId);
        counsellors = bookSlotInRoster(counsellors, earlier.matchedSlot.id, studentId, target.name);
        nextBooking = createBookingReference(earlier.counsellor, earlier.matchedSlot, 'counsellor', true);
        nextStatus = 'booked';
        newMessages.push(
          mkMessage(s, studentId, 'sms', `Earlier slot held: ${nextBooking.slotLabel}`, `Because things feel harder today, we raised your priority and held an earlier time (${nextBooking.slotLabel}) with ${earlier.counsellor.name}.`)
        );
        events.push(
          mkEvent(s, { team: 'system', actorName: 'Waypoint', kind: 'appointment', title: `Earlier session held: ${nextBooking.slotLabel}`, sensitivity: 'shared', studentVisible: true })
        );
      } else {
        nextSuggested = createBookingReference(earlier.counsellor, earlier.matchedSlot, 'counsellor', false);
        nextStatus = target.booking ? target.status : 'suggested_slot';
        newMessages.push(
          mkMessage(s, studentId, 'sms', `Earlier support option available: ${nextSuggested.slotLabel}`, `Thanks for telling us things feel harder. You can tap to move into ${nextSuggested.slotLabel} with ${earlier.counsellor.name}.`, 'confirm_slot')
        );
      }
    }
  }

  const audit = mkAudit(
    s,
    'Bridge Monitor',
    decision.escalated ? `Escalated to ${s.rulesConfig.tierLabels[decision.newUrgency].title}` : 'Bridge check-in recorded',
    decision.reason,
    undefined,
    '-chk'
  );
  const updated: StudentCase = {
    ...target,
    urgency: decision.newUrgency,
    status: nextStatus,
    triageResult: nextTriage,
    booking: nextBooking,
    suggestedSlot: nextSuggested,
    timeline: [...target.timeline, ...events],
    checkIns: [
      {
        id: makeId('chk', now),
        timestamp: now,
        feeling,
        note,
        escalatedTo: decision.escalated ? decision.newUrgency : undefined,
        triggeredSafety: decision.triggerSafety,
      },
      ...target.checkIns,
    ],
    auditTrail: [audit, ...target.auditTrail],
  };
  return {
    ...s,
    counsellors,
    cases: s.cases.map((c) => (c.id === studentId ? updated : c)),
    alerts: [...newAlerts, ...s.alerts],
    messages: [...newMessages, ...s.messages],
  };
}

export function scheduleMildReminder(s: PersistedState, studentId: string): PersistedState {
  if (!s.cases.some((c) => c.id === studentId)) return s;
  const audit = mkAudit(s, 'Student', 'Scheduled 3-day check-in reminder', 'Opted into gentle follow-up check-in.', undefined, '-rem');
  const msg = mkMessage(s, studentId, 'app', 'Reminder set for 3 days from now', 'We will send a gentle one-tap "How are you today?" check-in in a few days.');
  return {
    ...updateCase(s, studentId, (c) => ({ ...c, reminderScheduledFor: shiftDays(s.simulatedNow, 3), auditTrail: [audit, ...c.auditTrail] })),
    messages: [msg, ...s.messages],
  };
}

export function updatePassportSummary(s: PersistedState, studentId: string, summary: string): PersistedState {
  return updateCase(s, studentId, (c) => ({ ...c, passportSummary: summary, passportSummaryConfirmed: true }));
}

/* ============================================================
   Staff actions on alerts / bookings / overrides
   ============================================================ */

export function staffAcknowledgeAlert(s: PersistedState, alertId: string, _staffName?: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const alert = s.alerts.find((a) => a.id === alertId);
  if (!alert) return fail(s, 'That alert could not be found.');
  const c = s.cases.find((x) => x.id === alert.studentId);
  if (!canActOnAlerts(c, staff)) {
    return fail(s, `Only the lead team or the duty team (Counselling, Health) can acknowledge alerts. You are acting as ${teamShort(staff.team)}.`);
  }
  return ok(
    { ...s, alerts: s.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true, acknowledgedBy: staff.name } : a)) },
    'Alert acknowledged.'
  );
}

export function staffConfirmSevereBooking(s: PersistedState, studentId: string, _staffName?: string): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const target = s.cases.find((c) => c.id === studentId);
  if (!target) return fail(s, 'That case could not be found.');
  if (!target.booking) return fail(s, 'There is no held session to confirm for this student.');
  if (!canActOnAlerts(target, staff)) {
    return fail(s, `Only the lead team or the duty team (Counselling, Health) can confirm a held session. You are acting as ${teamShort(staff.team)}.`);
  }
  const name = staff.name;
  const booking = target.booking;
  const audit = mkAudit(s, name, 'Same-day human follow-up confirmed', `Reviewed auto-booked slot (${booking.slotLabel}) and confirmed care plan.`, undefined, '-hconf');
  const msg = mkMessage(s, studentId, 'app', `${name} checked your booking`, `A real person on our team confirmed your ${booking.slotLabel} session and is looking forward to talking with you.`);
  return ok(
    {
      ...updateCase(s, studentId, (c) => ({
        ...c,
        booking: { ...booking, humanConfirmedByStaff: true, humanConfirmedByName: name },
        auditTrail: [audit, ...c.auditTrail],
      })),
      // Only the auto-book alert is closed here. Safety alerts need a recorded contact attempt.
      alerts: s.alerts.map((a) =>
        a.studentId === studentId && a.type === 'severe_auto_book' ? { ...a, acknowledged: true, acknowledgedBy: name } : a
      ),
      messages: [msg, ...s.messages],
    },
    'Session confirmed.'
  );
}

export function staffOverrideCase(
  s: PersistedState,
  studentId: string,
  updates: { urgency?: UrgencyTier; assignedTeam?: DepartmentId; slotId?: string },
  reason: string,
  _staffName?: string
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  if (!reason.trim()) return fail(s, 'Please give a reason. It is recorded in the audit trail.');
  const target = s.cases.find((c) => c.id === studentId);
  if (!target) return fail(s, 'That case could not be found.');
  if (!isLeadStaffOrEmergency(target, staff, s.simulatedNow)) {
    const lead = target.involvements.find((i) => i.role === 'lead');
    return fail(s, `Only the lead team (${lead ? teamShort(lead.team) : 'none set'}) or someone with emergency access can override this case.`);
  }
  if (updates.assignedTeam && updates.assignedTeam !== target.assignedTeam) {
    return fail(
      s,
      `An override cannot make ${teamName(updates.assignedTeam)} the lead. Send a referral to them first, and once they accept, hand the lead over.`
    );
  }
  const name = staff.name;
  const now = s.simulatedNow;

  let counsellors = s.counsellors;
  let nextBooking = target.booking;
  if (updates.slotId && updates.slotId !== target.booking?.slotId) {
    const found = findSlot(counsellors, updates.slotId);
    if (found && isSlotBookableFor(found.slot, updates.urgency ?? target.urgency)) {
      counsellors = releaseIfOwned(counsellors, target.booking?.slotId, studentId);
      counsellors = bookSlotInRoster(counsellors, found.slot.id, studentId, target.name);
      nextBooking = createBookingReference(found.counsellor, found.slot, 'counsellor', true);
    }
  }
  const nextUrgency = updates.urgency ?? target.urgency;
  const nextTeam = target.assignedTeam;
  const raisedToSafety = nextUrgency === 'safety' && target.urgency !== 'safety';

  const events: TimelineEvent[] = [];
  const newMessages: MessageItem[] = [];
  const newAlerts: StaffAlert[] = [];
  if (raisedToSafety) {
    newAlerts.push({
      id: makeId('alert-override-safety', now),
      studentId,
      studentName: target.name,
      type: 'safety_flag',
      message: `${target.name} was raised to Immediate Care by ${name}. Human outreach required.`,
      createdAt: now,
      acknowledged: false,
    });
    events.push(
      mkEvent(s, { team: 'system', actorName: 'Waypoint', kind: 'action', title: 'Duty team alerted for immediate outreach', sensitivity: 'shared', studentVisible: true })
    );
  }

  const audit = mkAudit(s, name, `Staff override applied (${s.rulesConfig.tierLabels[nextUrgency].title} · ${nextTeam})`, 'Updated case routing/booking.', reason, '-ovr');

  const next = updateCase({ ...s, counsellors }, studentId, (c) => ({
    ...c,
    urgency: nextUrgency,
    assignedTeam: nextTeam,
    booking: nextBooking,
    status: raisedToSafety || nextUrgency === 'safety' ? 'immediate_care' : nextBooking ? 'booked' : c.status,
    timeline: [...c.timeline, ...events],
    auditTrail: [audit, ...c.auditTrail],
  }));
  return ok({ ...next, alerts: [...newAlerts, ...s.alerts], messages: [...newMessages, ...s.messages] }, 'Override applied and logged.');
}

export type SafetyContactOutcome = 'reached' | 'left_message' | 'unable_to_reach';

/** Safety loop closure. Alert stays open unless the student was actually reached. */
export function staffRecordSafetyContact(
  s: PersistedState,
  alertId: string,
  outcome: SafetyContactOutcome,
  note: string
): Out<ActionResult> {
  const staff = getActiveStaff(s);
  if (!staff) return fail(s, 'Choose which staff member you are acting as first.');
  const alert = s.alerts.find((a) => a.id === alertId);
  if (!alert) return fail(s, 'That alert could not be found.');
  const c = s.cases.find((x) => x.id === alert.studentId);
  if (!c) return fail(s, 'That case could not be found.');
  const labels: Record<SafetyContactOutcome, string> = {
    reached: 'reached the student',
    left_message: 'left a message',
    unable_to_reach: 'could not reach the student',
  };
  const trimmed = note.trim();
  const audit = mkAudit(s, staff.name, `Safety contact: ${labels[outcome]}`, trimmed || 'No note added.', undefined, '-safec');
  const noteEvent = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'note',
    title: `Safety contact note (${teamShort(staff.team)} only)`,
    detail: `${labels[outcome]}. ${trimmed}`.trim(),
    sensitivity: 'restricted',
    studentVisible: false,
  });
  const sharedEvent = mkEvent(s, {
    team: staff.team,
    actorName: staff.name,
    kind: 'outreach',
    title:
      outcome === 'reached'
        ? `${teamShort(staff.team)} spoke with ${firstName(c)}`
        : outcome === 'left_message'
        ? `${teamShort(staff.team)} left ${firstName(c)} a message`
        : `${teamShort(staff.team)} tried to reach ${firstName(c)}`,
    sensitivity: 'shared',
    studentVisible: true,
  });
  const next = updateCase(s, c.id, (cc) => withEvent(withEvent(cc, noteEvent), sharedEvent));
  const withAudit = updateCase(next, c.id, (cc) => ({ ...cc, auditTrail: [audit, ...cc.auditTrail] }));
  return ok(
    {
      ...withAudit,
      alerts: s.alerts.map((a) =>
        a.id === alertId && outcome === 'reached' ? { ...a, acknowledged: true, acknowledgedBy: staff.name } : a
      ),
    },
    outcome === 'reached'
      ? 'Recorded and alert closed.'
      : 'Recorded. The alert stays open until someone reaches the student.'
  );
}

export function toggleClinicianRuleApproval(s: PersistedState): PersistedState {
  return {
    ...s,
    rulesConfig: {
      ...s.rulesConfig,
      clinicianReviewStatus: s.rulesConfig.clinicianReviewStatus === 'pending_review' ? 'reviewed_for_pilot' : 'pending_review',
      lastUpdated: s.simulatedNow.slice(0, 10),
    },
  };
}

/* ============================================================
   Demo personas
   ============================================================ */

/** Demo personas live in this one synthetic case so the hero case (stu-maya) is never overwritten. */
export const DEMO_PERSONA_CASE_ID = 'stu-demo-persona';

/**
 * Loads a persona into the synthetic demo case: replaces any previous demo case (and its slots, messages, alerts,
 * offers, referrals, tasks), appends a fresh one, makes it the active student and selected staff case.
 * With runImmediately it also submits the persona's quiz answers (consent flag true; no team is switched on).
 * Never touches any other case. Unknown persona id returns the state unchanged.
 */
export function loadDemoPersonaCase(
  s: PersistedState,
  personaId: 'mild' | 'moderate' | 'severe' | 'safety',
  runImmediately: boolean
): PersistedState {
  const persona = DEMO_PERSONAS.find((p) => p.id === personaId);
  if (!persona) return s;
  const id = DEMO_PERSONA_CASE_ID;
  const old = s.cases.find((c) => c.id === id);
  let counsellors = s.counsellors;
  if (old) {
    counsellors = releaseIfOwned(counsellors, old.booking?.slotId, id);
    counsellors = releaseIfOwned(counsellors, old.suggestedSlot?.slotId, id);
  }
  const fresh: StudentCase = {
    id,
    name: `${persona.studentName.split(' ')[0]} (demo)`,
    year: persona.year,
    program: persona.program,
    createdAt: s.simulatedNow,
    urgency: 'mild',
    status: 'self_guided',
    assignedTeam: 'counselling',
    quizCompleted: false,
    quizAnswers: null,
    triageResult: null,
    consentToShareQuiz: false,
    passportSummary: '',
    passportSummaryConfirmed: false,
    consentByDepartment: createOptInConsent(),
    departmentAccessLog: [],
    booking: null,
    suggestedSlot: null,
    checkIns: [],
    handoffs: [],
    auditTrail: [],
    involvements: [],
    timeline: [],
    emergencyAccess: [],
  };
  const base: PersistedState = {
    ...s,
    counsellors,
    cases: [...s.cases.filter((c) => c.id !== id), fresh],
    messages: s.messages.filter((m) => m.studentId !== id),
    alerts: s.alerts.filter((a) => a.studentId !== id),
    backfillOffers: s.backfillOffers.filter((o) => o.offeredToStudentId !== id),
    referrals: s.referrals.filter((r) => r.caseId !== id),
    tasks: s.tasks.filter((t) => t.caseId !== id),
    activeStudentId: id,
  };
  return runImmediately ? applyQuizSubmission(base, id, persona.answers, true) : base;
}

/* ============================================================
   Time
   ============================================================ */

export function advanceSimulatedTime(s: PersistedState, days: number): PersistedState {
  if (!Number.isFinite(days) || days <= 0) return s;
  const prevIso = s.simulatedNow;
  const nextIso = shiftDays(prevIso, days);
  const label = dayLabelForAdvance(days);
  const probe: PersistedState = { ...s, simulatedNow: nextIso };
  const messages: MessageItem[] = [];
  let cases = s.cases;

  for (const c of s.cases) {
    if (c.status === 'resolved') continue;
    const hasPendingCheckInPrompt = s.messages.some((m) => m.studentId === c.id && m.actionType === 'bridge_checkin' && !m.read);
    if (c.booking) {
      const when = ms(c.booking.isoDate);
      if (when > ms(prevIso) && when <= ms(nextIso)) {
        messages.push(mkMessage(probe, c.id, 'app', 'Your session time has arrived', `Hi ${firstName(c)}, your session (${c.booking.slotLabel}) was due in this window. If you could not make it, you can rebook in one tap.`));
        continue;
      }
      if (when > ms(nextIso) && !hasPendingCheckInPrompt) {
        const last = c.checkIns[0]?.timestamp ?? c.createdAt;
        const quiet = ms(nextIso) - ms(last) >= 2 * 86400000;
        if (quiet) {
          messages.push(
            mkMessage(probe, c.id, 'sms', `Bridge check-in while you wait (${label})`, `Hi ${firstName(c)}, your session is ${c.booking.slotLabel}. How are you feeling today? Tap to check in so we can adjust support if needed.`, 'bridge_checkin')
          );
        }
      }
    } else if (c.reminderScheduledFor && ms(c.reminderScheduledFor) <= ms(nextIso) && ms(c.reminderScheduledFor) > ms(prevIso)) {
      messages.push(mkMessage(probe, c.id, 'app', 'Your gentle check-in reminder', 'Checking in as requested: how are things feeling today?', 'bridge_checkin'));
    }
  }

  let state: PersistedState = { ...probe, cases, messages: [...messages, ...s.messages] };
  cases = state.cases;
  // Expire stale backfill offers (24 simulated hours), cascading each chain once.
  for (const o of s.backfillOffers) {
    if (o.status === 'pending' && ms(nextIso) - ms(o.createdAt) >= 86400000) {
      state = declineAndCascade(state, o.id);
    }
  }
  return state;
}
