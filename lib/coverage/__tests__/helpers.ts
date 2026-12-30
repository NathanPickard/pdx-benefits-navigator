import { evaluateCoverage, type EvaluateOptions } from '../evaluate.js';
import { UNCONFIRMED_FACTS, type UnconfirmedFacts } from '../facts.js';
import type { CoverageAnswers, Ground, ProgramOutcome } from '../types.js';

/** A 30-year-old with no exemptions and no hours: subject to both rules and short. */
export const ADULT: CoverageAnswers = {
  age: 30,
  county: 'Lane',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: false,
  health: [],
  situations: [],
  school: 'none',
  workHours: 0,
  householdMonthlyIncome: 0,
  otherActivities: [],
  otherFacts: [],
};

/** The last day of the year Oregon's county list was published for, and the day after. */
export const LIST_YEAR = '2026-12-29';
export const NEXT_YEAR = '2027-01-02';

/** Every test runs for a fixed day, so a result never depends on when the tests run. */
const ON: EvaluateOptions = { today: LIST_YEAR };

export function ohp(overrides: CoverageAnswers = {}, options?: EvaluateOptions): ProgramOutcome {
  return evaluateCoverage({ ...ADULT, benefits: 'ohp', ...overrides }, { ...ON, ...options }).programs[0];
}

export function snap(overrides: CoverageAnswers = {}, options?: EvaluateOptions): ProgramOutcome {
  return evaluateCoverage({ ...ADULT, benefits: 'snap', ...overrides }, { ...ON, ...options }).programs[0];
}

export function both(overrides: CoverageAnswers = {}, options?: EvaluateOptions) {
  const result = evaluateCoverage({ ...ADULT, benefits: 'both', ...overrides }, { ...ON, ...options });
  return { result, ohp: result.programs[0], snap: result.programs[1] };
}

export function facts(overrides: { [K in keyof UnconfirmedFacts]?: NonNullable<UnconfirmedFacts[K]>['value'] }): UnconfirmedFacts {
  const merged = { ...UNCONFIRMED_FACTS } as Record<string, unknown>;
  for (const [key, value] of Object.entries(overrides)) {
    merged[key] = { ...UNCONFIRMED_FACTS[key as keyof UnconfirmedFacts], value };
  }
  return merged as unknown as UnconfirmedFacts;
}

export function reasonState(outcome: ProgramOutcome, key: string): string | undefined {
  return outcome.reasons.find((reason) => reason.key === key)?.state;
}

export function directGrounds(outcome: ProgramOutcome): Ground[] {
  return outcome.kind === 'exempt' ? outcome.grounds : [];
}

export function directKeys(outcome: ProgramOutcome): string[] {
  return directGrounds(outcome).map((ground) => ground.key);
}

export function possibleKeys(outcome: ProgramOutcome): string[] {
  return outcome.possibleGrounds.map((ground) => ground.key);
}

export function deciderKeys(outcome: ProgramOutcome): string[] {
  return outcome.kind === 'cannot_tell'
    ? outcome.deciders.map((decider) => decider.questionId ?? decider.key)
    : [];
}

export function noteKeys(notes: { key: string }[]): string[] {
  return notes.map((note) => note.key);
}
