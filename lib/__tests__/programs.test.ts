import { test } from 'node:test';
import assert from 'node:assert/strict';
import programsData from '../../data/programs.json';
import {
  HIDDEN_GEM_COUNT,
  PROGRAMS,
  PROGRAM_BY_ID,
  PROGRAM_COUNT,
  compareGemThenValue,
} from '../programs.js';

// ──── list, lookup and counts ────

test('PROGRAMS mirrors programs.json in order', () => {
  assert.deepEqual(
    PROGRAMS.map((p) => p.id),
    (programsData as { id: string }[]).map((p) => p.id)
  );
});

test('PROGRAM_COUNT is the number of programs', () => {
  assert.equal(PROGRAM_COUNT, PROGRAMS.length);
  assert.ok(PROGRAM_COUNT > 0);
});

test('HIDDEN_GEM_COUNT counts programs flagged hidden_gem', () => {
  const expected = PROGRAMS.filter((p) => p.hidden_gem).length;
  assert.equal(HIDDEN_GEM_COUNT, expected);
  assert.ok(HIDDEN_GEM_COUNT > 0);
});

test('PROGRAM_BY_ID finds every program by id', () => {
  assert.equal(PROGRAM_BY_ID.size, PROGRAM_COUNT);
  for (const p of PROGRAMS) assert.equal(PROGRAM_BY_ID.get(p.id), p);
  assert.equal(PROGRAM_BY_ID.get('not-a-program'), undefined);
});

// ──── compareGemThenValue ────

const row = (id: string, hiddenGem: boolean, value: number) => ({
  id,
  match: { estimated_annual_value: value },
  program: { hidden_gem: hiddenGem },
});

test('compareGemThenValue: hidden gems come first, then higher value', () => {
  // Arrange
  const rows = [
    row('federal-small', false, 500),
    row('gem-small', true, 100),
    row('federal-big', false, 9000),
    row('gem-big', true, 3000),
  ];

  // Act
  const ordered = [...rows].sort(compareGemThenValue).map((r) => r.id);

  // Assert
  assert.deepEqual(ordered, ['gem-big', 'gem-small', 'federal-big', 'federal-small']);
});

test('compareGemThenValue: equal rows compare as 0 so sort stays stable', () => {
  assert.equal(compareGemThenValue(row('a', true, 10), row('b', true, 10)), 0);
});

// ──── rules checked against official sources (Dec 2026) ────

const requirementsOf = (id: string): string =>
  (PROGRAM_BY_ID.get(id)?.eligibility.other_requirements ?? []).join(' | ');

test('SNAP uses Oregon’s 200% FPL gross income limit, not the federal 130%', () => {
  // oregon.gov/odhs/food: $2,660/month for one person (Mar 2026–Feb 2027) = 200% FPL.
  assert.equal(PROGRAM_BY_ID.get('snap')?.eligibility.income_max_pct_fpl, 200);
});

test('the property tax programs carry their official filing deadlines', () => {
  assert.match(requirementsOf('senior-prop-tax-deferral'), /April 15/);
  assert.match(requirementsOf('senior-prop-tax-deferral'), /county assessor/i);
  assert.match(requirementsOf('veterans-prop-tax-exempt'), /April 1\b/);
  assert.match(requirementsOf('veterans-prop-tax-exempt'), /county assessor/i);
});

test('Lifeline states income and program enrollment as alternatives', () => {
  assert.match(requirementsOf('lifeline'), /EITHER.*OR/);
});

test('eviction prevention uses the county’s 65% AMI limit', () => {
  // multco.us/info/how-access-emergency-rent-assistance (July 2026 – June 2027).
  const eligibility = PROGRAM_BY_ID.get('multco-eviction-prev')?.eligibility;
  assert.equal(eligibility?.income_basis, 'ami');
  assert.equal(eligibility?.income_max_pct, 65);
});

test('LIHEAP cites the FFY 2027 income table', () => {
  assert.match(requirementsOf('liheap-energy-trust'), /\$40,326/);
  assert.doesNotMatch(requirementsOf('liheap-energy-trust'), /38,384/);
});

test('Community Energy Project lists homeowners insurance', () => {
  assert.match(requirementsOf('cep-weatherization'), /homeowners insurance/i);
});

test('SNAP states the net-income-only rule for households with a member 60+ or disabled', () => {
  assert.match(requirementsOf('snap'), /net income test/i);
});
