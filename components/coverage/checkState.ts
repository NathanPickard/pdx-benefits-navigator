import { questionPath, type CoverageAnswers, type Question } from '@/lib/coverage';

/**
 * Where a person is in the check, as plain JSON. A host page that reloads its
 * frame (the static preview copy) can hand it back to `CoverageCheck` to carry
 * on from the same screen. It holds the answers to the questions, the screen
 * the person is on, and nothing else: never a name, a case number, an address
 * or anything typed for the papers. The site itself keeps no snapshot at all.
 */
export interface CoverageCheckState {
  version: 1;
  /** False while the first screen, before question 1, is showing. */
  started: boolean;
  /** The answers on the current path. */
  answers: CoverageAnswers;
  /** The question on screen, counted from 0. Equal to the number answered when the result shows. */
  step: number;
  /** True when the result is on screen. */
  resultVisible: boolean;
}

interface Position {
  started: boolean;
  answers: CoverageAnswers;
  /** Index of the question on screen. */
  index: number;
}

/** The snapshot for a moment in the check. Built from the position alone, so nothing else can leak into it. */
export function snapshotState({ started, answers, index }: Position): CoverageCheckState {
  const path = questionPath(answers);
  return {
    version: 1,
    started,
    answers: path.answers,
    step: index,
    resultVisible: started && path.next === null && index >= path.answered.length,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether a stored value is an answer the question's own screen could have produced. */
export function isValidAnswer(question: Question, value: unknown): boolean {
  const allowed = (question.options ?? []).map((option) => option.value);
  switch (question.type) {
    case 'yes_no':
      return typeof value === 'boolean';
    case 'single':
      return typeof value === 'string' && allowed.includes(value);
    case 'multi':
      return (
        Array.isArray(value) &&
        value.every((item) => typeof item === 'string' && allowed.includes(item)) &&
        new Set(value).size === value.length
      );
    case 'number':
      return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= (question.min ?? 0) &&
        (question.max === undefined || value <= question.max) &&
        (question.unit !== 'years' || Number.isInteger(value))
      );
  }
}

export interface RestoredState {
  started: boolean;
  answers: CoverageAnswers;
  /** An earlier question to show, or null for the first unanswered one (or the result). */
  cursor: number | null;
}

/**
 * Reads a snapshot a host kept. The value is not trusted: answers are taken
 * one question at a time along the real path and the reading stops at the
 * first one that is missing or not a possible answer, so a damaged or
 * out-of-date snapshot gives an earlier screen, never a wrong result. Any
 * other field in the value is ignored. Returns null when there is nothing to restore.
 */
export function restoreState(value: unknown): RestoredState | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.answers)) return null;

  const stored = value.answers;
  let answers: CoverageAnswers = {};
  for (;;) {
    const next = questionPath(answers).next;
    if (next === null || !Object.hasOwn(stored, next.id) || !isValidAnswer(next, stored[next.id])) break;
    answers = { ...answers, [next.id]: stored[next.id] };
  }

  const answered = questionPath(answers).answered.length;
  const step = typeof value.step === 'number' && Number.isInteger(value.step) ? value.step : answered;
  return {
    started: value.started === true,
    answers,
    cursor: value.resultVisible !== true && step >= 0 && step < answered ? step : null,
  };
}
