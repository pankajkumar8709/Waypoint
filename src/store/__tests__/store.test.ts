import { describe, expect, it } from 'vitest';
import * as A from '../actions';
import { makeId } from '../helpers';
import { createFreshState, isValidPersistedState, loadInitialState, PersistedState, STORAGE_KEY } from '../state';

const staffAs = (s: PersistedState, id: string): PersistedState => A.setActiveStaffId(s, id);

describe('state loading', () => {
  it('falls back to fresh state on junk, old shapes and throwing storage', () => {
    const mk = (v: string | null) => ({ getItem: () => v });
    expect(isValidPersistedState(loadInitialState(mk('{not json')))).toBe(true);
    expect(isValidPersistedState(loadInitialState(mk(JSON.stringify({ cases: [], counsellors: [] }))))).toBe(true);
    expect(loadInitialState({ getItem: () => { throw new Error('denied'); } }).cases.length).toBeGreaterThan(0);
    expect(loadInitialState(null).staffUsers.length).toBeGreaterThan(0);
    const v1 = createFreshState();
    const bad = { ...v1, cases: v1.cases.map((c) => ({ ...c, involvements: undefined })) };
    expect(isValidPersistedState(bad)).toBe(false);
    expect(STORAGE_KEY.startsWith('waypoint_nwa_state_v2_')).toBe(true);
  });
  it('round-trips a valid state', () => {
    const s = createFreshState();
    expect(loadInitialState({ getItem: () => JSON.stringify(s) }).activeStaffId).toBe(s.activeStaffId);
  });
});

describe('ids', () => {
  it('never collide in a tight loop', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => makeId('x', '2026-12-14T11:00:00')));
    expect(ids.size).toBe(2000);
  });
});

describe('consent enforcement', () => {
  it('blocks a student_consent referral when the student has not enabled the team', () => {
    const s = createFreshState();
    const c = s.cases.find((x) => !x.consentByDepartment.financial.enabled)!;
    const { result, state } = A.createReferral(s, { caseId: c.id, toTeam: 'financial', reason: 'x', consentBasis: 'student_consent' });
    expect(result.ok).toBe(false);
    expect(state.referrals.length).toBe(s.referrals.length);
  });
  it("'necessary' needs a reason and is audited", () => {
    const s = createFreshState();
    const c = s.cases.find((x) => x.involvements.some((i) => i.team === 'counselling' && i.status === 'active') && !x.involvements.some((i) => i.team === 'financial' && i.status !== 'declined'))!;
    expect(A.createReferral(s, { caseId: c.id, toTeam: 'financial', reason: ' ', consentBasis: 'necessary' }).result.ok).toBe(false);
    const out = A.createReferral(s, { caseId: c.id, toTeam: 'financial', reason: 'Risk of eviction', consentBasis: 'necessary' });
    expect(out.result.ok).toBe(true);
    const after = out.state.cases.find((x) => x.id === c.id)!;
    expect(after.auditTrail[0].action).toContain('without opt-in');
    expect(after.involvements.find((i) => i.team === 'financial')?.status).toBe('invited');
    expect(out.state.messages[0].studentId).toBe(c.id);
  });
  it('revoking consent immediately reduces what staff see', async () => {
    const { getStaffCaseView } = await import('../../engine/careTeam');
    let s = createFreshState();
    const c = s.cases.find((x) => x.consentByDepartment.counselling.enabled)!;
    const staff = s.staffUsers.find((u) => u.team === 'counselling')!;
    const before = getStaffCaseView(c, staff, s.simulatedNow);
    s = A.toggleDepartmentConsent(s, c.id, 'counselling');
    const c2 = s.cases.find((x) => x.id === c.id)!;
    const after = getStaffCaseView(c2, staff, s.simulatedNow);
    expect(Object.values(before.fieldAccess).some(Boolean)).toBe(true);
    expect(Object.values(after.fieldAccess).some(Boolean)).toBe(false);
    expect(c2.timeline[c2.timeline.length - 1].kind).toBe('consent');
  });
});

describe('referral lifecycle', () => {
  it('only the receiving team can respond; accept creates a task', () => {
    let s = createFreshState();
    const c = s.cases.find((x) => x.id === 'stu-tessa')!;
    expect(c.involvements.some((i) => i.team === 'academic')).toBe(false);
    const made = A.createReferral(s, { caseId: c.id, toTeam: 'academic', reason: 'Extension help', consentBasis: 'necessary' });
    expect(made.result.ok).toBe(true);
    s = made.state;
    const ref = s.referrals[0];
    expect(A.respondToReferral(s, ref.id, 'accept').result.ok).toBe(false);
    s = staffAs(s, s.staffUsers.find((u) => u.team === 'academic')!.id);
    expect(A.respondToReferral(s, ref.id, 'decline', '').result.ok).toBe(false);
    const out = A.respondToReferral(s, ref.id, 'accept');
    expect(out.result.ok).toBe(true);
    expect(out.state.tasks[0].title).toContain(c.name);
    expect(out.state.cases.find((x) => x.id === c.id)!.involvements.find((i) => i.team === 'academic')!.status).toBe('active');
  });
});

describe('emergency access, closure', () => {
  it('requires a real reason and expires 4h later', () => {
    const s = createFreshState();
    const c = s.cases[0];
    expect(A.requestEmergencyAccess(s, c.id, 'short').result.ok).toBe(false);
    const out = A.requestEmergencyAccess(s, c.id, 'Student not answering, welfare check');
    const g = out.state.cases.find((x) => x.id === c.id)!.emergencyAccess[0];
    expect(new Date(g.expiresIso).getTime() - new Date(g.grantedAt).getTime()).toBe(4 * 3600000);
  });
  it('only lead staff can close', () => {
    const s = createFreshState();
    const c = s.cases.find((x) => x.involvements.some((i) => i.role === 'lead' && i.team === 'counselling') && x.status !== 'resolved')!;
    const other = staffAs(s, s.staffUsers.find((u) => u.team !== 'counselling')!.id);
    expect(A.closeCase(other, c.id, 'supported_and_stable', 'done').result.ok).toBe(false);
    const out = A.closeCase(s, c.id, 'supported_and_stable', 'Stable and engaged');
    expect(out.result.ok).toBe(true);
    expect(out.state.cases.find((x) => x.id === c.id)!.status).toBe('resolved');
  });
});

describe('scheduler bug fixes', () => {
  it('quiz resubmission releases the previous slot (no orphans)', () => {
    let s = createFreshState();
    const c = s.cases.find((x) => x.booking)!;
    const slotId = c.booking!.slotId;
    // A case whose summary is shared keeps its booking on a lighter retake (D3), so make this one unshared.
    s = { ...s, cases: s.cases.map((x) => (x.id === c.id ? { ...x, passportSummaryConfirmed: false } : x)) };
    s = A.applyQuizSubmission(
      s,
      c.id,
      { topics: ['sleep'], mood: 0, sleep: 0, coping: 0, duration: 0, preference: 'self_guided', safety: 'none' },
      false
    );
    const held = s.counsellors.flatMap((k) => k.slots).find((sl) => sl.id === slotId)!;
    expect(held.bookedStudentId).not.toBe(c.id);
    const owned = s.counsellors.flatMap((k) => k.slots).filter((sl) => sl.bookedStudentId === c.id);
    expect(owned.length).toBe(s.cases.find((x) => x.id === c.id)!.booking ? 1 : 0);
  });
  it('demo cancel is deterministic and pure', () => {
    const s = createFreshState();
    const a = A.triggerDemoCancelSlot(s);
    const b = A.triggerDemoCancelSlot(s);
    expect(a.result.ok).toBe(true);
    expect(a.result.message).toBe(b.result.message);
    expect(s.cases.find((c) => c.booking)).toBeTruthy(); // input untouched
  });
  it('accepting a slot that was taken does not double-book and declines the offer', () => {
    let s = createFreshState();
    const out = A.triggerDemoCancelSlot(s);
    s = out.state;
    const offer = s.backfillOffers[0]!;
    expect(offer).toBeTruthy();
    // someone else grabs the slot
    s = {
      ...s,
      counsellors: s.counsellors.map((k) => ({
        ...k,
        slots: k.slots.map((sl) => (sl.id === offer.slotId ? { ...sl, status: 'booked' as const, bookedStudentId: 'other' } : sl)),
      })),
    };
    const res = A.acceptBackfillOffer(s, offer.id);
    expect(res.result.ok).toBe(false);
    expect(res.state.backfillOffers.find((o) => o.id === offer.id)!.status).toBe('declined');
    const slot = res.state.counsellors.flatMap((k) => k.slots).find((sl) => sl.id === offer.slotId)!;
    expect(slot.bookedStudentId).toBe('other');
  });
  it('declined offers cascade once', () => {
    let s = createFreshState();
    s = A.triggerDemoCancelSlot(s).state;
    const first = s.backfillOffers[0]!;
    expect(first).toBeTruthy();
    s = A.declineBackfillOffer(s, first.id);
    const cascaded = s.backfillOffers.filter((o) => o.id.startsWith('backfill-casc'));
    expect(cascaded.length).toBeLessThanOrEqual(1);
    if (cascaded[0]) {
      expect(cascaded[0].offeredToStudentId).not.toBe(first.offeredToStudentId);
      const after = A.declineBackfillOffer(s, cascaded[0].id);
      expect(after.backfillOffers.filter((o) => o.id.startsWith('backfill-casc')).length).toBe(1);
    }
  });
  it('advancing time labels correctly and does not message everyone', () => {
    const s = createFreshState();
    const a = A.advanceSimulatedTime(s, 3);
    const added = a.messages.length - s.messages.length;
    expect(added).toBeLessThanOrEqual(s.cases.length);
    expect(a.messages.slice(0, added).every((m) => !m.title.includes('+1 week'))).toBe(true);
  });
});

describe('safety loop', () => {
  it('keeps the alert open unless reached, and the note is restricted', () => {
    let s = A.loadDemoPersonaCase(createFreshState(), 'safety', true);
    const alert = s.alerts.find((a) => !a.acknowledged && a.type === 'safety_flag')!;
    expect(alert).toBeTruthy();
    const left = A.staffRecordSafetyContact(s, alert.id, 'left_message', 'Voicemail');
    expect(left.state.alerts.find((a) => a.id === alert.id)!.acknowledged).toBe(false);
    const c = left.state.cases.find((x) => x.id === alert.studentId)!;
    const noteEv = c.timeline.find((e) => e.detail?.includes('Voicemail'))!;
    expect(noteEv.sensitivity).toBe('restricted');
    expect(noteEv.studentVisible).toBe(false);
    s = A.staffRecordSafetyContact(left.state, alert.id, 'reached', 'Spoke, safe').state;
    expect(s.alerts.find((a) => a.id === alert.id)!.acknowledged).toBe(true);
  });
  it('override to safety raises an alert', () => {
    const s = createFreshState();
    const c = s.cases.find((x) => x.urgency !== 'safety')!;
    const lead = c.involvements.find((i) => i.role === 'lead');
    expect(lead).toBeTruthy();
    const staff = s.staffUsers.find((u) => u.team === lead!.team)!;
    const out = A.staffOverrideCase(A.setActiveStaffId(s, staff.id), c.id, { urgency: 'safety' }, 'Disclosure in session');
    expect(out.result.ok).toBe(true);
    expect(out.state.alerts.length).toBe(s.alerts.length + 1);
  });
});
