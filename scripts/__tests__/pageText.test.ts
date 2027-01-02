import { test } from 'node:test';
import assert from 'node:assert/strict';

import { classifyPage, htmlToText, missingFrom } from '../lib/pageText';

test('a number matches only as a whole number', () => {
  assert.deepEqual(missingFrom('1 | $306; 4 | $1,023', ['306', '1,023']), []);
  assert.deepEqual(missingFrom('$1,306 and 3060', ['306']), ['306']);
  assert.deepEqual(missingFrom('$306.50 and $306,000 and 0.306', ['306']), ['306']);
});

test('a number at the end of a sentence or a list still matches', () => {
  assert.deepEqual(missingFrom('It pays $306. Then 24, 36.', ['$306', '24', '36']), []);
});

test('expected text is plain text, not a pattern', () => {
  assert.deepEqual(missingFrom('up to $1x50 (net)', ['$1.50', '(net)']), ['$1.50']);
});

test('spacing, tags and entities do not matter', () => {
  const text = htmlToText('<td>10&nbsp;percent</td>\n<td>or   more</td><script>99</script>');
  assert.deepEqual(missingFrom(text, ['10 percent or more']), []);
  assert.deepEqual(missingFrom(text, ['99']), ['99']);
});

test('tags become one space, so two cells never run into one number', () => {
  assert.equal(htmlToText('<tr><td>1</td><td>306</td></tr>'), '1 306');
});

test('spacing in raw PDF text and in the expected text does not matter', () => {
  assert.deepEqual(missingFrom('Portland      1527\n   1633', ['Portland 1527  1633']), []);
});

test('a refused, failed or nearly empty page is unreachable, not changed', () => {
  const kind = (p: Parameters<typeof classifyPage>[0]) => classifyPage(p, ['306']).kind;
  assert.equal(kind({ status: 403, text: 'x'.repeat(500) }), 'unreachable');
  assert.equal(kind({ status: 200, text: 'Just a moment...' }), 'unreachable');
  assert.equal(kind({ status: 200, text: ' \n'.repeat(500) }), 'unreachable');
  assert.equal(kind({ error: 'timeout' }), 'unreachable');
  assert.equal(kind({ status: 200, text: 'x '.repeat(500) }), 'changed');
});

test('a page the site says is gone counts as changed, whatever its error page says', () => {
  const classify = (status: number, text = '') => classifyPage({ status, text }, ['$306', '$562']);
  const gone = { kind: 'changed', missing: ['$306', '$562'], gone: true };
  assert.deepEqual(classify(404), gone);
  assert.deepEqual(classify(404, `Page not found. Popular: $306 ${'x '.repeat(500)}`), gone);
  assert.deepEqual(classify(410), gone);
  for (const status of [401, 403, 429, 500, 503]) assert.equal(classify(status).kind, 'unreachable', String(status));
});

test('a page with every expected text is ok, and a changed one names what is missing', () => {
  const page = { status: 200, text: `${'x '.repeat(500)} $306` };
  assert.deepEqual(classifyPage(page, ['$306']), { kind: 'ok' });
  assert.deepEqual(classifyPage(page, ['$306', '$1,023']), { kind: 'changed', missing: ['$1,023'] });
});

test('an unreachable page says why', () => {
  const reason = (p: Parameters<typeof classifyPage>[0]) => {
    const result = classifyPage(p, ['306']);
    return result.kind === 'unreachable' ? result.reason : result.kind;
  };
  assert.equal(reason({ error: 'timed out' }), 'timed out');
  assert.match(reason({ status: 403, text: '' }), /403/);
  assert.match(reason({ status: 200, text: 'Just a moment...' }), /16 characters/);
});

const words = (count: number) => 'word '.repeat(count);

test('a block page or an empty shell with some text is unreachable when the figure is missing', () => {
  const kind = (text: string) => classifyPage({ status: 200, text }, ['306']).kind;
  const shell = `Oregon.gov Menu Search Home About ${words(50)}`;
  assert.ok(shell.length > 200 && shell.length < 500);
  assert.equal(kind(shell), 'unreachable');
  for (const phrase of [
    'Verify you are human by completing the action below.',
    'Verifying you are human. This may take a few seconds.',
    'JUST A MOMENT...',
    'Access Denied. You do not have permission to view this page.',
    'Request unsuccessful. Incident ID: 1',
    // https://sos.oregon.gov/elections/Pages/access-restricted-block-page.aspx, sent with status 200
    'Oregon Secretary of State Security Restriction',
    'Your activity has exceeded our limits and cannot be processed at this time.',
    // https://unblock.federalregister.gov, where eCFR sends requests it blocks, with status 200
    'Your request has been flagged as potentially automated.',
  ])
    assert.equal(kind(`${phrase} ${words(200)}`), 'unreachable', phrase);
  assert.equal(kind(words(200)), 'changed');
});

test('a short page, or one with a block phrase, is ok while it holds its figure', () => {
  const kind = (text: string) => classifyPage({ status: 200, text }, ['306']).kind;
  assert.equal(kind(`$306 ${words(50)}`), 'ok');
  assert.equal(kind(`$306 Access denied? Call us. ${words(200)}`), 'ok');
});

test('a figure found only in an HTML comment is missing', () => {
  const text = htmlToText('<!-- old <p>$306</p> --><p>$310</p><!--> <p>$24</p> <!-- end -->');
  assert.equal(text, '$310 $24');
});

test('a comment adds no space, and a comment mark inside a script hides nothing', () => {
  assert.equal(htmlToText('<p>$<!-- -->306</p>'), '$306');
  assert.equal(htmlToText('<script>a = "<!--"</script><p>$306</p><!-- end -->'), '$306');
});

test('quote mark style and invisible characters do not matter', () => {
  const page = 'the household\u2019s \u201Cnet\u201D limit is 10\u200B percent, or $1,\uFEFF023';
  assert.deepEqual(missingFrom(page, ['household\'s "net" limit', '10 percent', '$1,023']), []);
  assert.deepEqual(missingFrom("a tenant's rent", ['a tenant\u2019s\u200B rent']), []);
  assert.deepEqual(missingFrom('10\u200B6', ['10']), ['10']);
});

test('a page that still shows one of its figures is the real page, however short', () => {
  const page = { status: 200, text: `$306 Access denied? Call us. ${words(50)}` };
  assert.deepEqual(classifyPage(page, ['$306', '$1,023']), { kind: 'changed', missing: ['$1,023'] });
});

test('htmlToText removes a comment that appears once another comment is taken out', () => {
  assert.equal(htmlToText('<p>Now $900</p><!<!-- a -->-- <b>was $850</b> -->'), 'Now $900');
});
