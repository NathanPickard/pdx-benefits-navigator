/**
 * Every income table a program can be screened against, its year, and the limit
 * for a program and household size. The system prompt renders these tables and
 * lib/fpl.ts reads the FPL one, so a new year is edited here only.
 */
import type { IncomeTableId, Program } from '../types/program';

export type { IncomeTableId };

type IncomeBasis = 'fpl' | 'smi' | 'ami';

export interface IncomeTable {
  id: IncomeTableId;
  basis: IncomeBasis;
  /** First line is the prompt heading; the other lines are notes printed under it. */
  title: string;
  /** Annual limits by percent column; index 0 is a household of 1, index 11 a household of 12. */
  columns: Readonly<Record<number, readonly number[]>>;
}

/**
 * FPL percents that program rules name in their text rather than in
 * income_max_pct_fpl (OHP's adult, pregnancy, special-needs, cancer and veteran
 * routes). Printed so the model never borrows the 135% or 185% column for them.
 */
const RULE_TEXT_FPL_PERCENTS = [138, 190, 205, 250, 400] as const;

/** The largest household the intake accepts (household_size in lib/intakeSchema.ts). */
export const MAX_HOUSEHOLD = 12;

const bySize = (limitFor: (size: number) => number): readonly number[] =>
  Array.from({ length: MAX_HOUSEHOLD }, (_, i) => limitFor(i + 1));

// 2026 HHS Poverty Guidelines, 48 contiguous states & DC.
const FPL_BASE = 15960;
const FPL_PER_PERSON = 5680;

// Published 60% of Oregon SMI, FFY2027 (OHCS Energy Assistance Operations Manual).
const SMI_60 = [
  40326, 52734, 65142, 77550, 89958, 102366, 104693, 107019, 109346, 111672, 113999, 116325,
];

// The 15, 30 and 45% columns are the income band limits in the same manual's
// benefit matrix, which differ from scaling the 60% column by $1 in places.
const SMI_15 = [
  10082, 13184, 16286, 19388, 22490, 25592, 26174, 26755, 27337, 27918, 28500, 29082,
];
const SMI_30 = [
  20163, 26367, 32571, 38775, 44979, 51183, 52347, 53510, 54673, 55836, 57000, 58163,
];
const SMI_45 = [
  30245, 39551, 48857, 58163, 67469, 76775, 78520, 80265, 82010, 83754, 85499, 87244,
];

/** The bands the manual does not publish, scaled from its 60% column. */
const smiColumn = (pct: number): readonly number[] =>
  SMI_60.map((limit) => Math.round((limit * pct) / 60));

// Portland Water Bureau monthly limits, valid until July 2027.
const WATER_TIER_1 = { base: 4494, perPerson: 641 };
const WATER_TIER_2 = { base: 2242, perPerson: 322 };
const waterYearly = ({ base, perPerson }: { base: number; perPerson: number }) =>
  bySize((size) => (base + (size - 1) * perPerson) * 12);

export const INCOME_TABLES: Readonly<Record<IncomeTableId, IncomeTable>> = {
  'fpl-2026': {
    id: 'fpl-2026',
    basis: 'fpl',
    title: [
      '2026 FEDERAL POVERTY LEVEL (FPL)',
      'Official 2026 HHS Poverty Guidelines, 48 contiguous states & DC (Federal Register notice 2026-00755, effective Jan 13, 2026).',
      `Add $${FPL_PER_PERSON.toLocaleString('en-US')} to the 100% limit per additional person.`,
    ].join('\n'),
    columns: { 100: bySize((size) => FPL_BASE + (size - 1) * FPL_PER_PERSON) },
  },
  'smi-ffy2027': {
    id: 'smi-ffy2027',
    basis: 'smi',
    title: [
      'OREGON STATE MEDIAN INCOME (SMI), FFY2027',
      'Maximum annual gross household income by percent of Oregon SMI, for energy assistance and utility bill discounts.',
    ].join('\n'),
    columns: {
      5: smiColumn(5),
      10: smiColumn(10),
      15: SMI_15,
      20: smiColumn(20),
      30: SMI_30,
      45: SMI_45,
      60: SMI_60,
    },
  },
  // Sizes 1-10 are published. The 30% column is the general table; HOME and CDBG
  // funded programs use lower figures for 7 and 8 people ($47,750 and $50,850),
  // and no program here screens at 30%.
  'ami-2026': {
    id: 'ami-2026',
    basis: 'ami',
    title: [
      'PORTLAND-AREA HUD INCOME LIMITS (AMI / MEDIAN FAMILY INCOME), FY2026',
      'Portland-Vancouver-Hillsboro OR-WA MSA, effective May 1, 2026 (4-person median family income $128,300).',
      "Rows for 11 and 12 people are derived with the Portland Housing Bureau's 8% per person rule, not published.",
    ].join('\n'),
    columns: {
      30: [26950, 30800, 34650, 38500, 41600, 44700, 50040, 55720, 61400, 67080, 72760, 78440],
      50: [44950, 51350, 57750, 64150, 69300, 74450, 79550, 84700, 89810, 94950, 100100, 105250],
      60: [53940, 61620, 69300, 76980, 83160, 89340, 95460, 101640, 107772, 113940, 120120, 126300],
      65: [58435, 66755, 75075, 83395, 90090, 96785, 103415, 110110, 116753, 123435, 130130, 136825],
      80: [71900, 82150, 92400, 102650, 110900, 119100, 127300, 135500, 143710, 151950, 160150, 168350],
      100: [89810, 102640, 115470, 128300, 138564, 148828, 159092, 169356, 179620, 189884, 200148, 210412],
    },
  },
  'water-2026': {
    id: 'water-2026',
    basis: 'ami',
    title: [
      'PORTLAND WATER BUREAU INCOME LIMITS, valid until July 2027',
      "The Water Bureau's own table for its financial assistance: Tier 1 is the 60% column, Tier 2 the 30% column.",
    ].join('\n'),
    columns: { 30: waterYearly(WATER_TIER_2), 60: waterYearly(WATER_TIER_1) },
  },
};

/** The table a program uses when it does not name one. */
export const CURRENT_TABLE: Readonly<Record<IncomeBasis, IncomeTableId>> = {
  fpl: 'fpl-2026',
  smi: 'smi-ffy2027',
  ami: 'ami-2026',
};

/** The table and percent a program is screened at; null when it has no table-based limit. */
function tableFor(e: Program['eligibility']): { table: IncomeTable; pct: number } | null {
  const basis = e.income_basis ?? 'fpl';
  const pct = basis === 'fpl' ? e.income_max_pct_fpl : e.income_max_pct;
  if (pct === undefined) return null;
  return { table: INCOME_TABLES[e.income_table ?? CURRENT_TABLE[basis]], pct };
}

/** FPL percents scale the 100% column; SMI and AMI only have their listed columns. */
function limitAt(table: IncomeTable, pct: number, householdSize: number): number | null {
  if (table.basis !== 'fpl') return table.columns[pct]?.[householdSize - 1] ?? null;
  const full = table.columns[100][householdSize - 1];
  return full === undefined ? null : Math.round((full * pct) / 100);
}

/** null when the program has no table-based limit or the table has no such row. */
export function incomeLimit(e: Program['eligibility'], householdSize: number): number | null {
  const found = tableFor(e);
  return found && limitAt(found.table, found.pct, householdSize);
}

/** Why a program's income table or percent cannot be used, or null when it can. */
export function incomeTableProblem(e: Program['eligibility']): string | null {
  const programBasis = e.income_basis ?? 'fpl';
  if (e.income_table !== undefined) {
    if (!Object.hasOwn(INCOME_TABLES, e.income_table))
      return `unknown income_table '${e.income_table}'`;
    const { basis } = INCOME_TABLES[e.income_table];
    if (basis !== programBasis)
      return `income_table '${e.income_table}' has basis '${basis}' but the program's is '${programBasis}'`;
  }
  // FPL percents scale one column, so any percent works there.
  const found = programBasis === 'fpl' ? null : tableFor(e);
  return found && !Object.hasOwn(found.table.columns, found.pct)
    ? `income table '${found.table.id}' has no ${found.pct}% column`
    : null;
}

function renderTable(table: IncomeTable, programs: readonly Program[]): string {
  const users = programs.flatMap((p) => {
    const found = tableFor(p.eligibility);
    return found?.table.id === table.id ? [{ id: p.id, pct: found.pct }] : [];
  });
  // FPL publishes one column; print the percents programs and their rules use next to it.
  const percents = [
    ...new Set([
      ...Object.keys(table.columns).map(Number),
      ...(table.basis === 'fpl' ? [...RULE_TEXT_FPL_PERCENTS, ...users.map((u) => u.pct)] : []),
    ]),
  ].sort((a, b) => a - b);
  const rows = bySize((size) => size).map((size) =>
    [
      size,
      ...percents.map((pct) => `$${limitAt(table, pct, size)?.toLocaleString('en-US')}`),
    ].join(' | '),
  );
  const [heading, ...notes] = table.title.split('\n');

  return [
    `==== ${heading} ====`,
    ...notes,
    `Table id "${table.id}". Programs: ${users.map((u) => u.id).join(', ') || 'none'}.`,
    ['Household', ...percents.map((pct) => `${pct}%`)].join(' | '),
    ...rows,
  ].join('\n');
}

/** The tables the programs use, as prompt text. FPL is always included. */
export function renderIncomeTables(programs: readonly Program[]): string {
  const used = new Set([
    CURRENT_TABLE.fpl,
    ...programs.flatMap((p) => tableFor(p.eligibility)?.table.id ?? []),
  ]);
  return Object.values(INCOME_TABLES)
    .filter((table) => used.has(table.id))
    .map((table) => renderTable(table, programs))
    .join('\n\n');
}
