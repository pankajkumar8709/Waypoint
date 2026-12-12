import { describe, expect, it } from 'vitest';
import * as A from '../actions';
import { createFreshState, PersistedState } from '../state';
import { leadConsentWithdrawn } from '../../engine/careTeam';
import type { QuizAnswers } from '../../types/waypoint';

const caseOf = (s: PersistedState, id: string) => {
  const c = s.cases.find((x) => x.id === id);
  if (!c) throw new Error(`precondition: case ${id} missing`);
  return c;
};
const LIGHT: QuizAnswers = {
  topics: ['sleep'],
  mood: 0,
  sleep: 0,
  coping: 0,
  duration: 0,
  preference: 'self_help',
  safety: 'none',
  optionalNote: '',
} as unknown as QuizAnswers;
const HEAVY: QuizAnswers = {
  topics: ['sleep', 'falling_behind'],
  mood: 3,
  sleep: 3,
  coping: 3,
  duration: 3,
  preference: 'one_to_one',
  safety: 'none',
  optionalNote: '',
} as unknown as QuizAnswers;
const SAFETY: QuizAnswers = { ...HEAVY, safety: 'active' } as unknown as QuizAnswers;

describe('D3 retake on a case with a shared summary', () => {
  it('light retake keeps urgency, summary, booking, status and teams (Maya)', () => {
    const s = createFreshState();
    const before = caseOf(s, 'stu-maya');
    expect(before.passportSummaryConfirmed).toBe(true);
    const after = caseOf(A.applyQuizSubmission(s, 'stu-maya', LIGHT, true), 'stu-maya');
    expect(after.urgency).toBe(before.urgency);
    expect(after.passportSummary).toBe(before.passportSummary);
    expect(after.passportSummaryConfirmed).toBe(true);
    expect(after.involvements).toEqual(before.involvements);
    expect(after.assignedTeam).toBe(before.assignedTeam);
    expect(after.status).toBe(before.status);
    expect(after.booking).toEqual(before.booking);
    expect(after.triageResult).toEqual(before.triageResult);
    expect(after.timeline.some((e) => e.title.startsWith('You updated your check-in; your shared summary was not changed'))).toBe(true);
  });

  it('safety retake still escalates immediately', () => {
    const s = createFreshState();
    const out = A.applyQuizSubmission(s, 'stu-maya', SAFETY, true);
    const after = caseOf(out, 'stu-maya');
    expect(after.urgency).toBe('safety');
    expect(after.status).toBe('immediate_care');
    expect(out.alerts.some((a) => a.studentId === 'stu-maya' && a.type === 'safety_flag')).toBe(true);
    expect(after.passportSummary).toBe(caseOf(s, 'stu-maya').passportSummary);
    expect(after.involvements.filter((i) => i.role === 'lead').length).toBe(1);
  });

  it('does not invite new teams when lead and 2+ teams are active', () => {
    const s = createFreshState();
    const before = caseOf(s, 'stu-maya');
    const after = caseOf(A.applyQuizSubmission(s, 'stu-maya', HEAVY, true), 'stu-maya');
    expect(after.involvements.map((i) => i.team).sort()).toEqual(before.involvements.map((i) => i.team).sort());
  });
});

describe('D8 emergency prefix', () => {
  it('access log note starts with "Emergency access: "', () => {
    const s = createFreshState();
    const out = A.requestEmergencyAccess(s, 'stu-elena', 'Student not answering, welfare check');
    expect(caseOf(out.state, 'stu-elena').departmentAccessLog[0].note).toBe('Emergency access: Student not answering, welfare check');
  });
});

describe('D10 leadConsentWithdrawn', () => {
  it('detects disabled or empty consent for the lead team', () => {
    const s = createFreshState();
    const c = caseOf(s, 'stu-maya');
    const lead = c.involvements.find((i) => i.role === 'lead')!.team;
    const withConsent = (enabled: boolean, sharedFields: typeof c.consentByDepartment.academic.sharedFields) => ({
      ...c,
      consentByDepartment: { ...c.consentByDepartment, [lead]: { enabled, sharedFields } },
    });
    expect(leadConsentWithdrawn(withConsent(true, ['summary']), s.staffUsers, s.simulatedNow)).toBe(false);
    expect(leadConsentWithdrawn(withConsent(false, ['summary']), s.staffUsers, s.simulatedNow)).toBe(true);
    expect(leadConsentWithdrawn(withConsent(true, []), s.staffUsers, s.simulatedNow)).toBe(true);
  });
});

describe('ActionResult returns', () => {
  it('staffRecordPassportView logs then reports already logged', () => {
    let s = createFreshState();
    const staff = s.staffUsers.find((u) => caseOf(s, 'stu-maya').involvements.some((i) => i.team === u.team && i.role === 'lead'))!;
    s = A.setActiveStaffId(s, staff.id);
    const first = A.staffRecordPassportView(s, 'stu-maya');
    expect(first.result.ok).toBe(true);
    expect(first.result.message.startsWith('Logged: ')).toBe(true);
    const second = A.staffRecordPassportView(first.state, 'stu-maya');
    expect(second.result.message).toBe('Already logged');
  });
});
