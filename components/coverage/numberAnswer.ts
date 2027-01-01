import { fill, type Question } from '@/lib/coverage';

import { COVERAGE_COPY, type CoverageCopy } from './copy';

type NumberErrors = Pick<CoverageCopy['question']['errors'], 'number' | 'separators' | 'whole' | 'range' | 'atLeast'>;

export type NumberAnswer = { ok: true; value: number } | { ok: false; error: string };

/**
 * A comma only between groups of three digits, and a point only before one or
 * two decimals. "37,5" and "1.200" are how some people write 37.5 and 1,200, so
 * they are an error: guessing would be wrong by ten to a thousand times.
 */
const NUMBER = /^(?:(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/;

/**
 * Reads what a person typed into a number question. `errors` is the wording
 * for a number that cannot be read, in the language of the page; English when left out.
 */
export function parseNumber(
  question: Pick<Question, 'unit' | 'min' | 'max'>,
  text: string,
  errors: NumberErrors = COVERAGE_COPY.question.errors
): NumberAnswer {
  const cleaned = text.replace(/[\s$]/g, '');
  const isWholeOnly = question.unit === 'years';
  if (!NUMBER.test(cleaned)) {
    const hasSeparator = /^[\d.,]*[.,][\d.,]*$/.test(cleaned);
    if (!hasSeparator) return { ok: false, error: errors.number };
    return { ok: false, error: isWholeOnly ? errors.whole : errors.separators };
  }
  if (isWholeOnly && cleaned.includes('.')) return { ok: false, error: errors.whole };
  const value = Number(cleaned.replaceAll(',', ''));
  const min = question.min ?? 0;
  const { max } = question;
  if (!Number.isFinite(value) || value < min || (max !== undefined && value > max)) {
    return {
      ok: false,
      error: max === undefined ? fill(errors.atLeast, { min }) : fill(errors.range, { min, max }),
    };
  }
  return { ok: true, value };
}
