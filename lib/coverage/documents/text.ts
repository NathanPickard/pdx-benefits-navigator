import type { Block, CoverageProgram, DocumentModel, IsoDate, Notice } from './types';

export const DOCUMENT_FOOTER =
  'Made with PDX Benefits Navigator. This is not legal advice. The agency decides.';

export const PROGRAM_TEXT: Record<CoverageProgram, { short: string; name: string; iHave: string }> = {
  ohp: {
    short: 'OHP',
    name: 'the Oregon Health Plan (OHP)',
    iHave: 'I am on the Oregon Health Plan (OHP).',
  },
  snap: {
    short: 'SNAP',
    name: 'SNAP food benefits',
    iHave: 'I get SNAP food benefits.',
  },
};

/**
 * Characters the embedded document font (Plus Jakarta Sans) can draw: English,
 * Spanish and Vietnamese letters plus common punctuation. Checked against the
 * font's character set. Text outside it would print as empty boxes.
 */
const PRINTABLE =
  /^[\u0020-\u007E\u00A1-\u00AC\u00AE-\u0148\u014A-\u017E\u01A0\u01A1\u01AF\u01B0\u1EA0-\u1EF9\u2010\u2012-\u2015\u2018-\u201A\u201C-\u201E\u2022\u2026]*$/;

/** One line of tidy text: composed accents, no control or invisible characters, single spaces. */
export function cleanText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\u2011/g, '-')
    .replace(/[\p{Cc}\s]+/gu, ' ')
    .trim();
}

export function isPrintable(text: string): boolean {
  return PRINTABLE.test(text);
}

/** Adds a full stop unless the text already ends a sentence. */
export function asSentence(text: string): string {
  if (!text) return '';
  return /[.!?:]["')\u201D\u2019]?$/.test(text) ? text : `${text}.`;
}

/**
 * Collects the notices of one document. `text()` returns tidy, printable text;
 * text the font cannot draw comes back empty (so the page shows a blank to
 * fill in by hand) and is recorded once under `what`.
 */
export function createNotices() {
  const leftBlank: string[] = [];
  const other: Notice[] = [];
  return {
    text(raw: unknown, what: string): string {
      const text = cleanText(raw);
      if (isPrintable(text)) return text;
      if (!leftBlank.includes(what)) leftBlank.push(what);
      return '';
    },
    add(notice: Notice): void {
      other.push(notice);
    },
    list(): Notice[] {
      return [
        ...leftBlank.map(
          (what): Notice => ({
            code: 'left-blank',
            message: `We could not print ${what}. It has letters or symbols this page cannot show. Please write it in by hand.`,
          })
        ),
        ...other,
      ];
    },
  };
}

export type Notices = ReturnType<typeof createNotices>;

/** A `YYYY-MM-DD` date as a UTC-midnight `Date`, or null when it is not a real date. */
export function parseIsoDate(iso: unknown): Date | null {
  if (typeof iso !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? date : null;
}

/** The local calendar date of `now` as `YYYY-MM-DD`. */
export function toIsoDate(now: Date): IsoDate {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const LONG_DATE = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});
const ROW_DATE = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const MONTH_YEAR = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** "March 5, 2027", or '' when the date is missing or not real. */
export function formatLongDate(iso: unknown): string {
  const date = parseIsoDate(iso);
  return date ? LONG_DATE.format(date) : '';
}

/** "Fri, Mar 5", or '' when the date is missing or not real. */
export function formatRowDate(iso: unknown): string {
  const date = parseIsoDate(iso);
  return date ? ROW_DATE.format(date) : '';
}

/** "March 2027". */
export function formatMonthYear(year: number, month: number): string {
  return MONTH_YEAR.format(new Date(Date.UTC(year, month - 1, 1)));
}

/** "7", "7.5", "7.25": at most two decimals, none when whole. */
export function formatHours(hours: number): string {
  return (Math.round(hours * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** "$1,240" or "$1,240.50": cents only when there are any. */
export function formatDollars(amount: number): string {
  const cents = Math.round(amount * 100);
  const digits = cents % 100 === 0 ? 0 : 2;
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** "OHP", "OHP and SNAP". */
export function joinWithAnd(parts: string[]): string {
  if (parts.length <= 2) return parts.join(' and ');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

const BLANK = '__________';
const LIST_MARK = {
  number: (i: number) => `${i + 1}.`,
  check: () => '[ ]',
  bullet: () => '-',
};

function blockToLines(block: Block): string[] {
  switch (block.type) {
    case 'title':
      return block.sub ? [block.text, block.sub] : [block.text];
    case 'columns':
      return [...block.left, ...block.right].flatMap(blockToLines);
    case 'lines':
      return block.label ? [`${block.label}:`, ...block.lines] : block.lines;
    case 'fields':
      return block.fields.map((f) =>
        [`${f.label}:`, f.value || BLANK, f.after].filter(Boolean).join(' ')
      );
    case 'heading':
    case 'paragraph':
    case 'note':
      return [block.text];
    case 'list':
      return block.items.flatMap((item, i) => [
        `${LIST_MARK[block.marker](i)} ${item.text}`,
        ...(item.notes ?? []).map((note) => `   ${note}`),
      ]);
    case 'writeIn':
      return Array.from({ length: block.lines }, () => BLANK);
    case 'table':
      return [
        block.columns.map((c) => c.label).join(' | '),
        ...block.rows.map((row) => row.join(' | ')),
      ];
    case 'signature':
      return [
        `Signature: ${BLANK}  Date: ${BLANK}`,
        `Printed name: ${block.printedName || BLANK}`,
      ];
  }
}

/**
 * The whole document as plain text, one printed line per text line. Used by
 * tests to check wording; also usable as a copy-and-paste version.
 */
export function documentToText(model: DocumentModel): string {
  return [...model.blocks.flatMap(blockToLines), model.footer].join('\n');
}
