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
  /** Household income, counted the way OHP counts income (42 CFR 435.552(f)(2)). */
  monthlyIncome: from('ohp.activity.income', FEDERAL_MINIMUM_WAGE * 80),
  seasonalAverageMonths: from('ohp.activity.seasonal', 6),
  /** Calendar days, counted from the day the notice is received. */
  noticeDays: from('ohp.reporting.notice_30_days', 30),
  /** A notice counts as received this many days after the date printed on it (42 CFR 435.558(c)(4)). */
  noticeReceivedAfterDays: from('ohp.reporting.notice_30_days', 5),
  releaseLookbackMonths: from('ohp.auto.recent_release', 3),
  renewalMonths: from('ohp.timing.six_month_renewal', 6),
  /** "The first day of the first quarter that begins after December 31, 2026". */
  federalStartDate: from('ohp.timing.federal_start', '2027-01-01'),
  goodFaithLatestDate: from('ohp.timing.oregon_start', '2028-12-31'),
} as const;

export const SNAP_LIMITS = {
  minAge: from('snap.covered.age', 18),
  /**
   * The statute says "over 65 ... years of age"; 7 CFR 273.24(c)(1) still carries the older
   * "55 years of age or older". A person who has turned 65 has lived more than 65 years, and ODHS
   * applies the rule to "adults ages 18-64", so the last covered age in whole years is 64.
   */
  maxAge: from('snap.covered.age', 64),
  /** "A dependent child under 14". */
  childUnderAge: from('snap.exempt.child_under_14', 14),
  youngChildUnderAge: from('snap.exempt.child_under_6', 6),
  weeklyHours: from('snap.activity.work', 20),
  /** "20 hours a week averaged monthly means 80 hours a month". */
  monthlyHours: from('snap.activity.work', 80),
  exemptWeeklyHours: from('snap.exempt.thirty_hours_or_wages', 30),
  /**
   * The statute is weekly. Averaged over a year this is $942.50 a month; ODHS publishes $935.25 a
   * month (`snapOregonThirtyHourMonthlyPay`), and pay at or above either figure meets the pay route.
   */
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

/** Where an Oregon fact was read. The quote is checked by `scripts/coverage/check-quotes.ts`. */
export interface FactSource {
  url: string;
  /** Words copied from the page. "…" marks words left out. */
  quote: string;
  /** The "last updated" date printed on the page, or null when the page prints none. */
  pageDate: string | null;
  /** The day the page was read. */
  read: string;
}

export interface UnconfirmedFact<T> {
  /** `null` (or an empty map) means nobody has confirmed it yet. */
  value: T;
  status: RuleStatus;
  /** The rule whose note explains what is open. */
  ruleId: RuleId;
  /** The Oregon pages that settle the value. Present on every fact that has one. */
  sources?: readonly FactSource[];
}

/**
 * Facts the law leaves to Oregon. The engine takes the cautious reading while
 * a value is unknown. Each confirmed value names the oregon.gov page it was read on.
 */
export interface UnconfirmedFacts {
  /** ISO date Oregon starts the OHP rule. */
  ohpStartDate: UnconfirmedFact<string | null>;
  /** Last ISO date on which Oregon says nobody loses, or is denied, OHP under the rule. */
  ohpNoClosureThrough: UnconfirmedFact<string | null>;
  ohpAdoptsHardshipMonths: UnconfirmedFact<boolean | null>;
  /** How many months Oregon asks a person to meet the rule in, before an application or a renewal. */
  ohpLookbackMonths: UnconfirmedFact<number | null>;
  snapCountyTimeLimit: UnconfirmedFact<Partial<Record<OregonCounty, CountyTimeLimit>>>;
  snapAddsWorkAndProgramHours: UnconfirmedFact<boolean | null>;
  snapCountsVolunteerHours: UnconfirmedFact<boolean | null>;
  /**
   * Monthly pay that ODHS says meets the SNAP rule. It is not in the federal
   * text, so the engine reports it and never lets it settle an outcome.
   */
  snapOregonMonthlyEarnings: UnconfirmedFact<number | null>;
  /**
   * The monthly pay ODHS publishes for "30 hours a week at minimum wage". The
   * statute is weekly; ODHS uses this monthly figure, so pay from it up meets
   * the pay route. `null` or absent: only the weekly figure counts.
   */
  snapOregonThirtyHourMonthlyPay?: UnconfirmedFact<number | null>;
}

const READ = '2026-12-28';
const SNAP_WORK_RULES_PAGE = 'https://www.oregon.gov/odhs/food/Pages/snap-time-limits.aspx';
const BOTH_PROGRAMS_PAGE = 'https://www.oregon.gov/odhs/food/Pages/snap-ohp-work-rules.aspx';
const OHP_FEDERAL_CHANGES_PAGE = 'https://www.oregon.gov/oha/hsd/ohp/pages/federal-changes.aspx';
const OHP_PAGE_DATE = '2026-12-17';

function page(url: string, quote: string, pageDate: string | null = null): FactSource {
  return { url, quote, pageDate, read: READ };
}

/** Oregon's published details that are not choices the law leaves open. Read on oregon.gov on 2026-12-28. */
export const OREGON_DETAILS = {
  /**
   * Counties ODHS lists as exempt from the SNAP rule "through 2026". The list
   * "may change at the start of each calendar year" and the 2027 list is not
   * published. Through `snapExemptThrough` the rule does not apply there;
   * after it the engine cannot tell, and says so.
   */
  snapExemptCounties: ['Crook', 'Gilliam', 'Jefferson', 'Lake', 'Morrow', 'Sherman', 'Wheeler'],
  snapExemptThroughYear: 2026,
  /** The last day the published list covers. */
  snapExemptThrough: '2026-12-31',
  /**
   * The top age on Oregon's OHP page for former foster youth ("are now 19–26"). Federal law and
   * two other Oregon pages say under 26, so at 26 the ground only may apply: ask, and keep counting hours.
   */
  ohpFosterYouthPageMaxAge: 26,
  /** Oregon counts the 3 SNAP months inside a fixed three-year period. */
  snapPeriod: { start: '2025-01-01', end: '2027-12-31' },
  /** A drop below the SNAP hours is reported "by the 10th of the next month". */
  snapReportByDay: 10,
  /** How far back Oregon looks for a release from jail or prison: applying, then renewing. */
  ohpReleaseMonths: { applying: 4, renewing: 9 },
  /** At a renewal Oregon looks at the six months before the renewal date. */
  ohpRenewalWindowMonths: 6,
  /** Oregon says six-month OHP renewals start "in late 2027"; no date is published. */
  ohpSixMonthRenewalsStart: 'late 2027',
} as const satisfies Record<string, unknown> & { snapExemptCounties: readonly OregonCounty[] };

const snapCounties = Object.fromEntries(
  OREGON_COUNTIES.filter((county) => !(OREGON_DETAILS.snapExemptCounties as readonly string[]).includes(county)).map(
    (county) => [county, 'applies']
  )
) as Partial<Record<OregonCounty, CountyTimeLimit>>;

export const UNCONFIRMED_FACTS: UnconfirmedFacts = {
  ohpStartDate: {
    value: '2027-01-01',
    status: 'final',
    ruleId: 'ohp.timing.oregon_start',
    sources: [
      page(
        BOTH_PROGRAMS_PAGE,
        'OHP work or activity rules begin in January 2027. Starting January 1, OHP members need to meet work or activity rules, or qualify for an exemption.'
      ),
    ],
  },
  ohpNoClosureThrough: {
    value: '2027-06-30',
    status: 'final',
    ruleId: 'ohp.timing.oregon_start',
    sources: [
      page(
        OHP_FEDERAL_CHANGES_PAGE,
        'You will not lose your Oregon Health Plan (OHP / Medicaid) coverage through June 30, 2027, if you do not meet new federal work or activity rules.',
        OHP_PAGE_DATE
      ),
    ],
  },
  ohpAdoptsHardshipMonths: {
    value: true,
    status: 'final',
    ruleId: 'ohp.hardship.optional',
    sources: [
      page(
        OHP_FEDERAL_CHANGES_PAGE,
        'You spent at least one night as a patient in a hospital, nursing facility, behavioral or mental health facility, or similar place.',
        OHP_PAGE_DATE
      ),
    ],
  },
  ohpLookbackMonths: {
    value: 1,
    status: 'final',
    ruleId: 'ohp.timing.lookback',
    sources: [
      page(
        OHP_FEDERAL_CHANGES_PAGE,
        'One month before your application month. \u2026 In at least one month during the six months before your renewal date.',
        OHP_PAGE_DATE
      ),
    ],
  },
  // The rule applies statewide except in the counties ODHS lists as exempt
  // through 2026. Those are left out of the map and handled by date: outside the
  // rule through `OREGON_DETAILS.snapExemptThrough`, not known after it.
  snapCountyTimeLimit: {
    value: snapCounties,
    status: 'not_final',
    ruleId: 'snap.timing.area_waiver',
    sources: [
      page(
        SNAP_WORK_RULES_PAGE,
        '(counties may change at the start of each calendar year): \u2026 Crook, Gilliam, Jefferson, Lake, Morrow, Sherman, and Wheeler'
      ),
      page(BOTH_PROGRAMS_PAGE, 'temporary exemption through 2026 for people who live in counties without WorkSource Centers'),
      page(BOTH_PROGRAMS_PAGE, 'SNAP work or activity rules are already in effect.'),
    ],
  },
  snapAddsWorkAndProgramHours: {
    value: true,
    status: 'final',
    ruleId: 'snap.activity.combination',
    sources: [
      page(
        SNAP_WORK_RULES_PAGE,
        'You can meet the rules by doing at least 80 hours each month of: \u2026 Joining a SNAP Employment and Training (E&T) Program \u2026 Any mix of the above'
      ),
    ],
  },
  snapCountsVolunteerHours: {
    value: true,
    status: 'final',
    ruleId: 'snap.activity.unpaid_work',
    sources: [
      page(SNAP_WORK_RULES_PAGE, 'You can meet the rules by doing at least 80 hours each month of: \u2026 Volunteering'),
    ],
  },
  // Two ODHS pages word this differently ("earn" on one, "household income" on
  // the other) and the federal rule has no dollar test, so it stays not final.
  snapOregonMonthlyEarnings: {
    value: 580,
    status: 'not_final',
    ruleId: 'snap.activity.oregon_earnings',
    sources: [
      page(SNAP_WORK_RULES_PAGE, 'or earn at least $580 a month (before taxes/after costs)'),
      page(BOTH_PROGRAMS_PAGE, 'if your household income is at least $580 per month.'),
    ],
  },
  // $217.50 a week times 4.3 weeks. The statute gives the weekly figure only.
  snapOregonThirtyHourMonthlyPay: {
    value: 935.25,
    status: 'final',
    ruleId: 'snap.exempt.thirty_hours_or_wages',
    sources: [
      page(
        SNAP_WORK_RULES_PAGE,
        'You work at least 30 hours a week or earn $935.25 a month before taxes (includes self-employment)'
      ),
    ],
  },
};

/**
 * Oregon's own words for exemptions where the engine leans on them: either the
 * federal text asks for a fact the questions do not capture, or Oregon lists a
 * ground the federal text does not name. Checked by `scripts/coverage/check-quotes.ts`.
 */
export const OREGON_WORDING = {
  /** OHP through SNAP: who Oregon counts, and who it does not. */
  ohpSnapWorkRule: [
    page(
      OHP_FEDERAL_CHANGES_PAGE,
      'You get Supplemental Nutrition Assistance Program (SNAP) food benefits and must meet SNAP\u2019s work rules. Meeting SNAP work rules counts for OHP too. You don\u2019t need to separately meet OHP\u2019s rules. However, if you are exempt from SNAP work rules, you still need to meet OHP\u2019s work or activity rules or qualify for a different exemption.',
      OHP_PAGE_DATE
    ),
    page(BOTH_PROGRAMS_PAGE, 'You get SNAP and are required to meet SNAP work or activity rules'),
  ],
  /** Two age wordings for the same group. */
  ohpFosterYouth: [
    page(OHP_FEDERAL_CHANGES_PAGE, 'You were in foster care when you turned 18 and are now 19\u201326.', OHP_PAGE_DATE),
    page(BOTH_PROGRAMS_PAGE, 'You are a former foster youth age 25 or younger'),
  ],
  ohpTanf: [
    page(
      OHP_FEDERAL_CHANGES_PAGE,
      'You get Temporary Assistance for Needy Families (TANF) cash assistance and already meet TANF\u2019s work rules.',
      OHP_PAGE_DATE
    ),
  ],
  snapTanf: [page(SNAP_WORK_RULES_PAGE, 'You are meeting TANF work requirements')],
  ohpPostpartum: [
    page(
      OHP_FEDERAL_CHANGES_PAGE,
      'You\u2019re pregnant, recently became pregnant, or you had OHP coverage while pregnant sometime in the last 12 months.',
      OHP_PAGE_DATE
    ),
    page(BOTH_PROGRAMS_PAGE, 'The exemption lasts for one year after the pregnancy ends.'),
  ],
  /** SSI is outside the rule on Oregon's page; SSDI and SSI are both in its exemption table. */
  ohpSsiSsdi: [
    page(OHP_FEDERAL_CHANGES_PAGE, 'Don\u2019t get Supplemental Security Income (SSI)', OHP_PAGE_DATE),
    page(
      OHP_FEDERAL_CHANGES_PAGE,
      'Receiving Social Security Disability Insurance (SSDI) or Supplemental Security Income (SSI).',
      OHP_PAGE_DATE
    ),
  ],
  /** Listed by Oregon for SNAP; not named in 7 U.S.C. 2015(o)(3)(F)-(G). */
  snapIndianHealth: [
    page(SNAP_WORK_RULES_PAGE, 'You get care or can get care from Indian Health Services or a Tribal or Urban Indian clinic'),
  ],
  /** Listed by Oregon for SNAP on the rating; 7 CFR 273.24(c)(2)(i) asks for disability benefits. */
  snapVeteranRating: [
    page(BOTH_PROGRAMS_PAGE, 'You are a veteran with a disability rating \u2026 Yes. The rating can be at any percent.'),
  ],
} as const satisfies Record<string, readonly FactSource[]>;

/**
 * True once the last day Oregon says nobody loses OHP for the rule has passed.
 * `today` is an ISO date, so the two compare as text.
 */
export function ohpNoClosureEnded(facts: UnconfirmedFacts, today: string): boolean {
  const through = facts.ohpNoClosureThrough.value;
  return through !== null && today > through;
}

export const ALL_THRESHOLDS: readonly Threshold<number | string>[] = [
  ...Object.values(OHP_LIMITS),
  ...Object.values(SNAP_LIMITS),
];
