export type UrgencyTier = 'mild' | 'moderate' | 'severe' | 'safety';

export type DepartmentId =
  | 'counselling'
  | 'academic'
  | 'financial'
  | 'disability'
  | 'peer_support'
  | 'workshops'
  | 'residence'
  | 'health'
  | 'career'
  | 'international'
  | 'chaplaincy'
  | 'study_skills';

export type SupportTopic =
  | 'overwhelmed'
  | 'sleep'
  | 'falling_behind'
  | 'money'
  | 'access_needs'
  | 'loneliness';

export type SupportPreference =
  | 'self_guided'
  | 'peer_or_group'
  | 'practical_advisor'
  | 'one_to_one';

export type SafetyResponse = 'none' | 'fleeting' | 'active';

export interface QuizAnswers {
  topics: SupportTopic[];
  mood: number; // 0..3
  sleep: number; // 0..3
  coping: number; // 0..3
  duration: number; // 0..3
  preference: SupportPreference;
  safety: SafetyResponse;
  optionalNote?: string;
}

export type SteppedCareChannel =
  | 'self_guided_tips'
  | 'peer_mentor'
  | 'group_workshop'
  | 'drop_in_session'
  | 'academic_advisor'
  | 'financial_advisor'
  | 'disability_advisor'
  | 'counsellor'
  | 'immediate_care';

export interface TriageBreakdownItem {
  ruleId: string;
  label: string;
  points: number;
  note: string;
}

export interface TriageResult {
  urgency: UrgencyTier;
  score: number;
  maxScore: number;
  safetyTriggered: boolean;
  hideColdWaterTip: boolean;
  recommendedChannel: SteppedCareChannel;
  recommendedTeam: DepartmentId;
  routingReasonPlain: string;
  breakdown: TriageBreakdownItem[];
}

export type PassportField = 'summary' | 'topics' | 'bookings' | 'checkins';

export interface DepartmentConsent {
  enabled: boolean;
  sharedFields: PassportField[];
}

export interface DepartmentAccessEvent {
  id: string;
  timestamp: string;
  departmentId: DepartmentId;
  staffName: string;
  viewedFields: PassportField[];
  note: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  reason?: string;
}

export type CheckInFeeling = 'okay' | 'struggling' | 'harder' | 'urgent';

export interface BridgeCheckIn {
  id: string;
  timestamp: string;
  feeling: CheckInFeeling;
  note?: string;
  escalatedTo?: UrgencyTier;
  triggeredSafety?: boolean;
}

export interface DepartmentHandoff {
  id: string;
  timestamp: string;
  fromTeam: DepartmentId;
  toTeam: DepartmentId;
  reason: string;
  consentVerified: boolean;
}

export type CaseStatus =
  | 'self_guided'
  | 'suggested_slot'
  | 'waiting_for_slot'
  | 'booked'
  | 'immediate_care'
  | 'resolved';

export interface BookingReference {
  slotId: string;
  counsellorId: string;
  counsellorName: string;
  slotLabel: string;
  isoDate: string;
  dayOffset: number;
  isEmergencySlot: boolean;
  channel: SteppedCareChannel;
  confirmedByStudent: boolean;
  humanConfirmedByStaff: boolean;
  humanConfirmedByName?: string;
}

export interface StudentCase {
  id: string;
  name: string;
  year: string;
  program: string;
  pronouns?: string;
  createdAt: string;
  urgency: UrgencyTier;
  status: CaseStatus;
  assignedTeam: DepartmentId;
  quizCompleted: boolean;
  quizAnswers: QuizAnswers | null;
  triageResult: TriageResult | null;
  consentToShareQuiz: boolean;
  passportSummary: string;
  passportSummaryConfirmed: boolean;
  consentByDepartment: Record<DepartmentId, DepartmentConsent>;
  departmentAccessLog: DepartmentAccessEvent[];
  booking: BookingReference | null;
  suggestedSlot: BookingReference | null;
  checkIns: BridgeCheckIn[];
  handoffs: DepartmentHandoff[];
  auditTrail: AuditEntry[];
  reminderScheduledFor?: string;
  /** Track 3: every team involved in this one shared case. Exactly one has role 'lead'. */
  involvements: CaseInvolvement[];
  /** Track 3: single chronological feed across all teams. */
  timeline: TimelineEvent[];
  emergencyAccess: EmergencyAccessGrant[];
  closure?: CaseClosure;
}

export type SlotStatus = 'available' | 'booked' | 'reserved_emergency';

export interface TimeSlot {
  id: string;
  counsellorId: string;
  dayOffset: number; // 0 = today, 1 = tomorrow, ...
  dayLabel: string;
  timeLabel: string;
  isoDate: string;
  status: SlotStatus;
  reservedForEmergency: boolean;
  bookedStudentId?: string;
  bookedStudentName?: string;
}

export interface Counsellor {
  id: string;
  name: string;
  role: string;
  team: DepartmentId;
  specialisms: SupportTopic[];
  bio: string;
  slots: TimeSlot[];
}

export interface BackfillOffer {
  id: string;
  slotId: string;
  counsellorId: string;
  counsellorName: string;
  slotLabel: string;
  isoDate: string;
  dayOffset: number;
  offeredToStudentId: string;
  offeredToStudentName: string;
  freedByStudentName: string;
  previousStudentBookingLabel?: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface MessageItem {
  id: string;
  studentId: string;
  channel: 'sms' | 'email' | 'app';
  title: string;
  body: string;
  sentAt: string;
  read: boolean;
  actionType?: 'confirm_slot' | 'accept_backfill' | 'bridge_checkin' | 'reminder' | 'safety';
}

export interface StaffAlert {
  id: string;
  studentId: string;
  studentName: string;
  type: 'severe_auto_book' | 'safety_flag' | 'worsening_checkin';
  message: string;
  createdAt: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
}

export interface DepartmentMeta {
  id: DepartmentId;
  name: string;
  shortName: string;
  description: string;
  typicalFocus: string;
}

export interface SimulatorParams {
  counsellorsCount: number;
  weeklyReferrals: number;
  cancellationRatePct: number;
  backfillEnabled: boolean;
  steppedCareEnabled: boolean;
}

export interface SimulatorResult {
  baselineWaitDays: number;
  improvedWaitDays: number;
  daysSaved: number;
  percentReduction: number;
  weeklyCounsellorCapacity: number;
  weeklyCounsellorDemandBaseline: number;
  weeklyCounsellorDemandImproved: number;
  effectiveSlotsRecovered: number;
  assumptions: string[];
}

/* ============================================================
   JOINED-UP CASE MANAGEMENT (Track 3) - shared contract
   ============================================================ */

export type InvolvementRole = 'lead' | 'contributing';
export type InvolvementStatus = 'invited' | 'active' | 'completed' | 'declined';

/** One team's participation in a student's single shared case. */
export interface CaseInvolvement {
  team: DepartmentId;
  role: InvolvementRole;
  status: InvolvementStatus;
  staffName: string;
  joinedAt: string;
  nextAction?: string;
  nextActionDueIso?: string;
  /** Who ended this involvement when status is 'declined'. */
  declinedBy?: 'team' | 'student';
}

export type TimelineKind =
  | 'intake'
  | 'referral'
  | 'referral_accepted'
  | 'referral_declined'
  | 'note'
  | 'outreach'
  | 'appointment'
  | 'action'
  | 'consent'
  | 'check_in'
  | 'access'
  | 'closure';

/** 'shared' = visible to every involved team with consent. 'restricted' = only the authoring team (e.g. clinical notes). */
export type TimelineSensitivity = 'shared' | 'restricted';

export interface TimelineEvent {
  id: string;
  timestamp: string;
  team: DepartmentId | 'student' | 'system';
  actorName: string;
  kind: TimelineKind;
  title: string;
  detail?: string;
  sensitivity: TimelineSensitivity;
  /** If set, the event's text reveals content from this passport field and is hidden from teams that have not been granted that field (unless they authored it or hold emergency access). */
  field?: PassportField;
  /** If true the student can see this event in "Your care team". Restricted events are never student-visible except as a generic line. */
  studentVisible: boolean;
}

export type ConsentBasis = 'student_consent' | 'necessary' | 'emergency';

export interface Referral {
  id: string;
  caseId: string;
  fromTeam: DepartmentId;
  toTeam: DepartmentId;
  fromStaffName: string;
  createdAt: string;
  reason: string;
  /** Consent-minimised warm handover note: the receiving team reads this instead of asking the student to repeat their story. */
  handoverNote: string;
  consentBasis: ConsentBasis;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  respondedAt?: string;
  respondedByName?: string;
  declineReason?: string;
}

export interface CaseTask {
  id: string;
  caseId: string;
  team: DepartmentId;
  title: string;
  ownerName: string;
  createdAt: string;
  dueIso: string;
  status: 'open' | 'done';
  completedAt?: string;
}

export interface EmergencyAccessGrant {
  id: string;
  staffId: string;
  team: DepartmentId;
  staffName: string;
  reason: string;
  grantedAt: string;
  expiresIso: string;
}

export type CaseClosureOutcome = 'supported_and_stable' | 'transferred_external' | 'student_disengaged' | 'no_longer_needed';

export interface CaseClosure {
  outcome: CaseClosureOutcome;
  reason: string;
  closedAt: string;
  closedByName: string;
  followUpDueIso?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  team: DepartmentId;
  title: string;
}

export interface OverlapFlag {
  id: string;
  caseId: string;
  teams: DepartmentId[];
  severity: 'info' | 'warning';
  message: string;
  suggestion: string;
}

export type FieldAccessMap = Record<PassportField, boolean>;

export interface StaffCaseView {
  staffTeam: DepartmentId;
  involvedAs: 'lead' | 'contributing' | 'invited' | 'none';
  emergencyAccessActive: boolean;
  fieldAccess: FieldAccessMap;
  lockedReasons: Partial<Record<PassportField, string>>;
  visibleTimeline: TimelineEvent[];
  hiddenTimelineCount: number;
}

export interface LeaderMetrics {
  openCases: number;
  multiTeamCases: number;
  avgTeamsPerMultiTeamCase: number;
  storyRetellsAvoided: number;
  referralAcceptRatePct: number | null;
  avgHoursToFirstContact: number | null;
  overdueTasks: number;
  openTasks: number;
  duplicateOutreachFlags: number;
  casesWithNamedLeadPct: number;
  closedWithFollowUp: number;
}



