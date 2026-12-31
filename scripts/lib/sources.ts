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

function hasAmount({ estimated_annual_value: v }: Program): boolean {
  return v.min !== 0 || v.max !== 0 || v.median !== 0;
}

function hasScheduledAmount({ benefit_schedule: s }: Program): boolean {
  if (!s) return false;
  return Boolean(s.per_additional_person) || s.amounts.some((a) => a.value !== 0);
}

/** Every program's rules, and every amount it shows, need a source record. */
export function coverageProblems(
  records: readonly SourceRecord[],
  programs: readonly Program[],
): string[] {
  const covered = new Set(records.flatMap((r) => r.covers));
  return programs.flatMap((p) =>
    [
      'eligibility',
      ...(hasAmount(p) ? ['estimated_annual_value'] : []),
      ...(hasScheduledAmount(p) ? ['benefit_schedule'] : []),
    ]
      .map((field) => `${p.id}.${field}`)
      .filter((target) => !covered.has(target))
      .map((target) => `no source record covers '${target}'`),
  );
}

/** One year after checking, for figures with no published change date. */
function yearAfter(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next.toISOString().slice(0, 10);
}

function daysBefore(date: string, days: number): string {
  const earlier = new Date(`${date}T00:00:00Z`);
  earlier.setUTCDate(earlier.getUTCDate() - days);
  return earlier.toISOString().slice(0, 10);
}

/** The day the figure may be wrong, or a year after checking when no date is published. */
export function dueDate({ changes_on, checked_on }: SourceRecord): string {
  return changes_on ?? yearAfter(checked_on);
}

const DEFAULT_LEAD_DAYS = 30;

/** True from `leadDays` before the record's change date, or its first anniversary. */
export function isDue(
  record: SourceRecord,
  today: string,
  leadDays: number = DEFAULT_LEAD_DAYS,
): boolean {
  return today >= daysBefore(dueDate(record), leadDays);
}

/** A line for each record whose published change date has arrived. */
export function passedWarnings(records: readonly SourceRecord[], today: string): string[] {
  return records
    .filter((r) => r.changes_on !== null && isDue(r, today, 0))
    .map((r) => `${r.id}: may be out of date since ${r.changes_on}`);
}
