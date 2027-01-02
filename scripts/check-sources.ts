/**
 * Opens the official page behind each source record and checks that the text it
 * expects is still there. Free: plain requests, no Firecrawl and no AI.
 *
 * Run: npm run check:sources
 *
 * With `-- --issue` it also opens, updates or closes the GitHub issue labeled
 * data-check, through the `gh` command. The weekly workflow does that.
 *
 * PDFs are read through `pdftotext` (poppler). A record can be in more than one
 * group, for example due and changed. The exit code is 0 when the check itself
 * worked, whatever it found, and 1 when it didn't, for example because more than
 * a quarter of the pages could not be opened.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

import { z } from 'zod';

import { todayInPortland } from '../lib/today';
import { classifyPage, htmlToText } from './lib/pageText';
import { planIssue, tooManyUnreachable, type ChangedSource, type SourceReport } from './lib/sourceIssue';
import { SourceRecords, isDue, type SourceRecord } from './lib/sources';

const SOURCES_PATH = path.join(process.cwd(), 'data', 'sources.json');
const USER_AGENT = 'Mozilla/5.0 (compatible; data-freshness-check)';
const TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 2_000;
const MAX_REQUESTS_AT_ONCE = 4;
const MAX_PDF_TEXT_BYTES = 256 * 1024 * 1024;
const ISSUE_LABEL = 'data-check';
const ISSUE_TITLE = 'Program data that needs a look';
const PDFTOTEXT_MISSING =
  'pdftotext is not installed (macOS: brew install poppler; Ubuntu: apt-get install poppler-utils)';

/** `movedTo` is where the address now leads, when that is another path. */
type Page = { status: number; text: string; movedTo?: string } | { error: string };

export interface SourceGroups {
  due: SourceRecord[];
  changed: ChangedSource[];
  unreachable: { record: SourceRecord; reason: string }[];
  fine: SourceRecord[];
}

/** By content type or first bytes: many PDF addresses don't end in .pdf. */
export function isPdf(contentType: string, body: Uint8Array): boolean {
  return (
    contentType.toLowerCase().includes('application/pdf') ||
    Buffer.from(body.subarray(0, 5)).toString('latin1') === '%PDF-'
  );
}

function pdfToText(pdf: Uint8Array): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      'pdftotext',
      ['-q', '-layout', '-', '-'],
      { maxBuffer: MAX_PDF_TEXT_BYTES, timeout: TIMEOUT_MS },
      (error, stdout) => {
        if (!error) resolve(stdout);
        else if (error.code === 'ENOENT') reject(new Error(PDFTOTEXT_MISSING));
        else reject(new Error('pdftotext could not read the PDF'));
      },
    );
    // A pipe closed early also ends the process, which the callback reports.
    child.stdin?.on('error', () => {});
    child.stdin?.end(pdf);
  });
}

const noAnswer = (timeoutMs: number) => `no answer within ${timeoutMs / 1000} seconds`;

/** fetch() says only "fetch failed"; the cause holds the reason. */
function describeError(error: unknown, timeoutMs: number): string {
  if (!(error instanceof Error)) return String(error);
  if (error.name === 'TimeoutError') return noAnswer(timeoutMs);
  return error.cause instanceof Error && error.cause.message ? error.cause.message : error.message;
}

/** The new address when a redirect led to another path; a trailing slash doesn't count. */
function redirectTarget(requested: string, answered: string): string | undefined {
  const pathOf = (url: string) => new URL(url).pathname.replace(/\/$/, '');
  return pathOf(requested) === pathOf(answered) ? undefined : answered;
}

async function openPage(url: string, timeoutMs: number): Promise<Page> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = new Uint8Array(await response.arrayBuffer());
    const text =
      response.ok && isPdf(response.headers.get('content-type') ?? '', body)
        ? await pdfToText(body)
        : htmlToText(new TextDecoder().decode(body));
    const movedTo = redirectTarget(url, response.url);
    return { status: response.status, text, ...(movedTo && { movedTo }) };
  } catch (error) {
    return { error: describeError(error, timeoutMs) };
  }
}

/** The page as text, after one more try if it could not be opened. */
export async function fetchPage(
  url: string,
  retryDelayMs = RETRY_DELAY_MS,
  timeoutMs = TIMEOUT_MS,
): Promise<Page> {
  const first = await openPage(url, timeoutMs);
  if ('status' in first && first.status >= 200 && first.status <= 299) return first;
  await wait(retryDelayMs);
  return openPage(url, timeoutMs);
}

/** Opens each address once, a few at a time. */
async function fetchPages(urls: ReadonlySet<string>): Promise<Map<string, Page>> {
  const pages = new Map<string, Page>();
  const queue = urls.values();
  const worker = async () => {
    for (const url of queue) pages.set(url, await fetchPage(url));
  };
  await Promise.all(Array.from({ length: MAX_REQUESTS_AT_ONCE }, worker));
  return pages;
}

export function groupSources(
  records: readonly SourceRecord[],
  pages: ReadonlyMap<string, Page>,
  today: string,
): SourceGroups {
  const checked = records.map((record) => {
    const page = pages.get(record.url) ?? { error: 'the page was not opened' };
    return {
      record,
      due: isDue(record, today),
      movedTo: 'movedTo' in page ? page.movedTo : undefined,
      result: record.check === 'manual' ? ({ kind: 'ok' } as const) : classifyPage(page, record.expect),
    };
  });
  return {
    due: checked.filter((c) => c.due).map((c) => c.record),
    changed: checked.flatMap(({ record, result, movedTo }) =>
      result.kind === 'changed'
        ? [{ record, missing: result.missing, ...(result.gone && { gone: result.gone }), ...(movedTo && { movedTo }) }]
        : [],
    ),
    unreachable: checked.flatMap(({ record, result }) =>
      result.kind === 'unreachable' ? [{ record, reason: result.reason }] : [],
    ),
    fine: checked.filter((c) => !c.due && c.result.kind === 'ok').map((c) => c.record),
  };
}

function printGroup(title: string, lines: readonly string[]): void {
  console.log(`\n${title}: ${lines.length}`);
  for (const line of lines) console.log(`  ${line}`);
}

function dueLine({ id, check, changes_on, checked_on, url }: SourceRecord): string {
  const why = changes_on ? `may be wrong from ${changes_on}` : `last checked on ${checked_on}`;
  return `${id}: ${why}${check === 'manual' ? ', open it by hand' : ''}  ${url}`;
}

export function changedLine({ record, missing, gone, movedTo }: ChangedSource): string {
  if (gone) return `${record.id}: the page is gone  ${record.url}`;
  const texts = missing.map((m) => `"${m}"`).join(', ');
  return `${record.id}: missing ${texts}${movedTo ? `, now redirects to ${movedTo}` : ''}  ${record.url}`;
}

function printGroups({ due, changed, unreachable, fine }: SourceGroups): void {
  printGroup('Due', due.map(dueLine));
  printGroup('Changed', changed.map(changedLine));
  printGroup(
    'Could not open',
    unreachable.map(({ record, reason }) => `${record.id}: ${reason}  ${record.url}`),
  );
  const byHand = fine.filter((r) => r.check === 'manual').length;
  console.log(`\nFine: ${fine.length} (${byHand} checked by hand, not opened)`);
}

type RunGh = (args: readonly string[]) => Promise<string>;

/** Runs one `gh` command and returns what it printed. */
export function runGh(args: readonly string[], timeoutMs = TIMEOUT_MS): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile('gh', args, { timeout: timeoutMs }, (error, stdout, stderr) => {
      if (!error) return resolve(stdout);
      // A command stopped by the timeout has no exit code, and often no message.
      const reason = error.killed ? noAnswer(timeoutMs) : stderr.trim() || error.code;
      reject(new Error(`gh ${args.slice(0, 2).join(' ')} failed: ${reason}`));
    });
  });
}

const OpenIssues = z.array(z.object({ number: z.int(), body: z.string() }));

/** Brings the one open issue in line with the report. */
export async function updateIssue(report: SourceReport, gh: RunGh = runGh): Promise<void> {
  const found = await gh([
    'issue', 'list', '--label', ISSUE_LABEL, '--state', 'open', '--limit', '1', '--json', 'number,body',
  ]);
  const [open = null] = OpenIssues.parse(JSON.parse(found));
  const plan = planIssue(report, open);
  console.log(`\nIssue: ${plan.action}${'number' in plan ? ` #${plan.number}` : ''}`);

  if (plan.action === 'create') {
    await gh(['issue', 'create', '--title', ISSUE_TITLE, '--label', ISSUE_LABEL, '--body', plan.body]);
  } else if (plan.action === 'update') {
    // The comment goes first: once the text lists a source, no later run announces it.
    if (plan.comment) await gh(['issue', 'comment', String(plan.number), '--body', plan.comment]);
    await gh(['issue', 'edit', String(plan.number), '--body', plan.body]);
  } else if (plan.action === 'close') {
    await gh(['issue', 'close', String(plan.number), '--comment', plan.comment]);
  }
}

async function main(): Promise<void> {
  const started = Date.now();
  const records = SourceRecords.parse(JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8')));
  const auto = records.filter((r) => r.check === 'auto');
  const urls = new Set(auto.map((r) => r.url));
  console.log(`Opening ${urls.size} official pages for ${records.length} source records.`);

  const pages = await fetchPages(urls);
  const groups = groupSources(records, pages, todayInPortland());
  printGroups(groups);
  console.log(`\nTook ${Math.round((Date.now() - started) / 1000)} seconds.`);

  if ([...pages.values()].some((page) => 'error' in page && page.error === PDFTOTEXT_MISSING)) {
    console.error(`\nNo PDF was checked: ${PDFTOTEXT_MISSING}.`);
    process.exitCode = 1;
  }
  const report: SourceReport = {
    due: groups.due,
    changed: groups.changed,
    unreachable: groups.unreachable.map(({ record }) => record),
    autoCount: auto.length,
  };
  if (tooManyUnreachable(report)) {
    console.error('\nThe check failed: more than a quarter of the pages could not be opened.');
    process.exitCode = 1;
  }
  if (process.argv.includes('--issue')) await updateIssue(report);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename))
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
