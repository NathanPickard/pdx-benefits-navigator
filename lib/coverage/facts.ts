import type { RuleId, RuleStatus } from './rules';

/** A number the engine compares against, tied to the rule it comes from. */
export interface Threshold<T = number> {
  value: T;
  ruleId: RuleId;
}

function from<T>(ruleId: RuleId, value: T): Threshold<T> {
  return { value, ruleId };
}

const FEDERAL_MINIMUM_WAGE = 7.25;

export const OHP_LIMITS = {
  /** Under 19 counts automatically; the covered adult group starts at 19. */
  minAge: from('ohp.auto.under_19', 19),
  maxAge: from('ohp.covered.adult_group', 64),
  /** "13 years of age and under". */
  childMaxAge: from('ohp.exempt.caregiver_child', 13),
  /** Former foster youth group: "under 26". */
  fosterYouthMaxAge: from('ohp.exempt.former_foster_youth', 25),
  monthlyHours: from('ohp.activity.work', 80),
  federalMinimumWage: from('ohp.activity.income', FEDERAL_MINIMUM_WAGE),
  monthlyIncome: from('ohp.activity.income', FEDERAL_MINIMUM_WAGE * 80),
  seasonalAverageMonths: from('ohp.activity.seasonal', 6),
  noticeDays: from('ohp.reporting.notice_30_days', 30),
  releaseLookbackMonths: from('ohp.auto.recent_release', 3),
  renewalMonths: from('ohp.timing.six_month_renewal', 6),
  federalStartDate: from('ohp.timing.federal_start', '2027-01-01'),
  goodFaithLatestDate: from('ohp.timing.federal_start', '2028-12-31'),
} as const;

export const SNAP_LIMITS = {
  minAge: from('snap.covered.age', 18),
  /** The law's words are "over 65"; agencies read the covered ages as 18 through 64. */
  maxAge: from('snap.covered.age', 64),
  /** "A dependent child under 14". */
  childUnderAge: from('snap.exempt.child_under_14', 14),
  youngChildUnderAge: from('snap.exempt.child_under_6', 6),
  weeklyHours: from('snap.activity.work', 20),
  /** 20 hours a week "averaged monthly". */
  monthlyHours: from('snap.activity.work', 80),
  exemptWeeklyHours: from('snap.exempt.thirty_hours_or_wages', 30),
  exemptWeeklyEarnings: from('snap.exempt.thirty_hours_or_wages', FEDERAL_MINIMUM_WAGE * 30),
  limitMonths: from('snap.limit.three_in_36', 3),
  windowMonths: from('snap.limit.three_in_36', 36),
  regainDays: from('snap.timing.regain', 30),
  regainHours: from('snap.timing.regain', 80),
} as const;

/**
 * A monthly answer as a weekly average, for the weekly SNAP tests. Multiplying
 * before dividing keeps $942.50 a month at exactly $217.50 a week.
 */
export function weeklyAverage(monthly: number): number {
  return (monthly * 12) / 52;
}

export function monthlyAverage(weekly: number): number {
  return (weekly * 52) / 12;
}

export const OREGON_COUNTIES = [
  'Baker',
  'Benton',
  'Clackamas',
  'Clatsop',
  'Columbia',
  'Coos',
  'Crook',
  'Curry',
  'Deschutes',
  'Douglas',
  'Gilliam',
  'Grant',
  'Harney',
  'Hood River',
  'Jackson',
  'Jefferson',
  'Josephine',
  'Klamath',
  'Lake',
  'Lane',
  'Lincoln',
  'Linn',
  'Malheur',
  'Marion',
  'Morrow',
  'Multnomah',
  'Polk',
  'Sherman',
  'Tillamook',
  'Umatilla',
  'Union',
  'Wallowa',
  'Wasco',
  'Washington',
  'Wheeler',
  'Yamhill',
] as const;

export type OregonCounty = (typeof OREGON_COUNTIES)[number];

/** Whether the SNAP time limit is in force in a county. A county not listed is unknown. */
export type CountyTimeLimit = 'applies' | 'waived';

export interface UnconfirmedFact<T> {
  /** `null` (or an empty map) means nobody has confirmed it yet. */
  value: T;
  status: RuleStatus;
  /** The rule whose note explains what is open. */
  ruleId: RuleId;
}

/**
 * Facts the law leaves to Oregon, or that the working draft of the law does
 * not settle. The engine takes the cautious reading while a value is unknown.
 */
export interface UnconfirmedFacts {
  /** ISO date Oregon starts enforcing the OHP rule. */
  ohpStartDate: UnconfirmedFact<string | null>;
  ohpAdoptsHardshipMonths: UnconfirmedFact<boolean | null>;
  /** How many months Oregon checks before a renewal. */
  ohpLookbackMonths: UnconfirmedFact<number | null>;
  snapCountyTimeLimit: UnconfirmedFact<Partial<Record<OregonCounty, CountyTimeLimit>>>;
  snapAddsWorkAndProgramHours: UnconfirmedFact<boolean | null>;
  snapCountsVolunteerHours: UnconfirmedFact<boolean | null>;
}

// Unverified reports, kept out of user-facing text until checked on oregon.gov:
// Oregon will not close OHP coverage under the work rule before 2027-06-30;
// the SNAP time limit has applied in Multnomah County since 2025-10-01.
export const UNCONFIRMED_FACTS: UnconfirmedFacts = {
  ohpStartDate: { value: null, status: 'not_final', ruleId: 'ohp.timing.oregon_start' },
  ohpAdoptsHardshipMonths: { value: null, status: 'not_final', ruleId: 'ohp.hardship.optional' },
  ohpLookbackMonths: { value: null, status: 'not_final', ruleId: 'ohp.timing.lookback' },
  snapCountyTimeLimit: { value: {}, status: 'not_final', ruleId: 'snap.timing.area_waiver' },
  snapAddsWorkAndProgramHours: { value: null, status: 'not_final', ruleId: 'snap.activity.combination' },
  snapCountsVolunteerHours: { value: null, status: 'not_final', ruleId: 'snap.activity.unpaid_work' },
};

export const ALL_THRESHOLDS: readonly Threshold<number | string>[] = [
  ...Object.values(OHP_LIMITS),
  ...Object.values(SNAP_LIMITS),
];
