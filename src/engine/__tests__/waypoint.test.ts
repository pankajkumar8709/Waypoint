import { describe, expect, it } from 'vitest';
import {
  createInitialCases,
  createInitialCounsellors,
  DEMO_PERSONAS,
  DEPARTMENTS_META,
} from '../../data/seedData';
import {
  bookSlotInRoster,
  buildBackfillOffer,
  evaluateBridgeCheckIn,
  findEarliestMatchingSlot,
  releaseSlotInRoster,
  selectBestStudentForBackfill,
} from '../scheduler';
import { calculateWaitTimeModel } from '../simulator';
import { buildTemplatePassportSummary, evaluateTriage } from '../triage';

describe('Triage rules engine (pure functions)', () => {
  it('routes mild scores to light stepped-care support without hiding cold-water tip', () => {
    const res = evaluateTriage({
      topics: ['sleep'],
      mood: 1,
      sleep: 1,
      coping: 1,
      duration: 0,
      preference: 'peer_or_group',
      safety: 'none',
    });

    expect(res.urgency).toBe('mild');
    expect(res.safetyTriggered).toBe(false);
    expect(res.hideColdWaterTip).toBe(false);
    expect(res.recommendedChannel).toBe('peer_mentor');
  });

  it('routes all 4 demo personas to their exact intended tiers', () => {
    const byId = Object.fromEntries(DEMO_PERSONAS.map((p) => [p.id, evaluateTriage(p.answers)]));

    expect(byId.mild.urgency).toBe('mild');
    expect(byId.mild.hideColdWaterTip).toBe(false);

    expect(byId.moderate.urgency).toBe('moderate');
    expect(byId.moderate.recommendedTeam).toBe('counselling');
    expect(byId.moderate.score).toBe(9.5);

    expect(byId.severe.urgency).toBe('severe');
    expect(byId.severe.recommendedChannel).toBe('counsellor');

    expect(byId.safety.urgency).toBe('safety');
    expect(byId.safety.safetyTriggered).toBe(true);
    expect(byId.safety.hideColdWaterTip).toBe(true);
    expect(byId.safety.recommendedChannel).toBe('immediate_care');
  });

  it('overrides all scoring when safety check indicates active or fleeting thoughts', () => {
    for (const safety of ['fleeting', 'active'] as const) {
      const res = evaluateTriage({
        topics: ['sleep'],
        mood: 0,
        sleep: 1,
        coping: 0,
        duration: 0,
        preference: 'self_guided',
        safety,
      });

      expect(res.urgency).toBe('safety');
      expect(res.safetyTriggered).toBe(true);
      expect(res.hideColdWaterTip).toBe(true);
      expect(res.recommendedChannel).toBe('immediate_care');
    }
  });

  it('routes single-topic practical mild/moderate cases via stepped care away from counsellor queue', () => {
    const academic = evaluateTriage({
      topics: ['falling_behind'],
      mood: 1,
      sleep: 1,
      coping: 1,
      duration: 0,
      preference: 'practical_advisor',
      safety: 'none',
    });
    expect(academic.recommendedTeam).toBe('academic');
    expect(academic.recommendedChannel).toBe('academic_advisor');

    const financial = evaluateTriage({
      topics: ['money'],
      mood: 2,
      sleep: 1,
      coping: 2,
      duration: 1,
      preference: 'practical_advisor',
      safety: 'none',
    });
    expect(financial.recommendedTeam).toBe('financial');
    expect(financial.recommendedChannel).toBe('financial_advisor');
  });

  it('builds deterministic template summary without AI', () => {
    const answers = {
      topics: ['overwhelmed', 'sleep'] as const,
      mood: 2,
      sleep: 2,
      coping: 2,
      duration: 1,
      preference: 'one_to_one' as const,
      safety: 'none' as const,
      optionalNote: 'Unsure which team to email',
    };
    const triage = evaluateTriage({ ...answers, topics: [...answers.topics] });
    const summary = buildTemplatePassportSummary(
      'Maya Lin',
      '1st Year',
      { ...answers, topics: [...answers.topics] },
      triage
    );

    expect(summary).toContain('Maya Lin (1st Year)');
    expect(summary).toContain('Unsure which team to email');
  });
});

describe('Scheduler, emergency reserves, backfill, and bridge escalation', () => {
  it('includes all 12 university departments for Tell-It-Once Passport', () => {
    expect(DEPARTMENTS_META).toHaveLength(12);
  });

  it('never assigns reserved emergency slots to moderate cases, but uses them for severe cases', () => {
    const counsellors = createInitialCounsellors();

    const moderateMatch = findEarliestMatchingSlot(
      counsellors,
      ['overwhelmed', 'sleep'],
      'moderate'
    );
    expect(moderateMatch).not.toBeNull();
    expect(moderateMatch!.matchedSlot.reservedForEmergency).toBe(false);

    const severeMatch = findEarliestMatchingSlot(
      counsellors,
      ['overwhelmed', 'sleep'],
      'severe'
    );
    expect(severeMatch).not.toBeNull();
    expect(severeMatch!.matchedSlot.dayOffset).toBe(0);
    expect(severeMatch!.usedEmergencyReserve).toBe(true);
  });

  it('selects highest-urgency waiting student for Smart Slot Backfill when a tomorrow slot cancels', () => {
    let counsellors = createInitialCounsellors();
    const cases = createInitialCases();

    // Release Tessa Kim's Day 1 (10:30) slot
    counsellors = releaseSlotInRoster(counsellors, 'slot-claire-d1-1030');
    const claire = counsellors.find((c) => c.id === 'c-claire')!;
    const freedSlot = claire.slots.find((s) => s.id === 'slot-claire-d1-1030')!;

    const bestRecipient = selectBestStudentForBackfill(cases, freedSlot, 'stu-tessa');
    expect(bestRecipient).not.toBeNull();
    // Elena Vance is severe and booked on Day 4, so she is picked ahead of moderate/mild
    expect(bestRecipient!.id).toBe('stu-elena');

    const offer = buildBackfillOffer(
      freedSlot,
      claire,
      bestRecipient!,
      'Tessa Kim',
      '2026-12-14T11:00:00'
    );
    expect(offer.status).toBe('pending');
    expect(offer.offeredToStudentId).toBe('stu-elena');

    const updatedRoster = bookSlotInRoster(
      counsellors,
      freedSlot.id,
      bestRecipient!.id,
      bestRecipient!.name
    );
    const bookedSlot = updatedRoster
      .find((c) => c.id === 'c-claire')!
      .slots.find((s) => s.id === 'slot-claire-d1-1030')!;
    expect(bookedSlot.status).toBe('booked');
    expect(bookedSlot.bookedStudentId).toBe('stu-elena');
  });

  it('escalates priority when bridge check-in worsens and triggers safety on urgent tap', () => {
    const modToSev = evaluateBridgeCheckIn('moderate', 'harder');
    expect(modToSev.escalated).toBe(true);
    expect(modToSev.newUrgency).toBe('severe');

    const mildToMod = evaluateBridgeCheckIn('mild', 'harder');
    expect(mildToMod.escalated).toBe(true);
    expect(mildToMod.newUrgency).toBe('moderate');

    const toSafety = evaluateBridgeCheckIn('mild', 'urgent');
    expect(toSafety.triggerSafety).toBe(true);
    expect(toSafety.newUrgency).toBe('safety');
  });
});

describe('Wait-time simulator queueing model', () => {
  it('shows ~3-week baseline wait dropping significantly with backfill and stepped care using same counsellors', () => {
    const both = calculateWaitTimeModel({
      counsellorsCount: 6,
      weeklyReferrals: 118,
      cancellationRatePct: 15,
      backfillEnabled: true,
      steppedCareEnabled: true,
    });

    expect(both.baselineWaitDays).toBeGreaterThanOrEqual(19);
    expect(both.baselineWaitDays).toBeLessThanOrEqual(23);
    expect(both.improvedWaitDays).toBeLessThan(6);
    expect(both.daysSaved).toBeGreaterThan(14);

    const neither = calculateWaitTimeModel({
      counsellorsCount: 6,
      weeklyReferrals: 118,
      cancellationRatePct: 15,
      backfillEnabled: false,
      steppedCareEnabled: false,
    });
    expect(neither.improvedWaitDays).toBe(neither.baselineWaitDays);
  });
});
