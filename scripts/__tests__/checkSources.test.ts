import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';

import { changedLine, fetchPage, groupSources, isPdf, runGh, updateIssue } from '../check-sources';
import type { SourceReport } from '../lib/sourceIssue';
import type { SourceRecord } from '../lib/sources';

const bytes = (text: string) => new TextEncoder().encode(text);

test('a PDF is known by its content type or its first bytes, not its file name', () => {
  assert.equal(isPdf('application/pdf', bytes('')), true);
  assert.equal(isPdf('application/octet-stream', bytes('%PDF-1.7')), true);
  assert.equal(isPdf('text/html; charset=utf-8', bytes('<p>About the %PDF header</p>')), false);
});

const hits: Record<string, number> = {};
const server = http.createServer((req, res) => {
  const url = req.url ?? '';
  hits[url] = (hits[url] ?? 0) + 1;
  if (url === '/flaky' && hits[url] === 1) return void res.writeHead(503).end('busy');
  if (url === '/blocked') return void res.writeHead(403).end('no');
  if (url === '/hang') return;
  if (url === '/moved') return void res.writeHead(302, { Location: '/home' }).end();
  if (url === '/slash') return void res.writeHead(301, { Location: '/slash/' }).end();
  if (url === '/loop') return void res.writeHead(302, { Location: '/loop' }).end();
  if (url === '/broken.pdf')
    return void res.writeHead(200, { 'Content-Type': 'application/pdf' }).end();
  if (url === '/fake.pdf')
    return void res.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>Moved</p>');
  res.writeHead(200, { 'Content-Type': 'text/html' }).end(`<p>${req.headers['user-agent']}</p>`);
});
let base = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

test('a page is opened with the plain user agent and read as text', async () => {
  assert.deepEqual(await fetchPage(`${base}/page`), {
    status: 200,
    text: 'Mozilla/5.0 (compatible; data-freshness-check)',
  });
  assert.equal(hits['/page'], 1);
});

test('an HTML answer at a .pdf address is read as HTML', async () => {
  assert.deepEqual(await fetchPage(`${base}/fake.pdf`), { status: 200, text: 'Moved' });
});

test('a failed page is tried once more, and only once', async () => {
  const flaky = await fetchPage(`${base}/flaky`, 0);
  assert.equal('status' in flaky && flaky.status, 200);
  const blocked = await fetchPage(`${base}/blocked`, 0);
  assert.equal('status' in blocked && blocked.status, 403);
  assert.equal(hits['/blocked'], 2);
});

test('a site that cannot be reached gives an error, not an exception', async () => {
  const page = await fetchPage('http://127.0.0.1:1/', 0);
  assert.ok('error' in page && page.error.length > 0);
});

test('a page that never answers is given up on after two tries', async () => {
  assert.deepEqual(await fetchPage(`${base}/hang`, 0, 50), { error: 'no answer within 0.05 seconds' });
  assert.equal(hits['/hang'], 2);
});

test('a PDF that cannot be read gives an error', async () => {
  const page = await fetchPage(`${base}/broken.pdf`, 0);
  // The second message is for a computer without pdftotext, such as the CI runner.
  assert.match('error' in page ? page.error : '', /^pdftotext (could not read the PDF|is not installed)/);
});

test('a redirect to another path is followed and remembered', async () => {
  const moved = await fetchPage(`${base}/moved`);
  assert.equal('status' in moved && moved.movedTo, `${base}/home`);
  const slash = await fetchPage(`${base}/slash`);
  assert.equal('status' in slash && slash.movedTo, undefined);
  const loop = await fetchPage(`${base}/loop`, 0);
  assert.ok('error' in loop && /redirect/.test(loop.error));
});

const TODAY = '2026-12-30';
const record = (id: string, over: Partial<SourceRecord> = {}): SourceRecord => ({
  id,
  covers: ['ohp.eligibility'],
  url: `https://example.gov/${id}`,
  checked_on: '2026-12-29',
  changes_on: null,
  expect: ['$306'],
  check: 'auto',
  ...over,
});
const page = (text: string) => ({ status: 200, text: `${'x '.repeat(500)}${text}` });

test('records are grouped, and two records on one page are judged separately', () => {
  const url = 'https://example.gov/shared';
  const records = [
    record('good', { url }),
    record('stale', { url, expect: ['$999'] }),
    record('blocked'),
    record('soon', { url, changes_on: '2027-01-13' }),
    record('by-hand', { check: 'manual', expect: ['$1'] }),
  ];
  const pages = new Map([
    [url, page('$306')],
    ['https://example.gov/blocked', { status: 403, text: '' }],
  ]);
  const groups = groupSources(records, pages, TODAY);
  assert.deepEqual(groups.due.map((r) => r.id), ['soon']);
  assert.deepEqual(groups.changed.map((c) => [c.record.id, c.missing]), [['stale', ['$999']]]);
  assert.deepEqual(groups.unreachable.map((u) => u.record.id), ['blocked']);
  assert.deepEqual(groups.fine.map((r) => r.id), ['good', 'by-hand']);
});

test('a due record whose page also changed is in both groups', () => {
  const both = record('both', { changes_on: TODAY });
  const groups = groupSources([both], new Map([[both.url, page('$310')]]), TODAY);
  assert.deepEqual(groups.due, [both]);
  assert.deepEqual(groups.changed, [{ record: both, missing: ['$306'] }]);
  assert.deepEqual(groups.fine, []);
});

test('a changed record says where its page now redirects', () => {
  const gone = record('gone');
  const movedTo = 'https://example.gov/';
  const groups = groupSources([gone], new Map([[gone.url, { ...page('Welcome'), movedTo }]]), TODAY);
  assert.deepEqual(groups.changed, [{ record: gone, missing: ['$306'], movedTo }]);
  assert.match(changedLine(groups.changed[0]), /missing "\$306", now redirects to https:\/\/example\.gov\/ /);
  assert.doesNotMatch(changedLine({ record: gone, missing: ['$306'] }), /redirects/);
});

test('a record whose page is gone is changed, and its line says so', () => {
  const gone = record('gone');
  const groups = groupSources([gone], new Map([[gone.url, { status: 404, text: 'Not found' }]]), TODAY);
  assert.deepEqual(groups.changed, [{ record: gone, missing: ['$306'], gone: true }]);
  assert.deepEqual(groups.unreachable, []);
  assert.match(changedLine(groups.changed[0]), /^gone: the page is gone {2}https:/);
});

/** A stand-in for `gh`: records each call, and answers `issue list` with these issues. */
function fakeGh(open: { number: number; body: string }[]) {
  const calls: string[][] = [];
  const gh = async (args: readonly string[]) => {
    calls.push([...args]);
    return args[1] === 'list' ? JSON.stringify(open) : '';
  };
  return { calls, gh };
}
const issueReport = (due: SourceRecord[]): SourceReport => ({ due, changed: [], unreachable: [], autoCount: 12 });
const commands = (calls: string[][]) => calls.map((args) => args.slice(0, 3).join(' '));

test('the issue is found by label, and created when there is none', async () => {
  const { calls, gh } = fakeGh([]);
  await updateIssue(issueReport([record('soon')]), gh);
  assert.deepEqual(commands(calls), ['issue list --label', 'issue create --title']);
  assert.ok(calls[0].join(' ').includes('--label data-check --state open'));
  assert.ok(calls[1].join(' ').includes('--label data-check'));
  assert.ok(calls[1].at(-1)?.includes('<!-- sources: soon -->'));
});

test('an open issue is commented on before its text changes, so no new source goes unannounced', async () => {
  const { calls, gh } = fakeGh([{ number: 7, body: '<!-- sources: old -->' }]);
  await updateIssue(issueReport([record('soon')]), gh);
  assert.deepEqual(commands(calls), ['issue list --label', 'issue comment 7', 'issue edit 7']);
});

test('an open issue with the same sources is only edited', async () => {
  const { calls, gh } = fakeGh([{ number: 7, body: '<!-- sources: soon -->\n\n<!-- due: soon -->' }]);
  await updateIssue(issueReport([record('soon')]), gh);
  assert.deepEqual(commands(calls), ['issue list --label', 'issue edit 7']);
});

test('an open issue is closed when nothing is left, and nothing happens without one', async () => {
  const withIssue = fakeGh([{ number: 7, body: '<!-- sources: soon -->' }]);
  await updateIssue(issueReport([]), withIssue.gh);
  assert.deepEqual(commands(withIssue.calls), ['issue list --label', 'issue close 7']);
  const without = fakeGh([]);
  await updateIssue(issueReport([]), without.gh);
  assert.deepEqual(commands(without.calls), ['issue list --label']);
});

test('a failed gh command says why, also when it was stopped for taking too long', async (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-gh-'));
  const oldPath = process.env.PATH;
  t.after(() => {
    process.env.PATH = oldPath;
    fs.rmSync(folder, { recursive: true });
  });
  const script = '#!/bin/sh\nif [ "$2" = list ]; then echo "HTTP 403" >&2; exit 1; fi\nexec sleep 5\n';
  fs.writeFileSync(path.join(folder, 'gh'), script, { mode: 0o755 });
  process.env.PATH = `${folder}${path.delimiter}${oldPath}`;

  await assert.rejects(runGh(['issue', 'list']), { message: 'gh issue list failed: HTTP 403' });
  await assert.rejects(runGh(['issue', 'create'], 50), {
    message: 'gh issue create failed: no answer within 0.05 seconds',
  });
});
