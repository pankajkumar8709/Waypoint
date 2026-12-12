import {
  BackfillOffer,
  BookingReference,
  CheckInFeeling,
  Counsellor,
  SteppedCareChannel,
  StudentCase,
  SupportTopic,
  TimeSlot,
  UrgencyTier,
} from '../types/waypoint';

const URGENCY_RANK: Record<UrgencyTier, number> = {
  safety: 4,
  severe: 3,
  moderate: 2,
  mild: 1,
};

export interface CalendarMatchResult {
  matchedSlot: TimeSlot;
  counsellor: Counsellor;
  checkedSlotsCount: number;
  specialismMatchScore: number;
  usedEmergencyReserve: boolean;
}

/**
 * Pure calendar cross-check:
 * Finds the earliest matching slot across the counsellor roster.
 * - Reserved emergency slots are ONLY usable for severe (or escalated) cases.
 * - Prefers counsellors whose specialisms overlap the student's topics, then earliest dayOffset/time.
 */
export function findEarliestMatchingSlot(
  counsellors: Counsellor[],
  topics: SupportTopic[],
  urgency: UrgencyTier,
  minDayOffset = 0
): CalendarMatchResult | null {
  const allowEmergencyReserve = urgency === 'severe';
  let checkedSlotsCount = 0;

  interface Candidate {
    slot: TimeSlot;
    counsellor: Counsellor;
    overlap: number;
    isEmergency: boolean;
  }

  const candidates: Candidate[] = [];

  for (const counsellor of counsellors) {
    const overlap = topics.filter((t) => counsellor.specialisms.includes(t)).length;
    for (const slot of counsellor.slots) {
      checkedSlotsCount++;
      if (slot.dayOffset < minDayOffset) continue;
      if (slot.status === 'booked') continue;
      if (slot.reservedForEmergency && !allowEmergencyReserve) continue;

      candidates.push({
        slot,
        counsellor,
        overlap,
        isEmergency: slot.reservedForEmergency,
      });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    // For severe cases, earliest possible day comes first (even if emergency reserve),
    // then specialism overlap, then non-emergency before emergency on the same day.
    if (a.slot.dayOffset !== b.slot.dayOffset) {
      return a.slot.dayOffset - b.slot.dayOffset;
    }
    if (urgency === 'severe') {
      if (a.slot.timeLabel !== b.slot.timeLabel) {
        return a.slot.timeLabel.localeCompare(b.slot.timeLabel);
      }
    }
    if (b.overlap !== a.overlap) {
      return b.overlap - a.overlap;
    }
    if (a.isEmergency !== b.isEmergency) {
      return a.isEmergency ? 1 : -1;
    }
    return a.slot.timeLabel.localeCompare(b.slot.timeLabel);
  });

  const best = candidates[0];
  return {
    matchedSlot: best.slot,
    counsellor: best.counsellor,
    checkedSlotsCount,
    specialismMatchScore: best.overlap,
    usedEmergencyReserve: best.isEmergency,
  };
}

export function createBookingReference(
  counsellor: Counsellor,
  slot: TimeSlot,
  channel: SteppedCareChannel,
  confirmedByStudent: boolean
): BookingReference {
  return {
    slotId: slot.id,
    counsellorId: counsellor.id,
    counsellorName: counsellor.name,
    slotLabel: `${slot.dayLabel} at ${slot.timeLabel}`,
    isoDate: slot.isoDate,
    dayOffset: slot.dayOffset,
    isEmergencySlot: slot.reservedForEmergency,
    channel,
    confirmedByStudent,
    humanConfirmedByStaff: false,
  };
}

export function bookSlotInRoster(
  counsellors: Counsellor[],
  slotId: string,
  studentId: string,
  studentName: string
): Counsellor[] {
  return counsellors.map((c) => ({
    ...c,
    slots: c.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            status: 'booked' as const,
            bookedStudentId: studentId,
            bookedStudentName: studentName,
          }
        : s
    ),
  }));
}

export function releaseSlotInRoster(counsellors: Counsellor[], slotId: string): Counsellor[] {
  return counsellors.map((c) => ({
    ...c,
    slots: c.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            status: s.reservedForEmergency ? ('reserved_emergency' as const) : ('available' as const),
            bookedStudentId: undefined,
            bookedStudentName: undefined,
          }
        : s
    ),
  }));
}

/**
 * Smart slot backfill:
 * Given a newly freed slot, finds the highest-urgency waiting student whose current booking
 * is later than the freed slot (or who has no slot yet) and creates a 1-tap backfill offer.
 */
export function selectBestStudentForBackfill(
  cases: StudentCase[],
  freedSlot: TimeSlot,
  excludeStudentId?: string
): StudentCase | null {
  const eligible = cases.filter((c) => {
    if (c.id === excludeStudentId) return false;
    if (c.urgency === 'safety' || c.status === 'resolved' || c.status === 'immediate_care') {
      return false;
    }
    if (freedSlot.reservedForEmergency && c.urgency !== 'severe') {
      return false;
    }
    // Either waiting without a slot, or currently booked on a later day
    if (!c.booking) {
      return c.status === 'waiting_for_slot' || c.status === 'suggested_slot' || c.urgency !== 'mild';
    }
    return c.booking.dayOffset > freedSlot.dayOffset;
  });

  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const rankDiff = URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency];
    if (rankDiff !== 0) return rankDiff;
    // Longest waiting (earliest createdAt) wins tie
    return a.createdAt.localeCompare(b.createdAt);
  });

  return eligible[0];
}

export function buildBackfillOffer(
  freedSlot: TimeSlot,
  counsellor: Counsellor,
  recipient: StudentCase,
  freedByStudentName: string,
  nowIso: string
): BackfillOffer {
  return {
    id: `backfill-${freedSlot.id}-${Date.now()}`,
    slotId: freedSlot.id,
    counsellorId: counsellor.id,
    counsellorName: counsellor.name,
    slotLabel: `${freedSlot.dayLabel} at ${freedSlot.timeLabel}`,
    isoDate: freedSlot.isoDate,
    dayOffset: freedSlot.dayOffset,
    offeredToStudentId: recipient.id,
    offeredToStudentName: recipient.name,
    freedByStudentName,
    previousStudentBookingLabel: recipient.booking?.slotLabel ?? 'Waitlist (no slot yet)',
    createdAt: nowIso,
    status: 'pending',
  };
}

export interface EscalationDecision {
  newUrgency: UrgencyTier;
  escalated: boolean;
  triggerSafety: boolean;
  reason: string;
}

/**
 * Evaluates a "How are you today?" bridge check-in and decides whether to escalate priority.
 */
export function evaluateBridgeCheckIn(
  currentUrgency: UrgencyTier,
  feeling: CheckInFeeling
): EscalationDecision {
  if (feeling === 'urgent') {
    return {
      newUrgency: 'safety',
      escalated: true,
      triggerSafety: true,
      reason: 'Student indicated urgent distress during bridge check-in -> Immediate Care safety path triggered.',
    };
  }

  if (feeling === 'harder') {
    if (currentUrgency === 'mild') {
      return {
        newUrgency: 'moderate',
        escalated: true,
        triggerSafety: false,
        reason: 'Bridge check-in showed worsening symptoms ("Getting harder") -> priority raised from Mild to Moderate.',
      };
    }
    if (currentUrgency === 'moderate') {
      return {
        newUrgency: 'severe',
        escalated: true,
        triggerSafety: false,
        reason: 'Bridge check-in showed worsening symptoms ("Getting harder") -> priority raised from Moderate to Priority Support (Severe).',
      };
    }
  }

  return {
    newUrgency: currentUrgency,
    escalated: false,
    triggerSafety: false,
    reason:
      feeling === 'okay'
        ? 'Bridge check-in steady ("Feeling okay"). Existing care plan maintained.'
        : 'Bridge check-in noted ongoing struggle; keeping active check-ins and current booking.',
  };
}
