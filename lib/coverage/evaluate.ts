import {
  OHP_LIMITS,
  OREGON_DETAILS,
  SNAP_LIMITS,
  UNCONFIRMED_FACTS,
  monthlyAverage,
  ohpNoClosureEnded,
  weeklyAverage,
  type OregonCounty,
  type UnconfirmedFacts,
} from './facts';
import { RULES, type ProgramId, type RuleId } from './rules';
import { COVERAGE_STRINGS_EN, fill, type CoverageStrings } from './strings';
import type {
  ActivityPicture,
  ActivityRoute,
  Caveat,
  CoverageAnswers,
  CoverageResult,
  Decider,
  Ground,
  GroundCertainty,
  GroundKey,
  Note,
  OtherActivity,
  ProgramOutcome,
  QuestionId,
  Reason,
  RequirementState,
} from './types';

export interface EvaluateOptions {
  /** Defaults to `UNCONFIRMED_FACTS`: what Oregon has published, and the cautious reading where it has not. */
  facts?: UnconfirmedFacts;
  /** Defaults to English. */
  strings?: CoverageStrings;
  /**
   * The day the result is for, as an ISO date (`2026-12-29`). Defaults to
   * today's date in Oregon. Only dated Oregon facts read it, such as the
   * county list ODHS publishes for one calendar year. For a given `today`
   * the same answers always give the same result.
   */
  today?: string;
}

type Values = Record<string, string | number>;

interface Context {
  facts: UnconfirmedFacts;
  strings: CoverageStrings;
  /** ISO date. */
  today: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date where the rules are run: Oregon keeps Pacific time. */
export function todayInOregon(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/**
 * Easiest to prove first: what the agency already has on file, then a single
 * document, then grounds someone else decides, then grounds that do not last.
 */
export const PROOF_ORDER: readonly GroundKey[] = [
  'ohp_child',
  'snap_child',
  'snap_unemployment',
  'ohp_tribal',
  'snap_tribal',
  'snap_disability_benefits',
  'ohp_veteran',
  'snap_student',
  'ohp_treatment',
  'snap_treatment',
  'ohp_disability_benefits',
  'ohp_tanf',
  'snap_tanf',
  'ohp_postpartum',
  'ohp_foster',
  'ohp_snap_work_rule',
  'snap_tribal_ihs',
  'ohp_health_condition',
  'snap_health_condition',
  'ohp_care_disabled',
  'snap_care_disabled',
  'ohp_recent_release',
  'ohp_hospital_stay',
  'ohp_medical_travel',
  'ohp_disaster',
];

function byProof(grounds: Ground[]): Ground[] {
  return [...grounds].sort((a, b) => PROOF_ORDER.indexOf(a.key) - PROOF_ORDER.indexOf(b.key));
}

/** A usable number from an answer: finite and not negative. Anything else is "not answered". */
function amount(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function wholeYears(value: unknown): number | undefined {
  const years = amount(value);
  return years === undefined ? undefined : Math.floor(years);
}

function has<T>(list: readonly T[] | undefined, item: T): boolean {
  return Array.isArray(list) && list.includes(item);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * How numbers and dollar amounts are written in every language: "$580",
 * "37.5", "1,200". The number questions ask people to type them this way, and
 * a result that wrote "47,5" or "580 US$" back would not match what they typed.
 */
export const NUMBER_LOCALE = 'en-US';

/** Number and money wording, the same in every language, and date wording for one locale. */
function formats(locale: string) {
  return {
    money(value: number): string {
      const rounded = round2(value);
      return rounded.toLocaleString(NUMBER_LOCALE, {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
        maximumFractionDigits: 2,
      });
    },
    count(value: number): string {
      return round2(value).toLocaleString(NUMBER_LOCALE);
    },
    longDate(iso: string): string {
      const date = new Date(`${iso}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) return iso;
      return date.toLocaleDateString(locale, { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
    },
  };
}

function unique(lines: string[]): string[] {
  return [...new Set(lines)];
}

/** Builds the cited sentences for one program in one language. */
function writer(program: ProgramId, ctx: Context) {
  const { strings } = ctx;
  const agency = strings.agency[program];
  const withAgency = (values: Values = {}): Values => ({ agency, ...values });

  return {
    ...formats(strings.locale),
    reason(key: keyof CoverageStrings['reasons'], state: RequirementState, ruleIds: RuleId[], values?: Values): Reason {
      return { key, state, ruleIds, text: fill(strings.reasons[key], withAgency(values)) };
    },
    ground(
      key: GroundKey,
      certainty: GroundCertainty,
      ruleIds: RuleId[],
      values?: Values,
      suffix?: string,
      variant?: keyof CoverageStrings['groundVariants']
    ): Ground {
      const all: Record<string, { text: string; claim: string; proof: string }> = {
        ...strings.grounds.ohp,
        ...strings.grounds.snap,
      };
      const copy = variant ? strings.groundVariants[variant] : all[key];
      const text = fill(copy.text, withAgency(values));
      return {
        key,
        certainty,
        state: certainty === 'direct' ? 'met' : 'unknown',
        text: suffix ? `${text} ${suffix}` : text,
        claim: fill(copy.claim, withAgency(values)),
        proof: fill(copy.proof, withAgency(values)),
        ruleIds,
      };
    },
    tell(key: keyof CoverageStrings['tell']): string {
      return fill(strings.tell[key], withAgency());
    },
    keep(key: keyof CoverageStrings['keep']): string {
      return fill(strings.keep[key], withAgency());
    },
    timing(key: keyof CoverageStrings['timing'], ruleIds: RuleId[], values?: Values): Note {
      return { key, ruleIds, text: fill(strings.timing[key], withAgency(values)) };
    },
    option(key: keyof CoverageStrings['options'], ruleIds: RuleId[], values?: Values): Note {
      return { key, ruleIds, text: fill(strings.options[key], withAgency(values)) };
    },
    decider(key: Exclude<Decider['key'], 'missing_answer'>, ruleIds: RuleId[], values?: Values): Decider {
      return { key, ruleIds, text: fill(strings.deciders[key], withAgency(values)) };
    },
    missing(questionId: QuestionId, ruleIds: RuleId[]): Decider {
      return {
        key: 'missing_answer',
        questionId,
        ruleIds,
        text: fill(strings.deciders.missing_answer, { question: strings.questions[questionId].text }),
      };
    },
    headline(kind: ProgramOutcome['kind']): string {
      return strings.headlines[program][kind];
    },
    headlineVariant(key: keyof CoverageStrings['headlineVariants'], values?: Values): string {
      return fill(strings.headlineVariants[key], withAgency(values));
    },
  };
}

type Writer = ReturnType<typeof writer>;

function groundReasons(grounds: Ground[]): Reason[] {
  return grounds.map(({ key, state, text, ruleIds }) => ({ key, state, text, ruleIds }));
}

/** Every rule id an outcome rests on. */
export function citedRuleIds(outcome: ProgramOutcome): RuleId[] {
  const cited: { ruleIds: RuleId[] }[] = [...outcome.reasons, ...outcome.possibleGrounds, ...outcome.timing];
  if (outcome.kind === 'exempt') cited.push(...outcome.grounds, ...(outcome.options ?? []));
  if (outcome.kind === 'short') cited.push(...outcome.options);
  if (outcome.kind === 'cannot_tell') cited.push(...outcome.deciders, ...(outcome.options ?? []));
  return [...new Set(cited.flatMap((item) => item.ruleIds))];
}

function caveatsFor(ruleIds: RuleId[], strings: CoverageStrings): Caveat[] {
  const notes: Partial<Record<RuleId, string>> = strings.ruleNotes;
  return ruleIds
    .filter((id) => RULES[id].status === 'not_final')
    .map((id) => ({ ruleId: id, text: notes[id] ?? RULES[id].note ?? RULES[id].label }));
}

type Unfinished<T extends ProgramOutcome = ProgramOutcome> = T extends ProgramOutcome ? Omit<T, 'caveats'> : never;

function finish(outcome: Unfinished, ctx: Context): ProgramOutcome {
  const withCaveats = { ...outcome, caveats: [] } as ProgramOutcome;
  withCaveats.caveats = caveatsFor(citedRuleIds(withCaveats), ctx.strings);
  return withCaveats;
}

interface ReportedHours {
  /** Undefined until the work-hours question is answered. */
  work: number | undefined;
  workProgram: number;
  volunteer: number;
  missing: QuestionId[];
}

/**
 * Hours for an activity the person may have unchecked later: once the
 * pick-all list is answered without it, a leftover hours answer is ignored.
 */
function listedHours(
  answers: CoverageAnswers,
  activity: OtherActivity,
  raw: unknown
): { hours: number; missing: boolean } {
  const listed = answers.otherActivities === undefined ? undefined : has(answers.otherActivities, activity);
  if (listed === false) return { hours: 0, missing: false };
  const hours = amount(raw);
  if (hours !== undefined) return { hours, missing: false };
  return { hours: 0, missing: listed === true };
}

function reportedHours(answers: CoverageAnswers): ReportedHours {
  const work = amount(answers.workHours);
  const program = listedHours(answers, 'work_program', answers.workProgramHours);
  const volunteer = listedHours(answers, 'volunteer', answers.volunteerHours);
  const missing: QuestionId[] = [];
  if (work === undefined) missing.push('workHours');
  if (program.missing) missing.push('workProgramHours');
  if (volunteer.missing) missing.push('volunteerHours');
  return { work, workProgram: program.hours, volunteer: volunteer.hours, missing };
}

interface Activity {
  picture: ActivityPicture;
  met: boolean;
  /** Shown when the rule appears met. */
  metReasons: Reason[];
  /** Shown when it does not: what fell short, or what is not known. */
  shortReasons: Reason[];
  /** Unanswered questions that could change a "short" result. */
  missing: QuestionId[];
  /** Agency decisions that could change a "short" result. */
  deciders: Decider[];
}

/** Hours a month credited for each credit hour of less-than-half-time school: 3 hours a week, 4.33 weeks. */
const CREDIT_HOUR_MONTHLY_HOURS = 3 * 4.33;

function ohpActivity(answers: CoverageAnswers, write: Writer): Activity {
  const limits = OHP_LIMITS;
  const required = limits.monthlyHours.value;
  const threshold = limits.monthlyIncome.value;
  const reported = reportedHours(answers);
  const work = reported.work ?? 0;
  // Rounded so that decimal hours adding up to exactly 80 are not a hair under it.
  const total = round2(work + reported.workProgram + reported.volunteer);
  const earnings = amount(answers.monthlyEarnings);
  const household = amount(answers.householdMonthlyIncome);
  // The income route counts the household. A person's own pay is part of it,
  // so either figure reaching the line is enough.
  const income = earnings === undefined && household === undefined ? undefined : Math.max(earnings ?? 0, household ?? 0);

  const hourRules: RuleId[] = [];
  if (work > 0) hourRules.push('ohp.activity.work');
  if (reported.volunteer > 0) hourRules.push('ohp.activity.community_service');
  if (reported.workProgram > 0) hourRules.push('ohp.activity.work_program');
  if (hourRules.length > 1) hourRules.push('ohp.activity.combination');

  const hoursMet = total >= required;
  const ownPayMet = earnings !== undefined && earnings >= threshold;
  const incomeMet = income !== undefined && income >= threshold;
  const schoolMet = answers.school === 'half_time_or_more';
  const metBy: ActivityRoute[] = [];
  const metReasons: Reason[] = [];
  if (hoursMet) {
    metBy.push('hours');
    metReasons.push(write.reason('ohp_hours_met', 'met', hourRules, { hours: write.count(total), required }));
  }
  if (ownPayMet) {
    metBy.push('income');
    metReasons.push(
      write.reason('ohp_income_met', 'met', [limits.monthlyIncome.ruleId], {
        earnings: write.money(earnings),
        threshold: write.money(threshold),
      })
    );
  } else if (incomeMet) {
    metBy.push('income');
    metReasons.push(
      write.reason('ohp_household_income_met', 'met', [limits.monthlyIncome.ruleId], {
        income: write.money(income),
        threshold: write.money(threshold),
      })
    );
  }
  if (schoolMet) {
    metBy.push('school');
    metReasons.push(write.reason('ohp_school_met', 'met', ['ohp.activity.school']));
  }

  const missing = [...reported.missing];
  const deciders: Decider[] = [];
  const shortReasons: Reason[] = [];
  const hoursShort = round2(Math.max(0, required - total));
  if (reported.work === undefined) {
    shortReasons.push(write.reason('hours_unknown', 'unknown', [limits.monthlyHours.ruleId]));
  } else {
    shortReasons.push(
      write.reason(
        'ohp_hours_short',
        'unmet',
        ['ohp.activity.work', 'ohp.activity.community_service', 'ohp.activity.work_program', 'ohp.activity.combination'],
        { hours: write.count(total), required, short: write.count(hoursShort) }
      )
    );
    if (earnings === undefined && work > 0) missing.push('monthlyEarnings');
  }
  // The income route counts the household, so without that answer a person
  // whose own hours and pay fall short may still be meeting the rule.
  if (household === undefined && reported.work !== undefined && metBy.length === 0) missing.push('householdMonthlyIncome');
  if (income !== undefined) {
    shortReasons.push(
      write.reason('ohp_income_short', 'unmet', [limits.monthlyIncome.ruleId], {
        earnings: write.money(income),
        threshold: write.money(threshold),
      })
    );
  }
  if (answers.school === 'less_than_half_time') {
    // 42 CFR 435.552(d) credits class time below half-time toward the hours.
    // How many credit hours a person has is not asked, so it is pointed out, not counted.
    shortReasons.push(
      write.reason('ohp_school_part_time', 'unknown', ['ohp.activity.school', 'ohp.activity.combination'], {
        hours: Math.round(CREDIT_HOUR_MONTHLY_HOURS),
      })
    );
  }

  if (has(answers.otherFacts, 'seasonal')) {
    const months = limits.seasonalAverageMonths.value;
    const total6 = amount(answers.earningsLast6Months);
    if (total6 === undefined) {
      missing.push('earningsLast6Months');
    } else {
      const average = total6 / months;
      const values = { months, average: write.money(average), threshold: write.money(threshold) };
      // "Seasonal worker" is defined by reference to the tax code, so the
      // agency decides it; a high enough average never settles the outcome here.
      if (average >= threshold) {
        shortReasons.push(write.reason('ohp_seasonal_maybe', 'unknown', ['ohp.activity.seasonal'], values));
        deciders.push(write.decider('ohp_seasonal', ['ohp.activity.seasonal'], { months }));
      } else {
        shortReasons.push(write.reason('ohp_seasonal_short', 'unmet', ['ohp.activity.seasonal'], values));
      }
    }
  }

  return {
    picture: {
      requiredHours: required,
      countedHours: total,
      possibleHours: total,
      hoursShort,
      hours: { work, workProgram: reported.workProgram, volunteer: reported.volunteer },
      income: {
        monthlyEarnings: earnings ?? null,
        householdMonthlyIncome: household ?? null,
        monthlyThreshold: threshold,
        weeklyThreshold: null,
        met: incomeMet,
        shortBy: income === undefined ? null : round2(Math.max(0, threshold - income)),
      },
      metBy,
    },
    met: metBy.length > 0,
    metReasons,
    shortReasons,
    missing,
    deciders,
  };
}

function snapActivity(answers: CoverageAnswers, write: Writer, facts: UnconfirmedFacts): Activity {
  const limits = SNAP_LIMITS;
  const required = limits.monthlyHours.value;
  const weeklyThreshold = limits.exemptWeeklyEarnings.value;
  const monthlyThreshold = monthlyAverage(weeklyThreshold);
  const reported = reportedHours(answers);
  const work = reported.work ?? 0;
  const { workProgram, volunteer } = reported;
  const earnings = amount(answers.monthlyEarnings);
  const volunteerCounts = facts.snapCountsVolunteerHours.value;
  const adds = facts.snapAddsWorkAndProgramHours.value;

  const hoursIf = (countVolunteer: boolean, addProgram: boolean): number => {
    const workLike = work + (countVolunteer ? volunteer : 0);
    return round2(addProgram ? workLike + workProgram : Math.max(workLike, workProgram));
  };
  const counted = hoursIf(volunteerCounts === true, adds === true);
  const possible = hoursIf(volunteerCounts !== false, adds !== false);

  const hourRules: RuleId[] = [];
  if (work > 0) hourRules.push('snap.activity.work', 'snap.activity.work_types');
  if (workProgram > 0) hourRules.push('snap.activity.work_program');
  if (volunteer > 0 && volunteerCounts === true) hourRules.push('snap.activity.unpaid_work');
  if (work > 0 && workProgram > 0 && adds === true) hourRules.push('snap.activity.combination');
  if (hourRules.length === 0) hourRules.push('snap.activity.work');

  const hoursMet = counted >= required;
  const thirtyHoursMet = weeklyAverage(work) >= limits.exemptWeeklyHours.value;
  const weeklyEarnings = earnings === undefined ? undefined : weeklyAverage(earnings);
  // The statute sets a weekly figure. ODHS publishes the monthly figure it
  // uses, the weekly one times 4.3 weeks, which is a little lower than the
  // weekly figure averaged over a year. Pay at or above either one meets it.
  const oregonMonthlyPay = facts.snapOregonThirtyHourMonthlyPay?.value ?? null;
  const weeklyWagesMet = weeklyEarnings !== undefined && weeklyEarnings >= weeklyThreshold;
  const oregonWagesMet = oregonMonthlyPay !== null && earnings !== undefined && earnings >= oregonMonthlyPay;
  const wagesMet = weeklyWagesMet || oregonWagesMet;
  const wageRules: RuleId[] = [limits.exemptWeeklyEarnings.ruleId, 'snap.exempt.general_work_rules'];
  const wageValues =
    earnings === undefined || weeklyEarnings === undefined
      ? undefined
      : { earnings: write.money(earnings), weekly: write.money(weeklyEarnings), threshold: write.money(weeklyThreshold) };

  const metBy: ActivityRoute[] = [];
  const metReasons: Reason[] = [];
  if (hoursMet) {
    metBy.push('hours');
    metReasons.push(
      write.reason('snap_hours_met', 'met', hourRules, {
        hours: write.count(counted),
        required,
        weekly: limits.weeklyHours.value,
      })
    );
  }
  if (thirtyHoursMet) {
    metBy.push('thirty_hours');
    metReasons.push(
      write.reason('snap_thirty_hours_met', 'met', wageRules, { weeklyHours: limits.exemptWeeklyHours.value })
    );
  }
  if (weeklyWagesMet && wageValues) {
    metBy.push('income');
    metReasons.push(write.reason('snap_wages_met', 'met', wageRules, wageValues));
  } else if (oregonWagesMet && earnings !== undefined && oregonMonthlyPay !== null) {
    metBy.push('income');
    metReasons.push(
      write.reason('snap_wages_met_monthly', 'met', wageRules, {
        earnings: write.money(earnings),
        oregon: write.money(oregonMonthlyPay),
      })
    );
  }

  const missing = [...reported.missing];
  const deciders: Decider[] = [];
  const shortReasons: Reason[] = [];
  const hoursShort = round2(Math.max(0, required - counted));
  if (reported.work === undefined) {
    shortReasons.push(write.reason('hours_unknown', 'unknown', [limits.monthlyHours.ruleId]));
  } else if (possible >= required) {
    const openRules: RuleId[] = [];
    const meets = (countVolunteer: boolean, addProgram: boolean) => hoursIf(countVolunteer, addProgram) >= required;
    const volunteerReadings = volunteerCounts === null ? [false, true] : [volunteerCounts];
    const addReadings = adds === null ? [false, true] : [adds];
    if (volunteerCounts === null && addReadings.some((add) => meets(true, add) !== meets(false, add))) {
      openRules.push(facts.snapCountsVolunteerHours.ruleId);
      deciders.push(
        write.decider('snap_volunteer', [facts.snapCountsVolunteerHours.ruleId], { hours: write.count(volunteer) })
      );
    }
    if (adds === null && volunteerReadings.some((vol) => meets(vol, true) !== meets(vol, false))) {
      openRules.push(facts.snapAddsWorkAndProgramHours.ruleId);
      deciders.push(
        write.decider('snap_combination', [facts.snapAddsWorkAndProgramHours.ruleId], { total: write.count(possible) })
      );
    }
    shortReasons.push(
      write.reason('snap_hours_maybe', 'unknown', openRules, {
        possible: write.count(possible),
        hours: write.count(counted),
        required,
      })
    );
  } else {
    shortReasons.push(
      write.reason('snap_hours_short', 'unmet', ['snap.activity.work', 'snap.activity.work_program', 'snap.activity.combination'], {
        hours: write.count(counted),
        required,
        short: write.count(hoursShort),
      })
    );
  }
  if (reported.work !== undefined && work > 0 && earnings === undefined) missing.push('monthlyEarnings');
  if (wageValues) {
    shortReasons.push(write.reason('snap_wages_short', 'unmet', wageRules, wageValues));
  }
  // ODHS publishes a monthly pay test the federal rule does not have: pay of
  // this much "may already meet the rules". Whether ODHS counts the person's
  // pay that way is the one thing that decides it, so pay this high is never
  // reported as short, and never as meeting the rule either.
  const oregonPay = facts.snapOregonMonthlyEarnings;
  if (oregonPay.value !== null && earnings !== undefined && earnings >= oregonPay.value) {
    const payValues = { earnings: write.money(earnings), threshold: write.money(oregonPay.value) };
    shortReasons.push(write.reason('snap_oregon_pay_maybe', 'unknown', [oregonPay.ruleId], payValues));
    if (metBy.length === 0) deciders.push(write.decider('snap_oregon_pay', [oregonPay.ruleId], payValues));
  }

  return {
    picture: {
      requiredHours: required,
      countedHours: counted,
      possibleHours: possible,
      hoursShort,
      hours: { work, workProgram, volunteer },
      income: {
        monthlyEarnings: earnings ?? null,
        monthlyThreshold,
        weeklyThreshold,
        met: wagesMet,
        shortBy: earnings === undefined ? null : round2(Math.max(0, monthlyThreshold - earnings)),
      },
      metBy,
    },
    met: metBy.length > 0,
    metReasons,
    shortReasons,
    missing,
    deciders,
  };
}

/** True when the household's income meets the income line and the person's own pay does not. */
function restsOnHouseholdIncome({ income }: ActivityPicture): boolean {
  const { householdMonthlyIncome: household, monthlyEarnings: own, monthlyThreshold: line } = income;
  return (household ?? 0) >= line && (own ?? 0) < line;
}

function activityProof(answers: CoverageAnswers, activity: Activity, write: Writer): string[] {
  const { hours } = activity.picture;
  const proof: string[] = [];
  if (hours.work > 0) proof.push(write.keep('pay_stubs'));
  if (hours.workProgram > 0) proof.push(write.keep('program_record'));
  if (hours.volunteer > 0) proof.push(write.keep('volunteer_note'));
  if (answers.school === 'half_time_or_more') proof.push(write.keep('school_letter'));
  if (restsOnHouseholdIncome(activity.picture)) proof.push(write.keep('household_income'));
  proof.push(write.keep('hours_log'));
  return proof;
}

interface Findings {
  program: ProgramId;
  answers: CoverageAnswers;
  write: Writer;
  /** Reasons that hold whatever the outcome, such as "the agency knows your group". */
  standing: Reason[];
  direct: Ground[];
  possible: Ground[];
  activity: Activity;
  /** Open facts, other than hours, that could turn a "short" result into something better. */
  deciders: Decider[];
  timing: Note[];
  /** Extra timing shown only when coverage is at risk. */
  riskTiming: Note[];
  /** Said once, after the claims, whenever there is a ground to claim. */
  claimTell?: string[];
  options: (activity: Activity) => Note[];
  /**
   * OHP only: the ground that the SNAP work rule applies to the person. It is
   * direct, but it lasts only while SNAP does, so it is kept apart: a person
   * who meets the OHP rule or has a lasting ground is told that first.
   */
  throughSnap?: { ground: Ground; timing: Note[] };
}

/**
 * The shared ladder. Only a direct ground gives "exempt". A ground that
 * someone else decides never changes the outcome kind: the person is told to
 * claim it and is still shown where they stand on hours. A ground that turns
 * on one fact the questions do not capture comes with a decider, and so
 * turns "short" into "cannot tell".
 */
function decide(found: Findings): Unfinished {
  const { program, answers, write, activity, throughSnap } = found;
  const direct = byProof(found.direct.length > 0 && throughSnap ? [...found.direct, throughSnap.ground] : found.direct);
  const possible = byProof(found.possible);
  const claimTell = found.claimTell ?? [];
  const claims = possible.length > 0 ? [...possible.map((ground) => ground.claim), ...claimTell] : [];
  const possibleProof = possible.map((ground) => ground.proof);
  const base = { program, possibleGrounds: possible };
  const everyOutcome = [write.keep('notices'), write.keep('copies')];

  if (direct.length > 0) {
    return {
      ...base,
      kind: 'exempt',
      headline: write.headline('exempt'),
      grounds: direct,
      reasons: [...groundReasons(direct), ...(activity.met ? activity.metReasons : []), ...groundReasons(possible), ...found.standing],
      tell: unique([
        ...direct.map((ground) => ground.claim),
        ...(activity.met ? [write.tell('backup_hours')] : []),
        ...claims,
        ...claimTell,
        write.tell('confirm'),
      ]),
      keep: unique([
        ...direct.map((ground) => ground.proof),
        ...possibleProof,
        ...(activity.met ? activityProof(answers, activity, write) : []),
        ...everyOutcome,
      ]),
      timing: found.timing,
      ...(activity.missing.includes('workHours') ? {} : { activity: activity.picture }),
    };
  }

  if (activity.met) {
    return {
      ...base,
      kind: 'meeting',
      headline: write.headline('meeting'),
      activity: activity.picture,
      reasons: [
        ...activity.metReasons,
        ...(throughSnap ? groundReasons([throughSnap.ground]) : []),
        ...groundReasons(possible),
        ...found.standing,
      ],
      tell: unique([
        write.tell('report_hours'),
        ...(possible.length > 0 ? [write.tell('report_both'), ...claims] : []),
        write.tell('report_drop'),
        write.tell('confirm'),
      ]),
      keep: unique([...activityProof(answers, activity, write), ...possibleProof, ...everyOutcome]),
      timing: found.timing,
    };
  }

  const reasons = [...activity.shortReasons, ...groundReasons(possible), ...found.standing];
  const keep = unique([...possibleProof, ...activityProof(answers, activity, write), ...everyOutcome]);
  const timing = [...found.timing, ...found.riskTiming];

  if (throughSnap) {
    // 42 CFR 435.554(c)(7): the person is outside the OHP rule because the SNAP
    // work rule applies to them, whether or not they meet it. That ends when
    // SNAP does, so the OHP hours picture stays in view as the fallback.
    const { ground } = throughSnap;
    return {
      ...base,
      kind: 'exempt',
      headline: write.headlineVariant('ohp_through_snap'),
      lastsWhile: 'snap',
      grounds: [ground],
      reasons: [...groundReasons([ground]), write.reason('ohp_if_snap_stops', 'unknown', ground.ruleIds), ...reasons],
      tell: unique([ground.claim, write.tell('snap_ground_plan'), ...claims, write.tell('report_rise'), write.tell('confirm')]),
      keep: unique([ground.proof, ...keep]),
      timing: [...found.timing, ...throughSnap.timing, ...found.riskTiming],
      options: found.options(activity),
      ...(activity.missing.includes('workHours') ? {} : { activity: activity.picture }),
    };
  }
  const hoursRule = (program === 'ohp' ? OHP_LIMITS : SNAP_LIMITS).monthlyHours.ruleId;
  const deciders = [
    ...activity.missing.map((id) => write.missing(id, [hoursRule])),
    ...found.deciders,
    ...activity.deciders,
  ];

  if (deciders.length > 0) {
    return {
      ...base,
      kind: 'cannot_tell',
      headline: write.headline('cannot_tell'),
      deciders,
      reasons,
      tell: unique([
        ...(deciders.some((decider) => decider.questionId) ? [write.tell('missing_answer')] : []),
        ...(deciders.some((decider) => !decider.questionId) ? [write.tell('ask_agency')] : []),
        ...claims,
        write.tell('confirm'),
      ]),
      keep,
      timing,
      // The hours still count while the question is open, so the ways to meet the rule stay in view.
      ...(activity.missing.includes('workHours') ? {} : { activity: activity.picture, options: found.options(activity) }),
    };
  }

  return {
    ...base,
    kind: 'short',
    // A ground someone else decides does not change the result, but it is said up front.
    headline:
      possible.length > 0
        ? write.headlineVariant(program === 'ohp' ? 'ohp_short_may_be_exempt' : 'snap_short_may_be_exempt')
        : write.headline('short'),
    activity: activity.picture,
    options: found.options(activity),
    reasons,
    tell: unique([
      ...(possible.length > 0 ? [write.tell('claim_and_work'), ...claims] : []),
      write.tell('talk_soon'),
      write.tell('report_rise'),
      write.tell('confirm'),
    ]),
    keep,
    timing,
  };
}

function notApplicable(program: ProgramId, write: Writer, reasons: Reason[], answers: CoverageAnswers, timing: Note[]): Unfinished {
  const pregnant = answers.pregnancy === 'pregnant';
  const medicare = program === 'ohp' && answers.medicare === 'yes';
  return {
    program,
    kind: 'not_applicable',
    headline: write.headline('not_applicable'),
    reasons,
    possibleGrounds: [],
    tell: [
      ...(pregnant ? [write.tell('tell_pregnant')] : []),
      ...(medicare ? [write.tell('tell_medicare')] : []),
      ...(pregnant || medicare ? [] : [write.tell('nothing_to_send')]),
      write.tell('answer_any_notice'),
      write.tell('confirm'),
    ],
    keep: [
      ...(pregnant ? [write.keep('pregnancy_note')] : []),
      ...(medicare ? [write.keep('medicare_card')] : []),
      write.keep('notices'),
    ],
    timing,
  };
}

function ageUnknown(program: ProgramId, write: Writer, ageRule: RuleId, standing: Reason[], timing: Note[]): Unfinished {
  return {
    program,
    kind: 'cannot_tell',
    headline: write.headline('cannot_tell'),
    deciders: [write.missing('age', [ageRule])],
    reasons: standing,
    possibleGrounds: [],
    tell: [write.tell('missing_answer'), write.tell('confirm')],
    keep: [write.keep('notices'), write.keep('copies')],
    timing,
  };
}

/**
 * What the SNAP side tells the OHP side, for 42 CFR 435.554(c)(7): a person in
 * a household that gets SNAP who is "not exempt from a work requirement" is
 * outside the OHP rule. CMS reads that as "subject to" a SNAP work rule; the
 * state does not check that the person meets it (91 FR 33377).
 *
 * `applies`: every answer says the SNAP rule covers the person.
 * `does_not_apply`: the SNAP side treats the person as exempt or outside its
 * rule, so SNAP never excuses them from the OHP rule. `say` is true when the
 * SNAP result itself says so.
 * `open`: it turns on something not known yet. `deciders` name it for the OHP
 * result when the OHP questions do not already ask for it.
 */
type SnapRule =
  | { status: 'applies' }
  | { status: 'does_not_apply'; say: boolean }
  | { status: 'open'; deciders: ((write: Writer) => Decider)[] };

function evaluateOhp(answers: CoverageAnswers, ctx: Context, snapRule: SnapRule | undefined): ProgramOutcome {
  const write = writer('ohp', ctx);
  const limits = OHP_LIMITS;
  const { facts, strings } = ctx;
  const age = wholeYears(answers.age);
  const ages = { minAge: limits.minAge.value, maxAge: limits.maxAge.value };
  const noticeWindow = write.timing('ohp_notice_window', [limits.noticeDays.ruleId], {
    days: limits.noticeDays.value,
    receipt: limits.noticeReceivedAfterDays.value,
  });

  const outside: Reason[] = [];
  if (age !== undefined && age < limits.minAge.value) {
    outside.push(write.reason('ohp_under_19', 'met', [limits.minAge.ruleId, limits.maxAge.ruleId], ages));
  }
  if (age !== undefined && age > limits.maxAge.value) {
    outside.push(write.reason('ohp_65_or_older', 'met', [limits.maxAge.ruleId], ages));
  }
  if (answers.medicare === 'yes') {
    outside.push(write.reason('ohp_medicare', 'met', ['ohp.auto.medicare', 'ohp.covered.adult_group']));
  }
  if (answers.pregnancy === 'pregnant') {
    outside.push(write.reason('ohp_pregnant', 'met', ['ohp.exempt.pregnant', 'ohp.covered.adult_group']));
  }
  if (outside.length > 0) {
    return finish(notApplicable('ohp', write, outside, answers, [noticeWindow]), ctx);
  }

  const lookback = facts.ohpLookbackMonths;
  const start = facts.ohpStartDate;
  const timing: Note[] = [
    noticeWindow,
    write.timing('ohp_data_first', ['ohp.reporting.data_first']),
    lookback.value === null
      ? write.timing('ohp_lookback_unknown', [lookback.ruleId])
      : write.timing('ohp_lookback_known', [lookback.ruleId], {
          months: lookback.value,
          window: OREGON_DETAILS.ohpRenewalWindowMonths,
        }),
    write.timing('ohp_renewal', [limits.renewalMonths.ruleId], { months: limits.renewalMonths.value }),
    start.value === null
      ? write.timing('ohp_start_unknown', [limits.federalStartDate.ruleId, start.ruleId], {
          federalDate: write.longDate(limits.federalStartDate.value),
          latestDate: write.longDate(limits.goodFaithLatestDate.value),
        })
      : write.timing('ohp_start_known', [limits.federalStartDate.ruleId, start.ruleId], {
          date: write.longDate(start.value),
        }),
  ];
  const noClosure = facts.ohpNoClosureThrough;
  if (noClosure.value !== null) {
    const key = ohpNoClosureEnded(facts, ctx.today) ? 'ohp_no_closure_ended' : 'ohp_no_closure';
    timing.push(write.timing(key, [noClosure.ruleId], { date: write.longDate(noClosure.value) }));
  }

  const standing: Reason[] = [
    write.reason('ohp_group_unknown', 'unknown', ['ohp.covered.adult_group', 'ohp.auto.other_group']),
  ];
  if (age === undefined) return finish(ageUnknown('ohp', write, limits.minAge.ruleId, standing, timing), ctx);

  const direct: Ground[] = [];
  const possible: Ground[] = [];
  const deciders: Decider[] = [];

  if (answers.medicare === 'not_sure') {
    standing.push(write.reason('ohp_medicare_unknown', 'unknown', ['ohp.auto.medicare']));
    deciders.push(write.decider('ohp_medicare', ['ohp.auto.medicare']));
  }

  if (answers.caresForChild === true) {
    const childAge = wholeYears(answers.youngestChildAge);
    const rule = limits.childMaxAge.ruleId;
    if (childAge === undefined) {
      standing.push(write.reason('child_age_unknown', 'unknown', [rule]));
      deciders.push(write.missing('youngestChildAge', [rule]));
    } else if (childAge <= limits.childMaxAge.value) {
      direct.push(write.ground('ohp_child', 'direct', [rule], { maxAge: limits.childMaxAge.value }));
    }
  }
  if (answers.tribal === 'member' || answers.tribal === 'ihs_eligible') {
    direct.push(write.ground('ohp_tribal', 'direct', ['ohp.exempt.tribal']));
  }
  if (has(answers.situations, 'veteran_total')) {
    direct.push(write.ground('ohp_veteran', 'direct', ['ohp.exempt.veteran_total']));
  }
  if (has(answers.health, 'in_treatment')) {
    direct.push(write.ground('ohp_treatment', 'direct', ['ohp.exempt.treatment']));
  }

  // "Medically frail" needs two things under 42 CFR 435.554(c)(5)(i): a listed
  // condition, such as being disabled under section 1614, and a finding that
  // it "significantly impairs" meeting the rule. An award letter shows the
  // first only, so disability pay alone may apply and the agency decides.
  //
  // SSI and SSDI go further. A person who gets SSI is in a mandatory group
  // (42 U.S.C. 1396a(a)(10)(A)(i)(II)), which 42 CFR 435.553(a)(3) puts outside
  // the rule, and Oregon says the rule covers people who "Don't get" SSI.
  // Oregon also lists "Receiving ... SSDI or ... SSI" under its health
  // exemption with "Tell us this applies" and no provider statement in 2027.
  // The answer matches Oregon's own words, so it is a direct ground.
  if (has(answers.health, 'ssi_ssdi')) {
    direct.push(write.ground('ohp_disability_benefits', 'direct', ['ohp.exempt.medically_frail', 'ohp.auto.other_group']));
  } else if (has(answers.health, 'other_disability_pay')) {
    possible.push(
      write.ground('ohp_disability_benefits', 'may_apply', ['ohp.exempt.medically_frail'], undefined, undefined, 'ohp_other_disability_pay')
    );
  }
  if (has(answers.health, 'health_condition')) {
    possible.push(write.ground('ohp_health_condition', 'may_apply', ['ohp.exempt.medically_frail']));
  }
  if (has(answers.health, 'cares_for_disabled')) {
    possible.push(write.ground('ohp_care_disabled', 'may_apply', ['ohp.exempt.caregiver_disabled']));
  }
  // 42 CFR 435.554(c)(6): "compliant with any requirements imposed by the
  // State" under the TANF work rules. The answer says exactly that.
  if (has(answers.situations, 'tanf_jobs')) {
    direct.push(write.ground('ohp_tanf', 'direct', ['ohp.exempt.tanf']));
  }
  // 42 CFR 435.554(c)(10): "entitled to postpartum medical assistance" under
  // 42 U.S.C. 1396a(e)(5) or (e)(16), which both ask that the person got
  // Medicaid "while pregnant". The answer does not say that, so it decides.
  if (answers.pregnancy === 'recent') {
    const rules: RuleId[] = ['ohp.exempt.pregnant', 'ohp.exempt.postpartum'];
    possible.push(write.ground('ohp_postpartum', 'may_apply', rules));
    deciders.push(write.decider('ohp_postpartum', rules));
  }
  // 42 CFR 435.554(c)(1) points to 42 U.S.C. 1396a(a)(10)(A)(i)(IX): under 26,
  // in foster care at 18, and on Medicaid while in foster care. The answer
  // carries the last two. A person in one of the groups (I) to (VII) instead
  // is outside the rule anyway (42 CFR 435.553(a)(3)).
  if (has(answers.situations, 'foster_care_at_18')) {
    const rules: RuleId[] = [limits.fosterYouthMaxAge.ruleId, 'ohp.exempt.former_foster_youth_group'];
    const underAge = limits.fosterYouthMaxAge.value + 1;
    const pageAge = OREGON_DETAILS.ohpFosterYouthPageMaxAge;
    if (age <= limits.fosterYouthMaxAge.value) {
      direct.push(write.ground('ohp_foster', 'direct', rules, { underAge }));
    } else if (age <= pageAge) {
      // Oregon's OHP page says "19-26"; the law says under 26. Worth asking, never relied on.
      possible.push(write.ground('ohp_foster', 'may_apply', rules, { underAge, pageAge }, undefined, 'ohp_foster_at_page_age'));
    }
  }

  const activity = ohpActivity(answers, write);

  // The SNAP ground, 42 CFR 435.554(c)(7). See `SnapRule`.
  const snapGroundRules: RuleId[] = ['ohp.exempt.snap_work_rule', 'ohp.exempt.snap_work_rule_reading'];
  let throughSnap: Findings['throughSnap'];
  if (snapRule?.status === 'applies') {
    throughSnap = {
      ground: write.ground('ohp_snap_work_rule', 'direct', snapGroundRules),
      timing: [
        write.timing('ohp_snap_ground_ends', ['ohp.exempt.snap_work_rule'], {
          limitMonths: SNAP_LIMITS.limitMonths.value,
        }),
      ],
    };
  } else if (snapRule?.status === 'open') {
    possible.push(
      write.ground('ohp_snap_work_rule', 'may_apply', snapGroundRules, undefined, undefined, 'ohp_snap_work_rule_open')
    );
    deciders.push(...snapRule.deciders.map((make) => make(write)));
    // An open SNAP question always leaves the OHP result open too, never "short".
    if (deciders.length === 0 && activity.missing.length === 0 && activity.deciders.length === 0) {
      deciders.push(write.decider('ohp_snap_rule', snapGroundRules));
    }
  } else if (snapRule?.status === 'does_not_apply' && snapRule.say) {
    standing.push(write.reason('ohp_snap_not_counted', 'unmet', ['ohp.exempt.snap_work_rule']));
  }
  if (has(answers.situations, 'recent_release')) {
    possible.push(
      write.ground('ohp_recent_release', 'short_term', [limits.releaseLookbackMonths.ruleId, facts.ohpLookbackMonths.ruleId], {
        months: limits.releaseLookbackMonths.value,
        applying: OREGON_DETAILS.ohpReleaseMonths.applying,
        renewing: OREGON_DETAILS.ohpReleaseMonths.renewing,
      })
    );
  }
  const hardship = facts.ohpAdoptsHardshipMonths;
  if (hardship.value !== false) {
    const suffix = hardship.value === true ? strings.hardship.adopted : strings.hardship.pending;
    const events = [
      ['hospital_stay', 'ohp_hospital_stay'],
      ['medical_travel', 'ohp_medical_travel'],
      ['disaster', 'ohp_disaster'],
    ] as const;
    for (const [fact, key] of events) {
      if (has(answers.otherFacts, fact)) {
        possible.push(write.ground(key, 'short_term', [hardship.ruleId], undefined, suffix));
      }
    }
  }
  if (has(answers.situations, 'unemployment_benefits')) {
    standing.push(write.reason('ohp_unemployment_not_listed', 'unmet', ['ohp.covered.adult_group']));
  }

  return finish(
    decide({
      program: 'ohp',
      answers,
      write,
      standing,
      direct,
      possible,
      activity,
      deciders,
      timing,
      throughSnap,
      riskTiming: [write.timing('ohp_marketplace', ['ohp.consequence.marketplace'])],
      claimTell: [write.tell('ohp_tell_2027')],
      options: (activity) => {
        const options: Note[] = [
          write.option(
            'ohp_more_hours',
            ['ohp.activity.work', 'ohp.activity.community_service', 'ohp.activity.work_program', 'ohp.activity.combination'],
            { short: write.count(activity.picture.hoursShort), required: activity.picture.requiredHours }
          ),
          write.option('ohp_income_route', [limits.monthlyIncome.ruleId], {
            threshold: write.money(limits.monthlyIncome.value),
          }),
          write.option('ohp_school_route', ['ohp.activity.school']),
        ];
        if (!has(answers.otherFacts, 'seasonal')) {
          options.push(
            write.option('ohp_seasonal_route', [limits.seasonalAverageMonths.ruleId], {
              months: limits.seasonalAverageMonths.value,
            })
          );
        }
        if (hardship.value === null) options.push(write.option('ohp_hardship_route', [hardship.ruleId]));
        if (hardship.value === true) options.push(write.option('ohp_hardship_adopted', [hardship.ruleId]));
        if (possible.length === 0) {
          options.push(
            write.option(
              'ohp_ask_exemption',
              ['ohp.exempt.medically_frail', 'ohp.exempt.caregiver_disabled', 'ohp.exempt.caregiver_child'],
              { maxAge: limits.childMaxAge.value }
            )
          );
        }
        return options;
      },
    }),
    ctx
  );
}

/** Where the answers leave the SNAP time limit in the person's county. */
type CountyStanding =
  | { kind: 'applies'; county: OregonCounty }
  /** Marked as waived in the facts passed in. */
  | { kind: 'waived'; county: OregonCounty }
  /** On the list ODHS published for one calendar year. `current` while that year lasts. */
  | { kind: 'listed'; county: OregonCounty; current: boolean }
  /** No status on file for the county. */
  | { kind: 'unconfirmed'; county: OregonCounty }
  | { kind: 'not_sure' }
  | { kind: 'missing' };

function countyStanding(answers: CoverageAnswers, ctx: Context): CountyStanding {
  const { county } = answers;
  if (county === undefined) return { kind: 'missing' };
  if (county === 'not_sure') return { kind: 'not_sure' };
  const statuses = ctx.facts.snapCountyTimeLimit.value;
  const status = Object.prototype.hasOwnProperty.call(statuses, county) ? statuses[county] : undefined;
  if (status === 'applies' || status === 'waived') return { kind: status, county };
  if ((OREGON_DETAILS.snapExemptCounties as readonly string[]).includes(county)) {
    return { kind: 'listed', county, current: ctx.today <= OREGON_DETAILS.snapExemptThrough };
  }
  return { kind: 'unconfirmed', county };
}

function evaluateSnap(answers: CoverageAnswers, ctx: Context): { outcome: ProgramOutcome; rule: SnapRule } {
  const write = writer('snap', ctx);
  const limits = SNAP_LIMITS;
  const { facts } = ctx;
  const age = wholeYears(answers.age);
  const ages = { minAge: limits.minAge.value, maxAge: limits.maxAge.value };
  const countyRule = facts.snapCountyTimeLimit.ruleId;
  const where = countyStanding(answers, ctx);
  const listValues = {
    date: write.longDate(OREGON_DETAILS.snapExemptThrough),
    nextYear: OREGON_DETAILS.snapExemptThroughYear + 1,
    counties: OREGON_DETAILS.snapExemptCounties.join(', '),
  };

  const outside: Reason[] = [];
  if (age !== undefined && age < limits.minAge.value) {
    outside.push(write.reason('snap_under_18', 'met', [limits.minAge.ruleId], ages));
  }
  if (age !== undefined && age > limits.maxAge.value) {
    outside.push(write.reason('snap_65_or_older', 'met', [limits.maxAge.ruleId], ages));
  }
  if (answers.pregnancy === 'pregnant') {
    outside.push(write.reason('snap_pregnant', 'met', ['snap.exempt.pregnant']));
  }
  const threeMonths = write.timing('snap_three_months', [limits.limitMonths.ruleId], {
    limitMonths: limits.limitMonths.value,
    windowMonths: limits.windowMonths.value,
    periodStart: write.longDate(OREGON_DETAILS.snapPeriod.start),
    periodEnd: write.longDate(OREGON_DETAILS.snapPeriod.end),
  });
  if (outside.length > 0) {
    if (where.kind === 'waived') {
      outside.push(write.reason('snap_county_waived', 'met', [countyRule], { county: where.county }));
    }
    // Past the top age the limit never comes back; every other way out can end.
    const lasting = age !== undefined && age > limits.maxAge.value;
    return {
      outcome: finish(notApplicable('snap', write, outside, answers, lasting ? [] : [threeMonths]), ctx),
      rule: { status: 'does_not_apply', say: true },
    };
  }

  const general: RuleId = 'snap.exempt.general_work_rules';
  const standing: Reason[] = [];
  const deciders: Decider[] = [];
  const timing: Note[] = [
    threeMonths,
    write.timing('snap_regain', [limits.regainDays.ruleId], {
      hours: limits.regainHours.value,
      days: limits.regainDays.value,
    }),
    write.timing('snap_good_cause', ['snap.reporting.good_cause']),
    write.timing('snap_report_by', ['snap.reporting.hours_drop'], {
      required: limits.monthlyHours.value,
      day: OREGON_DETAILS.snapReportByDay,
    }),
  ];

  // What the county leaves open for a person who is also on OHP. Even where
  // the time limit is off, SNAP's general work rules may still cover the
  // person, and CMS counts either rule; Oregon's pages speak of the time limit.
  // So an unsettled county always leaves the OHP side open, never "exempt".
  // Notes made for the OHP result cite OHP rules only.
  const ohpGroundRules: RuleId[] = ['ohp.exempt.snap_work_rule', 'ohp.exempt.snap_work_rule_reading'];
  const askSnapRule = (ohpWrite: Writer) => ohpWrite.decider('ohp_snap_rule', ohpGroundRules);
  const countyOpen: ((ohpWrite: Writer) => Decider)[] = [];
  switch (where.kind) {
    case 'applies':
      timing.push(write.timing('snap_county_applies', [countyRule], { county: where.county }));
      break;
    case 'waived':
      countyOpen.push(askSnapRule);
      break;
    case 'listed': {
      const values = { county: where.county, ...listValues };
      if (!where.current) {
        // The year the list was published for is over and the next list is
        // not out: the rule may or may not apply here now.
        standing.push(write.reason('snap_county_exempt_list', 'unknown', [countyRule], values));
        deciders.push(write.decider('snap_county_list', [countyRule], values));
      }
      countyOpen.push((ohpWrite) => ohpWrite.decider('ohp_snap_county', ohpGroundRules, values));
      break;
    }
    case 'unconfirmed':
      // No confirmed status for the county: go on as if the limit applies, and say so.
      standing.push(write.reason('snap_county_unknown', 'unknown', [countyRule]));
      countyOpen.push(askSnapRule);
      break;
    case 'not_sure':
      standing.push(write.reason('snap_county_unknown', 'unknown', [countyRule]));
      deciders.push(write.decider('snap_county', [countyRule], listValues));
      countyOpen.push((ohpWrite) => ohpWrite.decider('snap_county', ohpGroundRules, listValues));
      break;
    case 'missing':
      standing.push(write.reason('snap_county_unknown', 'unknown', [countyRule]));
      deciders.push(write.missing('county', [countyRule]));
      countyOpen.push((ohpWrite) => ohpWrite.missing('county', ohpGroundRules));
      break;
  }
  /** The time limit is off in the county for now, whatever else is true of the person. */
  const countyOff = where.kind === 'waived' || (where.kind === 'listed' && where.current);

  /** A "does not apply" result that rests on the county. `inner` is where the person would stand without it. */
  const outsideByCounty = (inner?: ProgramOutcome): ProgramOutcome => {
    if (where.kind === 'waived') {
      const reasons = [write.reason('snap_county_waived', 'met', [countyRule], { county: where.county })];
      return finish(notApplicable('snap', write, reasons, answers, [threeMonths]), ctx);
    }
    const values = { county: where.kind === 'listed' ? where.county : '', ...listValues };
    const reasons: Reason[] = [
      write.reason('snap_county_exempt_through', 'met', [countyRule], values),
      write.reason('snap_county_next_list', 'unknown', [countyRule], values),
    ];
    if (inner) reasons.push(write.reason('snap_if_rule_returns', 'unknown', [countyRule], values), ...inner.reasons);
    return finish(
      {
        program: 'snap',
        kind: 'not_applicable',
        headline: write.headlineVariant('snap_county_through', values),
        through: OREGON_DETAILS.snapExemptThrough,
        reasons,
        possibleGrounds: [],
        tell: [
          write.tell('nothing_to_send'),
          write.tell('check_county_list'),
          write.tell('answer_any_notice'),
          write.tell('confirm'),
        ],
        keep: [write.keep('notices')],
        timing: [threeMonths],
      },
      ctx
    );
  };

  if (age === undefined) {
    return {
      outcome: countyOff ? outsideByCounty() : finish(ageUnknown('snap', write, limits.minAge.ruleId, standing, timing), ctx),
      rule: { status: 'open', deciders: [] },
    };
  }

  const direct: Ground[] = [];
  const possible: Ground[] = [];
  let childAgeMissing = false;

  if (answers.caresForChild === true) {
    const childAge = wholeYears(answers.youngestChildAge);
    const rule = limits.childUnderAge.ruleId;
    if (childAge === undefined) {
      childAgeMissing = true;
      standing.push(write.reason('child_age_unknown', 'unknown', [rule]));
      deciders.push(write.missing('youngestChildAge', [rule]));
    } else if (childAge < limits.childUnderAge.value) {
      const rules: RuleId[] = [rule];
      if (childAge < limits.youngChildUnderAge.value) rules.push(limits.youngChildUnderAge.ruleId, general);
      direct.push(write.ground('snap_child', 'direct', rules, { underAge: limits.childUnderAge.value }));
    }
  }
  if (has(answers.situations, 'unemployment_benefits')) {
    direct.push(write.ground('snap_unemployment', 'direct', ['snap.exempt.unemployment_benefits', general]));
  }
  if (answers.tribal === 'member') {
    direct.push(write.ground('snap_tribal', 'direct', ['snap.exempt.tribal']));
  }
  if (has(answers.health, 'ssi_ssdi') || has(answers.health, 'other_disability_pay')) {
    direct.push(
      write.ground('snap_disability_benefits', 'direct', ['snap.exempt.unfit', 'snap.exempt.unfit_proof'])
    );
  }
  if (answers.school === 'half_time_or_more') {
    direct.push(write.ground('snap_student', 'direct', ['snap.exempt.student', general]));
  }
  if (has(answers.health, 'in_treatment')) {
    direct.push(write.ground('snap_treatment', 'direct', ['snap.exempt.treatment', general]));
  }
  // 7 CFR 273.7(b)(1)(iii): "subject to and complying with any work requirement
  // under title IV". The answer says exactly that.
  if (has(answers.situations, 'tanf_jobs')) {
    direct.push(write.ground('snap_tanf', 'direct', ['snap.exempt.tanf_work_rules', general]));
  }

  // 7 U.S.C. 2015(o)(3)(F)-(G) names an Indian, an Urban Indian and a
  // California Indian. Oregon's SNAP page also lists a person who "can get
  // care from Indian Health Services". Whether ODHS applies that is the one
  // thing that decides it, so it is never reported as short on its own.
  if (answers.tribal === 'ihs_eligible') {
    possible.push(write.ground('snap_tribal_ihs', 'may_apply', ['snap.exempt.tribal']));
    deciders.push(write.decider('snap_ihs', ['snap.exempt.tribal']));
  }
  if (has(answers.health, 'health_condition')) {
    possible.push(
      write.ground('snap_health_condition', 'may_apply', ['snap.exempt.unfit', 'snap.exempt.unfit_proof'])
    );
  }
  if (has(answers.health, 'cares_for_disabled')) {
    possible.push(write.ground('snap_care_disabled', 'may_apply', ['snap.exempt.care_incapacitated', general]));
  }
  const disabilityPay = has(answers.health, 'ssi_ssdi') || has(answers.health, 'other_disability_pay');
  if (has(answers.situations, 'veteran_total') || has(answers.situations, 'veteran_partial')) {
    standing.push(write.reason('snap_veteran_not_exempt', 'unmet', ['snap.exempt.removed_2023']));
    // A rating is not the rule's own words ("receiving ... disability
    // benefits"), so it may apply; an answer that says disability pay is direct.
    if (!disabilityPay) {
      possible.push(
        write.ground(
          'snap_disability_benefits',
          'may_apply',
          ['snap.exempt.unfit', 'snap.exempt.unfit_proof'],
          undefined,
          undefined,
          'snap_veteran_rating'
        )
      );
    }
  }
  if (has(answers.situations, 'foster_care_at_18')) {
    standing.push(write.reason('snap_foster_not_exempt', 'unmet', ['snap.exempt.removed_2023']));
  }

  const activity = snapActivity(answers, write, facts);
  const oregonThirtyHourPay = facts.snapOregonThirtyHourMonthlyPay?.value ?? null;
  const inner = finish(
    decide({
      program: 'snap',
      answers,
      write,
      standing,
      direct,
      possible,
      activity,
      deciders,
      timing,
      riskTiming: [],
      options: ({ picture }) => {
        const payValues = {
          threshold: write.money(limits.exemptWeeklyEarnings.value),
          monthly: write.money(picture.income.monthlyThreshold),
        };
        const options: Note[] = [
          write.option('snap_more_hours', ['snap.activity.work'], {
            short: write.count(picture.hoursShort),
            required: picture.requiredHours,
            weekly: limits.weeklyHours.value,
          }),
          write.option('snap_mix_route', ['snap.activity.combination', 'snap.activity.unpaid_work'], {
            required: picture.requiredHours,
          }),
          write.option('snap_program_route', ['snap.activity.work_program'], { required: picture.requiredHours }),
          write.option('snap_workfare_route', ['snap.activity.workfare']),
          oregonThirtyHourPay === null
            ? write.option('snap_income_route', [limits.exemptWeeklyEarnings.ruleId, general], payValues)
            : write.option('snap_income_route_oregon', [limits.exemptWeeklyEarnings.ruleId, general], {
                ...payValues,
                oregon: write.money(oregonThirtyHourPay),
              }),
          write.option('snap_work_types', ['snap.activity.work_types', 'snap.activity.unpaid_work']),
          ...(facts.snapOregonMonthlyEarnings.value === null
            ? []
            : [
                write.option('snap_oregon_pay_route', [facts.snapOregonMonthlyEarnings.ruleId], {
                  threshold: write.money(facts.snapOregonMonthlyEarnings.value),
                }),
              ]),
          write.option('snap_school_route', ['snap.exempt.student', general]),
          write.option('snap_discretionary', ['snap.exempt.discretionary']),
        ];
        if (possible.length === 0) {
          options.push(
            write.option('snap_ask_exemption', ['snap.exempt.unfit', 'snap.exempt.care_incapacitated'])
          );
        }
        return options;
      },
    }),
    ctx
  );

  // What this means for the OHP ground at 42 CFR 435.554(c)(7). Every direct
  // ground here is an exemption from the SNAP work rules, and so is working 30
  // hours a week or earning the wage equivalent (7 U.S.C. 2015(d)(2)(E)): none
  // of those people is offered the SNAP ground. A child of 6 to 13 lifts the
  // time limit only, and OHP exempts that parent in its own right. A ground
  // that may apply leaves it open, since it is ODHS that decides it.
  const { metBy } = activity.picture;
  const exemptByWork = metBy.includes('thirty_hours') || metBy.includes('income');
  let rule: SnapRule;
  if (direct.length > 0) {
    rule = { status: 'does_not_apply', say: true };
  } else if (exemptByWork) {
    // The SNAP result reads "meeting", and so does the OHP one: nothing to add there.
    rule = { status: 'does_not_apply', say: false };
  } else if (possible.length > 0) {
    rule = { status: 'open', deciders: [...countyOpen, askSnapRule] };
  } else if (countyOpen.length > 0) {
    rule = { status: 'open', deciders: countyOpen };
  } else if (
    childAgeMissing ||
    activity.missing.length > 0 ||
    activity.deciders.some((decider) => decider.key === 'snap_oregon_pay')
  ) {
    // The same answers are missing on the OHP side, or pay this high meets the OHP rule by itself.
    rule = { status: 'open', deciders: [] };
  } else {
    rule = { status: 'applies' };
  }

  return { outcome: countyOff ? outsideByCounty(inner) : inner, rule };
}

/**
 * Where a person appears to stand under the OHP and SNAP work rules. Nothing
 * is stored or sent, and for a given `today` the same answers always give
 * the same result. An estimate only; the agency decides.
 */
export function evaluateCoverage(answers: CoverageAnswers, options: EvaluateOptions = {}): CoverageResult {
  const ctx: Context = {
    facts: options.facts ?? UNCONFIRMED_FACTS,
    strings: options.strings ?? COVERAGE_STRINGS_EN,
    today: isIsoDate(options.today) ? options.today : todayInOregon(),
  };
  const onOhp = answers.benefits === 'ohp' || answers.benefits === 'both';
  const onSnap = answers.benefits === 'snap' || answers.benefits === 'both';

  const snap = onSnap ? evaluateSnap(answers, ctx) : undefined;
  const ohp = onOhp ? evaluateOhp(answers, ctx, snap?.rule) : undefined;
  const programs = [ohp, snap?.outcome].filter((outcome): outcome is ProgramOutcome => outcome !== undefined);

  const seen = new Set<RuleId>();
  const caveats = programs
    .flatMap((outcome) => outcome.caveats)
    .filter((caveat) => (seen.has(caveat.ruleId) ? false : seen.add(caveat.ruleId)));

  return { today: ctx.today, programs, caveats, disclaimer: ctx.strings.disclaimer };
}
