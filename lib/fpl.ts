import { CURRENT_TABLE, INCOME_TABLES } from './incomeTables';

const [ONE_PERSON, TWO_PEOPLE] = INCOME_TABLES[CURRENT_TABLE.fpl].columns[100];

/**
 * Annual Federal Poverty Level for a household of `size` people. Unlike
 * incomeLimit, this keeps applying the per-person increment past the last row.
 */
export function fplFor(size: number): number {
  return ONE_PERSON + Math.max(0, size - 1) * (TWO_PEOPLE - ONE_PERSON);
}
