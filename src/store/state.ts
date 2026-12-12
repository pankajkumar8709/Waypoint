import { TRIAGE_RULES_CONFIG, TriageRuleConfig } from '../config/triageRules';
import {
  BASE_SIMULATION_ISO,
  createInitialAlerts,
  createInitialCases,
  createInitialCounsellors,
  createInitialMessages,
  SEED_REFERRALS,
  SEED_VERSION,
  SEED_STAFF_USERS,
  SEED_TASKS,
} from '../data/seedData';
import {
  BackfillOffer,
  CaseTask,
  Counsellor,
  MessageItem,
  Referral,
  SimulatorParams,
  StaffAlert,
  StaffUser,
  StudentCase,
} from '../types/waypoint';

/** Includes the seed version so a new seed never loads stale saved data. */
export const STORAGE_KEY = `waypoint_nwa_state_v2_${SEED_VERSION}`;

export interface PersistedState {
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
  staffUsers: StaffUser[];
  activeStaffId: string;
  referrals: Referral[];
  tasks: CaseTask[];
}

export const DEFAULT_SIMULATOR_PARAMS: SimulatorParams = {
  counsellorsCount: 6,
  weeklyReferrals: 118,
  cancellationRatePct: 15,
  backfillEnabled: true,
  steppedCareEnabled: true,
};

/** Default acting staff member: first counselling staff, else first staff, else ''. */
export function defaultStaffId(users: StaffUser[]): string {
  return (users.find((u) => u.team === 'counselling') ?? users[0])?.id ?? '';
}

export function createFreshState(): PersistedState {
  const staffUsers = SEED_STAFF_USERS ?? [];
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
    staffUsers,
    activeStaffId: defaultStaffId(staffUsers),
    referrals: SEED_REFERRALS ?? [],
    tasks: SEED_TASKS ?? [],
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

/** Shape check for persisted state. Anything unexpected means "start fresh" rather than crash later. */
export function isValidPersistedState(x: unknown): x is PersistedState {
  if (!isObj(x)) return false;
  const arrays = ['cases', 'counsellors', 'messages', 'alerts', 'backfillOffers', 'staffUsers', 'referrals', 'tasks'];
  for (const k of arrays) if (!Array.isArray(x[k])) return false;
  if (typeof x.simulatedNow !== 'string' || Number.isNaN(new Date(x.simulatedNow).getTime())) return false;
  if (typeof x.activeStudentId !== 'string' || typeof x.selectedStaffCaseId !== 'string') return false;
  if (typeof x.activeStaffId !== 'string') return false;
  if (!isObj(x.rulesConfig) || !isObj(x.simulatorParams)) return false;
  if (!isObj((x.rulesConfig as Record<string, unknown>).tierLabels)) return false;
  if ((x.staffUsers as unknown[]).length === 0) return false;
  const REFERRAL_STATUSES = ['pending', 'accepted', 'declined', 'withdrawn'];
  for (const r of x.referrals as unknown[]) {
    if (!isObj(r)) return false;
    if (typeof r.id !== 'string' || typeof r.caseId !== 'string') return false;
    if (typeof r.handoverNote !== 'string') return false;
    if (typeof r.status !== 'string' || !REFERRAL_STATUSES.includes(r.status)) return false;
  }
  const cases = x.cases as unknown[];
  if (cases.length === 0) return false;
  for (const c of cases) {
    if (!isObj(c) || typeof c.id !== 'string') return false;
    for (const k of ['involvements', 'timeline', 'emergencyAccess', 'auditTrail', 'checkIns', 'departmentAccessLog']) {
      if (!Array.isArray(c[k])) return false;
    }
    if (!isObj(c.consentByDepartment)) return false;
    for (const v of Object.values(c.consentByDepartment)) {
      if (!isObj(v) || !Array.isArray(v.sharedFields) || typeof v.enabled !== 'boolean') return false;
    }
  }
  return true;
}

export function loadInitialState(
  storage: Pick<Storage, 'getItem'> | null | undefined = typeof localStorage === 'undefined' ? null : localStorage
): PersistedState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return createFreshState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidPersistedState(parsed)) return createFreshState();
    if (!parsed.staffUsers.some((u) => u.id === parsed.activeStaffId)) {
      return { ...parsed, activeStaffId: defaultStaffId(parsed.staffUsers) };
    }
    return parsed;
  } catch {
    return createFreshState();
  }
}
