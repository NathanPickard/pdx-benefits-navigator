import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citedRuleIds, evaluateCoverage } from '../evaluate.js';
import { RULES, isRuleId } from '../rules.js';
import { COVERAGE_STRINGS_EN, type CoverageStrings } from '../strings.js';
import type { CoverageAnswers } from '../types.js';
import { ADULT, both, directKeys, noteKeys, possibleKeys, reasonState } from './helpers.js';

test('both: one outcome per program, OHP first; none before the benefits question', () => {
  assert.deepEqual(both().result.programs.map((outcome) => outcome.program), ['ohp', 'snap']);
  assert.deepEqual(evaluateCoverage({ ...ADULT, benefits: 'snap' }).programs.map((o) => o.program), ['snap']);
  assert.deepEqual(evaluateCoverage(ADULT).programs, []);
  assert.deepEqual(evaluateCoverage({}).programs, []);
});

test('both: age 18 is inside the SNAP rule and outside the OHP rule', () => {
  const at18 = both({ age: 18 });

  assert.equal(at18.ohp.kind, 'not_applicable');
  assert.equal(at18.snap.kind, 'short');
});

test('both: age 65 is outside both rules', () => {
  const at65 = both({ age: 65 });

  assert.equal(at65.ohp.kind, 'not_applicable');
  assert.equal(at65.snap.kind, 'not_applicable');
});

test('both: a child of 13 exempts under both rules and a child of 14 under neither', () => {
  const at13 = both({ caresForChild: true, youngestChildAge: 13 });
  assert.equal(at13.ohp.kind, 'exempt');
  assert.equal(at13.snap.kind, 'exempt');

  const at14 = both({ caresForChild: true, youngestChildAge: 14 });
  assert.equal(at14.ohp.kind, 'short');
  assert.equal(at14.snap.kind, 'short');
});

test('both: a half-time student is exempt for SNAP and meets the OHP rule as an activity', () => {
  const student = both({ school: 'half_time_or_more' });

  assert.equal(student.snap.kind, 'exempt');
  assert.deepEqual(directKeys(student.snap), ['snap_student']);
  assert.equal(student.ohp.kind, 'meeting');
  if (student.ohp.kind === 'meeting') assert.deepEqual(student.ohp.activity.metBy, ['school']);
});

test('both: unemployment benefits exempt for SNAP and do nothing for OHP', () => {
  const outcome = both({ situations: ['unemployment_benefits'] });

  assert.equal(outcome.snap.kind, 'exempt');
  assert.equal(outcome.ohp.kind, 'short');
  assert.equal(reasonState(outcome.ohp, 'ohp_unemployment_not_listed'), 'unmet');
});

test('both: a veteran with a total rating is exempt for OHP and not for SNAP', () => {
  const outcome = both({ situations: ['veteran_total'] });

  assert.equal(outcome.ohp.kind, 'exempt');
  assert.equal(outcome.snap.kind, 'short');
  assert.equal(reasonState(outcome.snap, 'snap_veteran_not_exempt'), 'unmet');
});

test('both: disability pay exempts for SNAP by its own words, and only may apply for OHP', () => {
  const outcome = both({ health: ['ssi_ssdi'] });

  assert.equal(outcome.snap.kind, 'exempt');
  assert.equal(outcome.ohp.kind, 'short');
  assert.deepEqual(possibleKeys(outcome.ohp), ['ohp_disability_benefits']);
});

test('both: care from Indian health services exempts for OHP and only may apply for SNAP', () => {
  const outcome = both({ tribal: 'ihs_eligible' });

  assert.equal(outcome.ohp.kind, 'exempt');
  assert.equal(outcome.snap.kind, 'short');
  assert.deepEqual(possibleKeys(outcome.snap), ['snap_tribal_ihs']);
});

test('both: $580 a month meets the OHP rule and is short of the SNAP pay line', () => {
  const outcome = both({ workHours: 40, monthlyEarnings: 580 });

  assert.equal(outcome.ohp.kind, 'meeting');
  assert.equal(outcome.snap.kind, 'short');
  if (outcome.snap.kind === 'short') assert.equal(outcome.snap.activity.income.shortBy, 362.5);
});

test('both: volunteer hours count for OHP and are an open question for SNAP', () => {
  const outcome = both({ otherActivities: ['volunteer'], volunteerHours: 80 });

  assert.equal(outcome.ohp.kind, 'meeting');
  assert.equal(outcome.snap.kind, 'cannot_tell');
});

test('both: meeting the SNAP rule through hours is offered as a possible OHP ground', () => {
  const outcome = both({ workHours: 85 });

  assert.equal(outcome.snap.kind, 'meeting');
  assert.equal(outcome.ohp.kind, 'meeting');
  assert.deepEqual(possibleKeys(outcome.ohp), ['ohp_snap_work_rule']);
  assert.deepEqual(outcome.ohp.possibleGrounds[0].ruleIds, ['ohp.exempt.snap_work_rule']);
  assert.equal(outcome.ohp.possibleGrounds[0].certainty, 'may_apply');
});

test('both: a person exempt from the SNAP work rules is not "meeting" them for OHP', () => {
  assert.deepEqual(possibleKeys(both({ workHours: 130 }).ohp), []);
  assert.deepEqual(possibleKeys(both({ workHours: 85, health: ['in_treatment'] }).ohp), []);
  assert.deepEqual(possibleKeys(both({ workHours: 85, benefits: 'ohp' }).ohp), []);
});

test('safety: a possible exemption with enough hours reports both', () => {
  const outcome = both({ health: ['health_condition'], workHours: 90 });

  for (const program of [outcome.ohp, outcome.snap]) {
    assert.equal(program.kind, 'meeting');
    assert.ok(program.possibleGrounds.some((ground) => /health_condition/.test(ground.key)));
    assert.ok(program.tell.some((line) => /Report both things/.test(line)));
    assert.ok(program.tell.includes(program.possibleGrounds.find((g) => /health_condition/.test(g.key))!.claim));
    assert.ok(program.keep.some((line) => /Pay stubs/.test(line)));
    assert.ok(program.keep.some((line) => /note/.test(line)));
  }
});

test('safety: a possible exemption with too few hours says to claim it and shows the hours that would also work', () => {
  const outcome = both({ health: ['health_condition'], workHours: 30, monthlyEarnings: 250 });

  for (const program of [outcome.ohp, outcome.snap]) {
    assert.equal(program.kind, 'short');
    if (program.kind !== 'short') continue;
    assert.match(program.tell[0], /Ask for the exemption now\. Also work toward the hours/);
    assert.equal(program.tell[1], program.possibleGrounds[0].claim);
    assert.equal(program.activity.hoursShort, 50);
    assert.ok(program.options.length >= 3);
    assert.ok(!noteKeys(program.options).some((key) => /ask_exemption/.test(key)));
  }
});

test('safety: no combination of may-apply facts alone is ever reported as exempt', () => {
  const mayOnly: CoverageAnswers = {
    age: 24,
    pregnancy: 'recent',
    health: ['health_condition', 'cares_for_disabled'],
    situations: ['tanf_jobs', 'foster_care_at_18', 'recent_release'],
    otherFacts: ['hospital_stay', 'medical_travel', 'disaster', 'seasonal'],
    earningsLast6Months: 100,
  };
  const outcome = both(mayOnly);

  assert.equal(outcome.ohp.kind, 'short');
  assert.equal(outcome.snap.kind, 'short');
  assert.ok(outcome.ohp.possibleGrounds.length >= 8);
  assert.ok(outcome.snap.possibleGrounds.length >= 3);
});

test('safety: an exempt person who also has the hours is told to report them as a backup', () => {
  const outcome = both({ tribal: 'member', workHours: 100 });

  for (const program of [outcome.ohp, outcome.snap]) {
    assert.equal(program.kind, 'exempt');
    assert.ok(program.tell.some((line) => /as a backup/.test(line)));
    assert.equal(reasonState(program, `${program.program}_hours_met`), 'met');
    if (program.kind === 'exempt') assert.equal(program.activity?.countedHours, 100);
  }
});

test('safety: an exempt person still sees the grounds that only may apply', () => {
  const outcome = both({ tribal: 'member', health: ['health_condition'] });

  assert.deepEqual(possibleKeys(outcome.ohp), ['ohp_health_condition']);
  assert.ok(outcome.ohp.tell.includes(outcome.ohp.possibleGrounds[0].claim));
});

test('result: every outcome ends by sending the person to the agency', () => {
  const outcomes = [
    both(),
    both({ age: 70 }),
    both({ workHours: 100 }),
    both({ tribal: 'member' }),
    both({ workHours: undefined }),
  ].flatMap(({ ohp, snap }) => [ohp, snap]);

  for (const outcome of outcomes) {
    assert.match(outcome.tell.at(-1) ?? '', /Confirm this result with ODHS/, outcome.kind);
    assert.ok(outcome.keep.some((line) => /Every letter/.test(line)), outcome.kind);
  }
  assert.match(both().result.disclaimer, /not legal advice/);
});

test('result: caveats come only from not-final rules the outcome cites, and are not repeated at the top', () => {
  const { result } = both({ otherFacts: ['hospital_stay'] });

  for (const outcome of result.programs) {
    const cited = citedRuleIds(outcome);
    for (const caveat of outcome.caveats) {
      assert.equal(RULES[caveat.ruleId].status, 'not_final');
      assert.ok(cited.includes(caveat.ruleId));
      assert.ok(caveat.text.length > 0);
    }
  }
  const ids = result.caveats.map((caveat) => caveat.ruleId);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['ohp.timing.oregon_start', 'ohp.hardship.optional', 'snap.timing.area_waiver'] as const) {
    assert.ok(ids.includes(id), id);
  }
});

test('result: every rule id an outcome cites is in the rules table', () => {
  const outcomes = [both(), both({ workHours: 100 }), both({ tribal: 'member' }), both({ age: 70 })];

  for (const { result } of outcomes) {
    for (const outcome of result.programs) {
      const cited = citedRuleIds(outcome);
      assert.ok(cited.length > 0);
      for (const id of cited) assert.ok(isRuleId(id), id);
    }
  }
});

test('result: the same answers give the same result', () => {
  const answers: CoverageAnswers = { ...ADULT, benefits: 'both', workHours: 55, monthlyEarnings: 610 };

  assert.deepEqual(evaluateCoverage(answers), evaluateCoverage(structuredClone(answers)));
});

test('result: a translated bundle replaces every sentence', () => {
  const shout = (value: unknown): unknown =>
    typeof value === 'string'
      ? value.replace(/(\{\w+\})|([^{}]+)/g, (_, slot: string, text: string) => slot ?? text.toUpperCase())
      : Object.fromEntries(Object.entries(value as object).map(([key, child]) => [key, shout(child)]));
  const strings = { ...(shout(COVERAGE_STRINGS_EN) as CoverageStrings), locale: 'en-US' };
  const { result } = both({ health: ['health_condition'], workHours: 30, monthlyEarnings: 250 }, { strings });

  const sentences = result.programs.flatMap((outcome) => [
    outcome.headline,
    ...outcome.reasons.map((reason) => reason.text),
    ...outcome.possibleGrounds.flatMap((ground) => [ground.text, ground.claim, ground.proof]),
    ...outcome.tell,
    ...outcome.keep,
    ...outcome.timing.map((note) => note.text),
    ...outcome.caveats.map((caveat) => caveat.text),
    ...(outcome.kind === 'short' ? outcome.options.map((note) => note.text) : []),
  ]);
  assert.ok(sentences.length > 30);
  for (const sentence of [...sentences, result.disclaimer]) {
    // Month names come from the bundle's locale, not from its sentences.
    const written = sentence.replace(/January|December/g, '');
    assert.equal(written, written.toUpperCase());
    assert.doesNotMatch(sentence, /[{}]/);
  }
});
