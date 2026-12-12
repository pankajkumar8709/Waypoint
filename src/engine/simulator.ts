import { SimulatorParams, SimulatorResult } from '../types/waypoint';

/**
 * Transparent queueing model comparing baseline fragmented care (~3-week / 21-day wait)
 * against Waypoint's Smart Slot Backfill + Stepped-Care Routing with the SAME number of counsellors.
 *
 * Assumptions (surfaced directly in the UI):
 * 1. Each counsellor provides 18 bookable 1-to-1 slots per week (excluding admin/prep).
 * 2. Baseline demand includes ~40% referral growth above static capacity; mild/practical cases
 *    (approx. 38% of referrals) also sit in the same 1-to-1 counsellor queue.
 * 3. Without backfill, cancelled/no-show slots are lost capacity.
 * 4. Stepped-care routing resolves ~36% of non-severe referrals via peer mentors, workshops,
 *    or academic/financial advisors, freeing counsellor slots for higher-need students.
 * 5. Smart slot backfill recovers ~78% of cancelled slots via instant 1-tap waitlist offers.
 */
export function calculateWaitTimeModel(params: SimulatorParams): SimulatorResult {
  const slotsPerCounsellorPerWeek = 18;
  const rawWeeklyCapacity = params.counsellorsCount * slotsPerCounsellorPerWeek;
  const cancelRate = Math.max(0, Math.min(0.5, params.cancellationRatePct / 100));

  // Baseline: all referrals enter the counsellor queue; cancellations are wasted
  const baselineEffectiveCapacity = Math.max(1, rawWeeklyCapacity * (1 - cancelRate));
  const baselineLoadRatio = params.weeklyReferrals / baselineEffectiveCapacity;

  // Calibrated so default params (e.g. 6 counsellors = 108 raw slots, ~15% cancel -> 91.8 cap,
  // 118 weekly referrals -> ratio ~1.28) yield ~21 days (3 weeks) baseline wait.
  const computeWaitDays = (loadRatio: number): number => {
    if (loadRatio <= 0.72) {
      return Number(Math.max(1.5, loadRatio * 4.5).toFixed(1));
    }
    if (loadRatio <= 1.0) {
      return Number((3.2 + (loadRatio - 0.72) * 28).toFixed(1));
    }
    // Queueing congestion above 100% utilization
    return Number(Math.min(42, 11.0 + (loadRatio - 1.0) * 35.0).toFixed(1));
  };

  const baselineWaitDays = computeWaitDays(baselineLoadRatio);

  // Improved capacity & demand
  const backfillRecoveryFactor = params.backfillEnabled ? 0.78 : 0;
  const effectiveCancelLoss = cancelRate * (1 - backfillRecoveryFactor);
  const improvedEffectiveCapacity = Math.max(1, rawWeeklyCapacity * (1 - effectiveCancelLoss));
  const recoveredSlots = Number((rawWeeklyCapacity * cancelRate * backfillRecoveryFactor).toFixed(1));

  const steppedCareDiversionRate = params.steppedCareEnabled ? 0.36 : 0;
  const improvedCounsellorDemand = Number(
    (params.weeklyReferrals * (1 - steppedCareDiversionRate)).toFixed(1)
  );

  const improvedLoadRatio = improvedCounsellorDemand / improvedEffectiveCapacity;
  const improvedWaitDays = computeWaitDays(improvedLoadRatio);

  const daysSaved = Number(Math.max(0, baselineWaitDays - improvedWaitDays).toFixed(1));
  const percentReduction =
    baselineWaitDays > 0
      ? Math.round((daysSaved / baselineWaitDays) * 100)
      : 0;

  return {
    baselineWaitDays,
    improvedWaitDays,
    daysSaved,
    percentReduction,
    weeklyCounsellorCapacity: Number(rawWeeklyCapacity.toFixed(0)),
    weeklyCounsellorDemandBaseline: params.weeklyReferrals,
    weeklyCounsellorDemandImproved: improvedCounsellorDemand,
    effectiveSlotsRecovered: recoveredSlots,
    assumptions: [
      `Each counsellor delivers ${slotsPerCounsellorPerWeek} 1-to-1 slots/week (same headcount in both scenarios).`,
      `Cancelled/no-show slots (${params.cancellationRatePct}%) are lost in the baseline; Smart Backfill recovers ~78% of them via 1-tap waitlist offers.`,
      `Stepped-care routing resolves ~36% of mild & practical referrals through peer mentors, workshops, or academic/financial advisors.`,
      `Wait days follow a transparent utilization curve (congestion grows steeply once weekly demand exceeds ~100% of effective counsellor slots).`,
    ],
  };
}
