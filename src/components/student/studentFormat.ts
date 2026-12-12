/**
 * Small presentation helpers shared by the student-facing components.
 * UK conventions: "9 Dec", 24-hour times, plain-language status wording.
 */
import { DEPARTMENTS_META } from '../../data/seedData';
import { ALL_PASSPORT_FIELDS, getStaffCaseView } from '../../engine/careTeam';
import {
  CaseInvolvement,
  DepartmentAccessEvent,
  DepartmentId,
  PassportField,
  StaffCaseView,
  StaffUser,
  StudentCase,
} from '../../types/waypoint';

export const FIELD_META: { id: PassportField; label: string; noun: string }[] = [
  { id: 'summary', label: 'Summary', noun: 'your summary' },
  { id: 'topics', label: 'Topics', noun: 'your topics' },
  { id: 'bookings', label: 'Bookings', noun: 'your bookings' },
  { id: 'checkins', label: 'Check-ins', noun: 'your check-ins' },
];

export function deptName(id: string): string {
  return DEPARTMENTS_META.find((d) => d.id === id)?.name ?? id;
}

export function deptShort(id: string): string {
  return DEPARTMENTS_META.find((d) => d.id === id)?.shortName ?? id;
}

/** "a, b and c" */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function firstNameOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts[0] === 'Dr' && parts[1]) return `Dr ${parts[1]}`;
  return parts[0] || name;
}

/* ---------- dates (UK style, 24-hour) ---------- */

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });

export function fmtDate(iso: string): string {
  return dayMonth.format(new Date(iso));
}
export function fmtTime(iso: string): string {
  return clock.format(new Date(iso));
}
export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)}, ${fmtTime(iso)}`;
}
export function fmtDayDateTime(iso: string): string {
  const d = new Date(iso);
  return `${weekday.format(d)} ${dayMonth.format(d)}, ${clock.format(d)}`;
}

function startOfDay(iso: string): number {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "today", "yesterday", "2 days ago", "in 3 days", otherwise "9 Dec". */
export function relativeDay(iso: string, nowIso: string): string {
  const diff = Math.round((startOfDay(nowIso) - startOfDay(iso)) / 86_400_000);
  if (diff === 0) return 'today';
  if (diff === 1) return 'yesterday';
  if (diff === -1) return 'tomorrow';
  if (diff > 1 && diff < 14) return `${diff} days ago`;
  if (diff < -1 && diff > -14) return `in ${-diff} days`;
  return fmtDate(iso);
}

/* ---------- team wording ---------- */

/** What each team does, in everyday words. */
export const TEAM_HELPS_WITH: Record<DepartmentId, string> = {
  counselling: 'Talking things through with someone who listens, and building a plan for how you feel.',
  academic: 'Extensions, deadlines and keeping your course on track.',
  financial: 'Money worries, bursaries and flexible payments.',
  disability: 'Study adjustments, quieter workspaces and exam arrangements.',
  peer_support: 'Friendly, informal chats with trained students.',
  workshops: 'Small group sessions on sleep, calm and focus.',
  residence: 'Your room, housing and living with others.',
  health: 'Your physical health, sleep and medication.',
  career: 'Placements, careers and what comes next.',
  international: 'Visas, settling in and being far from home.',
  chaplaincy: 'Quiet spaces and a listening ear, whatever you believe.',
  study_skills: 'Practical coaching on planning your work.',
};

const HELPING_LABEL: Partial<Record<DepartmentId, string>> = {
  academic: 'Helping with your deadline',
  disability: 'Helping with study adjustments',
  financial: 'Helping with money worries',
  residence: 'Helping with your housing',
  health: 'Helping with your health',
  peer_support: 'Offering peer support',
  workshops: 'Offering group sessions',
  study_skills: 'Helping you plan your work',
};

export function involvementStatusLabel(inv: CaseInvolvement): string {
  if (inv.status === 'declined') return 'Not involved';
  if (inv.status === 'invited') return 'Waiting to hear back';
  if (inv.status === 'completed') return 'Finished helping';
  if (inv.role === 'lead') return 'Leading your support';
  return HELPING_LABEL[inv.team] ?? 'Helping with your support';
}

export function involvementStatusDetail(inv: CaseInvolvement): string | null {
  if (inv.status === 'invited') return 'This team has been asked to help and has not replied yet.';
  if (inv.status === 'declined') return 'This team is not part of your plan.';
  return null;
}

export function staffRole(name: string, staffUsers: StaffUser[], team: DepartmentId): string | null {
  const s = staffUsers.find((u) => u.name === name) ?? staffUsers.find((u) => u.team === team && u.name === name);
  return s?.title ?? null;
}

/* ---------- next steps ---------- */

export interface NextStep {
  team: DepartmentId;
  what: string;
  whenIso: string;
  staffName: string;
}

/** Upcoming next steps for the student's care team, soonest first. Past-due steps come last. */
export function getNextSteps(c: StudentCase, nowIso: string): NextStep[] {
  const nowMs = Date.parse(nowIso);
  const steps: NextStep[] = c.involvements
    .filter((i) => i.status === 'active' && i.nextAction && i.nextActionDueIso)
    .map((i) => ({
      team: i.team,
      what: i.nextAction as string,
      whenIso: i.nextActionDueIso as string,
      staffName: i.staffName,
    }));
  return steps.sort((a, b) => {
    const ap = Date.parse(a.whenIso) < nowMs ? 1 : 0;
    const bp = Date.parse(b.whenIso) < nowMs ? 1 : 0;
    if (ap !== bp) return ap - bp;
    return Date.parse(a.whenIso) - Date.parse(b.whenIso);
  });
}

export function teamCounts(c: StudentCase): { involved: number; waiting: number } {
  const live = c.involvements.filter((i) => i.status !== 'declined');
  return { involved: live.length, waiting: live.filter((i) => i.status === 'invited').length };
}

export function plural(n: number, one: string, many: string = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/* ---------- staff voice to student voice ---------- */

const VERB_AGREEMENT: Record<string, string> = {
  is: 'are',
  has: 'have',
  was: 'were',
  does: 'do',
  doesn: 'don',
  isn: 'aren',
  hasn: 'haven',
  wasn: 'weren',
  finds: 'find',
  feels: 'feel',
  says: 'say',
  reports: 'report',
  wants: 'want',
  needs: 'need',
  worries: 'worry',
  struggles: 'struggle',
  mentions: 'mention',
  describes: 'describe',
  asks: 'ask',
  likes: 'like',
  prefers: 'prefer',
  sleeps: 'sleep',
  cannot: 'cannot',
};

/** Words that can legitimately follow a name without needing verb agreement. */
const NO_CHANGE_AFTER_NAME = new Set([
  'will', 'would', 'can', 'could', 'may', 'might', 'should', 'must', 'shall', 'cannot',
  'and', 'or', 'but', 'to', 'in', 'on', 'at', 'for', 'with', 'about', 'from', 'of', 'as', 'by', 'not', 'also',
  'then', 'now', 'still', 'just', 'already', 'always', 'never', 'recently', 'previously',
]);

const THIRD_PERSON_PRONOUN = /\b(she|he|her|hers|his|him|they|their|them|herself|himself|themself|themselves)\b/i;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- pronouns ---------- */

export interface PronounSet {
  subject: string;
  object: string;
  possessive: string;
}

/** From the student's pronouns field ("she/her", "he/him"). Anything else, or nothing, is "they/them/their". */
export function pronounsFor(c: { pronouns?: string }): PronounSet {
  const p = (c.pronouns ?? '').trim().toLowerCase();
  if (p.startsWith('she')) return { subject: 'she', object: 'her', possessive: 'her' };
  if (p.startsWith('he')) return { subject: 'he', object: 'him', possessive: 'his' };
  return { subject: 'they', object: 'them', possessive: 'their' };
}

/** Words after "her" that mean it is the object ("told her about"), not the possessive ("her deadline"). */
const OBJECT_FOLLOWERS = new Set(['about', 'to', 'in', 'on', 'at', 'for', 'with', 'from', 'of', 'and', 'or', 'but', 'as', 'by', 'if', 'so', 'when', 'while', 'that', 'because']);

/** Swap the student's own pronouns for her first name, so the name-based rewrite can turn them into "you". */
function nameForOwnPronouns(text: string, first: string, pronouns: string): string {
  const p = pronounsFor({ pronouns });
  let out = text.replace(new RegExp(`\\b${p.subject}\\b`, 'gi'), first);
  if (p.possessive === p.object) {
    out = out.replace(new RegExp(`\\b${p.object}\\b(\\s+([A-Za-z]+))?`, 'gi'), (_m, rest: string | undefined, next: string | undefined) => {
      const poss = !!next && !OBJECT_FOLLOWERS.has(next.toLowerCase());
      return `${first}${poss ? "\u2019s" : ''}${rest ?? ''}`;
    });
  } else {
    out = out.replace(new RegExp(`\\b${p.object}\\b`, 'gi'), first);
    out = out.replace(new RegExp(`\\b${p.possessive}\\b`, 'gi'), `${first}\u2019s`);
  }
  return out;
}

/**
 * Rewrite staff-voiced text ("Maya finds deadlines hard") so it speaks to the student ("you find deadlines hard").
 * Returns null when the sentence cannot be rewritten safely (third-person pronouns, or an unfamiliar present-tense
 * verb after the name), so callers can fall back to quoting the staff text.
 */
export function toSecondPerson(text: string, fullName: string, pronouns?: string): string | null {
  const full = fullName.trim();
  const first = full.split(/\s+/)[0];
  if (!first) return text;
  if (pronouns && /^(she|he)\b/i.test(pronouns.trim())) text = nameForOwnPronouns(text, first, pronouns);
  if (THIRD_PERSON_PRONOUN.test(text)) return null;
  let unsure = false;
  const nameRe = new RegExp(`\\b(?:${esc(full)}|${esc(first)})\\b(['\u2019]s)?(\\s+([A-Za-z\u2019']+))?`, 'g');
  const out = text.replace(nameRe, (_m, poss: string | undefined, _rest: string | undefined, next: string | undefined, offset: number) => {
    const atStart = offset === 0 || /[.!?]\s+$/.test(text.slice(0, offset));
    if (poss) return (atStart ? 'Your' : 'your') + (_rest ?? '');
    const subject = atStart ? 'You' : 'you';
    if (!next) return subject;
    const lower = next.toLowerCase().replace(/\u2019/g, "'");
    const stem = lower.split("'")[0];
    const mapped = lower.includes("'") ? VERB_AGREEMENT[stem] : VERB_AGREEMENT[lower];
    if (mapped) {
      const rest = lower.includes("'") ? next.slice(stem.length) : '';
      return `${subject} ${mapped}${rest}`;
    }
    // Regular past tense, modals and linking words need no change. Any other word ending in "s" may be a
    // present-tense third-person verb we do not know, so decline to rewrite.
    if (NO_CHANGE_AFTER_NAME.has(lower) || /ed$/.test(lower) || !/[^s]s$/.test(lower)) return `${subject} ${next}`;
    unsure = true;
    return `${subject} ${next}`;
  });
  if (unsure) return null;
  // A compound predicate ("you find ... and wants ...") needs the same agreement on the second verb.
  if (out !== text && /\b(you|You)\b/.test(out)) {
    const conj = /\b(and|but|or|who)\s+([a-z]+)\b/g;
    return out.replace(conj, (m, c: string, w: string) => (VERB_AGREEMENT[w] && w !== 'cannot' ? `${c} ${VERB_AGREEMENT[w]}` : m));
  }
  return out;
}

/** Referral reasons are written for staff. Speak to the student, or quote the staff text when unsure. */
export function referralReasonForStudent(reason: string, fullName: string, pronouns?: string): string {
  const rewritten = toSecondPerson(reason, fullName, pronouns);
  return rewritten ?? `Staff note: \u201C${reason}\u201D`;
}
/* ---------- what a team can see, asked of the engine ---------- */

export interface TeamAccessResult {
  /** Fields open to anyone on the team, including a live emergency grant. */
  access: Record<PassportField, boolean>;
  /** Names of staff holding a live emergency grant, with expiry. */
  emergencyGrants: { staffName: string; expiresIso: string }[];
}

/** Ask the engine what a real member of `team` would see on this case, so the UI always matches what staff get. */
export function getTeamAccess(
  c: StudentCase,
  staffUsers: StaffUser[],
  team: DepartmentId,
  nowIso: string
): TeamAccessResult {
  const members = staffUsers.filter((u) => u.team === team);
  // The engine reads just id and team, so a stand-in is enough for teams with no directory entries.
  const standIn: StaffUser = { id: `team-${team}`, name: deptName(team), team, title: 'Team member' };
  const views: StaffCaseView[] = (members.length ? members : [standIn]).map((m) => getStaffCaseView(c, m, nowIso));
  const base = views.find((v) => !v.emergencyAccessActive) ?? views[0];
  const emergencyView = views.find((v) => v.emergencyAccessActive);
  const nowMs = Date.parse(nowIso);
  const access = {} as Record<PassportField, boolean>;
  for (const f of ALL_PASSPORT_FIELDS) {
    access[f] = base.fieldAccess[f] || !!emergencyView?.fieldAccess[f];
  }
  const emergencyGrants = (c.emergencyAccess ?? [])
    .filter((g) => g.team === team && Date.parse(g.grantedAt) <= nowMs && nowMs < Date.parse(g.expiresIso))
    .map((g) => ({ staffName: g.staffName, expiresIso: g.expiresIso }));
  return { access, emergencyGrants };
}
/* ---------- access log: emergency entries ---------- */

export interface EmergencyLogInfo {
  emergency: boolean;
  /** The reason the staff member logged, when the note carries one. */
  reason: string | null;
}

/**
 * The store writes emergency grants as "Emergency access opened for 4 hours: <reason>" and later views under
 * a grant as "Viewed under emergency access". Both mention "emergency", so key off that text.
 * A later view has no reason of its own, so borrow it from the grant held by the same staff member.
 */
export function emergencyInfo(c: StudentCase, ev: DepartmentAccessEvent): EmergencyLogInfo {
  if (!/emergency/i.test(ev.note)) return { emergency: false, reason: null };
  const fromNote = /^Emergency access opened[^:]*:\s*(.+)$/i.exec(ev.note);
  if (fromNote) return { emergency: true, reason: fromNote[1].trim() };
  const grant = (c.emergencyAccess ?? []).find(
    (g) => g.staffName === ev.staffName && g.team === ev.departmentId && Date.parse(g.grantedAt) <= Date.parse(ev.timestamp)
  );
  return { emergency: true, reason: grant?.reason?.trim() || null };
}

/* ---------- consent history: stopped vs never shared ---------- */

/**
 * Fields the student has switched off for a team since they last shared them, read from the case timeline
 * (store titles: `stopped sharing "field" with Team`, `turned off sharing with Team`). A field never shared is absent,
 * so the UI can say "Not shared yet" for it and "You stopped sharing" for these.
 */
export function stoppedFields(c: StudentCase, team: DepartmentId): Set<PassportField> {
  const short = deptShort(team);
  const stopped = new Set<PassportField>();
  const events = (c.timeline ?? []).filter((e) => e.kind === 'consent' && e.team === 'student');
  for (const e of events) {
    const field = /(stopped|started) sharing "(\w+)" with (.+)$/.exec(e.title);
    if (field && field[3] === short) {
      const f = field[2] as PassportField;
      if (field[1] === 'stopped') stopped.add(f);
      else stopped.delete(f);
      continue;
    }
    const whole = /turned (on|off) sharing with (.+)$/.exec(e.title);
    if (whole && whole[2] === short && whole[1] === 'off') ALL_PASSPORT_FIELDS.forEach((f) => stopped.add(f));
  }
  return stopped;
}