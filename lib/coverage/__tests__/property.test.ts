import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROOF_ORDER, citedRuleIds, evaluateCoverage } from '../evaluate.js';
import { OREGON_COUNTIES, UNCONFIRMED_FACTS, type UnconfirmedFacts } from '../facts.js';
import { QUESTION_IDS, questionPath } from '../questions.js';
import { RULES, isRuleId } from '../rules.js';
import type { CoverageAnswers, HealthFact, OtherFact, ProgramOutcome, SituationFact } from '../types.js';
import { LIST_YEAR, NEXT_YEAR, facts } from './helpers.js';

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

  const anyAnswers = (): CoverageAnswers => ({
    benefits: maybe(() => pick(['ohp', 'snap', 'both', 'both'] as const), 0.97),
    age: maybe(() => pick([17, 18, 19, 25, 26, 40, 64, 65, number(90)]), 0.95),
    county: maybe(() => pick([...OREGON_COUNTIES, 'not_sure'] as const)),
    pregnancy: maybe(() => pick(['pregnant', 'recent', 'no', 'no', 'no', 'no'] as const)),
    medicare: maybe(() => pick(['yes', 'no', 'no', 'no', 'not_sure'] as const)),
    tribal: maybe(() => pick(['member', 'ihs_eligible', 'no', 'no', 'no', 'no'] as const)),
    caresForChild: maybe(() => random() < 0.3),
    youngestChildAge: maybe(() => pick([0, 5, 6, 13, 14, 17, number(20)]), 0.6),
    health: maybe(() => subset<HealthFact>(['ssi_ssdi', 'other_disability_pay', 'health_condition', 'in_treatment', 'cares_for_disabled'])),
    situations: maybe(() => subset<SituationFact>(['veteran_total', 'veteran_partial', 'foster_care_at_18', 'tanf_jobs', 'unemployment_benefits', 'recent_release'])),
    school: maybe(() => pick(['half_time_or_more', 'less_than_half_time', 'none', 'none', 'none'] as const)),
    workHours: maybe(hours),
    monthlyEarnings: maybe(() => pick([0, 300, 579.99, 580, 935.24, 935.25, 942.49, 942.5, number(3000)]), 0.7),
    householdMonthlyIncome: maybe(() => pick([0, 300, 579.99, 580, number(3000)]), 0.4),
    otherActivities: maybe(() => subset(['work_program', 'volunteer'] as const)),
    workProgramHours: maybe(hours, 0.5),
    volunteerHours: maybe(hours, 0.5),
    otherFacts: maybe(() => subset<OtherFact>(['seasonal', 'hospital_stay', 'medical_travel', 'disaster'])),
    earningsLast6Months: maybe(() => pick([0, 3479, 3480, number(20000)]), 0.5),
  });

  /**
   * Fully random answers are mostly exempt or unfinished. A third of the draws
   * are a working-age adult with every question answered and no exemption that
   * settles the result, so the hours and pay lines get real coverage.
   */
  const answers = (): CoverageAnswers => {
    const drawn = anyAnswers();
    if (random() >= 0.35) return drawn;
    const workHours = pick([0, 0, 20, 40, 60, 79, 80, 100]);
    return {
      ...drawn,
      benefits: pick(['ohp', 'snap', 'both', 'both'] as const),
      age: pick([19, 25, 26, 40, 60, 64]),
      county: pick([...OREGON_COUNTIES, 'not_sure'] as const),
      pregnancy: 'no',
      medicare: 'no',
      tribal: 'no',
      caresForChild: false,
      health: random() < 0.15 ? [pick(['health_condition', 'cares_for_disabled'] as const)] : [],
      situations: random() < 0.1 ? ['recent_release'] : [],
      school: pick(['none', 'none', 'less_than_half_time'] as const),
      workHours,
      monthlyEarnings: workHours > 0 ? pick([100, 300, 579.99, 580, 935.25, 942.5]) : undefined,
      householdMonthlyIncome: pick([undefined, 0, 300, 580]),
      otherActivities: [],
      otherFacts: random() < 0.1 ? ['hospital_stay'] : [],
    };
  };

  const tri = () => pick([null, null, true, false]);
  const someFacts = (): UnconfirmedFacts =>
    facts({
      ohpStartDate: pick([null, '2027-01-01', '2027-07-01']),
      ohpNoClosureThrough: pick([null, '2027-06-30']),
      ohpAdoptsHardshipMonths: tri(),
      ohpLookbackMonths: pick([null, null, 1, 3]),
      snapCountyTimeLimit: pick([
        {},
        UNCONFIRMED_FACTS.snapCountyTimeLimit.value,
        { Multnomah: 'applies', Harney: 'waived', Lane: 'applies' },
      ] as const),
      snapAddsWorkAndProgramHours: tri(),
      snapCountsVolunteerHours: tri(),
      snapOregonMonthlyEarnings: pick([null, 580]),
      snapOregonThirtyHourMonthlyPay: pick([null, 935.25, 935.25]),
    });

  /** Facts and a day: inside the year the county list was published for, or after it. */
  const options = () => ({ facts: someFacts(), today: pick([LIST_YEAR, '2026-12-31', '2027-01-01', NEXT_YEAR]) });

  return { answers, options };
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
    ...(outcome.kind === 'exempt' ? (outcome.options ?? []).map((note) => note.text) : []),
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
      if (outcome.through !== undefined) {
        assert.equal(outcome.program, 'snap', `${label}: only the SNAP county list is dated`);
        assert.match(outcome.headline, /through .*We cannot tell yet about/, label);
      }
      break;
    case 'exempt':
      assert.ok(outcome.grounds.length > 0, `${label}: exempt with no ground`);
      assert.ok(isSorted(outcome.grounds.map((ground) => ground.key)), `${label}: grounds out of order`);
      for (const ground of outcome.grounds) {
        assert.equal(ground.certainty, 'direct', `${label}: exempt on ${ground.key}, which is not direct`);
        assert.equal(ground.state, 'met', label);
        assert.ok(metReasons.some((reason) => reason.key === ground.key), `${label}: ${ground.key} has no met reason`);
      }
      if (outcome.lastsWhile !== undefined) {
        // An exemption that rests on SNAP alone says so, and keeps the OHP hours in view.
        assert.equal(outcome.program, 'ohp', label);
        assert.deepEqual(outcome.grounds.map((ground) => ground.key), ['ohp_snap_work_rule'], label);
        assert.match(outcome.headline, /lasts only while you get SNAP/, label);
        assert.ok(outcome.activity !== undefined && outcome.activity.metBy.length === 0, `${label}: no hours picture`);
        assert.ok(outcome.activity.hoursShort > 0, label);
        assert.ok((outcome.options ?? []).length > 0, `${label}: no ways to meet the OHP rule`);
        assert.ok(outcome.reasons.some((reason) => reason.key === 'ohp_if_snap_stops'), label);
      } else {
        assert.equal(outcome.options, undefined, label);
        assert.ok(outcome.grounds.some((ground) => ground.key !== 'ohp_snap_work_rule'), `${label}: SNAP ground alone, unmarked`);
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

const JUDGED_HEALTH: HealthFact[] = ['health_condition', 'cares_for_disabled'];
const HARD_MONTHS: OtherFact[] = ['hospital_stay', 'medical_travel', 'disaster'];

/** Grounds that turn on one fact the questions do not capture. Each comes with a decider. */
const FACT_GROUNDS = ['ohp_postpartum', 'snap_tribal_ihs'];

function drop<T>(list: T[] | undefined, items: T[]): T[] | undefined {
  return list?.filter((item) => !items.includes(item));
}

/**
 * The same answers, on one program only, with everything taken out that
 * someone else decides on judgment or that lasts a short time.
 */
function withoutJudgedGrounds(answers: CoverageAnswers, program: 'ohp' | 'snap'): CoverageAnswers {
  if (program === 'ohp') {
    const pastFosterAge = typeof answers.age === 'number' && Math.floor(answers.age) > 25;
    return {
      ...answers,
      benefits: 'ohp',
      health: drop(answers.health, [...JUDGED_HEALTH, 'other_disability_pay']),
      situations: drop(answers.situations, pastFosterAge ? ['recent_release', 'foster_care_at_18'] : ['recent_release']),
      otherFacts: drop(answers.otherFacts, HARD_MONTHS),
    };
  }
  return {
    ...answers,
    benefits: 'snap',
    health: drop(answers.health, JUDGED_HEALTH),
    situations: drop(answers.situations, ['veteran_total', 'veteran_partial']),
  };
}

/** How good a result is for the person. An exemption that lasts only while SNAP does ranks with meeting the rule. */
function rankOf(outcome: ProgramOutcome): number {
  if (outcome.kind === 'exempt') return outcome.lastsWhile === undefined ? 2 : 1;
  return { cannot_tell: 0, short: 0, meeting: 1, not_applicable: 2 }[outcome.kind];
}

test('property: random answer sets never break the engine or its promises', () => {
  const draw = arbitrary(generator(20261228));
  const kinds = new Map<string, number>();

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = draw.options();
    const label = `run ${run} ${options.today} ${JSON.stringify(answers)}`;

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
      if (outcome.kind === 'exempt' && outcome.lastsWhile) kinds.set('ohp:through_snap', (kinds.get('ohp:through_snap') ?? 0) + 1);
      if (outcome.kind === 'not_applicable' && outcome.through) kinds.set('snap:dated', (kinds.get('snap:dated') ?? 0) + 1);
    }

    const ohp = result.programs.find((outcome) => outcome.program === 'ohp');
    const snap = result.programs.find((outcome) => outcome.program === 'snap');
    const onSnapGround = ohp?.kind === 'exempt' && ohp.grounds.some((ground) => ground.key === 'ohp_snap_work_rule');
    if (onSnapGround) {
      // The SNAP ground is for a person the SNAP rule covers: never one the SNAP side exempts or leaves out.
      assert.ok(snap !== undefined, `${label}: SNAP ground without SNAP`);
      assert.notEqual(snap.kind, 'exempt', `${label}: OHP exempt on the SNAP ground, SNAP exempt`);
      assert.notEqual(snap.kind, 'not_applicable', `${label}: OHP exempt on the SNAP ground, SNAP not applicable`);
      assert.deepEqual(snap.possibleGrounds, [], `${label}: OHP exempt on the SNAP ground while a SNAP exemption may apply`);
    }
    if (ohp && snap && (snap.kind === 'exempt' || snap.kind === 'not_applicable')) {
      assert.ok(!ohp.reasons.some((reason) => reason.key === 'ohp_snap_work_rule' && reason.state === 'met'), label);
    }
  }

  for (const program of ['ohp', 'snap']) {
    for (const kind of ['not_applicable', 'exempt', 'meeting', 'short', 'cannot_tell']) {
      assert.ok((kinds.get(`${program}:${kind}`) ?? 0) >= 20, `too few ${program}:${kind} cases to mean anything`);
    }
  }
  for (const kind of ['ohp:through_snap', 'snap:dated']) {
    assert.ok((kinds.get(kind) ?? 0) >= 20, `too few ${kind} cases to mean anything`);
  }
});

test('property: a ground that someone else decides never changes the outcome kind', () => {
  const draw = arbitrary(generator(71119));

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = draw.options();
    for (const program of ['ohp', 'snap'] as const) {
      if (answers.benefits !== program && answers.benefits !== 'both') continue;
      const label = `run ${run} ${program} ${options.today} ${JSON.stringify(answers)}`;
      const full = evaluateCoverage({ ...answers, benefits: program }, options).programs[0];
      const bare = evaluateCoverage(withoutJudgedGrounds(answers, program), options).programs[0];
      assert.equal(full.kind, bare.kind, label);
      // What is left only "may" apply because one fact is missing, and that fact is named.
      for (const ground of bare.possibleGrounds) {
        assert.ok(FACT_GROUNDS.includes(ground.key), `${label}: ${ground.key} left`);
        if (bare.kind !== 'cannot_tell') assert.ok(bare.kind === 'exempt' || bare.kind === 'meeting', label);
      }
    }
  }
});

test('property: on both programs, a ground that someone else decides never makes the OHP result better', () => {
  const draw = arbitrary(generator(554));

  for (let run = 0; run < RUNS; run += 1) {
    const answers: CoverageAnswers = { ...draw.answers(), benefits: 'both' };
    const options = draw.options();
    const bareAnswers: CoverageAnswers = {
      ...answers,
      health: drop(answers.health, JUDGED_HEALTH),
      situations: drop(answers.situations, ['recent_release']),
      otherFacts: drop(answers.otherFacts, HARD_MONTHS),
    };
    const label = `run ${run} ${options.today} ${JSON.stringify(answers)}`;
    const [ohp, snap] = evaluateCoverage(answers, options).programs;
    const [bareOhp, bareSnap] = evaluateCoverage(bareAnswers, options).programs;
    assert.equal(snap.kind, bareSnap.kind, label);
    assert.ok(rankOf(ohp) <= rankOf(bareOhp), label);
    // It can only move a result that rested on SNAP alone to "cannot tell", never to "short".
    if (ohp.kind !== bareOhp.kind) {
      assert.equal(bareOhp.kind === 'exempt' && bareOhp.lastsWhile, 'snap', label);
      assert.equal(ohp.kind, 'cannot_tell', label);
    }
  }
});

test('property: more hours never make a result worse', () => {
  const draw = arbitrary(generator(10102));

  for (let run = 0; run < RUNS; run += 1) {
    const answers = draw.answers();
    const options = draw.options();
    const more = { ...answers, workHours: (Number.isFinite(answers.workHours) ? Math.max(0, answers.workHours ?? 0) : 0) + 80 };
    const before = evaluateCoverage(answers, options).programs;
    const after = evaluateCoverage(more, options).programs;
    before.forEach((outcome, index) => {
      const label = `run ${run} ${options.today} ${JSON.stringify(answers)}`;
      assert.ok(rankOf(after[index]) >= rankOf(outcome), label);
      const ageKnown = !(after[index].kind === 'cannot_tell' && after[index].deciders[0].questionId === 'age');
      const open = outcome.kind === 'short' || outcome.kind === 'cannot_tell' || (outcome.kind === 'exempt' && outcome.lastsWhile);
      if (ageKnown && open) {
        assert.equal(after[index].kind, 'meeting', `${label}: 80 more work hours did not meet the rule`);
      }
    });
  }
});

test('property: the question path always ends, and its answers evaluate cleanly', () => {
  const draw = arbitrary(generator(27324));

  for (let run = 0; run < RUNS / 4; run += 1) {
    const answers = draw.answers();
    const options = draw.options();
    const path = questionPath(answers, options);
    const label = `run ${run} ${options.today} ${JSON.stringify(answers)}`;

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
