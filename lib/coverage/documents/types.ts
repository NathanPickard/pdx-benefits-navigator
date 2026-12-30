/**
 * Inputs and document models for the "keep your coverage" take-away documents.
 *
 * Inputs are plain data supplied by the caller. Nothing here knows the work
 * rules: grounds, citations, agency contact lines and dollar or hour targets
 * are all passed in. A builder turns an input into a `DocumentModel` (every
 * word of the page, no layout); a renderer turns models into a file.
 */

export type CoverageProgram = 'ohp' | 'snap';

/** A calendar date as `YYYY-MM-DD`. Never a timestamp, so no time zone shifts. */
export type IsoDate = string;

export interface PersonDetails {
  /** Leave empty to print a blank line the person fills in by hand. */
  name: string;
  dateOfBirth?: IsoDate;
  /** Case number or Oregon ID, as the person typed it. */
  caseNumber?: string;
  addressLines?: string[];
  phone?: string;
}

/** Printed as given. Not verified here: the caller supplies and owns these. */
export interface AgencyContact {
  name: string;
  /** Address, phone and fax lines, one per printed line. */
  lines?: string[];
}

export interface ExemptionGround {
  /** Plain words in the first person, e.g. "I care for a child under 14". */
  label: string;
  /** Legal citation, e.g. "7 CFR 273.24(c)(4)". */
  citation?: string;
  /** The proof the person sends for this ground, e.g. "A letter from my doctor". */
  proof?: string;
}

export interface ExemptionLetterInput {
  person: PersonDetails;
  program: CoverageProgram;
  /** Empty prints blank lines so the letter can be finished by hand. */
  grounds: ExemptionGround[];
  agency?: AgencyContact;
  /** Letter date. Defaults to the `today` passed to the builder. */
  date?: IsoDate;
}

export type HoursActivity = 'work' | 'school' | 'community_service' | 'work_program';

export interface HoursLogRow {
  date: IsoDate;
  activity: HoursActivity;
  /** Employer or organization. */
  where: string;
  hours: number;
  /** Someone who can confirm the hours: a name and a phone number. */
  contact?: string;
}

export interface HoursLogInput {
  person: PersonDetails;
  /** `month` is 1 to 12. */
  month: { year: number; month: number };
  /** Which benefits the log is for. Printed when given. */
  programs?: CoverageProgram[];
  /** Omit or pass an empty list for a blank form to print and fill in by hand. */
  rows?: HoursLogRow[];
  /** Whether school hours go toward the total, for the programs the log is for. Defaults to `count`. */
  schoolHours?: 'count' | 'count_for_ohp_only' | 'do_not_count';
  /** Hours the rule asks for in a month. Defaults to 80. */
  requiredHours?: number;
  /** Pay before taxes for the month, when the person wants it printed. */
  monthlyPay?: number;
  /** Monthly pay that meets the rule by the income route. Printed when given. */
  payTarget?: number;
}

export interface NextStep {
  text: string;
  detail?: string;
  /** Printed as "Do this by <date>". */
  by?: IsoDate;
}

export interface NextStepsInput {
  person?: Pick<PersonDetails, 'name' | 'caseNumber'>;
  steps: NextStep[];
  /** Who to call or where to go: label, the number or address, an optional note. */
  contacts?: { label: string; value: string; note?: string }[];
  dates?: { label: string; date: IsoDate }[];
}

/** `value: ''` prints a blank line to fill in by hand. */
export interface Field {
  label: string;
  value: string;
  /** Text printed after the value or the blank, e.g. "of 80". */
  after?: string;
}

export interface ListItem {
  text: string;
  /** Smaller lines under the item, e.g. the legal citation. */
  notes?: string[];
}

export interface TableColumn {
  label: string;
  /** Small help text under the label. */
  hint?: string;
  /** Share of the table width. The shares of one table add up to 100. */
  width: number;
  align?: 'left' | 'right';
}

export type Block =
  | { type: 'title'; text: string; sub?: string }
  | { type: 'columns'; left: Block[]; right: Block[] }
  /** An address-style block. The first line is printed bold. */
  | { type: 'lines'; label?: string; lines: string[] }
  | { type: 'fields'; fields: Field[] }
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string; strong?: boolean }
  | { type: 'list'; marker: 'number' | 'check' | 'bullet'; items: ListItem[] }
  /** Blank ruled lines to write on. */
  | { type: 'writeIn'; lines: number }
  | {
      type: 'table';
      columns: TableColumn[];
      /** One string per column. `''` is an empty cell. */
      rows: string[][];
      /** `roomy` rows are tall enough to write in by hand. */
      density: 'roomy' | 'compact';
    }
  | { type: 'note'; text: string }
  | { type: 'signature'; printedName: string };

/** Something the page could not show as typed. The UI should tell the person. */
export interface Notice {
  code: 'left-blank' | 'rows-left-out';
  message: string;
}

export interface DocumentModel {
  kind: 'exemption-letter' | 'hours-log' | 'next-steps';
  /** Document title. Never contains the person's details. */
  title: string;
  /** Download name. Never contains the person's details. */
  fileName: string;
  blocks: Block[];
  footer: string;
  notices: Notice[];
}
