import { test } from 'node:test';
import assert from 'node:assert/strict';

import { RULES, RULE_IDS, UNCONFIRMED_FACTS, citedRuleIds, evaluateCoverage } from '../../../lib/coverage/index.js';
import type { CoverageAnswers, RuleId, UnconfirmedFacts } from '../../../lib/coverage/index.js';
import { COVERAGE_CONTACTS } from '../../../lib/coverage/contacts.js';
import { COVERAGE_COPY } from '../copy.js';
import {
  checkedLine,
  expanderKeys,
  longDate,
  ohpDates,
  resultView,
  showsDraftBanner,
  visibleText,
  wordCount,
} from '../resultLayout.js';

/** A parent of a 5-year-old on both programs: exempt on both. */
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

/** On SNAP only, 40 hours a month for $640: short. */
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
  workHours: 40,
  monthlyEarnings: 640,
  otherActivities: [],
};

const SAMPLES: CoverageAnswers[] = [
  PARENT,
  SNAP_WORKER,
  { ...PARENT, benefits: 'ohp' },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'ohp', medicare: 'no', monthlyEarnings: 300, householdMonthlyIncome: 300, otherFacts: [] },
  { ...SNAP_WORKER, benefits: 'both', medicare: 'no', health: ['health_condition'], workHours: 0, monthlyEarnings: 0 },
  { benefits: 'both', age: 70 },
  { benefits: 'both', age: 30, county: 'not_sure', pregnancy: 'no', medicare: 'not_sure', tribal: 'no' },
];

type Marks = Record<RuleId, Pick<(typeof RULES)[RuleId], 'verified' | 'status' | 'lastChecked'>>;

function marksWith(unverified: readonly RuleId[]): Marks {
  return Object.fromEntries(
    RULE_IDS.map((id) => {
      const checked = !unverified.includes(id);
      return [id, { status: RULES[id].status, verified: checked, lastChecked: checked ? RULES[id].lastChecked : null }];
    })
  ) as Marks;
}

function factsWith(change: Partial<{ start: string | null; through: string | null }>): UnconfirmedFacts {
  return {
    ...UNCONFIRMED_FACTS,
    ...('start' in change ? { ohpStartDate: { ...UNCONFIRMED_FACTS.ohpStartDate, value: change.start ?? null } } : {}),
    ...('through' in change
      ? { ohpNoClosureThrough: { ...UNCONFIRMED_FACTS.ohpNoClosureThrough, value: change.through ?? null } }
      : {}),
  };
}

// ──── the "working draft" banner ────

test('draft banner: gone when every rule the result cites is checked', () => {
  const result = evaluateCoverage(PARENT);

  assert.ok(RULE_IDS.every((id) => RULES[id].verified), 'every rule is verified today');
  assert.equal(showsDraftBanner(result), false);
  assert.equal(resultView(result).draft, false);
});

test('draft banner: comes back when one cited rule is unchecked', () => {
  const result = evaluateCoverage(PARENT);
  const cited = result.programs.flatMap(citedRuleIds);

  assert.equal(showsDraftBanner(result, marksWith([cited[0]])), true);
  assert.equal(resultView(result, { rules: marksWith([cited[cited.length - 1]]) }).draft, true);
});

test('draft banner: an unchecked rule the result does not cite does not bring it back', () => {
  const result = evaluateCoverage({ ...PARENT, benefits: 'ohp' });
  const cited = new Set(result.programs.flatMap(citedRuleIds));
  const uncited = RULE_IDS.filter((id) => !cited.has(id));

  assert.ok(uncited.length > 0);
  assert.equal(showsDraftBanner(result, marksWith(uncited)), false);
});

test('checked marker: gives the date for a checked rule and nothing for an unchecked one', () => {
  assert.equal(
    checkedLine({ verified: true, lastChecked: '2026-12-28' }),
    'Checked against the official text on December 28, 2026.'
  );
  assert.equal(checkedLine({ verified: false, lastChecked: null }), null);
  assert.equal(longDate('2027-01-01'), 'January 1, 2027');
});

// ──── Oregon's OHP dates ────

test('OHP dates: one sentence with both dates and the page they were read on, from the facts', () => {
  const [ohp] = evaluateCoverage({ ...PARENT, benefits: 'ohp' }).programs;
  const fact = UNCONFIRMED_FACTS.ohpNoClosureThrough;

  const dates = ohpDates(ohp);

  assert.ok(dates && fact.value && fact.sources);
  assert.ok(dates.text.includes(longDate(UNCONFIRMED_FACTS.ohpStartDate.value ?? '')));
  assert.ok(dates.text.includes(longDate(fact.value)));
  assert.equal(dates.text.split(/[.!?](?:\s|$)/).filter(Boolean).length, 1, 'one sentence');
  assert.equal(dates.sourceUrl, fact.sources[0].url);
  assert.match(dates.sourceUrl, /^https:\/\/www\.oregon\.gov\//);
  assert.ok(dates.sourceLabel.includes(longDate(fact.sources[0].pageDate ?? fact.sources[0].read)));
});

test('OHP dates: follow the facts when they change, and say nothing Oregon has not confirmed', () => {
  const [ohp] = evaluateCoverage({ ...PARENT, benefits: 'ohp' }).programs;

  const moved = ohpDates(ohp, factsWith({ through: '2027-09-30' }));
  const startOnly = ohpDates(ohp, factsWith({ through: null }));
  const nothing = ohpDates(ohp, factsWith({ start: null }));

  assert.match(moved?.text ?? '', /September 30, 2027/);
  assert.match(startOnly?.text ?? '', /January 1, 2027/);
  assert.doesNotMatch(startOnly?.text ?? '', /lose/);
  assert.equal(nothing, null);
});

test('OHP dates: not shown for SNAP, or when the OHP rule does not apply', () => {
  const [snap] = evaluateCoverage(SNAP_WORKER).programs;
  const [ohpAt70] = evaluateCoverage({ benefits: 'ohp', age: 70 }).programs;

  assert.equal(ohpDates(snap), null);
  assert.equal(ohpAt70.kind, 'not_applicable');
  assert.equal(ohpDates(ohpAt70), null);
});

test('OHP dates: on screen before anything is opened, for every OHP result the rule applies to', () => {
  for (const answers of SAMPLES) {
    const result = evaluateCoverage(answers);
    const ohp = result.programs.find((outcome) => outcome.program === 'ohp');
    if (!ohp || ohp.kind === 'not_applicable') continue;

    assert.ok(visibleText(result).some((line) => /June 30, 2027/.test(line)), JSON.stringify(answers));
  }
});

// ──── what goes where ────

test('layout: each program leads with the first thing to tell the agency', () => {
  const result = evaluateCoverage(PARENT);

  const view = resultView(result);

  assert.deepEqual(
    view.programs.map((program) => program.nextStep),
    result.programs.map((outcome) => outcome.tell[0])
  );
  assert.deepEqual(
    view.programs.map((program) => program.call.phone),
    [COVERAGE_CONTACTS.programs.ohp.phone, COVERAGE_CONTACTS.programs.snap.phone]
  );
});

test('layout: a line both programs give moves to the shared block and is shown once', () => {
  const result = evaluateCoverage(PARENT);
  const [ohp, snap] = result.programs;
  const inBoth = ohp.keep.filter((line) => snap.keep.includes(line));

  const view = resultView(result);

  assert.ok(inBoth.length > 0);
  assert.deepEqual(view.shared?.keep, inBoth);
  for (const program of view.programs) {
    assert.ok(program.keep.every((line) => !inBoth.includes(line)));
    assert.ok(program.tellMore.every((line) => !view.shared?.tell.includes(line)));
  }
});

test('layout: no line of a result is dropped or repeated, for any sample', () => {
  for (const answers of SAMPLES) {
    const result = evaluateCoverage(answers);
    const view = resultView(result);
    const shared = view.shared ?? { nextStep: null, tell: [], keep: [] };

    for (const program of view.programs) {
      const { outcome } = program;
      const tell = [program.nextStep, shared.nextStep, ...program.tellMore, ...shared.tell].filter(
        (line): line is string => line !== null && outcome.tell.includes(line)
      );
      const keep = [...program.keep, ...shared.keep.filter((line) => outcome.keep.includes(line))];

      assert.deepEqual([...tell].sort(), [...new Set(outcome.tell)].sort(), JSON.stringify(answers));
      assert.deepEqual([...keep].sort(), [...new Set(outcome.keep)].sort(), JSON.stringify(answers));
    }
    const shownOnce = [
      ...view.programs.flatMap((program) => [program.nextStep, ...program.tellMore]),
      shared.nextStep,
      ...shared.tell,
    ].filter((line) => line !== null);
    if (view.programs.length === 1) assert.equal(new Set(shownOnce).size, shownOnce.length);
    else assert.ok(shared.tell.every((line) => shownOnce.filter((shown) => shown === line).length === 1));
  }
});

test('layout: a person on one program has no shared block', () => {
  assert.equal(resultView(evaluateCoverage(SNAP_WORKER)).shared, null);
});

test('layout: when both programs lead with the same step, it is said once, for both', () => {
  const result = evaluateCoverage({ benefits: 'both', age: 70 });
  const [ohp, snap] = result.programs;
  assert.equal(ohp.tell[0], snap.tell[0], 'both lead with the same line');

  const view = resultView(result);

  assert.equal(view.shared?.nextStep, ohp.tell[0]);
  assert.deepEqual(view.programs.map((program) => program.nextStep), [null, null]);
});

// ──── what is on screen before anything is opened ────

test('visible text: the standing line and both headlines, but nothing that sits behind an expander', () => {
  const result = evaluateCoverage(PARENT);
  const [ohp, snap] = result.programs;

  const lines = visibleText(result);

  assert.ok(lines.includes(COVERAGE_COPY.standingLine));
  assert.ok(lines.includes(ohp.headline) && lines.includes(snap.headline));
  assert.ok(lines.includes(result.disclaimer));
  for (const hidden of [...ohp.timing, ...snap.timing].map((note) => note.text)) assert.ok(!lines.includes(hidden));
  for (const hidden of [...ohp.reasons, ...snap.reasons].map((reason) => reason.text)) assert.ok(!lines.includes(hidden));
  for (const hidden of [...ohp.keep, ...snap.keep]) assert.ok(!lines.includes(hidden));
});

test('visible text: stays within the reading budget, about 350 words for one program and 500 for two', () => {
  const one = wordCount(visibleText(evaluateCoverage(SNAP_WORKER)));
  const two = wordCount(visibleText(evaluateCoverage(PARENT)));

  assert.ok(one <= 350, `one program: ${one} words`);
  assert.ok(two <= 500, `two programs: ${two} words`);
});

test('expanders: a short result offers ways to meet the rule, and every result offers why', () => {
  const [snap] = resultView(evaluateCoverage(SNAP_WORKER)).programs;
  const [ohp] = resultView(evaluateCoverage(PARENT)).programs;

  assert.deepEqual(expanderKeys(snap).slice(0, 2), ['why', 'options']);
  assert.ok(expanderKeys(snap).includes('caveats'), 'unsettled rules have a row of their own');
  assert.equal(expanderKeys(ohp)[0], 'why');
  assert.ok(!expanderKeys(ohp).includes('options'));
});
