/**
 * Re-reads the official pages the site's facts rest on and says what changed.
 *
 *   - Every record in data/sources.json marked `check: "auto"`: is each
 *     `expect` text still on the page?
 *   - Every record with a `changes_on` date that has come (Oregon time).
 *   - Every coverage-check quote that scripts/coverage/check-quotes.ts checks:
 *     is it still on the page it cites, word for word?
 *
 * Run: npm run watch:sources -- [--only <text>] [--report <file>] [--json <file>] [--today YYYY-MM-DD]
 *
 *   --only    check only the items whose id, page address or host contains the text
 *   --report  write the Markdown report to a file
 *   --json    write the full result to a file
 *   --today   the date to count as today (for tests)
 *
 * Exits 0 when nothing changed and nothing is due, 1 when something did or
 * is, 2 when the watcher itself failed. A page that cannot be read is listed
 * and does not fail the run. The watcher never edits data or rules (adr/0004),
 * calls no model and needs no key.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { collectQuotes } from './coverage/check-quotes';
import { SourceRecords } from './lib/sources';
import {
  buildReport,
  exitCode,
  fitForIssue,
  onlyMatching,
  oregonToday,
  programItem,
  quoteItem,
  summaryLine,
  watch,
  type RawPage,
  type WatchItem,
} from './lib/watch';

const SOURCES_PATH = path.join(process.cwd(), 'data', 'sources.json');

const TIMEOUT_MS = 30_000;
/** Waits before the second and third try. */
const RETRY_WAITS_MS = [2_000, 6_000];
const MAX_BYTES = 64 * 1024 * 1024;

/** What an ordinary desktop browser sends. It names no project and no person. */
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The innermost reason of a failed fetch, which is where Node puts the useful words. */
function reasonOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (error.name === 'TimeoutError') return `no answer in ${TIMEOUT_MS / 1000} seconds`;
  let inner: Error = error;
  while (inner.cause instanceof Error) inner = inner.cause;
  const code = (inner as NodeJS.ErrnoException).code;
  // A system error's code (ENOTFOUND, ECONNRESET) says it best; otherwise the message.
  return typeof code === 'string' && /^E[A-Z]+$/.test(code) ? code : inner.message || error.message;
}

async function fetchOnce(address: string): Promise<RawPage> {
  const response = await fetch(address, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length > MAX_BYTES) return { error: 'the page is too large to read' };
  return {
    status: response.status,
    contentType: response.headers.get('content-type') ?? '',
    body,
    finalUrl: response.url || address,
  };
}

/** Fetches a page, trying again after a network failure, a 429 or a server error. */
async function fetchPage(address: string): Promise<RawPage> {
  let last: RawPage = { error: 'not tried' };
  for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt += 1) {
    if (attempt > 0) await sleep(RETRY_WAITS_MS[attempt - 1]);
    try {
      last = await fetchOnce(address);
      if (!('status' in last) || (last.status !== 429 && last.status < 500)) return last;
    } catch (error) {
      last = { error: reasonOf(error) };
      // A name that does not resolve will not resolve on the next try either.
      if (last.error === 'ENOTFOUND') return last;
    }
  }
  return last;
}

/** One run of `pdftotext`. Null when the tool is missing; an unreadable PDF gives no text. */
function runPdfToText(file: string, flags: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile('pdftotext', ['-q', ...flags, file, '-'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }, (error, stdout) => {
      if (error && (error as NodeJS.ErrnoException).code === 'ENOENT') resolve(null);
      else resolve(error ? '' : stdout);
    });
  });
}

/**
 * A PDF's text, read two ways and joined: in reading order, which keeps
 * sentences whole, and with `-layout`, which keeps the cells of a table row
 * side by side. Expected text copied from either reading is then found.
 */
async function pdfToText(pdf: Buffer): Promise<string | null> {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-sources-'));
  const file = path.join(folder, 'page.pdf');
  fs.writeFileSync(file, pdf);
  try {
    const reading = await runPdfToText(file, []);
    if (reading === null) return null;
    return `${reading}\n${(await runPdfToText(file, ['-layout'])) ?? ''}`;
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function allItems(): WatchItem[] {
  const records = SourceRecords.parse(JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8')));
  const { rules, facts } = collectQuotes();
  return [...records.map(programItem), ...[...rules, ...facts].map(quoteItem)];
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      only: { type: 'string' },
      report: { type: 'string' },
      json: { type: 'string' },
      today: { type: 'string' },
    },
  });
  if (values.today !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(values.today)) {
    throw new Error('--today takes a date as YYYY-MM-DD');
  }

  const items = onlyMatching(allItems(), values.only);
  if (items.length === 0) throw new Error(`--only ${values.only}: no record, quote or page matches`);
  const run = await watch(items, { fetchPage, pdfToText, today: values.today ?? oregonToday(new Date()) });

  const report = buildReport(run);
  if (values.report) fs.writeFileSync(values.report, fitForIssue(report));
  if (values.json) fs.writeFileSync(values.json, `${JSON.stringify(run, null, 2)}\n`);

  console.log(summaryLine(run));
  for (const page of run.pages) {
    if (page.outcome === 'ok') continue;
    const ids = page.items.filter((r) => r.outcome !== 'ok').map((r) => r.item.id);
    console.log(`  ${page.outcome.padEnd(11)} ${page.url}${page.reason ? `  (${page.reason})` : ''}  [${ids.join(', ')}]`);
  }
  for (const item of run.due) console.log(`  due         ${item.id}  since ${item.changesOn}  ${item.url}`);
  if (values.report) console.log(`Report written to ${values.report}.`);
  return exitCode(run);
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    // 2, not 1: the workflow opens an issue on 1, and a crash is not a changed page.
    console.error(error);
    process.exit(2);
  }
);
