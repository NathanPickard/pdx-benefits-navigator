/** Decides what the weekly check does with its one GitHub issue, and writes the text. */
import { dueDate, type SourceRecord } from './sources';

export interface ChangedSource {
  record: SourceRecord;
  missing: string[];
  /** The site says the page no longer exists. */
  gone?: true;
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

1. Open the page and compare it with the fields listed. If the page is gone, find the one that replaced it.
2. If a figure changed, fix it in \`data/programs.seed.json\` and run \`npm run merge\`. Fields under \`tables\` are in \`lib/incomeTables.ts\` or \`data/zip-residency.json\`.
3. In \`data/sources.json\`, update \`checked_on\`, \`changes_on\` and \`expect\`, and \`url\` if the page moved. The source then leaves this list at the next check, unless the script needs to open its page and can't.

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

function changedEntry({ record, missing, gone, movedTo }: ChangedSource): Entry {
  const moved = movedTo ? `; now leads to <${withoutQuery(movedTo)}>` : '';
  const what = gone ? 'the page is gone' : `missing ${codeList(missing)}${moved}`;
  return { record, line: `${link(record)}: ${what}. Covers ${fieldList(record)}` };
}

function dueEntry(record: SourceRecord): Entry {
  const when = record.changes_on
    ? `from ${shortDate(record.changes_on)}`
    : `last checked ${shortDate(record.checked_on)}`;
  const byHand = record.check === 'manual' ? "; check by hand, the script doesn't open it" : '';
  return { record, line: `${link(record)}: ${when}${byHand}. Covers ${fieldList(record)}` };
}

interface Entries {
  changed: Entry[];
  due: Entry[];
  /** Listed by an earlier run, and not opened this week, so nothing shows that they are fine now. */
  notChecked: Entry[];
}

/** Each source once: as changed before due, and as due before not checked. */
function entriesOf({ due, changed, unreachable }: SourceReport, before: ReadonlySet<string>): Entries {
  const changedIds = new Set(changed.map(({ record }) => record.id));
  const dueIds = new Set(due.map(({ id }) => id));
  return {
    changed: changed.map(changedEntry),
    due: due.filter(({ id }) => !changedIds.has(id)).map(dueEntry),
    notChecked: unreachable
      .filter(({ id }) => before.has(id) && !dueIds.has(id))
      .map((record) => ({ record, line: `${link(record)}. Covers ${fieldList(record)}` })),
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

const IF_REFUSED = 'If a page keeps refusing, check it by hand and set its `check` to `manual`.';

function section(title: string, note: string, entries: readonly Entry[]): string[] {
  return entries.length ? [`### ${title} (${entries.length})\n\n${note}\n\n${groupedList(entries)}`] : [];
}

function sections({ changed, due, notChecked }: Entries): string[] {
  return [
    ...section('Changed', 'The page is gone, or no longer shows text it had when we last checked it.', changed),
    ...section('Due for a check', 'The figures may be out of date from the date shown.', due),
    ...section(
      'Listed earlier, not checked this week',
      `The page could not be opened, so the source stays on the list. ${IF_REFUSED}`,
      notChecked,
    ),
  ];
}

function unreachableSection(unreachable: readonly SourceRecord[]): string[] {
  if (!unreachable.length) return [];
  const note = `Not checked this week; the workflow log has the reasons. ${IF_REFUSED}`;
  return [`### Could not open (${unreachable.length})\n\n${note}\n\n${unreachable.map(link).join(', ')}`];
}

/** `changed` holds the listed sources whose page had changed, and `due` every due one, also those shown as changed. */
type StoredList = 'sources' | 'changed' | 'due';

/** Ids kept in the issue text for the next run, out of the reader's sight. */
const storeIds = (list: StoredList, ids: readonly string[]) => `<!-- ${list}: ${ids.join(',')} -->`;

/** The ids an earlier run stored in the issue text. */
function storedIds(list: StoredList, body: string): ReadonlySet<string> {
  const [, ids = ''] = new RegExp(`<!-- ${list}: (.*?) -->`).exec(body) ?? [];
  return new Set(ids.split(','));
}

function closingComment(unreachable: readonly SourceRecord[]): string {
  const notChecked = unreachable.length
    ? ` These pages could not be opened, so they were not checked: ${unreachable.map(link).join(', ')}.`
    : '';
  return `Nothing is due or changed now.${notChecked}`;
}

/** `open` is the issue from an earlier run, if it is still open. */
export function planIssue(
  report: SourceReport,
  open: { number: number; body: string } | null,
): IssueAction {
  const before = storedIds('sources', open?.body ?? '');
  const changedBefore = storedIds('changed', open?.body ?? '');
  const dueBefore = storedIds('due', open?.body ?? '');
  const entries = entriesOf(report, before);
  const { changed, due, notChecked } = entries;
  const listed = [...changed, ...due, ...notChecked];

  if (!listed.length) {
    // A check that could not read the pages can't say that all is well.
    if (!open || tooManyUnreachable(report)) return { action: 'none' };
    return { action: 'close', number: open.number, comment: closingComment(report.unreachable) };
  }

  const notCheckedIds = new Set(notChecked.map(({ record }) => record.id));
  // A source that changed earlier stays marked while its page can't be opened, so it isn't announced twice.
  const changedIds = [
    ...changed.map(({ record }) => record.id),
    ...report.unreachable.map(({ id }) => id).filter((id) => changedBefore.has(id)),
  ];
  const body = [
    INSTRUCTIONS,
    ...sections(entries),
    ...unreachableSection(report.unreachable.filter(({ id }) => !notCheckedIds.has(id))),
    storeIds('sources', listed.map(({ record }) => record.id)),
    ...(changedIds.length ? [storeIds('changed', changedIds)] : []),
    ...(report.due.length ? [storeIds('due', report.due.map(({ id }) => id))] : []),
  ].join('\n\n');
  if (!open) return { action: 'create', body };

  const newlyChanged = changed.filter(({ record }) => !changedBefore.has(record.id));
  const newlyDue = due.filter(({ record }) => !dueBefore.has(record.id));
  // GitHub sends no email when only the text of an issue changes.
  const comment = newlyChanged.length || newlyDue.length
    ? ['New this week:', ...sections({ changed: newlyChanged, due: newlyDue, notChecked: [] })].join('\n\n')
    : undefined;
  return { action: 'update', number: open.number, body, ...(comment && { comment }) };
}
