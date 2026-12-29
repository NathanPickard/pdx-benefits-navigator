import { evaluateCoverage } from './evaluate';
import { OREGON_COUNTIES, OREGON_DETAILS, UNCONFIRMED_FACTS, type UnconfirmedFacts } from './facts';
import type { ProgramId } from './rules';
import { COVERAGE_STRINGS_EN, type CoverageStrings } from './strings';
import type { CoverageAnswers, QuestionId } from './types';

/**
 * `yes_no` answers are booleans, `multi` answers are lists (empty for "none
 * of these"), `number` answers are whole or decimal numbers of the given unit.
 */
export type QuestionType = 'single' | 'multi' | 'yes_no' | 'number';

export type QuestionUnit = 'years' | 'hours' | 'dollars';

export interface QuestionOption {
  value: string;
  label: string;
}

export interface Question {
  id: QuestionId;
  type: QuestionType;
  text: string;
  help?: string;
  /** For `single`, `multi` and `yes_no`. A `multi` question also offers `noneLabel`. */
  options?: QuestionOption[];
  noneLabel?: string;
  unit?: QuestionUnit;
  min?: number;
  max?: number;
}

export interface QuestionPath {
  /** Questions answered so far on the current path, in order. */
  answered: Question[];
  /** The next question to ask. Null when the check is complete. */
  next: Question | null;
  /** The answers on the current path. An answer to a question no longer shown is dropped. */
  answers: CoverageAnswers;
}

export interface QuestionOptions {
  facts?: UnconfirmedFacts;
  strings?: CoverageStrings;
  /** The day the check is for, as an ISO date. Defaults to today's date in Oregon. See `EvaluateOptions.today`. */
  today?: string;
}

/** Where the answers so far leave each program, for deciding what to ask next. */
interface Standing {
  facts: UnconfirmedFacts;
  /** On the program, and its rule has not been ruled out by age, Medicare or pregnancy. */
  applies(program: ProgramId): boolean;
  /**
   * On the program, and neither exempt nor meeting the rule yet. An OHP
   * exemption that lasts only while SNAP does leaves OHP open, so the person
   * is still asked what would count for OHP on its own.
   */
  open(program: ProgramId): boolean;
  anyOpen(): boolean;
}

function dayAfter(iso: string): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function standingFor(prior: CoverageAnswers, facts: UnconfirmedFacts, today: string | undefined): Standing {
  const { programs } = evaluateCoverage(prior, { facts, today });
  const outcomeOf = (program: ProgramId) => programs.find((outcome) => outcome.program === program);
  const applies = (program: ProgramId) => {
    const outcome = outcomeOf(program);
    // A county that is outside the SNAP rule only through a date is still asked about.
    return outcome !== undefined && (outcome.kind !== 'not_applicable' || outcome.through !== undefined);
  };
  const open = (program: ProgramId) => {
    let outcome = outcomeOf(program);
    if (outcome?.kind === 'not_applicable' && outcome.through !== undefined) {
      // Outside the rule only through a date: ask on, so the result can show
      // where the person would stand once that date has passed.
      const after = evaluateCoverage(prior, { facts, today: dayAfter(outcome.through) });
      outcome = after.programs.find((later) => later.program === program);
    }
    if (outcome === undefined) return false;
    if (outcome.kind === 'exempt') return outcome.lastsWhile !== undefined;
    return outcome.kind === 'short' || outcome.kind === 'cannot_tell';
  };
  return { facts, applies, open, anyOpen: () => open('ohp') || open('snap') };
}

interface QuestionDef {
  id: QuestionId;
  type: QuestionType;
  unit?: QuestionUnit;
  min?: number;
  max?: number;
  /** Option values to offer. Defaults to every option in the strings bundle. */
  options?: (prior: CoverageAnswers, standing: Standing) => string[];
  /** Whether to ask, given only the answers to earlier questions. */
  showIf: (prior: CoverageAnswers, standing: Standing) => boolean;
}

const HOURS_IN_A_MONTH = 31 * 24;

function listed<T>(list: readonly T[] | undefined, item: T): boolean {
  return Array.isArray(list) && list.includes(item);
}

function situationOptions(prior: CoverageAnswers, standing: Standing): string[] {
  // The OHP rule needs a total VA rating. Oregon's SNAP page lists one "at any percent".
  const options: string[] = ['veteran_total'];
  if (standing.open('snap')) options.push('veteran_partial');
  if (standing.open('ohp')) {
    // Offered through the top age on Oregon's OHP page; the law itself stops a year earlier.
    if (prior.age !== undefined && prior.age <= OREGON_DETAILS.ohpFosterYouthPageMaxAge) {
      options.push('foster_care_at_18');
    }
  }
  options.push('tanf_jobs');
  if (standing.open('snap')) options.push('unemployment_benefits');
  if (standing.open('ohp')) options.push('recent_release');
  return options;
}

/**
 * Asked in this order. Exemptions that are easy to prove come first, so a
 * person who is clearly exempt stops early; hours come last.
 */
const DEFS: readonly QuestionDef[] = [
  { id: 'benefits', type: 'single', showIf: () => true },
  { id: 'age', type: 'number', unit: 'years', min: 0, max: 120, showIf: () => true },
  {
    id: 'county',
    type: 'single',
    options: () => [...OREGON_COUNTIES, 'not_sure'],
    showIf: (_, standing) => standing.applies('snap'),
  },
  {
    id: 'pregnancy',
    type: 'single',
    showIf: (_, standing) => standing.applies('ohp') || standing.applies('snap'),
  },
  { id: 'medicare', type: 'single', showIf: (_, standing) => standing.applies('ohp') },
  { id: 'tribal', type: 'single', showIf: (_, standing) => standing.anyOpen() },
  { id: 'caresForChild', type: 'yes_no', showIf: (_, standing) => standing.anyOpen() },
  {
    id: 'youngestChildAge',
    type: 'number',
    unit: 'years',
    min: 0,
    max: 17,
    showIf: (prior, standing) => prior.caresForChild === true && standing.anyOpen(),
  },
  { id: 'health', type: 'multi', showIf: (_, standing) => standing.anyOpen() },
  {
    id: 'situations',
    type: 'multi',
    options: situationOptions,
    showIf: (_, standing) => standing.anyOpen(),
  },
  { id: 'school', type: 'single', showIf: (_, standing) => standing.anyOpen() },
  {
    id: 'workHours',
    type: 'number',
    unit: 'hours',
    min: 0,
    max: HOURS_IN_A_MONTH,
    showIf: (_, standing) => standing.anyOpen(),
  },
  {
    id: 'monthlyEarnings',
    type: 'number',
    unit: 'dollars',
    min: 0,
    showIf: (prior, standing) => (prior.workHours ?? 0) > 0 && standing.anyOpen(),
  },
  {
    // OHP counts the income of the household, so a person whose own pay falls short is asked for it.
    id: 'householdMonthlyIncome',
    type: 'number',
    unit: 'dollars',
    min: 0,
    showIf: (_, standing) => standing.open('ohp'),
  },
  { id: 'otherActivities', type: 'multi', showIf: (_, standing) => standing.anyOpen() },
  {
    id: 'workProgramHours',
    type: 'number',
    unit: 'hours',
    min: 0,
    max: HOURS_IN_A_MONTH,
    showIf: (prior, standing) => listed(prior.otherActivities, 'work_program') && standing.anyOpen(),
  },
  {
    id: 'volunteerHours',
    type: 'number',
    unit: 'hours',
    min: 0,
    max: HOURS_IN_A_MONTH,
    showIf: (prior, standing) => listed(prior.otherActivities, 'volunteer') && standing.anyOpen(),
  },
  {
    id: 'otherFacts',
    type: 'multi',
    options: (_, standing) =>
      standing.facts.ohpAdoptsHardshipMonths.value === false
        ? ['seasonal']
        : ['seasonal', 'hospital_stay', 'medical_travel', 'disaster'],
    showIf: (_, standing) => standing.open('ohp'),
  },
  {
    id: 'earningsLast6Months',
    type: 'number',
    unit: 'dollars',
    min: 0,
    showIf: (prior, standing) => listed(prior.otherFacts, 'seasonal') && standing.open('ohp'),
  },
];

export const QUESTION_IDS: readonly QuestionId[] = DEFS.map((def) => def.id);

function optionLabels(strings: CoverageStrings, id: QuestionId): Record<string, string> {
  const copy: { text: string; options?: Record<string, string> } = strings.questions[id];
  return copy.options ?? {};
}

function render(def: QuestionDef, strings: CoverageStrings, optionValues: string[]): Question {
  const copy: { text: string; help?: string } = strings.questions[def.id];
  const question: Question = { id: def.id, type: def.type, text: copy.text };
  if (copy.help) question.help = copy.help;
  if (def.unit) question.unit = def.unit;
  if (def.min !== undefined) question.min = def.min;
  if (def.max !== undefined) question.max = def.max;
  if (def.type !== 'number') {
    const labels = optionLabels(strings, def.id);
    // County names are proper nouns with no entry in the bundle.
    question.options = optionValues.map((value) => ({ value, label: labels[value] ?? value }));
  }
  if (def.type === 'multi') question.noneLabel = strings.noneOfThese;
  return question;
}

function isAnswered(def: QuestionDef, value: unknown, optionValues: string[]): boolean {
  switch (def.type) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) && value >= 0;
    case 'yes_no':
      return typeof value === 'boolean';
    case 'multi':
      return Array.isArray(value);
    case 'single':
      return typeof value === 'string' && optionValues.includes(value);
  }
}

/**
 * Every question the check can ask, in order, with all of its options. Use
 * `questionPath` to learn which ones a given person sees.
 */
export function listQuestions(strings: CoverageStrings = COVERAGE_STRINGS_EN): Question[] {
  return DEFS.map((def) => {
    const values = def.id === 'county' ? [...OREGON_COUNTIES, 'not_sure'] : Object.keys(optionLabels(strings, def.id));
    return render(def, strings, values);
  });
}

/**
 * Walks the questions in order and stops at the first one that is shown but
 * not answered. Whether a question is shown depends only on answers to the
 * questions before it, so changing an early answer cannot leave a stale later
 * answer in play: pass `answers` from the result to `evaluateCoverage`.
 */
export function questionPath(answers: CoverageAnswers, options: QuestionOptions = {}): QuestionPath {
  const facts = options.facts ?? UNCONFIRMED_FACTS;
  const strings = options.strings ?? COVERAGE_STRINGS_EN;
  const prior: Record<string, unknown> = {};
  const answered: Question[] = [];

  for (const def of DEFS) {
    const soFar = prior as CoverageAnswers;
    const standing = standingFor(soFar, facts, options.today);
    if (!def.showIf(soFar, standing)) continue;

    const optionValues = def.options?.(soFar, standing) ?? Object.keys(optionLabels(strings, def.id));
    const question = render(def, strings, optionValues);
    const value: unknown = answers[def.id];
    if (!isAnswered(def, value, optionValues)) {
      return { answered, next: question, answers: soFar };
    }
    // A choice that is no longer offered (it belonged to a program that has
    // since been settled) is dropped rather than carried along.
    prior[def.id] =
      def.type === 'multi' ? (value as string[]).filter((item) => optionValues.includes(item)) : value;
    answered.push(question);
  }

  return { answered, next: null, answers: prior as CoverageAnswers };
}
