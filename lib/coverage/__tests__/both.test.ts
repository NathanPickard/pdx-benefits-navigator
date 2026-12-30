import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citedRuleIds, evaluateCoverage } from '../evaluate.js';
import { RULES, isRuleId } from '../rules.js';
import { COVERAGE_STRINGS_EN, type CoverageStrings } from '../strings.js';
import type { CoverageAnswers } from '../types.js';
import { ADULT, NEXT_YEAR, both, deciderKeys, directKeys, facts, noteKeys, ohp, possibleKeys, reasonState, snap } from './helpers.js';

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
  assert.equal(at14.snap.kind, 'short');
  assert.deepEqual(directKeys(at14.ohp), ['ohp_snap_work_rule']);
  assert.equal(ohp({ caresForChild: true, youngestChildAge: 14 }).kind, 'short');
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

test('both: SSI or SSDI exempts for SNAP and for OHP, each by its own words', () => {
  const outcome = both({ health: ['ssi_ssdi'] });

  assert.equal(outcome.snap.kind, 'exempt');
  assert.equal(outcome.ohp.kind, 'exempt');
  assert.deepEqual(directKeys(outcome.ohp), ['ohp_disability_benefits']);
  assert.deepEqual(possibleKeys(outcome.ohp), []);
});

test('both: care from Indian health services exempts for OHP and leaves SNAP open on what ODHS applies', () => {
  const outcome = both({ tribal: 'ihs_eligible' });

  assert.equal(outcome.ohp.kind, 'exempt');
  assert.deepEqual(directKeys(outcome.ohp), ['ohp_tribal']);
  assert.equal(outcome.snap.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome.snap), ['snap_ihs']);
  assert.deepEqual(possibleKeys(outcome.snap), ['snap_tribal_ihs']);
});

test('both: TANF with its work rules met exempts under both rules', () => {
  const outcome = both({ situations: ['tanf_jobs'] });

  assert.deepEqual(directKeys(outcome.ohp), ['ohp_tanf']);
  assert.deepEqual(directKeys(outcome.snap), ['snap_tanf']);
});

test('both: $580 a month meets the OHP rule; for SNAP it is short of the federal pay line and ODHS decides', () => {
  const outcome = both({ workHours: 40, monthlyEarnings: 580 });

  assert.equal(outcome.ohp.kind, 'meeting');
  assert.equal(outcome.snap.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome.snap), ['snap_oregon_pay']);
  if (outcome.snap.kind === 'cannot_tell') assert.equal(outcome.snap.activity?.income.shortBy, 362.5);

  const below = both({ workHours: 40, monthlyEarnings: 500, householdMonthlyIncome: 600 });
  assert.equal(below.ohp.kind, 'meeting');
  assert.equal(below.snap.kind, 'short');
});

test('both: volunteer hours count for OHP and for SNAP', () => {
  const outcome = both({ otherActivities: ['volunteer'], volunteerHours: 80 });

  assert.equal(outcome.ohp.kind, 'meeting');
  assert.equal(outcome.snap.kind, 'meeting');
});

/** True when the SNAP ground shows anywhere in an OHP result. */
function mentionsSnapGround(outcome: ReturnType<typeof ohp>): boolean {
  return (
    directKeys(outcome).includes('ohp_snap_work_rule') ||
    possibleKeys(outcome).includes('ohp_snap_work_rule') ||
    outcome.reasons.some((reason) => reason.key === 'ohp_snap_work_rule')
  );
}

// 42 CFR 435.554(c)(7) and 91 FR 33377: on SNAP and subject to a SNAP work rule, met or not.
test('both, SNAP short: OHP appears exempt only while SNAP lasts, and still shows the OHP hours', () => {
  const { ohp: outcome, snap: snapOutcome } = both({ workHours: 20, monthlyEarnings: 150 });

  assert.equal(snapOutcome.kind, 'short');
  assert.equal(outcome.kind, 'exempt');
  if (outcome.kind !== 'exempt') return;
  assert.equal(outcome.lastsWhile, 'snap');
  assert.match(outcome.headline, /for now\. This lasts only while you get SNAP and the SNAP work rule applies to you/);
  assert.deepEqual(directKeys(outcome), ['ohp_snap_work_rule']);
  assert.deepEqual(outcome.grounds[0].ruleIds, ['ohp.exempt.snap_work_rule', 'ohp.exempt.snap_work_rule_reading']);
  assert.match(outcome.grounds[0].text, /only while you get SNAP/);

  // The OHP rule on its own: what applies if SNAP stops.
  assert.equal(outcome.activity?.hoursShort, 60);
  assert.equal(reasonState(outcome, 'ohp_if_snap_stops'), 'unknown');
  assert.equal(reasonState(outcome, 'ohp_hours_short'), 'unmet');
  assert.ok((outcome.options ?? []).length >= 3);
  assert.ok(outcome.tell.some((line) => /Do not count on SNAP alone/.test(line)));
  assert.deepEqual(noteKeys(outcome.timing).slice(-2), ['ohp_snap_ground_ends', 'ohp_marketplace']);
  assert.match(outcome.timing.at(-2)?.text ?? '', /SNAP can stop after 3 months/);
});

test('both, SNAP short: the baseline adult with no hours gets the same conditional OHP result', () => {
  const { ohp: outcome, snap: snapOutcome } = both();

  assert.equal(snapOutcome.kind, 'short');
  assert.equal(outcome.kind, 'exempt');
  if (outcome.kind === 'exempt') {
    assert.equal(outcome.lastsWhile, 'snap');
    assert.equal(outcome.activity?.hoursShort, 80);
  }
  assert.equal(ohp().kind, 'short');
});

test('both, SNAP meeting: OHP reads as meeting its own rule, with the SNAP ground as a second reason', () => {
  const { ohp: outcome, snap: snapOutcome } = both({ workHours: 85, monthlyEarnings: 700 });

  assert.equal(snapOutcome.kind, 'meeting');
  assert.equal(outcome.kind, 'meeting');
  assert.equal(reasonState(outcome, 'ohp_snap_work_rule'), 'met');
  assert.deepEqual(possibleKeys(outcome), []);

  // With the pay not given, 30 hours' worth of wages (a SNAP exemption) is not ruled out.
  const payUnknown = both({ workHours: 85 }).ohp;
  assert.equal(payUnknown.kind, 'meeting');
  assert.equal(reasonState(payUnknown, 'ohp_snap_work_rule'), 'unknown');
});

test('both: meeting the OHP rule outranks the SNAP ground, and so does a lasting OHP ground', () => {
  const byIncome = both({ workHours: 40, monthlyEarnings: 500, householdMonthlyIncome: 580 });
  assert.equal(byIncome.snap.kind, 'short');
  assert.equal(byIncome.ohp.kind, 'meeting');
  assert.equal(reasonState(byIncome.ohp, 'ohp_snap_work_rule'), 'met');

  const fosterYouth = both({ age: 24, situations: ['foster_care_at_18'] });
  assert.equal(fosterYouth.ohp.kind, 'exempt');
  assert.deepEqual(directKeys(fosterYouth.ohp), ['ohp_foster', 'ohp_snap_work_rule']);
  if (fosterYouth.ohp.kind === 'exempt') assert.equal(fosterYouth.ohp.lastsWhile, undefined);
  assert.equal(fosterYouth.ohp.headline, COVERAGE_STRINGS_EN.headlines.ohp.exempt);
});

test('both, SNAP cannot tell: OHP is left open too when the open fact could lift the SNAP rule', () => {
  const unanswered = both({ workHours: undefined });
  assert.equal(unanswered.snap.kind, 'cannot_tell');
  assert.equal(unanswered.ohp.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(unanswered.ohp), ['workHours']);
  assert.deepEqual(possibleKeys(unanswered.ohp), ['ohp_snap_work_rule']);
  assert.equal(unanswered.ohp.possibleGrounds[0].certainty, 'may_apply');
  assert.match(unanswered.ohp.possibleGrounds[0].text, /If the SNAP work rule applies to you, you may be exempt/);

  const childAge = both({ caresForChild: true, youngestChildAge: undefined });
  assert.equal(childAge.ohp.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(childAge.ohp), ['youngestChildAge']);
});

test('both, SNAP cannot tell on how hours are counted: the SNAP rule applies either way', () => {
  const open = facts({ snapCountsVolunteerHours: null, snapAddsWorkAndProgramHours: null });
  const outcome = both({ workHours: 40, monthlyEarnings: 100, otherActivities: ['work_program'], workProgramHours: 40 }, { facts: open });

  assert.equal(outcome.snap.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome.snap), ['snap_combination']);
  assert.equal(outcome.ohp.kind, 'meeting');
  assert.equal(reasonState(outcome.ohp, 'ohp_snap_work_rule'), 'met');
});

test('both, SNAP exempt or outside its rule: the SNAP ground is never offered for OHP', () => {
  const unemployment = both({ situations: ['unemployment_benefits'] });
  assert.equal(unemployment.snap.kind, 'exempt');
  assert.equal(unemployment.ohp.kind, 'short');
  assert.equal(mentionsSnapGround(unemployment.ohp), false);
  assert.equal(reasonState(unemployment.ohp, 'ohp_snap_not_counted'), 'unmet');
  assert.match(unemployment.ohp.reasons.find((reason) => reason.key === 'ohp_snap_not_counted')?.text ?? '', /does not exempt you/);

  const exemptPeople: CoverageAnswers[] = [
    { workHours: 130 },
    { workHours: 40, monthlyEarnings: 950 },
    { workHours: 85, health: ['in_treatment'] },
    { school: 'half_time_or_more' },
    { health: ['other_disability_pay'] },
    { caresForChild: true, youngestChildAge: 5 },
    { age: 65 },
    { age: 18 },
  ];
  for (const answers of exemptPeople) {
    assert.equal(mentionsSnapGround(both(answers).ohp), false, JSON.stringify(answers));
  }
  assert.equal(mentionsSnapGround(ohp({ workHours: 20 })), false);
  // Thirty hours a week is a SNAP exemption, yet the SNAP card reads "meeting": no note is needed on the OHP card.
  assert.equal(reasonState(both({ workHours: 130 }).ohp, 'ohp_snap_not_counted'), undefined);
});

test('both, SNAP has only grounds that may apply: OHP cannot tell, and names the SNAP question', () => {
  const answers: CoverageAnswers = { health: ['health_condition'], workHours: 30, monthlyEarnings: 250 };
  const outcome = both(answers);

  assert.equal(outcome.snap.kind, 'short');
  assert.equal(outcome.ohp.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome.ohp), ['ohp_snap_rule']);
  assert.deepEqual(possibleKeys(outcome.ohp), ['ohp_snap_work_rule', 'ohp_health_condition']);
  if (outcome.ohp.kind === 'cannot_tell') assert.equal(outcome.ohp.activity?.hoursShort, 50);
  assert.equal(reasonState(outcome.ohp, 'ohp_hours_short'), 'unmet');
  // On OHP alone the same person is short, with the ground to claim.
  assert.equal(ohp(answers).kind, 'short');

  for (const situations of [['veteran_total'], ['veteran_partial'], ['recent_release']] as const) {
    const other = both({ situations: [...situations] });
    assert.notEqual(other.ohp.kind, 'short', situations[0]);
  }
  assert.equal(both({ health: ['cares_for_disabled'] }).ohp.kind, 'cannot_tell');
});

test('both: a VA rating below 100% is not an OHP ground, and leaves the SNAP question open', () => {
  assert.equal(ohp({ situations: ['veteran_partial'] }).kind, 'short');
  assert.deepEqual(possibleKeys(ohp({ situations: ['veteran_partial'] })), []);
  assert.deepEqual(deciderKeys(both({ situations: ['veteran_partial'] }).ohp), ['ohp_snap_rule']);
});

test('both: decimal hours that add up to exactly 80 meet both rules', () => {
  // Added as floating point, 0.1 + 64.1 + 15.8 is 79.99999999999999.
  const hours: CoverageAnswers[] = [
    { workHours: 0.1, workProgramHours: 64.1, volunteerHours: 15.8 },
    { workHours: 64.1, workProgramHours: 0.1, volunteerHours: 15.8 },
    { workHours: 15.8, workProgramHours: 0.1, volunteerHours: 64.1 },
  ];
  for (const answers of hours) {
    const outcome = both({ ...answers, otherActivities: ['work_program', 'volunteer'], monthlyEarnings: 1 });
    assert.equal(outcome.ohp.kind, 'meeting', JSON.stringify(answers));
    assert.equal(outcome.snap.kind, 'meeting', JSON.stringify(answers));
  }
  const under = both({ workHours: 79.9, monthlyEarnings: 1 });
  assert.equal(under.snap.kind, 'short');
  assert.notEqual(under.ohp.kind, 'meeting');
});

test('both, ages 60 to 64: the SNAP time limit still applies, so the SNAP ground does too', () => {
  for (const age of [60, 62, 64]) {
    const outcome = both({ age });
    assert.equal(outcome.snap.kind, 'short', String(age));
    assert.deepEqual(directKeys(outcome.ohp), ['ohp_snap_work_rule'], String(age));
  }
});

test('both, county not settled: OHP is never exempt through SNAP and never short for that reason', () => {
  const listed = both({ county: 'Wheeler' });
  assert.equal(listed.snap.kind, 'not_applicable');
  assert.equal(listed.ohp.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(listed.ohp), ['ohp_snap_county']);
  assert.match(listed.ohp.kind === 'cannot_tell' ? listed.ohp.deciders[0].text : '', /Wheeler County in 2027/);
  if (listed.ohp.kind === 'cannot_tell') assert.equal(listed.ohp.activity?.hoursShort, 80);

  const later = both({ county: 'Wheeler' }, { today: NEXT_YEAR });
  assert.equal(later.snap.kind, 'cannot_tell');
  assert.equal(later.ohp.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(later.ohp), ['ohp_snap_county']);

  const notSure = both({ county: 'not_sure' });
  assert.deepEqual(deciderKeys(notSure.snap), ['snap_county']);
  assert.deepEqual(deciderKeys(notSure.ohp), ['snap_county']);

  const unanswered = both({ county: undefined });
  assert.deepEqual(deciderKeys(unanswered.snap), ['county']);
  assert.deepEqual(deciderKeys(unanswered.ohp), ['county']);

  // A person the SNAP side exempts in their own right is not waiting on the county.
  const exemptAnyway = both({ county: 'Wheeler', situations: ['unemployment_benefits'] });
  assert.equal(exemptAnyway.ohp.kind, 'short');
  assert.equal(mentionsSnapGround(exemptAnyway.ohp), false);
  // A person who meets the OHP rule, or has an OHP ground, is not waiting on it either.
  assert.equal(both({ county: 'Wheeler', workHours: 90 }).ohp.kind, 'meeting');
  assert.equal(both({ county: 'Wheeler', situations: ['veteran_total'] }).ohp.kind, 'exempt');
});

test('both: OHP is never exempt on the SNAP ground when the SNAP result is exempt or outside the rule', () => {
  const people: CoverageAnswers[] = [
    {},
    { workHours: 85 },
    { workHours: 130 },
    { situations: ['unemployment_benefits'] },
    { situations: ['tanf_jobs'] },
    { health: ['ssi_ssdi'] },
    { tribal: 'member' },
    { tribal: 'ihs_eligible' },
    { county: 'Wheeler' },
    { county: 'not_sure' },
    { age: 18 },
    { age: 64 },
    { pregnancy: 'pregnant' },
    { caresForChild: true, youngestChildAge: 9 },
  ];
  for (const answers of people) {
    for (const today of [undefined, NEXT_YEAR]) {
      const outcome = both(answers, today ? { today } : undefined);
      if (outcome.snap.kind === 'exempt' || outcome.snap.kind === 'not_applicable') {
        assert.ok(!directKeys(outcome.ohp).includes('ohp_snap_work_rule'), JSON.stringify(answers));
      }
    }
  }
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
  const answers: CoverageAnswers = { health: ['health_condition'], workHours: 30, monthlyEarnings: 250 };

  for (const program of [ohp(answers), snap(answers)]) {
    assert.equal(program.kind, 'short');
    if (program.kind !== 'short') continue;
    assert.match(program.headline, /you appear to be short\. A reason you gave may exempt you\. Ask ODHS\./);
    assert.match(program.tell[0], /Ask for the exemption now\. Also work toward the hours/);
    assert.equal(program.tell[1], program.possibleGrounds[0].claim);
    assert.equal(program.activity.hoursShort, 50);
    assert.ok(program.options.length >= 3);
    assert.ok(!noteKeys(program.options).some((key) => /ask_exemption/.test(key)));
  }
  assert.equal(ohp({ workHours: 30, monthlyEarnings: 250 }).headline, COVERAGE_STRINGS_EN.headlines.ohp.short);
});

test('safety: no combination of facts that someone else decides is ever reported as exempt', () => {
  const mayOnly: CoverageAnswers = {
    age: 26,
    health: ['health_condition', 'cares_for_disabled'],
    situations: ['foster_care_at_18', 'recent_release'],
    otherFacts: ['hospital_stay', 'medical_travel', 'disaster', 'seasonal'],
    earningsLast6Months: 100,
  };
  const alone = { ohp: ohp(mayOnly), snap: snap(mayOnly) };

  assert.equal(alone.ohp.kind, 'short');
  assert.equal(alone.snap.kind, 'short');
  assert.ok(alone.ohp.possibleGrounds.length >= 7);
  assert.ok(alone.snap.possibleGrounds.length >= 2);

  const together = both(mayOnly);
  assert.equal(together.snap.kind, 'short');
  assert.equal(together.ohp.kind, 'cannot_tell');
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
  const { result } = both({ otherFacts: ['hospital_stay'], county: 'Wheeler', workHours: 40, monthlyEarnings: 600 });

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
  for (const id of ['ohp.timing.six_month_renewal', 'snap.timing.area_waiver', 'snap.activity.oregon_earnings'] as const) {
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
    // Month names come from the bundle's locale and county names are proper nouns; neither is a sentence.
    const written = sentence.replace(/January|June|December|Lane/g, '');
    assert.equal(written, written.toUpperCase());
    assert.doesNotMatch(sentence, /[{}]/);
  }
});
