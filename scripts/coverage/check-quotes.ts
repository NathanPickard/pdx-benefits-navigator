/**
 * Checks that every law quote marked as verified in `lib/coverage/rules.ts`
 * appears word for word in a downloaded copy of the official text, and the
 * same for the Oregon page quotes behind `UNCONFIRMED_FACTS` and `OREGON_WORDING`.
 *
 * Run: npx tsx scripts/coverage/check-quotes.ts <folder of downloaded sources>
 *
 * The folder holds the pages as saved from the official sites (.htm, .html,
 * .xml, .txt). A .pdf is read through a .txt file of the same name when one
 * is there, or through `pdftotext` when it is installed; otherwise it is
 * skipped. Nothing in the folder is executed.
 *
 * A quote matches when its characters appear in one file, in order. Tags,
 * character entities and line breaks are taken out of both sides first. A
 * quote may leave words out with "…"; each piece must then appear in the same
 * file, in the order written. Exits 1 if any checked quote is not found.
 *
 * `scripts/watch-sources.ts` uses the same quote list and the same matching
 * against the live pages.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { OREGON_WORDING, UNCONFIRMED_FACTS, type FactSource } from '../../lib/coverage/facts';
import { RULES, RULE_IDS } from '../../lib/coverage/rules';

const TEXT_EXTENSIONS = new Set(['.htm', '.html', '.xml', '.txt']);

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

/** The characters of a text that have to match: no whitespace, no invisible marks, one style of quote mark. */
export function comparable(text: string): string {
  return text
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, '');
}

/** A saved page as plain text: scripts, styles, tags, page-break marks and entities removed. */
export function plainText(raw: string): string {
  const withoutCode = raw.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  const withoutTags = withoutCode.replace(/<[^>]*>/g, ' ');
  // Statutes at Large page markers in the public-law text, such as "[[Page 139 STAT. 82]]".
  const withoutPageMarks = decodeEntities(withoutTags).replace(/\[\[Page [^\]]*\]\]/g, ' ');
  return withoutPageMarks.replace(/\u00A0/g, ' ');
}

/** The pieces of a quote, split where it leaves words out. */
export function quotePieces(quote: string): string[] {
  return quote
    .split(/\u2026|\.\.\./)
    .map((piece) => comparable(piece))
    .filter((piece) => piece.length > 0);
}

/** True when every piece appears in the text, each one after the piece before it. */
export function containsInOrder(haystack: string, pieces: string[]): boolean {
  let from = 0;
  for (const piece of pieces) {
    const at = haystack.indexOf(piece, from);
    if (at === -1) return false;
    from = at + piece.length;
  }
  return pieces.length > 0;
}

interface SourceFile {
  name: string;
  text: string;
}

function readPdf(file: string): string | null {
  const sibling = file.replace(/\.pdf$/i, '.txt');
  if (fs.existsSync(sibling)) return fs.readFileSync(sibling, 'utf8');
  try {
    return execFileSync('pdftotext', ['-q', file, '-'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  } catch {
    return null;
  }
}

function loadSources(folder: string): { files: SourceFile[]; skipped: string[] } {
  const files: SourceFile[] = [];
  const skipped: string[] = [];
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(folder, entry.name);
    const extension = path.extname(entry.name).toLowerCase();
    if (TEXT_EXTENSIONS.has(extension)) {
      files.push({ name: entry.name, text: comparable(plainText(fs.readFileSync(file, 'utf8'))) });
    } else if (extension === '.pdf') {
      const text = readPdf(file);
      // A word broken over a line end in a PDF keeps its hyphen in the text; take those out.
      if (text === null) skipped.push(entry.name);
      else files.push({ name: entry.name, text: comparable(pdfText(text)) });
    }
  }
  return { files, skipped };
}

/** A PDF's text as `pdftotext` gives it, with words broken over a line end joined up again. */
export function pdfText(raw: string): string {
  return raw.replace(/-\n/g, '');
}

/** One quote to look for, and the official page it says it was copied from. */
export interface QuoteToCheck {
  /** The rule id, or the fact's name (`wording.<name>` for Oregon wording). */
  name: string;
  quote: string;
  /** The page the quote cites. */
  url: string;
  /** Shown beside a quote that is not found: the citation for a rule, the page for a fact. */
  cite: string;
  /** The file a person edits when the page no longer says this. */
  file: 'lib/coverage/rules.ts' | 'lib/coverage/facts.ts';
}

/**
 * Every quote that is checked: the rules marked verified, then the Oregon page
 * quotes behind `UNCONFIRMED_FACTS` and `OREGON_WORDING`. Rules not marked
 * verified are listed apart and never checked.
 */
export function collectQuotes(): { rules: QuoteToCheck[]; facts: QuoteToCheck[]; unverified: string[] } {
  const rules: QuoteToCheck[] = [];
  const unverified: string[] = [];
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    if (!rule.verified) unverified.push(id);
    else rules.push({ name: id, quote: rule.quote, url: rule.url, cite: rule.citation, file: 'lib/coverage/rules.ts' });
  }
  const sourcesByName: [string, readonly FactSource[]][] = [
    ...Object.entries(UNCONFIRMED_FACTS).map(
      ([name, fact]): [string, readonly FactSource[]] => [name, (fact as { sources?: readonly FactSource[] }).sources ?? []]
    ),
    ...Object.entries(OREGON_WORDING).map(([name, sources]): [string, readonly FactSource[]] => [`wording.${name}`, sources]),
  ];
  const facts = sourcesByName.flatMap(([name, sources]) =>
    sources.map((source): QuoteToCheck => ({ name, quote: source.quote, url: source.url, cite: source.url, file: 'lib/coverage/facts.ts' }))
  );
  return { rules, facts, unverified };
}

/** True when the quote is in the text. The text must already be through `comparable`. */
export function quoteIsIn(comparableText: string, quote: string): boolean {
  return containsInOrder(comparableText, quotePieces(quote));
}

function findQuote(quote: string, files: SourceFile[]): string | null {
  return files.find((file) => quoteIsIn(file.text, quote))?.name ?? null;
}

function main(): void {
  const folder = process.argv[2];
  if (!folder || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
    console.error('Usage: npx tsx scripts/coverage/check-quotes.ts <folder of downloaded sources>');
    process.exit(2);
  }
  const { files, skipped } = loadSources(folder);
  console.log(`Read ${files.length} source files from ${folder}.`);
  for (const name of skipped) console.log(`  skipped ${name}: no text copy and pdftotext is not installed`);

  const { rules, facts, unverified } = collectQuotes();
  let failed = 0;
  let found = 0;
  const report = (check: QuoteToCheck): void => {
    const where = findQuote(check.quote, files);
    if (where === null) {
      failed += 1;
      console.log(`  NOT FOUND  ${check.name}  (${check.cite})`);
    } else {
      found += 1;
      console.log(`  found      ${check.name}  in ${where}`);
    }
  };

  console.log('\nRules');
  rules.forEach(report);
  for (const id of unverified) console.log(`  unverified ${id}  (not checked)`);

  console.log('\nOregon facts');
  facts.forEach(report);

  console.log(`\n${found} quotes found, ${failed} not found, ${unverified.length} rules not marked verified.`);
  process.exit(failed === 0 ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) main();
