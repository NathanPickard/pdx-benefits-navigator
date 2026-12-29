import {
  DOCUMENT_FOOTER,
  PROGRAM_TEXT,
  createNotices,
  formatDollars,
  formatHours,
  formatLongDate,
  formatMonthYear,
  formatRowDate,
  joinWithAnd,
  parseIsoDate,
} from './text';
import type {
  Block,
  DocumentModel,
  Field,
  HoursActivity,
  HoursLogInput,
  HoursLogRow,
  TableColumn,
} from './types';

export const DEFAULT_REQUIRED_HOURS = 80;
/** Rows on the blank form: as many hand-writable rows as fit one page. */
export const BLANK_LOG_ROWS = 20;
/** Above this many rows the table uses its compact row height to stay on one page. */
export const ROOMY_ROW_LIMIT = 20;

export const ACTIVITY_LABEL: Record<HoursActivity, string> = {
  work: 'Work',
  school: 'School',
  community_service: 'Community service',
  work_program: 'Work program',
};

/** What the page says counts, by whether school hours do. */
const WORDING = {
  withSchool: {
    hint: 'Work, school, community service or work program',
    counts: 'work, school, community service or a work program',
    schedule: 'a work or class schedule',
  },
  withoutSchool: {
    hint: 'Work, community service or work program',
    counts: 'work, community service or a work program',
    schedule: 'a work schedule',
  },
} as const;
const SCHOOL_FOR_OHP_ONLY = ' School hours count for OHP only.';

/** The activity hint is only printed on the blank form, where the person picks one by hand. */
function columns(blank: boolean, activityHint: string): TableColumn[] {
  return [
    { label: 'Date', width: 11 },
    { label: 'What I did', ...(blank ? { hint: activityHint } : {}), width: 18 },
    { label: 'Where', hint: 'Employer or organization', width: 28 },
    { label: 'Hours', width: 7, align: 'right' },
    { label: 'Total so far', width: 11, align: 'right' },
    { label: 'Who can confirm', hint: 'Name and phone', width: 25 },
  ];
}

function isUsableRow(row: HoursLogRow, year: number, month: number): boolean {
  const date = parseIsoDate(row.date);
  return (
    date !== null &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    Number.isFinite(row.hours) &&
    row.hours > 0 &&
    row.hours <= 24
  );
}

/**
 * Builds the monthly hours log. With rows it is pre-filled: rows sorted by
 * date, a running total, and the month's total against the hours the rule
 * asks for. Without rows it is a blank form to print and fill in by hand.
 * Rows dated outside the month, or without real hours, are left out and
 * reported in `notices` so a month's total never counts another month.
 */
export function buildHoursLog(input: HoursLogInput): DocumentModel {
  const { year, month } = input.month;
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('buildHoursLog: month must be { year, month } with month from 1 to 12');
  }
  const notices = createNotices();
  const monthName = formatMonthYear(year, month);
  const required =
    typeof input.requiredHours === 'number' && input.requiredHours > 0
      ? input.requiredHours
      : DEFAULT_REQUIRED_HOURS;
  const wording = input.schoolHours === 'do_not_count' ? WORDING.withoutSchool : WORDING.withSchool;
  const rule = `The work rule asks for ${formatHours(required)} hours a month of ${wording.counts}.${
    input.schoolHours === 'count_for_ohp_only' ? SCHOOL_FOR_OHP_ONLY : ''
  }`;
  const { person } = input;
  const name = notices.text(person.name, 'your name');

  const given = input.rows ?? [];
  const usable = given
    .filter((row) => isUsableRow(row, year, month))
    .sort((a, b) => a.date.localeCompare(b.date));
  const leftOut = given.length - usable.length;
  if (leftOut > 0) {
    notices.add({
      code: 'rows-left-out',
      message: `${leftOut} ${leftOut === 1 ? 'row was' : 'rows were'} left out of the log. Each row needs a date in ${monthName} and hours between 0 and 24.`,
    });
  }
  const filled = usable.length > 0;
  const tableColumns = columns(!filled, wording.hint);

  // Totals are kept in hundredths of an hour so 0.1 + 0.2 style sums stay exact.
  let totalHundredths = 0;
  const rows = filled
    ? usable.map((row) => {
        totalHundredths += Math.round(row.hours * 100);
        const label = formatRowDate(row.date);
        return [
          label,
          ACTIVITY_LABEL[row.activity] ?? '',
          notices.text(row.where, `the place for ${label}`),
          formatHours(row.hours),
          formatHours(totalHundredths / 100),
          notices.text(row.contact, `the contact for ${label}`),
        ];
      })
    : Array.from({ length: BLANK_LOG_ROWS }, () => tableColumns.map(() => ''));

  const idFields: Field[] = [
    { label: 'Name', value: name },
    { label: 'Date of birth', value: formatLongDate(person.dateOfBirth) },
    {
      label: 'Case number or Oregon ID',
      value: notices.text(person.caseNumber, 'your case number or Oregon ID'),
    },
  ];
  const programs = [...new Set(input.programs ?? [])].map((p) => PROGRAM_TEXT[p].short);

  const pay =
    typeof input.monthlyPay === 'number' && Number.isFinite(input.monthlyPay) && input.monthlyPay >= 0
      ? formatDollars(input.monthlyPay)
      : '';
  const payTarget =
    typeof input.payTarget === 'number' && Number.isFinite(input.payTarget) && input.payTarget > 0
      ? formatDollars(input.payTarget)
      : '';

  const blocks: Block[] = [
    {
      type: 'title',
      text: `My hours for ${monthName}`,
      sub: programs.length > 0 ? `Work rule hours log for ${joinWithAnd(programs)}` : 'Work rule hours log',
    },
    {
      type: 'columns',
      left: [{ type: 'fields', fields: idFields.slice(0, 2) }],
      right: [{ type: 'fields', fields: idFields.slice(2) }],
    },
    {
      type: 'paragraph',
      text: filled
        ? `${rule} These are my hours for ${monthName}.`
        : `${rule} I use one line for each day I have hours in ${monthName}.`,
    },
    {
      type: 'table',
      columns: tableColumns,
      rows,
      density: rows.length > ROOMY_ROW_LIMIT ? 'compact' : 'roomy',
    },
    {
      type: 'fields',
      fields: [
        {
          label: 'Total hours this month',
          value: filled ? formatHours(totalHundredths / 100) : '',
          after: `of ${formatHours(required)}`,
        },
        {
          label: 'My pay this month before taxes',
          value: pay,
          ...(payTarget ? { after: `(the rule can also be met with pay of at least ${payTarget} a month)` } : {}),
        },
      ],
    },
    { type: 'paragraph', text: 'What I wrote here is true.' },
    { type: 'signature', printedName: name },
    {
      type: 'note',
      text: `Proof to keep with this log: pay stubs, ${wording.schedule}, or a letter from the organization. The agency may ask to see it.`,
    },
  ];

  return {
    kind: 'hours-log',
    title: `Hours log for ${monthName}`,
    fileName: `hours-log-${year}-${String(month).padStart(2, '0')}.pdf`,
    blocks,
    footer: DOCUMENT_FOOTER,
    notices: notices.list(),
  };
}
