import { TRIAGE_RULES_CONFIG, TriageRuleConfig } from '../config/triageRules';
import {
  DepartmentId,
  QuizAnswers,
  SafetyResponse,
  SteppedCareChannel,
  SupportTopic,
  TriageBreakdownItem,
  TriageResult,
  UrgencyTier,
} from '../types/waypoint';

const TOPIC_HUMAN_LABELS: Record<SupportTopic, string> = {
  overwhelmed: 'feeling overwhelmed or anxious',
  sleep: 'difficulty sleeping',
  falling_behind: 'falling behind with coursework',
  money: 'money or financial stress',
  access_needs: 'accessibility or disability adjustments',
  loneliness: 'feeling disconnected or lonely',
};

const DEPARTMENT_NAMES: Record<DepartmentId, string> = {
  counselling: 'Counselling & Wellbeing',
  academic: 'Academic Advising',
  financial: 'Financial Aid & Bursaries',
  disability: 'Disability & Accessibility',
  peer_support: 'Peer Mentors & Listeners',
  workshops: 'Wellbeing Workshops & Drop-Ins',
  residence: 'Residence & Housing Support',
  health: 'Campus Health Clinic',
  career: 'Career & Placement Services',
  international: 'International Student Office',
  chaplaincy: 'Chaplaincy & Quiet Spaces',
  study_skills: 'Learning & Study Skills Centre',
};

function pickSteppedCareRoute(
  urgency: UrgencyTier,
  answers: QuizAnswers,
  config: TriageRuleConfig
): { channel: SteppedCareChannel; team: DepartmentId; reason: string } {
  if (urgency === 'safety') {
    return {
      channel: 'immediate_care',
      team: 'counselling',
      reason:
        'Because you shared thoughts of self-harm or feeling unsafe, we skipped waiting lists and connected you straight to immediate human support and crisis resources.',
    };
  }

  if (urgency === 'severe') {
    return {
      channel: 'counsellor',
      team: config.steppedCareMapping.severeDefaultTeam,
      reason:
        'Your answers show heavy strain across sleep and daily coping, so we matched you directly with a 1-to-1 counsellor and held the earliest available slot.',
    };
  }

  const primaryTopic = answers.topics[0] ?? 'overwhelmed';

  if (urgency === 'mild') {
    if (answers.preference === 'self_guided') {
      return {
        channel: 'self_guided_tips',
        team: 'workshops',
        reason:
          'Things sound tough right now, and starting with immediate calming tools plus an optional drop-in check-in keeps support light and pressure-free.',
      };
    }
    if (primaryTopic === 'falling_behind' && answers.topics.length === 1) {
      return {
        channel: 'academic_advisor',
        team: 'academic',
        reason:
          'Since coursework pressure is your main worry, an Academic Advisor can help with extensions and study planning right away—without waiting for counselling.',
      };
    }
    if (primaryTopic === 'money' && answers.topics.length === 1) {
      return {
        channel: 'financial_advisor',
        team: 'financial',
        reason:
          'Financial stress is best eased with practical money guidance first, so we routed you directly to Financial Aid & Bursaries.',
      };
    }
    return {
      channel: 'peer_mentor',
      team: config.steppedCareMapping.mildDefaultTeam,
      reason:
        'Matched to a Peer Mentor & guided self-help tools first—usually available within 24 hours—so you get warm support quickly while keeping counsellor slots open for higher-need cases.',
    };
  }

  // Moderate tier: stepped-care routing based on practical vs emotional focus and preference
  if (answers.preference === 'one_to_one') {
    return {
      channel: 'counsellor',
      team: 'counselling',
      reason:
        'You are carrying moderate distress and asked for a 1-to-1 conversation, so we found a counsellor slot in the next few days while giving you calming tools for tonight.',
    };
  }

  if (primaryTopic === 'falling_behind' && !answers.topics.includes('overwhelmed')) {
    return {
      channel: 'academic_advisor',
      team: 'academic',
      reason:
        'Because falling behind in classes is driving your stress, we matched you to Academic Advising + Wellbeing Drop-In for faster practical relief.',
    };
  }

  if (primaryTopic === 'money' && answers.topics.length <= 2) {
    return {
      channel: 'financial_advisor',
      team: 'financial',
      reason:
        'Money worries are a key driver here, so we paired immediate calming tools with a Financial Aid advisor slot.',
    };
  }

  if (primaryTopic === 'access_needs') {
    return {
      channel: 'disability_advisor',
      team: 'disability',
      reason:
        'You flagged accessibility or learning adjustments, so we matched you with Disability & Accessibility alongside wellbeing support.',
    };
  }

  if (answers.preference === 'peer_or_group') {
    return {
      channel: 'group_workshop',
      team: 'workshops',
      reason:
        'Matched to a small Wellbeing Workshop & Drop-In session happening soon, paired with practical coping tools for tonight.',
    };
  }

  // Default moderate: counsellor slot in next few days + calming tools
  return {
    channel: 'counsellor',
    team: 'counselling',
    reason:
      'Your answers point to overlapping worries affecting sleep and daily coping, so we suggested a 1-to-1 counsellor time in the next few days and gave you calming tools right now.',
  };
}

/**
 * Pure deterministic rule-based triage evaluation.
 */
export function evaluateTriage(
  answers: QuizAnswers,
  config: TriageRuleConfig = TRIAGE_RULES_CONFIG
): TriageResult {
  const moodPts = answers.mood * config.weights.mood;
  const sleepPts = answers.sleep * config.weights.sleep;
  const copingPts = answers.coping * config.weights.coping;
  const durationPts = answers.duration * config.weights.duration;
  const multiTopicPts =
    answers.topics.length >= config.weights.multiTopicBonusThreshold
      ? config.weights.multiTopicBonusPoints
      : 0;

  const totalScore = Number(
    (moodPts + sleepPts + copingPts + durationPts + multiTopicPts).toFixed(1)
  );
  const maxScore = Number(
    (
      3 * config.weights.mood +
      3 * config.weights.sleep +
      3 * config.weights.coping +
      3 * config.weights.duration +
      config.weights.multiTopicBonusPoints
    ).toFixed(1)
  );

  const safetyTriggered = (config.safetyOverride.triggerValues as SafetyResponse[]).includes(
    answers.safety
  );
  const hideColdWaterTip = safetyTriggered && config.safetyOverride.hideColdWaterTip;

  let urgency: UrgencyTier;
  if (safetyTriggered) {
    urgency = 'safety';
  } else if (totalScore <= config.thresholds.mildMaxScore) {
    urgency = 'mild';
  } else if (totalScore <= config.thresholds.moderateMaxScore) {
    urgency = 'moderate';
  } else {
    urgency = 'severe';
  }

  const route = pickSteppedCareRoute(urgency, answers, config);

  const breakdown: TriageBreakdownItem[] = [
    {
      ruleId: 'mood',
      label: 'Mood & emotional energy',
      points: moodPts,
      note: `Level ${answers.mood}/3 × weight ${config.weights.mood}`,
    },
    {
      ruleId: 'sleep',
      label: 'Sleep disruption',
      points: sleepPts,
      note: `Level ${answers.sleep}/3 × weight ${config.weights.sleep}`,
    },
    {
      ruleId: 'coping',
      label: 'Everyday coping load',
      points: copingPts,
      note: `Level ${answers.coping}/3 × weight ${config.weights.coping}`,
    },
    {
      ruleId: 'duration',
      label: 'How long it has lasted',
      points: durationPts,
      note: `Level ${answers.duration}/3 × weight ${config.weights.duration}`,
    },
    {
      ruleId: 'multi_topic',
      label: 'Cross-department overlap',
      points: multiTopicPts,
      note:
        multiTopicPts > 0
          ? `${answers.topics.length} areas selected (≥${config.weights.multiTopicBonusThreshold}) adds +${multiTopicPts}`
          : `${answers.topics.length} area(s) selected (bonus triggers at ${config.weights.multiTopicBonusThreshold}+)`,
    },
  ];

  if (safetyTriggered) {
    breakdown.unshift({
      ruleId: 'safety_override',
      label: 'Safety check override',
      points: 0,
      note: `Response "${answers.safety}" overrides score (${totalScore}) -> Immediate Care path`,
    });
  }

  return {
    urgency,
    score: totalScore,
    maxScore,
    safetyTriggered,
    hideColdWaterTip,
    recommendedChannel: route.channel,
    recommendedTeam: route.team,
    routingReasonPlain: route.reason,
    breakdown,
  };
}

/**
 * Deterministic template-based summary (NO AI). Designed for student review & consent.
 */
export function buildTemplatePassportSummary(
  studentName: string,
  year: string,
  answers: QuizAnswers,
  triage: TriageResult
): string {
  const topicText =
    answers.topics.length > 0
      ? answers.topics.map((t) => TOPIC_HUMAN_LABELS[t]).join(', ')
      : 'general wellbeing support';

  const sleepPhrases = [
    'sleeping fairly well',
    'having restless sleep',
    'barely sleeping or oversleeping',
    'experiencing severe sleep loss for days',
  ];
  const copingPhrases = [
    'managing daily routines',
    'needing extra effort for daily tasks',
    'falling behind and struggling to get started',
    'feeling completely overwhelmed by daily routines',
  ];

  const teamLabel = DEPARTMENT_NAMES[triage.recommendedTeam];
  const noteFragment = answers.optionalNote?.trim()
    ? ` Student note: "${answers.optionalNote.trim()}".`
    : '';

  return `${studentName} (${year}) reached out about ${topicText}. They report ${
    sleepPhrases[answers.sleep] ?? 'sleep disruption'
  } and ${
    copingPhrases[answers.coping] ?? 'coping strain'
  }. Initial routing: ${teamLabel} (${TRIAGE_RULES_CONFIG.tierLabels[triage.urgency].title}).${noteFragment}`;
}
