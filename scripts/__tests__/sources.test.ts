import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Program } from '../../types/program';
import {
  SourceRecords,
  coverageProblems,
  isDue,
  passedWarnings,
  sourceProblems,
  type SourceRecord,
} from '../lib/sources';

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

const program = (value: number, scheduled?: number): Program =>
  ({
    id: 'ohp',
    eligibility: {},
    estimated_annual_value: { min: value, max: value * 2, median: value * 1.5 },
    ...(scheduled === undefined
      ? {}
      : { benefit_schedule: { amounts: [{ condition: 'any', value: scheduled }] } }),
  }) as unknown as Program;

const paidProgram = program(100);
const zeroProgram = program(0);

test('a program needs a source for eligibility, and for any nonzero amount', () => {
  assert.equal(coverageProblems([], [paidProgram]).length, 2); // range 100/200/150
  assert.equal(coverageProblems([], [zeroProgram]).length, 1); // range 0/0/0
});

test('a nonzero benefit schedule needs a source; a zero one does not', () => {
  const problems = coverageProblems([], [program(0, 25)]);
  assert.equal(problems.length, 2);
  assert.ok(problems.some((p) => p.includes("'ohp.benefit_schedule'")), problems.join('; '));
  assert.equal(coverageProblems([], [program(0, 0)]).length, 1);
});

test('a schedule that only adds per person still needs a source', () => {
  const perPerson = {
    ...zeroProgram,
    benefit_schedule: { amounts: [], per_additional_person: 50 },
  } as unknown as Program;
  assert.equal(coverageProblems([], [perPerson]).length, 2);
});

test('covered fields have no coverage problem, across several records', () => {
  const records = [
    record({ covers: ['ohp.eligibility'] }),
    record({ id: 'amounts', covers: ['ohp.estimated_annual_value', 'ohp.benefit_schedule'] }),
  ];
  assert.deepEqual(coverageProblems(records, [program(100, 25)]), []);
});

test('isDue: 30 days ahead, and one year after checking when no date is known', () => {
  const r = { ...record(), checked_on: '2026-12-29', changes_on: '2027-10-01' };
  assert.equal(isDue(r, '2027-08-31'), false);
  assert.equal(isDue(r, '2027-09-01'), true);
  assert.equal(isDue({ ...r, changes_on: null }, '2027-11-28'), false);
  assert.equal(isDue({ ...r, changes_on: null }, '2027-11-29'), true);
});

test('warns once for each record whose change date has arrived', () => {
  const records = [
    record({ id: 'past', changes_on: '2026-12-29' }),
    record({ id: 'today', changes_on: '2027-01-01' }),
    record({ id: 'soon', changes_on: '2027-01-02' }),
    record({ id: 'undated', checked_on: '2020-01-01', changes_on: null }),
  ];
  const warnings = passedWarnings(records, '2027-01-01');
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /^past: .*2026-12-29/);
  assert.match(warnings[1], /^today: .*2027-01-01/);
});
