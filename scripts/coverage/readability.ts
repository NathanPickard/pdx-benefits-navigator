/**
 * Reading level of the words on the "keep your coverage" page.
 *
 * Run: npx tsx scripts/coverage/readability.ts [--top N]
 *
 * Prints a Flesch-Kincaid grade for
 *   1. every question, with its help text and its answer labels,
 *   2. what each result shows before anything is opened, for a few sample people,
 *   3. the page's own words in `components/coverage/copy.ts`,
 * then the hardest sentences with the file and key each one lives in. The
 * target is grade 6 or lower for everything a person sees without opening an
 * expander.
 *
 * The numbers are rough. Syllables are counted by a small rule of thumb (vowel
 * groups, less a silent "e"), not a dictionary, so a word can be off by one. A
 * number or a dollar amount counts as one word of one syllable. Short forms
 * read as letters (OHP, ODHS) count one syllable a letter. Law quotes are left
 * out: they are the law's words, not ours. A grade for one sentence swings
 * much more than a grade for a page; treat the list of hard sentences as where
 * to look, not as a score. No dependency, no network, nothing written.
 */
import path from 'node:path';

import { COVERAGE_COPY } from '../../components/coverage/copy';
import { resultView, visibleText, wordCount } from '../../components/coverage/resultLayout';
import { COVERAGE_STRINGS_EN, evaluateCoverage, listQuestions, questionPath } from '../../lib/coverage';
import type { CoverageAnswers } from '../../lib/coverage';

export const TARGET_GRADE = 6;

/* ─────────────────────── Counting ─────────────────────── */

/** Short forms said as one word. Every other all-capitals word is read letter by letter. */
const SAID_AS_WORDS: Record<string, number> = { SNAP: 1, TANF: 2, STEP: 1, JOBS: 1, ONE: 1, PO: 2, ZIP: 1, OR: 2 };

/** Words the rule of thumb gets wrong often enough to matter here. */
const KNOWN: Record<string, number> = {
  area: 3,
  every: 2,
  different: 2,
  business: 2,
  family: 3,
  usual: 3,
  usually: 4,
  people: 2,
  agency: 3,
  idea: 3,
  being: 2,
  doing: 2,
  going: 2,
  create: 2,
  created: 3,
  medicaid: 4,
  medicare: 3,
  oregon: 3,
  caregiver: 3,
  sometimes: 2,
  something: 2,
  somewhere: 2,
  anywhere: 3,
  employed: 2,
  enrolled: 2,
  excused: 2,
  refused: 2,
  used: 1,
  based: 1,
  asked: 1,
  checked: 1,
  worked: 1,
  listed: 2,
  printed: 2,
  counted: 2,
  rates: 1,
  takes: 1,
  makes: 1,
  gives: 1,
  comes: 1,
  times: 1,
  lines: 1,
  rules: 1,
  dates: 1,
  notices: 3,
  services: 3,
  changes: 2,
  pages: 2,
  uses: 2,
  wages: 2,
};

export function syllables(word: string): number {
  // A number, a dollar amount, a web or email address: one word, one beat.
  if (/^[\d$.,%:/-]+$/.test(word) || /[a-z]\.[a-z]/i.test(word)) return 1;
  const letters = word.replace(/[^A-Za-z]/g, '');
  if (letters.length === 0) return 1;
  if (letters.length <= 5 && letters === letters.toUpperCase() && letters.length > 1) {
    return SAID_AS_WORDS[letters] ?? letters.length;
  }
  const lower = letters.toLowerCase();
  if (KNOWN[lower] !== undefined) return KNOWN[lower];
  if (lower.length <= 3) return 1;

  let stem = lower;
  // A final "e" is silent ("rule"), but not in "-le" after a consonant ("table").
  if (/[^aeiouy]e$/.test(stem) && !/[^aeiouy]le$/.test(stem)) stem = stem.slice(0, -1);
  // "-es" and "-ed" add no syllable after most consonants ("hours", "asked"), but do after s, x, z, ch, sh, t, d.
  else if (/[^aeiouy]es$/.test(stem) && !/(s|x|z|ch|sh|c|g)es$/.test(stem)) stem = stem.slice(0, -2);
  else if (/[^aeiouytd]ed$/.test(stem)) stem = stem.slice(0, -2);

  const groups = stem.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function words(text: string): string[] {
  return text.match(/[$]?[A-Za-z0-9][A-Za-z0-9'\u2019.,%/:-]*[A-Za-z0-9%]|[A-Za-z0-9]/g) ?? [];
}

/** Splits at a full stop, question mark or exclamation mark that ends a sentence. */
export function sentences(text: string): string[] {
  const safe = text
    .replace(/\b([ap])\.m\./g, '$1m')
    .replace(/\bU\.S\.C\./g, 'USC')
    .replace(/\u2026/g, ' ');
  return safe
    .split(/(?<=[.!?])["\u201D)]?\s+|\n+/)
    .map((piece) => piece.trim())
    .filter((piece) => words(piece).length > 0);
}

export interface Tally {
  words: number;
  sentences: number;
  syllables: number;
}

export function tally(texts: readonly string[]): Tally {
  const total: Tally = { words: 0, sentences: 0, syllables: 0 };
  for (const text of texts) {
    for (const sentence of sentences(text)) {
      const found = words(sentence);
      total.sentences += 1;
      total.words += found.length;
      total.syllables += found.reduce((sum, word) => sum + syllables(word), 0);
    }
  }
  return total;
}

/** Flesch-Kincaid grade level: 0.39 x words per sentence + 11.8 x syllables per word - 15.59. */
export function gradeOf({ words: w, sentences: s, syllables: y }: Tally): number {
  if (w === 0 || s === 0) return 0;
  return 0.39 * (w / s) + 11.8 * (y / w) - 15.59;
}

/**
 * A label ("Why", "Proof to keep", "Oregon Health Plan (OHP)") is not a
 * sentence: a short one drags a grade down and a name pushes it up. Running
 * text is what ends like a sentence, or is long enough to read as one.
 */
const RUNNING_TEXT_WORDS = 6;

export function isRunningText(sentence: string): boolean {
  return /[.!?]["\u201D)]?$/.test(sentence) || words(sentence).length >= RUNNING_TEXT_WORDS;
}
/** One long word decides the grade of a very short sentence, so the hard list starts at eight words. */
const HARD_SENTENCE_WORDS = 8;

export interface Grade {
  /** Running text only (see `isRunningText`): the number to hold to the target. */
  grade: number;
  /** Every string, short labels included. */
  gradeWithLabels: number;
  words: number;
}

export function grade(texts: readonly string[]): Grade {
  const running = texts.flatMap(sentences).filter(isRunningText);
  const all = tally(texts);
  return { grade: gradeOf(tally(running)), gradeWithLabels: gradeOf(all), words: all.words };
}

/* ─────────────────────── What to measure ─────────────────────── */

/** Values that stand in for `{name}` in a template, so a sentence is measured as a person reads it. */
const SAMPLE_VALUES: Record<string, string> = {
  agency: 'ODHS',
  org: 'Oregon Department of Human Services',
  program: 'OHP',
  programs: 'OHP and SNAP',
  county: 'Multnomah',
  question: 'How old are you?',
  date: 'January 1, 2027',
  start: 'January 1, 2027',
  through: 'June 30, 2027',
  federalDate: 'January 1, 2027',
  latestDate: 'December 31, 2028',
  periodStart: 'January 1, 2025',
  periodEnd: 'December 31, 2027',
  earnings: '$640',
  income: '$640',
  threshold: '$580',
  average: '$600',
  monthly: '$942.50',
  pay: '$640',
  line: 'ONE Customer Service',
  name: 'ONE Online',
  app: 'Oregon ONE Mobile',
  site: 'ODHSoffices.oregon.gov',
  hours: '40',
  item: 'Every letter ODHS sends you.',
  rule: 'in a SNAP household and not exempt from the SNAP work rules',
};

export function fillSample(template: string): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => SAMPLE_VALUES[name] ?? '40');
}

export interface Entry {
  file: string;
  key: string;
  text: string;
}

const STRINGS_FILE = 'lib/coverage/strings.ts';
const COPY_FILE = 'components/coverage/copy.ts';

/** Keys that hold a setting, an address or a file name, not words a person reads as prose. */
const NOT_PROSE = new Set(['locale', 'path', 'fileName', 'dollarSign']);

export function entries(value: unknown, file: string, key = ''): Entry[] {
  if (typeof value === 'string') return [{ file, key, text: fillSample(value) }];
  if (Array.isArray(value)) return value.flatMap((item, i) => entries(item, file, `${key}[${i}]`));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([name, child]) =>
    NOT_PROSE.has(name) ? [] : entries(child, file, key ? `${key}.${name}` : name)
  );
}

interface Sample {
  name: string;
  answers: CoverageAnswers;
}

const WORKER: CoverageAnswers = {
  benefits: 'snap',
  age: 30,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: false,
  health: [],
  situations: [],
  school: 'none',
  workHours: 40,
  monthlyEarnings: 640,
  otherActivities: [],
  otherFacts: [],
};

const PARENT: CoverageAnswers = {
  benefits: 'both',
  age: 34,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: true,
  youngestChildAge: 5,
};

export const SAMPLES: Sample[] = [
  { name: 'Parent of a 5-year-old, OHP and SNAP', answers: PARENT },
  { name: 'Parent of a 5-year-old, OHP only', answers: { ...PARENT, benefits: 'ohp' } },
  { name: 'Age 30, SNAP only, 40 hours for $640', answers: WORKER },
  { name: 'Age 30, OHP and SNAP, 40 hours for $640', answers: { ...WORKER, benefits: 'both' } },
  {
    name: 'Age 30, OHP only, 20 hours for $300',
    answers: { ...WORKER, benefits: 'ohp', workHours: 20, monthlyEarnings: 300, householdMonthlyIncome: 300 },
  },
  {
    name: 'Age 30, OHP and SNAP, health problem, no work',
    answers: { ...WORKER, benefits: 'both', health: ['health_condition'], workHours: 0, monthlyEarnings: 0, householdMonthlyIncome: 0 },
  },
  { name: 'Age 70, OHP and SNAP', answers: { benefits: 'both', age: 70 } },
  { name: 'Age 30, SNAP only, county not known', answers: { ...WORKER, county: 'not_sure' } },
];

/* ─────────────────────── Report ─────────────────────── */

function fixed(value: number): string {
  return value.toFixed(1).padStart(5);
}

function mark(value: number): string {
  return value > TARGET_GRADE ? '  over' : '';
}

function line(label: string, result: Grade): string {
  return `  ${fixed(result.grade)}${mark(result.grade).padEnd(6)} ${String(result.words).padStart(5)} words  ${label}`;
}

function main(): void {
  const topArg = process.argv.indexOf('--top');
  const top = topArg > 0 ? Number(process.argv[topArg + 1]) || 10 : 10;

  console.log('Reading level, "keep your coverage" (Flesch-Kincaid grade; target: 6 or lower)');
  console.log('Rough: syllables come from a rule of thumb, numbers count as one short word, and a');
  console.log('grade for a single sentence swings widely. Grades are for running text: labels of a few');
  console.log('words with no full stop ("Why", "Proof to keep") are left out, and shown in the second number.\n');

  // 1. Questions
  console.log('1. Questions (lib/coverage/strings.ts)');
  console.log('  grade         words  question');
  const questions = listQuestions();
  const questionTexts: string[] = [];
  for (const question of questions) {
    const texts = [question.text, question.help ?? '', ...(question.options ?? []).map((option) => option.label)].filter(Boolean);
    questionTexts.push(...texts);
    console.log(line(`${question.id}: ${question.text}`, grade(texts)));
  }
  const allQuestions = grade(questionTexts);
  console.log(line(`ALL ${questions.length} QUESTIONS, help and answer labels`, allQuestions));
  console.log(`         with short labels counted too: ${allQuestions.gradeWithLabels.toFixed(1)}\n`);

  // 2. Results, before anything is opened
  console.log('2. Results: what is on screen before anything is opened');
  console.log('  grade         words  sample');
  const outcomeTexts: string[] = [];
  for (const sample of SAMPLES) {
    const result = evaluateCoverage(questionPath(sample.answers).answers);
    const lines = visibleText(result, resultView(result));
    outcomeTexts.push(...lines);
    const result6 = grade(lines);
    console.log(line(`${sample.name} [${result.programs.map((outcome) => `${outcome.program}: ${outcome.kind}`).join(', ')}]`, { ...result6, words: wordCount(lines) }));
  }
  console.log(line('ALL SAMPLES', grade(outcomeTexts)));
  console.log('');

  // 3. The page's own words
  console.log(`3. The page's own words (${COPY_FILE})`);
  console.log('  grade         words  part');
  const copyEntries = entries(COVERAGE_COPY, COPY_FILE);
  const parts = [...new Set(copyEntries.map((entry) => entry.key.split('.')[0]))];
  for (const part of parts) {
    const texts = copyEntries.filter((entry) => entry.key.split('.')[0] === part).map((entry) => entry.text);
    console.log(line(part, grade(texts)));
  }
  const allCopy = grade(copyEntries.map((entry) => entry.text));
  console.log(line('ALL OF copy.ts', allCopy));
  console.log(`         with short labels counted too: ${allCopy.gradeWithLabels.toFixed(1)}\n`);

  // 4. Hardest sentences. Rule labels name a rule and are read beside its quote; they are not sentences.
  const stringEntries = entries({ ...COVERAGE_STRINGS_EN, ruleLabels: undefined }, STRINGS_FILE);
  const hard = [...stringEntries, ...copyEntries]
    .flatMap((entry) => sentences(entry.text).map((sentence) => ({ ...entry, sentence })))
    .filter(({ sentence }) => words(sentence).length >= HARD_SENTENCE_WORDS)
    .map((found) => ({ ...found, grade: gradeOf(tally([found.sentence])) }))
    .sort((a, b) => b.grade - a.grade);
  const seen = new Set<string>();
  const unique = hard.filter(({ sentence }) => (seen.has(sentence) ? false : (seen.add(sentence), true)));
  const over = unique.filter((found) => found.grade > TARGET_GRADE);

  console.log(
    `4. The ${top} hardest sentences of ${HARD_SENTENCE_WORDS} words or more (of ${unique.length}; ${over.length} are over grade ${TARGET_GRADE})`
  );
  for (const file of [STRINGS_FILE, COPY_FILE]) {
    console.log(`   over grade ${TARGET_GRADE} in ${file}: ${over.filter((found) => found.file === file).length}`);
  }
  for (const found of unique.slice(0, top)) {
    console.log(`\n  ${found.grade.toFixed(1)}  ${found.file}  ${found.key}`);
    console.log(`        ${found.sentence}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) main();
