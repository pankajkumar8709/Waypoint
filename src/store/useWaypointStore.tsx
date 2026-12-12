import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { TriageRuleConfig } from '../config/triageRules';
import { DEMO_PERSONAS } from '../data/seedData';
import { computeLeaderMetrics, detectOverlaps, getStaffCaseView } from '../engine/careTeam';
import { evaluateTriage } from '../engine/triage';
import {
  BackfillOffer,
  CaseClosureOutcome,
  CaseTask,
  CheckInFeeling,
  Counsellor,
  DepartmentId,
  LeaderMetrics,
  MessageItem,
  OverlapFlag,
  PassportField,
  QuizAnswers,
  Referral,
  SimulatorParams,
  StaffAlert,
  StaffCaseView,
  StaffUser,
  StudentCase,
  UrgencyTier,
} from '../types/waypoint';
import * as A from './actions';
import type { ActionResult, AddTaskInput, BackfillHighlight, CreateReferralInput, SafetyContactOutcome } from './actions';
import { createFreshState, loadInitialState, PersistedState, STORAGE_KEY } from './state';

export type { ActionResult, AddTaskInput, BackfillHighlight, CreateReferralInput, SafetyContactOutcome };

export type RoleView = 'student' | 'staff' | 'demo' | 'split';
export type StudentSubTab = 'home' | 'quiz' | 'tips' | 'messages' | 'passport' | 'careteam';
export type StaffSubTab = 'queue' | 'inbox' | 'calendar' | 'insights' | 'rules';

export interface QuizDraftState {
  step: number;
  answers: QuizAnswers;
  personaLabel?: string;
}

const EMPTY_ANSWERS: QuizAnswers = {
  topics: [],
  mood: 1,
  sleep: 1,
  coping: 1,
  duration: 1,
  preference: 'one_to_one',
  safety: 'none',
  optionalNote: '',
};

interface WaypointContextValue {
  roleView: RoleView;
  setRoleView: (v: RoleView) => void;
  studentSubTab: StudentSubTab;
  setStudentSubTab: (t: StudentSubTab) => void;
  staffSubTab: StaffSubTab;
  setStaffSubTab: (t: StaffSubTab) => void;
  simulatedNow: string;
  activeStudent: StudentCase;
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  selectedStaffCaseId: string;
  setSelectedStaffCaseId: (id: string) => void;
  cases: StudentCase[];
  counsellors: Counsellor[];
  messages: MessageItem[];
  alerts: StaffAlert[];
  backfillOffers: BackfillOffer[];
  backfillHighlight: BackfillHighlight | null;
  clearBackfillHighlight: () => void;
  rulesConfig: TriageRuleConfig;
  simulatorParams: SimulatorParams;
  setSimulatorParams: React.Dispatch<React.SetStateAction<SimulatorParams>>;
  quizDraft: QuizDraftState;
  setQuizDraft: React.Dispatch<React.SetStateAction<QuizDraftState>>;
  calendarCheckInfo: { active: boolean; summary: string } | null;

  // Track 3 state
  staffUsers: StaffUser[];
  activeStaffId: string;
  /** undefined only if staffUsers is empty. */
  activeStaff: StaffUser | undefined;
  referrals: Referral[];
  tasks: CaseTask[];
  /** What the ACTIVE staff member may see on this case (consent is enforced by the engine). null if unknown case/staff. */
  getViewForActiveStaff: (caseId: string) => StaffCaseView | null;
  /** Overlap flags for every open (not resolved) case; key = caseId. Cases without flags are absent. */
  overlapFlagsByCase: Record<string, OverlapFlag[]>;
  leaderMetrics: LeaderMetrics;

  // Track 3 actions
  setActiveStaffId: (id: string) => void;
  createReferral: (input: CreateReferralInput) => ActionResult;
  respondToReferral: (referralId: string, decision: 'accept' | 'decline', declineReason?: string) => ActionResult;
  addTimelineNote: (
    caseId: string,
    text: string,
    sensitivity: 'shared' | 'restricted',
    studentVisible: boolean
  ) => ActionResult;
  logOutreach: (caseId: string, channel: string, text: string) => ActionResult;
  addTask: (input: AddTaskInput) => ActionResult;
  completeTask: (taskId: string) => ActionResult;
  setInvolvementNextAction: (caseId: string, team: DepartmentId, nextAction: string, dueIso: string) => ActionResult;
  requestEmergencyAccess: (caseId: string, reason: string) => ActionResult;
  closeCase: (
    caseId: string,
    outcome: CaseClosureOutcome,
    reason: string,
    followUpDueIso?: string
  ) => ActionResult;
  /** Lead team staff only. Clears closure, brings completed teams back, logs 'Case reopened'. */
  reopenCase: (caseId: string, reason: string) => ActionResult;
  /** True if the ACTIVE staff member may read this case's audit trail (lead team or live emergency grant). */
  canViewAudit: (caseId: string) => boolean;
  transferLead: (caseId: string, toTeam: DepartmentId) => ActionResult;
  staffRecordSafetyContact: (alertId: string, outcome: SafetyContactOutcome, note: string) => ActionResult;

  // Actions
  submitQuiz: (answers: QuizAnswers, consentToShareQuiz: boolean) => void;
  confirmSuggestedSlot: (studentId: string) => void;
  cancelBooking: (studentId: string, reason?: string) => void;
  acknowledgeSafetySelfGuided: (studentId: string) => void;
  rescheduleBooking: (studentId: string, newSlotId: string) => void;
  acceptBackfillOffer: (offerId: string) => ActionResult;
  declineBackfillOffer: (offerId: string) => void;
  submitBridgeCheckIn: (studentId: string, feeling: CheckInFeeling, note?: string) => void;
  scheduleMildReminder: (studentId: string) => void;
  toggleDepartmentConsent: (studentId: string, deptId: DepartmentId) => void;
  toggleDepartmentField: (studentId: string, deptId: DepartmentId, field: PassportField) => void;
  updatePassportSummary: (studentId: string, summary: string) => void;
  markMessageRead: (msgId: string) => void;

  // Staff actions
  /** staffName is ignored: the ACTIVE staff member is recorded. Lead team or duty team (counselling/health) only. */
  staffAcknowledgeAlert: (alertId: string, staffName?: string) => ActionResult;
  /** Lead team or duty team only. Acknowledges only the severe_auto_book alert, never safety alerts. */
  staffConfirmSevereBooking: (studentId: string, staffName?: string) => ActionResult;
  staffOverrideCase: (
    studentId: string,
    updates: { urgency?: UrgencyTier; assignedTeam?: DepartmentId; slotId?: string },
    reason: string,
    staffName?: string
  ) => ActionResult;
  /** deptId/staffName are accepted for compatibility but ignored: the store records the ACTIVE staff member's real access. */
  staffRecordPassportView: (studentId: string, deptId?: DepartmentId, staffName?: string) => ActionResult;
  toggleClinicianRuleApproval: () => void;

  // Demo controls
  /** Loads the persona into the separate demo case (id DEMO_PERSONA_CASE_ID) and makes it the active student. Never edits Maya. */
  loadDemoPersona: (personaId: 'mild' | 'moderate' | 'severe' | 'safety', runImmediately: boolean) => void;
  triggerDemoCancelSlot: () => { ok: boolean; message: string };
  triggerDemoWorseningCheckIn: () => ActionResult;
  advanceSimulatedTime: (days: number) => void;
  resetDemo: () => ActionResult;
}

const WaypointContext = createContext<WaypointContextValue | null>(null);

export const WaypointProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  // Mirror of the latest committed state. Actions compute from this OUTSIDE React updaters,
  // so results are deterministic and StrictMode double-invocation cannot repeat side effects.
  const stateRef = useRef<PersistedState>(state);

  const [roleView, setRoleView] = useState<RoleView>('student');
  const [studentSubTab, setStudentSubTab] = useState<StudentSubTab>('home');
  const [staffSubTab, setStaffSubTab] = useState<StaffSubTab>('queue');
  const [backfillHighlight, setBackfillHighlight] = useState<BackfillHighlight | null>(null);
  const [quizDraft, setQuizDraft] = useState<QuizDraftState>({ step: 0, answers: EMPTY_ANSWERS });
  const [calendarCheckInfo, setCalendarCheckInfo] = useState<{ active: boolean; summary: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in prototype
    }
  }, [state]);

  /** Apply a pure transition to the latest state and publish it. */
  const update = useCallback((fn: (s: PersistedState) => PersistedState) => {
    const next = fn(stateRef.current);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
  }, []);
  /** Same, but the transition also returns a result for the caller. */
  const run = useCallback(<R,>(fn: (s: PersistedState) => { state: PersistedState; result: R }): R => {
    const out = fn(stateRef.current);
    if (out.state !== stateRef.current) {
      stateRef.current = out.state;
      setState(out.state);
    }
    return out.result;
  }, []);

  const activeStudent =
    state.cases.find((c) => c.id === state.activeStudentId) ?? state.cases[state.cases.length - 1];
  const activeStaff = state.staffUsers.find((u) => u.id === state.activeStaffId);

  /* ---------- derived (memoised) ---------- */

  const overlapFlagsByCase = useMemo(() => {
    const out: Record<string, OverlapFlag[]> = {};
    for (const c of state.cases) {
      if (c.status === 'resolved') continue;
      const flags = detectOverlaps(c, state.simulatedNow);
      if (flags.length > 0) out[c.id] = flags;
    }
    return out;
  }, [state.cases, state.simulatedNow]);

  const leaderMetrics = useMemo(
    // The synthetic demo-persona case is excluded so leader numbers stay stable while demoing personas.
    () => {
      const real = state.cases.filter((c) => c.id !== A.DEMO_PERSONA_CASE_ID);
      return computeLeaderMetrics(
        real,
        state.referrals.filter((r) => r.caseId !== A.DEMO_PERSONA_CASE_ID),
        state.tasks.filter((t) => t.caseId !== A.DEMO_PERSONA_CASE_ID),
        state.simulatedNow
      );
    },
    [state.cases, state.referrals, state.tasks, state.simulatedNow]
  );

  const getViewForActiveStaff = useCallback(
    (caseId: string): StaffCaseView | null => {
      const c = state.cases.find((x) => x.id === caseId);
      if (!c || !activeStaff) return null;
      return getStaffCaseView(c, activeStaff, state.simulatedNow);
    },
    [state.cases, state.simulatedNow, activeStaff]
  );

  /* ---------- quiz / student flows ---------- */

  const submitQuiz = (answers: QuizAnswers, consentToShareQuiz: boolean) => {
    const cur = stateRef.current;
    const studentId = cur.activeStudentId; // captured now: the active student may change before the timer fires
    const previewTriage = evaluateTriage(answers, cur.rulesConfig);
    const needsCalendarCheck = previewTriage.urgency === 'moderate' || previewTriage.urgency === 'severe';
    const apply = () => {
      update((s) => A.applyQuizSubmission(s, studentId, answers, consentToShareQuiz));
      setStudentSubTab('home');
    };
    if (needsCalendarCheck) {
      setCalendarCheckInfo({
        active: true,
        summary: `Cross-checking ${cur.counsellors.length} counsellor calendars and matching specialisms…`,
      });
      setTimeout(() => {
        apply();
        setCalendarCheckInfo(null);
      }, 950);
    } else {
      apply();
    }
  };

  const cancelBooking = (studentId: string, reason?: string) => {
    const { state: next, highlight } = A.cancelBooking(stateRef.current, studentId, reason);
    update(() => next);
    if (highlight) setBackfillHighlight(highlight);
  };

  const acceptBackfillOffer = (offerId: string) => run((s) => A.acceptBackfillOffer(s, offerId));

  const loadDemoPersona = (personaId: 'mild' | 'moderate' | 'severe' | 'safety', runImmediately: boolean) => {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId);
    if (!persona) return;
    // Personas go into a separate synthetic demo case so the hero case (Maya) keeps its story.
    update((s) => A.loadDemoPersonaCase(s, personaId, runImmediately));
    setRoleView('student');
    if (runImmediately) {
      setStudentSubTab('home');
    } else {
      setQuizDraft({ step: 0, answers: { ...persona.answers }, personaLabel: persona.label });
      setStudentSubTab('quiz');
    }
  };
  const triggerDemoCancelSlot = (): { ok: boolean; message: string } => {
    const out = A.triggerDemoCancelSlot(stateRef.current);
    update(() => out.state);
    if (out.highlight) setBackfillHighlight(out.highlight);
    return out.result;
  };

  const triggerDemoWorseningCheckIn = (): ActionResult => {
    const targetId =
      activeStudent.urgency === 'mild' || activeStudent.urgency === 'moderate' ? activeStudent.id : 'stu-omar';
    update((s) =>
      A.submitBridgeCheckIn(s, targetId, 'harder', 'Demo: Sleep got worse over the last 48 hours and coursework feels unmanageable.')
    );
    return { ok: true, message: 'Sent a worsening check-in for the active student.' };
  };

  const resetDemo = (): ActionResult => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const fresh = createFreshState();
    stateRef.current = fresh;
    setState(fresh);
    setBackfillHighlight(null);
    setQuizDraft({ step: 0, answers: EMPTY_ANSWERS });
    setStudentSubTab('home');
    setStaffSubTab('queue');
    setRoleView('student');
    setCalendarCheckInfo(null);
    return { ok: true, message: 'Demo reset to its starting state.' };
  };

  return (
    <WaypointContext.Provider
      value={{
        roleView,
        setRoleView,
        studentSubTab,
        setStudentSubTab,
        staffSubTab,
        setStaffSubTab,
        simulatedNow: state.simulatedNow,
        activeStudent,
        activeStudentId: state.activeStudentId,
        setActiveStudentId: (id) => update((p) => (p.activeStudentId === id ? p : { ...p, activeStudentId: id })),
        selectedStaffCaseId: state.selectedStaffCaseId,
        setSelectedStaffCaseId: (id) =>
          update((p) => (p.selectedStaffCaseId === id ? p : { ...p, selectedStaffCaseId: id })),
        cases: state.cases,
        counsellors: state.counsellors,
        messages: state.messages,
        alerts: state.alerts,
        backfillOffers: state.backfillOffers,
        backfillHighlight,
        clearBackfillHighlight: () => setBackfillHighlight(null),
        rulesConfig: state.rulesConfig,
        simulatorParams: state.simulatorParams,
        setSimulatorParams: (updater) =>
          update((p) => ({
            ...p,
            simulatorParams: typeof updater === 'function' ? updater(p.simulatorParams) : updater,
          })),
        quizDraft,
        setQuizDraft,
        calendarCheckInfo,

        staffUsers: state.staffUsers,
        activeStaffId: state.activeStaffId,
        activeStaff,
        referrals: state.referrals,
        tasks: state.tasks,
        getViewForActiveStaff,
        overlapFlagsByCase,
        leaderMetrics,

        setActiveStaffId: (id) => update((s) => A.setActiveStaffId(s, id)),
        createReferral: (input) => run((s) => A.createReferral(s, input)),
        respondToReferral: (id, decision, reason) => run((s) => A.respondToReferral(s, id, decision, reason)),
        addTimelineNote: (caseId, text, sens, vis) => run((s) => A.addTimelineNote(s, caseId, text, sens, vis)),
        logOutreach: (caseId, channel, text) => run((s) => A.logOutreach(s, caseId, channel, text)),
        addTask: (input) => run((s) => A.addTask(s, input)),
        completeTask: (taskId) => run((s) => A.completeTask(s, taskId)),
        setInvolvementNextAction: (caseId, team, action, due) =>
          run((s) => A.setInvolvementNextAction(s, caseId, team, action, due)),
        requestEmergencyAccess: (caseId, reason) => run((s) => A.requestEmergencyAccess(s, caseId, reason)),
        closeCase: (caseId, outcome, reason, followUp) => run((s) => A.closeCase(s, caseId, outcome, reason, followUp)),
        transferLead: (caseId, toTeam) => run((s) => A.transferLead(s, caseId, toTeam)),
        reopenCase: (caseId, reason) => run((s) => A.reopenCase(s, caseId, reason)),
        canViewAudit: (caseId) =>
          A.canViewAudit(state.cases.find((x) => x.id === caseId), activeStaff, state.simulatedNow),
        staffRecordSafetyContact: (alertId, outcome, note) =>
          run((s) => A.staffRecordSafetyContact(s, alertId, outcome, note)),

        submitQuiz,
        confirmSuggestedSlot: (id) => update((s) => A.confirmSuggestedSlot(s, id)),
        cancelBooking,
        acknowledgeSafetySelfGuided: (id) => update((s) => A.acknowledgeSafetySelfGuided(s, id)),
        rescheduleBooking: (id, slot) => update((s) => A.rescheduleBooking(s, id, slot)),
        acceptBackfillOffer,
        declineBackfillOffer: (id) => update((s) => A.declineBackfillOffer(s, id)),
        submitBridgeCheckIn: (id, feeling, note) => update((s) => A.submitBridgeCheckIn(s, id, feeling, note)),
        scheduleMildReminder: (id) => update((s) => A.scheduleMildReminder(s, id)),
        toggleDepartmentConsent: (id, dept) => update((s) => A.toggleDepartmentConsent(s, id, dept)),
        toggleDepartmentField: (id, dept, field) => update((s) => A.toggleDepartmentField(s, id, dept, field)),
        updatePassportSummary: (id, summary) => update((s) => A.updatePassportSummary(s, id, summary)),
        markMessageRead: (msgId) =>
          update((s) => ({ ...s, messages: s.messages.map((m) => (m.id === msgId ? { ...m, read: true } : m)) })),
        staffAcknowledgeAlert: (id, name) => run((s) => A.staffAcknowledgeAlert(s, id, name)),
        staffConfirmSevereBooking: (id, name) => run((s) => A.staffConfirmSevereBooking(s, id, name)),
        staffOverrideCase: (id, updates, reason, name) => run((s) => A.staffOverrideCase(s, id, updates, reason, name)),
        staffRecordPassportView: (id, dept, name) => run((s) => A.staffRecordPassportView(s, id, dept, name)),
        toggleClinicianRuleApproval: () => update((s) => A.toggleClinicianRuleApproval(s)),
        loadDemoPersona,
        triggerDemoCancelSlot,
        triggerDemoWorseningCheckIn,
        advanceSimulatedTime: (days) => update((s) => A.advanceSimulatedTime(s, days)),
        resetDemo,
      }}
    >
      {children}
    </WaypointContext.Provider>
  );
};

export function useWaypointStore(): WaypointContextValue {
  const ctx = useContext(WaypointContext);
  if (!ctx) {
    throw new Error('useWaypointStore must be used inside WaypointProvider');
  }
  return ctx;
}

