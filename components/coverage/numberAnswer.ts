import { fill, type Question } from '@/lib/coverage';

import { COVERAGE_COPY } from './copy';

const copy = COVERAGE_COPY.question;

export type NumberAnswer = { ok: true; value: number } | { ok: false; error: string };

/**
 * A comma only between groups of three digits, and a point only before one or
 * two decimals. "37,5" and "1.200" are how some people write 37.5 and 1,200, so
 * they are an error: guessing would be wrong by ten to a thousand times.
 */
const NUMBER = /^(?:(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/;

/** Reads what a person typed into a number question. */
export function parseNumber(question: Pick<Question, 'unit' | 'min' | 'max'>, text: string): NumberAnswer {
  const cleaned = text.replace(/[\s$]/g, '');
  const isWholeOnly = question.unit === 'years';
  if (!NUMBER.test(cleaned)) {
    const hasSeparator = /^[\d.,]*[.,][\d.,]*$/.test(cleaned);
    if (!hasSeparator) return { ok: false, error: copy.errors.number };
    return { ok: false, error: isWholeOnly ? copy.errors.whole : copy.errors.separators };
  }
  if (isWholeOnly && cleaned.includes('.')) return { ok: false, error: copy.errors.whole };
  const value = Number(cleaned.replaceAll(',', ''));
  const min = question.min ?? 0;
  const { max } = question;
  if (!Number.isFinite(value) || value < min || (max !== undefined && value > max)) {
    return {
      ok: false,
      error: max === undefined ? fill(copy.errors.atLeast, { min }) : fill(copy.errors.range, { min, max }),
    };
  }
  return { ok: true, value };
}
