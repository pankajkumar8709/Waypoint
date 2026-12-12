/**
 * Track 3 engine: pure functions for joined-up case management.
 * No React, no store, no Date.now(): always pass `now` (ISO) explicitly so results are deterministic and testable.
 */
import {
  CaseTask,
  ConsentBasis,
  DepartmentId,
  FieldAccessMap,
  LeaderMetrics,
  OverlapFlag,
  PassportField,
  Referral,
  StaffCaseView,
  StaffUser,
  StudentCase,
  SupportTopic,
  TimelineEvent,
} from '../types/waypoint';
import { DEPARTMENTS_META } from '../data/seedData';

export const ALL_PASSPORT_FIELDS: PassportField[] = ['summary', 'topics', 'bookings', 'checkins'];

const FIELD_LABELS: Record<PassportField, string> = {
  summary: 'their summary',
  topics: 'their topics',
  bookings: 'their bookings',
  checkins: 'check-ins',
};

const TOPIC_LABELS: Record<SupportTopic, string> = {
  overwhelmed: 'feeling overwhelmed',
  sleep: 'sleep',
  falling_behind: 'falling behind with work',
  money: 'money worries',
  access_needs: 'access needs',
  loneliness: 'feeling lonely',
};

/** Honest label for the headline handover metric. It counts handovers; it does not measure student experience. */
export const STORY_METRIC_LABEL = 'Handovers that passed a note, so the student was not asked to retell their story';

/** Wording used when a handover carries no student-shared summary. The metric ignores notes containing it. */
const NO_SUMMARY_PHRASE = 'has not shared a summary';

/** A case is closed once a closure is recorded or its status is 'resolved'. */
function isClosed(c: StudentCase): boolean {
  return !!c.closure || c.status === 'resolved';
}

const HOURS_72_MS = 72 * 60 * 60 * 1000;

/** Timeline 'action' events whose title starts with this prefix record a change of lead team (written by the store). */
export const LEAD_MOVED_PREFIX = 'Lead moved';

function ms(iso: string): number {
  return Date.parse(iso);
}

function teamName(team: string): string {
  return DEPARTMENTS_META.find((d) => d.id === team)?.name ?? team;
}

function teamShort(team: string): string {
  return DEPARTMENTS_META.find((d) => d.id === team)?.shortName ?? team;
}

function firstName(c: StudentCase): string {
  return c.name.trim().split(/\s+/)[0] || 'The student';
}

function byTime(a: TimelineEvent, b: TimelineEvent): number {
  return ms(a.timestamp) - ms(b.timestamp);
}

function isEmergencyActive(c: StudentCase, staff: StaffUser, nowMs: number): boolean {
  return c.emergencyAccess.some(
    (g) => g.staffId === staff.id && ms(g.grantedAt) <= nowMs && nowMs < ms(g.expiresIso),
  );
}

/**
 * What may this staff member see on this case?
 * - A field is open only if the staff member's team is involved (not declined), the student has enabled sharing with
 *   that team, and the field is in the shared list. An active emergency grant for this staff member opens all fields.
 * - Restricted timeline events are visible only to the authoring team (emergency access does not open them).
 * - Shared events are visible to involved teams with consent for at least one field, to the authoring team, or under emergency access.
 *
 * DESIGN NOTE (shared untagged events): events without a ield tag (outreach, care-team activity, appointments) are visible to any
 * involved team that has at least one open field. This is deliberate: it stops two teams contacting the same student without knowing
 * about each other (duplicate outreach). Events that quote a specific passport field carry a ield tag and are gated per field:
 * a team without that field open does not see them, unless it holds emergency access.
 */
export function getStaffCaseView(c: StudentCase, staff: StaffUser, now: string): StaffCaseView {
  const nowMs = ms(now);
  const inv = c.involvements.find((i) => i.team === staff.team);
  const involved = !!inv && inv.status !== 'declined';
  const involvedAs: StaffCaseView['involvedAs'] = !involved
    ? 'none'
    : inv!.status === 'invited'
      ? 'invited'
      : inv!.role;

  const emergency = isEmergencyActive(c, staff, nowMs);
  const consent = c.consentByDepartment[staff.team];
  const consented = involved && !!consent?.enabled;

  const fieldAccess = {} as FieldAccessMap;
  const lockedReasons: StaffCaseView['lockedReasons'] = {};
  const name = firstName(c);
  const team = teamName(staff.team);

  for (const f of ALL_PASSPORT_FIELDS) {
    const open = emergency || (consented && consent.sharedFields.includes(f));
    fieldAccess[f] = open;
    if (open) continue;
    if (inv && inv.status === 'declined') {
      lockedReasons[f] =
        inv.declinedBy === 'team'
          ? 'Your team declined this referral; ask the lead team if circumstances change.'
          : `${name} chose not to involve ${team}, so this stays private.`;
    } else if (!inv) {
      lockedReasons[f] = `${team} is not part of ${name}'s care team, so there is nothing to show yet.`;
    } else if (!consent?.enabled) {
      lockedReasons[f] = `${name} has not agreed to share anything with ${team} yet.`;
    } else {
      lockedReasons[f] = `${name} has not shared ${FIELD_LABELS[f]} with ${team}.`;
    }
  }

  const canSeeShared = emergency || (consented && consent.sharedFields.length > 0);
  const visibleTimeline = [...c.timeline]
    .sort(byTime)
    .filter((e) => {
      if (e.sensitivity === 'restricted') return e.team === staff.team;
      if (e.team === staff.team && (involved || emergency)) return true;
      // Events whose text quotes a passport field are hidden from teams that were not granted that field.
      if (e.field && !emergency && !fieldAccess[e.field]) return false;
      return canSeeShared;
    });

  return {
    staffTeam: staff.team,
    involvedAs,
    emergencyAccessActive: emergency,
    fieldAccess,
    lockedReasons,
    visibleTimeline,
    hiddenTimelineCount: c.timeline.length - visibleTimeline.length,
  };
}

/** Timeline as the student should see it: studentVisible events only; restricted events become one generic line per team. */
export function getStudentTimeline(c: StudentCase): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  const genericDone = new Set<string>();
  for (const e of [...c.timeline].sort(byTime)) {
    if (e.sensitivity === 'restricted') {
      if (typeof e.team !== 'string' || genericDone.has(e.team)) continue;
      genericDone.add(e.team);
      const label = e.team === 'student' || e.team === 'system' ? 'A team' : teamShort(e.team);
      out.push({
        id: `${e.id}-private`,
        timestamp: e.timestamp,
        team: e.team,
        actorName: label,
        kind: 'note',
        title: `${label} keeps a private professional record`,
        detail: 'Some notes stay inside the team that wrote them. Other teams cannot see them.',
        sensitivity: 'shared',
        studentVisible: true,
      });
    } else if (e.studentVisible) {
      out.push(e);
    }
  }
  return out;
}

function isTeam(t: TimelineEvent['team']): t is DepartmentId {
  return t !== 'student' && t !== 'system';
}

/**
 * Duplicate-effort detection. Flag when 2+ distinct teams logged 'outreach' events for the same case within 72h
 * without a referral between them, OR when a case has no lead, OR when an involved team has an overdue next action.
 */
export function detectOverlaps(c: StudentCase, now: string): OverlapFlag[] {
  const flags: OverlapFlag[] = [];
  if (isClosed(c)) return flags;
  const nowMs = ms(now);
  const name = firstName(c);
  const events = [...c.timeline].sort(byTime);

  const outreach = events.filter((e) => e.kind === 'outreach' && isTeam(e.team));
  const referrals = events.filter((e) => e.kind === 'referral' || e.kind === 'referral_accepted');
  const leadMoves = events.filter((e) => e.kind === 'action' && e.title.startsWith(LEAD_MOVED_PREFIX));
  const seenPairs = new Set<string>();
  for (let i = 0; i < outreach.length; i++) {
    for (let j = i + 1; j < outreach.length; j++) {
      const a = outreach[i];
      const b = outreach[j];
      if (a.team === b.team) continue;
      const ta = ms(a.timestamp);
      const tb = ms(b.timestamp);
      if (tb - ta > HOURS_72_MS) continue;
      if (referrals.some((r) => ms(r.timestamp) > ta && ms(r.timestamp) < tb)) continue;
      // Resolved once the teams coordinated after the later outreach: a lead change, or a referral/acceptance by either team.
      const later = Math.max(ta, tb);
      if (leadMoves.some((e) => ms(e.timestamp) > later)) continue;
      if (referrals.some((r) => ms(r.timestamp) > later && (r.team === a.team || r.team === b.team))) continue;
      const teams = ([a.team, b.team] as DepartmentId[]).sort();
      const key = teams.join('+');
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      flags.push({
        id: `${c.id}:dup:${key}`,
        caseId: c.id,
        teams,
        severity: 'warning',
        message: `${teamShort(teams[0])} and ${teamShort(teams[1])} both contacted ${name} within 72 hours.`,
        suggestion: `Agree who speaks to ${name} next, so ${name} hears from one team and does not have to explain twice.`,
      });
    }
  }

  const hasLead = c.involvements.some((i) => i.role === 'lead' && i.status !== 'declined');
  if (!c.closure && !hasLead) {
    flags.push({
      id: `${c.id}:nolead`,
      caseId: c.id,
      teams: c.involvements.filter((i) => i.status !== 'declined').map((i) => i.team),
      severity: 'warning',
      message: `No team is leading ${name}'s case.`,
      suggestion: 'Name one lead team so there is a single point of contact.',
    });
  }

  if (!c.closure) {
    for (const i of c.involvements) {
      if (i.status !== 'active' && i.status !== 'invited') continue;
      if (!i.nextAction || !i.nextActionDueIso) continue;
      if (ms(i.nextActionDueIso) < nowMs) {
        flags.push({
          id: `${c.id}:overdue:${i.team}`,
          caseId: c.id,
          teams: [i.team],
          severity: 'warning',
          message: `${teamShort(i.team)} has an overdue next step: ${i.nextAction}.`,
          suggestion: `Ask ${i.staffName} to complete it or hand it to another team.`,
        });
      }
    }
  }

  return flags;
}

/**
 * Consent-minimised handover note. It is built only from fields the receiving team has been granted
 * (consent enabled and 'summary' / 'topics' shared). Restricted timeline content is never used.
 * `basis` only changes the closing sentence; it never widens what is included.
 */
export function buildHandoverNote(c: StudentCase, fromTeam: string, toTeam: string, basis?: ConsentBasis): string {
  const name = firstName(c);
  const consent = c.consentByDepartment[toTeam as DepartmentId];
  const granted = !!consent?.enabled;
  const mayHaveSummary = granted && consent.sharedFields.includes('summary');
  const mayHaveTopics = granted && consent.sharedFields.includes('topics');

  const parts: string[] = [`${teamName(fromTeam)} is referring ${name} to ${teamName(toTeam)}.`];

  const summary = mayHaveSummary ? c.passportSummary.trim() : '';
  const topics = mayHaveTopics ? (c.quizAnswers?.topics ?? []) : [];
  if (summary) parts.push(summary);
  if (topics.length > 0) parts.push(`What ${name} has said matters: ${topics.map((t) => TOPIC_LABELS[t]).join(', ')}.`);

  const shared = !!summary || topics.length > 0;
  if (!shared) {
    parts.push(
      `${name} ${NO_SUMMARY_PHRASE} with ${teamName(toTeam)} yet. ` +
        `${teamShort(fromTeam)} can explain why they are referring ${name} in their own words, and ${teamShort(toTeam)} can ask what ${name} is comfortable sharing.`,
    );
  }

  if (!shared) {
    parts.push('Nothing else from the record is included. Private notes are not included.');
  } else if (basis === 'student_consent') {
    parts.push(`${name} agreed to share this so the story does not need to be told again. Private notes are not included.`);
  } else if (basis === 'necessary') {
    parts.push(`Shared because it is necessary to support ${name}; ${name} has been told. Private notes are not included.`);
  } else if (basis === 'emergency') {
    parts.push(`Shared under emergency access; ${name} has been told and the reason is logged. Private notes are not included.`);
  } else {
    parts.push('Shared to support the referral. Private notes are not included.');
  }
  return parts.join(' ');
}

/**
 * Who may read a referral's handover note: the sending team, the receiving team, staff who currently have
 * summary access on the case, or staff with active emergency access. A withdrawn referral is unreadable.
 */
export function canReadHandoverNote(c: StudentCase, referral: Referral, staff: StaffUser, now: string): boolean {
  if (referral.status === 'withdrawn') return false;
  if (referral.caseId !== c.id) return false;
  if (staff.team === referral.fromTeam || staff.team === referral.toTeam) return true;
  const view = getStaffCaseView(c, staff, now);
  return view.emergencyAccessActive || view.fieldAccess.summary;
}

export function isTaskOverdue(t: CaseTask, now: string): boolean {
  return t.status === 'open' && ms(t.dueIso) < ms(now);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Leader panel metrics. storyRetellsAvoided = ACCEPTED referrals whose handoverNote carried real shared content (not the 'no summary shared' fallback). Closed cases are excluded from open-case and task figures; withdrawn referrals never count. */
export function computeLeaderMetrics(
  cases: StudentCase[],
  referrals: Referral[],
  tasks: CaseTask[],
  now: string,
): LeaderMetrics {
  const open = cases.filter((c) => !isClosed(c));
  const closedIds = new Set(cases.filter(isClosed).map((c) => c.id));
  const liveTasks = tasks.filter((t) => !closedIds.has(t.caseId));
  const activeTeams = (c: StudentCase) => c.involvements.filter((i) => i.status !== 'declined').length;
  const multi = open.filter((c) => activeTeams(c) >= 2);

  const responded = referrals.filter((r) => r.status === 'accepted' || r.status === 'declined');
  const accepted = referrals.filter((r) => r.status === 'accepted');

  const contactKinds = new Set(['outreach', 'appointment', 'referral_accepted', 'action', 'note']);
  const waits: number[] = [];
  for (const c of cases) {
    const events = [...c.timeline].sort(byTime);
    const start = events.find((e) => e.kind === 'intake');
    const startMs = start ? ms(start.timestamp) : ms(c.createdAt);
    const contact = events.find((e) => isTeam(e.team) && contactKinds.has(e.kind) && ms(e.timestamp) >= startMs);
    if (contact) waits.push((ms(contact.timestamp) - startMs) / 3_600_000);
  }

  const withLead = open.filter((c) => c.involvements.some((i) => i.role === 'lead' && i.status !== 'declined'));

  return {
    openCases: open.length,
    multiTeamCases: multi.length,
    avgTeamsPerMultiTeamCase: multi.length ? round1(multi.reduce((s, c) => s + activeTeams(c), 0) / multi.length) : 0,
    storyRetellsAvoided: accepted.filter((r) => {
      const note = r.handoverNote.trim();
      return note.length > 0 && !note.includes(NO_SUMMARY_PHRASE);
    }).length,
    referralAcceptRatePct: responded.length ? Math.round((accepted.length / responded.length) * 100) : null,
    avgHoursToFirstContact: waits.length ? round1(waits.reduce((s, w) => s + w, 0) / waits.length) : null,
    overdueTasks: liveTasks.filter((t) => isTaskOverdue(t, now)).length,
    openTasks: liveTasks.filter((t) => t.status === 'open').length,
    duplicateOutreachFlags: open.reduce((s, c) => s + detectOverlaps(c, now).filter((f) => f.id.includes(':dup:')).length, 0),
    casesWithNamedLeadPct: open.length ? Math.round((withLead.length / open.length) * 100) : 0,
    closedWithFollowUp: cases.filter((c) => c.closure && c.closure.followUpDueIso).length,
  };
}

/**
 * True when the lead team can no longer see anything of the student's passport: the student switched sharing off for the lead team,
 * or left it enabled with no shared fields. An active emergency grant does not count as consent. Useful for a "lead has no access" UI note.
 * Returns false when the case has no active lead (nothing to note).
 */
export function leadConsentWithdrawn(c: StudentCase, staffUsers: StaffUser[], now: string): boolean {
  void staffUsers;
  void now;
  const lead = c.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  if (!lead) return false;
  const consent = c.consentByDepartment[lead.team];
  return !consent?.enabled || consent.sharedFields.length === 0;
}

