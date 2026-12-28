import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROOF_ORDER, citedRuleIds, evaluateCoverage } from '../evaluate.js';
import { OREGON_COUNTIES, type UnconfirmedFacts } from '../facts.js';
import { QUESTION_IDS, questionPath } from '../questions.js';
import { RULES, isRuleId } from '../rules.js';
import type { CoverageAnswers, HealthFact, OtherFact, ProgramOutcome, SituationFact } from '../types.js';
import { facts } from './helpers.js';

const RUNS = 4000;

/** mulberry32: a small seeded generator, so a failure can be replayed. */
function generator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function arbitrary(random: () => number) {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const maybe = <T>(value: () => T, chance = 0.85): T | undefined => (random() < chance ? value() : undefined);
  const subset = <T>(items: readonly T[]): T[] => items.filter(() => random() < 0.3);
  const oddNumbers = [Number.NaN, -1, Number.POSITIVE_INFINITY, 0.5, 1e9];
  const number = (max: number) => (random() < 0.03 ? pick(oddNumbers) : Math.floor(random() * (max + 1)));
  const hours = () => pick([0, 0, 20, 40, 60, 79, 80, 81, 129, 130, number(200)]);

  const answers = (): CoverageAnswers => ({
    benefits: maybe(() => pick(['ohp', 'snap', 'both', 'both'] as const), 0.97),
    age: maybe(() => pick([17, 18, 19, 25, 26, 40, 64, 65, number(90)]), 0.95),
    county: maybe(() => pick([...OREGON_COUNTIES, 'not_sure'] as const)),
    pregnancy: maybe(() => pick(['pregnant', 'recent', 'no', 'no', 'no', 'no'] as const)),
    medicare: maybe(() => pick(['yes', 'no', 'no', 'no', 'not_sure'] as const)),
    tribal: maybe(() => pick(['member', 'ihs_eligible', 'no', 'no', 'no', 'no'] as const)),
    caresForChild: maybe(() => random() < 0.3),
    youngestChildAge: maybe(() => pick([0, 5, 6, 13, 14, 17, number(20)]), 0.6),
    health: maybe(() => subset<HealthFact>(['ssi_ssdi', 'other_disability_pay', 'health_condition', 'in_treatment', 'cares_for_disabled'])),
    situations: maybe(() => subset<SituationFact>(['veteran_total', 'foster_care_at_18', 'tanf_jobs', 'unemployment_benefits', 'recent_release'])),
    school: maybe(() => pick(['half_time_or_more', 'less_than_half_time', 'none', 'none', 'none'] as const)),
    workHours: maybe(hours),
    monthlyEarnings: maybe(() => pick([0, 300, 579.99, 580, 942.49, 942.5, number(3000)]), 0.7),
    otherActivities: maybe(() => subset(['work_program', 'volunteer'] as const)),
    workProgramHours: maybe(hours, 0.5),
    volunteerHours: maybe(hours, 0.5),
    otherFacts: maybe(() => subset<OtherFact>(['seasonal', 'hospital_stay', 'medical_travel', 'disaster'])),
    earningsLast6Months: maybe(() => pick([0, 3479, 3480, number(20000)]), 0.5),
  });

  const tri = () => pick([null, null, true, false]);
  const someFacts = (): UnconfirmedFacts =>
    facts({
      ohpStartDate: pick([null, null, '2027-07-01']),
      ohpAdoptsHardshipMonths: tri(),
      ohpLookbackMonths: pick([null, null, 1, 3]),
      snapCountyTimeLimit: pick([{}, {}, { Multnomah: 'applies', Harney: 'waived', Lane: 'applies' }] as const),
      snapAddsWorkAndProgramHours: tri(),
      snapCountsVolunteerHours: tri(),
    });

  return { answers, facts: someFacts };
}

function everySentence(outcome: ProgramOutcome): string[] {
  return [
    outcome.headline,
    ...outcome.reasons.map((reason) => reason.text),
    ...outcome.possibleGrounds.flatMap((ground) => [ground.text, ground.claim, ground.proof]),
    ...outcome.tell,
    ...outcome.keep,
    ...outcome.timing.map((note) => note.text),
    ...outcome.caveats.map((caveat) => caveat.text),
    ...(outcome.kind === 'exempt' ? outcome.grounds.flatMap((ground) => [ground.text, ground.claim, ground.proof]) : []),
    ...(outcome.kind === 'short' ? outcome.options.map((note) => note.text) : []),
    ...(outcome.kind === 'cannot_tell' ? outcome.deciders.map((decider) => decider.text) : []),
  ];
}

function isSorted(keys: string[]): boolean {
  const ranks = keys.map((key) => PROOF_ORDER.indexOf(key as (typeof PROOF_ORDER)[number]));
  return ranks.every((rank, index) => rank >= 0 && (index === 0 || ranks[index - 1] < rank));
}

function checkOutcome(outcome: ProgramOutcome, label: string) {
  const cited = citedRuleIds(outcome);
  for (const id of cited) {
    assert.ok(isRuleId(id), `${label}: unknown rule ${id}`);
    assert.equal(RULES[id].program, outcome.program, `${label}: ${id} cited for ${outcome.program}`);
  }
  for (const reason of outcome.reasons) {
    assert.ok(reason.ruleIds.length > 0, `${label}: reason ${reason.key} cites no rule`);
    assert.ok(['met', 'unmet', 'unknown'].includes(reason.state), label);
  }
  for (const sentence of everySentence(outcome)) {
    assert.ok(sentence.trim().length > 0, `${label}: empty sentence`);
    assert.doesNotMatch(sentence, /[{}]|undefined|NaN|Infinity/, `${label}: "${sentence}"`);
  }

  assert.ok(outcome.tell.length > 0 && outcome.keep.length > 0, `${label}: nothing to tell or keep`);
  assert.ok(isSorted(outcome.possibleGrounds.map((ground) => ground.key)), `${label}: possible grounds out of order`);
  for (const ground of outcome.possibleGrounds) {
    assert.notEqual(ground.certainty, 'direct', label);
    assert.equal(ground.state, 'unknown', label);
    assert.ok(outcome.tell.includes(ground.claim), `${label}: ${ground.key} is not claimed`);
    assert.ok(outcome.keep.includes(ground.proof), `${label}: ${ground.key} has no proof to keep`);
  }
  for (const caveat of outcome.caveats) {
    assert.equal(RULES[caveat.ruleId].status, 'not_final', label);
    assert.ok(cited.includes(caveat.ruleId), label);
  }

  const metReasons = outcome.reasons.filter((reason) => reason.state === 'met' && reason.ruleIds.length > 0);
  switch (outcome.kind) {
    case 'not_applicable':
      assert.ok(metReasons.length > 0, `${label}: not applicable with no met reason`);
      assert.deepEqual(outcome.possibleGrounds, [], label);
      break;
    case 'exempt':
      assert.ok(outcome.grounds.length > 0, `${label}: exempt with no ground`);
      assert.ok(isSorted(outcome.grounds.map((ground) => ground.key)), `${label}: grounds out of order`);
      for (const ground of outcome.grounds) {
        assert.equal(ground.certainty, 'direct', `${label}: exempt on ${ground.key}, which is not direct`);
        assert.equal(ground.state, 'met', label);
        assert.ok(metReasons.some((reason) => reason.key === ground.key), `${label}: ${ground.key} has no met reason`);
      }
      break;
    case 'meeting':
      assert.ok(outcome.activity.metBy.length > 0, label);
      assert.ok(metReasons.length > 0, label);
      break;
    case 'short':
      assert.deepEqual(outcome.activity.metBy, [], label);
      assert.ok(outcome.activity.hoursShort > 0, `${label}: short by nothing`);
      assert.ok(outcome.activity.hoursShort <= outcome.activity.requiredHours, label);
      assert.ok(outcome.options.length > 0, label);
      assert.equal(metReasons.length, 0, `${label}: short with a met reason`);
      break;
    case 'cannot_tell':
      assert.ok(outcome.deciders.length > 0, `${label}: cannot tell, but nothing decides it`);
      break;
  }
}

/** The same answers with everything that only "may" apply to `program` taken out. */
function withoutPossibleGrounds(answers: CoverageAnswers, program: 'ohp' | 'snap'): CoverageAnswers {
  const drop = <T>(list: T[] | undefined, items: T[]) => list?.filter((item) => !items.includes(item));
  if (program === 'ohp') {
    return {
      ...answers,
      benefits: 'ohp',
      pregnancy: answers.pregnancy === 'recent' ? 'no' : answers.pregnancy,
      health: drop(answers.health, ['ssi_ssdi', 'other_disability_pay', 'health_condition', 'cares_for_disabled']),
      situations: drop(answers.situations, ['tanf_jobs', 'foster_care_at_18', 'recent_release']),
      otherFacts: drop(answers.otherFacts, ['hospital_stay', 'medical_travel', 'disaster']),
    };
  }
  return {
    ...answers,
    benefits: 'snap',
    tribal: answers.tribal === 'ihs_eligible' ? 'no' : answers.tribal,
    health: drop(answers.health, ['health_condition', 'cares_for_disabled']),
    situations: drop(answers.situations, ['tanf_jobs']),
  };
}

test('property: random answer sets never break the engine or its promises', () => {
  const draw = arbitrary(generator(20261228));
  const kinds = new Map<string, number>();

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = { facts: draw.facts() };
    const label = `run ${run} ${JSON.stringify(answers)}`;

    const result = evaluateCoverage(answers, options);
    assert.deepEqual(evaluateCoverage(structuredClone(answers), options), result, `${label}: not deterministic`);

    const expected = answers.benefits === 'both' ? ['ohp', 'snap'] : answers.benefits ? [answers.benefits] : [];
    assert.deepEqual(result.programs.map((outcome) => outcome.program), expected, label);
    assert.ok(result.disclaimer.length > 0);
    const caveatIds = result.caveats.map((caveat) => caveat.ruleId);
    assert.equal(new Set(caveatIds).size, caveatIds.length, `${label}: repeated caveat`);

    for (const outcome of result.programs) {
      checkOutcome(outcome, label);
      kinds.set(`${outcome.program}:${outcome.kind}`, (kinds.get(`${outcome.program}:${outcome.kind}`) ?? 0) + 1);
    }
  }

  for (const program of ['ohp', 'snap']) {
    for (const kind of ['not_applicable', 'exempt', 'meeting', 'short', 'cannot_tell']) {
      assert.ok((kinds.get(`${program}:${kind}`) ?? 0) >= 20, `too few ${program}:${kind} cases to mean anything`);
    }
  }
});

test('property: a ground that only may apply never changes the outcome kind', () => {
  const draw = arbitrary(generator(71119));

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = { facts: draw.facts() };
    for (const program of ['ohp', 'snap'] as const) {
      if (answers.benefits !== program && answers.benefits !== 'both') continue;
      const full = evaluateCoverage(answers, options).programs.find((outcome) => outcome.program === program);
      const bare = evaluateCoverage(withoutPossibleGrounds(answers, program), options).programs[0];
      assert.equal(full?.kind, bare.kind, `run ${run} ${program} ${JSON.stringify(answers)}`);
      assert.deepEqual(bare.possibleGrounds, [], `run ${run} ${program}`);
    }
  }
});

test('property: more hours never make a result worse', () => {
  const draw = arbitrary(generator(10102));
  const rank = { cannot_tell: 0, short: 0, meeting: 1, exempt: 2, not_applicable: 2 };

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = { facts: draw.facts() };
    const more = { ...answers, workHours: (Number.isFinite(answers.workHours) ? Math.max(0, answers.workHours ?? 0) : 0) + 80 };
    const before = evaluateCoverage(answers, options).programs;
    const after = evaluateCoverage(more, options).programs;
    before.forEach((outcome, index) => {
      assert.ok(rank[after[index].kind] >= rank[outcome.kind], `run ${run} ${JSON.stringify(answers)}`);
      const ageKnown = !(after[index].kind === 'cannot_tell' && after[index].deciders[0].questionId === 'age');
      if (ageKnown && (outcome.kind === 'short' || outcome.kind === 'cannot_tell')) {
        assert.equal(after[index].kind, 'meeting', `run ${run} ${JSON.stringify(answers)}: 80 more work hours did not meet the rule`);
      }
    });
  }
});

test('property: the question path always ends, and its answers evaluate cleanly', () => {
  const draw = arbitrary(generator(27324));

  for (let run = 0; run < RUNS / 4; run += 1) {
    const answers = draw.answers();
    const options = { facts: draw.facts() };
    const path = questionPath(answers, options);
    const label = `run ${run} ${JSON.stringify(answers)}`;

    assert.ok(path.answered.length <= QUESTION_IDS.length, label);
    const ids = path.answered.map((question) => question.id);
    assert.equal(new Set(ids).size, ids.length, label);
    assert.deepEqual(Object.keys(path.answers), ids, label);
    if (path.next) assert.ok(!ids.includes(path.next.id), label);
    assert.deepEqual(questionPath(path.answers, options).answers, path.answers, `${label}: path is not stable`);

    const result = evaluateCoverage(path.answers, options);
    for (const outcome of result.programs) checkOutcome(outcome, label);
    if (path.next === null) {
      for (const outcome of result.programs) {
        const unanswered = outcome.kind === 'cannot_tell' ? outcome.deciders.filter((decider) => decider.questionId) : [];
        assert.deepEqual(unanswered, [], `${label}: finished, but a question is still open`);
      }
    }
  }
});
