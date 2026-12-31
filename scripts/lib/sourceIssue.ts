/** Decides what the weekly check does with its one GitHub issue, and writes the text. */
import { dueDate, type SourceRecord } from './sources';

export interface ChangedSource {
  record: SourceRecord;
  missing: string[];
  /** Where the address now leads, when that is another path. */
  movedTo?: string;
}

export interface SourceReport {
  due: SourceRecord[];
  changed: ChangedSource[];
  unreachable: SourceRecord[];
  /** How many records are checked automatically. */
  autoCount: number;
}

export type IssueAction =
  | { action: 'none' }
  | { action: 'create'; body: string }
  | { action: 'update'; number: number; body: string; comment?: string }
  | { action: 'close'; number: number; comment: string };

/** The share of automatic sources that may fail to open before the check itself counts as failed. */
const MAX_UNREACHABLE_SHARE = 1 / 4;

export function tooManyUnreachable({ unreachable, autoCount }: SourceReport): boolean {
  return unreachable.length > autoCount * MAX_UNREACHABLE_SHARE;
}

const INSTRUCTIONS = `The weekly check found program data that needs a look. For each source:

1. Open the page and compare it with the fields listed.
2. If a figure changed, fix it in \`data/programs.seed.json\` and run \`npm run merge\`. Fields under \`tables\` are in \`lib/incomeTables.ts\` or \`data/zip-residency.json\`.
3. In \`data/sources.json\`, update \`checked_on\`, \`changes_on\` and \`expect\`. The source then leaves this list at the next check.

If the new figure isn't published yet, leave the source on the list. This text is replaced every week, so put notes in a comment.`;

interface Entry {
  record: SourceRecord;
  /** One line of Markdown. */
  line: string;
}

function shortDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const link = ({ id, url }: SourceRecord) => `[${id}](<${url}>)`;

/** As code, because GitHub reads "$1 ... $2" in plain text as a formula. */
const codeList = (texts: readonly string[]) => texts.map((text) => `\`${text}\``).join(', ');

/** Without the query, which can be long or hold a session id. */
function withoutQuery(url: string): string {
  const { origin, pathname } = new URL(url);
  return origin + pathname;
}

const programOf = ({ covers }: SourceRecord) => covers[0].split('.')[0];

/** The fields without the program's own name, which is the heading above them. */
function fieldList(record: SourceRecord): string {
  const prefix = `${programOf(record)}.`;
  return codeList(record.covers.map((f) => (f.startsWith(prefix) ? f.slice(prefix.length) : f)));
}

function changedEntry({ record, missing, movedTo }: ChangedSource): Entry {
  const moved = movedTo ? `; now leads to <${withoutQuery(movedTo)}>` : '';
  const line = `${link(record)}: missing ${codeList(missing)}${moved}. Covers ${fieldList(record)}`;
  return { record, line };
}

function dueEntry(record: SourceRecord): Entry {
  const when = record.changes_on
    ? `from ${shortDate(record.changes_on)}`
    : `last checked ${shortDate(record.checked_on)}`;
  return { record, line: `${link(record)}: ${when}. Covers ${fieldList(record)}` };
}

/** Changed sources first. One that is also due is listed once, as changed. */
function entriesOf({ due, changed }: SourceReport): { changed: Entry[]; due: Entry[] } {
  const changedIds = new Set(changed.map(({ record }) => record.id));
  return {
    changed: changed.map(changedEntry),
    due: due.filter(({ id }) => !changedIds.has(id)).map(dueEntry),
  };
}

/** A list grouped by program, the earliest date first. */
function groupedList(entries: readonly Entry[]): string {
  const byDate = [...entries].sort((a, b) => dueDate(a.record).localeCompare(dueDate(b.record)));
  return [...new Set(byDate.map(({ record }) => programOf(record)))]
    .map((program) => {
      const lines = byDate.filter(({ record }) => programOf(record) === program).map(({ line }) => `  - ${line}`);
      return [`- **${program}**`, ...lines].join('\n');
    })
    .join('\n');
}

function section(title: string, note: string, entries: readonly Entry[]): string[] {
  return entries.length ? [`### ${title} (${entries.length})\n\n${note}\n\n${groupedList(entries)}`] : [];
}

function sections(changed: readonly Entry[], due: readonly Entry[]): string[] {
  return [
    ...section('Changed', 'The page no longer shows text it had when we last checked it.', changed),
    ...section('Due for a check', 'The figures may be out of date from the date shown.', due),
  ];
}

function unreachableSection(unreachable: readonly SourceRecord[]): string[] {
  if (!unreachable.length) return [];
  const note =
    'Not checked this week; the workflow log has the reasons. If a page keeps refusing, check it by hand and set its `check` to `manual`.';
  return [`### Could not open (${unreachable.length})\n\n${note}\n\n${unreachable.map(link).join(', ')}`];
}

/** The ids an earlier run listed in the issue. */
function listedIds(body: string): ReadonlySet<string> {
  const [, ids = ''] = /<!-- sources: (.*?) -->/.exec(body) ?? [];
  return new Set(ids.split(','));
}

function closingComment(unreachable: readonly SourceRecord[]): string {
  const notChecked = unreachable.length
    ? ` These pages could not be opened, so they were not checked: ${unreachable.map(link).join(', ')}.`
    : '';
  return `Nothing is due or changed any more.${notChecked}`;
}

/** `open` is the issue from an earlier run, if it is still open. */
export function planIssue(
  report: SourceReport,
  open: { number: number; body: string } | null,
): IssueAction {
  const { changed, due } = entriesOf(report);
  const listed = [...changed, ...due];

  if (!listed.length) {
    // A check that could not read the pages can't say that all is well.
    if (!open || tooManyUnreachable(report)) return { action: 'none' };
    return { action: 'close', number: open.number, comment: closingComment(report.unreachable) };
  }

  const body = [
    INSTRUCTIONS,
    ...sections(changed, due),
    ...unreachableSection(report.unreachable),
    `<!-- sources: ${listed.map(({ record }) => record.id).join(',')} -->`,
  ].join('\n\n');
  if (!open) return { action: 'create', body };

  const before = listedIds(open.body);
  const isNew = ({ record }: Entry) => !before.has(record.id);
  // GitHub sends no email when only the text of an issue changes.
  const comment = listed.some(isNew)
    ? ['New this week:', ...sections(changed.filter(isNew), due.filter(isNew))].join('\n\n')
    : undefined;
  return { action: 'update', number: open.number, body, ...(comment && { comment }) };
}
