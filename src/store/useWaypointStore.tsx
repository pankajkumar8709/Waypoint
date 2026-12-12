import React, { createContext, useContext, useEffect, useState } from 'react';
import { TRIAGE_RULES_CONFIG, TriageRuleConfig } from '../config/triageRules';
import {
  BASE_SIMULATION_ISO,
  createDefaultConsent,
  createInitialAlerts,
  createInitialCases,
  createInitialCounsellors,
  createInitialMessages,
  DEMO_PERSONAS,
} from '../data/seedData';
import {
  bookSlotInRoster,
  buildBackfillOffer,
  createBookingReference,
  evaluateBridgeCheckIn,
  findEarliestMatchingSlot,
  releaseSlotInRoster,
  selectBestStudentForBackfill,
} from '../engine/scheduler';
import { buildTemplatePassportSummary, evaluateTriage } from '../engine/triage';
import {
  BackfillOffer,
  CheckInFeeling,
  Counsellor,
  DepartmentId,
  MessageItem,
  PassportField,
  QuizAnswers,
  SimulatorParams,
  StaffAlert,
  StudentCase,
  TimeSlot,
  UrgencyTier,
} from '../types/waypoint';

export type RoleView = 'student' | 'staff' | 'demo';
export type StudentSubTab = 'home' | 'quiz' | 'tips' | 'messages' | 'passport';
export type StaffSubTab = 'queue' | 'calendar' | 'rules';

const STORAGE_KEY = 'waypoint_nwa_state_v1';

interface PersistedState {
  simulatedNow: string;
  activeStudentId: string;
  selectedStaffCaseId: string;
  cases: StudentCase[];
  counsellors: Counsellor[];
  messages: MessageItem[];
  alerts: StaffAlert[];
  backfillOffers: BackfillOffer[];
  rulesConfig: TriageRuleConfig;
  simulatorParams: SimulatorParams;
}

const DEFAULT_SIMULATOR_PARAMS: SimulatorParams = {
  counsellorsCount: 6,
  weeklyReferrals: 118,
  cancellationRatePct: 15,
  backfillEnabled: true,
  steppedCareEnabled: true,
};

function createFreshState(): PersistedState {
  return {
    simulatedNow: BASE_SIMULATION_ISO,
    activeStudentId: 'stu-maya',
    selectedStaffCaseId: 'stu-elena',
    cases: createInitialCases(),
    counsellors: createInitialCounsellors(),
    messages: createInitialMessages(),
    alerts: createInitialAlerts(),
    backfillOffers: [],
    rulesConfig: TRIAGE_RULES_CONFIG,
    simulatorParams: DEFAULT_SIMULATOR_PARAMS,
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || !Array.isArray(parsed.cases) || !Array.isArray(parsed.counsellors)) {
      return createFreshState();
    }
    return parsed;
  } catch {
    return createFreshState();
  }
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

  // Actions
  submitQuiz: (answers: QuizAnswers, consentToShareQuiz: boolean) => void;
  confirmSuggestedSlot: (studentId: string) => void;
  cancelBooking: (studentId: string, reason?: string) => void;
  acknowledgeSafetySelfGuided: (studentId: string) => void;
  rescheduleBooking: (studentId: string, newSlotId: string) => void;
  acceptBackfillOffer: (offerId: string) => void;
  declineBackfillOffer: (offerId: string) => void;
  submitBridgeCheckIn: (studentId: string, feeling: CheckInFeeling, note?: string) => void;
  scheduleMildReminder: (studentId: string) => void;
  toggleDepartmentConsent: (studentId: string, deptId: DepartmentId) => void;
  toggleDepartmentField: (studentId: string, deptId: DepartmentId, field: PassportField) => void;
  updatePassportSummary: (studentId: string, summary: string) => void;
  markMessageRead: (msgId: string) => void;

  // Staff actions
  staffAcknowledgeAlert: (alertId: string, staffName?: string) => void;
  staffConfirmSevereBooking: (studentId: string, staffName?: string) => void;
  staffOverrideCase: (
    studentId: string,
    updates: { urgency?: UrgencyTier; assignedTeam?: DepartmentId; slotId?: string },
    reason: string,
    staffName?: string
  ) => void;
  staffRecordPassportView: (studentId: string, deptId: DepartmentId, staffName: string) => void;
  toggleClinicianRuleApproval: () => void;

  // Demo controls
  loadDemoPersona: (personaId: 'mild' | 'moderate' | 'severe' | 'safety', runImmediately: boolean) => void;
  triggerDemoCancelSlot: () => { ok: boolean; message: string };
  triggerDemoWorseningCheckIn: () => void;
  advanceSimulatedTime: (days: number) => void;
  resetDemo: () => void;
}

const WaypointContext = createContext<WaypointContextValue | null>(null);

export const WaypointProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [roleView, setRoleView] = useState<RoleView>('student');
  const [studentSubTab, setStudentSubTab] = useState<StudentSubTab>('home');
  const [staffSubTab, setStaffSubTab] = useState<StaffSubTab>('queue');
  const [backfillHighlight, setBackfillHighlight] = useState<BackfillHighlight | null>(null);
  const [quizDraft, setQuizDraft] = useState<QuizDraftState>({
    step: 0,
    answers: EMPTY_ANSWERS,
  });
  const [calendarCheckInfo, setCalendarCheckInfo] = useState<{ active: boolean; summary: string } | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in prototype
    }
  }, [state]);

  const activeStudent =
    state.cases.find((c) => c.id === state.activeStudentId) ?? state.cases[state.cases.length - 1];

  const applyQuizSubmission = (
    prev: PersistedState,
    studentId: string,
    answers: QuizAnswers,
    consentToShareQuiz: boolean
  ): PersistedState => {
    const target = prev.cases.find((c) => c.id === studentId);
    if (!target) return prev;

    const triage = evaluateTriage(answers, prev.rulesConfig);
    const summary = buildTemplatePassportSummary(target.name, target.year, answers, triage);
    const now = prev.simulatedNow;

    let nextCounsellors = prev.counsellors;
    let nextBooking = null;
    let nextSuggestedSlot = null;
    let nextStatus = target.status;
    const newMessages: MessageItem[] = [];
    const newAlerts: StaffAlert[] = [];
    const newAudits = [...target.auditTrail];

    // Respect explicit consent strictly
    const nextConsent = createDefaultConsent(
      triage.recommendedTeam,
      consentToShareQuiz && triage.recommendedTeam !== 'counselling' ? ['counselling'] : []
    );
    if (!consentToShareQuiz) {
      (Object.keys(nextConsent) as DepartmentId[]).forEach((k) => {
        nextConsent[k] = { ...nextConsent[k], enabled: false };
      });
    }

    newAudits.unshift({
      id: `aud-${Date.now()}-1`,
      timestamp: now,
      actor: 'Rules Engine',
      action: `Triage evaluated: ${prev.rulesConfig.tierLabels[triage.urgency].title} (${triage.score}/${triage.maxScore})`,
      details: triage.routingReasonPlain,
    });

    newAudits.unshift({
      id: `aud-${Date.now()}-consent`,
      timestamp: now,
      actor: 'Student',
      action: consentToShareQuiz
        ? `Explicit sharing consent granted for ${triage.recommendedTeam}`
        : 'Sharing consent withheld (answers kept private)',
      details: consentToShareQuiz
        ? 'Student opted in to share summary with receiving team via Tell-It-Once Passport.'
        : 'Student chose private check-in; staff will not see quiz details unless enabled later.',
    });

    if (triage.urgency === 'safety') {
      nextStatus = 'immediate_care';
      newAlerts.push({
        id: `alert-safety-${Date.now()}`,
        studentId,
        studentName: target.name,
        type: 'safety_flag',
        message: `Immediate Care: ${target.name} flagged safety check during check-in. Crisis resources displayed; immediate human outreach required.`,
        createdAt: now,
        acknowledged: false,
      });
      newMessages.push({
        id: `msg-safety-${Date.now()}`,
        studentId,
        channel: 'app',
        title: 'You do not have to carry this alone — support is open now',
        body: 'We showed immediate talk-now lines and alerted our duty team so a real person can reach out right away.',
        sentAt: now,
        read: false,
        actionType: 'safety',
      });
    } else if (triage.urgency === 'severe') {
      const match = findEarliestMatchingSlot(nextCounsellors, answers.topics, 'severe');
      if (match) {
        nextCounsellors = bookSlotInRoster(
          nextCounsellors,
          match.matchedSlot.id,
          studentId,
          target.name
        );
        nextBooking = createBookingReference(
          match.counsellor,
          match.matchedSlot,
          triage.recommendedChannel,
          true
        );
        nextStatus = 'booked';

        newAudits.unshift({
          id: `aud-${Date.now()}-book`,
          timestamp: now,
          actor: 'Scheduler',
          action: `Auto-held earliest slot (${nextBooking.slotLabel})`,
          details: `Checked ${match.checkedSlotsCount} slots across roster.${
            match.usedEmergencyReserve ? ' Used reserved emergency slot.' : ''
          } Flagged for same-day staff confirmation.`,
        });

        newAlerts.push({
          id: `alert-severe-${Date.now()}`,
          studentId,
          studentName: target.name,
          type: 'severe_auto_book',
          message: `${target.name} auto-held ${nextBooking.slotLabel} with ${match.counsellor.name}. Human same-day confirmation needed.`,
          createdAt: now,
          acknowledged: false,
        });

        newMessages.push(
          {
            id: `msg-sms-${Date.now()}`,
            studentId,
            channel: 'sms',
            title: `Time held with ${match.counsellor.name}`,
            body: `Hi ${target.name.split(' ')[0]}, based on your check-in we held ${nextBooking.slotLabel} with ${match.counsellor.name}. Reply CANCEL anytime if you do not need it.`,
            sentAt: now,
            read: false,
          },
          {
            id: `msg-email-${Date.now() + 1}`,
            studentId,
            channel: 'email',
            title: 'Your Waypoint support details & calming tools',
            body: `Session: ${nextBooking.slotLabel} (${match.counsellor.name}). A duty team member will also confirm with you today so you are never waiting alone.`,
            sentAt: now,
            read: false,
          }
        );
      } else {
        nextStatus = 'waiting_for_slot';
      }
    } else if (triage.urgency === 'moderate') {
      const match = findEarliestMatchingSlot(nextCounsellors, answers.topics, 'moderate');
      if (match) {
        nextSuggestedSlot = createBookingReference(
          match.counsellor,
          match.matchedSlot,
          triage.recommendedChannel,
          false
        );
        nextStatus = 'suggested_slot';
        newAudits.unshift({
          id: `aud-${Date.now()}-suggest`,
          timestamp: now,
          actor: 'Scheduler',
          action: `Suggested slot: ${nextSuggestedSlot.slotLabel} (${match.counsellor.name})`,
          details: `Checked ${match.checkedSlotsCount} slots (excluding emergency reserves). Awaiting student 1-tap confirmation.`,
        });
        newMessages.push({
          id: `msg-suggest-${Date.now()}`,
          studentId,
          channel: 'app',
          title: `Suggested session: ${nextSuggestedSlot.slotLabel}`,
          body: `Confirm with one tap to hold ${nextSuggestedSlot.slotLabel} with ${match.counsellor.name}, or try calming tools right now.`,
          sentAt: now,
          read: false,
          actionType: 'confirm_slot',
        });
      } else {
        nextStatus = 'waiting_for_slot';
      }
    } else {
      // Mild
      nextStatus = 'self_guided';
      newMessages.push({
        id: `msg-mild-${Date.now()}`,
        studentId,
        channel: 'app',
        title: 'Calming tools & light support options ready',
        body: triage.routingReasonPlain,
        sentAt: now,
        read: false,
      });
    }

    const updatedCase: StudentCase = {
      ...target,
      urgency: triage.urgency,
      status: nextStatus,
      assignedTeam: triage.recommendedTeam,
      quizCompleted: true,
      quizAnswers: answers,
      triageResult: triage,
      consentToShareQuiz,
      passportSummary: summary,
      passportSummaryConfirmed: consentToShareQuiz,
      consentByDepartment: nextConsent,
      booking: nextBooking,
      suggestedSlot: nextSuggestedSlot,
      auditTrail: newAudits,
    };

    return {
      ...prev,
      counsellors: nextCounsellors,
      cases: prev.cases.map((c) => (c.id === studentId ? updatedCase : c)),
      messages: [...newMessages, ...prev.messages],
      alerts: [...newAlerts, ...prev.alerts],
      selectedStaffCaseId: studentId,
    };
  };

  const submitQuiz = (answers: QuizAnswers, consentToShareQuiz: boolean) => {
    const previewTriage = evaluateTriage(answers, state.rulesConfig);
    const needsCalendarCheck = previewTriage.urgency === 'moderate' || previewTriage.urgency === 'severe';

    if (needsCalendarCheck) {
      setCalendarCheckInfo({
        active: true,
        summary: `Cross-checking ${state.counsellors.length} counsellor calendars and matching specialisms…`,
      });
      setTimeout(() => {
        setState((prev) => applyQuizSubmission(prev, prev.activeStudentId, answers, consentToShareQuiz));
        setCalendarCheckInfo(null);
        setStudentSubTab('home');
      }, 950);
    } else {
      setState((prev) => applyQuizSubmission(prev, prev.activeStudentId, answers, consentToShareQuiz));
      setStudentSubTab('home');
    }
  };

  const confirmSuggestedSlot = (studentId: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target || !target.suggestedSlot) return prev;
      const slotId = target.suggestedSlot.slotId;
      const nextCounsellors = bookSlotInRoster(
        prev.counsellors,
        slotId,
        studentId,
        target.name
      );
      const confirmedBooking = {
        ...target.suggestedSlot,
        confirmedByStudent: true,
      };
      const now = prev.simulatedNow;
      const updatedCase: StudentCase = {
        ...target,
        status: 'booked',
        booking: confirmedBooking,
        suggestedSlot: null,
        auditTrail: [
          {
            id: `aud-conf-${Date.now()}`,
            timestamp: now,
            actor: 'Student',
            action: `Confirmed suggested slot (${confirmedBooking.slotLabel})`,
            details: `Booked with ${confirmedBooking.counsellorName} via one-tap confirmation.`,
          },
          ...target.auditTrail,
        ],
      };

      const sms: MessageItem = {
        id: `msg-conf-sms-${Date.now()}`,
        studentId,
        channel: 'sms',
        title: `Confirmed: ${confirmedBooking.slotLabel}`,
        body: `Hi ${target.name.split(' ')[0]}, your Waypoint session with ${confirmedBooking.counsellorName} is confirmed for ${confirmedBooking.slotLabel}. We will check in with you along the way.`,
        sentAt: now,
        read: false,
      };
      const email: MessageItem = {
        id: `msg-conf-email-${Date.now() + 1}`,
        studentId,
        channel: 'email',
        title: 'Appointment & Bridge Support Plan',
        body: `Confirmed with ${confirmedBooking.counsellorName} on ${confirmedBooking.slotLabel}. Need to reschedule or cancel? One tap in Waypoint handles it.`,
        sentAt: now,
        read: false,
      };

      return {
        ...prev,
        counsellors: nextCounsellors,
        cases: prev.cases.map((c) => (c.id === studentId ? updatedCase : c)),
        messages: [sms, email, ...prev.messages],
      };
    });
  };

  const runCancelWithBackfill = (
    prev: PersistedState,
    studentId: string,
    reason = "Student selected 'I'm fine' / cancelled booking"
  ): { nextState: PersistedState; highlight: BackfillHighlight | null } => {
    const target = prev.cases.find((c) => c.id === studentId);
    if (!target || !target.booking) return { nextState: prev, highlight: null };

    const freedSlotId = target.booking.slotId;
    const freedSlotLabel = target.booking.slotLabel;
    const now = prev.simulatedNow;

    const nextCounsellors = releaseSlotInRoster(prev.counsellors, freedSlotId);

    // Find the released TimeSlot object & Counsellor object
    let freedSlotObj: TimeSlot | undefined;
    let counsellorObj: Counsellor | undefined;
    for (const c of nextCounsellors) {
      const found = c.slots.find((s) => s.id === freedSlotId);
      if (found) {
        freedSlotObj = found;
        counsellorObj = c;
        break;
      }
    }

    const updatedCancellingCase: StudentCase = {
      ...target,
      booking: null,
      suggestedSlot: null,
      status: 'self_guided',
      auditTrail: [
        {
          id: `aud-cancel-${Date.now()}`,
          timestamp: now,
          actor: 'Student',
          action: `Cancelled slot (${freedSlotLabel})`,
          details: 'Slot released back to pool and evaluated for Smart Slot Backfill.',
          reason,
        },
        ...target.auditTrail,
      ],
    };

    const nextCases = prev.cases.map((c) => (c.id === studentId ? updatedCancellingCase : c));
    const newMessages: MessageItem[] = [
      {
        id: `msg-cancel-${Date.now()}`,
        studentId,
        channel: 'sms',
        title: `Cancelled: ${freedSlotLabel}`,
        body: `Your ${freedSlotLabel} session is cancelled. Self-help tools and check-ins remain available 24/7 whenever you need them.`,
        sentAt: now,
        read: false,
      },
    ];

    let nextOffers = prev.backfillOffers;
    let highlight: BackfillHighlight | null = null;

    if (freedSlotObj && counsellorObj) {
      const recipient = selectBestStudentForBackfill(nextCases, freedSlotObj, studentId);
      if (recipient) {
        const offer = buildBackfillOffer(freedSlotObj, counsellorObj, recipient, target.name, now);
        nextOffers = [offer, ...prev.backfillOffers];

        newMessages.unshift({
          id: `msg-backfill-${Date.now()}`,
          studentId: recipient.id,
          channel: 'sms',
          title: `Earlier slot opened: ${offer.slotLabel}!`,
          body: `A cancellation freed up ${offer.slotLabel} with ${offer.counsellorName}. Tap Accept to move from ${
            recipient.booking?.slotLabel ?? 'the waitlist'
          } into this earlier time.`,
          sentAt: now,
          read: false,
          actionType: 'accept_backfill',
        });

        highlight = {
          id: offer.id,
          freedSlotLabel: offer.slotLabel,
          counsellorName: offer.counsellorName,
          freedBy: target.name,
          offeredTo: recipient.name,
          beforeLabel: recipient.booking?.slotLabel ?? 'Waitlist',
          afterLabel: offer.slotLabel,
        };

        // Add audit entry to recipient
        const recIdx = nextCases.findIndex((c) => c.id === recipient.id);
        if (recIdx >= 0) {
          nextCases[recIdx] = {
            ...nextCases[recIdx],
            auditTrail: [
              {
                id: `aud-bf-offer-${Date.now()}`,
                timestamp: now,
                actor: 'Scheduler (Smart Backfill)',
                action: `Offered freed slot ${offer.slotLabel}`,
                details: `Selected as highest-priority waiting student (${recipient.urgency}) ahead of ${
                  recipient.booking?.slotLabel ?? 'waitlist'
                }.`,
              },
              ...nextCases[recIdx].auditTrail,
            ],
          };
        }
      }
    }

    return {
      nextState: {
        ...prev,
        counsellors: nextCounsellors,
        cases: nextCases,
        messages: [...newMessages, ...prev.messages],
        backfillOffers: nextOffers,
      },
      highlight,
    };
  };

  const cancelBooking = (studentId: string, reason?: string) => {
    setState((prev) => {
      const { nextState, highlight } = runCancelWithBackfill(prev, studentId, reason);
      if (highlight) setBackfillHighlight(highlight);
      return nextState;
    });
  };

  const acknowledgeSafetySelfGuided = (studentId: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                status: 'self_guided',
                auditTrail: [
                  {
                    id: `aud-safe-ok-${Date.now()}`,
                    timestamp: prev.simulatedNow,
                    actor: 'Student',
                    action: "Student selected 'I'm fine for now'",
                    details:
                      'Switched to self-guided calming tools (cold-water tip remains hidden; staff alert remains logged for awareness).',
                  },
                  ...c.auditTrail,
                ],
              }
            : c
        ),
      };
    });
  };

  const rescheduleBooking = (studentId: string, newSlotId: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;

      let workingCounsellors = prev.counsellors;
      if (target.booking) {
        workingCounsellors = releaseSlotInRoster(workingCounsellors, target.booking.slotId);
      }

      let targetSlot: TimeSlot | undefined;
      let targetCounsellor: Counsellor | undefined;
      for (const c of workingCounsellors) {
        const s = c.slots.find((sl) => sl.id === newSlotId);
        if (s) {
          targetSlot = s;
          targetCounsellor = c;
          break;
        }
      }
      if (!targetSlot || !targetCounsellor) return prev;

      workingCounsellors = bookSlotInRoster(workingCounsellors, newSlotId, studentId, target.name);
      const newBooking = createBookingReference(
        targetCounsellor,
        targetSlot,
        target.triageResult?.recommendedChannel ?? 'counsellor',
        true
      );
      const now = prev.simulatedNow;

      const updatedCase: StudentCase = {
        ...target,
        status: 'booked',
        booking: newBooking,
        suggestedSlot: null,
        auditTrail: [
          {
            id: `aud-resched-${Date.now()}`,
            timestamp: now,
            actor: 'Student',
            action: `Rescheduled to ${newBooking.slotLabel}`,
            details: `Moved to ${targetCounsellor.name}.`,
          },
          ...target.auditTrail,
        ],
      };

      const msg: MessageItem = {
        id: `msg-resched-${Date.now()}`,
        studentId,
        channel: 'sms',
        title: `Rescheduled: ${newBooking.slotLabel}`,
        body: `Your session is now set for ${newBooking.slotLabel} with ${targetCounsellor.name}.`,
        sentAt: now,
        read: false,
      };

      return {
        ...prev,
        counsellors: workingCounsellors,
        cases: prev.cases.map((c) => (c.id === studentId ? updatedCase : c)),
        messages: [msg, ...prev.messages],
      };
    });
  };

  const acceptBackfillOffer = (offerId: string) => {
    setState((prev) => {
      const offer = prev.backfillOffers.find((o) => o.id === offerId && o.status === 'pending');
      if (!offer) return prev;
      const recipient = prev.cases.find((c) => c.id === offer.offeredToStudentId);
      if (!recipient) return prev;

      let nextCounsellors = prev.counsellors;
      if (recipient.booking) {
        nextCounsellors = releaseSlotInRoster(nextCounsellors, recipient.booking.slotId);
      }
      nextCounsellors = bookSlotInRoster(
        nextCounsellors,
        offer.slotId,
        recipient.id,
        recipient.name
      );

      let slotObj: TimeSlot | undefined;
      let counsellorObj: Counsellor | undefined;
      for (const c of nextCounsellors) {
        const s = c.slots.find((sl) => sl.id === offer.slotId);
        if (s) {
          slotObj = s;
          counsellorObj = c;
          break;
        }
      }
      if (!slotObj || !counsellorObj) return prev;

      const newBooking = createBookingReference(
        counsellorObj,
        slotObj,
        recipient.triageResult?.recommendedChannel ?? 'counsellor',
        true
      );
      const now = prev.simulatedNow;

      const updatedRecipient: StudentCase = {
        ...recipient,
        status: 'booked',
        booking: newBooking,
        suggestedSlot: null,
        auditTrail: [
          {
            id: `aud-bf-accept-${Date.now()}`,
            timestamp: now,
            actor: 'Student',
            action: `Accepted Smart Backfill slot (${newBooking.slotLabel})`,
            details: `Moved from ${offer.previousStudentBookingLabel ?? 'waitlist'} to ${newBooking.slotLabel} with ${counsellorObj.name}.`,
          },
          ...recipient.auditTrail,
        ],
      };

      const msg: MessageItem = {
        id: `msg-bf-done-${Date.now()}`,
        studentId: recipient.id,
        channel: 'sms',
        title: `Moved up! Confirmed for ${newBooking.slotLabel}`,
        body: `Great news — your slot with ${counsellorObj.name} is now ${newBooking.slotLabel}. Zero capacity wasted.`,
        sentAt: now,
        read: false,
      };

      return {
        ...prev,
        counsellors: nextCounsellors,
        cases: prev.cases.map((c) => (c.id === recipient.id ? updatedRecipient : c)),
        backfillOffers: prev.backfillOffers.map((o) =>
          o.id === offerId ? { ...o, status: 'accepted' as const } : o
        ),
        messages: [msg, ...prev.messages],
      };
    });
  };

  const declineBackfillOffer = (offerId: string) => {
    setState((prev) => ({
      ...prev,
      backfillOffers: prev.backfillOffers.map((o) =>
        o.id === offerId ? { ...o, status: 'declined' as const } : o
      ),
    }));
  };

  const submitBridgeCheckIn = (studentId: string, feeling: CheckInFeeling, note?: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;

      const decision = evaluateBridgeCheckIn(target.urgency, feeling);
      const now = prev.simulatedNow;

      let nextCounsellors = prev.counsellors;
      let nextBooking = target.booking;
      let nextSuggested = target.suggestedSlot;
      let nextStatus = target.status;
      let nextTriage = target.triageResult;
      const newAlerts: StaffAlert[] = [];
      const newMessages: MessageItem[] = [];

      if (decision.triggerSafety) {
        nextStatus = 'immediate_care';
        if (nextTriage) {
          nextTriage = { ...nextTriage, urgency: 'safety', safetyTriggered: true, hideColdWaterTip: true };
        }
        newAlerts.push({
          id: `alert-chk-safety-${Date.now()}`,
          studentId,
          studentName: target.name,
          type: 'safety_flag',
          message: `${target.name} tapped "Need urgent help" in bridge check-in. Immediate Care safety screen & duty alert active.`,
          createdAt: now,
          acknowledged: false,
        });
        newMessages.push({
          id: `msg-chk-safety-${Date.now()}`,
          studentId,
          channel: 'app',
          title: 'Immediate support resources opened',
          body: 'Crisis helplines are visible on your screen and a duty staff member has been alerted.',
          sentAt: now,
          read: false,
          actionType: 'safety',
        });
      } else if (decision.escalated) {
        newAlerts.push({
          id: `alert-worsen-${Date.now()}`,
          studentId,
          studentName: target.name,
          type: 'worsening_checkin',
          message: `${target.name}'s bridge check-in worsened ("Getting harder"). Priority raised to ${
            prev.rulesConfig.tierLabels[decision.newUrgency].title
          }.`,
          createdAt: now,
          acknowledged: false,
        });

        const maxAllowedDay = target.booking ? target.booking.dayOffset - 1 : 7;
        const earlierMatch = findEarliestMatchingSlot(
          nextCounsellors,
          target.quizAnswers?.topics ?? ['overwhelmed'],
          decision.newUrgency
        );

        if (earlierMatch && earlierMatch.matchedSlot.dayOffset <= maxAllowedDay) {
          if (decision.newUrgency === 'severe') {
            if (nextBooking) {
              nextCounsellors = releaseSlotInRoster(nextCounsellors, nextBooking.slotId);
            }
            nextCounsellors = bookSlotInRoster(
              nextCounsellors,
              earlierMatch.matchedSlot.id,
              studentId,
              target.name
            );
            nextBooking = createBookingReference(
              earlierMatch.counsellor,
              earlierMatch.matchedSlot,
              'counsellor',
              true
            );
            nextStatus = 'booked';
            newMessages.push({
              id: `msg-esc-auto-${Date.now()}`,
              studentId,
              channel: 'sms',
              title: `Earlier slot held: ${nextBooking.slotLabel}`,
              body: `Because things feel harder today, we raised your priority and held an earlier time (${nextBooking.slotLabel}) with ${earlierMatch.counsellor.name}.`,
              sentAt: now,
              read: false,
            });
          } else {
            nextSuggested = createBookingReference(
              earlierMatch.counsellor,
              earlierMatch.matchedSlot,
              'counsellor',
              false
            );
            nextStatus = target.booking ? target.status : 'suggested_slot';
            newMessages.push({
              id: `msg-esc-offer-${Date.now()}`,
              studentId,
              channel: 'sms',
              title: `Earlier support option available: ${nextSuggested.slotLabel}`,
              body: `Thanks for telling us things feel harder. You can tap to move into ${nextSuggested.slotLabel} with ${earlierMatch.counsellor.name}.`,
              sentAt: now,
              read: false,
              actionType: 'confirm_slot',
            });
          }
        }
      }

      const updatedCase: StudentCase = {
        ...target,
        urgency: decision.newUrgency,
        status: nextStatus,
        triageResult: nextTriage,
        booking: nextBooking,
        suggestedSlot: nextSuggested,
        checkIns: [
          {
            id: `chk-${Date.now()}`,
            timestamp: now,
            feeling,
            note,
            escalatedTo: decision.escalated ? decision.newUrgency : undefined,
            triggeredSafety: decision.triggerSafety,
          },
          ...target.checkIns,
        ],
        auditTrail: [
          {
            id: `aud-chk-${Date.now()}`,
            timestamp: now,
            actor: 'Bridge Monitor',
            action: decision.escalated
              ? `Escalated to ${prev.rulesConfig.tierLabels[decision.newUrgency].title}`
              : 'Bridge check-in recorded',
            details: decision.reason,
          },
          ...target.auditTrail,
        ],
      };

      return {
        ...prev,
        counsellors: nextCounsellors,
        cases: prev.cases.map((c) => (c.id === studentId ? updatedCase : c)),
        alerts: [...newAlerts, ...prev.alerts],
        messages: [...newMessages, ...prev.messages],
      };
    });
  };

  const scheduleMildReminder = (studentId: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;
      const reminderDate = new Date(prev.simulatedNow);
      reminderDate.setDate(reminderDate.getDate() + 3);
      const reminderIso = reminderDate.toISOString();

      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                reminderScheduledFor: reminderIso,
                auditTrail: [
                  {
                    id: `aud-rem-${Date.now()}`,
                    timestamp: prev.simulatedNow,
                    actor: 'Student',
                    action: 'Scheduled 3-day check-in reminder',
                    details: 'Opted into gentle follow-up check-in.',
                  },
                  ...c.auditTrail,
                ],
              }
            : c
        ),
        messages: [
          {
            id: `msg-rem-set-${Date.now()}`,
            studentId,
            channel: 'app',
            title: 'Reminder set for 3 days from now',
            body: 'We will send a gentle one-tap "How are you today?" check-in in a few days.',
            sentAt: prev.simulatedNow,
            read: false,
          },
          ...prev.messages,
        ],
      };
    });
  };

  const toggleDepartmentConsent = (studentId: string, deptId: DepartmentId) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;
      const current = target.consentByDepartment[deptId];
      const nextEnabled = !current.enabled;
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                consentByDepartment: {
                  ...c.consentByDepartment,
                  [deptId]: { ...current, enabled: nextEnabled },
                },
                auditTrail: [
                  {
                    id: `aud-passport-${Date.now()}`,
                    timestamp: prev.simulatedNow,
                    actor: 'Student (Passport)',
                    action: `${nextEnabled ? 'Granted' : 'Revoked'} Passport sharing with ${deptId}`,
                    details: `Per-department consent toggle updated by student.`,
                  },
                  ...c.auditTrail,
                ],
              }
            : c
        ),
      };
    });
  };

  const toggleDepartmentField = (
    studentId: string,
    deptId: DepartmentId,
    field: PassportField
  ) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;
      const current = target.consentByDepartment[deptId];
      const exists = current.sharedFields.includes(field);
      const nextFields = exists
        ? current.sharedFields.filter((f) => f !== field)
        : [...current.sharedFields, field];
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                consentByDepartment: {
                  ...c.consentByDepartment,
                  [deptId]: { ...current, sharedFields: nextFields },
                },
              }
            : c
        ),
      };
    });
  };

  const updatePassportSummary = (studentId: string, summary: string) => {
    setState((prev) => ({
      ...prev,
      cases: prev.cases.map((c) =>
        c.id === studentId ? { ...c, passportSummary: summary, passportSummaryConfirmed: true } : c
      ),
    }));
  };

  const markMessageRead = (msgId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === msgId ? { ...m, read: true } : m)),
    }));
  };

  const staffAcknowledgeAlert = (alertId: string, staffName = 'Claire Bennett (Duty)') => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) =>
        a.id === alertId ? { ...a, acknowledged: true, acknowledgedBy: staffName } : a
      ),
    }));
  };

  const staffConfirmSevereBooking = (studentId: string, staffName = 'Claire Bennett') => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target || !target.booking) return prev;
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId && c.booking
            ? {
                ...c,
                booking: {
                  ...c.booking,
                  humanConfirmedByStaff: true,
                  humanConfirmedByName: staffName,
                },
                auditTrail: [
                  {
                    id: `aud-hconf-${Date.now()}`,
                    timestamp: prev.simulatedNow,
                    actor: staffName,
                    action: 'Same-day human follow-up confirmed',
                    details: `Reviewed auto-booked slot (${c.booking.slotLabel}) and confirmed care plan.`,
                  },
                  ...c.auditTrail,
                ],
              }
            : c
        ),
        alerts: prev.alerts.map((a) =>
          a.studentId === studentId ? { ...a, acknowledged: true, acknowledgedBy: staffName } : a
        ),
        messages: [
          {
            id: `msg-hconf-${Date.now()}`,
            studentId,
            channel: 'app',
            title: `${staffName} checked your booking`,
            body: `A real person on our team confirmed your ${target.booking.slotLabel} session and is looking forward to talking with you.`,
            sentAt: prev.simulatedNow,
            read: false,
          },
          ...prev.messages,
        ],
      };
    });
  };

  const staffOverrideCase = (
    studentId: string,
    updates: { urgency?: UrgencyTier; assignedTeam?: DepartmentId; slotId?: string },
    reason: string,
    staffName = 'Dr. Priya Nair (Staff Override)'
  ) => {
    if (!reason.trim()) return;
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;

      let nextCounsellors = prev.counsellors;
      let nextBooking = target.booking;
      let nextHandoffs = target.handoffs;
      const now = prev.simulatedNow;

      if (updates.slotId && updates.slotId !== target.booking?.slotId) {
        if (target.booking) {
          nextCounsellors = releaseSlotInRoster(nextCounsellors, target.booking.slotId);
        }
        let foundSlot: TimeSlot | undefined;
        let foundCounsellor: Counsellor | undefined;
        for (const c of nextCounsellors) {
          const s = c.slots.find((sl) => sl.id === updates.slotId);
          if (s) {
            foundSlot = s;
            foundCounsellor = c;
            break;
          }
        }
        if (foundSlot && foundCounsellor) {
          nextCounsellors = bookSlotInRoster(nextCounsellors, foundSlot.id, studentId, target.name);
          nextBooking = createBookingReference(foundCounsellor, foundSlot, 'counsellor', true);
        }
      }

      if (updates.assignedTeam && updates.assignedTeam !== target.assignedTeam) {
        nextHandoffs = [
          {
            id: `ho-${Date.now()}`,
            timestamp: now,
            fromTeam: target.assignedTeam,
            toTeam: updates.assignedTeam,
            reason,
            consentVerified: target.consentByDepartment[updates.assignedTeam]?.enabled ?? false,
          },
          ...target.handoffs,
        ];
      }

      const nextUrgency = updates.urgency ?? target.urgency;
      const nextTeam = updates.assignedTeam ?? target.assignedTeam;

      return {
        ...prev,
        counsellors: nextCounsellors,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                urgency: nextUrgency,
                assignedTeam: nextTeam,
                booking: nextBooking,
                status: nextBooking ? 'booked' : c.status,
                handoffs: nextHandoffs,
                auditTrail: [
                  {
                    id: `aud-ovr-${Date.now()}`,
                    timestamp: now,
                    actor: staffName,
                    action: `Staff override applied (${prev.rulesConfig.tierLabels[nextUrgency].title} · ${nextTeam})`,
                    details: `Updated case routing/booking.`,
                    reason,
                  },
                  ...c.auditTrail,
                ],
              }
            : c
        ),
      };
    });
  };

  const staffRecordPassportView = (studentId: string, deptId: DepartmentId, staffName: string) => {
    setState((prev) => {
      const target = prev.cases.find((c) => c.id === studentId);
      if (!target) return prev;
      const consent = target.consentByDepartment[deptId];
      if (!consent?.enabled) return prev;

      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === studentId
            ? {
                ...c,
                departmentAccessLog: [
                  {
                    id: `acc-${Date.now()}`,
                    timestamp: prev.simulatedNow,
                    departmentId: deptId,
                    staffName,
                    viewedFields: consent.sharedFields,
                    note: 'Reviewed shared Tell-It-Once Passport summary',
                  },
                  ...c.departmentAccessLog,
                ],
              }
            : c
        ),
      };
    });
  };

  const toggleClinicianRuleApproval = () => {
    setState((prev) => ({
      ...prev,
      rulesConfig: {
        ...prev.rulesConfig,
        clinicianReviewStatus:
          prev.rulesConfig.clinicianReviewStatus === 'pending_review'
            ? 'reviewed_for_pilot'
            : 'pending_review',
        lastUpdated: prev.simulatedNow.slice(0, 10),
      },
    }));
  };

  const loadDemoPersona = (
    personaId: 'mild' | 'moderate' | 'severe' | 'safety',
    runImmediately: boolean
  ) => {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId);
    if (!persona) return;

    setState((prev) => {
      // Ensure active student matches persona metadata (Maya stays stu-maya; Jordan gets stu-maya slot or dedicated)
      const targetId = 'stu-maya';
      const updatedCases = prev.cases.map((c) =>
        c.id === targetId
          ? {
              ...c,
              name: persona.studentName,
              year: persona.year,
              program: persona.program,
            }
          : c
      );
      const nextState = { ...prev, activeStudentId: targetId, cases: updatedCases };
      if (runImmediately) {
        return applyQuizSubmission(nextState, targetId, persona.answers, true);
      }
      return nextState;
    });

    if (runImmediately) {
      setRoleView('student');
      setStudentSubTab('home');
    } else {
      setQuizDraft({
        step: 0,
        answers: { ...persona.answers },
        personaLabel: persona.label,
      });
      setRoleView('student');
      setStudentSubTab('quiz');
    }
  };

  const triggerDemoCancelSlot = (): { ok: boolean; message: string } => {
    let result = { ok: false, message: 'No booked slot available to cancel.' };
    setState((prev) => {
      // Prefer cancelling Tessa Kim's tomorrow slot (Day 1) so Elena Vance or Maya gets an earlier slot!
      const preferredOrder = ['stu-tessa', 'stu-omar', 'stu-noah'];
      let candidate = prev.cases.find((c) => preferredOrder.includes(c.id) && c.booking);
      if (!candidate) {
        candidate = prev.cases.find((c) => c.booking !== null);
      }
      if (!candidate || !candidate.booking) return prev;

      const { nextState, highlight } = runCancelWithBackfill(
        prev,
        candidate.id,
        'Demo highlight: Student cancelled booked session'
      );
      if (highlight) {
        setBackfillHighlight(highlight);
        result = {
          ok: true,
          message: `${highlight.freedBy}'s ${highlight.freedSlotLabel} slot was cancelled and immediately offered to ${highlight.offeredTo}.`,
        };
      } else {
        result = {
          ok: true,
          message: `${candidate.name}'s slot was cancelled and returned to available calendar inventory.`,
        };
      }
      return nextState;
    });
    return result;
  };

  const triggerDemoWorseningCheckIn = () => {
    // Pick active student if booked/moderate/mild, else fallback to Maya or Elena
    const targetId =
      activeStudent.urgency === 'mild' || activeStudent.urgency === 'moderate'
        ? activeStudent.id
        : 'stu-omar';
    submitBridgeCheckIn(
      targetId,
      'harder',
      'Demo: Sleep got worse over the last 48 hours and coursework feels unmanageable.'
    );
  };

  const advanceSimulatedTime = (days: number) => {
    setState((prev) => {
      const nextDate = new Date(prev.simulatedNow);
      nextDate.setDate(nextDate.getDate() + days);
      const nextIso = nextDate.toISOString();

      const newMessages: MessageItem[] = [];
      for (const c of prev.cases) {
        if (c.booking) {
          newMessages.push({
            id: `msg-time-chk-${c.id}-${Date.now()}`,
            studentId: c.id,
            channel: 'sms',
            title: `Bridge check-in while you wait (${days === 1 ? '+1 day' : '+1 week'})`,
            body: `Hi ${c.name.split(' ')[0]}, your session is ${c.booking.slotLabel}. How are you feeling today? Tap to check in so we can adjust support if needed.`,
            sentAt: nextIso,
            read: false,
            actionType: 'bridge_checkin',
          });
        } else if (c.reminderScheduledFor) {
          newMessages.push({
            id: `msg-time-rem-${c.id}-${Date.now()}`,
            studentId: c.id,
            channel: 'app',
            title: 'Your gentle check-in reminder',
            body: `Checking in as requested—how are things feeling today?`,
            sentAt: nextIso,
            read: false,
            actionType: 'bridge_checkin',
          });
        }
      }

      return {
        ...prev,
        simulatedNow: nextIso,
        messages: [...newMessages, ...prev.messages],
      };
    });
  };

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createFreshState());
    setBackfillHighlight(null);
    setQuizDraft({ step: 0, answers: EMPTY_ANSWERS });
    setStudentSubTab('home');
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
        setActiveStudentId: (id) => setState((p) => ({ ...p, activeStudentId: id })),
        selectedStaffCaseId: state.selectedStaffCaseId,
        setSelectedStaffCaseId: (id) => setState((p) => ({ ...p, selectedStaffCaseId: id })),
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
          setState((p) => ({
            ...p,
            simulatorParams:
              typeof updater === 'function' ? updater(p.simulatorParams) : updater,
          })),
        quizDraft,
        setQuizDraft,
        calendarCheckInfo,
        submitQuiz,
        confirmSuggestedSlot,
        cancelBooking,
        acknowledgeSafetySelfGuided,
        rescheduleBooking,
        acceptBackfillOffer,
        declineBackfillOffer,
        submitBridgeCheckIn,
        scheduleMildReminder,
        toggleDepartmentConsent,
        toggleDepartmentField,
        updatePassportSummary,
        markMessageRead,
        staffAcknowledgeAlert,
        staffConfirmSevereBooking,
        staffOverrideCase,
        staffRecordPassportView,
        toggleClinicianRuleApproval,
        loadDemoPersona,
        triggerDemoCancelSlot,
        triggerDemoWorseningCheckIn,
        advanceSimulatedTime,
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
