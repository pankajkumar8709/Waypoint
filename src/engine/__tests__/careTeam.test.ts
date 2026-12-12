import { describe, expect, it } from 'vitest';
import {
  ALL_PASSPORT_FIELDS,
  LEAD_MOVED_PREFIX,
  STORY_METRIC_LABEL,
  buildHandoverNote,
  canReadHandoverNote,
  computeLeaderMetrics,
  detectOverlaps,
  getStaffCaseView,
  getStudentTimeline,
  isTaskOverdue,
} from '../careTeam';
import {
  BASE_SIMULATION_ISO,
  DEPARTMENTS_META,
  SEED_REFERRALS,
  SEED_VERSION,
  SEED_STAFF_USERS,
  SEED_TASKS,
  createInitialCases,
} from '../../data/seedData';
import { StaffUser, StudentCase } from '../../types/waypoint';

const NOW = BASE_SIMULATION_ISO;
const hoursFrom = (iso: string, h: number) => new Date(Date.parse(iso) + h * 3_600_000).toISOString();
const maya = () => createInitialCases().find((c) => c.id === 'stu-maya')!;
const staff = (id: string): StaffUser => SEED_STAFF_USERS.find((s) => s.id === id)!;

describe('getStaffCaseView: consent gating', () => {
  it('opens only the fields the student shared with an involved team', () => {
    const v = getStaffCaseView(maya(), staff('staff-priya'), NOW);
    expect(v.involvedAs).toBe('contributing');
    expect(v.fieldAccess).toEqual({ summary: true, topics: true, bookings: true, checkins: false });
    expect(v.lockedReasons.checkins).toBe('Maya has not shared check-ins with Academic Advising.');
    expect(v.lockedReasons.summary).toBeUndefined();
  });

  it('reports invited teams as invited and still honours consent', () => {
    const v = getStaffCaseView(maya(), staff('staff-daniel'), NOW);
    expect(v.involvedAs).toBe('invited');
    expect(v.fieldAccess.summary).toBe(true);
  });

  it('changes what a team sees when the student withdraws consent', () => {
    const c = maya();
    const before = getStaffCaseView(c, staff('staff-priya'), NOW);
    c.consentByDepartment.academic = { enabled: false, sharedFields: ['summary', 'topics', 'bookings'] };
    const after = getStaffCaseView(c, staff('staff-priya'), NOW);
    expect(ALL_PASSPORT_FIELDS.every((f) => !after.fieldAccess[f])).toBe(true);
    expect(after.lockedReasons.summary).toContain('has not agreed to share anything');
    expect(after.visibleTimeline.length).toBeLessThan(before.visibleTimeline.length);
    expect(after.hiddenTimelineCount).toBeGreaterThan(before.hiddenTimelineCount);
  });

  it('locks every field when consent is on but a field is removed', () => {
    const c = maya();
    c.consentByDepartment.counselling.sharedFields = ['summary'];
    const v = getStaffCaseView(c, staff('staff-claire'), NOW);
    expect(v.fieldAccess).toEqual({ summary: true, topics: false, bookings: false, checkins: false });
  });

  it('gives teams with no involvement nothing, with a kind reason', () => {
    const v = getStaffCaseView(maya(), staff('staff-imran'), NOW);
    expect(v.involvedAs).toBe('none');
    expect(ALL_PASSPORT_FIELDS.every((f) => !v.fieldAccess[f])).toBe(true);
    expect(v.visibleTimeline).toHaveLength(0);
    expect(v.lockedReasons.summary).toContain('not part of Maya');
  });

  it('treats a declined team as having no access', () => {
    const v = getStaffCaseView(maya(), staff('staff-nadia'), NOW);
    expect(v.involvedAs).toBe('none');
    expect(v.fieldAccess.summary).toBe(false);
    expect(v.lockedReasons.summary).toContain('chose not to involve');
  });

  it('keeps an involved team with no consent out of the shared timeline', () => {
    const v = getStaffCaseView(maya(), staff('staff-hannah'), NOW);
    expect(v.involvedAs).toBe('contributing');
    expect(v.fieldAccess.summary).toBe(false);
    expect(v.lockedReasons.summary).toContain('has not agreed to share anything with Residence');
    expect(v.visibleTimeline.every((e) => e.team === 'residence')).toBe(true);
    expect(v.hiddenTimelineCount).toBe(maya().timeline.length - v.visibleTimeline.length);
  });

  it('never uses the phrase "in crisis" in locked reasons', () => {
    for (const s of SEED_STAFF_USERS) {
      const v = getStaffCaseView(maya(), s, NOW);
      for (const r of Object.values(v.lockedReasons)) expect(r!.toLowerCase()).not.toContain('in crisis');
    }
  });
});

describe('getStaffCaseView: restricted events', () => {
  it('shows the clinical note only to the authoring team', () => {
    const c = maya();
    const restricted = c.timeline.filter((e) => e.sensitivity === 'restricted');
    expect(restricted.length).toBeGreaterThan(0);
    const counselling = getStaffCaseView(c, staff('staff-claire'), NOW);
    expect(counselling.visibleTimeline.some((e) => e.sensitivity === 'restricted')).toBe(true);
    for (const id of ['staff-priya', 'staff-daniel', 'staff-hannah', 'staff-imran']) {
      const v = getStaffCaseView(c, staff(id), NOW);
      expect(v.visibleTimeline.some((e) => e.sensitivity === 'restricted')).toBe(false);
    }
  });

  it('counts withheld events', () => {
    const c = maya();
    const v = getStaffCaseView(c, staff('staff-priya'), NOW);
    // the clinical note, plus Maya's check-in (Academic Advising has not been given check-ins)
    expect(v.hiddenTimelineCount).toBe(2);
    expect(v.visibleTimeline).toHaveLength(c.timeline.length - 2);
  });
});

describe('getStaffCaseView: emergency access', () => {
  const grant = (c: StudentCase, expiresIso: string, staffId = 'staff-imran') => {
    c.emergencyAccess = [
      {
        id: 'eg-1',
        staffId,
        team: 'health',
        staffName: 'Dr Imran Siddiqui',
        reason: 'Urgent welfare check',
        grantedAt: hoursFrom(NOW, -1),
        expiresIso,
      },
    ];
  };

  it('opens all fields and the shared timeline while the grant is active', () => {
    const c = maya();
    grant(c, hoursFrom(NOW, 2));
    const v = getStaffCaseView(c, staff('staff-imran'), NOW);
    expect(v.emergencyAccessActive).toBe(true);
    expect(ALL_PASSPORT_FIELDS.every((f) => v.fieldAccess[f])).toBe(true);
    expect(v.lockedReasons).toEqual({});
    expect(v.visibleTimeline.length).toBe(c.timeline.length - 1);
  });

  it('closes again once the grant expires', () => {
    const c = maya();
    grant(c, hoursFrom(NOW, 2));
    const later = getStaffCaseView(c, staff('staff-imran'), hoursFrom(NOW, 3));
    expect(later.emergencyAccessActive).toBe(false);
    expect(later.fieldAccess.summary).toBe(false);
    expect(later.visibleTimeline).toHaveLength(0);
  });

  it('does not open access for a different staff member', () => {
    const c = maya();
    grant(c, hoursFrom(NOW, 2));
    expect(getStaffCaseView(c, staff('staff-josh'), NOW).emergencyAccessActive).toBe(false);
  });
});

describe('getStudentTimeline', () => {
  it('hides non-visible events and collapses restricted ones into one generic line per team', () => {
    const c = maya();
    c.timeline.push({
      id: 'extra-restricted',
      timestamp: hoursFrom(NOW, -1),
      team: 'counselling',
      actorName: 'Claire Bennett',
      kind: 'note',
      title: 'Another private note',
      detail: 'secret detail',
      sensitivity: 'restricted',
      studentVisible: false,
    });
    const t = getStudentTimeline(c);
    expect(t.filter((e) => e.title.includes('private professional record'))).toHaveLength(1);
    expect(JSON.stringify(t)).not.toContain('secret detail');
    expect(JSON.stringify(t)).not.toContain('Clinical note');
    expect(t.every((e) => e.studentVisible && e.sensitivity === 'shared')).toBe(true);
  });

  it('hides shared events marked not visible to the student, and sorts by time', () => {
    const noah = createInitialCases().find((c) => c.id === 'stu-noah')!;
    const t = getStudentTimeline(noah);
    expect(t.some((e) => e.id === 'tl-noah-04')).toBe(false);
    const times = t.map((e) => Date.parse(e.timestamp));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('copes with an empty timeline', () => {
    const c = maya();
    c.timeline = [];
    expect(getStudentTimeline(c)).toEqual([]);
    expect(getStaffCaseView(c, staff('staff-claire'), NOW).hiddenTimelineCount).toBe(0);
  });
});

describe('detectOverlaps', () => {
  it('flags the duplicate outreach on Maya\'s case', () => {
    const flags = detectOverlaps(maya(), NOW);
    expect(flags).toHaveLength(1);
    expect(flags[0].teams).toEqual(['academic', 'residence']);
    expect(flags[0].severity).toBe('warning');
  });

  it('does not flag outreach more than 72 hours apart', () => {
    const c = maya();
    c.timeline.find((e) => e.id === 'tl-maya-11')!.timestamp = hoursFrom(NOW, 10);
    expect(detectOverlaps(c, NOW)).toHaveLength(0);
  });

  it('does not flag when a referral sits between the two outreach events', () => {
    const c = maya();
    c.timeline.push({
      id: 'tl-between',
      timestamp: hoursFrom(NOW, -60),
      team: 'residence',
      actorName: 'Hannah Walsh',
      kind: 'referral',
      title: 'Passed to Academic Advising',
      sensitivity: 'shared',
      studentVisible: true,
    });
    expect(detectOverlaps(c, NOW)).toHaveLength(0);
  });

  it('treats the flag as resolved once the lead moved after the later outreach', () => {
    const c = maya();
    c.timeline.push({
      id: 'tl-lead-moved',
      timestamp: hoursFrom(NOW, -20),
      team: 'counselling',
      actorName: 'Claire Bennett',
      kind: 'action',
      title: `${LEAD_MOVED_PREFIX} to Academic Advising`,
      sensitivity: 'shared',
      studentVisible: true,
    });
    expect(detectOverlaps(c, NOW)).toHaveLength(0);
  });

  it('does not treat a lead change before the later outreach as resolving it', () => {
    const c = maya();
    c.timeline.push({
      id: 'tl-lead-moved-early',
      timestamp: hoursFrom(NOW, -80),
      team: 'counselling',
      actorName: 'Claire Bennett',
      kind: 'action',
      title: `${LEAD_MOVED_PREFIX} to Academic Advising`,
      sensitivity: 'shared',
      studentVisible: true,
    });
    expect(detectOverlaps(c, NOW)).toHaveLength(1);
  });

  it('treats a later referral by one of the two teams as resolving the flag', () => {
    const c = maya();
    c.timeline.push({
      id: 'tl-late-ref',
      timestamp: hoursFrom(NOW, -10),
      team: 'academic',
      actorName: 'Priya Nair',
      kind: 'referral',
      title: 'Passed Maya to Residence with a handover note',
      sensitivity: 'shared',
      studentVisible: true,
    });
    expect(detectOverlaps(c, NOW)).toHaveLength(0);
  });

  it('returns no flags for closed cases', () => {
    const c = maya();
    c.status = 'resolved';
    expect(detectOverlaps(c, NOW)).toEqual([]);
    const d = maya();
    d.closure = { outcome: 'no_longer_needed', reason: 'x', closedAt: NOW, closedByName: 'Claire Bennett' };
    d.involvements = [];
    expect(detectOverlaps(d, NOW)).toEqual([]);
  });

  it('does not flag two outreach events from the same team', () => {
    const c = maya();
    c.timeline.find((e) => e.id === 'tl-maya-11')!.team = 'residence';
    expect(detectOverlaps(c, NOW)).toHaveLength(0);
  });

  it('flags a case with no lead', () => {
    const c = maya();
    c.involvements = c.involvements.filter((i) => i.role !== 'lead');
    const flags = detectOverlaps(c, NOW);
    expect(flags.some((f) => f.id.endsWith(':nolead'))).toBe(true);
  });

  it('flags an overdue next action', () => {
    const noah = createInitialCases().find((c) => c.id === 'stu-noah')!;
    const flags = detectOverlaps(noah, NOW);
    expect(flags).toHaveLength(1);
    expect(flags[0].teams).toEqual(['counselling']);
    expect(flags[0].message).toContain('overdue');
  });

  it('ignores declined involvements and returns nothing for a healthy case', () => {
    const elena = createInitialCases().find((c) => c.id === 'stu-elena')!;
    expect(detectOverlaps(elena, NOW)).toEqual([]);
    const c = maya();
    c.involvements.find((i) => i.team === 'residence')!.status = 'declined';
    c.involvements.find((i) => i.team === 'financial')!.nextActionDueIso = hoursFrom(NOW, -48);
    expect(detectOverlaps(c, NOW).filter((f) => f.id.includes(':overdue:'))).toHaveLength(0);
  });
});

describe('buildHandoverNote', () => {
  it('uses the summary and topics the receiving team was granted, and excludes restricted content', () => {
    const c = maya();
    const note = buildHandoverNote(c, 'counselling', 'disability', 'student_consent');
    expect(note).toContain('Counselling & Wellbeing');
    expect(note).toContain('Disability & Accessibility');
    expect(note).toContain('studio deadline');
    expect(note).toContain('feeling overwhelmed, sleep');
    expect(note).toContain('Maya agreed to share this so the story does not need to be told again.');
    expect(note).not.toContain('Maya Lin');
    for (const e of c.timeline.filter((x) => x.sensitivity === 'restricted')) {
      expect(note).not.toContain(e.title);
      if (e.detail) expect(note).not.toContain(e.detail);
    }
  });

  it('says plainly that nothing was shared when the receiving team has no consent', () => {
    const note = buildHandoverNote(maya(), 'counselling', 'residence', 'student_consent');
    expect(note).toContain('Maya has not shared a summary with Residence & Housing Support yet');
    expect(note).not.toContain('studio deadline');
    expect(note).not.toContain('feeling overwhelmed');
    expect(note).not.toContain('agreed to share');
  });

  it('includes topics but not the summary when only topics are shared', () => {
    const c = maya();
    c.consentByDepartment.disability = { enabled: true, sharedFields: ['topics'] };
    const note = buildHandoverNote(c, 'counselling', 'disability', 'student_consent');
    expect(note).toContain('feeling overwhelmed');
    expect(note).not.toContain('studio deadline');
  });

  it('does not use fields when consent is switched off, even if fields are listed', () => {
    const c = maya();
    c.consentByDepartment.disability = { enabled: false, sharedFields: ['summary', 'topics'] };
    const note = buildHandoverNote(c, 'counselling', 'disability');
    expect(note).toContain('has not shared a summary');
    expect(note).not.toContain('studio deadline');
  });

  it('changes only the closing sentence by basis', () => {
    const c = maya();
    expect(buildHandoverNote(c, 'counselling', 'academic', 'necessary')).toContain(
      'Shared because it is necessary to support Maya; Maya has been told.',
    );
    expect(buildHandoverNote(c, 'counselling', 'academic', 'emergency')).toContain(
      'Shared under emergency access; Maya has been told and the reason is logged.',
    );
    const neutral = buildHandoverNote(c, 'counselling', 'academic');
    expect(neutral).not.toContain('agreed');
    expect(neutral).toContain('studio deadline');
  });

  it('never leaks a surname or other teams', () => {
    const note = buildHandoverNote(maya(), 'counselling', 'academic', 'student_consent');
    expect(note).not.toContain('Lin');
    expect(note).not.toContain('Residence');
    expect(note).not.toContain('Accessibility');
  });
});

describe('canReadHandoverNote', () => {
  const ref = SEED_REFERRALS.find((r) => r.id === 'ref-maya-disability')!;
  it('allows the sender, the receiver and staff with summary access', () => {
    const c = maya();
    expect(canReadHandoverNote(c, ref, staff('staff-claire'), NOW)).toBe(true);
    expect(canReadHandoverNote(c, ref, staff('staff-daniel'), NOW)).toBe(true);
    expect(canReadHandoverNote(c, ref, staff('staff-priya'), NOW)).toBe(true);
  });

  it('denies staff without summary access', () => {
    const c = maya();
    expect(canReadHandoverNote(c, ref, staff('staff-hannah'), NOW)).toBe(false);
    expect(canReadHandoverNote(c, ref, staff('staff-imran'), NOW)).toBe(false);
  });

  it('allows emergency access while active, not after expiry', () => {
    const c = maya();
    c.emergencyAccess = [
      { id: 'eg', staffId: 'staff-imran', team: 'health', staffName: 'Dr Imran Siddiqui', reason: 'Welfare check', grantedAt: hoursFrom(NOW, -1), expiresIso: hoursFrom(NOW, 1) },
    ];
    expect(canReadHandoverNote(c, ref, staff('staff-imran'), NOW)).toBe(true);
    expect(canReadHandoverNote(c, ref, staff('staff-imran'), hoursFrom(NOW, 2))).toBe(false);
  });

  it('denies everyone once the referral is withdrawn', () => {
    expect(canReadHandoverNote(maya(), { ...ref, status: 'withdrawn' }, staff('staff-claire'), NOW)).toBe(false);
  });

  it('denies when summary consent is removed from a bystander team', () => {
    const c = maya();
    c.consentByDepartment.academic = { enabled: false, sharedFields: ['summary'] };
    expect(canReadHandoverNote(c, ref, staff('staff-priya'), NOW)).toBe(false);
  });
});

describe('timeline field tags (B2)', () => {
  it('hides field-tagged events from teams without that field, but not from the author', () => {
    const c = maya();
    const priya = getStaffCaseView(c, staff('staff-priya'), NOW);
    expect(priya.visibleTimeline.some((e) => e.id === 'tl-maya-12')).toBe(false);
    expect(priya.visibleTimeline.some((e) => e.id === 'tl-maya-01')).toBe(true);
    c.consentByDepartment.academic.sharedFields = ['topics'];
    const after = getStaffCaseView(c, staff('staff-priya'), NOW);
    expect(after.visibleTimeline.some((e) => e.id === 'tl-maya-01')).toBe(false);
    expect(after.visibleTimeline.some((e) => e.id === 'tl-maya-03')).toBe(false);
    // authored by Academic: stays visible
    expect(after.visibleTimeline.some((e) => e.id === 'tl-maya-08')).toBe(true);
  });

  it('opens tagged events under emergency access and keeps the student timeline intact', () => {
    const c = maya();
    c.emergencyAccess = [
      { id: 'eg', staffId: 'staff-imran', team: 'health', staffName: 'Dr Imran Siddiqui', reason: 'Welfare check', grantedAt: hoursFrom(NOW, -1), expiresIso: hoursFrom(NOW, 1) },
    ];
    expect(getStaffCaseView(c, staff('staff-imran'), NOW).visibleTimeline.some((e) => e.id === 'tl-maya-12')).toBe(true);
    expect(getStudentTimeline(c).some((e) => e.id === 'tl-maya-12')).toBe(true);
  });

  it('tags content-bearing seed events and leaves neutral ones untagged', () => {
    const all = createInitialCases().flatMap((c) => c.timeline);
    expect(all.find((e) => e.id === 'tl-maya-01')!.field).toBe('summary');
    expect(all.find((e) => e.id === 'tl-maya-12')!.field).toBe('checkins');
    expect(all.find((e) => e.id === 'tl-maya-03')!.field).toBe('bookings');
    expect(all.find((e) => e.id === 'tl-maya-08')!.field).toBeUndefined();
    for (const e of all.filter((x) => x.kind === 'intake')) expect(e.field, e.id).toBeDefined();
    for (const e of all.filter((x) => x.kind === 'check_in')) expect(e.field, e.id).toBe('checkins');
  });
});

describe('declined wording (E5)', () => {
  it('uses student wording by default and for declinedBy student', () => {
    const v = getStaffCaseView(maya(), staff('staff-nadia'), NOW);
    expect(v.lockedReasons.summary).toContain('chose not to involve');
    const c = maya();
    delete c.involvements.find((i) => i.team === 'financial')!.declinedBy;
    expect(getStaffCaseView(c, staff('staff-nadia'), NOW).lockedReasons.summary).toContain('chose not to involve');
  });

  it('uses neutral wording when the team declined', () => {
    const c = maya();
    c.involvements.find((i) => i.team === 'financial')!.declinedBy = 'team';
    const r = getStaffCaseView(c, staff('staff-nadia'), NOW).lockedReasons.summary!;
    expect(r).toBe('Your team declined this referral; ask the lead team if circumstances change.');
    expect(r).not.toContain('chose');
  });
});
describe('isTaskOverdue', () => {
  const base = { id: 't', caseId: 'c', team: 'academic' as const, title: 't', ownerName: 'x', createdAt: NOW };
  it('is overdue only when open and past due', () => {
    expect(isTaskOverdue({ ...base, dueIso: hoursFrom(NOW, -1), status: 'open' }, NOW)).toBe(true);
    expect(isTaskOverdue({ ...base, dueIso: hoursFrom(NOW, 1), status: 'open' }, NOW)).toBe(false);
    expect(isTaskOverdue({ ...base, dueIso: hoursFrom(NOW, -1), status: 'done' }, NOW)).toBe(false);
  });
});

describe('computeLeaderMetrics', () => {
  it('counts retells avoided from accepted referrals with a note only', () => {
    const m = computeLeaderMetrics(createInitialCases(), SEED_REFERRALS, SEED_TASKS, NOW);
    expect(m.storyRetellsAvoided).toBe(2);
    const refs = SEED_REFERRALS.map((r) => (r.id === 'ref-elena-academic' ? { ...r, handoverNote: '  ' } : r));
    expect(computeLeaderMetrics(createInitialCases(), refs, SEED_TASKS, NOW).storyRetellsAvoided).toBe(1);
  });

  it('computes seed-based figures', () => {
    const m = computeLeaderMetrics(createInitialCases(), SEED_REFERRALS, SEED_TASKS, NOW);
    expect(m.openCases).toBe(5); // Sam's closed case is not counted
    expect(m.multiTeamCases).toBe(4);
    expect(m.referralAcceptRatePct).toBe(100);
    expect(m.duplicateOutreachFlags).toBe(1);
    expect(m.casesWithNamedLeadPct).toBe(100);
    expect(m.overdueTasks).toBe(1);
    expect(m.openTasks).toBe(SEED_TASKS.filter((t) => t.status === 'open').length);
    expect(m.avgHoursToFirstContact).not.toBeNull();
    expect(m.closedWithFollowUp).toBe(1); // Sam Okoye
  });

  it('returns null metrics and zeros when there is no data', () => {
    const m = computeLeaderMetrics([], [], [], NOW);
    expect(m.referralAcceptRatePct).toBeNull();
    expect(m.avgHoursToFirstContact).toBeNull();
    expect(m).toMatchObject({
      openCases: 0,
      multiTeamCases: 0,
      avgTeamsPerMultiTeamCase: 0,
      storyRetellsAvoided: 0,
      overdueTasks: 0,
      openTasks: 0,
      duplicateOutreachFlags: 0,
      casesWithNamedLeadPct: 0,
      closedWithFollowUp: 0,
    });
  });

  it('excludes closed cases from open counts and counts follow-ups', () => {
    const cases = createInitialCases();
    cases[0].closure = {
      outcome: 'supported_and_stable',
      reason: 'Settled',
      closedAt: NOW,
      closedByName: 'Marcus Reid',
      followUpDueIso: hoursFrom(NOW, 72),
    };
    const m = computeLeaderMetrics(cases, [], [], NOW);
    expect(m.openCases).toBe(4);
    expect(m.closedWithFollowUp).toBe(2);
  });

  it('excludes tasks and flags of closed cases from overdue and open counts', () => {
    const cases = createInitialCases();
    const base = computeLeaderMetrics(cases, [], SEED_TASKS, NOW);
    cases.find((c) => c.id === 'stu-noah')!.status = 'resolved';
    const m = computeLeaderMetrics(cases, [], SEED_TASKS, NOW);
    expect(base.overdueTasks).toBe(1);
    expect(m.overdueTasks).toBe(0);
    expect(m.openTasks).toBe(base.openTasks - 1);
    expect(m.openCases).toBe(base.openCases - 1);
  });

  it('counts only accepted referrals with a real shared note, and ignores withdrawn ones', () => {
    const fallback = buildHandoverNote(maya(), 'counselling', 'residence', 'student_consent');
    const refs = [
      ...SEED_REFERRALS.filter((r) => r.status === 'accepted'),
      { ...SEED_REFERRALS[0], id: 'fallback', status: 'accepted' as const, handoverNote: fallback },
      { ...SEED_REFERRALS[0], id: 'withdrawn', status: 'withdrawn' as const },
    ];
    const m = computeLeaderMetrics([], refs, [], NOW);
    expect(m.storyRetellsAvoided).toBe(2);
    expect(m.referralAcceptRatePct).toBe(100);
  });

  it('exports an honest metric label', () => {
    expect(STORY_METRIC_LABEL).toBe('Handovers that passed a note, so the student was not asked to retell their story');
  });

  it('counts declined referrals in the accept rate', () => {
    const refs = [
      ...SEED_REFERRALS.filter((r) => r.status === 'accepted'),
      { ...SEED_REFERRALS[0], id: 'x', status: 'declined' as const },
    ];
    expect(computeLeaderMetrics([], refs, [], NOW).referralAcceptRatePct).toBe(67);
  });
});

describe('seed integrity', () => {
  const cases = createInitialCases();

  it('has exactly one lead per open case', () => {
    for (const c of cases.filter((x) => !x.closure)) {
      expect(c.involvements.filter((i) => i.role === 'lead')).toHaveLength(1);
    }
  });

  it('has unique referral, task, staff and timeline ids', () => {
    const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);
    unique(SEED_REFERRALS.map((r) => r.id));
    unique(SEED_TASKS.map((t) => t.id));
    unique(SEED_STAFF_USERS.map((s) => s.id));
    unique(cases.flatMap((c) => c.timeline.map((e) => e.id)));
  });

  it('has chronological timelines', () => {
    for (const c of cases) {
      const t = c.timeline.map((e) => Date.parse(e.timestamp));
      expect(t, c.id).toEqual([...t].sort((a, b) => a - b));
      expect(c.timeline.length, c.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('only uses teams that exist', () => {
    const ids = new Set(DEPARTMENTS_META.map((d) => d.id));
    for (const c of cases) {
      for (const i of c.involvements) expect(ids.has(i.team)).toBe(true);
      for (const e of c.timeline) if (e.team !== 'student' && e.team !== 'system') expect(ids.has(e.team)).toBe(true);
    }
    for (const s of SEED_STAFF_USERS) expect(ids.has(s.team)).toBe(true);
    for (const r of SEED_REFERRALS) {
      expect(ids.has(r.fromTeam) && ids.has(r.toTeam)).toBe(true);
      expect(cases.some((c) => c.id === r.caseId)).toBe(true);
    }
  });

  it('covers the required staff teams', () => {
    expect(SEED_STAFF_USERS.length).toBeGreaterThanOrEqual(8);
    expect(SEED_STAFF_USERS.filter((s) => s.team === 'counselling')).toHaveLength(2);
    for (const t of ['academic', 'disability', 'financial', 'residence', 'health', 'peer_support']) {
      expect(SEED_STAFF_USERS.some((s) => s.team === t)).toBe(true);
    }
  });

  it('tells Maya\'s hero story', () => {
    const m = cases.find((c) => c.id === 'stu-maya')!;
    expect(m.timeline.length).toBeGreaterThanOrEqual(8);
    expect(m.timeline.length).toBeLessThanOrEqual(12);
    expect(m.timeline.some((e) => !e.studentVisible)).toBe(true);
    expect(m.involvements.find((i) => i.team === 'counselling')!.role).toBe('lead');
    expect(m.involvements.find((i) => i.team === 'disability')!.status).toBe('invited');
    expect(SEED_REFERRALS.find((r) => r.caseId === 'stu-maya' && r.status === 'pending')!.toTeam).toBe('disability');
  });

  it('exposes a seed version and keeps the original five cases first', () => {
    expect(SEED_VERSION).toBe('seed-2026-12-v3');
    expect(cases.map((c) => c.id)).toEqual(['stu-elena', 'stu-tessa', 'stu-omar', 'stu-noah', 'stu-maya', 'stu-sam']);
  });

  it('has a closed case with a closure and a future follow-up', () => {
    const sam = cases.find((c) => c.id === 'stu-sam')!;
    expect(sam.closure?.outcome).toBe('supported_and_stable');
    expect(Date.parse(sam.closure!.followUpDueIso!)).toBeGreaterThan(Date.parse(NOW));
    expect(sam.status).toBe('resolved');
    expect(sam.involvements.find((i) => i.role === 'lead')!.team).toBe('academic');
    expect(sam.timeline).toHaveLength(2);
    expect(detectOverlaps(sam, NOW)).toEqual([]);
  });

  it('gives Maya a confirmed summary, quiz answers and a createdAt equal to her intake', () => {
    const m = cases.find((c) => c.id === 'stu-maya')!;
    expect(m.passportSummaryConfirmed).toBe(true);
    expect(m.passportSummary.length).toBeGreaterThan(80);
    expect(m.quizCompleted).toBe(true);
    expect(m.quizAnswers?.topics).toContain('overwhelmed');
    expect(m.pronouns).toBe('she/her');
    for (const c of cases) {
      const intake = c.timeline.find((e) => e.kind === 'intake')!;
      expect(c.createdAt, c.id).toBe(intake.timestamp);
    }
  });

  it('keeps consent consistent with referral bases and leaves Residence locked', () => {
    const m = cases.find((c) => c.id === 'stu-maya')!;
    expect(m.involvements.find((i) => i.team === 'financial')!.declinedBy).toBe('student');
    expect(m.consentByDepartment.residence.enabled).toBe(false);
    expect(m.involvements.find((i) => i.team === 'residence')!.status).toBe('active');
    for (const r of SEED_REFERRALS.filter((x) => x.consentBasis === 'student_consent')) {
      const c = cases.find((x) => x.id === r.caseId)!;
      expect(c.consentByDepartment[r.toTeam].enabled, r.id).toBe(true);
      expect(c.consentByDepartment[r.toTeam].sharedFields, r.id).toContain('summary');
    }
  });

  it('keeps one overdue task', () => {
    expect(SEED_TASKS.filter((t) => isTaskOverdue(t, NOW))).toHaveLength(1);
  });
});


