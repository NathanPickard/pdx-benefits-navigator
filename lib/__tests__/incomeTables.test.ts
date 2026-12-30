import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_TABLE,
  INCOME_TABLES,
  incomeLimit,
  incomeTableProblem,
  renderIncomeTables,
} from '../incomeTables.js';
import { ELIGIBILITY_SYSTEM_PROMPT } from '../eligibility.js';
import type { Program } from '../../types/program.js';
import programs from '../../data/programs.json';

const limit = (e: object, n: number) => incomeLimit(e as Program['eligibility'], n);

test('FPL limits scale by the program percent', () => {
  assert.equal(limit({ income_max_pct_fpl: 200 }, 3), 54640);
  assert.equal(limit({ income_max_pct_fpl: 135 }, 3), 36882);
  assert.equal(limit({ income_max_pct_fpl: 100 }, 12), 78440);
});

test('SMI limits run to 12 people and split into the utility discount bands', () => {
  const smi = (pct: number, n: number) => limit({ income_basis: 'smi', income_max_pct: pct }, n);
  assert.deepEqual([9, 10, 11, 12].map((n) => smi(60, n)), [109346, 111672, 113999, 116325]);
  assert.deepEqual([15, 30, 45, 60].map((p) => smi(p, 4)), [19388, 38775, 58163, 77550]);
});

test('SMI 15, 30 and 45% columns are the published OHCS matrix values', () => {
  const smi = (pct: number, n: number) => limit({ income_basis: 'smi', income_max_pct: pct }, n);
  assert.equal(smi(15, 7), 26174);
  assert.equal(smi(45, 8), 80265);
  assert.equal(smi(15, 12), 29082);
  assert.deepEqual([30, 45].map((p) => smi(p, 12)), [58163, 87244]);
});

test('AMI limits run to 12 people', () => {
  const ami = (pct: number, n: number) => limit({ income_basis: 'ami', income_max_pct: pct }, n);
  const at = (n: number) => [30, 50, 60, 65, 80].map((p) => ami(p, n));
  assert.deepEqual(at(9), [61400, 89810, 107772, 116753, 143710]);
  assert.deepEqual(at(10), [67080, 94950, 113940, 123435, 151950]);
  assert.deepEqual(at(11), [72760, 100100, 120120, 130130, 160150]);
  assert.deepEqual(at(12), [78440, 105250, 126300, 136825, 168350]);
});

test('the AMI table has the 100% column that home buyers are held to', () => {
  // https://www.portland.gov/phb/documents/2026-income-and-rent-limits-phb/download; 11 and 12
  // people follow its 8% per person rule
  const ami = (n: number) => limit({ income_basis: 'ami', income_max_pct: 100 }, n);
  assert.deepEqual([1, 2, 4, 5, 10].map(ami), [89810, 102640, 128300, 138564, 189884]);
  assert.deepEqual([11, 12].map(ami), [1.56, 1.64].map((share) => Math.round(128300 * share)));
});

test('the Water Bureau uses its own table', () => {
  const water = { income_basis: 'ami', income_max_pct: 60, income_table: 'water-2026' };
  assert.deepEqual([1, 4, 7, 12].map((n) => limit(water, n)), [53928, 77004, 100080, 138540]);
  // Tier 2 monthly limits: $2,242 for 1 person, $4,496 for 8, add $322
  const tier2 = { ...water, income_max_pct: 30 };
  assert.deepEqual([1, 8, 12].map((n) => limit(tier2, n)), [2242 * 12, 4496 * 12, (4496 + 4 * 322) * 12]);
});

test('no table row means null, never a neighboring row', () => {
  assert.equal(limit({ income_basis: 'ami', income_max_pct: 60 }, 13), null);
  assert.equal(limit({ income_basis: 'ami', income_max_pct: 70 }, 2), null);
  assert.equal(limit({ income_max_pct_fpl: 200 }, 13), null);
  assert.equal(limit({ income_max_pct_fpl: 200 }, 0), null);
  assert.equal(limit({}, 2), null);
});

test('every table has 12 rows in every column', () => {
  for (const table of Object.values(INCOME_TABLES))
    for (const [pct, rows] of Object.entries(table.columns))
      assert.equal(rows.length, 12, `${table.id} ${pct}%`);
});

test('the current tables match their basis', () => {
  for (const [basis, id] of Object.entries(CURRENT_TABLE))
    assert.equal(INCOME_TABLES[id].basis, basis);
});

test('incomeTableProblem flags an unknown table or a basis mismatch', () => {
  const problem = (e: object) => incomeTableProblem(e as Program['eligibility']);
  assert.match(problem({ income_table: 'water-1999' }) ?? '', /unknown/);
  assert.match(problem({ income_basis: 'smi', income_table: 'water-2026' }) ?? '', /basis/);
  assert.match(problem({ income_table: 'water-2026' }) ?? '', /basis/);
  assert.equal(problem({ income_basis: 'ami', income_table: 'water-2026' }), null);
  assert.equal(problem({}), null);
});

test('incomeTableProblem flags a percent its table has no column for', () => {
  const problem = (e: object) => incomeTableProblem(e as Program['eligibility']);
  assert.match(problem({ income_basis: 'smi', income_max_pct: 70 }) ?? '', /no 70% column/);
  assert.match(problem({ income_basis: 'ami', income_max_pct: 45 }) ?? '', /no 45% column/);
  assert.match(
    problem({ income_basis: 'ami', income_max_pct: 80, income_table: 'water-2026' }) ?? '',
    /no 80% column/,
  );
  assert.equal(problem({ income_basis: 'smi', income_max_pct: 60 }), null);
  assert.equal(problem({ income_max_pct_fpl: 137 }), null);
});

test('the prompt prints every table a program uses', () => {
  for (const text of ['$15,960', '$40,326', '$116,325', '$53,928', '$123,435'])
    assert.ok(ELIGIBILITY_SYSTEM_PROMPT.includes(text), text);
});

test('only tables a program uses are rendered, plus FPL', () => {
  const none = renderIncomeTables([]);
  assert.ok(none.startsWith('==== 2026 FEDERAL POVERTY LEVEL'));
  assert.ok(!none.includes('$53,928'));
  assert.ok(!none.includes('$40,326'));
});

test('the FPL table prints a column for each percent a program uses', () => {
  const rendered = renderIncomeTables(programs as Program[]);
  const header = rendered.split('\n').find((line) => line.startsWith('Household |')) ?? '';
  const printed = header.split(' | ').slice(1).map((cell) => parseInt(cell, 10));
  for (const pct of [100, 135, 185, 200, 300, 305]) assert.ok(printed.includes(pct), `${pct}%`);
});

test('the FPL table prints the percents that OHP routes name in their text', () => {
  // The model borrows a neighboring column when the one a rule names is missing.
  const ohp = (programs as Program[]).find((p) => p.id === 'ohp');
  const named = (ohp?.eligibility.other_requirements ?? [])
    .flatMap((rule) => [...rule.matchAll(/(\d+)%/g)].map((m) => Number(m[1])));
  const rendered = renderIncomeTables(programs as Program[]);
  const header = rendered.split('\n').find((line) => line.startsWith('Household |')) ?? '';
  assert.ok(named.includes(138));
  for (const pct of new Set(named)) assert.ok(header.includes(` ${pct}%`), `no ${pct}% column`);
  assert.ok(rendered.includes('$22,025'), '138% for one person');
});
