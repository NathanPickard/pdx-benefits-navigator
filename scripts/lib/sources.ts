/**
 * Source records: the official page each figure came from, when it was last
 * checked and when it may change. They stay out of the prompt and the browser.
 */
import { z } from 'zod';
import type { Program } from '../../types/program';
import { INCOME_TABLES } from '../../lib/incomeTables';

const SourceRecordSchema = z.strictObject({
  id: z.string().min(1),
  /** '<program-id>.<field>', 'tables.<income-table-id>' or 'tables.zip'. */
  covers: z.array(z.string()).min(1),
  url: z.url({ protocol: /^https?$/ }),
  checked_on: z.iso.date(),
  /** First day the figure may be wrong; null when no date is published. */
  changes_on: z.iso.date().nullable(),
  /** Text that must be on the page; empty only when check is 'manual'. */
  expect: z.array(z.string().regex(/\S/, 'expect text must not be blank')),
  check: z.enum(['auto', 'manual']),
  /** How a derived dollar range was worked out. */
  method: z.string().min(1).optional(),
});

export type SourceRecord = z.infer<typeof SourceRecordSchema>;

export const SourceRecords: z.ZodType<SourceRecord[]> = z.array(SourceRecordSchema);

const TABLE_TARGETS: ReadonlySet<string> = new Set(
  [...Object.keys(INCOME_TABLES), 'zip'].map((id) => `tables.${id}`),
);

function isKnownTarget(target: string, programs: readonly Program[]): boolean {
  if (target.startsWith('tables.')) return TABLE_TARGETS.has(target);
  const dot = target.indexOf('.');
  const program = programs.find((p) => p.id === target.slice(0, dot));
  return dot > 0 && program !== undefined && Object.hasOwn(program, target.slice(dot + 1));
}

/** What the schema can't see: clashes between records and against the data. */
export function sourceProblems(
  records: readonly SourceRecord[],
  programs: readonly Program[],
): string[] {
  const ids = records.map((r) => r.id);
  const duplicates = new Set(ids.filter((id, i) => ids.indexOf(id) !== i));
  return [
    ...[...duplicates].map((id) => `${id}: duplicate id`),
    ...records.flatMap((r) => [
      ...r.covers
        .filter((target) => !isKnownTarget(target, programs))
        .map((target) => `${r.id}: covers unknown target '${target}'`),
      ...(r.check === 'auto' && r.expect.length === 0
        ? [`${r.id}: an 'auto' check needs expect text`]
        : []),
    ]),
  ];
}
