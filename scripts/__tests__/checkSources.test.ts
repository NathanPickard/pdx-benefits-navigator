import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { fetchPage, groupSources, isPdf } from '../check-sources';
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
const page = (text: string) => ({ status: 200, text: `${'x '.repeat(200)}${text}` });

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
