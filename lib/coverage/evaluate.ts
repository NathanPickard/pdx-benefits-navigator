import {
  OHP_LIMITS,
  SNAP_LIMITS,
  UNCONFIRMED_FACTS,
  monthlyAverage,
  weeklyAverage,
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
  /** Defaults to `UNCONFIRMED_FACTS`: nothing confirmed, cautious reading everywhere. */
  facts?: UnconfirmedFacts;
  /** Defaults to English. */
  strings?: CoverageStrings;
}

type Values = Record<string, string | number>;

interface Context {
  facts: UnconfirmedFacts;
  strings: CoverageStrings;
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

/** Number, money and date wording for one locale. */
function formats(locale: string) {
  return {
    money(value: number): string {
      const rounded = round2(value);
      return rounded.toLocaleString(locale, {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
        maximumFractionDigits: 2,
      });
    },
    count(value: number): string {
      return round2(value).toLocaleString(locale);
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
    ground(key: GroundKey, certainty: GroundCertainty, ruleIds: RuleId[], values?: Values, suffix?: string): Ground {
      const all: Record<string, { text: string; claim: string; proof: string }> = {
        ...strings.grounds.ohp,
        ...strings.grounds.snap,
      };
      const copy = all[key];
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
  };
}

type Writer = ReturnType<typeof writer>;

function groundReasons(grounds: Ground[]): Reason[] {
  return grounds.map(({ key, state, text, ruleIds }) => ({ key, state, text, ruleIds }));
}

/** Every rule id an outcome rests on. */
export function citedRuleIds(outcome: ProgramOutcome): RuleId[] {
  const cited: { ruleIds: RuleId[] }[] = [...outcome.reasons, ...outcome.possibleGrounds, ...outcome.timing];
  if (outcome.kind === 'exempt') cited.push(...outcome.grounds);
  if (outcome.kind === 'short') cited.push(...outcome.options);
  if (outcome.kind === 'cannot_tell') cited.push(...outcome.deciders);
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

function ohpActivity(answers: CoverageAnswers, write: Writer): Activity {
  const limits = OHP_LIMITS;
  const required = limits.monthlyHours.value;
  const threshold = limits.monthlyIncome.value;
  const reported = reportedHours(answers);
  const work = reported.work ?? 0;
  const total = work + reported.workProgram + reported.volunteer;
  const earnings = amount(answers.monthlyEarnings);

  const hourRules: RuleId[] = [];
  if (work > 0) hourRules.push('ohp.activity.work');
  if (reported.volunteer > 0) hourRules.push('ohp.activity.community_service');
  if (reported.workProgram > 0) hourRules.push('ohp.activity.work_program');
  if (hourRules.length > 1) hourRules.push('ohp.activity.combination');

  const hoursMet = total >= required;
  const incomeMet = earnings !== undefined && earnings >= threshold;
  const schoolMet = answers.school === 'half_time_or_more';
  const metBy: ActivityRoute[] = [];
  const metReasons: Reason[] = [];
  if (hoursMet) {
    metBy.push('hours');
    metReasons.push(write.reason('ohp_hours_met', 'met', hourRules, { hours: write.count(total), required }));
  }
  if (incomeMet) {
    metBy.push('income');
    metReasons.push(
      write.reason('ohp_income_met', 'met', [limits.monthlyIncome.ruleId], {
        earnings: write.money(earnings),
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
  if (earnings !== undefined) {
    shortReasons.push(
      write.reason('ohp_income_short', 'unmet', [limits.monthlyIncome.ruleId], {
        earnings: write.money(earnings),
        threshold: write.money(threshold),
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
        monthlyThreshold: threshold,
        weeklyThreshold: null,
        met: incomeMet,
        shortBy: earnings === undefined ? null : round2(Math.max(0, threshold - earnings)),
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
    return addProgram ? workLike + workProgram : Math.max(workLike, workProgram);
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
  const wagesMet = weeklyEarnings !== undefined && weeklyEarnings >= weeklyThreshold;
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
  if (wagesMet && wageValues) {
    metBy.push('income');
    metReasons.push(write.reason('snap_wages_met', 'met', wageRules, wageValues));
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
      write.reason('snap_hours_short', 'unmet', ['snap.activity.work', 'snap.activity.work_program'], {
        hours: write.count(counted),
        required,
        short: write.count(hoursShort),
      })
    );
  }
  if (reported.work !== undefined && work > 0 && earnings === undefined) missing.push('monthlyEarnings');
  if (wageValues) shortReasons.push(write.reason('snap_wages_short', 'unmet', wageRules, wageValues));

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

function activityProof(answers: CoverageAnswers, activity: Activity, write: Writer): string[] {
  const { hours } = activity.picture;
  const proof: string[] = [];
  if (hours.work > 0) proof.push(write.keep('pay_stubs'));
  if (hours.workProgram > 0) proof.push(write.keep('program_record'));
  if (hours.volunteer > 0) proof.push(write.keep('volunteer_note'));
  if (answers.school === 'half_time_or_more') proof.push(write.keep('school_letter'));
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
  options: (activity: Activity) => Note[];
}

/**
 * The shared ladder. Only a direct ground gives "exempt". A ground that may
 * apply never changes the outcome kind: the person is told to claim it and is
 * still shown where they stand on hours.
 */
function decide(found: Findings): Unfinished {
  const { program, answers, write, activity } = found;
  const direct = byProof(found.direct);
  const possible = byProof(found.possible);
  const claims = possible.map((ground) => ground.claim);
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
      reasons: [...activity.metReasons, ...groundReasons(possible), ...found.standing],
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
      ...(activity.missing.includes('workHours') ? {} : { activity: activity.picture }),
    };
  }

  return {
    ...base,
    kind: 'short',
    headline: write.headline('short'),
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

function evaluateOhp(answers: CoverageAnswers, ctx: Context, meetsSnapByHours: boolean): ProgramOutcome {
  const write = writer('ohp', ctx);
  const limits = OHP_LIMITS;
  const { facts, strings } = ctx;
  const age = wholeYears(answers.age);
  const ages = { minAge: limits.minAge.value, maxAge: limits.maxAge.value };
  const noticeWindow = write.timing('ohp_notice_window', [limits.noticeDays.ruleId], {
    days: limits.noticeDays.value,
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
      : write.timing('ohp_lookback_known', [lookback.ruleId], { months: lookback.value }),
    write.timing('ohp_renewal', [limits.renewalMonths.ruleId], { months: limits.renewalMonths.value }),
    start.value === null
      ? write.timing('ohp_start_unknown', [limits.federalStartDate.ruleId, start.ruleId], {
          federalDate: write.longDate(limits.federalStartDate.value),
          latestDate: write.longDate(limits.goodFaithLatestDate.value),
        })
      : write.timing('ohp_start_known', [start.ruleId], { date: write.longDate(start.value) }),
  ];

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

  // Everything under "medically frail" is "as defined by the Secretary", so
  // even a disability award only may apply here.
  if (has(answers.health, 'ssi_ssdi') || has(answers.health, 'other_disability_pay')) {
    possible.push(write.ground('ohp_disability_benefits', 'may_apply', ['ohp.exempt.medically_frail']));
  }
  if (has(answers.health, 'health_condition')) {
    possible.push(write.ground('ohp_health_condition', 'may_apply', ['ohp.exempt.medically_frail']));
  }
  if (has(answers.health, 'cares_for_disabled')) {
    possible.push(write.ground('ohp_care_disabled', 'may_apply', ['ohp.exempt.caregiver_disabled']));
  }
  if (has(answers.situations, 'tanf_jobs')) {
    possible.push(write.ground('ohp_tanf', 'may_apply', ['ohp.exempt.tanf']));
  }
  if (answers.pregnancy === 'recent') {
    possible.push(write.ground('ohp_postpartum', 'may_apply', ['ohp.exempt.pregnant']));
  }
  if (has(answers.situations, 'foster_care_at_18') && age <= limits.fosterYouthMaxAge.value) {
    possible.push(
      write.ground('ohp_foster', 'may_apply', [limits.fosterYouthMaxAge.ruleId], {
        underAge: limits.fosterYouthMaxAge.value + 1,
      })
    );
  }
  if (meetsSnapByHours) {
    possible.push(write.ground('ohp_snap_work_rule', 'may_apply', ['ohp.exempt.snap_work_rule']));
  }
  if (has(answers.situations, 'recent_release')) {
    possible.push(
      write.ground('ohp_recent_release', 'short_term', [limits.releaseLookbackMonths.ruleId], {
        months: limits.releaseLookbackMonths.value,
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
      activity: ohpActivity(answers, write),
      deciders,
      timing,
      riskTiming: [write.timing('ohp_marketplace', ['ohp.consequence.marketplace'])],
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
        if (possible.length === 0) {
          options.push(
            write.option('ohp_ask_exemption', ['ohp.exempt.medically_frail', 'ohp.exempt.caregiver_disabled'])
          );
        }
        return options;
      },
    }),
    ctx
  );
}

function evaluateSnap(answers: CoverageAnswers, ctx: Context): { outcome: ProgramOutcome; meetsByHours: boolean } {
  const write = writer('snap', ctx);
  const limits = SNAP_LIMITS;
  const { facts } = ctx;
  const age = wholeYears(answers.age);
  const ages = { minAge: limits.minAge.value, maxAge: limits.maxAge.value };
  const countyRule = facts.snapCountyTimeLimit.ruleId;
  const county = answers.county === undefined || answers.county === 'not_sure' ? undefined : answers.county;
  const countyStatus = county === undefined ? undefined : facts.snapCountyTimeLimit.value[county];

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
  if (county !== undefined && countyStatus === 'waived') {
    outside.push(write.reason('snap_county_waived', 'met', [countyRule], { county }));
  }
  const threeMonths = write.timing('snap_three_months', [limits.limitMonths.ruleId], {
    limitMonths: limits.limitMonths.value,
    windowMonths: limits.windowMonths.value,
  });
  if (outside.length > 0) {
    // Past the top age the limit never comes back; every other way out can end.
    const lasting = age !== undefined && age > limits.maxAge.value;
    return {
      outcome: finish(notApplicable('snap', write, outside, answers, lasting ? [] : [threeMonths]), ctx),
      meetsByHours: false,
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
  ];
  if (county !== undefined && countyStatus === 'applies') {
    timing.push(write.timing('snap_county_applies', [countyRule], { county }));
  } else {
    // County unknown, or no confirmed status for it: assume the limit applies.
    standing.push(write.reason('snap_county_unknown', 'unknown', [countyRule]));
    const someWaived = Object.values(facts.snapCountyTimeLimit.value).includes('waived');
    if (county === undefined && someWaived) deciders.push(write.decider('snap_county', [countyRule]));
  }
  if (age === undefined) {
    return {
      outcome: finish(ageUnknown('snap', write, limits.minAge.ruleId, standing, timing), ctx),
      meetsByHours: false,
    };
  }

  const direct: Ground[] = [];
  const possible: Ground[] = [];

  if (answers.caresForChild === true) {
    const childAge = wholeYears(answers.youngestChildAge);
    const rule = limits.childUnderAge.ruleId;
    if (childAge === undefined) {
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

  if (answers.tribal === 'ihs_eligible') {
    possible.push(write.ground('snap_tribal_ihs', 'may_apply', ['snap.exempt.tribal']));
  }
  if (has(answers.situations, 'tanf_jobs')) {
    possible.push(write.ground('snap_tanf', 'may_apply', ['snap.exempt.tanf_work_rules', general]));
  }
  if (has(answers.health, 'health_condition')) {
    possible.push(
      write.ground('snap_health_condition', 'may_apply', ['snap.exempt.unfit', 'snap.exempt.unfit_proof'])
    );
  }
  if (has(answers.health, 'cares_for_disabled')) {
    possible.push(write.ground('snap_care_disabled', 'may_apply', ['snap.exempt.care_incapacitated', general]));
  }
  if (has(answers.situations, 'veteran_total')) {
    standing.push(write.reason('snap_veteran_not_exempt', 'unmet', ['snap.exempt.removed_2023']));
  }
  if (has(answers.situations, 'foster_care_at_18')) {
    standing.push(write.reason('snap_foster_not_exempt', 'unmet', ['snap.exempt.removed_2023']));
  }

  const activity = snapActivity(answers, write, facts);
  const outcome = finish(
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
        const options: Note[] = [
          write.option('snap_more_hours', ['snap.activity.work'], {
            short: write.count(picture.hoursShort),
            required: picture.requiredHours,
            weekly: limits.weeklyHours.value,
          }),
          write.option('snap_program_route', ['snap.activity.work_program'], { required: picture.requiredHours }),
          write.option('snap_workfare_route', ['snap.activity.workfare']),
          write.option('snap_income_route', [limits.exemptWeeklyEarnings.ruleId, general], {
            threshold: write.money(limits.exemptWeeklyEarnings.value),
            monthly: write.money(picture.income.monthlyThreshold),
          }),
          write.option('snap_work_types', ['snap.activity.work_types', 'snap.activity.unpaid_work']),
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

  // Working 30 hours a week or earning the wage equivalent is itself an
  // exemption from SNAP's work rules, so it is not "subject to and meeting" them.
  const { metBy } = activity.picture;
  const meetsByHours =
    outcome.kind === 'meeting' && metBy.includes('hours') && !metBy.includes('thirty_hours') && !metBy.includes('income');
  return { outcome, meetsByHours };
}

/**
 * Where a person appears to stand under the OHP and SNAP work rules. Pure:
 * the same answers always give the same result, nothing is stored or sent.
 * An estimate only; the agency decides.
 */
export function evaluateCoverage(answers: CoverageAnswers, options: EvaluateOptions = {}): CoverageResult {
  const ctx: Context = {
    facts: options.facts ?? UNCONFIRMED_FACTS,
    strings: options.strings ?? COVERAGE_STRINGS_EN,
  };
  const onOhp = answers.benefits === 'ohp' || answers.benefits === 'both';
  const onSnap = answers.benefits === 'snap' || answers.benefits === 'both';

  const snap = onSnap ? evaluateSnap(answers, ctx) : undefined;
  const ohp = onOhp ? evaluateOhp(answers, ctx, snap?.meetsByHours ?? false) : undefined;
  const programs = [ohp, snap?.outcome].filter((outcome): outcome is ProgramOutcome => outcome !== undefined);

  const seen = new Set<RuleId>();
  const caveats = programs
    .flatMap((outcome) => outcome.caveats)
    .filter((caveat) => (seen.has(caveat.ruleId) ? false : seen.add(caveat.ruleId)));

  return { programs, caveats, disclaimer: ctx.strings.disclaimer };
}
