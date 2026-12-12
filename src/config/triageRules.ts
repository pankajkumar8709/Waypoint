import { DepartmentId, SupportTopic, UrgencyTier } from '../types/waypoint';

export interface TriageRuleConfig {
  version: string;
  clinicianReviewStatus: 'pending_review' | 'reviewed_for_pilot';
  clinicianReviewerName: string;
  lastUpdated: string;
  notice: string;
  weights: {
    mood: number;
    sleep: number;
    coping: number;
    duration: number;
    multiTopicBonusThreshold: number;
    multiTopicBonusPoints: number;
  };
  thresholds: {
    mildMaxScore: number; // 0..mildMaxScore => mild
    moderateMaxScore: number; // mildMaxScore+1..moderateMaxScore => moderate; above => severe
  };
  safetyOverride: {
    triggerValues: ('fleeting' | 'active')[];
    actionDescription: string;
    hideColdWaterTip: boolean;
  };
  steppedCareMapping: {
    mildDefaultTeam: DepartmentId;
    moderateTopicToTeam: Record<SupportTopic, DepartmentId>;
    severeDefaultTeam: DepartmentId;
  };
  tierLabels: Record<UrgencyTier, { title: string; studentBadge: string; staffBadge: string; summary: string }>;
}

/**
 * Editable rule-based triage configuration.
 * All safety-critical routing is deterministic and transparent—no AI scoring is used.
 */
export const TRIAGE_RULES_CONFIG: TriageRuleConfig = {
  version: '1.2-pilot',
  clinicianReviewStatus: 'pending_review',
  clinicianReviewerName: 'Dr. Priya Nair (Clinical Lead — Prototype Sign-off Pending)',
  lastUpdated: '2026-12-10',
  notice:
    'Clinician review required before real-world use. These deterministic scoring rules and self-help tips are configured for prototype demonstration and clinical governance review.',
  weights: {
    mood: 1,
    sleep: 1,
    coping: 1.5, // Coping difficulty weighs slightly higher for functional urgency
    duration: 1,
    multiTopicBonusThreshold: 3,
    multiTopicBonusPoints: 1.5,
  },
  thresholds: {
    mildMaxScore: 4.5,
    moderateMaxScore: 10,
  },
  safetyOverride: {
    triggerValues: ['fleeting', 'active'],
    actionDescription:
      'Immediately bypasses queue scoring, displays crisis helplines and talk-now options, hides cold-water tip, and triggers an immediate high-priority duty staff alert.',
    hideColdWaterTip: true,
  },
  steppedCareMapping: {
    mildDefaultTeam: 'peer_support',
    moderateTopicToTeam: {
      overwhelmed: 'workshops',
      sleep: 'workshops',
      falling_behind: 'academic',
      money: 'financial',
      access_needs: 'disability',
      loneliness: 'peer_support',
    },
    severeDefaultTeam: 'counselling',
  },
  tierLabels: {
    mild: {
      title: 'Light Support',
      studentBadge: 'Gentle self-care & peer options',
      staffBadge: 'Mild · Stepped Care',
      summary: 'Immediate calming strategies, light peer/workshop options, and an optional check-in reminder.',
    },
    moderate: {
      title: 'Guided Support',
      studentBadge: 'Calming tools + suggested session',
      staffBadge: 'Moderate · Guided',
      summary: 'Immediate calming tools plus a matched session within a few days, confirmed with one tap.',
    },
    severe: {
      title: 'Priority Support',
      studentBadge: 'Earliest time held for you',
      staffBadge: 'Priority · Same-Day Review',
      summary: 'Earliest available counsellor slot auto-held (including reserved emergency slots) with duty staff follow-up.',
    },
    safety: {
      title: 'Immediate Care',
      studentBadge: 'Talk to someone right now',
      staffBadge: 'Safety Follow-Up · Urgent',
      summary: 'Safety questions override booking delays: immediate crisis support options and live duty-staff alert.',
    },
  },
};

export interface QuizQuestionMeta {
  id: 'topics' | 'mood' | 'sleep' | 'coping' | 'duration' | 'preference' | 'safety';
  stepNumber: number;
  prompt: string;
  helperText: string;
}

export const QUIZ_QUESTIONS: QuizQuestionMeta[] = [
  {
    id: 'topics',
    stepNumber: 1,
    prompt: 'What has been weighing on you most lately?',
    helperText: 'Pick as many as fit—you do not need to know which university team handles which.',
  },
  {
    id: 'mood',
    stepNumber: 2,
    prompt: 'Over the past few days, how has your mood or emotional energy felt?',
    helperText: 'There is no right or wrong answer here.',
  },
  {
    id: 'sleep',
    stepNumber: 3,
    prompt: 'How has your sleep been?',
    helperText: 'Rest affects everything from focus to how heavy problems feel.',
  },
  {
    id: 'coping',
    stepNumber: 4,
    prompt: 'How manageable do everyday things (classes, meals, replying to messages) feel right now?',
    helperText: 'This helps us see how quickly practical or one-to-one support would help.',
  },
  {
    id: 'duration',
    stepNumber: 5,
    prompt: 'Roughly how long has it felt like this?',
    helperText: 'Short rough patches and longer build-ups benefit from different kinds of support.',
  },
  {
    id: 'preference',
    stepNumber: 6,
    prompt: 'What kind of support feels easiest to take right now?',
    helperText: 'We balance your preference with how soon each option is available.',
  },
  {
    id: 'safety',
    stepNumber: 7,
    prompt: 'One gentle safety check: when things get heavy, have you had thoughts of hurting yourself or wishing you were not here?',
    helperText: 'Your answer helps us connect you with immediate human care if you need it right now.',
  },
];
