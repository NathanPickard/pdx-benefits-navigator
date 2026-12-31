import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  COVERAGE_STRINGS_EN,
  OREGON_COUNTIES,
  evaluateCoverage,
  listQuestions,
  questionPath,
} from '../../../lib/coverage/index.js';
import type { CoverageAnswers } from '../../../lib/coverage/index.js';
import { COVERAGE_CONTACTS } from '../../../lib/coverage/contacts.js';
import { buildExemptionLetter, documentToText } from '../../../lib/coverage/documents/index.js';
import { LANGUAGES, type LanguageCode } from '../../../lib/i18n.js';
import {
  COVERAGE_BUNDLES,
  ENGLISH_BUNDLE,
  coverageBundle,
  coverageLanguages,
  type CoverageBundle,
} from '../bundles.js';
import { CoverageCheck } from '../CoverageCheck.js';
import { snapshotState } from '../checkState.js';
import { COVERAGE_COPY } from '../copy.js';
import {
  contactsReadLine,
  exemptionLetterInputs,
  formatPay,
  letterReasons,
  monthChoices,
  reportingWays,
} from '../documentInputs.js';
import { LANGUAGE_PARAM, coverageCheckHref, languageFromParam, withLanguage } from '../language.js';
import { parseNumber } from '../numberAnswer.js';
import { expanderKeys, hoursLines, longDate, resultView, toneOf, visibleText } from '../resultLayout.js';
import { CLOSE, OPEN, markedBundle, withoutMarked } from './helpers.js';

const TRANSLATED = coverageLanguages().filter((code) => code !== 'en');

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

/** On both programs with nothing that exempts: every question but the child's age is asked. */
const WORKER: CoverageAnswers = {
  benefits: 'both',
  age: 24,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: false,
  health: ['health_condition'],
  situations: ['veteran_partial'],
  school: 'less_than_half_time',
  workHours: 37.5,
  monthlyEarnings: 300,
  householdMonthlyIncome: 300,
  otherActivities: ['work_program', 'volunteer'],
  workProgramHours: 4,
  volunteerHours: 4,
  otherFacts: ['seasonal', 'hospital_stay'],
  earningsLast6Months: 1200,
};

const SNAP_WORKER: CoverageAnswers = {
  benefits: 'snap',
  age: 30,
  county: 'Multnomah',
  pregnancy: 'no',
  tribal: 'no',
  caresForChild: false,
  health: [],
  situations: [],
  school: 'none',
  workHours: 30,
  monthlyEarnings: 480,
  otherActivities: [],
};

const SAMPLES: CoverageAnswers[] = [
  PARENT,
  WORKER,
  SNAP_WORKER,
  { ...SNAP_WORKER, workHours: 40, monthlyEarnings: 640 },
  { ...SNAP_WORKER, county: 'Gilliam', workHours: 0, monthlyEarnings: undefined },
  { ...SNAP_WORKER, county: 'not_sure' },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', householdMonthlyIncome: 480, otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'ohp', medicare: 'no', householdMonthlyIncome: 480, otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'ohp', medicare: 'no', householdMonthlyIncome: 2000, otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', workHours: 140, monthlyEarnings: 2100, otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', health: ['ssi_ssdi', 'other_disability_pay', 'in_treatment', 'cares_for_disabled'] },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', situations: ['veteran_total', 'tanf_jobs', 'unemployment_benefits', 'recent_release'] },
  { ...SNAP_WORKER, benefits: 'both', age: 26, medicare: 'no', situations: ['foster_care_at_18'], school: 'half_time_or_more' },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', tribal: 'ihs_eligible' },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', tribal: 'member' },
  { ...SNAP_WORKER, benefits: 'ohp', pregnancy: 'recent', medicare: 'no', workHours: 0, householdMonthlyIncome: 0, otherFacts: ['medical_travel', 'disaster'] },
  { ...SNAP_WORKER, benefits: 'both', pregnancy: 'pregnant' },
  { benefits: 'both', age: 70 },
  { benefits: 'both', age: 17 },
  { benefits: 'ohp', age: 40, pregnancy: 'no', medicare: 'yes' },
  { benefits: 'both', age: 30, county: 'not_sure', pregnancy: 'no', medicare: 'not_sure', tribal: 'no' },
  { benefits: 'both', age: 30 },
];

/** The days on which a dated Oregon fact reads differently. */
const DAYS = ['2026-12-31', '2027-01-01', '2027-06-30', '2027-07-01'];

const UNFILLED = /\{\w+\}/;

function flatten(value: unknown, path = '', into = new Map<string, string>()): Map<string, string> {
  if (typeof value === 'string') into.set(path, value);
  else if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) flatten(item, path ? `${path}.${key}` : key, into);
  }
  return into;
}

function placeholders(text: string): string[] {
  return [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
}

/** Every string in a value, however deep. */
function stringsIn(value: unknown): string[] {
  return [...flatten(value).values()];
}

function withBundle<T>(language: LanguageCode, bundle: CoverageBundle, run: () => T): T {
  const before = COVERAGE_BUNDLES[language];
  COVERAGE_BUNDLES[language] = { strings: bundle.strings, copy: bundle.copy };
  try {
    return run();
  } finally {
    if (before) COVERAGE_BUNDLES[language] = before;
    else delete COVERAGE_BUNDLES[language];
  }
}

// ──── the registry and the address ────

test('bundles: English, Spanish and Vietnamese are registered, each with its own wording', () => {
  assert.deepEqual(coverageLanguages(), ['en', 'es', 'vi']);
  assert.equal(coverageBundle('en'), ENGLISH_BUNDLE);
  for (const language of TRANSLATED) {
    const bundle = coverageBundle(language);
    assert.equal(bundle.language, language);
    assert.equal(bundle.locale, bundle.strings.locale);
    assert.notEqual(bundle.copy.intro.title, COVERAGE_COPY.intro.title);
    assert.equal(coverageBundle(language), bundle, 'the same object each time, so screens are not rebuilt');
  }
});

test('bundles: a language with no bundle shows in English and is not offered on the switch', () => {
  const spanish = COVERAGE_BUNDLES.es;
  delete COVERAGE_BUNDLES.es;
  try {
    assert.equal(coverageBundle('es'), ENGLISH_BUNDLE);
    assert.deepEqual(coverageLanguages(), ['en', 'vi']);
    const html = renderToStaticMarkup(createElement(CoverageCheck, { language: 'es' }));
    assert.ok(html.includes(COVERAGE_COPY.intro.title));
    assert.ok(!html.includes(COVERAGE_COPY.language.notice));
  } finally {
    COVERAGE_BUNDLES.es = spanish;
  }
});

test('address: ?lang= names the language, and anything else is English', () => {
  assert.equal(LANGUAGE_PARAM, 'lang');
  assert.equal(languageFromParam('es'), 'es');
  assert.equal(languageFromParam('vi'), 'vi');
  for (const other of [null, undefined, '', 'en', 'ES', 'fr', 'es-US', '__proto__']) {
    assert.equal(languageFromParam(other), 'en', String(other));
  }
});

test('address: the link to the check carries the language, and English keeps the plain address', () => {
  assert.equal(coverageCheckHref(), '/keep-coverage');
  assert.equal(coverageCheckHref('en'), '/keep-coverage');
  assert.equal(coverageCheckHref('vi'), '/keep-coverage?lang=vi');
  assert.equal(withLanguage('/keep-coverage', '', '', 'es'), '/keep-coverage?lang=es');
  assert.equal(withLanguage('/keep-coverage', '?lang=es', '', 'en'), '/keep-coverage');
  assert.equal(withLanguage('/keep-coverage', '?lang=es&x=1', '#top', 'vi'), '/keep-coverage?lang=vi&x=1#top');
});

// ──── the translated bundles match the English one ────

/** Not wording: an address, program ids, a file name, a symbol, a short form used in every language. */
const SAME_IN_EVERY_LANGUAGE = [/^path$/, /^programIds\./, /^programShort\./, /^question\.dollarSign$/, /^papers\.letter\.fileName$/, /^agency\./];

/**
 * Sentences that read the same in English and in one language, checked by hand.
 * `PENDING` is for copy keys added in English after a translation was made:
 * each holds a copy of the English until it is translated, and the test fails
 * once one is, so the list cannot outlive its reason. It is empty today.
 */
const SAME_AS_ENGLISH: Record<string, { strings: RegExp[]; copy: RegExp[] }> = {
  // "No" is the same word in Spanish.
  es: { strings: [/\.options\.(no|none)$/], copy: [] },
  vi: { strings: [], copy: [] },
};

const PENDING: Record<string, string[]> = { es: [], vi: [] };

for (const language of TRANSLATED) {
  const bundle = coverageBundle(language);
  const parts = [
    { name: 'strings', english: flatten(COVERAGE_STRINGS_EN), translated: flatten(bundle.strings) },
    { name: 'copy', english: flatten(COVERAGE_COPY), translated: flatten(bundle.copy) },
  ] as const;

  test(`${language}: the bundle has the same keys as the English one, and no others`, () => {
    for (const { name, english, translated } of parts) {
      assert.deepEqual([...translated.keys()].sort(), [...english.keys()].sort(), name);
    }
  });

  test(`${language}: every sentence keeps the {name} values of the English one`, () => {
    for (const { name, english, translated } of parts) {
      for (const [path, text] of english) {
        assert.deepEqual(placeholders(translated.get(path) ?? ''), placeholders(text), `${name}: ${path}`);
      }
    }
  });

  test(`${language}: no sentence is left in English`, () => {
    const pending = new Set(PENDING[language] ?? []);
    for (const { name, english, translated } of parts) {
      const allowed = [...(name === 'copy' ? SAME_IN_EVERY_LANGUAGE : [/^agency\./]), ...SAME_AS_ENGLISH[language][name]];
      const same = [...english]
        .filter(([path, text]) => translated.get(path) === text && !allowed.some((pattern) => pattern.test(path)))
        .map(([path]) => path)
        .filter((path) => !(name === 'copy' && pending.has(path)));
      assert.deepEqual(same, [], name);
    }
    for (const path of pending) {
      assert.equal(parts[1].translated.get(path), parts[1].english.get(path), `${path} is translated: take it off the pending list`);
    }
  });

  test(`${language}: no sentence is empty, and the text is in composed (NFC) form`, () => {
    for (const { name, translated } of parts) {
      for (const [path, text] of translated) {
        assert.ok(text.trim().length > 0, `${name}: ${path}`);
        assert.equal(text, text.normalize('NFC'), `${name}: ${path}`);
      }
    }
  });

  test(`${language}: what is not wording is the same as in English`, () => {
    assert.equal(bundle.copy.path, COVERAGE_COPY.path);
    assert.deepEqual(bundle.copy.programIds, COVERAGE_COPY.programIds);
    assert.equal(bundle.copy.intro.pills.length, COVERAGE_COPY.intro.pills.length);
    assert.equal(bundle.copy.intro.points.length, COVERAGE_COPY.intro.points.length);
    assert.doesNotThrow(() => new Intl.DateTimeFormat(bundle.locale));
    assert.equal(new Intl.DateTimeFormat(bundle.locale).resolvedOptions().locale.split('-')[0], language);
  });

  test(`${language}: every question and every result is written with nothing left to fill in`, () => {
    const { strings } = bundle;
    for (const text of stringsIn(listQuestions(strings))) assert.doesNotMatch(text, UNFILLED);

    for (const answers of SAMPLES) {
      for (const today of DAYS) {
        const english = evaluateCoverage(answers, { today });
        const result = evaluateCoverage(answers, { today, strings });
        const label = `${JSON.stringify(answers)} on ${today}`;
        for (const text of stringsIn(result)) assert.doesNotMatch(text, UNFILLED, label);

        // The words change; nothing else does.
        assert.deepEqual(result.programs.map((outcome) => outcome.kind), english.programs.map((outcome) => outcome.kind), label);
        assert.deepEqual(
          result.programs.map((outcome) => [outcome.reasons.map((reason) => `${reason.key}:${reason.state}`), outcome.tell.length, outcome.keep.length]),
          english.programs.map((outcome) => [outcome.reasons.map((reason) => `${reason.key}:${reason.state}`), outcome.tell.length, outcome.keep.length]),
          label
        );

        const path = questionPath(answers, { today, strings });
        const englishPath = questionPath(answers, { today });
        assert.deepEqual(path.answers, englishPath.answers, label);
        assert.deepEqual(path.answered.map((question) => question.id), englishPath.answered.map((question) => question.id), label);
        for (const text of stringsIn(path)) assert.doesNotMatch(text, UNFILLED, label);
      }
    }
  });

  test(`${language}: the result screen is laid out as in English, with nothing left to fill in`, () => {
    for (const answers of SAMPLES) {
      for (const today of DAYS) {
        const label = `${JSON.stringify(answers)} on ${today}`;
        const english = resultView(evaluateCoverage(answers, { today }));
        const result = evaluateCoverage(answers, { today, strings: bundle.strings });
        const view = resultView(result, { bundle });

        for (const text of visibleText(result, view, bundle)) assert.doesNotMatch(text, UNFILLED, label);
        assert.deepEqual(view.programs.map((program) => program.outcome.program), english.programs.map((program) => program.outcome.program), label);
        assert.deepEqual(view.programs.map((program) => toneOf(program.outcome)), english.programs.map((program) => toneOf(program.outcome)), label);
        assert.deepEqual(view.programs.map(expanderKeys), english.programs.map(expanderKeys), label);
        // The line a card leads with is found by its text, so it has to be found in every language.
        assert.deepEqual(
          view.programs.map((program) => program.outcome.tell.indexOf(program.nextStep ?? '')),
          english.programs.map((program) => program.outcome.tell.indexOf(program.nextStep ?? '')),
          label
        );
        assert.deepEqual(
          [view.shared?.nextStep == null, view.shared?.tell.length, view.shared?.keep.length],
          [english.shared?.nextStep == null, english.shared?.tell.length, english.shared?.keep.length],
          label
        );
        assert.deepEqual(view.programs.map((program) => program.ask === null), english.programs.map((program) => program.ask === null), label);
      }
    }
  });

  test(`${language}: the words around the papers are filled in, and the papers stay in English`, () => {
    for (const answers of SAMPLES) {
      const english = evaluateCoverage(answers, { today: DAYS[0] });
      const result = evaluateCoverage(answers, { today: DAYS[0], strings: bundle.strings });
      const shown = result.programs.flatMap((outcome) => letterReasons(outcome, undefined, bundle));
      const printed = english.programs.flatMap((outcome) => letterReasons(outcome));
      const ways = reportingWays(result.programs.map((outcome) => outcome.program), undefined, bundle);

      for (const text of [...stringsIn(shown), ...stringsIn(ways), contactsReadLine(undefined, bundle)]) {
        assert.doesNotMatch(text, UNFILLED, JSON.stringify(answers));
      }
      // The reason a person ticks on the translated page is the reason the English letter prints.
      assert.deepEqual(shown.map((reason) => reason.id), printed.map((reason) => reason.id));
      assert.deepEqual(shown.map((reason) => reason.citation), printed.map((reason) => reason.citation));

      const included = new Set(shown.map((reason) => reason.id));
      const letters = exemptionLetterInputs(printed, { name: '' }, { included, sendProof: true, addCitations: true });
      for (const letter of letters) {
        const text = documentToText(buildExemptionLetter(letter));
        for (const reason of printed.filter((item) => item.program === letter.program)) {
          assert.ok(text.includes(reason.label.replace(/\.$/, '')), reason.id);
        }
        for (const reason of shown) {
          assert.ok(!text.includes(reason.label), `${reason.id}: the letter must not carry translated words`);
        }
      }
    }
  });

  test(`${language}: the check renders every screen, marks the page and says the wording is a machine translation`, () => {
    const intro = renderToStaticMarkup(createElement(CoverageCheck, { language }));
    assert.ok(intro.includes(bundle.copy.intro.title.replaceAll("'", '&#x27;')) || intro.includes(bundle.copy.intro.start));
    assert.ok(intro.includes(bundle.copy.language.notice.replaceAll("'", '&#x27;').replaceAll('"', '&quot;')));
    assert.match(intro, new RegExp(`role="group" aria-label="${bundle.copy.language.choose}"`));
    for (const { label } of LANGUAGES) assert.ok(intro.includes(`aria-label="${label}"`), label);

    for (const answers of [PARENT, WORKER]) {
      const answered = questionPath(answers).answered.length;
      for (let index = 0; index <= answered; index += 1) {
        const html = renderToStaticMarkup(
          createElement(CoverageCheck, { language, today: DAYS[0], initialState: snapshotState({ started: true, answers, index }) })
        );
        assert.doesNotMatch(html, UNFILLED, `screen ${index}`);
      }
    }

    const result = renderToStaticMarkup(
      createElement(CoverageCheck, { language, today: DAYS[0], initialState: snapshotState({ started: true, answers: WORKER, index: 99 }) })
    );
    assert.ok(result.includes(bundle.copy.papers.inEnglish.replaceAll("'", '&#x27;')));
    assert.ok(result.includes(bundle.copy.rule.quotesInEnglish.replaceAll("'", '&#x27;')));
    assert.match(result, /<blockquote lang="en"/);
  });
}

test('English: the page does not say it is a translation, and the papers note is not shown', () => {
  const html = renderToStaticMarkup(
    createElement(CoverageCheck, { today: DAYS[0], initialState: snapshotState({ started: true, answers: WORKER, index: 99 }) })
  );

  assert.ok(html.includes(COVERAGE_COPY.result.title));
  assert.ok(!html.includes(COVERAGE_COPY.language.notice));
  assert.ok(!html.includes(COVERAGE_COPY.papers.inEnglish));
  assert.ok(!html.includes(COVERAGE_COPY.rule.quotesInEnglish));
  assert.match(html, /<blockquote lang="en"/, 'the quotes are marked as English in every language');
});

test('English only: the hours each phone line is open are Oregon\u2019s own words', () => {
  const { phoneHours } = COVERAGE_COPY.papers.steps.ways;
  assert.equal(phoneHours.ohp, COVERAGE_CONTACTS.programs.ohp.hours);
  assert.equal(phoneHours.snap, COVERAGE_CONTACTS.programs.snap.hours);
});

// ──── numbers and dates ────

test('numbers: amounts and counts are written the US way in every language; only dates follow the language', () => {
  for (const language of coverageLanguages()) {
    const bundle = coverageBundle(language);
    const result = evaluateCoverage(WORKER, { today: DAYS[0], strings: bundle.strings });
    const text = stringsIn(result).join('\n');

    assert.ok(text.includes('45.5'), `${language}: 37.5 + 4 + 4 hours`);
    assert.ok(text.includes('$580'), language);
    assert.ok(!/45,5|580\s?(US)?\$|\$\s580/.test(text), language);
    assert.equal(formatPay(1200.5), '$1,200.50');
    assert.deepEqual(
      hoursLines({ counted: 1234.5, required: 80, short: 1, label: null }, bundle),
      {
        total: bundle.copy.result.hours.replace('{counted}', '1,234.5').replace('{required}', '80'),
        gap: bundle.copy.result.hoursShort.replace('{short}', '1'),
      }
    );
  }
  assert.equal(longDate('2027-01-01'), 'January 1, 2027');
  assert.equal(longDate('2027-01-01', 'es-US'), '1 de enero de 2027');
  assert.match(longDate('2027-01-01', 'vi-VN'), /1 th\u00E1ng 1,? (n\u0103m )?2027/);
  assert.notEqual(monthChoices(new Date(2026, 11, 28), 'es-US')[0].label, monthChoices(new Date(2026, 11, 28))[0].label);
});

test('numbers: the error for a number that cannot be read is in the language of the page', () => {
  for (const language of TRANSLATED) {
    const { errors } = coverageBundle(language).copy.question;
    const refused = parseNumber({ unit: 'hours', min: 0, max: 744 }, '37,5', errors);
    assert.deepEqual(refused, { ok: false, error: errors.separators });
    assert.ok(errors.separators.includes('37.5') && errors.separators.includes('1,200'), 'it shows the US way to type a number');
    assert.deepEqual(parseNumber({ unit: 'hours', min: 0, max: 744 }, '37.5', errors), { ok: true, value: 37.5 });
  }
});

test('English: a count of 1 reads right', () => {
  const short = evaluateCoverage({ ...SNAP_WORKER, benefits: 'both', medicare: 'no', workHours: 79, monthlyEarnings: 0, householdMonthlyIncome: 0, otherFacts: [] });
  const text = stringsIn(short).join('\n');

  assert.doesNotMatch(text, /\b1 (more )?hours\b/);
  assert.match(text, /You appear to be short\. Hours you still need: 1\./);
  assert.match(text, /Add more hours\. You need 1 more a month\./);
  assert.match(text, /Work more hours\. You need 1 more a month to reach 80\./);
  assert.equal(hoursLines({ counted: 79, required: 80, short: 1, label: null }).gap, 'Hours short: 1');
});

// ──── the exemption letter for disability pay ────

test('letter: a person on SSI or SSDI asks to be marked as exempt, as the result tells them to', () => {
  const [ohp] = evaluateCoverage({ ...SNAP_WORKER, benefits: 'ohp', medicare: 'no', health: ['ssi_ssdi'] }).programs;
  assert.equal(ohp.kind, 'exempt');
  const [reason] = letterReasons(ohp);
  const ground = ohp.kind === 'exempt' ? ohp.grounds.find((item) => item.key === 'ohp_disability_benefits') : undefined;

  assert.equal(reason.label, 'I get SSI or SSDI. I ask to be marked as exempt.');
  assert.equal(reason.proof, 'My award letter from Social Security.');
  assert.match(ground?.claim ?? '', /Tell ODHS you get SSI or SSDI\. Ask to be marked as exempt\./);
  assert.doesNotMatch(reason.label, /medically frail/);
});

test('letter: a person with other disability pay asks to be marked as medically frail, and does not claim SSI or SSDI', () => {
  const [ohp] = evaluateCoverage({ ...SNAP_WORKER, benefits: 'ohp', medicare: 'no', health: ['other_disability_pay'], householdMonthlyIncome: 0, otherFacts: [] }).programs;
  const reason = letterReasons(ohp).find((item) => item.id === 'ohp:ohp_disability_benefits');
  const ground = ohp.possibleGrounds.find((item) => item.key === 'ohp_disability_benefits');

  assert.equal(reason?.certainty, 'may_apply');
  assert.equal(reason?.label, 'I get disability pay. I ask to be marked as medically frail.');
  assert.equal(reason?.proof, 'My award letter from the VA or my insurance company.');
  assert.match(ground?.claim ?? '', /Ask to be marked as medically frail\./);
});

// ──── nothing on the page is written outside the bundle ────

/** Text that is the same in every language: proper names, addresses and codes that no bundle words. */
const NOT_BUNDLE_WORDING = new Set<string>([
  ...LANGUAGES.flatMap((language) => [language.short, language.label]),
  ...OREGON_COUNTIES,
  COVERAGE_CONTACTS.online.display,
  COVERAGE_CONTACTS.inPerson.display,
  COVERAGE_CONTACTS.help.display,
  COVERAGE_CONTACTS.email.address,
  COVERAGE_CONTACTS.mail.lines.join(', '),
]);

function unmarkedWords(html: string): string[] {
  const decoded = html
    // The law's and the agency's own words stay in English on purpose.
    .replace(/<(blockquote|div|span)[^>]* lang="en"[^>]*>.*?<\/\1>/g, '')
    // Month names come from the browser's own date wording for the bundle's locale.
    .replace(/<option value="\d{4}-\d{2}"[^>]*>[^<]*<\/option>/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
  const pieces = [
    ...decoded.split(/<[^>]*>/),
    ...[...decoded.matchAll(/ (?:aria-label|aria-valuetext|title|placeholder|alt)="([^"]*)"/g)].map((match) => match[1]),
  ];
  return pieces
    .map((piece) => withoutMarked(piece).trim())
    .filter((piece) => /\p{L}/u.test(piece) && !NOT_BUNDLE_WORDING.has(piece));
}

test('made-up language: every word on every screen comes from the bundle', () => {
  const bundle = markedBundle('es');
  withBundle('es', bundle, () => {
    const screens: string[] = [renderToStaticMarkup(createElement(CoverageCheck, { language: 'es' }))];
    for (const answers of [PARENT, WORKER, ...SAMPLES]) {
      const answered = questionPath(answers).answered.length;
      const complete = questionPath(answers).next === null;
      for (let index = 0; index <= answered; index += 1) {
        if (index === answered && !complete && answers !== PARENT && answers !== WORKER) continue;
        screens.push(
          renderToStaticMarkup(
            createElement(CoverageCheck, {
              language: 'es',
              today: DAYS[0],
              initialState: snapshotState({ started: true, answers, index }),
            })
          )
        );
      }
    }

    assert.deepEqual(unmarkedWords(`<p title="Stray">Loose words ${OPEN}Kept ${OPEN}ODHS${CLOSE}.${CLOSE}</p>`), ['Loose words', 'Stray']);
    assert.ok(screens.length > 40);
    assert.ok(screens.some((html) => html.includes(`${OPEN}${COVERAGE_COPY.result.title}${CLOSE}`)));
    assert.ok(screens.some((html) => html.includes(`${OPEN}${COVERAGE_COPY.papers.title}${CLOSE}`)));
    for (const html of screens) assert.deepEqual(unmarkedWords(html), []);
  });
});

test('made-up language: an error shown on a question follows the bundle', () => {
  const bundle = markedBundle('es');
  const refused = parseNumber({ unit: 'years', min: 0, max: 120 }, '1.5', bundle.copy.question.errors);
  assert.deepEqual(refused, { ok: false, error: `${OPEN}${COVERAGE_COPY.question.errors.whole}${CLOSE}` });
});
