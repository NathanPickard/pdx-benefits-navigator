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
