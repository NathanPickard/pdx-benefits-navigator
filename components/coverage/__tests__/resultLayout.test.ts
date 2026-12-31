import { test } from 'node:test';
import assert from 'node:assert/strict';

import { RULES, RULE_IDS, UNCONFIRMED_FACTS, citedRuleIds, evaluateCoverage } from '../../../lib/coverage/index.js';
import type { CoverageAnswers, RuleId, UnconfirmedFacts } from '../../../lib/coverage/index.js';
import { COVERAGE_CONTACTS } from '../../../lib/coverage/contacts.js';
import { COVERAGE_COPY } from '../copy.js';
import {
  checkedLine,
  expanderKeys,
  hoursLines,
  kindLabel,
  longDate,
  ohpDates,
  reasonRows,
  resultView,
  showsDraftBanner,
  toneOf,
  visibleText,
  waysToMeet,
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

/** On SNAP only, 30 hours a month for $480: short. */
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

/** The same person with 40 hours for $640: only ODHS can say if pay that high meets the rule. */
const PAID_WORKER: CoverageAnswers = { ...SNAP_WORKER, workHours: 40, monthlyEarnings: 640 };

/** On both programs, 30 hours a month for $480: SNAP short, OHP exempt only through SNAP. */
const THROUGH_SNAP: CoverageAnswers = {
  ...SNAP_WORKER,
  benefits: 'both',
  medicare: 'no',
  householdMonthlyIncome: 480,
  otherFacts: [],
};

/** On SNAP only in a county on Oregon's dated exempt list, with no work. */
const IN_GILLIAM: CoverageAnswers = { ...SNAP_WORKER, county: 'Gilliam', workHours: 0, monthlyEarnings: undefined };
const LAST_LISTED_DAY = '2026-12-31';
const DAY_AFTER = '2027-01-01';

/** The last day Oregon says nobody loses OHP for the rule, and the day after. */
const LAST_SAFE_DAY = '2027-06-30';
const SAFE_DAYS_OVER = '2027-07-01';

/** On OHP only, no work, pregnant in the last 12 months: the one open fact is OHP during the pregnancy. */
const RECENTLY_PREGNANT: CoverageAnswers = {
  ...SNAP_WORKER,
  benefits: 'ohp',
  county: undefined,
  medicare: 'no',
  pregnancy: 'recent',
  workHours: 0,
  monthlyEarnings: undefined,
  householdMonthlyIncome: 0,
  otherFacts: [],
};

const SAMPLES: CoverageAnswers[] = [
  PARENT,
  SNAP_WORKER,
  PAID_WORKER,
  THROUGH_SNAP,
  IN_GILLIAM,
  RECENTLY_PREGNANT,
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

  const dates = ohpDates(ohp, LAST_SAFE_DAY);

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

  const moved = ohpDates(ohp, SAFE_DAYS_OVER, factsWith({ through: '2027-09-30' }));
  const startOnly = ohpDates(ohp, LAST_SAFE_DAY, factsWith({ through: null }));
  const nothing = ohpDates(ohp, LAST_SAFE_DAY, factsWith({ start: null }));

  assert.match(moved?.text ?? '', /September 30, 2027/);
  assert.match(startOnly?.text ?? '', /January 1, 2027/);
  assert.doesNotMatch(startOnly?.text ?? '', /lose/);
  assert.equal(nothing, null);
});

test('OHP dates: not shown for SNAP, or when the OHP rule does not apply', () => {
  const [snap] = evaluateCoverage(SNAP_WORKER).programs;
  const [ohpAt70] = evaluateCoverage({ benefits: 'ohp', age: 70 }).programs;

  assert.equal(ohpDates(snap, LAST_SAFE_DAY), null);
  assert.equal(ohpAt70.kind, 'not_applicable');
  assert.equal(ohpDates(ohpAt70, LAST_SAFE_DAY), null);
});

test('OHP dates: on screen before anything is opened, for every OHP result the rule applies to', () => {
  for (const answers of SAMPLES) {
    const result = evaluateCoverage(answers, { today: LAST_SAFE_DAY });
    const ohp = result.programs.find((outcome) => outcome.program === 'ohp');
    if (!ohp || ohp.kind === 'not_applicable') continue;

    assert.ok(visibleText(result).some((line) => /June 30, 2027/.test(line)), JSON.stringify(answers));
  }
});

test('OHP dates: once the last safe day has passed, the box stops promising and says to ask ODHS', () => {
  const answers: CoverageAnswers = { ...PARENT, benefits: 'ohp' };
  const onLastDay = resultView(evaluateCoverage(answers, { today: LAST_SAFE_DAY })).programs[0].dates;
  const dayAfter = resultView(evaluateCoverage(answers, { today: SAFE_DAYS_OVER })).programs[0].dates;

  assert.equal(onLastDay?.ended, false);
  assert.match(onLastDay?.text ?? '', /no one will lose OHP for it through June 30, 2027/);

  assert.equal(dayAfter?.ended, true);
  assert.doesNotMatch(dayAfter?.text ?? '', /no one will lose/);
  assert.match(dayAfter?.text ?? '', /only through June 30, 2027\. That date has passed/);
  assert.match(dayAfter?.text ?? '', /Ask ODHS/);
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

// ──── the OHP result that rests on SNAP ────

test('through SNAP: the SNAP card comes first and is flagged as the place to start', () => {
  const result = evaluateCoverage(THROUGH_SNAP);
  assert.deepEqual(result.programs.map((outcome) => outcome.program), ['ohp', 'snap'], 'the module keeps OHP first');

  const view = resultView(result);
  const [snap, ohp] = view.programs;

  assert.deepEqual(view.programs.map((program) => program.outcome.program), ['snap', 'ohp']);
  assert.equal(snap.startHere, COVERAGE_COPY.result.startHere);
  assert.equal(ohp.startHere, null);
  assert.equal(snap.tone, 'short');
  assert.deepEqual(hoursLines(snap.hours ?? assert.fail('the SNAP gap is shown')), {
    total: '30 of 80 hours a month',
    gap: 'Hours short: 50',
  });
});

test('through SNAP: the OHP card is not green, and says the condition before anything else', () => {
  const result = evaluateCoverage(THROUGH_SNAP);
  const ohp = resultView(result).programs.find((program) => program.outcome.program === 'ohp');
  assert.ok(ohp);

  const lines = visibleText(result);
  const headline = lines.indexOf(ohp.outcome.headline);

  assert.equal(ohp.tone, 'conditional');
  assert.equal(ohp.kindLabel, 'Appears exempt only while you get SNAP');
  assert.notEqual(ohp.kindLabel, COVERAGE_COPY.result.kind.exempt);
  assert.match(ohp.outcome.headline, /lasts only while you get SNAP and the SNAP work rule applies to you/);
  assert.match(ohp.condition?.text ?? '', /^If your SNAP stops, the OHP work rule applies to you on its own\./);
  // The two lines right after the pill: the headline, then what happens if SNAP stops, then the OHP hours.
  assert.deepEqual(lines.slice(headline - 1, headline + 4), [
    'Appears exempt only while you get SNAP',
    ohp.outcome.headline,
    ohp.condition?.text,
    '30 of 80 hours a month',
    'Hours short: 50',
  ]);
});

test('through SNAP: the OHP card leads with "do not count on SNAP alone", not with "nothing to send"', () => {
  const result = evaluateCoverage(THROUGH_SNAP);
  const ohp = resultView(result).programs.find((program) => program.outcome.program === 'ohp');
  assert.ok(ohp);

  assert.match(ohp.outcome.tell[0], /^You do not need to send anything/);
  assert.match(ohp.nextStep ?? '', /^Do not count on SNAP alone to keep OHP\./);
  assert.ok(ohp.tellMore.includes(ohp.outcome.tell[0]), 'the first line is kept, one tap away');
  assert.ok(waysToMeet(ohp.outcome).length > 0);
  assert.ok(expanderKeys(ohp).includes('options'), 'the ways to meet the OHP rule are offered');
});

test('through SNAP: a parent exempt on both keeps the plain order and the plain pill', () => {
  const view = resultView(evaluateCoverage(PARENT));

  assert.deepEqual(view.programs.map((program) => program.outcome.program), ['ohp', 'snap']);
  assert.deepEqual(view.programs.map((program) => [program.tone, program.kindLabel, program.startHere, program.condition, program.hours]), [
    ['good', 'Appears exempt', null, null, null],
    ['good', 'Appears exempt', null, null, null],
  ]);
});

// ──── the county result that ends on a date ────

test('dated county: the date is on the pill and in the headline, and the next step is to check in January', () => {
  const result = evaluateCoverage(IN_GILLIAM, { today: LAST_LISTED_DAY });
  const [snap] = resultView(result).programs;

  assert.equal(snap.outcome.kind, 'not_applicable');
  assert.equal(snap.tone, 'dated');
  assert.equal(snap.kindLabel, 'Does not appear to apply through December 31, 2026');
  assert.match(snap.outcome.headline, /through December 31, 2026\. We cannot tell yet about 2027\./);
  assert.match(snap.condition?.text ?? '', /^ODHS has not published the list of exempt counties for 2027\./);
  assert.match(snap.condition?.then[0] ?? '', /^If the SNAP work rule applies in Gilliam County in 2027/);
  assert.match(snap.condition?.then[1] ?? '', /You appear to be short\. Hours you still need: 80\./);
  assert.match(snap.outcome.tell[0], /^You do not need to send anything/);
  assert.equal(snap.nextStep, 'Ask ODHS in January if your county is still on the exempt list. Then run this check again.');
  assert.ok(visibleText(result).includes(snap.condition?.text ?? ''));
});

test('dated county: the day after the date the result is open, with the county as the fact that settles it', () => {
  const result = evaluateCoverage(IN_GILLIAM, { today: DAY_AFTER });
  const [snap] = resultView(result).programs;
  const lines = visibleText(result);

  assert.equal(snap.outcome.kind, 'cannot_tell');
  assert.equal(snap.tone, 'open');
  assert.equal(snap.kindLabel, COVERAGE_COPY.result.kind.cannot_tell);
  assert.equal(snap.condition, null);
  assert.ok(lines.some((line) => /^Whether the SNAP work rule applies in Gilliam County now\./.test(line)));
});

// ──── a result we cannot tell ────

test('cannot tell: the fact that settles it follows the headline, with who to ask and their number', () => {
  const result = evaluateCoverage(RECENTLY_PREGNANT);
  const [ohp] = resultView(result).programs;
  const lines = visibleText(result);
  const headline = lines.indexOf(ohp.outcome.headline);

  assert.equal(ohp.outcome.kind, 'cannot_tell');
  assert.equal(ohp.ask, 'Ask ODHS.');
  assert.equal(lines[headline + 1], COVERAGE_COPY.result.sections.deciders);
  assert.match(lines[headline + 2], /^Whether you had OHP while you were pregnant\./);
  assert.equal(lines[headline + 3], `Ask ODHS. ${COVERAGE_COPY.result.call.ohp} ${COVERAGE_CONTACTS.programs.ohp.phone}`);
  assert.equal(lines.filter((line) => line.includes(COVERAGE_CONTACTS.programs.ohp.phone)).length, 1, 'the number is given once');
});

test('cannot tell: the hours are shown as the ones that count for sure, not as a finding', () => {
  const [ohp] = resultView(evaluateCoverage(RECENTLY_PREGNANT)).programs;

  assert.deepEqual(ohp.hours, { counted: 0, required: 80, short: 80, label: COVERAGE_COPY.result.hoursSure });
});

test('cannot tell: pay that ODHS may count is asked about beside the headline, with the hours gap in view', () => {
  const result = evaluateCoverage(PAID_WORKER);
  const [snap] = resultView(result).programs;
  const lines = visibleText(result);
  const headline = lines.indexOf(snap.outcome.headline);

  assert.equal(snap.outcome.kind, 'cannot_tell');
  assert.equal(snap.tone, 'open');
  assert.match(lines[headline + 2], /^Whether ODHS counts your pay of \$640 a month as meeting the rule\./);
  assert.match(lines[headline + 2], /Ask ODHS to count your pay\.$/);
  assert.equal(lines[headline + 3], `Ask ODHS. ${COVERAGE_COPY.result.call.snap} ${COVERAGE_CONTACTS.programs.snap.phone}`);
  assert.deepEqual(snap.hours, { counted: 40, required: 80, short: 40, label: COVERAGE_COPY.result.hoursSure });
  assert.ok(lines.includes('40 of 80 hours a month') && lines.includes('Hours short: 40'));
});

test('cannot tell: "Ask ODHS." is said once when the open fact already ends with it', () => {
  const result = evaluateCoverage(IN_GILLIAM, { today: DAY_AFTER });
  const [snap] = resultView(result).programs;
  const decider = snap.outcome.kind === 'cannot_tell' ? snap.outcome.deciders[0].text : '';

  assert.match(decider, /Ask ODHS\.$/);
  assert.equal(snap.ask, 'Ask ODHS.');
  assert.equal(snap.askLead, null);
  assert.ok(visibleText(result).includes(`${COVERAGE_COPY.result.call.snap} ${COVERAGE_CONTACTS.programs.snap.phone}`));
  assert.equal(resultView(evaluateCoverage(RECENTLY_PREGNANT)).programs[0].askLead, 'Ask ODHS.');
});

test('cannot tell: when the open fact is an answer the person still owes, nobody else is named', () => {
  const [snap] = resultView(evaluateCoverage({ benefits: 'snap', age: 30, county: 'Multnomah' })).programs;

  assert.equal(snap.outcome.kind, 'cannot_tell');
  assert.ok(snap.outcome.kind === 'cannot_tell' && snap.outcome.deciders.every((decider) => decider.questionId));
  assert.equal(snap.ask, null);
});

// ──── the reasons under "Why" ────

test('why: on a result that stands, a way that is not met is "another way", listed last', () => {
  const [ohp, snap] = evaluateCoverage(PARENT).programs;
  const unmet = ohp.reasons.filter((reason) => reason.state === 'unmet');
  assert.deepEqual(unmet.map((reason) => reason.key), ['ohp_snap_not_counted'], 'the SNAP way, which a parent does not need');

  const rows = reasonRows(ohp);

  assert.equal(rows[0].mark, 'met');
  assert.deepEqual([rows[rows.length - 1].reason.key, rows[rows.length - 1].mark], ['ohp_snap_not_counted', 'spare']);
  assert.equal(rows[rows.length - 1].label, COVERAGE_COPY.result.reasonMarks.spare);
  assert.ok(rows.every((row) => row.label !== COVERAGE_COPY.result.reasonMarks.unmet));
  assert.deepEqual(rows.map((row) => row.reason).sort(byKey), [...ohp.reasons].sort(byKey), 'no reason is dropped');
  assert.ok(reasonRows(snap).every((row) => row.mark === row.reason.state));
});

test('why: a short result, and a result that can end, keep "Appears not met" and the module\u2019s order', () => {
  const [short] = evaluateCoverage(SNAP_WORKER).programs;
  const throughSnap = evaluateCoverage(THROUGH_SNAP).programs[0];
  const dated = evaluateCoverage(IN_GILLIAM, { today: LAST_LISTED_DAY }).programs[0];

  for (const outcome of [short, throughSnap, dated]) {
    const rows = reasonRows(outcome);
    assert.deepEqual(rows.map((row) => row.reason), outcome.reasons);
    assert.ok(rows.some((row) => row.mark === 'unmet'));
    assert.ok(rows.every((row) => row.mark !== 'spare'));
  }
  assert.equal(reasonRows(throughSnap).find((row) => row.reason.key === 'ohp_if_snap_stops')?.label, 'If that changes');
  assert.equal(reasonRows(dated).find((row) => row.reason.key === 'snap_if_rule_returns')?.mark, 'turning_point');
});

test('pill: every kind has its plain words, and only the two results that can end change them', () => {
  for (const answers of SAMPLES) {
    for (const outcome of evaluateCoverage(answers, { today: LAST_LISTED_DAY }).programs) {
      const ends = toneOf(outcome) === 'conditional' || toneOf(outcome) === 'dated';
      assert.equal(kindLabel(outcome) === COVERAGE_COPY.result.kind[outcome.kind], !ends, JSON.stringify(answers));
    }
  }
});

function byKey(a: { key: string }, b: { key: string }): number {
  return a.key.localeCompare(b.key);
}
