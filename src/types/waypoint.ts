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
