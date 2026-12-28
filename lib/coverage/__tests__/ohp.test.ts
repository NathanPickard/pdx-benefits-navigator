import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CoverageAnswers, HealthFact, OtherFact, SituationFact } from '../types.js';
import { deciderKeys, directGrounds, directKeys, facts, noteKeys, ohp, possibleKeys, reasonState } from './helpers.js';

test('ohp: the baseline adult with no hours is subject and short', () => {
  const outcome = ohp();

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.program, 'ohp');
  assert.equal(reasonState(outcome, 'ohp_hours_short'), 'unmet');
  assert.match(outcome.headline, /appears to apply/);
});

test('ohp: under 19 the rule does not apply; at 19 it does', () => {
  for (const age of [17, 18]) {
    const outcome = ohp({ age });
    assert.equal(outcome.kind, 'not_applicable', `age ${age}`);
    assert.equal(reasonState(outcome, 'ohp_under_19'), 'met');
    assert.ok(outcome.reasons[0].ruleIds.includes('ohp.auto.under_19'));
  }
  assert.equal(ohp({ age: 19 }).kind, 'short');
});

test('ohp: at 64 the rule applies; at 65 it does not', () => {
  assert.equal(ohp({ age: 64 }).kind, 'short');

  const outcome = ohp({ age: 65 });
  assert.equal(outcome.kind, 'not_applicable');
  assert.equal(reasonState(outcome, 'ohp_65_or_older'), 'met');
  assert.deepEqual(outcome.reasons[0].ruleIds, ['ohp.covered.adult_group']);
});

test('ohp: Medicare puts a person outside the rule', () => {
  const outcome = ohp({ medicare: 'yes' });

  assert.equal(outcome.kind, 'not_applicable');
  assert.ok(outcome.reasons[0].ruleIds.includes('ohp.auto.medicare'));
  assert.ok(outcome.tell.some((line) => /Medicare/.test(line)));
  assert.ok(outcome.keep.some((line) => /Medicare card/.test(line)));
});

test('ohp: pregnancy puts a person outside the rule, and they are told to report it', () => {
  const outcome = ohp({ pregnancy: 'pregnant' });

  assert.equal(outcome.kind, 'not_applicable');
  assert.ok(outcome.reasons[0].ruleIds.includes('ohp.exempt.pregnant'));
  assert.ok(outcome.tell.some((line) => /pregnant/.test(line)));
});

test('ohp: an outcome outside the rule still explains the notice window', () => {
  const outcome = ohp({ age: 70 });

  assert.deepEqual(noteKeys(outcome.timing), ['ohp_notice_window']);
  assert.match(outcome.timing[0].text, /30 days/);
  assert.ok(outcome.tell.some((line) => /do not ignore it/.test(line)));
  assert.deepEqual(outcome.caveats, []);
});

test('ohp: not knowing about Medicare decides a short result, but not a meeting one', () => {
  const short = ohp({ medicare: 'not_sure' });
  assert.equal(short.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(short), ['ohp_medicare']);
  assert.equal(reasonState(short, 'ohp_medicare_unknown'), 'unknown');

  assert.equal(ohp({ medicare: 'not_sure', workHours: 80 }).kind, 'meeting');
});

test('ohp: a tribal member, or a person eligible for Indian health services, appears exempt', () => {
  for (const tribal of ['member', 'ihs_eligible'] as const) {
    const outcome = ohp({ tribal });
    assert.equal(outcome.kind, 'exempt', tribal);
    assert.deepEqual(directKeys(outcome), ['ohp_tribal']);
    assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.tribal']);
    assert.equal(directGrounds(outcome)[0].state, 'met');
  }
});

test('ohp: a child of 13 exempts the parent; a child of 14 does not', () => {
  const at13 = ohp({ caresForChild: true, youngestChildAge: 13 });
  assert.equal(at13.kind, 'exempt');
  assert.deepEqual(directKeys(at13), ['ohp_child']);
  assert.deepEqual(directGrounds(at13)[0].ruleIds, ['ohp.exempt.caregiver_child']);

  const at14 = ohp({ caresForChild: true, youngestChildAge: 14 });
  assert.equal(at14.kind, 'short');
  assert.deepEqual(possibleKeys(at14), []);
});

test('ohp: a child age left over from an earlier "yes" is ignored once the answer is "no"', () => {
  assert.equal(ohp({ caresForChild: false, youngestChildAge: 3 }).kind, 'short');
});

test('ohp: a veteran with a total rating appears exempt', () => {
  const outcome = ohp({ situations: ['veteran_total'] });

  assert.equal(outcome.kind, 'exempt');
  assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.veteran_total']);
  assert.match(directGrounds(outcome)[0].proof, /VA/);
});

test('ohp: a person in a treatment program appears exempt', () => {
  const outcome = ohp({ health: ['in_treatment'] });

  assert.equal(outcome.kind, 'exempt');
  assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.treatment']);
});

test('ohp: direct grounds are listed easiest to prove first', () => {
  const outcome = ohp({
    health: ['in_treatment'],
    situations: ['veteran_total'],
    tribal: 'member',
    caresForChild: true,
    youngestChildAge: 2,
  });

  assert.deepEqual(directKeys(outcome), ['ohp_child', 'ohp_tribal', 'ohp_veteran', 'ohp_treatment']);
  assert.ok(outcome.tell.length >= 4);
  assert.ok(outcome.keep.some((line) => /birth certificate/.test(line)));
});

const MAY_APPLY: [string, CoverageAnswers, string, string][] = [
  ['SSI or SSDI', { health: ['ssi_ssdi'] }, 'ohp_disability_benefits', 'ohp.exempt.medically_frail'],
  ['other disability pay', { health: ['other_disability_pay'] }, 'ohp_disability_benefits', 'ohp.exempt.medically_frail'],
  ['a health condition', { health: ['health_condition'] }, 'ohp_health_condition', 'ohp.exempt.medically_frail'],
  ['caring for a disabled person', { health: ['cares_for_disabled'] }, 'ohp_care_disabled', 'ohp.exempt.caregiver_disabled'],
  ['TANF with a JOBS plan', { situations: ['tanf_jobs'] }, 'ohp_tanf', 'ohp.exempt.tanf'],
  ['a recent pregnancy', { pregnancy: 'recent' }, 'ohp_postpartum', 'ohp.exempt.pregnant'],
  ['foster care at 18', { age: 22, situations: ['foster_care_at_18'] }, 'ohp_foster', 'ohp.exempt.former_foster_youth'],
];

for (const [name, answers, key, ruleId] of MAY_APPLY) {
  test(`ohp: ${name} may exempt, is never treated as exempt, and keeps the hours guidance`, () => {
    const outcome = ohp(answers);

    assert.equal(outcome.kind, 'short');
    assert.deepEqual(possibleKeys(outcome), [key]);
    const ground = outcome.possibleGrounds[0];
    assert.equal(ground.certainty, 'may_apply');
    assert.equal(ground.state, 'unknown');
    assert.deepEqual(ground.ruleIds, [ruleId]);
    assert.match(ground.text, /may|decides/);
    assert.equal(reasonState(outcome, key), 'unknown');
    assert.ok(outcome.tell.includes(ground.claim));
    assert.ok(outcome.keep.includes(ground.proof));
    assert.ok(outcome.tell.some((line) => /Also work toward the hours/.test(line)));
    if (outcome.kind === 'short') {
      assert.equal(outcome.activity.hoursShort, 80);
      assert.ok(noteKeys(outcome.options).includes('ohp_more_hours'));
    }
  });
}

test('ohp: the foster youth ground stops at 26', () => {
  assert.deepEqual(possibleKeys(ohp({ age: 25, situations: ['foster_care_at_18'] })), ['ohp_foster']);
  assert.deepEqual(possibleKeys(ohp({ age: 26, situations: ['foster_care_at_18'] })), []);
});

test('ohp: release from jail in the last 3 months is a short-term ground only', () => {
  const outcome = ohp({ situations: ['recent_release'] });

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.possibleGrounds[0].key, 'ohp_recent_release');
  assert.equal(outcome.possibleGrounds[0].certainty, 'short_term');
  assert.deepEqual(outcome.possibleGrounds[0].ruleIds, ['ohp.auto.recent_release']);
  assert.match(outcome.possibleGrounds[0].text, /does not last/);
});

const HARDSHIPS: [OtherFact, string][] = [
  ['hospital_stay', 'ohp_hospital_stay'],
  ['medical_travel', 'ohp_medical_travel'],
  ['disaster', 'ohp_disaster'],
];

for (const [fact, key] of HARDSHIPS) {
  test(`ohp: ${fact} is a hard month Oregon may or may not excuse`, () => {
    const pending = ohp({ otherFacts: [fact] });
    assert.equal(pending.kind, 'short');
    assert.deepEqual(possibleKeys(pending), [key]);
    assert.equal(pending.possibleGrounds[0].certainty, 'short_term');
    assert.match(pending.possibleGrounds[0].text, /Oregon has not said yet/);
    assert.ok(pending.caveats.some((caveat) => caveat.ruleId === 'ohp.hardship.optional'));

    const adopted = ohp({ otherFacts: [fact] }, { facts: facts({ ohpAdoptsHardshipMonths: true }) });
    assert.equal(adopted.kind, 'short');
    assert.match(adopted.possibleGrounds[0].text, /Oregon allows this/);

    const declined = ohp({ otherFacts: [fact] }, { facts: facts({ ohpAdoptsHardshipMonths: false }) });
    assert.deepEqual(possibleKeys(declined), []);
  });
}

test('ohp: getting unemployment benefits is not an exemption', () => {
  const outcome = ohp({ situations: ['unemployment_benefits'] });

  assert.equal(outcome.kind, 'short');
  assert.deepEqual(possibleKeys(outcome), []);
  assert.equal(reasonState(outcome, 'ohp_unemployment_not_listed'), 'unmet');
});

test('ohp: 79 hours is short by 1; 80 hours meets the rule', () => {
  const short = ohp({ workHours: 79, monthlyEarnings: 0 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') {
    assert.equal(short.activity.hoursShort, 1);
    assert.equal(short.activity.countedHours, 79);
    assert.match(short.options[0].text, /Add 1 more hours/);
  }

  const meeting = ohp({ workHours: 80 });
  assert.equal(meeting.kind, 'meeting');
  if (meeting.kind === 'meeting') {
    assert.deepEqual(meeting.activity.metBy, ['hours']);
    assert.equal(meeting.activity.hoursShort, 0);
  }
  assert.equal(reasonState(meeting, 'ohp_hours_met'), 'met');
});

test('ohp: work, volunteer and work program hours add together', () => {
  const mix = {
    workHours: 40,
    monthlyEarnings: 300,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 20,
  } satisfies CoverageAnswers;

  const meeting = ohp({ ...mix, volunteerHours: 20 });
  assert.equal(meeting.kind, 'meeting');
  const cited = meeting.reasons.find((reason) => reason.key === 'ohp_hours_met')?.ruleIds;
  assert.deepEqual(cited, [
    'ohp.activity.work',
    'ohp.activity.community_service',
    'ohp.activity.work_program',
    'ohp.activity.combination',
  ]);

  const short = ohp({ ...mix, volunteerHours: 19 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') assert.equal(short.activity.hoursShort, 1);
});

test('ohp: each activity alone can reach 80 hours', () => {
  const volunteer = ohp({ otherActivities: ['volunteer'], volunteerHours: 80 });
  assert.equal(volunteer.kind, 'meeting');
  assert.deepEqual(volunteer.reasons[0].ruleIds, ['ohp.activity.community_service']);

  const program = ohp({ otherActivities: ['work_program'], workProgramHours: 80 });
  assert.equal(program.kind, 'meeting');
  assert.deepEqual(program.reasons[0].ruleIds, ['ohp.activity.work_program']);
});

test('ohp: hours for an activity that was later unchecked are not counted', () => {
  assert.equal(ohp({ otherActivities: [], volunteerHours: 80, workProgramHours: 80 }).kind, 'short');
});

test('ohp: $580 a month meets the rule whatever the hours; $579.99 does not', () => {
  const meeting = ohp({ workHours: 10, monthlyEarnings: 580 });
  assert.equal(meeting.kind, 'meeting');
  if (meeting.kind === 'meeting') {
    assert.deepEqual(meeting.activity.metBy, ['income']);
    assert.equal(meeting.activity.income.monthlyThreshold, 580);
  }
  assert.deepEqual(meeting.reasons[0].ruleIds, ['ohp.activity.income']);

  const short = ohp({ workHours: 10, monthlyEarnings: 579.99 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') {
    assert.equal(short.activity.income.shortBy, 0.01);
    assert.equal(short.activity.hoursShort, 70);
  }
  assert.equal(reasonState(short, 'ohp_income_short'), 'unmet');
});

test('ohp: half-time school meets the rule as an activity; less than half-time does not', () => {
  const meeting = ohp({ school: 'half_time_or_more' });
  assert.equal(meeting.kind, 'meeting');
  if (meeting.kind === 'meeting') assert.deepEqual(meeting.activity.metBy, ['school']);
  assert.deepEqual(meeting.reasons[0].ruleIds, ['ohp.activity.school']);
  assert.ok(meeting.keep.some((line) => /school/.test(line)));

  assert.equal(ohp({ school: 'less_than_half_time' }).kind, 'short');
});

test('ohp: seasonal pay that averages $580 leaves the outcome open for the agency', () => {
  const maybe = ohp({ otherFacts: ['seasonal'], earningsLast6Months: 3480 });
  assert.equal(maybe.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(maybe), ['ohp_seasonal']);
  assert.equal(reasonState(maybe, 'ohp_seasonal_maybe'), 'unknown');

  const short = ohp({ otherFacts: ['seasonal'], earningsLast6Months: 3479 });
  assert.equal(short.kind, 'short');
  assert.equal(reasonState(short, 'ohp_seasonal_short'), 'unmet');

  const missing = ohp({ otherFacts: ['seasonal'] });
  assert.deepEqual(deciderKeys(missing), ['earningsLast6Months']);
});

test('ohp: a missing fact that decides the outcome is named', () => {
  const noAge = ohp({ age: undefined });
  assert.equal(noAge.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(noAge), ['age']);

  const noHours = ohp({ workHours: undefined });
  assert.deepEqual(deciderKeys(noHours), ['workHours']);
  assert.equal(reasonState(noHours, 'hours_unknown'), 'unknown');

  const noPay = ohp({ workHours: 40 });
  assert.deepEqual(deciderKeys(noPay), ['monthlyEarnings']);

  const noChildAge = ohp({ caresForChild: true });
  assert.deepEqual(deciderKeys(noChildAge), ['youngestChildAge']);
  assert.match(noChildAge.kind === 'cannot_tell' ? noChildAge.deciders[0].text : '', /How old is the youngest child/);

  const noProgramHours = ohp({ otherActivities: ['work_program'] });
  assert.deepEqual(deciderKeys(noProgramHours), ['workProgramHours']);
});

test('ohp: a number that is not a real answer counts as missing', () => {
  for (const bad of [-5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.deepEqual(deciderKeys(ohp({ workHours: bad })), ['workHours']);
    assert.deepEqual(deciderKeys(ohp({ age: bad })), ['age']);
  }
});

test('ohp: every result inside the rule says the agency knows the OHP group', () => {
  for (const outcome of [ohp(), ohp({ workHours: 90 }), ohp({ tribal: 'member' })]) {
    assert.equal(reasonState(outcome, 'ohp_group_unknown'), 'unknown');
  }
});

test('ohp: timing covers the 30-day notice, renewals and the unconfirmed start date', () => {
  const meeting = ohp({ workHours: 90 });
  assert.deepEqual(noteKeys(meeting.timing), [
    'ohp_notice_window',
    'ohp_data_first',
    'ohp_lookback_unknown',
    'ohp_renewal',
    'ohp_start_unknown',
  ]);
  assert.match(meeting.timing[4].text, /January 1, 2027/);
  assert.match(meeting.timing[4].text, /not confirmed/);
  assert.deepEqual(
    meeting.caveats.map((caveat) => caveat.ruleId),
    ['ohp.timing.lookback', 'ohp.timing.oregon_start']
  );

  const short = ohp();
  assert.ok(noteKeys(short.timing).includes('ohp_marketplace'));
});

test('ohp: confirmed Oregon facts replace the cautious wording', () => {
  const outcome = ohp({}, { facts: facts({ ohpStartDate: '2027-07-01', ohpLookbackMonths: 1 }) });
  const text = outcome.timing.map((note) => note.text).join(' ');

  assert.match(text, /Oregon starts this rule on July 1, 2027/);
  assert.match(text, /Oregon checks 1 month/);
});

test('ohp: a short result lists the other ways to meet the rule', () => {
  const outcome = ohp({ workHours: 20, monthlyEarnings: 300 });

  assert.equal(outcome.kind, 'short');
  if (outcome.kind !== 'short') return;
  assert.deepEqual(noteKeys(outcome.options), [
    'ohp_more_hours',
    'ohp_income_route',
    'ohp_school_route',
    'ohp_seasonal_route',
    'ohp_hardship_route',
    'ohp_ask_exemption',
  ]);
  assert.match(outcome.options[1].text, /\$580/);
  assert.ok(outcome.keep.some((line) => /Pay stubs/.test(line)));
  assert.ok(outcome.keep.some((line) => /log of your hours/.test(line)));
});

test('ohp: every combination of may-apply facts still leaves a short person short', () => {
  const health: HealthFact[] = ['ssi_ssdi', 'other_disability_pay', 'health_condition', 'cares_for_disabled'];
  const situations: SituationFact[] = ['tanf_jobs', 'foster_care_at_18', 'recent_release', 'unemployment_benefits'];
  const outcome = ohp({
    age: 24,
    pregnancy: 'recent',
    health,
    situations,
    otherFacts: ['hospital_stay', 'medical_travel', 'disaster'],
  });

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.possibleGrounds.length, 10);
  assert.ok(outcome.possibleGrounds.every((ground) => ground.certainty !== 'direct'));
});
