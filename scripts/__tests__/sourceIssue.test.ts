import { test } from 'node:test';
import assert from 'node:assert/strict';

import { planIssue, tooManyUnreachable, type SourceReport } from '../lib/sourceIssue';
import type { SourceRecord } from '../lib/sources';

const record = (id: string, over: Partial<SourceRecord> = {}): SourceRecord => ({
  id,
  covers: ['ohp.eligibility'],
  url: `https://example.gov/${id}`,
  checked_on: '2026-12-29',
  changes_on: '2027-01-13',
  expect: ['$306'],
  check: 'auto',
  ...over,
});
const report = (over: Partial<SourceReport> = {}): SourceReport => ({
  due: [],
  changed: [],
  unreachable: [],
  autoCount: 12,
  ...over,
});

/** The body of a new issue for this report. */
function newBody(of: SourceReport): string {
  const action = planIssue(of, null);
  assert.equal(action.action, 'create');
  return 'body' in action ? action.body : '';
}
const openIssue = (of: SourceReport) => ({ number: 7, body: newBody(of) });
const linesWith = (body: string, text: string) => body.split('\n').filter((l) => l.includes(text));

test('nothing due or changed opens no issue, even with pages that could not be opened', () => {
  assert.deepEqual(planIssue(report({ unreachable: [record('blocked')] }), null), { action: 'none' });
});

test('a due source opens an issue with its id, fields, address and date', () => {
  const covers = ['ohp.eligibility', 'tables.fpl-2026'];
  const body = newBody(report({ due: [record('fpl', { covers })] }));
  const [entry] = linesWith(body, '[fpl]');
  assert.match(entry, /<https:\/\/example\.gov\/fpl>/);
  assert.match(body, /- \*\*ohp\*\*\n/);
  assert.match(entry, /`eligibility`, `tables\.fpl-2026`/);
  assert.match(entry, /from Jan 13, 2027/);
  assert.match(body, /<!-- sources: fpl -->/);
});

test('a due source with no published change date shows when it was last checked', () => {
  const body = newBody(report({ due: [record('old', { changes_on: null, checked_on: '2026-01-05' })] }));
  assert.match(linesWith(body, '[old]')[0], /last checked Jan 5, 2026/);
});

test('a changed source shows the missing text as code, and where the page now leads', () => {
  const changed = [
    { record: record('credit'), missing: ['$31,550', '$0'], movedTo: 'https://example.gov/new?session=1' },
  ];
  const [entry] = linesWith(newBody(report({ changed })), '[credit]');
  assert.match(entry, /missing `\$31,550`, `\$0`/);
  assert.match(entry, /now leads to <https:\/\/example\.gov\/new>/);
  assert.match(newBody(report({ changed })), /`url` if the page moved/);
});

test('a changed source whose page is gone says that, not what is missing or where it leads', () => {
  const movedTo = 'https://example.gov/not-found';
  const changed = [{ record: record('credit'), missing: ['$31,550'], gone: true as const, movedTo }];
  const [entry] = linesWith(newBody(report({ changed })), '[credit]');
  assert.match(entry, /: the page is gone\. Covers `eligibility`/);
  assert.doesNotMatch(entry, /missing|not-found/);
});

test('a due source that is checked by hand says so, and an automatic one does not', () => {
  const body = newBody(report({ due: [record('by-hand', { check: 'manual' }), record('fpl')] }));
  const byHand = /from Jan 13, 2027; check by hand, the script doesn't open it\. Covers/;
  assert.match(linesWith(body, '[by-hand]')[0], byHand);
  assert.doesNotMatch(linesWith(body, '[fpl]')[0], /by hand/);
});

test('a source that is both due and changed is listed once, as changed', () => {
  const both = record('both');
  const body = newBody(report({ due: [both], changed: [{ record: both, missing: ['$306'] }] }));
  assert.equal(linesWith(body, '[both]').length, 1);
  assert.match(linesWith(body, '[both]')[0], /missing `\$306`/);
  assert.match(body, /<!-- sources: both -->/);
});

test('sources are grouped by program, the earliest date first', () => {
  const wallet = { covers: ['wallet.eligibility'] };
  const body = newBody(
    report({
      due: [
        record('wallet-late', { ...wallet, changes_on: '2027-01-20' }),
        record('ohp-page'),
        record('wallet-early', { ...wallet, changes_on: '2027-01-01' }),
      ],
    }),
  );
  const order = ['**wallet**', '[wallet-early]', '[wallet-late]', '**ohp**', '[ohp-page]'];
  const positions = order.map((text) => body.indexOf(text));
  assert.ok(!positions.includes(-1));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test('pages that could not be opened are named in the issue but not counted as listed', () => {
  const body = newBody(report({ due: [record('fpl')], unreachable: [record('blocked')] }));
  assert.match(body, /Could not open \(1\)[\s\S]*\[blocked\]\(<https:\/\/example\.gov\/blocked>\)/);
  assert.match(body, /<!-- sources: fpl -->/);
});

test('the same sources update the open issue without a comment', () => {
  const same = report({ due: [record('fpl')], changed: [{ record: record('credit'), missing: ['$1'] }] });
  assert.deepEqual(planIssue(same, openIssue(same)), { action: 'update', number: 7, body: newBody(same) });
});

test('a source that joins the open issue is named in a comment, and only that one', () => {
  const before = report({ due: [record('fpl')] });
  const after = report({ due: [record('fpl'), record('fpl-new')] });
  const action = planIssue(after, openIssue(before));
  assert.equal(action.action, 'update');
  const comment = 'comment' in action ? (action.comment ?? '') : '';
  assert.match(comment, /\[fpl-new\]/);
  assert.doesNotMatch(comment, /\[fpl\]/);
});

/** Runs the check once a week on the same issue, and returns the comment each week adds. */
function weeklyComments(...weeks: SourceReport[]): (string | undefined)[] {
  const [first, ...rest] = weeks;
  let open = openIssue(first);
  return rest.map((week) => {
    const action = planIssue(week, open);
    assert.equal(action.action, 'update');
    if (action.action !== 'update') return undefined;
    open = { ...open, body: action.body };
    return action.comment;
  });
}
const credit = record('credit');
const creditChanged = [{ record: credit, missing: ['$1'] }];

test('a due source whose page then changes is named in a comment once, and only that one', () => {
  const due = [record('fpl'), credit];
  const [first, second] = weeklyComments(
    report({ due }),
    report({ due, changed: creditChanged }),
    report({ due, changed: creditChanged }),
  );
  assert.match(first ?? '', /### Changed \(1\)[\s\S]*\[credit\]/);
  assert.doesNotMatch(first ?? '', /\[fpl\]|Due for a check/);
  assert.equal(second, undefined);
});

test('a changed source is not announced again after weeks when its page could not be opened', () => {
  const away = { unreachable: [credit] };
  const changed = report({ changed: creditChanged });
  assert.deepEqual(weeklyComments(changed, report(away), report(away), changed), [undefined, undefined, undefined]);
  const due = [credit];
  const dueAndChanged = report({ due, changed: creditChanged });
  assert.deepEqual(weeklyComments(dueAndChanged, report({ due, ...away }), dueAndChanged), [undefined, undefined]);
});

test('a due source that changed, was fixed, then changes again is announced again', () => {
  const due = [credit];
  const changed = report({ due, changed: creditChanged });
  const [fixed, again] = weeklyComments(changed, report({ due }), changed);
  assert.equal(fixed, undefined);
  assert.match(again ?? '', /\[credit\]/);
});

test('a changed source that is later due is named in a comment once', () => {
  const changed = report({ changed: creditChanged });
  const due = report({ due: [credit] });
  const [first, second] = weeklyComments(changed, due, due);
  assert.match(first ?? '', /### Due for a check \(1\)[\s\S]*\[credit\]/);
  assert.equal(second, undefined);
  const away = report({ unreachable: [credit] });
  const [whileAway, back] = weeklyComments(changed, away, due);
  assert.equal(whileAway, undefined);
  assert.match(back ?? '', /\[credit\]/);
});

test('a source that left the list does not cause a comment', () => {
  const before = report({ due: [record('fpl'), record('fixed')] });
  const action = planIssue(report({ due: [record('fpl')] }), openIssue(before));
  assert.equal(action.action, 'update');
  assert.ok(!('comment' in action));
  assert.ok('body' in action && !action.body.includes('fixed'));
});

test('an open issue whose list was edited away names every source again', () => {
  const action = planIssue(report({ due: [record('fpl')] }), { number: 7, body: 'Edited by hand' });
  assert.match('comment' in action ? (action.comment ?? '') : '', /\[fpl\]/);
});

test('nothing due or changed closes the open issue', () => {
  const open = openIssue(report({ due: [record('fpl')] }));
  const action = planIssue(report(), open);
  assert.equal(action.action, 'close');
  assert.equal('number' in action && action.number, 7);
});

test('the closing comment names pages that could not be opened, since those were not checked', () => {
  const open = openIssue(report({ due: [record('fpl')] }));
  const action = planIssue(report({ unreachable: [record('blocked')] }), open);
  assert.equal(action.action, 'close');
  const comment = 'comment' in action ? (action.comment ?? '') : '';
  assert.match(comment, /^Nothing is due or changed now\..*\[blocked\]/);
});

test('a listed source whose page then cannot be opened keeps the issue open', () => {
  const open = openIssue(report({ changed: [{ record: credit, missing: ['$1'] }] }));
  const action = planIssue(report({ unreachable: [credit, record('blocked')] }), open);
  assert.equal(action.action, 'update');
  assert.ok(!('comment' in action));
  const body = 'body' in action ? action.body : '';
  assert.match(body, /### Listed earlier, not checked this week \(1\)[\s\S]*\[credit\].*Covers `eligibility`/);
  assert.equal(linesWith(body, '[credit]').length, 1);
  assert.match(body, /### Could not open \(1\)[\s\S]*\[blocked\]/);
  assert.match(body, /<!-- sources: credit -->/);
});

test('a listed source that could not be opened for a week returns without a comment', () => {
  const due = [record('fpl')];
  const changed = [{ record: record('credit'), missing: ['$1'] }];
  const away = planIssue(report({ due, unreachable: [record('credit')] }), openIssue(report({ due, changed })));
  const body = 'body' in away ? away.body : '';
  assert.match(body, /<!-- sources: fpl,credit -->/);
  const back = planIssue(report({ due, changed }), { number: 7, body });
  assert.equal(back.action, 'update');
  assert.ok(!('comment' in back));
});

test('a listed source leaves once its page opens and shows the text', () => {
  const open = openIssue(report({ changed: [{ record: credit, missing: ['$1'] }] }));
  const away = planIssue(report({ unreachable: [credit] }), open);
  const body = 'body' in away ? away.body : '';
  assert.equal(planIssue(report(), { number: 7, body }).action, 'close');
});

test('an issue is not closed by a check that could not open most pages', () => {
  const open = openIssue(report({ due: [record('fpl')] }));
  const unreachable = ['a', 'b', 'c', 'd'].map((id) => record(id));
  assert.deepEqual(planIssue(report({ unreachable }), open), { action: 'none' });
});

test('more than a quarter of the automatic sources is too many', () => {
  const unreachable = ['a', 'b', 'c', 'd'].map((id) => record(id));
  assert.equal(tooManyUnreachable(report({ unreachable: unreachable.slice(1) })), false);
  assert.equal(tooManyUnreachable(report({ unreachable })), true);
});
