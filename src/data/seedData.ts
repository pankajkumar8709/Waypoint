import {
  Counsellor,
  DepartmentConsent,
  DepartmentId,
  DepartmentMeta,
  MessageItem,
  QuizAnswers,
  StaffAlert,
  StudentCase,
} from '../types/waypoint';

export const BASE_SIMULATION_ISO = '2026-12-14T11:00:00'; // Monday morning base

export function formatDayLabel(baseIso: string, dayOffset: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + dayOffset);
  if (dayOffset === 0) return 'Today (Mon)';
  if (dayOffset === 1) return 'Tomorrow (Tue)';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function addDaysIso(baseIso: string, dayOffset: number, timeStr = '09:00'): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + dayOffset);
  const [hh, mm] = timeStr.split(':').map(Number);
  d.setHours(hh || 9, mm || 0, 0, 0);
  return d.toISOString();
}

export const DEPARTMENTS_META: DepartmentMeta[] = [
  {
    id: 'counselling',
    name: 'Counselling & Wellbeing',
    shortName: 'Counselling',
    description: '1-to-1 therapeutic support and emotional wellbeing plans.',
    typicalFocus: 'Anxiety, low mood, burnout, trauma, crisis support',
  },
  {
    id: 'academic',
    name: 'Academic Advising',
    shortName: 'Academic',
    description: 'Course load adjustments, extensions, and academic recovery plans.',
    typicalFocus: 'Falling behind, missed deadlines, study load',
  },
  {
    id: 'financial',
    name: 'Financial Aid & Bursaries',
    shortName: 'Financial Aid',
    description: 'Emergency bursaries, tuition payment flexibility, and budgeting help.',
    typicalFocus: 'Rent stress, unexpected costs, part-time work strain',
  },
  {
    id: 'disability',
    name: 'Disability & Accessibility',
    shortName: 'Accessibility',
    description: 'Learning accommodations, sensory/focus adjustments, and exam support.',
    typicalFocus: 'ADHD/neurodivergence, chronic health, accommodation plans',
  },
  {
    id: 'peer_support',
    name: 'Peer Mentors & Listeners',
    shortName: 'Peer Support',
    description: 'Trained student mentors for warm, non-clinical conversations.',
    typicalFocus: 'First-year adjustment, loneliness, gentle check-ins',
  },
  {
    id: 'workshops',
    name: 'Wellbeing Workshops & Drop-Ins',
    shortName: 'Workshops',
    description: 'Same-week small group sessions on sleep, calm, and focus.',
    typicalFocus: 'Sleep hygiene, exam calm, grounding skills',
  },
  {
    id: 'residence',
    name: 'Residence & Housing Support',
    shortName: 'Residence',
    description: 'Roommate mediation, quiet housing options, and on-campus care.',
    typicalFocus: 'Dorm stress, housing stability',
  },
  {
    id: 'health',
    name: 'Campus Health Clinic',
    shortName: 'Health Clinic',
    description: 'Primary medical care, sleep evaluation, and GP consultations.',
    typicalFocus: 'Physical fatigue, insomnia, medication review',
  },
  {
    id: 'career',
    name: 'Career & Placement Services',
    shortName: 'Careers',
    description: 'Internship stress, career clarity, and placement adjustments.',
    typicalFocus: 'Placement pressure, future uncertainty',
  },
  {
    id: 'international',
    name: 'International Student Office',
    shortName: 'International',
    description: 'Visa reassurance, cultural adjustment, and family-away support.',
    typicalFocus: 'Homesickness, visa deadlines',
  },
  {
    id: 'chaplaincy',
    name: 'Chaplaincy & Quiet Spaces',
    shortName: 'Quiet Spaces',
    description: 'Multifaith & secular reflection spaces and compassionate listening.',
    typicalFocus: 'Grief, meaning, quiet decompression',
  },
  {
    id: 'study_skills',
    name: 'Learning & Study Skills Centre',
    shortName: 'Study Skills',
    description: 'Practical coaching on time-blocking, reading, and assignment triage.',
    typicalFocus: 'Procrastination, assignment planning',
  },
];

export function createDefaultConsent(
  primaryTeam: DepartmentId,
  enableSecondaryTeams: DepartmentId[] = []
): Record<DepartmentId, DepartmentConsent> {
  const result = {} as Record<DepartmentId, DepartmentConsent>;
  for (const dept of DEPARTMENTS_META) {
    const enabled = dept.id === primaryTeam || enableSecondaryTeams.includes(dept.id);
    result[dept.id] = {
      enabled,
      sharedFields: enabled ? ['summary', 'topics', 'bookings'] : ['summary', 'topics'],
    };
  }
  return result;
}

export function createInitialCounsellors(): Counsellor[] {
  const b = BASE_SIMULATION_ISO;
  return [
    {
      id: 'c-claire',
      name: 'Claire Bennett',
      role: 'Senior Student Counsellor',
      team: 'counselling',
      specialisms: ['overwhelmed', 'sleep', 'falling_behind'],
      bio: 'Warm, practical support for first-year transition, overwhelm, and sleep recovery.',
      slots: [
        {
          id: 'slot-claire-d0-1400',
          counsellorId: 'c-claire',
          dayOffset: 0,
          dayLabel: formatDayLabel(b, 0),
          timeLabel: '14:00',
          isoDate: addDaysIso(b, 0, '14:00'),
          status: 'booked',
          reservedForEmergency: false,
          bookedStudentId: 'stu-noah',
          bookedStudentName: 'Noah Alvarez',
        },
        {
          id: 'slot-claire-d0-1600',
          counsellorId: 'c-claire',
          dayOffset: 0,
          dayLabel: formatDayLabel(b, 0),
          timeLabel: '16:00',
          isoDate: addDaysIso(b, 0, '16:00'),
          status: 'reserved_emergency',
          reservedForEmergency: true,
        },
        {
          id: 'slot-claire-d1-1030',
          counsellorId: 'c-claire',
          dayOffset: 1,
          dayLabel: formatDayLabel(b, 1),
          timeLabel: '10:30',
          isoDate: addDaysIso(b, 1, '10:30'),
          status: 'booked',
          reservedForEmergency: false,
          bookedStudentId: 'stu-tessa',
          bookedStudentName: 'Tessa Kim',
        },
        {
          id: 'slot-claire-d2-1100',
          counsellorId: 'c-claire',
          dayOffset: 2,
          dayLabel: formatDayLabel(b, 2),
          timeLabel: '11:00',
          isoDate: addDaysIso(b, 2, '11:00'),
          status: 'available',
          reservedForEmergency: false,
        },
        {
          id: 'slot-claire-d3-1500',
          counsellorId: 'c-claire',
          dayOffset: 3,
          dayLabel: formatDayLabel(b, 3),
          timeLabel: '15:00',
          isoDate: addDaysIso(b, 3, '15:00'),
          status: 'available',
          reservedForEmergency: false,
        },
      ],
    },
    {
      id: 'c-marcus',
      name: 'Marcus Reid',
      role: 'Wellbeing & Accessibility Counsellor',
      team: 'counselling',
      specialisms: ['access_needs', 'sleep', 'overwhelmed'],
      bio: 'Focuses on neurodiversity, sensory overwhelm, and joined-up academic/disability support.',
      slots: [
        {
          id: 'slot-marcus-d0-1530',
          counsellorId: 'c-marcus',
          dayOffset: 0,
          dayLabel: formatDayLabel(b, 0),
          timeLabel: '15:30',
          isoDate: addDaysIso(b, 0, '15:30'),
          status: 'reserved_emergency',
          reservedForEmergency: true,
        },
        {
          id: 'slot-marcus-d1-1330',
          counsellorId: 'c-marcus',
          dayOffset: 1,
          dayLabel: formatDayLabel(b, 1),
          timeLabel: '13:30',
          isoDate: addDaysIso(b, 1, '13:30'),
          status: 'available',
          reservedForEmergency: false,
        },
        {
          id: 'slot-marcus-d2-1430',
          counsellorId: 'c-marcus',
          dayOffset: 2,
          dayLabel: formatDayLabel(b, 2),
          timeLabel: '14:30',
          isoDate: addDaysIso(b, 2, '14:30'),
          status: 'available',
          reservedForEmergency: false,
        },
        {
          id: 'slot-marcus-d4-1000',
          counsellorId: 'c-marcus',
          dayOffset: 4,
          dayLabel: formatDayLabel(b, 4),
          timeLabel: '10:00',
          isoDate: addDaysIso(b, 4, '10:00'),
          status: 'booked',
          reservedForEmergency: false,
          bookedStudentId: 'stu-elena',
          bookedStudentName: 'Elena Vance',
        },
      ],
    },
    {
      id: 'c-nadia',
      name: 'Nadia Farooq',
      role: 'Student Support & Financial Stress Specialist',
      team: 'counselling',
      specialisms: ['money', 'loneliness', 'falling_behind'],
      bio: 'Connects emotional wellbeing with practical bursary, housing, and academic options.',
      slots: [
        {
          id: 'slot-nadia-d1-0930',
          counsellorId: 'c-nadia',
          dayOffset: 1,
          dayLabel: formatDayLabel(b, 1),
          timeLabel: '09:30',
          isoDate: addDaysIso(b, 1, '09:30'),
          status: 'reserved_emergency',
          reservedForEmergency: true,
        },
        {
          id: 'slot-nadia-d2-1000',
          counsellorId: 'c-nadia',
          dayOffset: 2,
          dayLabel: formatDayLabel(b, 2),
          timeLabel: '10:00',
          isoDate: addDaysIso(b, 2, '10:00'),
          status: 'booked',
          reservedForEmergency: false,
          bookedStudentId: 'stu-omar',
          bookedStudentName: 'Omar Haddad',
        },
        {
          id: 'slot-nadia-d3-1130',
          counsellorId: 'c-nadia',
          dayOffset: 3,
          dayLabel: formatDayLabel(b, 3),
          timeLabel: '11:30',
          isoDate: addDaysIso(b, 3, '11:30'),
          status: 'available',
          reservedForEmergency: false,
        },
        {
          id: 'slot-nadia-d5-1400',
          counsellorId: 'c-nadia',
          dayOffset: 5,
          dayLabel: formatDayLabel(b, 5),
          timeLabel: '14:00',
          isoDate: addDaysIso(b, 5, '14:00'),
          status: 'available',
          reservedForEmergency: false,
        },
      ],
    },
  ];
}

export interface DemoPersona {
  id: 'mild' | 'moderate' | 'severe' | 'safety';
  label: string;
  studentName: string;
  year: string;
  program: string;
  tagline: string;
  story: string;
  answers: QuizAnswers;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'mild',
    label: 'Mild · Jordan',
    studentName: 'Jordan Patel',
    year: '2nd Year',
    program: 'BSc Computer Science',
    tagline: 'Light stress & restless sleep before project week',
    story: 'Feeling stretched before a lab deadline, wants quick grounding tips and maybe a peer check-in.',
    answers: {
      topics: ['sleep', 'falling_behind'],
      mood: 1,
      sleep: 1,
      coping: 1,
      duration: 0,
      preference: 'peer_or_group',
      safety: 'none',
      optionalNote: 'Just feeling a bit wound up before Friday deadlines.',
    },
  },
  {
    id: 'moderate',
    label: 'Moderate · Maya (Main)',
    studentName: 'Maya Lin',
    year: '1st Year',
    program: 'BA Design & Psychology',
    tagline: 'Overwhelmed, sleeping badly, unsure which department to turn to',
    story:
      'First-year student juggling coursework, poor sleep, and worry about an accessibility & bursary form—normally bounced across 4 teams.',
    answers: {
      topics: ['overwhelmed', 'sleep', 'falling_behind', 'access_needs'],
      mood: 2,
      sleep: 2,
      coping: 2,
      duration: 1,
      preference: 'one_to_one',
      safety: 'none',
      optionalNote: 'Not sure if I need counselling, academic extensions, or disability adjustments.',
    },
  },
  {
    id: 'severe',
    label: 'Severe · Maya (Priority)',
    studentName: 'Maya Lin',
    year: '1st Year',
    program: 'BA Design & Psychology',
    tagline: 'Exhausted for weeks, struggling with daily basics — auto-held slot',
    story:
      'Maya has barely slept all week and cannot keep up with classes or meals. Needs priority human care without navigating forms.',
    answers: {
      topics: ['overwhelmed', 'sleep', 'falling_behind', 'money'],
      mood: 3,
      sleep: 3,
      coping: 3,
      duration: 2,
      preference: 'one_to_one',
      safety: 'none',
      optionalNote: 'Everything feels too heavy to organize right now.',
    },
  },
  {
    id: 'safety',
    label: 'Safety Flag · Immediate',
    studentName: 'Maya Lin',
    year: '1st Year',
    program: 'BA Design & Psychology',
    tagline: 'Safety check overrides queue — helplines + live staff alert',
    story:
      'Demonstrates the non-negotiable safety path: immediate helpline resources, cold-water tip suppressed, and high-priority duty alert.',
    answers: {
      topics: ['overwhelmed', 'sleep', 'loneliness'],
      mood: 3,
      sleep: 3,
      coping: 3,
      duration: 2,
      preference: 'one_to_one',
      safety: 'fleeting',
      optionalNote: 'Feeling very alone tonight and unsure how to get through the week.',
    },
  },
];

export function createInitialCases(): StudentCase[] {
  const b = BASE_SIMULATION_ISO;
  return [
    {
      id: 'stu-elena',
      name: 'Elena Vance',
      year: '2nd Year',
      program: 'BSc Biology',
      createdAt: addDaysIso(b, -4, '21:15'),
      urgency: 'severe',
      status: 'booked',
      assignedTeam: 'counselling',
      quizCompleted: true,
      quizAnswers: {
        topics: ['overwhelmed', 'sleep', 'falling_behind'],
        mood: 3,
        sleep: 3,
        coping: 2,
        duration: 2,
        preference: 'one_to_one',
        safety: 'none',
      },
      triageResult: {
        urgency: 'severe',
        score: 11.5,
        maxScore: 15,
        safetyTriggered: false,
        hideColdWaterTip: false,
        recommendedChannel: 'counsellor',
        recommendedTeam: 'counselling',
        routingReasonPlain:
          'Heavy strain across sleep and daily coping; matched to 1-to-1 counsellor and placed in priority queue for earlier backfill.',
        breakdown: [],
      },
      consentToShareQuiz: true,
      passportSummary:
        'Elena Vance (2nd Year) reached out about feeling overwhelmed, difficulty sleeping, and falling behind. Currently holding a Friday slot and awaiting an earlier backfill opening.',
      passportSummaryConfirmed: true,
      consentByDepartment: createDefaultConsent('counselling', ['academic']),
      departmentAccessLog: [
        {
          id: 'acc-elena-1',
          timestamp: addDaysIso(b, -3, '09:30'),
          departmentId: 'counselling',
          staffName: 'Marcus Reid',
          viewedFields: ['summary', 'topics', 'bookings'],
          note: 'Initial triage review',
        },
      ],
      booking: {
        slotId: 'slot-marcus-d4-1000',
        counsellorId: 'c-marcus',
        counsellorName: 'Marcus Reid',
        slotLabel: `${formatDayLabel(b, 4)} at 10:00`,
        isoDate: addDaysIso(b, 4, '10:00'),
        dayOffset: 4,
        isEmergencySlot: false,
        channel: 'counsellor',
        confirmedByStudent: true,
        humanConfirmedByStaff: true,
        humanConfirmedByName: 'Claire Bennett',
      },
      suggestedSlot: null,
      checkIns: [
        {
          id: 'chk-elena-1',
          timestamp: addDaysIso(b, -2, '10:00'),
          feeling: 'struggling',
          note: 'Still tired, waiting for Thursday/Friday.',
        },
      ],
      handoffs: [
        {
          id: 'ho-elena-1',
          timestamp: addDaysIso(b, -3, '11:00'),
          fromTeam: 'counselling',
          toTeam: 'academic',
          reason: 'Shared consented summary so lab deadline extension could be granted without repeating story.',
          consentVerified: true,
        },
      ],
      auditTrail: [
        {
          id: 'aud-elena-1',
          timestamp: addDaysIso(b, -4, '21:16'),
          actor: 'Rules Engine',
          action: 'Triage scored: Priority Support (11.5/15)',
          details: 'Auto-matched to Marcus Reid; eligible for Smart Slot Backfill.',
        },
      ],
    },
    {
      id: 'stu-tessa',
      name: 'Tessa Kim',
      year: '3rd Year',
      program: 'BA Economics',
      createdAt: addDaysIso(b, -2, '14:20'),
      urgency: 'moderate',
      status: 'booked',
      assignedTeam: 'counselling',
      quizCompleted: true,
      quizAnswers: {
        topics: ['overwhelmed', 'sleep'],
        mood: 2,
        sleep: 2,
        coping: 1,
        duration: 1,
        preference: 'one_to_one',
        safety: 'none',
      },
      triageResult: {
        urgency: 'moderate',
        score: 6.5,
        maxScore: 15,
        safetyTriggered: false,
        hideColdWaterTip: false,
        recommendedChannel: 'counsellor',
        recommendedTeam: 'counselling',
        routingReasonPlain: 'Moderate sleep & exam worry; confirmed tomorrow morning slot with Claire Bennett.',
        breakdown: [],
      },
      consentToShareQuiz: true,
      passportSummary:
        'Tessa Kim (3rd Year) reached out about exam overwhelm and restless sleep. Scheduled with Claire Bennett tomorrow at 10:30.',
      passportSummaryConfirmed: true,
      consentByDepartment: createDefaultConsent('counselling'),
      departmentAccessLog: [],
      booking: {
        slotId: 'slot-claire-d1-1030',
        counsellorId: 'c-claire',
        counsellorName: 'Claire Bennett',
        slotLabel: `${formatDayLabel(b, 1)} at 10:30`,
        isoDate: addDaysIso(b, 1, '10:30'),
        dayOffset: 1,
        isEmergencySlot: false,
        channel: 'counsellor',
        confirmedByStudent: true,
        humanConfirmedByStaff: true,
        humanConfirmedByName: 'Claire Bennett',
      },
      suggestedSlot: null,
      checkIns: [],
      handoffs: [],
      auditTrail: [
        {
          id: 'aud-tessa-1',
          timestamp: addDaysIso(b, -2, '14:22'),
          actor: 'Scheduler',
          action: 'Slot confirmed',
          details: 'Booked Tomorrow at 10:30 with Claire Bennett.',
        },
      ],
    },
    {
      id: 'stu-omar',
      name: 'Omar Haddad',
      year: '1st Year',
      program: 'BEng Mechanical',
      createdAt: addDaysIso(b, -1, '19:45'),
      urgency: 'moderate',
      status: 'booked',
      assignedTeam: 'financial',
      quizCompleted: true,
      quizAnswers: {
        topics: ['money', 'falling_behind'],
        mood: 2,
        sleep: 1,
        coping: 2,
        duration: 1,
        preference: 'practical_advisor',
        safety: 'none',
      },
      triageResult: {
        urgency: 'moderate',
        score: 7.0,
        maxScore: 15,
        safetyTriggered: false,
        hideColdWaterTip: false,
        recommendedChannel: 'financial_advisor',
        recommendedTeam: 'financial',
        routingReasonPlain: 'Financial strain and missed labs; paired with Nadia Farooq and Financial Aid.',
        breakdown: [],
      },
      consentToShareQuiz: true,
      passportSummary:
        'Omar Haddad (1st Year) reached out about part-time shift conflicts and bursary stress affecting coursework.',
      passportSummaryConfirmed: true,
      consentByDepartment: createDefaultConsent('financial', ['counselling', 'academic']),
      departmentAccessLog: [],
      booking: {
        slotId: 'slot-nadia-d2-1000',
        counsellorId: 'c-nadia',
        counsellorName: 'Nadia Farooq',
        slotLabel: `${formatDayLabel(b, 2)} at 10:00`,
        isoDate: addDaysIso(b, 2, '10:00'),
        dayOffset: 2,
        isEmergencySlot: false,
        channel: 'financial_advisor',
        confirmedByStudent: true,
        humanConfirmedByStaff: false,
      },
      suggestedSlot: null,
      checkIns: [],
      handoffs: [],
      auditTrail: [
        {
          id: 'aud-omar-1',
          timestamp: addDaysIso(b, -1, '19:46'),
          actor: 'Rules Engine',
          action: 'Stepped-care route: Financial Aid + Support',
          details: 'Diverted from generic waitlist directly to specialist financial wellbeing slot.',
        },
      ],
    },
    {
      id: 'stu-noah',
      name: 'Noah Alvarez',
      year: '4th Year',
      program: 'BA History',
      createdAt: addDaysIso(b, -3, '16:10'),
      urgency: 'moderate',
      status: 'booked',
      assignedTeam: 'counselling',
      quizCompleted: true,
      quizAnswers: {
        topics: ['overwhelmed', 'loneliness'],
        mood: 2,
        sleep: 2,
        coping: 1,
        duration: 2,
        preference: 'one_to_one',
        safety: 'none',
      },
      triageResult: {
        urgency: 'moderate',
        score: 7.5,
        maxScore: 15,
        safetyTriggered: false,
        hideColdWaterTip: false,
        recommendedChannel: 'counsellor',
        recommendedTeam: 'counselling',
        routingReasonPlain: 'Matched with Claire Bennett for thesis stress and isolation.',
        breakdown: [],
      },
      consentToShareQuiz: true,
      passportSummary: 'Noah Alvarez (4th Year) experiencing thesis isolation and poor sleep.',
      passportSummaryConfirmed: true,
      consentByDepartment: createDefaultConsent('counselling'),
      departmentAccessLog: [],
      booking: {
        slotId: 'slot-claire-d0-1400',
        counsellorId: 'c-claire',
        counsellorName: 'Claire Bennett',
        slotLabel: `${formatDayLabel(b, 0)} at 14:00`,
        isoDate: addDaysIso(b, 0, '14:00'),
        dayOffset: 0,
        isEmergencySlot: false,
        channel: 'counsellor',
        confirmedByStudent: true,
        humanConfirmedByStaff: true,
        humanConfirmedByName: 'Claire Bennett',
      },
      suggestedSlot: null,
      checkIns: [],
      handoffs: [],
      auditTrail: [],
    },
    {
      id: 'stu-maya',
      name: 'Maya Lin',
      year: '1st Year',
      program: 'BA Design & Psychology',
      createdAt: b,
      urgency: 'moderate',
      status: 'self_guided',
      assignedTeam: 'counselling',
      quizCompleted: false,
      quizAnswers: null,
      triageResult: null,
      consentToShareQuiz: false,
      passportSummary: '',
      passportSummaryConfirmed: false,
      consentByDepartment: createDefaultConsent('counselling', ['academic', 'disability']),
      departmentAccessLog: [],
      booking: null,
      suggestedSlot: null,
      checkIns: [],
      handoffs: [],
      auditTrail: [],
    },
  ];
}

export function createInitialMessages(): MessageItem[] {
  return [
    {
      id: 'msg-welcome-maya',
      studentId: 'stu-maya',
      channel: 'app',
      title: 'Welcome to Waypoint — 24/7 Front Door',
      body: 'Take a 2-minute check-in whenever you need. You do not have to figure out which department to email first.',
      sentAt: BASE_SIMULATION_ISO,
      read: true,
    },
  ];
}

export function createInitialAlerts(): StaffAlert[] {
  return [
    {
      id: 'alert-elena-confirm',
      studentId: 'stu-elena',
      studentName: 'Elena Vance',
      type: 'severe_auto_book',
      message:
        'Elena Vance (Priority Support) is waiting until Fri; eligible for next Smart Backfill slot if tomorrow opens.',
      createdAt: addDaysIso(BASE_SIMULATION_ISO, -3, '09:00'),
      acknowledged: true,
      acknowledgedBy: 'Claire Bennett',
    },
  ];
}
