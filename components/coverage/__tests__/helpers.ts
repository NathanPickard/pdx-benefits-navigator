import { COVERAGE_STRINGS_EN } from '../../../lib/coverage/index.js';
import type { CoverageBundle } from '../bundles.js';
import { COVERAGE_COPY } from '../copy.js';

/** Marks put around every sentence of the made-up language below. They are not used anywhere in the real wording. */
export const OPEN = '\u27E6';
export const CLOSE = '\u27E7';

/** Fields that are not wording: an address, program ids, a file name, a locale tag. */
const NOT_WORDING = new Set(['path', 'programIds', 'fileName', 'locale']);

function marked<T>(value: T, key = ''): T {
  if (NOT_WORDING.has(key)) return value;
  if (typeof value === 'string') return `${OPEN}${value}${CLOSE}` as T;
  if (Array.isArray(value)) return value.map((item) => marked(item)) as T;
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, marked(item, name)])) as T;
  }
  return value;
}

/**
 * A made-up language for tests: the English bundle with every sentence inside
 * marks, and a locale that writes numbers and dates in another way. Words on
 * the page that are not inside marks did not come from the bundle.
 */
export function markedBundle(language: CoverageBundle['language'] = 'es'): CoverageBundle {
  const strings = { ...marked(COVERAGE_STRINGS_EN), locale: 'de-DE' };
  return { language, locale: strings.locale, strings, copy: marked(COVERAGE_COPY) };
}

/** A string with every marked sentence taken out, however deeply one sits inside another. */
export function withoutMarked(text: string): string {
  let depth = 0;
  let rest = '';
  for (const char of text) {
    if (char === OPEN) depth += 1;
    else if (char === CLOSE) depth -= 1;
    else if (depth === 0) rest += char;
  }
  return rest;
}
