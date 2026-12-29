/**
 * Rules and amounts checked against the official page named in each comment.
 * A failure means the data moved away from the page, or the page changed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { officialRange } from '../benefitSchedule.js';
import { PROGRAM_BY_ID } from '../programs.js';
import type { Program } from '../../types/program';

function programOf(id: string): Program {
  const program = PROGRAM_BY_ID.get(id);
  assert.ok(program, `no program with id ${id}`);
  return program;
}

const requirementsOf = (id: string): string =>
  (programOf(id).eligibility.other_requirements ?? []).join(' | ');

const scheduleValues = (id: string): number[] =>
  (programOf(id).benefit_schedule?.amounts ?? []).map((row) => row.value);

// ──── SNAP ────

test('SNAP pays the FY 2027 maximum allotments', () => {
  // https://www.fna.usda.gov/snap/allotment/cola (October 1, 2026 – September 30, 2027)
  assert.deepEqual(scheduleValues('snap'), [306, 562, 808, 1023, 1217, 1463, 1616, 1841]);
  assert.equal(programOf('snap').benefit_schedule?.per_additional_person, 225);
});

test('the SNAP range covers a small benefit and a household of 12', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-165-0060.pdf: 1 or 2 people get
  // at least $25 a month; a larger household can be approved for less.
  // https://www.fna.usda.gov/snap/allotment/cola: $225 for each person above 8.
  const [min, max] = officialRange(programOf('snap'));
  assert.ok(min <= 25 * 12, `minimum ${min} would raise a $25/month benefit`);
  assert.equal(max, (1841 + 4 * 225) * 12);
});

test('SNAP checks immigration status for each person and names the open routes', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx, "SNAP for non-citizens in Oregon"
  assert.equal(programOf('snap').eligibility.citizenship_status, undefined);
  const text = requirementsOf('snap');
  assert.match(text, /each person/);
  assert.match(text, /5 years/);
  assert.match(text, /COFA/);
  assert.match(text, /Cuban (and|or) Haitian entrants/i);
  assert.match(text, /'other'.*unknown/);
});

test('the SNAP work rule exempts people caring for a child under 14', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "18 to 64 years old and
  // don't have a child under age 14 on your SNAP case"
  assert.match(requirementsOf('snap'), /under age 14/);
});

test('SNAP carries the public charge notice and the legal help line', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "As of Sep. 18, 2026"
  assert.match(requirementsOf('snap'), /September 18, 2026.*public charge/);
  assert.match(requirementsOf('snap'), /800-520-5292/);
});
