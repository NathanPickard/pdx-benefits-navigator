import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { collectQuotes } from '../coverage/check-quotes';
import { SourceRecords, type SourceRecord } from '../lib/sources';
import {
  ECFR_TITLES_ADDRESS,
  buildReport,
  byPage,
  countsOf,
  ecfrDates,
  exitCode,
  fetchEachOnce,
  fitForIssue,
  isDue,
  judgePage,
  missingFrom,
  onlyMatching,
  oregonToday,
  programItem,
  quoteItem,
  readAddress,
  readPage,
  summaryLine,
  watch,
  type PdfToText,
  type RawPage,
  type WatchItem,
  type WatchRun,
} from '../lib/watch';

const ROOT = process.cwd();
const FILLER = 'Words that make this a real page and not an error stub. '.repeat(8);

const record = (over: Partial<SourceRecord> = {}): SourceRecord => ({
  id: 'water-limits',
  covers: ['water-discount.eligibility'],
  url: 'https://example.gov/water',
  checked_on: '2026-12-29',
  changes_on: null,
  expect: ['$4,494', 'July 2027'],
  check: 'auto',
  ...over,
});

const html = (body: string, over: Partial<Extract<RawPage, { status: number }>> = {}): RawPage => ({
  status: 200,
  contentType: 'text/html; charset=utf-8',
  body: Buffer.from(`<html><body><p>${FILLER}</p>${body}</body></html>`),
  finalUrl: 'https://example.gov/water',
  ...over,
});

const noPdfTool: PdfToText = async () => null;
const read = (raw: RawPage, pdfToText: PdfToText = noPdfTool) => readPage(raw, pdfToText);

const quote = (text: string, url = 'https://example.gov/law'): WatchItem =>
  quoteItem({ name: 'snap.covered.age', quote: text, url, cite: '7 U.S.C. 2015(o)(3)', file: 'lib/coverage/rules.ts' });

// --- judging a page ---------------------------------------------------------

test('a page that still holds every expected text is ok', async () => {
  const page = await read(html('<p>Income up to <b>$4,494</b> a month until July&nbsp;2027.</p>'));
  const result = judgePage('https://example.gov/water', page, [programItem(record())]);
  assert.equal(result.outcome, 'ok');
  assert.deepEqual(result.items[0].missing, []);
});

test('a page that lost an expected text is changed, and names the text that is gone', async () => {
  const page = await read(html('<p>Income up to $4,610 a month until July 2027.</p>'));
  const result = judgePage('https://example.gov/water', page, [programItem(record())]);
  assert.equal(result.outcome, 'changed');
  assert.deepEqual(
    result.items[0].missing.map((m) => m.text),
    ['$4,494']
  );
});

test('a changed page shows its own words where the expected ones stop matching', () => {
  const text = `${FILLER} The household income limit for 2027 is $74,000. Household income includes all income.`;
  const [missing] = missingFrom(text, ['The household income limit for 2026 is $70,000']);
  assert.match(missing.near ?? '', /income limit for 2027 is \$74,000/);
});

test('a changed number is found by the words after it', () => {
  const text = `${FILLER} Your Oregon EIC is 17 percent of your federal EITC; otherwise 14 percent.`;
  const [missing] = missingFrom(text, ['9 percent of your federal EITC']);
  assert.match(missing.near ?? '', /17 percent of your federal EITC/);
});

test('a missing amount with nothing like it on the page has no nearby text', () => {
  const [missing] = missingFrom(`${FILLER} The exemption is 33,487 dollars.`, ['$27,092']);
  assert.equal(missing.near, null);
});

test('a quote with "…" is found when its pieces appear in order', () => {
  const text = `${FILLER} is not over 65 years of age; and is physically or mentally fit for employment.`;
  assert.deepEqual(missingFrom(text, ['not over 65 years of age \u2026 fit for employment']), []);
});

test('a quote with "…" is missing when its pieces are out of order', () => {
  const text = `${FILLER} fit for employment, and not over 65 years of age.`;
  const missing = missingFrom(text, ['not over 65 years of age \u2026 fit for employment']);
  assert.equal(missing.length, 1);
});

test('curly quote marks, soft hyphens and line breaks do not make a page changed', () => {
  const text = `${FILLER} The term \u201Capplicable indi\u00ADvidual\u201D\nmeans an individual.`;
  assert.deepEqual(missingFrom(text, ['The term "applicable individual" means an individual']), []);
});

// --- pages that could not be read -------------------------------------------

test('a network error is unreachable, with the reason', async () => {
  assert.deepEqual(await read({ error: 'ECONNRESET' }), { unreachable: 'ECONNRESET' });
});

test('a page that is not HTTP 200 is unreachable', async () => {
  assert.deepEqual(await read(html('$4,494', { status: 403 })), { unreachable: 'HTTP 403' });
});

test('a near-empty page is unreachable', async () => {
  const stub: RawPage = { status: 200, contentType: 'text/html', body: Buffer.from('<html><script>app()</script><p>Loading</p></html>'), finalUrl: 'https://example.gov/' };
  const page = await read(stub);
  assert.ok('unreachable' in page && /almost no text/.test(page.unreachable), JSON.stringify(page));
});

test('a robot check page is unreachable', async () => {
  const wall = `<html><title>Just a moment...</title><body>${'Checking your browser before you continue. '.repeat(12)}</body></html>`;
  const page = await read({ status: 200, contentType: 'text/html', body: Buffer.from(wall), finalUrl: 'https://example.gov/' });
  assert.ok('unreachable' in page && /robot check/.test(page.unreachable), JSON.stringify(page));
});

test('a long page that only mentions a robot check is still read', async () => {
  const page = await read(html(`<p>${'Our form uses a captcha. '.repeat(200)}</p>`));
  assert.ok('text' in page);
});

test('a page that redirected to an "unblock" host is unreachable', async () => {
  const page = await read(html('$4,494', { finalUrl: 'https://unblock.federalregister.gov/' }));
  assert.ok('unreachable' in page);
});

test('a PDF is unreachable when pdftotext is not installed', async () => {
  const pdf: RawPage = { status: 200, contentType: 'application/pdf', body: Buffer.from('%PDF-1.7 ...'), finalUrl: 'https://example.gov/a.pdf' };
  assert.deepEqual(await read(pdf), { unreachable: 'a PDF, and pdftotext is not installed' });
});

test('a PDF is known by its first bytes even with the wrong content type, and line-end hyphens are joined', async () => {
  const pdf: RawPage = { status: 200, contentType: 'application/octet-stream', body: Buffer.from('%PDF-1.7 ...'), finalUrl: 'https://example.gov/a.pdf' };
  const page = await read(pdf, async () => `${FILLER}\nThe exemp-\ntion is $33,487.`);
  assert.ok('text' in page);
  assert.deepEqual(missingFrom(page.text, ['The exemption is $33,487']), []);
});

test('a file that is neither text nor a PDF is unreachable', async () => {
  const sheet: RawPage = { status: 200, contentType: 'application/vnd.ms-excel', body: Buffer.from('PK\u0003\u0004'), finalUrl: 'https://example.gov/a.xlsx' };
  const page = await read(sheet);
  assert.ok('unreachable' in page && /not a page of text/.test(page.unreachable));
});

test('an unreachable page is never reported as changed', async () => {
  const result = judgePage('https://example.gov/water', await read({ error: 'ETIMEDOUT' }), [programItem(record())]);
  assert.equal(result.outcome, 'unreachable');
  assert.deepEqual(
    result.items.map((r) => [r.outcome, r.missing.length]),
    [['unreachable', 0]]
  );
});

// --- dates --------------------------------------------------------------------

test('a record is due on its changes_on day', () => {
  assert.equal(isDue('2027-01-01', '2027-01-01'), true);
});

test('a record is not due the day before', () => {
  assert.equal(isDue('2027-01-01', '2026-12-31'), false);
});

test('a record with no changes_on is never due', () => {
  assert.equal(isDue(null, '2099-01-01'), false);
});

test('today is the date in Oregon, not in UTC', () => {
  assert.equal(oregonToday(new Date('2027-01-01T05:00:00Z')), '2026-12-31');
  assert.equal(oregonToday(new Date('2027-01-01T09:00:00Z')), '2027-01-01');
});

// --- which address returns the text ---------------------------------------------

const DATES = { '7': '2026-12-30', '42': '2026-12-28' };

test('an eCFR section page is read from the versioner API at the date its title is current to', () => {
  assert.deepEqual(readAddress('https://www.ecfr.gov/current/title-7/section-273.24', DATES), {
    address: 'https://www.ecfr.gov/api/versioner/v1/full/2026-12-30/title-7.xml?part=273&section=273.24',
  });
  assert.deepEqual(readAddress('https://www.ecfr.gov/current/title-42/section-435.554', DATES), {
    address: 'https://www.ecfr.gov/api/versioner/v1/full/2026-12-28/title-42.xml?part=435&section=435.554',
  });
});

test('a long eCFR address gives the same part and section', () => {
  const long = 'https://www.ecfr.gov/current/title-7/subtitle-B/chapter-II/subchapter-A/part-246/subpart-C/section-246.7';
  assert.deepEqual(readAddress(long, DATES), {
    address: 'https://www.ecfr.gov/api/versioner/v1/full/2026-12-30/title-7.xml?part=246&section=246.7',
  });
});

test('an eCFR page for a whole part asks for the part', () => {
  const part = 'https://www.ecfr.gov/current/title-7/subtitle-B/chapter-II/subchapter-A/part-292';
  assert.deepEqual(readAddress(part, DATES), {
    address: 'https://www.ecfr.gov/api/versioner/v1/full/2026-12-30/title-7.xml?part=292',
  });
});

test('an eCFR page whose title has no date is a problem, not a guess', () => {
  assert.ok('problem' in readAddress('https://www.ecfr.gov/current/title-45/section-155.305', DATES));
});

test('the dates come from the list of titles eCFR publishes', () => {
  const json = JSON.stringify({ titles: [{ number: 7, up_to_date_as_of: '2026-12-30' }, { number: 35, up_to_date_as_of: null }] });
  assert.deepEqual(ecfrDates(json), { '7': '2026-12-30' });
  assert.deepEqual(ecfrDates('<html>not json</html>'), {});
});

test('every other page is fetched as it is', () => {
  for (const url of [
    'https://uscode.house.gov/us/usc/t42/s1396a/',
    'https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm',
    'https://www.govinfo.gov/content/pkg/FR-2026-06-03/pdf/2026-11094.pdf',
    'https://www.oregon.gov/odhs/food/Pages/snap-time-limits.aspx',
    'https://www.ecfr.gov/reader-aids/using-ecfr',
    'https://example.org/current/title-7/section-273.24',
  ]) {
    assert.deepEqual(readAddress(url, DATES), { address: url });
  }
});

// --- fetching -------------------------------------------------------------------

test('records that share a page are grouped, and hand-checked records are not fetched', () => {
  const pages = byPage([
    programItem(record({ id: 'a' })),
    programItem(record({ id: 'b' })),
    programItem(record({ id: 'c', check: 'manual', expect: [] })),
    programItem(record({ id: 'd', url: 'https://example.gov/other' })),
  ]);
  assert.deepEqual(
    [...pages].map(([url, items]) => [url, items.map((i) => i.id)]),
    [
      ['https://example.gov/water', ['a', 'b']],
      ['https://example.gov/other', ['d']],
    ]
  );
});

test('an address is fetched once, and one host is never asked twice at the same time', async () => {
  const seen: string[] = [];
  const busy = new Map<string, number>();
  let overlap = false;
  const fetchOne = async (address: string): Promise<string> => {
    const host = new URL(address).hostname;
    busy.set(host, (busy.get(host) ?? 0) + 1);
    if ((busy.get(host) ?? 0) > 1) overlap = true;
    seen.push(address);
    await new Promise((resolve) => setTimeout(resolve, 2));
    busy.set(host, (busy.get(host) ?? 0) - 1);
    return address.toUpperCase();
  };
  const addresses = ['https://a.gov/1', 'https://a.gov/2', 'https://b.gov/1', 'https://a.gov/1', 'https://c.gov/1'];
  const results = await fetchEachOnce(addresses, fetchOne, { hosts: 2 });
  assert.deepEqual([...seen].sort(), ['https://a.gov/1', 'https://a.gov/2', 'https://b.gov/1', 'https://c.gov/1']);
  assert.equal(results.get('https://a.gov/2'), 'HTTPS://A.GOV/2');
  assert.equal(overlap, false);
});

test('--only keeps the items whose id, address or host contains the text', () => {
  const items = [programItem(record({ id: 'a' })), programItem(record({ id: 'b', url: 'https://www.oregon.gov/x' }))];
  assert.deepEqual(onlyMatching(items, 'oregon.gov').map((i) => i.id), ['b']);
  assert.deepEqual(onlyMatching(items, 'GOV').map((i) => i.id), ['a', 'b']);
  assert.deepEqual(onlyMatching(items, 'a').map((i) => i.id), ['a']);
  assert.equal(onlyMatching(items, undefined).length, 2);
});

// --- a whole run ------------------------------------------------------------------

async function sampleRun(): Promise<{ run: WatchRun; fetched: string[] }> {
  const fetched: string[] = [];
  const pages: Record<string, RawPage> = {
    'https://example.gov/water': html('<p>Income up to $4,610 a month until July 2027.</p>'),
    'https://example.gov/law': html('<p>is not over 65 years of age; and is fit for employment.</p>'),
    [ECFR_TITLES_ADDRESS]: { status: 200, contentType: 'application/json', body: Buffer.from(JSON.stringify({ titles: [{ number: 7, up_to_date_as_of: '2026-12-30' }] })), finalUrl: ECFR_TITLES_ADDRESS },
    'https://www.ecfr.gov/api/versioner/v1/full/2026-12-30/title-7.xml?part=273&section=273.24': {
      status: 200,
      contentType: 'text/xml',
      body: Buffer.from(`<DIV8><P>${FILLER}</P><P>works 20 hours or more per week</P></DIV8>`),
      finalUrl: 'https://www.ecfr.gov/api/versioner/v1/full/2026-12-30/title-7.xml?part=273&section=273.24',
    },
  };
  const items: WatchItem[] = [
    programItem(record({ id: 'water-limits', expect: ['Income up to $4,494 a month', 'July 2027'], changes_on: '2027-07-01' })),
    programItem(record({ id: 'water-phone', expect: ['July 2027'], changes_on: '2027-01-01' })),
    programItem(record({ id: 'by-hand', check: 'manual', expect: [], url: 'https://example.gov/sheet.xlsx', changes_on: '2026-12-29' })),
    programItem(record({ id: 'blocked', url: 'https://blocked.example/page' })),
    quote('not over 65 years of age \u2026 fit for employment'),
    quote('works 20 hours or more per week', 'https://www.ecfr.gov/current/title-7/section-273.24'),
  ];
  const run = await watch(items, {
    today: '2027-01-01',
    pdfToText: noPdfTool,
    fetchPage: async (address) => {
      fetched.push(address);
      return pages[address] ?? { error: 'ENOTFOUND' };
    },
  });
  return { run, fetched };
}

test('a run fetches each shared page once and never the hand-checked one', async () => {
  const { fetched } = await sampleRun();
  assert.equal(fetched.filter((a) => a === 'https://example.gov/water').length, 1);
  assert.equal(fetched.includes('https://example.gov/sheet.xlsx'), false);
  assert.equal(fetched.includes('https://www.ecfr.gov/current/title-7/section-273.24'), false);
});

test('a run keeps ok, changed, unreachable and due apart', async () => {
  const { run } = await sampleRun();
  assert.deepEqual(countsOf(run), { ok: 3, changed: 1, unreachable: 1, due: 2, pages: 4 });
  assert.deepEqual(run.due.map((i) => i.id), ['water-phone', 'by-hand']);
  assert.equal(summaryLine(run), '5 checks on 4 pages: 3 ok, 1 changed, 1 could not be read. 2 due for a re-read.');
});

test('when the list of eCFR dates cannot be read, eCFR pages are unreachable and not changed', async () => {
  const run = await watch([quote('any words', 'https://www.ecfr.gov/current/title-7/section-273.24')], {
    today: '2027-01-01',
    pdfToText: noPdfTool,
    fetchPage: async () => ({ error: 'ETIMEDOUT' }),
  });
  assert.equal(run.pages[0].outcome, 'unreachable');
});

// --- the report and the exit code ---------------------------------------------------

test('the report starts with the one-line count', async () => {
  const { run } = await sampleRun();
  assert.equal(buildReport(run).split('\n')[0], `**${summaryLine(run)}**`);
});

test('the Changed section names the page, the record, the missing text, the page text and the files to edit', async () => {
  const { run } = await sampleRun();
  const report = buildReport(run);
  const changed = report.slice(report.indexOf('## Changed'), report.indexOf('## Due for a re-read'));
  assert.match(changed, /### https:\/\/example\.gov\/water/);
  assert.match(changed, /Source record `water-limits` \(water-discount\.eligibility\)/);
  assert.match(changed, /Not found: `Income up to \$4,494 a month`/);
  assert.match(changed, /The page now reads: `.*\$4,610/);
  assert.match(changed, /`data\/programs\.seed\.json` and `data\/sources\.json`/);
  assert.match(changed, /Read the page before editing anything/);
  assert.match(changed, /adr\/0004-seed-is-the-only-source\.md/);
  assert.match(changed, /1 other check on this page still matches\./);
  assert.doesNotMatch(changed, /blocked/);
});

test('a changed quote points at the rules file', async () => {
  const run = await watch([quote('not over 64 years of age')], {
    today: '2027-01-01',
    pdfToText: noPdfTool,
    fetchPage: async () => html('<p>is not over 65 years of age</p>'),
  });
  const report = buildReport(run);
  assert.match(report, /Coverage-check quote `snap\.covered\.age` \(7 U\.S\.C\. 2015\(o\)\(3\)\)/);
  assert.match(report, /Edit after reading the page: `lib\/coverage\/rules\.ts`/);
});

test('the Due section lists the record, the date, what it covers and the page, oldest first', async () => {
  const { run } = await sampleRun();
  const report = buildReport(run);
  const due = report.slice(report.indexOf('## Due for a re-read'), report.indexOf('<details>'));
  assert.match(due, /today is 2027-01-01 in Oregon/);
  assert.match(due, /\| `by-hand` \| 2026-12-29 \| water-discount\.eligibility \| https:\/\/example\.gov\/sheet\.xlsx \|/);
  assert.ok(due.indexOf('by-hand') < due.indexOf('water-phone'));
  assert.doesNotMatch(due, /water-limits/);
});

test('pages that could not be read are folded away with their reason', async () => {
  const { run } = await sampleRun();
  const report = buildReport(run);
  const folded = report.slice(report.indexOf('<details>'));
  assert.match(folded, /<summary>Could not be read: 1 page, 1 check<\/summary>/);
  assert.match(folded, /\| https:\/\/blocked\.example\/page \| ENOTFOUND \| 1 \|/);
  assert.match(folded, /not counted as changed/);
  assert.ok(folded.trimEnd().endsWith('</details>'));
});

test('a run with nothing to say gives a short report', async () => {
  const run = await watch([programItem(record())], {
    today: '2027-01-01',
    pdfToText: noPdfTool,
    fetchPage: async () => html('<p>$4,494 until July 2027</p>'),
  });
  const report = buildReport(run);
  assert.equal(report.trimEnd().split('\n').length, 3);
  assert.match(report, /Nothing to do/);
  assert.doesNotMatch(report, /##|<details>/);
});

test('the report has no emoji', async () => {
  const { run } = await sampleRun();
  assert.doesNotMatch(buildReport(run), /\p{Extended_Pictographic}/u);
});

test('a report too long for an issue is cut at a line end and says so', () => {
  const long = 'a line of the report\n'.repeat(5000);
  const cut = fitForIssue(long, 1000);
  assert.ok(cut.length < 1200);
  assert.match(cut, /a line of the report\n\nThe report was cut here/);
  assert.equal(fitForIssue('short\n'), 'short\n');
});

const runWith = (outcome: 'ok' | 'changed' | 'unreachable', due: WatchItem[] = []): WatchRun => {
  const item = programItem(record());
  return { today: '2027-01-01', due, pages: [{ url: item.url, outcome, items: [{ item, outcome, missing: [] }] }] };
};

test('the run exits 0 when every page is ok', () => {
  assert.equal(exitCode(runWith('ok')), 0);
});

test('the run exits 1 when a page changed', () => {
  assert.equal(exitCode(runWith('changed')), 1);
});

test('the run exits 1 when a record is due', () => {
  assert.equal(exitCode(runWith('ok', [programItem(record({ changes_on: '2027-01-01' }))])), 1);
});

test('unreachable pages alone do not fail the run', () => {
  assert.equal(exitCode(runWith('unreachable')), 0);
});

// --- the real data and the workflow -----------------------------------------------------

test("every auto record's address is http or https", () => {
  const records = SourceRecords.parse(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sources.json'), 'utf8')));
  const auto = records.filter((r) => r.check === 'auto');
  assert.ok(auto.length > 0);
  for (const r of auto) assert.match(new URL(r.url).protocol, /^https?:$/, r.id);
});

test('every coverage quote cites an http or https page the watcher can turn into an address', () => {
  const { rules, facts } = collectQuotes();
  assert.ok(rules.length > 0 && facts.length > 0);
  const dates = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [String(i + 1), '2026-12-30']));
  for (const check of [...rules, ...facts]) {
    const item = quoteItem(check);
    assert.match(new URL(item.url).protocol, /^https?:$/, item.id);
    assert.ok('address' in readAddress(item.url, dates), item.id);
    if (new URL(item.url).hostname === 'www.ecfr.gov') {
      assert.notDeepEqual(readAddress(item.url, dates), { address: item.url }, `${item.id}: an eCFR page the mapping does not know`);
    }
  }
});

const WORKFLOW = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'watch-sources.yml'), 'utf8');

/** The lines nested under a top-level key, without comments or blank lines. */
function topLevelBlock(yaml: string, key: string): string[] {
  const lines = yaml.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  assert.notEqual(start, -1, `no top-level '${key}:'`);
  const block: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line) && !line.startsWith('#')) break;
    if (line.trim() !== '' && !line.trim().startsWith('#')) block.push(line);
  }
  return block;
}

test('the workflow file is well-formed YAML as far as a reader without a parser can tell', () => {
  assert.doesNotMatch(WORKFLOW, /\t/, 'YAML does not allow tabs for indentation');
  for (const line of WORKFLOW.split('\n')) {
    const indent = line.length - line.trimStart().length;
    if (line.trim() !== '') assert.equal(indent % 2, 0, `odd indentation: ${line}`);
  }
  for (const key of ['name', 'on', 'permissions', 'jobs']) {
    assert.equal(WORKFLOW.split('\n').filter((line) => line.startsWith(`${key}:`)).length, 1, key);
  }
});

test('the workflow asks for two permissions only: read the repo, write issues', () => {
  assert.deepEqual(topLevelBlock(WORKFLOW, 'permissions'), ['  contents: read', '  issues: write']);
  assert.equal((WORKFLOW.match(/^\s*permissions:/gm) ?? []).length, 1, 'no job widens the permissions');
});

test('the workflow runs weekly and by hand, and uses no secret', () => {
  assert.deepEqual(topLevelBlock(WORKFLOW, 'on'), ['  schedule:', "    - cron: '17 14 * * 1'", '  workflow_dispatch:']);
  assert.doesNotMatch(WORKFLOW, /secrets\./);
  assert.doesNotMatch(WORKFLOW, /ANTHROPIC|API_KEY/);
});

test('the workflow hands the report to gh as a file', () => {
  assert.match(WORKFLOW, /gh issue create .*--body-file "\$REPORT"/);
  assert.match(WORKFLOW, /gh issue comment .*--body-file "\$REPORT"/);
  assert.doesNotMatch(WORKFLOW, /--body[ =]/);
  assert.doesNotMatch(WORKFLOW, /\$\(cat /);
});

test('the workflow uses the same action versions as CI', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const uses = (yaml: string): Set<string> => new Set([...yaml.matchAll(/uses: (\S+)/g)].map((m) => m[1]));
  for (const action of uses(WORKFLOW)) assert.ok(uses(ci).has(action), action);
});
