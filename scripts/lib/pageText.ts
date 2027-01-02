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

/** One style of quote mark, and no invisible characters. */
export function plainMarks(text: string): string {
  return text
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

/** Text as one line, so that spacing and quote mark style don't count as a difference. */
function normalize(text: string): string {
  return plainMarks(text).replace(/\s+/g, ' ').trim();
}

/** Scripts and styles are matched too, so a "<!--" inside one doesn't start a comment. */
const COMMENT_OR_CODE = /<(script|style)\b[\s\S]*?<\/\1\s*>|<!--(?:-?>|[\s\S]*?-->)/gi;

/** Repeats until nothing changes, because taking one comment out can leave another. */
function withoutComments(html: string): string {
  let before: string;
  let text = html;
  do {
    before = text;
    text = text.replace(COMMENT_OR_CODE, (whole, codeTag?: string) => (codeTag ? whole : ''));
  } while (text !== before);
  return text;
}

/** A page as one line of text: every tag and run of whitespace is one space. */
export function htmlToText(html: string): string {
  return normalize(plainText(withoutComments(html)));
}

/**
 * Matches the text where it doesn't touch another digit, directly or across a
 * comma or period, so "306" is not found in "1,306", "3060" or "306.50".
 */
function wholeMatch(expected: string): RegExp {
  const escaped = normalize(expected).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!\\d)(?<!\\d[.,])${escaped}(?!\\d)(?![.,]\\d)`);
}

/** The expected pieces of text that are not in the text, ignoring spacing and quote mark style. */
export function missingFrom(text: string, expected: readonly string[]): string[] {
  const page = normalize(text);
  return expected.filter((piece) => !wholeMatch(piece).test(page));
}

export type PageResult =
  | { kind: 'ok' }
  | { kind: 'changed'; missing: string[]; gone?: true }
  | { kind: 'unreachable'; reason: string };

/** The site says the page is gone. New figures often come as a new file, and the old one is removed. */
const GONE_STATUSES: readonly number[] = [404, 410];

/** A 200 page with less text than this is a block page or an empty shell. */
const MIN_PAGE_CHARACTERS = 200;

/**
 * So is one with less text than this and none of its figures. The shortest
 * official page had 613 characters on December 30, 2026.
 */
const MIN_CHARACTERS_WITHOUT_FIGURE = 500;

/** What block pages say. Checked only when every figure is missing. */
const BLOCK_PHRASE =
  /verify(?:ing)? you are (?:a )?human|just a moment|access denied|request unsuccessful|security restriction|activity has exceeded our limits|flagged as potentially automated/i;

/**
 * Whether a page still holds the expected text. A page that is gone counts as
 * changed; one that could not be read never does.
 */
export function classifyPage(
  page: { status: number; text: string } | { error: string },
  expected: readonly string[],
): PageResult {
  if ('error' in page) return { kind: 'unreachable', reason: page.error };
  if (GONE_STATUSES.includes(page.status)) return { kind: 'changed', missing: [...expected], gone: true };
  if (page.status < 200 || page.status > 299)
    return { kind: 'unreachable', reason: `the site answered with status ${page.status}` };
  const { length } = normalize(page.text);
  if (length < MIN_PAGE_CHARACTERS)
    return { kind: 'unreachable', reason: `only ${length} characters of text` };
  const missing = missingFrom(page.text, expected);
  if (!missing.length) return { kind: 'ok' };
  // A page that shows any of its figures is the real page.
  if (missing.length < expected.length) return { kind: 'changed', missing };
  if (length < MIN_CHARACTERS_WITHOUT_FIGURE)
    return { kind: 'unreachable', reason: `only ${length} characters of text, without the expected text` };
  const [blockPhrase] = BLOCK_PHRASE.exec(page.text) ?? [];
  if (blockPhrase) return { kind: 'unreachable', reason: `looks like a block page: "${blockPhrase}"` };
  return { kind: 'changed', missing };
}
