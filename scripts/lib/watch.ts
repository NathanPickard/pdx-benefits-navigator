/**
 * The source watcher's logic: what to look for on each official page, how a
 * fetched page is judged, and the report a maintainer reads. Nothing here
 * touches the network or the disk; the fetch and `pdftotext` are passed in.
 *
 * The watcher only reports. A person reads the page before any data or rule
 * is edited (adr/0004).
 */
import { comparable, pdfText, plainText, quotePieces, type QuoteToCheck } from '../coverage/check-quotes';
import type { SourceRecord } from './sources';

// ---------------------------------------------------------------------------
// What is watched
// ---------------------------------------------------------------------------

/** One thing the site relies on and the page it was read from. */
export interface WatchItem {
  /** `program`: a record in data/sources.json. `quote`: a coverage-check quote. */
  kind: 'program' | 'quote';
  /** The source record id, the rule id, or the fact's name. */
  id: string;
  /** The page a person opens. */
  url: string;
  /** What rests on it: the `covers` list, or the citation. */
  covers: string;
  /** Text that must be on the page. A quote may leave words out with "…". */
  expect: string[];
  /** False for a record a person checks by hand; its page is not fetched. */
  fetched: boolean;
  /** First day the figure may be wrong; null when none is published. */
  changesOn: string | null;
  /** The files a person edits after reading the page. */
  files: string[];
}

export const PROGRAM_FILES = ['data/programs.seed.json', 'data/sources.json'];

export function programItem(record: SourceRecord): WatchItem {
  return {
    kind: 'program',
    id: record.id,
    url: record.url,
    covers: record.covers.join(', '),
    expect: record.expect,
    fetched: record.check === 'auto',
    changesOn: record.changes_on,
    files: PROGRAM_FILES,
  };
}

export function quoteItem(check: QuoteToCheck): WatchItem {
  return {
    kind: 'quote',
    id: check.name,
    url: check.url,
    covers: check.cite === check.url ? 'Oregon page wording' : check.cite,
    expect: [check.quote],
    fetched: true,
    changesOn: null,
    files: [check.file],
  };
}

/** Keeps the items whose id, page address or host contains the text. No text keeps them all. */
export function onlyMatching(items: readonly WatchItem[], only: string | undefined): WatchItem[] {
  if (!only) return [...items];
  const wanted = only.toLowerCase();
  return items.filter((item) => item.id.toLowerCase().includes(wanted) || item.url.toLowerCase().includes(wanted));
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/** Today's date in Oregon, as YYYY-MM-DD. */
export function oregonToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True from the `changes_on` day itself. Both are ISO dates, so they compare as text. */
export function isDue(changesOn: string | null, today: string): boolean {
  return changesOn !== null && changesOn <= today;
}

// ---------------------------------------------------------------------------
// Which address returns the text
// ---------------------------------------------------------------------------

/** The date each CFR title is current to, by title number, from eCFR's list of titles. */
export type EcfrDates = Readonly<Record<string, string>>;

export const ECFR_TITLES_ADDRESS = 'https://www.ecfr.gov/api/versioner/v1/titles.json';

/** Reads eCFR's list of titles. Anything unexpected gives an empty list. */
export function ecfrDates(titlesJson: string): EcfrDates {
  try {
    const parsed = JSON.parse(titlesJson) as { titles?: { number?: unknown; up_to_date_as_of?: unknown }[] };
    return Object.fromEntries(
      (parsed.titles ?? [])
        .filter((t) => typeof t.number === 'number' && typeof t.up_to_date_as_of === 'string')
        .map((t) => [String(t.number), t.up_to_date_as_of as string])
    );
  } catch {
    return {};
  }
}

/** The title, part and (when named) subpart or section of an eCFR reading page, or null for any other page. */
export function ecfrPlace(url: string): { title: string; part: string; subpart?: string; section?: string } | null {
  const { hostname, pathname } = new URL(url);
  if (hostname !== 'www.ecfr.gov') return null;
  const segments = pathname.split('/').filter(Boolean);
  if (segments[0] !== 'current') return null;
  const named = (name: string): string | undefined =>
    segments.find((segment) => segment.startsWith(`${name}-`))?.slice(name.length + 1);
  const title = named('title');
  const section = named('section');
  // A section number starts with its part: 273.24 is in part 273.
  const part = named('part') ?? section?.split('.')[0];
  if (!title || !part) return null;
  const subpart = section ? undefined : named('subpart');
  return { title, part, ...(subpart ? { subpart } : {}), ...(section ? { section } : {}) };
}

export type ReadAddress = { address: string } | { problem: string };

/**
 * The address to fetch for a page. Most pages are fetched as they are.
 * An eCFR reading page sends a plain fetch to a "request access" page, so its
 * text is read from eCFR's own versioner API, which wants the date the title
 * is current to. Pages on uscode.house.gov and www.govinfo.gov return their
 * text to a plain fetch and need no other address.
 */
export function readAddress(url: string, dates: EcfrDates): ReadAddress {
  const place = ecfrPlace(url);
  if (place === null) return { address: url };
  const date = dates[place.title];
  if (!date) return { problem: `eCFR did not say which date title ${place.title} is current to` };
  const query = new URLSearchParams({ part: place.part });
  if (place.subpart) query.set('subpart', place.subpart);
  if (place.section) query.set('section', place.section);
  return { address: `https://www.ecfr.gov/api/versioner/v1/full/${date}/title-${place.title}.xml?${query}` };
}

// ---------------------------------------------------------------------------
// Reading a fetched page
// ---------------------------------------------------------------------------

/** What a fetch came back with, before anything is made of it. */
export type RawPage =
  | { status: number; contentType: string; body: Buffer; finalUrl: string }
  | { error: string };

/** Turns a PDF into text, or returns null when no tool for that is installed. */
export type PdfToText = (pdf: Buffer) => Promise<string | null>;

/** A page as text, or the reason it could not be read. */
export type ReadPage = { text: string } | { unreachable: string };

/** Below this many characters a page is an error stub or an empty shell, not the page. */
export const MIN_PAGE_CHARACTERS = 300;

/** Words that mark a "prove you are not a robot" page. Looked for on short pages only. */
const CHALLENGE_MARKS = [
  /just a moment/i,
  /attention required/i,
  /access denied/i,
  /request unsuccessful/i,
  /verify(ing)? (that )?you are (a )?human/i,
  /enable javascript and cookies/i,
  /are you a robot/i,
  /captcha/i,
  /programmatic access to these sites is limited/i,
  /request access/i,
];
const CHALLENGE_MAX_CHARACTERS = 3000;

const TEXT_TYPES = /^(text\/|application\/(xhtml\+xml|xml|json)\b)/i;

function isPdf(contentType: string, body: Buffer): boolean {
  return /application\/pdf/i.test(contentType) || body.subarray(0, 5).toString('latin1') === '%PDF-';
}

function decode(body: Buffer, contentType: string): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(charset).decode(body);
  } catch {
    return new TextDecoder('utf-8').decode(body);
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Makes plain text of a fetched page. Anything that is not the page itself
 * (an error, a robot check, an empty shell, a file that cannot be read as
 * text) comes back as unreachable with the reason, so it is never taken for a
 * page whose wording changed.
 */
export async function readPage(raw: RawPage, pdfToText: PdfToText): Promise<ReadPage> {
  if ('error' in raw) return { unreachable: raw.error };
  if (raw.status !== 200) return { unreachable: `HTTP ${raw.status}` };
  if (hostOf(raw.finalUrl).startsWith('unblock.')) return { unreachable: 'sent to a robot check page' };

  let text: string;
  if (isPdf(raw.contentType, raw.body)) {
    const fromPdf = await pdfToText(raw.body);
    if (fromPdf === null) return { unreachable: 'a PDF, and pdftotext is not installed' };
    text = pdfText(fromPdf);
  } else if (raw.contentType !== '' && !TEXT_TYPES.test(raw.contentType)) {
    return { unreachable: `not a page of text (${raw.contentType.split(';')[0]})` };
  } else {
    text = plainText(decode(raw.body, raw.contentType));
  }

  const readable = text.replace(/\s+/g, ' ').trim();
  if (readable.length < MIN_PAGE_CHARACTERS) {
    return { unreachable: `almost no text on the page (${readable.length} characters)` };
  }
  if (readable.length < CHALLENGE_MAX_CHARACTERS && CHALLENGE_MARKS.some((mark) => mark.test(readable))) {
    return { unreachable: 'a robot check page, not the page itself' };
  }
  return { text };
}

// ---------------------------------------------------------------------------
// Judging a page
// ---------------------------------------------------------------------------

/** Expected text that is not on the page, and the page text nearest to it. */
export interface Missing {
  text: string;
  /** What the page says where the expected text stops matching; null when nothing close was found. */
  near: string | null;
}

/** A page's readable text, and for each character that `comparable` keeps, where it sits in that text. */
interface Squeezed {
  readable: string;
  compact: string;
  at: number[];
}

function squeeze(text: string): Squeezed {
  const readable = text.replace(/\s+/g, ' ').trim();
  const kept: string[] = [];
  const at: number[] = [];
  for (let i = 0; i < readable.length; i += 1) {
    const char = comparable(readable[i]);
    if (char !== '') {
      kept.push(char);
      at.push(i);
    }
  }
  return { readable, compact: kept.join(''), at };
}

/** How many leading characters of `piece` appear together in the text at or after `from`, and where. */
function longestStart(compact: string, piece: string, from: number): { length: number; index: number } {
  let low = 0;
  let high = piece.length;
  let index = -1;
  // If a start of some length is in the text, every shorter start is too, so halving finds the longest.
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const found = compact.indexOf(piece.slice(0, middle), from);
    if (found === -1) high = middle - 1;
    else {
      low = middle;
      index = found;
    }
  }
  return { length: low, index };
}

const NEAR_BEFORE = 80;
const NEAR_AFTER = 220;
/** A shorter shared start than this is chance ("$1", "The"), not the same passage. */
const NEAR_MIN_SHARED = 6;

const reversed = (text: string): string => [...text].reverse().join('');

/** The same for the trailing characters of `piece`: "9 percent of" misses where "17 percent of" is. */
function longestEnd(compact: string, piece: string): { length: number; index: number } {
  const found = longestStart(reversed(compact), reversed(piece), 0);
  return { length: found.length, index: found.index === -1 ? -1 : compact.length - found.index - found.length };
}

function around(page: Squeezed, compactIndex: number): string {
  const middle = page.at[compactIndex];
  const start = Math.max(0, middle - NEAR_BEFORE);
  const end = Math.min(page.readable.length, middle + NEAR_AFTER);
  return `${start > 0 ? '\u2026' : ''}${page.readable.slice(start, end).trim()}${end < page.readable.length ? '\u2026' : ''}`;
}

/**
 * The page text where the expected words stop matching: after the longest
 * start of the piece that is on the page, or before its longest end.
 */
function nearText(page: Squeezed, piece: string, from: number): string | null {
  let start = longestStart(page.compact, piece, from);
  if (start.length < NEAR_MIN_SHARED && from > 0) start = longestStart(page.compact, piece, 0);
  const end = longestEnd(page.compact, piece);
  if (Math.max(start.length, end.length) < NEAR_MIN_SHARED) return null;
  // The first character that differs is the one after the shared start, or the one before the shared end.
  return start.length >= end.length ? around(page, start.index + start.length - 1) : around(page, end.index);
}

/** The first piece that is not in the text after the pieces before it, or null when all are there. */
function firstMissingPiece(compact: string, pieces: string[]): { piece: string; from: number } | null {
  let from = 0;
  for (const piece of pieces) {
    const found = compact.indexOf(piece, from);
    if (found === -1) return { piece, from };
    from = found + piece.length;
  }
  return null;
}

/**
 * The expected texts that are not on the page. Each is compared the way
 * check-quotes compares: whitespace and invisible marks ignored, one style of
 * quote mark, and the pieces of a "…" quote in order.
 */
export function missingFrom(pageText: string, expect: readonly string[]): Missing[] {
  const compact = comparable(pageText);
  let page: Squeezed | null = null;
  const missing: Missing[] = [];
  for (const text of expect) {
    const pieces = quotePieces(text);
    const gap = pieces.length === 0 ? { piece: '', from: 0 } : firstMissingPiece(compact, pieces);
    if (gap === null) continue;
    page ??= squeeze(pageText);
    missing.push({ text, near: gap.piece === '' ? null : nearText(page, gap.piece, gap.from) });
  }
  return missing;
}

export type Outcome = 'ok' | 'changed' | 'unreachable';

export interface ItemResult {
  item: WatchItem;
  outcome: Outcome;
  missing: Missing[];
}

export interface PageResult {
  url: string;
  outcome: Outcome;
  /** Why the page could not be read. Set only when unreachable. */
  reason?: string;
  items: ItemResult[];
}

/** Judges every item that rests on one page. An unreachable page makes each of them unreachable, never changed. */
export function judgePage(url: string, page: ReadPage, items: readonly WatchItem[]): PageResult {
  if ('unreachable' in page) {
    return {
      url,
      outcome: 'unreachable',
      reason: page.unreachable,
      items: items.map((item) => ({ item, outcome: 'unreachable', missing: [] })),
    };
  }
  const results = items.map((item): ItemResult => {
    const missing = missingFrom(page.text, item.expect);
    return { item, outcome: missing.length === 0 ? 'ok' : 'changed', missing };
  });
  return { url, outcome: results.some((r) => r.outcome === 'changed') ? 'changed' : 'ok', items: results };
}

// ---------------------------------------------------------------------------
// Fetching each page once
// ---------------------------------------------------------------------------

/** The fetched items grouped by page, in first-seen order. Hand-checked records are left out. */
export function byPage(items: readonly WatchItem[]): Map<string, WatchItem[]> {
  const pages = new Map<string, WatchItem[]>();
  for (const item of items) {
    if (!item.fetched) continue;
    const list = pages.get(item.url);
    if (list) list.push(item);
    else pages.set(item.url, [item]);
  }
  return pages;
}

export interface FetchLimits {
  /** How many hosts are asked at the same time. */
  hosts: number;
}

/**
 * Fetches each address once: one request at a time per host, and a few hosts
 * at a time. Returns the result for every address.
 */
export async function fetchEachOnce<T>(
  addresses: readonly string[],
  fetchOne: (address: string) => Promise<T>,
  limits: FetchLimits = { hosts: 4 }
): Promise<Map<string, T>> {
  const queues = new Map<string, string[]>();
  for (const address of new Set(addresses)) {
    const host = hostOf(address);
    const queue = queues.get(host);
    if (queue) queue.push(address);
    else queues.set(host, [address]);
  }
  const waiting = [...queues.values()];
  const results = new Map<string, T>();
  const worker = async (): Promise<void> => {
    for (let queue = waiting.shift(); queue !== undefined; queue = waiting.shift()) {
      for (const address of queue) results.set(address, await fetchOne(address));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, limits.hosts) }, worker));
  return results;
}

export interface WatchRun {
  /** The Oregon date the run counts as today. */
  today: string;
  pages: PageResult[];
  /** Every record on or past its `changes_on`, fetched or not. */
  due: WatchItem[];
}

export interface WatchTools {
  fetchPage: (address: string) => Promise<RawPage>;
  pdfToText: PdfToText;
  today: string;
}

/** Runs the whole check over the items with the given tools. */
export async function watch(items: readonly WatchItem[], tools: WatchTools): Promise<WatchRun> {
  const pages = byPage(items);
  const urls = [...pages.keys()];

  let dates: EcfrDates = {};
  if (urls.some((url) => ecfrPlace(url) !== null)) {
    const titles = await tools.fetchPage(ECFR_TITLES_ADDRESS);
    if (!('error' in titles) && titles.status === 200) dates = ecfrDates(titles.body.toString('utf8'));
  }

  const addresses = new Map(urls.map((url) => [url, readAddress(url, dates)]));
  const fetched = await fetchEachOnce(
    [...addresses.values()].flatMap((a) => ('address' in a ? [a.address] : [])),
    tools.fetchPage
  );

  const results: PageResult[] = [];
  for (const [url, pageItems] of pages) {
    const address = addresses.get(url) as ReadAddress;
    const page: ReadPage =
      'problem' in address
        ? { unreachable: address.problem }
        : await readPage(fetched.get(address.address) as RawPage, tools.pdfToText);
    results.push(judgePage(url, page, pageItems));
  }
  return { today: tools.today, pages: results, due: items.filter((item) => isDue(item.changesOn, tools.today)) };
}

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

export interface Counts {
  ok: number;
  changed: number;
  unreachable: number;
  due: number;
  pages: number;
}

export function countsOf(run: WatchRun): Counts {
  const items = run.pages.flatMap((page) => page.items);
  const count = (outcome: Outcome): number => items.filter((r) => r.outcome === outcome).length;
  return {
    ok: count('ok'),
    changed: count('changed'),
    unreachable: count('unreachable'),
    due: run.due.length,
    pages: run.pages.length,
  };
}

/** One line: how many checks ended each way. */
export function summaryLine(run: WatchRun): string {
  const c = countsOf(run);
  const checks = c.ok + c.changed + c.unreachable;
  return (
    `${checks} checks on ${c.pages} pages: ${c.ok} ok, ${c.changed} changed, ` +
    `${c.unreachable} could not be read. ${c.due} due for a re-read.`
  );
}

/** 1 when a person has something to read (a change, or a date that has come); 0 otherwise. Unreadable pages alone are 0. */
export function exitCode(run: WatchRun): 0 | 1 {
  const c = countsOf(run);
  return c.changed > 0 || c.due > 0 ? 1 : 0;
}

/** Text safe to put inside a Markdown quote block or list line: one line, no code fences. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/`/g, "'").trim();
}

/** Keeps a long quote readable in the report: its start and its end. */
function shortened(text: string, max = 400): string {
  const line = oneLine(text);
  return line.length <= max ? line : `${line.slice(0, max - 120)} [...] ${line.slice(-100)}`;
}

function changedSection(run: WatchRun): string[] {
  const pages = run.pages.filter((page) => page.outcome === 'changed');
  if (pages.length === 0) return [];
  const lines = [
    '## Changed',
    '',
    'These pages were read, and text the site relies on is no longer there. Read the page before editing anything: ' +
      'the watcher only compares text, and a person decides what the change means ' +
      '(`adr/0004-seed-is-the-only-source.md`).',
    '',
  ];
  for (const page of pages) {
    lines.push(`### ${page.url}`, '');
    for (const result of page.items.filter((r) => r.outcome === 'changed')) {
      const what = result.item.kind === 'program' ? 'Source record' : 'Coverage-check quote';
      lines.push(`- ${what} \`${result.item.id}\` (${oneLine(result.item.covers)})`);
      for (const missing of result.missing) {
        lines.push(`  - Not found: \`${shortened(missing.text)}\``);
        lines.push(
          missing.near === null
            ? '  - Nothing close to it was found on the page.'
            : `  - The page now reads: \`${oneLine(missing.near)}\``
        );
      }
      lines.push(`  - Edit after reading the page: ${result.item.files.map((file) => `\`${file}\``).join(' and ')}`);
    }
    const fine = page.items.filter((r) => r.outcome === 'ok').length;
    if (fine > 0) lines.push(`- ${fine} other ${fine === 1 ? 'check on this page still matches' : 'checks on this page still match'}.`);
    lines.push('');
  }
  return lines;
}

function dueSection(run: WatchRun): string[] {
  if (run.due.length === 0) return [];
  const byDate = [...run.due].sort((a, b) => (a.changesOn ?? '').localeCompare(b.changesOn ?? '') || a.id.localeCompare(b.id));
  return [
    '## Due for a re-read',
    '',
    `Each record below gave a date its figures may change, and that date has come (today is ${run.today} in Oregon). ` +
      'Read the page, then update the seed if needed and the record\u2019s `checked_on` and `changes_on` in `data/sources.json`.',
    '',
    '| Record | May change from | Covers | Page |',
    '|---|---|---|---|',
    ...byDate.map((item) => `| \`${item.id}\` | ${item.changesOn} | ${oneLine(item.covers).replace(/\|/g, '/')} | ${item.url} |`),
    '',
  ];
}

function unreachableSection(run: WatchRun): string[] {
  const pages = run.pages.filter((page) => page.outcome === 'unreachable');
  if (pages.length === 0) return [];
  const checks = pages.reduce((sum, page) => sum + page.items.length, 0);
  return [
    '<details>',
    `<summary>Could not be read: ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, ${checks} ${checks === 1 ? 'check' : 'checks'}</summary>`,
    '',
    'Nothing is known about these pages from this run. They are not counted as changed.',
    '',
    '| Page | Reason | Checks |',
    '|---|---|---|',
    ...pages.map((page) => `| ${page.url} | ${oneLine(page.reason ?? '').replace(/\|/g, '/')} | ${page.items.length} |`),
    '',
    '</details>',
    '',
  ];
}

/** The Markdown a maintainer reads in the job summary or the issue. */
export function buildReport(run: WatchRun): string {
  const sections = [...changedSection(run), ...dueSection(run), ...unreachableSection(run)];
  const lines = [`**${summaryLine(run)}**`, ''];
  if (exitCode(run) === 0) lines.push('Nothing to do: every page that could be read still says what the site relies on.', '');
  return [...lines, ...sections].join('\n').trimEnd() + '\n';
}

/** GitHub refuses an issue body over 65,536 characters. */
export const ISSUE_LIMIT = 60_000;

/** Cuts a report that is too long for an issue and says so. */
export function fitForIssue(report: string, limit = ISSUE_LIMIT): string {
  if (report.length <= limit) return report;
  const cut = report.slice(0, limit);
  return `${cut.slice(0, cut.lastIndexOf('\n'))}\n\nThe report was cut here because it is too long for an issue. Run \`npm run watch:sources\` for all of it.\n`;
}
