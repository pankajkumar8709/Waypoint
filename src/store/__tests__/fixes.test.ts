import { describe, expect, it } from 'vitest';
import * as A from '../actions';
import { friendlyDate } from '../helpers';
import { createFreshState, isValidPersistedState, loadInitialState, PersistedState, STORAGE_KEY } from '../state';
import { SEED_VERSION } from '../../data/seedData';
import type { QuizAnswers } from '../../types/waypoint';

const staffAs = (s: PersistedState, id: string): PersistedState => A.setActiveStaffId(s, id);
const caseOf = (s: PersistedState, id: string) => {
  const c = s.cases.find((x) => x.id === id);
  if (!c) throw new Error(`precondition: case ${id} missing`);
  return c;
};
const staffOfTeam = (s: PersistedState, team: string) => {
  const u = s.staffUsers.find((x) => x.team === team);
  if (!u) throw new Error(`precondition: no staff on ${team}`);
  return u;
};
const ANSWERS: QuizAnswers = {
  topics: ['sleep', 'falling_behind'],
  mood: 1,
  sleep: 1,
  coping: 1,
  duration: 1,
  preference: 'one_to_one',
  safety: 'none',
  optionalNote: '',
};

describe('B1 consent survives check-ins', () => {
  it('re-submission keeps consentByDepartment exactly', () => {
    const s = createFreshState();
    const before = caseOf(s, 'stu-maya').consentByDepartment;
    expect(before.academic.enabled).toBe(true);
    const after = caseOf(A.applyQuizSubmission(s, 'stu-maya', ANSWERS, true), 'stu-maya').consentByDepartment;
    expect(after).toEqual(before);
  });
  it('first submission with no consent data starts all-off, and the flag enables nobody', () => {
    const s = createFreshState();
    const stripped: PersistedState = {
      ...s,
      cases: s.cases.map((c) => (c.id === 'stu-tessa' ? { ...c, consentByDepartment: {} as typeof c.consentByDepartment } : c)),
    };
    const after = caseOf(A.applyQuizSubmission(stripped, 'stu-tessa', ANSWERS, true), 'stu-tessa');
    const enabled = Object.values(after.consentByDepartment).filter((v) => v.enabled);
    expect(Object.keys(after.consentByDepartment).length).toBeGreaterThan(0);
    expect(enabled.length).toBe(0);
    expect(after.consentToShareQuiz).toBe(true);
  });
});

describe('E1 lead handling on re-submission', () => {
  it('does not reactivate a declined involvement nor demote the lead', () => {
    let s = createFreshState();
    const maya = caseOf(s, 'stu-maya');
    expect(maya.involvements.find((i) => i.team === 'financial')?.status).toBe('declined');
    const leadBefore = maya.involvements.find((i) => i.role === 'lead')!.team;
    // Force the recommended team to be the declined one.
    const inv = A.ensureLead(s, maya.involvements, 'financial');
    expect(inv.find((i) => i.team === 'financial')!.status).toBe('declined');
    expect(inv.find((i) => i.role === 'lead')!.team).toBe(leadBefore);
    s = A.applyQuizSubmission(s, 'stu-maya', ANSWERS, true);
    const after = caseOf(s, 'stu-maya');
    expect(after.involvements.filter((i) => i.role === 'lead').length).toBe(1);
    expect(after.involvements.find((i) => i.role === 'lead')!.team).toBe(leadBefore);
    expect(after.involvements.find((i) => i.team === 'financial')!.status).toBe('declined');
  });
  it('adds an uninvolved recommended team as invited contributing when a lead exists, lead when none', () => {
    const s = createFreshState();
    const maya = caseOf(s, 'stu-maya');
    const withLead = A.ensureLead(s, maya.involvements.filter((i) => i.team !== 'health'), 'health');
    const added = withLead.find((i) => i.team === 'health')!;
    expect(added.role).toBe('contributing');
    expect(added.status).toBe('invited');
    const none = A.ensureLead(s, [], 'health');
    expect(none[0].role).toBe('lead');
    expect(none[0].status).toBe('active');
  });
});

describe('persona does not touch Maya', () => {
  it.each(['mild', 'moderate', 'severe', 'safety'] as const)('%s loads into the demo case only', (id) => {
    const s = createFreshState();
    const mayaBefore = JSON.stringify(caseOf(s, 'stu-maya'));
    const next = A.loadDemoPersonaCase(s, id, true);
    expect(next.activeStudentId).toBe(A.DEMO_PERSONA_CASE_ID);
    expect(JSON.stringify(caseOf(next, 'stu-maya'))).toBe(mayaBefore);
    const demo = caseOf(next, A.DEMO_PERSONA_CASE_ID);
    expect(demo.name).toContain('(demo)');
    expect(demo.quizCompleted).toBe(true);
    expect(Object.values(demo.consentByDepartment).some((v) => v.enabled)).toBe(false);
    // other cases untouched too
    expect(next.cases.length).toBe(s.cases.length + 1);
  });
  it('replaces the previous demo case and its booking instead of piling up', () => {
    let s = A.loadDemoPersonaCase(createFreshState(), 'severe', true);
    expect(caseOf(s, A.DEMO_PERSONA_CASE_ID).booking).not.toBeNull();
    s = A.loadDemoPersonaCase(s, 'mild', true);
    expect(s.cases.filter((c) => c.id === A.DEMO_PERSONA_CASE_ID).length).toBe(1);
    const held = s.counsellors.flatMap((k) => k.slots).filter((sl) => sl.bookedStudentId === A.DEMO_PERSONA_CASE_ID);
    expect(held.length).toBe(caseOf(s, A.DEMO_PERSONA_CASE_ID).booking ? 1 : 0);
  });
  it('pre-fill mode creates a blank demo case and does not submit', () => {
    const next = A.loadDemoPersonaCase(createFreshState(), 'moderate', false);
    expect(next.activeStudentId).toBe(A.DEMO_PERSONA_CASE_ID);
    expect(caseOf(next, A.DEMO_PERSONA_CASE_ID).quizCompleted).toBe(false);
  });
});

describe('E2/E3 closeCase and reopenCase', () => {
  const openCaseWithPending = () => {
    const s = createFreshState();
    const maya = caseOf(s, 'stu-maya');
    expect(s.referrals.some((r) => r.caseId === 'stu-maya' && r.status === 'pending')).toBe(true);
    expect(maya.involvements.some((i) => i.status === 'invited')).toBe(true);
    expect(s.tasks.some((t) => t.caseId === 'stu-maya' && t.status === 'open')).toBe(true);
    return s;
  };
  it('withdraws pending referrals, declines invites, closes tasks and notes the timeline', () => {
    const s = openCaseWithPending();
    const out = A.closeCase(s, 'stu-maya', 'supported_and_stable', 'All settled');
    expect(out.result.ok).toBe(true);
    const n = out.state;
    expect(n.referrals.filter((r) => r.caseId === 'stu-maya' && r.status === 'pending').length).toBe(0);
    expect(n.referrals.find((r) => r.id === 'ref-maya-disability')!.status).toBe('withdrawn');
    const dis = caseOf(n, 'stu-maya').involvements.find((i) => i.team === 'disability')!;
    expect(dis.status).toBe('declined');
    expect(dis.declinedBy).toBe('team');
    expect(n.tasks.filter((t) => t.caseId === 'stu-maya' && t.status === 'open').length).toBe(0);
    expect(n.tasks.find((t) => t.id === 'task-maya-1')!.completedAt).toBeTruthy();
    expect(caseOf(n, 'stu-maya').timeline.some((e) => e.title.includes('open task'))).toBe(true);
    // other cases' tasks untouched
    expect(n.tasks.find((t) => t.id === 'task-elena-2')!.status).toBe('open');
  });
  it('respondToReferral fails on a closed case and on a withdrawn referral', () => {
    const closed = A.closeCase(openCaseWithPending(), 'stu-maya', 'supported_and_stable', 'All settled').state;
    const dis = staffAs(closed, staffOfTeam(closed, 'disability').id);
    const res = A.respondToReferral(dis, 'ref-maya-disability', 'accept');
    expect(res.result.ok).toBe(false);
    expect(res.result.message.length).toBeGreaterThan(10);
  });
  it('lead can reopen; non-lead cannot; reopen clears closure and logs', () => {
    const closed = A.closeCase(openCaseWithPending(), 'stu-maya', 'supported_and_stable', 'All settled').state;
    expect(caseOf(closed, 'stu-maya').closure).toBeTruthy();
    const other = staffAs(closed, staffOfTeam(closed, 'academic').id);
    expect(A.reopenCase(other, 'stu-maya', 'Needs more').result.ok).toBe(false);
    expect(A.reopenCase(closed, 'stu-maya', '  ').result.ok).toBe(false);
    const out = A.reopenCase(closed, 'stu-maya', 'Student asked for more help');
    expect(out.result.ok).toBe(true);
    const c = caseOf(out.state, 'stu-maya');
    expect(c.status).not.toBe('resolved');
    expect(c.closure).toBeUndefined();
    const last = c.timeline[c.timeline.length - 1];
    expect(last.kind).toBe('action');
    expect(last.title).toBe('Case reopened');
    expect(c.auditTrail[0].action).toBe('Case reopened');
    expect(A.reopenCase(out.state, 'stu-maya', 'again').result.ok).toBe(false);
  });
  it('a new check-in on a closed case reopens it', () => {
    const sam = caseOf(createFreshState(), 'stu-sam');
    expect(sam.status).toBe('resolved');
    const s = A.applyQuizSubmission(createFreshState(), 'stu-sam', ANSWERS, true);
    const c = caseOf(s, 'stu-sam');
    expect(c.status).not.toBe('resolved');
    expect(c.closure).toBeUndefined();
    expect(c.timeline.some((e) => e.title === 'Case reopened')).toBe(true);
  });
});

describe('E4 consent revocation withdraws referrals', () => {
  it('turning a team off withdraws pending student_consent referrals and drops the invite', () => {
    const s = createFreshState();
    const ref = s.referrals.find((r) => r.id === 'ref-maya-disability')!;
    expect(ref.status).toBe('pending');
    expect(ref.consentBasis).toBe('student_consent');
    const n = A.toggleDepartmentConsent(s, 'stu-maya', 'disability');
    expect(caseOf(n, 'stu-maya').consentByDepartment.disability.enabled).toBe(false);
    expect(n.referrals.find((r) => r.id === ref.id)!.status).toBe('withdrawn');
    const inv = caseOf(n, 'stu-maya').involvements.find((i) => i.team === 'disability')!;
    expect(inv.status).toBe('declined');
    expect(inv.declinedBy).toBe('student');
    const ev = caseOf(n, 'stu-maya').timeline.find((e) => e.title.includes('You withdrew sharing with'))!;
    expect(ev.studentVisible).toBe(true);
    expect(ev.sensitivity).toBe('shared');
    const dis = staffAs(n, staffOfTeam(n, 'disability').id);
    expect(A.respondToReferral(dis, ref.id, 'accept').result.ok).toBe(false);
  });
  it('removing the summary field also withdraws; an active team stays involved', () => {
    const s = createFreshState();
    const n = A.toggleDepartmentField(s, 'stu-maya', 'disability', 'summary');
    expect(n.referrals.find((r) => r.id === 'ref-maya-disability')!.status).toBe('withdrawn');
    const m = A.toggleDepartmentConsent(s, 'stu-maya', 'academic');
    expect(caseOf(m, 'stu-maya').involvements.find((i) => i.team === 'academic')!.status).toBe('active');
  });
  it('removing an unrelated field does not withdraw', () => {
    const s = createFreshState();
    const n = A.toggleDepartmentField(s, 'stu-maya', 'disability', 'bookings');
    expect(n.referrals.find((r) => r.id === 'ref-maya-disability')!.status).toBe('pending');
  });
  it('team decline marks declinedBy team', () => {
    const s = createFreshState();
    const dis = staffAs(s, staffOfTeam(s, 'disability').id);
    const out = A.respondToReferral(dis, 'ref-maya-disability', 'decline', 'No capacity');
    expect(out.result.ok).toBe(true);
    expect(caseOf(out.state, 'stu-maya').involvements.find((i) => i.team === 'disability')!.declinedBy).toBe('team');
  });
});

describe('E6 lead transfer title', () => {
  it("writes an 'action' event starting 'Lead moved'", () => {
    const s = createFreshState();
    const elena = caseOf(s, 'stu-elena');
    expect(elena.involvements.find((i) => i.team === 'academic')!.status).toBe('active');
    const out = A.transferLead(s, 'stu-elena', 'academic');
    expect(out.result.ok).toBe(true);
    const tl = caseOf(out.state, 'stu-elena').timeline;
    const ev = tl[tl.length - 1];
    expect(ev.kind).toBe('action');
    expect(ev.title.startsWith('Lead moved')).toBe(true);
  });
});

describe('M6 authorization', () => {
  it('override: lead team only, and no silent team change', () => {
    const s = createFreshState();
    const elena = caseOf(s, 'stu-elena');
    expect(elena.involvements.find((i) => i.role === 'lead')!.team).toBe('counselling');
    const academic = staffAs(s, staffOfTeam(s, 'academic').id);
    expect(A.staffOverrideCase(academic, 'stu-elena', { urgency: 'moderate' }, 'x').result.ok).toBe(false);
    const lead = s; // active staff is counselling
    const team = A.staffOverrideCase(lead, 'stu-elena', { assignedTeam: 'financial' }, 'try');
    expect(team.result.ok).toBe(false);
    expect(caseOf(team.state, 'stu-elena').assignedTeam).toBe(elena.assignedTeam);
    expect(caseOf(team.state, 'stu-elena').involvements.some((i) => i.team === 'financial')).toBe(false);
    const ok = A.staffOverrideCase(lead, 'stu-elena', { urgency: 'moderate' }, 'Reassessed');
    expect(ok.result.ok).toBe(true);
    expect(caseOf(ok.state, 'stu-elena').urgency).toBe('moderate');
    expect(A.staffOverrideCase(lead, 'stu-elena', { urgency: 'mild' }, '  ').result.ok).toBe(false);
  });
  it('emergency grant holder may override', () => {
    let s = staffAs(createFreshState(), staffOfTeam(createFreshState(), 'residence').id);
    s = A.requestEmergencyAccess(s, 'stu-elena', 'Welfare concern raised by warden').state;
    expect(A.staffOverrideCase(s, 'stu-elena', { urgency: 'moderate' }, 'Welfare').result.ok).toBe(true);
  });
  it('audit visibility: lead or emergency only', () => {
    const s = createFreshState();
    const c = caseOf(s, 'stu-elena');
    const claire = staffOfTeam(s, 'counselling');
    const priya = staffOfTeam(s, 'academic');
    expect(A.canViewAudit(c, claire, s.simulatedNow)).toBe(true);
    expect(A.canViewAudit(c, priya, s.simulatedNow)).toBe(false);
    const granted = A.requestEmergencyAccess(staffAs(s, priya.id), 'stu-elena', 'Welfare concern, cannot reach').state;
    expect(A.canViewAudit(caseOf(granted, 'stu-elena'), priya, granted.simulatedNow)).toBe(true);
  });
  it('confirming a severe booking acknowledges only the severe_auto_book alert', () => {
    const base = createFreshState();
    const elena = caseOf(base, 'stu-elena');
    expect(elena.booking).not.toBeNull();
    const mk = (id: string, type: 'severe_auto_book' | 'safety_flag') => ({
      id, studentId: 'stu-elena', studentName: elena.name, type, message: 'm', createdAt: base.simulatedNow, acknowledged: false,
    });
    const s: PersistedState = { ...base, alerts: [mk('a-sev', 'severe_auto_book'), mk('a-safe', 'safety_flag'), ...base.alerts] };
    const out = A.staffConfirmSevereBooking(s, 'stu-elena');
    expect(out.result.ok).toBe(true);
    expect(out.state.alerts.find((a) => a.id === 'a-sev')!.acknowledged).toBe(true);
    expect(out.state.alerts.find((a) => a.id === 'a-safe')!.acknowledged).toBe(false);
  });
  it('non-lead, non-duty staff cannot confirm or acknowledge', () => {
    const base = createFreshState();
    const alert = {
      id: 'a-x', studentId: 'stu-elena', studentName: 'Elena', type: 'severe_auto_book' as const, message: 'm',
      createdAt: base.simulatedNow, acknowledged: false,
    };
    const s = staffAs({ ...base, alerts: [alert, ...base.alerts] }, staffOfTeam(base, 'financial').id);
    expect(A.staffConfirmSevereBooking(s, 'stu-elena').result.ok).toBe(false);
    expect(A.staffAcknowledgeAlert(s, 'a-x').result.ok).toBe(false);
    const duty = staffAs(s, staffOfTeam(base, 'health').id);
    expect(A.staffAcknowledgeAlert(duty, 'a-x').result.ok).toBe(true);
  });
});

describe('E8 emergency access cap and access log', () => {
  it('caps at 2 per staff per case per day and logs into departmentAccessLog', () => {
    let s = createFreshState();
    const reason = 'Student not answering, welfare check';
    const first = A.requestEmergencyAccess(s, 'stu-elena', reason);
    expect(first.result.ok).toBe(true);
    s = first.state;
    const logged = caseOf(s, 'stu-elena').departmentAccessLog[0];
    expect(logged.note).toContain('Emergency');
    expect(logged.departmentId).toBe(s.staffUsers.find((u) => u.id === s.activeStaffId)!.team);
    s = A.requestEmergencyAccess(s, 'stu-elena', reason).state;
    const third = A.requestEmergencyAccess(s, 'stu-elena', reason);
    expect(third.result.ok).toBe(false);
    expect(caseOf(third.state, 'stu-elena').emergencyAccess.length).toBe(caseOf(s, 'stu-elena').emergencyAccess.length);
    // next day resets
    const tomorrow = A.advanceSimulatedTime(s, 1);
    expect(A.requestEmergencyAccess(tomorrow, 'stu-elena', reason).result.ok).toBe(true);
  });
});

describe('createReferral basis handling', () => {
  it('student_consent needs summary or topics shared', () => {
    const s = createFreshState();
    const maya = caseOf(s, 'stu-maya');
    expect(maya.involvements.find((i) => i.team === 'counselling')!.status).toBe('active');
    const stripped: PersistedState = {
      ...s,
      cases: s.cases.map((c) =>
        c.id === 'stu-maya'
          ? { ...c, consentByDepartment: { ...c.consentByDepartment, health: { enabled: true, sharedFields: ['bookings' as const] } } }
          : c
      ),
    };
    const res = A.createReferral(stripped, { caseId: 'stu-maya', toTeam: 'health', reason: 'r', consentBasis: 'student_consent' });
    expect(res.result.ok).toBe(false);
    expect(res.state.referrals.length).toBe(s.referrals.length);
  });
  it('necessary basis tells the student plainly', () => {
    const s = createFreshState();
    const out = A.createReferral(s, { caseId: 'stu-tessa', toTeam: 'financial', reason: 'Risk of eviction', consentBasis: 'necessary' });
    expect(out.result.ok).toBe(true);
    const msg = out.state.messages[0];
    expect(msg.studentId).toBe('stu-tessa');
    expect(msg.body).toContain('without waiting for your opt-in');
    expect(msg.body).toContain('ask');
  });
  it('accept message uses a friendly date', () => {
    const s = createFreshState();
    const dis = staffAs(s, staffOfTeam(s, 'disability').id);
    const out = A.respondToReferral(dis, 'ref-maya-disability', 'accept');
    expect(out.result.ok).toBe(true);
    expect(out.result.message).toMatch(/due [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}\./);
    expect(out.result.message).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(friendlyDate('2026-12-16T09:00:00')).toBe('Wed 16 Dec');
  });
});

describe('E10 persistence validation', () => {
  it('key includes the seed version', () => {
    expect(STORAGE_KEY).toBe(`waypoint_nwa_state_v2_${SEED_VERSION}`);
  });
  const mutate = (fn: (s: PersistedState) => unknown) => fn(structuredClone(createFreshState()));
  it('rejects bad referral shape, consent shape, missing tierLabels, empty staff', () => {
    expect(isValidPersistedState(createFreshState())).toBe(true);
    const badRef = mutate((s) => ({ ...s, referrals: [{ ...s.referrals[0], handoverNote: 5 }] }));
    const badStatus = mutate((s) => ({ ...s, referrals: [{ ...s.referrals[0], status: 'zzz' }] }));
    const badConsent = mutate((s) => ({
      ...s,
      cases: s.cases.map((c, i) => (i === 0 ? { ...c, consentByDepartment: { counselling: { enabled: true } } } : c)),
    }));
    const noTiers = mutate((s) => ({ ...s, rulesConfig: { ...s.rulesConfig, tierLabels: undefined } }));
    const noStaff = mutate((s) => ({ ...s, staffUsers: [] }));
    for (const bad of [badRef, badStatus, badConsent, noTiers, noStaff]) {
      expect(isValidPersistedState(bad)).toBe(false);
      const loaded = loadInitialState({ getItem: () => JSON.stringify(bad) });
      expect(isValidPersistedState(loaded)).toBe(true);
      expect(loaded.staffUsers.length).toBeGreaterThan(0);
    }
  });
});
