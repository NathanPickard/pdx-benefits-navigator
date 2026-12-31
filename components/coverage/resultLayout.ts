import {
  NUMBER_LOCALE,
  RULES,
  UNCONFIRMED_FACTS,
  citedRuleIds,
  fill,
  ohpNoClosureEnded,
  type CoverageResult,
  type OutcomeKind,
  type Note,
  type ProgramId,
  type ProgramOutcome,
  type Reason,
  type ReasonKey,
  type RequirementState,
  type Rule,
  type RuleId,
  type UnconfirmedFacts,
} from '@/lib/coverage';
import { COVERAGE_CONTACTS, type CoverageContacts } from '@/lib/coverage/contacts';

import { ENGLISH_BUNDLE, type CoverageBundle } from './bundles';

/**
 * What the result screen shows before anything is opened, worked out without
 * React so it can be tested and measured (`scripts/coverage/readability.ts`).
 * Nothing here re-words an outcome: it only decides where each line goes.
 *
 * Every function that returns words takes the bundle they come from, and
 * writes in English when none is passed. Pass the bundle the result was
 * evaluated with: lines are matched by their text.
 */

type SectionKey = keyof CoverageBundle['copy']['result']['sections'];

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
export function longDate(iso: string, locale: string = ENGLISH_BUNDLE.locale): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day))
  );
}

/** "Checked against the official text on <date>.", or null for a rule nobody has checked. */
export function checkedLine(
  rule: Pick<Rule, 'verified' | 'lastChecked'>,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): string | null {
  if (!rule.verified || !rule.lastChecked) return null;
  return fill(bundle.copy.rule.checked, { date: longDate(rule.lastChecked, bundle.locale) });
}

/** The latest check date shared by a set of rules, or null if any of them is unchecked. */
export function checkedOn(ruleIds: readonly RuleId[], rules: RuleMarks = RULES): string | null {
  const dates = ruleIds.map((id) => (rules[id].verified ? rules[id].lastChecked : null));
  if (dates.length === 0 || dates.some((date) => date === null)) return null;
  return (dates as string[]).sort()[0];
}

/* ─────────────────────── Oregon's OHP dates ─────────────────────── */

export interface OhpDates {
  /** When the rule starts and how long nobody loses OHP for it, or that this time is over. */
  text: string;
  /** The oregon.gov page the "through" date was read on. */
  sourceUrl: string;
  /** "Source: oregon.gov, updated <date>". */
  sourceLabel: string;
  start: string;
  through: string | null;
  /** True once `through` has passed, so it must not be shown as good news. */
  ended: boolean;
}

/**
 * The dates Oregon has confirmed for the OHP rule, from the module's facts, as
 * they read on `today` (an ISO date).
 * Null when the rule does not apply to the person, or Oregon has no start date.
 */
export function ohpDates(
  outcome: ProgramOutcome,
  today: string,
  facts: UnconfirmedFacts = UNCONFIRMED_FACTS,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): OhpDates | null {
  if (outcome.program !== 'ohp' || outcome.kind === 'not_applicable') return null;
  const copy = bundle.copy.result;
  const date = (iso: string) => longDate(iso, bundle.locale);
  const start = facts.ohpStartDate;
  const through = facts.ohpNoClosureThrough;
  if (start.value === null) return null;

  const fact = through.value === null ? start : through;
  const source = fact.sources?.[0];
  if (!source) return null;

  const ended = ohpNoClosureEnded(facts, today);
  return {
    text:
      through.value === null
        ? fill(copy.ohpDates.startOnly, { start: date(start.value) })
        : fill(ended ? copy.ohpDates.ended : copy.ohpDates.both, {
            start: date(start.value),
            through: date(through.value),
          }),
    sourceUrl: source.url,
    sourceLabel: source.pageDate
      ? fill(copy.ohpDates.sourceUpdated, { date: date(source.pageDate) })
      : fill(copy.ohpDates.sourceRead, { date: date(source.read) }),
    start: start.value,
    through: through.value,
    ended,
  };
}

/* ─────────────────────── Results that can end ─────────────────────── */

/**
 * How a summary card is coloured and marked. `conditional` and `dated` are the
 * two good-for-now results: exempt only through SNAP, and outside the rule
 * only through a date. They never look like a plain "exempt".
 */
export type Tone = 'good' | 'conditional' | 'dated' | 'short' | 'open';

const KIND_TONES: Record<OutcomeKind, Tone> = {
  not_applicable: 'good',
  exempt: 'good',
  meeting: 'good',
  short: 'short',
  cannot_tell: 'open',
};

/** True for the OHP result that holds only while the person gets SNAP and its work rule applies to them. */
export function restsOnSnap(outcome: ProgramOutcome): boolean {
  return outcome.kind === 'exempt' && outcome.lastsWhile === 'snap';
}

/** The last day a dated result covers, or null for a result with no end date. */
export function endsOn(outcome: ProgramOutcome): string | null {
  return outcome.kind === 'not_applicable' && outcome.through ? outcome.through : null;
}

export function toneOf(outcome: ProgramOutcome): Tone {
  if (restsOnSnap(outcome)) return 'conditional';
  if (endsOn(outcome)) return 'dated';
  return KIND_TONES[outcome.kind];
}

/** The words on a result's pill. A result that can end says so there too. */
export function kindLabel(outcome: ProgramOutcome, bundle: CoverageBundle = ENGLISH_BUNDLE): string {
  const copy = bundle.copy.result;
  const through = endsOn(outcome);
  if (restsOnSnap(outcome)) return copy.kindVariants.exempt_while_snap;
  if (through) return fill(copy.kindVariants.not_applicable_through, { date: longDate(through, bundle.locale) });
  return copy.kind[outcome.kind];
}

/** Ways to meet the rule: on a short result, and on the OHP result that rests on SNAP. */
export function waysToMeet(outcome: ProgramOutcome): Note[] {
  if (outcome.kind === 'short') return outcome.options;
  if (outcome.kind === 'exempt' || outcome.kind === 'cannot_tell') return outcome.options ?? [];
  return [];
}

/* ─────────────────────── The reasons under "Why" ─────────────────────── */

/**
 * Reasons that only introduce the ones after them: "if SNAP stops, this is
 * where you would stand". They state no requirement, so they get a label of
 * their own instead of "Not known yet".
 */
const TURNING_POINTS: ReadonlySet<ReasonKey> = new Set<ReasonKey>(['ohp_if_snap_stops', 'snap_if_rule_returns']);

export type ReasonMark = RequirementState | 'spare' | 'turning_point';

export interface ReasonRow {
  reason: Reason;
  mark: ReasonMark;
  label: string;
}

/**
 * The reasons as "Why" lists them. On a result that already stands (exempt,
 * meeting, or outside the rule, with nothing that can end it) a way that is
 * not met is one the person does not need: it is marked "another way" and
 * moved below the reasons the result rests on, so an exempt parent is not
 * told "Appears not met". Every other result keeps the module's order and states.
 */
export function reasonRows(outcome: ProgramOutcome, bundle: CoverageBundle = ENGLISH_BUNDLE): ReasonRow[] {
  const copy = bundle.copy.result;
  const stands = toneOf(outcome) === 'good';
  const rows = outcome.reasons.map((reason): ReasonRow => {
    const mark: ReasonMark = TURNING_POINTS.has(reason.key)
      ? 'turning_point'
      : stands && reason.state === 'unmet'
        ? 'spare'
        : reason.state;
    return { reason, mark, label: copy.reasonMarks[mark] };
  });
  return [...rows.filter((row) => row.mark !== 'spare'), ...rows.filter((row) => row.mark === 'spare')];
}

/* ─────────────────────── The layout ─────────────────────── */

/** The hours picture on a summary card. */
export interface HoursPicture {
  counted: number;
  required: number;
  short: number;
  /** Said above the picture when the result itself does not say the person is short. */
  label: string | null;
}

/**
 * What a result that can end rests on, and where the person stands when it
 * ends. Every sentence is one of the outcome's own reasons.
 */
export interface Condition {
  text: string;
  /** The reasons that say where the person would stand, when no hours picture can show it. */
  then: string[];
}

export interface ProgramView {
  outcome: ProgramOutcome;
  tone: Tone;
  /** The words on the pill. */
  kindLabel: string;
  /** Set on the card to act on first, when the other program's result depends on this one. */
  startHere: string | null;
  /** Shown straight under the headline of a result that can end. */
  condition: Condition | null;
  hours: HoursPicture | null;
  /** Who settles a result we cannot tell. Null when the open fact is an answer the person still owes. */
  ask: string | null;
  /** `ask`, unless the open fact already ends with those words. Said once, beside the number. */
  askLead: string | null;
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
  /**
   * One view per program, in the order shown: OHP first, except that SNAP
   * leads when the OHP result rests on it.
   */
  programs: ProgramView[];
  /** Lines both programs give, shown once. Null for a person on one program. */
  shared: SharedView | null;
  draft: boolean;
}

interface LayoutOptions {
  facts?: UnconfirmedFacts;
  rules?: RuleMarks;
  contacts?: CoverageContacts;
  /** The wording the result was evaluated with. English when left out. */
  bundle?: CoverageBundle;
}

/**
 * The line a card leads with. It is the first thing the module says to tell
 * the agency, with two exceptions where that first line is "you do not need
 * to send anything" and a later line is the one that keeps the person safe:
 * the OHP result that rests on SNAP, and the county result that ends on a date.
 */
function leadLine(outcome: ProgramOutcome, bundle: CoverageBundle): string | null {
  const { tell } = bundle.strings;
  const agency = bundle.strings.agency[outcome.program];
  const safer = restsOnSnap(outcome)
    ? fill(tell.snap_ground_plan, { agency })
    : endsOn(outcome)
      ? fill(tell.check_county_list, { agency })
      : null;
  return safer !== null && outcome.tell.includes(safer) ? safer : (outcome.tell[0] ?? null);
}

function reasonText(outcome: ProgramOutcome, key: ReasonKey): string | null {
  return outcome.reasons.find((reason) => reason.key === key)?.text ?? null;
}

function conditionOf(outcome: ProgramOutcome): Condition | null {
  if (restsOnSnap(outcome)) {
    const text = reasonText(outcome, 'ohp_if_snap_stops');
    return text === null ? null : { text, then: [] };
  }
  if (endsOn(outcome)) {
    const text = reasonText(outcome, 'snap_county_next_list');
    if (text === null) return null;
    // The turning point and the first reason after it: where the person stands if the rule comes back.
    const turn = outcome.reasons.findIndex((reason) => reason.key === 'snap_if_rule_returns');
    const then = turn < 0 ? [] : outcome.reasons.slice(turn, turn + 2).map((reason) => reason.text);
    return { text, then: then.length === 2 ? then : [] };
  }
  return null;
}

function hoursOf(outcome: ProgramOutcome, bundle: CoverageBundle): HoursPicture | null {
  const shows = outcome.kind === 'short' || outcome.kind === 'cannot_tell' || restsOnSnap(outcome);
  if (!shows || !('activity' in outcome) || !outcome.activity || outcome.activity.hoursShort <= 0) return null;
  const { countedHours, requiredHours, hoursShort } = outcome.activity;
  return {
    counted: countedHours,
    required: requiredHours,
    short: hoursShort,
    label: outcome.kind === 'cannot_tell' ? bundle.copy.result.hoursSure : null,
  };
}

function askOf(outcome: ProgramOutcome, bundle: CoverageBundle): string | null {
  if (outcome.kind !== 'cannot_tell' || outcome.deciders.length === 0) return null;
  if (outcome.deciders.every((decider) => decider.questionId !== undefined)) return null;
  return fill(bundle.copy.result.askWho, { agency: bundle.strings.agency[outcome.program] });
}

function askLeadOf(outcome: ProgramOutcome, bundle: CoverageBundle): string | null {
  const ask = askOf(outcome, bundle);
  if (ask === null || outcome.kind !== 'cannot_tell') return null;
  const last = outcome.deciders[outcome.deciders.length - 1];
  return last.text.trimEnd().endsWith(ask) ? null : ask;
}

/**
 * Sorts every line of a result into what is shown at once and what waits
 * behind an expander. A line both programs give ("Every letter ODHS sends
 * you.") moves to the shared block, so it is read once. No line is dropped.
 */
export function resultView(result: CoverageResult, options: LayoutOptions = {}): ResultView {
  const { facts = UNCONFIRMED_FACTS, rules = RULES, contacts = COVERAGE_CONTACTS, bundle = ENGLISH_BUNDLE } = options;
  const copy = bundle.copy.result;
  // The OHP result that rests on SNAP is only as safe as the SNAP one, so SNAP is read first.
  const snapLeads = result.programs.length > 1 && result.programs.some(restsOnSnap);
  const outcomes = snapLeads
    ? [...result.programs].sort((a, b) => Number(b.program === 'snap') - Number(a.program === 'snap'))
    : result.programs;
  const inAll = (pick: (outcome: ProgramOutcome) => string[]) =>
    outcomes.length < 2 ? [] : pick(outcomes[0]).filter((line) => outcomes.every((outcome) => pick(outcome).includes(line)));

  const firsts = outcomes.map((outcome) => leadLine(outcome, bundle));
  const sharedNext = outcomes.length > 1 && firsts[0] !== null && firsts.every((line) => line === firsts[0]) ? firsts[0] : null;
  // A line one program leads with stays in that program's block, and in the other's list.
  const sharedTell = inAll((outcome) => outcome.tell).filter((line) => line === sharedNext || !firsts.includes(line));
  const sharedKeep = inAll((outcome) => outcome.keep);

  const programs = outcomes.map((outcome, i): ProgramView => {
    const nextStep = sharedNext === null ? firsts[i] : null;
    return {
      outcome,
      tone: toneOf(outcome),
      kindLabel: kindLabel(outcome, bundle),
      startHere: snapLeads && outcome.program === 'snap' ? copy.startHere : null,
      condition: conditionOf(outcome),
      hours: hoursOf(outcome, bundle),
      ask: askOf(outcome, bundle),
      askLead: askLeadOf(outcome, bundle),
      nextStep,
      tellMore: outcome.tell.filter((line) => line !== nextStep && !sharedTell.includes(line)),
      keep: outcome.keep.filter((line) => !sharedKeep.includes(line)),
      dates: ohpDates(outcome, result.today, facts, bundle),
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

/** Written the US way in every language, like every number the check prints. */
function count(value: number): string {
  return value.toLocaleString(NUMBER_LOCALE, { maximumFractionDigits: 2 });
}

/** "40 of 80 hours a month" and "40 hours short", as the hours picture prints them. */
export function hoursLines(hours: HoursPicture, bundle: CoverageBundle = ENGLISH_BUNDLE): { total: string; gap: string } {
  const copy = bundle.copy.result;
  return {
    total: fill(copy.hours, { counted: count(hours.counted), required: count(hours.required) }),
    gap: fill(copy.hoursShort, { short: count(hours.short) }),
  };
}

export function sectionTitle(key: SectionKey, program: ProgramId, bundle: CoverageBundle = ENGLISH_BUNDLE): string {
  return fill(bundle.copy.result.sections[key], { agency: bundle.strings.agency[program] });
}

/** The expanders a program offers, in the order shown. Each is closed at first. */
export function expanderKeys(view: ProgramView): SectionKey[] {
  const { outcome } = view;
  const keys: SectionKey[] = ['why'];
  if (waysToMeet(outcome).length > 0) keys.push('options');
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
export function visibleText(
  result: CoverageResult,
  view?: ResultView,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): string[] {
  view ??= resultView(result, { bundle });
  const { strings } = bundle;
  const copy = bundle.copy.result;
  const lines: string[] = [copy.eyebrow, copy.title, bundle.copy.standingLine];

  for (const program of view.programs) {
    const { outcome } = program;
    const hours = program.hours ? hoursLines(program.hours, bundle) : null;
    const hoursText = hours ? [...(program.hours?.label ? [program.hours.label] : []), hours.total, hours.gap] : [];
    const callLine = `${program.call.label} ${program.call.phone}`;
    const dates = program.dates ? [program.dates.text, program.dates.sourceLabel] : [];
    const next = program.nextStep ? [copy.sections.next, program.nextStep] : [];

    if (program.startHere) lines.push(program.startHere);
    lines.push(strings.programs[outcome.program], program.kindLabel, outcome.headline);

    if (outcome.kind === 'cannot_tell') {
      // The open fact and who settles it sit straight under the headline.
      if (outcome.deciders.length > 0) {
        lines.push(copy.sections.deciders, ...outcome.deciders.map((decider) => decider.text));
        if (program.ask) lines.push(program.askLead ? `${program.askLead} ${callLine}` : callLine);
      }
      lines.push(...next, ...hoursText, ...dates);
      if (!program.ask) lines.push(callLine);
    } else if (program.condition) {
      lines.push(program.condition.text, ...program.condition.then, ...hoursText, ...next, ...dates, callLine);
    } else {
      lines.push(...dates, ...hoursText, ...next, callLine);
    }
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
    lines.push(fill(copy.detailsTitle, { program: bundle.copy.programShort[program.outcome.program] }));
    lines.push(...expanderKeys(program).map((key) => sectionTitle(key, program.outcome.program, bundle)));
  }
  return lines;
}

export function wordCount(lines: readonly string[]): number {
  return lines.join(' ').trim().split(/\s+/).filter(Boolean).length;
}
