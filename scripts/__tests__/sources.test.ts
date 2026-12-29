import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Program } from '../../types/program';
import { SourceRecords, sourceProblems, type SourceRecord } from '../lib/sources';

const programs = [{ id: 'ohp', eligibility: {} }] as unknown as Program[];

const record = (over: Partial<SourceRecord> = {}): SourceRecord => ({
  id: 'fpl',
  covers: ['ohp.eligibility', 'tables.fpl-2026', 'tables.zip'],
  url: 'https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines',
  checked_on: '2026-12-29',
  changes_on: '2027-01-13',
  expect: ['$15,960'],
  check: 'auto',
  ...over,
});

test('a valid record has no problems', () => {
  assert.deepEqual(SourceRecords.parse([record()]), [record()]);
  assert.deepEqual(sourceProblems([record()], programs), []);
});

test('a manual record may have no expected text', () => {
  assert.deepEqual(sourceProblems([record({ check: 'manual', expect: [] })], programs), []);
});

test('reports a duplicate id once', () => {
  const problems = sourceProblems([record(), record()], programs);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /fpl.*duplicate id/);
});

for (const target of ['nope.eligibility', 'ohp.benefit_schedule', 'tables.fpl-1999', 'ohp']) {
  test(`reports covers naming '${target}'`, () => {
    const problems = sourceProblems([record({ covers: [target] })], programs);
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes(`'${target}'`), problems[0]);
  });
}

test('reports an auto record with no expected text', () => {
  const problems = sourceProblems([record({ expect: [] })], programs);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /expect/);
});

const invalid: [string, Record<string, unknown>][] = [
  ['an impossible date', { checked_on: '2026-13-40' }],
  ['a non-URL', { url: 'see the county site' }],
  ['an empty covers list', { covers: [] }],
  ['an empty expected string', { expect: [''] }],
  ['a whitespace-only expected string', { expect: ['  '] }],
  ['a non-web URL', { url: 'ftp://example.org/limits.pdf' }],
  ['a misspelled key', { change_on: '2027-01-13' }],
];
for (const [name, over] of invalid) {
  test(`the schema rejects ${name}`, () => {
    assert.equal(SourceRecords.safeParse([{ ...record(), ...over }]).success, false);
  });
}
