import {
  COVERAGE_STRINGS_EN,
  RULES,
  UNCONFIRMED_FACTS,
  citedRuleIds,
  fill,
  type CoverageResult,
  type ProgramId,
  type ProgramOutcome,
  type Rule,
  type RuleId,
  type UnconfirmedFacts,
} from '@/lib/coverage';
import { COVERAGE_CONTACTS, type CoverageContacts } from '@/lib/coverage/contacts';

import { COVERAGE_COPY } from './copy';

/**
 * What the result screen shows before anything is opened, worked out without
 * React so it can be tested and measured (`scripts/coverage/readability.ts`).
 * Nothing here re-words an outcome: it only decides where each line goes.
 */

const copy = COVERAGE_COPY.result;
const LOCALE = COVERAGE_STRINGS_EN.locale;

type RuleMarks = Readonly<Record<RuleId, Pick<Rule, 'verified' | 'status' | 'lastChecked'>>>;

export function anyUnverified(ruleIds: readonly RuleId[], rules: RuleMarks = RULES): boolean {
  return ruleIds.some((id) => !rules[id].verified);
}

export function anyNotFinal(ruleIds: readonly RuleId[], rules: RuleMarks = RULES): boolean {
  return ruleIds.some((id) => rules[id].status === 'not_final');
}

/**
 * The "working draft" banner. It shows while any rule the result rests on is
 * unchecked against the official text, and goes away once all of them are.
 */
export function showsDraftBanner(result: CoverageResult, rules: RuleMarks = RULES): boolean {
  return anyUnverified(result.programs.flatMap(citedRuleIds), rules);
}

/** `2027-01-01` as "January 1, 2027". Read as a calendar date, so no time zone can move it. */
export function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day))
  );
}

/** "Checked against the official text on <date>.", or null for a rule nobody has checked. */
export function checkedLine(rule: Pick<Rule, 'verified' | 'lastChecked'>): string | null {
  if (!rule.verified || !rule.lastChecked) return null;
  return fill(COVERAGE_COPY.rule.checked, { date: longDate(rule.lastChecked) });
}

/** The latest check date shared by a set of rules, or null if any of them is unchecked. */
export function checkedOn(ruleIds: readonly RuleId[], rules: RuleMarks = RULES): string | null {
  const dates = ruleIds.map((id) => (rules[id].verified ? rules[id].lastChecked : null));
  if (dates.length === 0 || dates.some((date) => date === null)) return null;
  return (dates as string[]).sort()[0];
}

/* ─────────────────────── Oregon's OHP dates ─────────────────────── */

export interface OhpDates {
  /** One sentence: when the rule starts and how long nobody loses OHP for it. */
  text: string;
  /** The oregon.gov page the "through" date was read on. */
  sourceUrl: string;
  /** "Source: oregon.gov, updated <date>". */
  sourceLabel: string;
  start: string;
  through: string | null;
}

/**
 * The dates Oregon has confirmed for the OHP rule, from the module's facts.
 * Null when the rule does not apply to the person, or Oregon has no start date.
 */
export function ohpDates(outcome: ProgramOutcome, facts: UnconfirmedFacts = UNCONFIRMED_FACTS): OhpDates | null {
  if (outcome.program !== 'ohp' || outcome.kind === 'not_applicable') return null;
  const start = facts.ohpStartDate;
  const through = facts.ohpNoClosureThrough;
  if (start.value === null) return null;

  const fact = through.value === null ? start : through;
  const source = fact.sources?.[0];
  if (!source) return null;

  return {
    text:
      through.value === null
        ? fill(copy.ohpDates.startOnly, { start: longDate(start.value) })
        : fill(copy.ohpDates.both, { start: longDate(start.value), through: longDate(through.value) }),
    sourceUrl: source.url,
    sourceLabel: source.pageDate
      ? fill(copy.ohpDates.sourceUpdated, { date: longDate(source.pageDate) })
      : fill(copy.ohpDates.sourceRead, { date: longDate(source.read) }),
    start: start.value,
    through: through.value,
  };
}

/* ─────────────────────── The layout ─────────────────────── */

export interface ProgramView {
  outcome: ProgramOutcome;
  /** The one thing to do first. Null when both programs share it; it is then in `shared`. */
  nextStep: string | null;
  /** The other things to tell the agency for this program alone. */
  tellMore: string[];
  /** Proof to keep for this program alone. */
  keep: string[];
  dates: OhpDates | null;
  /** The number Oregon gives for this program's work rule. */
  call: { label: string; phone: string };
}

export interface SharedView {
  nextStep: string | null;
  tell: string[];
  keep: string[];
}

export interface ResultView {
  programs: ProgramView[];
  /** Lines both programs give, shown once. Null for a person on one program. */
  shared: SharedView | null;
  draft: boolean;
}

interface LayoutOptions {
  facts?: UnconfirmedFacts;
  rules?: RuleMarks;
  contacts?: CoverageContacts;
}

/**
 * Sorts every line of a result into what is shown at once and what waits
 * behind an expander. A line both programs give ("Every letter ODHS sends
 * you.") moves to the shared block, so it is read once. No line is dropped.
 */
export function resultView(result: CoverageResult, options: LayoutOptions = {}): ResultView {
  const { facts = UNCONFIRMED_FACTS, rules = RULES, contacts = COVERAGE_CONTACTS } = options;
  const outcomes = result.programs;
  const inAll = (pick: (outcome: ProgramOutcome) => string[]) =>
    outcomes.length < 2 ? [] : pick(outcomes[0]).filter((line) => outcomes.every((outcome) => pick(outcome).includes(line)));

  const firsts = outcomes.map((outcome) => outcome.tell[0] ?? null);
  const sharedNext = outcomes.length > 1 && firsts[0] !== null && firsts.every((line) => line === firsts[0]) ? firsts[0] : null;
  // A line one program leads with stays in that program's block, and in the other's list.
  const sharedTell = inAll((outcome) => outcome.tell).filter((line) => line === sharedNext || !firsts.includes(line));
  const sharedKeep = inAll((outcome) => outcome.keep);

  const programs = outcomes.map((outcome): ProgramView => {
    const nextStep = sharedNext === null ? (outcome.tell[0] ?? null) : null;
    return {
      outcome,
      nextStep,
      tellMore: outcome.tell.filter((line) => line !== nextStep && !sharedTell.includes(line)),
      keep: outcome.keep.filter((line) => !sharedKeep.includes(line)),
      dates: ohpDates(outcome, facts),
      call: { label: copy.call[outcome.program], phone: contacts.programs[outcome.program].phone },
    };
  });

  return {
    programs,
    shared:
      outcomes.length > 1
        ? { nextStep: sharedNext, tell: sharedTell.filter((line) => line !== sharedNext), keep: sharedKeep }
        : null,
    draft: showsDraftBanner(result, rules),
  };
}

/* ─────────────────────── What is on screen before anything is opened ─────────────────────── */

function count(value: number): string {
  return value.toLocaleString(LOCALE, { maximumFractionDigits: 2 });
}

export function sectionTitle(key: keyof typeof copy.sections, program: ProgramId): string {
  return fill(copy.sections[key], { agency: COVERAGE_STRINGS_EN.agency[program] });
}

/** The expanders a program offers, in the order shown. Each is closed at first. */
export function expanderKeys(view: ProgramView): (keyof typeof copy.sections)[] {
  const { outcome } = view;
  const keys: (keyof typeof copy.sections)[] = ['why'];
  if (outcome.kind === 'short' && outcome.options.length > 0) keys.push('options');
  if (outcome.possibleGrounds.length > 0) keys.push('possible');
  if (view.tellMore.length > 0) keys.push('tell');
  if (view.keep.length > 0) keys.push('keep');
  if (outcome.timing.length > 0) keys.push('timing');
  if (outcome.caveats.length > 0) keys.push('caveats');
  return keys;
}

/**
 * Every piece of text the result shows before the papers, with all expanders
 * closed, in reading order. The screen renders exactly these; a test and the
 * readability script count them.
 */
export function visibleText(result: CoverageResult, view: ResultView = resultView(result)): string[] {
  const strings = COVERAGE_STRINGS_EN;
  const lines: string[] = [copy.eyebrow, copy.title, COVERAGE_COPY.standingLine];

  for (const program of view.programs) {
    const { outcome } = program;
    lines.push(strings.programs[outcome.program], copy.kind[outcome.kind], outcome.headline);
    if (program.dates) lines.push(program.dates.text, program.dates.sourceLabel);
    if (outcome.kind === 'short' && outcome.activity.hoursShort > 0) {
      lines.push(
        fill(copy.hours, { counted: count(outcome.activity.countedHours), required: count(outcome.activity.requiredHours) }),
        fill(copy.hoursShort, { short: count(outcome.activity.hoursShort) })
      );
    }
    if (outcome.kind === 'cannot_tell' && outcome.deciders.length > 0) {
      lines.push(copy.sections.deciders, ...outcome.deciders.map((decider) => decider.text));
    }
    if (program.nextStep) lines.push(copy.sections.next, program.nextStep);
    lines.push(`${program.call.label} ${program.call.phone}`);
  }

  if (view.shared) {
    const { nextStep, tell, keep } = view.shared;
    if (nextStep || tell.length > 0 || keep.length > 0) lines.push(copy.both);
    if (nextStep) lines.push(copy.sections.next, nextStep);
    lines.push(...tell);
    if (keep.length > 0) lines.push(copy.sections.keep);
  }

  lines.push(result.disclaimer, strings.agencyHelp);
  if (view.draft) lines.push(copy.draft.title, copy.draft.body);

  for (const program of view.programs) {
    lines.push(fill(copy.detailsTitle, { program: COVERAGE_COPY.programShort[program.outcome.program] }));
    lines.push(...expanderKeys(program).map((key) => sectionTitle(key, program.outcome.program)));
  }
  return lines;
}

export function wordCount(lines: readonly string[]): number {
  return lines.join(' ').trim().split(/\s+/).filter(Boolean).length;
}
