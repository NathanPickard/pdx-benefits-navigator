import {
  NUMBER_LOCALE,
  OHP_LIMITS,
  OREGON_DETAILS,
  RULES,
  SNAP_LIMITS,
  UNCONFIRMED_FACTS,
  fill,
  type CoverageAnswers,
  type CoverageResult,
  type Ground,
  type GroundCertainty,
  type ProgramId,
  type ProgramOutcome,
  type Rule,
  type RuleId,
  type UnconfirmedFacts,
} from '@/lib/coverage';
import { COVERAGE_CONTACTS, type CoverageContacts } from '@/lib/coverage/contacts';
import type {
  ExemptionLetterInput,
  HoursLogInput,
  NextStep,
  NextStepsInput,
  PersonDetails,
} from '@/lib/coverage/documents';

import { ENGLISH_BUNDLE, type CoverageBundle } from './bundles';
import { COVERAGE_COPY, type LetterGroundKey } from './copy';
import { checkedOn, endsOn, longDate, ohpDates, restsOnSnap } from './resultLayout';

/**
 * What goes on the papers, and the words the page shows around them.
 *
 * The papers are always in English, because agency staff read them. So a
 * function that takes a bundle is used twice
 * on a page in another language: with the page's bundle for what the person
 * reads on screen, and with none (English) for what is printed. Give each the
 * result evaluated in the same language.
 */

type Rules = Readonly<Record<RuleId, Pick<Rule, 'citation' | 'verified' | 'lastChecked' | 'status'>>>;

/** The optional details a person types for their papers. Held in memory only. */
export interface PersonForm {
  name: string;
  caseNumber: string;
  /** `YYYY-MM-DD`, as a date input gives it, or empty. */
  dateOfBirth: string;
  phone: string;
  /** One address line per text line. */
  address: string;
}

export const EMPTY_PERSON: PersonForm = { name: '', caseNumber: '', dateOfBirth: '', phone: '', address: '' };

export function personDetails(form: PersonForm): PersonDetails {
  const details: PersonDetails = { name: form.name.trim() };
  if (form.caseNumber.trim()) details.caseNumber = form.caseNumber.trim();
  if (form.dateOfBirth) details.dateOfBirth = form.dateOfBirth;
  if (form.phone.trim()) details.phone = form.phone.trim();
  const addressLines = form.address
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (addressLines.length > 0) details.addressLines = addressLines;
  return details;
}

export function joinPrograms(programs: readonly ProgramId[], bundle: CoverageBundle = ENGLISH_BUNDLE): string {
  return new Intl.ListFormat(bundle.locale, { type: 'conjunction' }).format(
    programs.map((program) => bundle.copy.programShort[program])
  );
}

/* ─────────────────────── Exemption letter ─────────────────────── */

const LETTER_VALUES: Partial<Record<LetterGroundKey, Record<string, number | string>>> = {
  ohp_child: { maxAge: OHP_LIMITS.childMaxAge.value },
  ohp_foster: {
    underAge: OHP_LIMITS.fosterYouthMaxAge.value + 1,
    pageAge: OREGON_DETAILS.ohpFosterYouthPageMaxAge,
  },
  snap_child: { underAge: SNAP_LIMITS.childUnderAge.value },
};

function isLetterGround(ground: Ground): ground is Ground & { key: LetterGroundKey } {
  return ground.certainty !== 'short_term' && Object.hasOwn(COVERAGE_COPY.letterGrounds, ground.key);
}

/** One reason a person can put in their exemption letter. */
export interface LetterReason {
  id: string;
  program: ProgramId;
  certainty: GroundCertainty;
  /** The reason in the person's own voice. The letter prints the English one. */
  label: string;
  /** The proof in the person's own voice. The letter prints the English one. */
  proof: string;
  /** The same proof as the result screen words it, to show beside the choice. */
  proofHint: string;
  citation: string;
  /** False while any rule behind the citation is unchecked against the official text. */
  citationVerified: boolean;
  /** ISO date the rules behind the citation were checked, or null while any is unchecked. */
  citationChecked: string | null;
  /**
   * False on a result we cannot tell: the letter says "I believe I am exempt",
   * and there that turns on a fact only the person knows. They tick the reason
   * to claim it. Everywhere else a reason starts ticked.
   */
  preselected: boolean;
}

/**
 * The reasons an outcome offers for a letter: grounds that appear to apply,
 * then grounds the agency decides. Grounds that only cover a short time are
 * left out, because the letter claims an exemption. A ground that only may
 * apply uses its `mayApply` wording where the plain wording would say more
 * than the person told us.
 *
 * The ids do not depend on the language, so the reasons a person ticks on a
 * translated page pick the same reasons out of the English list for the letter.
 */
export function letterReasons(
  outcome: ProgramOutcome,
  rules: Rules = RULES,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): LetterReason[] {
  const grounds = outcome.kind === 'exempt' ? [...outcome.grounds, ...outcome.possibleGrounds] : outcome.possibleGrounds;
  return grounds.filter(isLetterGround).map((ground) => {
    const entry = bundle.copy.letterGrounds[ground.key];
    const copy = ground.certainty === 'may_apply' && entry.mayApply ? entry.mayApply : entry;
    const citations = [...new Set(ground.ruleIds.map((id) => rules[id].citation))];
    return {
      id: `${outcome.program}:${ground.key}`,
      program: outcome.program,
      certainty: ground.certainty,
      label: fill(copy.label, LETTER_VALUES[ground.key]),
      proof: copy.proof,
      proofHint: ground.proof,
      citation: citations.join('; '),
      citationVerified: ground.ruleIds.every((id) => rules[id].verified),
      citationChecked: checkedOn(ground.ruleIds, rules),
      preselected: outcome.kind !== 'cannot_tell',
    };
  });
}

export interface LetterChoices {
  /** Ids of the reasons to print. */
  included: ReadonlySet<string>;
  sendProof: boolean;
  addCitations: boolean;
}

/** The reasons that start unticked. */
export function initiallyExcluded(reasons: readonly LetterReason[]): Set<string> {
  return new Set(reasons.filter((reason) => !reason.preselected).map((reason) => reason.id));
}

/**
 * One letter per program with a chosen reason, OHP first. A program with none
 * gets no letter: it would claim an exemption and give no reason for it.
 */
export function exemptionLetterInputs(
  reasons: readonly LetterReason[],
  person: PersonDetails,
  choices: LetterChoices,
  contacts: CoverageContacts = COVERAGE_CONTACTS
): ExemptionLetterInput[] {
  const chosen = reasons.filter((reason) => choices.included.has(reason.id));
  const programs = [...new Set(chosen.map((reason) => reason.program))];
  return programs.map((program) => ({
    person,
    program,
    agency: { name: contacts.programs[program].org },
    grounds: chosen
      .filter((reason) => reason.program === program)
      .map((reason) => ({
        label: reason.label,
        ...(choices.addCitations && reason.citation ? { citation: reason.citation } : {}),
        ...(choices.sendProof ? { proof: reason.proof } : {}),
      })),
  }));
}

/* ─────────────────────── Hours log ─────────────────────── */

export interface MonthChoice {
  /** `YYYY-MM`. */
  value: string;
  year: number;
  /** 1 to 12. */
  month: number;
  label: string;
}

/** An OHP renewal looks at the six months before it, so a log can be made for any of them. */
const MONTHS_BACK = OREGON_DETAILS.ohpRenewalWindowMonths;
const MONTHS_AHEAD = 4;

/** The months an OHP renewal looks back on, this month and the next few, for the log's month picker. */
export function monthChoices(today: Date, locale: string = ENGLISH_BUNDLE.locale): MonthChoice[] {
  const format = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const choices: MonthChoice[] = [];
  for (let offset = -MONTHS_BACK; offset <= MONTHS_AHEAD; offset += 1) {
    const date = new Date(Date.UTC(today.getFullYear(), today.getMonth() + offset, 1));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    choices.push({ value: `${year}-${String(month).padStart(2, '0')}`, year, month, label: format.format(date) });
  }
  return choices;
}

export function currentMonthValue(today: Date): string {
  return monthChoices(today)[MONTHS_BACK].value;
}

/**
 * The outcomes where hours or pay decide the result, or will once it ends, so
 * a log is worth keeping: meeting, short, cannot tell, the OHP result that
 * holds only while the person gets SNAP, and the county result that ends on a date.
 */
export function hoursOutcomes(result: CoverageResult): ProgramOutcome[] {
  return result.programs.filter(
    (outcome) =>
      outcome.kind === 'meeting' ||
      outcome.kind === 'short' ||
      outcome.kind === 'cannot_tell' ||
      restsOnSnap(outcome) ||
      endsOn(outcome) !== null
  );
}

/** The usual monthly pay a person reported, when they work for pay. */
export function usualMonthlyPay(answers: CoverageAnswers): number | undefined {
  const { workHours, monthlyEarnings } = answers;
  return workHours !== undefined && workHours > 0 && monthlyEarnings !== undefined ? monthlyEarnings : undefined;
}

/** A dollar amount, written the US way in every language. */
export function formatPay(amount: number): string {
  return amount.toLocaleString(NUMBER_LOCALE, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

interface HoursLogOptions {
  outcomes: readonly ProgramOutcome[];
  answers: CoverageAnswers;
  person: PersonDetails;
  month: Pick<MonthChoice, 'year' | 'month'>;
  /** False gives the blank form. */
  prefilled: boolean;
}

/** School is a way to meet the OHP rule. For SNAP it can exempt a person, but its hours never count. */
function schoolHoursFor(programs: readonly ProgramId[]): HoursLogInput['schoolHours'] {
  if (!programs.includes('snap')) return 'count';
  return programs.includes('ohp') ? 'count_for_ohp_only' : 'do_not_count';
}

/**
 * The log never gets day rows from the answers: a person reports a usual
 * month, not the days they worked, and the log is signed as true. With two
 * programs the targets are the higher ones, so a month that meets the log
 * meets both rules. When one of the programs has no hours picture, its pay
 * target is not known, so no pay target is printed.
 */
export function hoursLogInput({ outcomes, answers, person, month, prefilled }: HoursLogOptions): HoursLogInput {
  const programs = outcomes.map((outcome) => outcome.program);
  const input: HoursLogInput = {
    person,
    month: { year: month.year, month: month.month },
    schoolHours: schoolHoursFor(programs),
  };
  if (!prefilled) return input;

  const pictures = outcomes.flatMap((outcome) => ('activity' in outcome && outcome.activity ? [outcome.activity] : []));
  input.programs = programs;
  if (pictures.length > 0) {
    input.requiredHours = Math.max(...pictures.map((picture) => picture.requiredHours));
  }
  if (pictures.length > 0 && pictures.length === outcomes.length) {
    input.payTarget = Math.max(...pictures.map((picture) => picture.income.monthlyThreshold));
  }
  const pay = usualMonthlyPay(answers);
  if (pay !== undefined) input.monthlyPay = pay;
  return input;
}

/* ─────────────────────── What to do next ─────────────────────── */

/** Lines in the order first seen, each with every program that gave it. */
function mergeByText(outcomes: readonly ProgramOutcome[], pick: (outcome: ProgramOutcome) => string[]) {
  const programsByLine = new Map<string, ProgramId[]>();
  for (const outcome of outcomes) {
    for (const line of pick(outcome)) {
      programsByLine.set(line, [...(programsByLine.get(line) ?? []), outcome.program]);
    }
  }
  return [...programsByLine.entries()].map(([text, programs]) => ({ text, programs }));
}

/** One way to reach the agency: a phone line, the online account, an office, an address. */
export interface ReportingWay {
  id: string;
  label: string;
  value: string;
  /** `tel:`, `mailto:` or `https:` link for the value, when it has one. */
  href?: string;
  note?: string;
}

/**
 * How Oregon says to report hours or an exemption, for the programs a person
 * is on. Every name, number and address comes from `lib/coverage/contacts.ts`,
 * which names the oregon.gov page each was read on. Names of phone lines,
 * sites and offices are proper names and are never translated; the hours a
 * line is open are worded by the bundle.
 */
export function reportingWays(
  programs: readonly ProgramId[],
  contacts: CoverageContacts = COVERAGE_CONTACTS,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): ReportingWay[] {
  const copy = bundle.copy.papers.steps.ways;
  const unverified = contacts.verified ? {} : { note: bundle.copy.papers.contactUnverified };
  const ways: ReportingWay[] = [];

  for (const program of programs) {
    const { line, phone } = contacts.programs[program];
    ways.push({
      id: `phone:${program}`,
      label: fill(copy.phone[program].label, { line }),
      value: phone,
      href: `tel:${phone}`,
      note: fill(copy.phone[program].note, { hours: copy.phoneHours[program] }),
      ...unverified,
    });
  }
  // ODHS takes other SNAP changes on the ONE line, which an OHP member already has above.
  if (programs.includes('snap') && !programs.includes('ohp')) {
    const { line, phone } = contacts.programs.ohp;
    ways.push({
      id: 'phone:changes',
      label: fill(copy.phoneChanges.label, { line }),
      value: phone,
      href: `tel:${phone}`,
      note: fill(copy.phoneChanges.note, { hours: copy.phoneHours.ohp }),
      ...unverified,
    });
  }
  if (!contacts.verified) return ways;

  ways.push({
    id: 'online',
    label: fill(copy.online.label, { name: contacts.online.name }),
    value: contacts.online.display,
    href: contacts.online.url,
    note: fill(copy.online.note, { app: contacts.online.app }),
  });
  ways.push({
    id: 'in-person',
    label: copy.inPerson.label,
    value: contacts.inPerson.display,
    href: contacts.inPerson.url,
    note: copy.inPerson.note,
  });
  if (programs.includes(contacts.email.program)) {
    ways.push({
      id: 'email',
      label: copy.email.label,
      value: contacts.email.address,
      href: `mailto:${contacts.email.address}`,
      note: copy.email.note,
    });
  }
  if (programs.includes(contacts.mail.program)) {
    ways.push({ id: 'mail:ohp', label: copy.mail.label, value: contacts.mail.lines.join(', ') });
  }
  if (programs.includes('snap')) {
    ways.push({ id: 'mail:snap', label: copy.mail.labelSnap, value: copy.mail.valueSnap });
  }
  if (programs.includes(contacts.help.program)) {
    ways.push({ id: 'help', label: copy.help.label, value: contacts.help.display, href: contacts.help.url, note: copy.help.note });
  }
  return ways;
}

/** What only the agency can settle. A question the person skipped is theirs to answer, so it is not one of these. */
function openQuestions(outcome: ProgramOutcome): string[] {
  if (outcome.kind !== 'cannot_tell') return [];
  return outcome.deciders.filter((decider) => decider.questionId === undefined).map((decider) => decider.text);
}

interface NextStepsOptions {
  contacts?: CoverageContacts;
  facts?: UnconfirmedFacts;
}

/**
 * The page a person keeps: what is still open, what to tell the agency, what to keep, how to
 * report and who to call. The only dates on it are the ones Oregon has
 * published for the OHP rule, without the last safe day once it has passed;
 * it never prints a deadline of our own.
 *
 * Always in English, like every paper: pass the result evaluated in English.
 */
export function nextStepsInput(
  result: CoverageResult,
  person: PersonDetails,
  { contacts = COVERAGE_CONTACTS, facts = UNCONFIRMED_FACTS }: NextStepsOptions = {}
): NextStepsInput {
  const copy = COVERAGE_COPY.papers;
  const several = result.programs.length > 1;
  const forPrograms = (programs: ProgramId[]) =>
    several ? { detail: fill(copy.steps.forPrograms, { programs: joinPrograms(programs) }) } : {};

  const steps: NextStep[] = [
    ...mergeByText(result.programs, openQuestions).map(({ text, programs }) => ({
      text: fill(copy.steps.openQuestion, { item: text }),
      ...forPrograms(programs),
    })),
    ...mergeByText(result.programs, (outcome) => outcome.tell).map(({ text, programs }) => ({
      text,
      ...forPrograms(programs),
    })),
    ...mergeByText(result.programs, (outcome) => outcome.keep).map(({ text, programs }) => ({
      text: fill(copy.steps.keep, { item: text }),
      ...forPrograms(programs),
    })),
  ];

  const input: NextStepsInput = {
    steps,
    contacts: reportingWays(
      result.programs.map((outcome) => outcome.program),
      contacts
    ).map(({ label, value, note }) => ({ label, value, ...(note ? { note } : {}) })),
  };

  const dates = result.programs.map((outcome) => ohpDates(outcome, result.today, facts)).find((found) => found !== null);
  if (dates) {
    input.dates = [
      { label: copy.steps.dates.ohpStart, date: dates.start },
      ...(dates.through && !dates.ended ? [{ label: copy.steps.dates.ohpNoClosure, date: dates.through }] : []),
    ];
  }
  if (person.name || person.caseNumber) {
    input.person = { name: person.name, ...(person.caseNumber ? { caseNumber: person.caseNumber } : {}) };
  }
  return input;
}

/** "We read them on <date>", for the note under the ways to report. */
export function contactsReadLine(
  contacts: CoverageContacts = COVERAGE_CONTACTS,
  bundle: CoverageBundle = ENGLISH_BUNDLE
): string {
  return fill(bundle.copy.papers.steps.waysSource, { date: longDate(contacts.read, bundle.locale) });
}
