/** Reads an official page as text, and checks it for the text a source record expects. */

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  shy: '\u00AD',
  sect: '\u00A7',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201C',
  rdquo: '\u201D',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body: string) => {
    if (body[0] === '#') {
      const code = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? whole;
  });
}

/** A saved page as plain text: scripts, styles, tags, page-break marks and entities removed. */
export function plainText(raw: string): string {
  const withoutCode = raw.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  const withoutTags = withoutCode.replace(/<[^>]*>/g, ' ');
  // Statutes at Large page markers in the public-law text, such as "[[Page 139 STAT. 82]]".
  const withoutPageMarks = decodeEntities(withoutTags).replace(/\[\[Page [^\]]*\]\]/g, ' ');
  return withoutPageMarks.replace(/\u00A0/g, ' ');
}

function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** A page as one line of text: every tag and run of whitespace is one space. */
export function htmlToText(html: string): string {
  return collapseSpaces(plainText(html));
}

/**
 * Matches the text where it doesn't touch another digit, directly or across a
 * comma or period, so "306" is not found in "1,306", "3060" or "306.50".
 */
function wholeMatch(expected: string): RegExp {
  const escaped = collapseSpaces(expected).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!\\d)(?<!\\d[.,])${escaped}(?!\\d)(?![.,]\\d)`);
}

/** The expected pieces of text that are not in the text, ignoring differences in spacing. */
export function missingFrom(text: string, expected: readonly string[]): string[] {
  const page = collapseSpaces(text);
  return expected.filter((piece) => !wholeMatch(piece).test(page));
}

export type PageResult =
  | { kind: 'ok' }
  | { kind: 'changed'; missing: string[] }
  | { kind: 'unreachable'; reason: string };

/** A 200 page with less text than this is a block page or an empty shell. */
const MIN_PAGE_CHARACTERS = 200;

/** Whether a page still holds the expected text. A page nobody could read is never "changed". */
export function classifyPage(
  page: { status: number; text: string } | { error: string },
  expected: readonly string[],
): PageResult {
  if ('error' in page) return { kind: 'unreachable', reason: page.error };
  if (page.status < 200 || page.status > 299)
    return { kind: 'unreachable', reason: `the site answered with status ${page.status}` };
  const { length } = collapseSpaces(page.text);
  if (length < MIN_PAGE_CHARACTERS)
    return { kind: 'unreachable', reason: `only ${length} characters of text` };
  const missing = missingFrom(page.text, expected);
  return missing.length ? { kind: 'changed', missing } : { kind: 'ok' };
}
