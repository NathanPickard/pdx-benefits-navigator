import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CoverageAnswers, HealthFact, OtherFact, SituationFact } from '../types.js';
import { COVERAGE_STRINGS_EN } from '../strings.js';
import { OREGON_DETAILS } from '../facts.js';
import { listQuestions } from '../questions.js';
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

// Grounds a doctor or the agency decides on judgment. They never change the result.
const MAY_APPLY: [string, CoverageAnswers, string, string][] = [
  ['other disability pay', { health: ['other_disability_pay'] }, 'ohp_disability_benefits', 'ohp.exempt.medically_frail'],
  ['a health condition', { health: ['health_condition'] }, 'ohp_health_condition', 'ohp.exempt.medically_frail'],
  ['caring for a disabled person', { health: ['cares_for_disabled'] }, 'ohp_care_disabled', 'ohp.exempt.caregiver_disabled'],
];

for (const [name, answers, key, ruleId] of MAY_APPLY) {
  test(`ohp: ${name} may exempt, is never treated as exempt, and keeps the hours guidance`, () => {
    const outcome = ohp(answers);

    assert.equal(outcome.kind, 'short');
    assert.match(outcome.headline, /you appear to be short\. A reason you gave may exempt you\. Ask ODHS\./);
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

test('ohp: other disability pay is worded apart from SSI and SSDI', () => {
  const other = ohp({ health: ['other_disability_pay'] }).possibleGrounds[0];
  assert.match(other.text, /You get disability pay\. You may count as .medically frail/);
  assert.doesNotMatch(other.text, /SSI/);
});

// 42 CFR 435.554(c)(6): "compliant with any requirements imposed by the State" under the TANF work rules.
test('ohp: TANF with its work rules met appears exempt, and the option says exactly that', () => {
  const outcome = ohp({ situations: ['tanf_jobs'] });

  assert.equal(outcome.kind, 'exempt');
  assert.deepEqual(directKeys(outcome), ['ohp_tanf']);
  assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.tanf']);
  assert.match(directGrounds(outcome)[0].claim, /checks it in its TANF records/);
  const label = COVERAGE_STRINGS_EN.questions.situations.options.tanf_jobs;
  assert.match(label, /I get TANF cash help, and I am meeting its work rules/);
});

// 42 CFR 435.554(c)(1) and 42 U.S.C. 1396a(a)(10)(A)(i)(IX): under 26, in foster care at 18, on Medicaid then.
test('ohp: a former foster youth under 26 appears exempt, and the option carries the facts the law asks for', () => {
  for (const age of [19, 22, 25]) {
    const outcome = ohp({ age, situations: ['foster_care_at_18'] });
    assert.equal(outcome.kind, 'exempt', String(age));
    assert.deepEqual(directKeys(outcome), ['ohp_foster']);
    assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.former_foster_youth', 'ohp.exempt.former_foster_youth_group']);
    assert.match(directGrounds(outcome)[0].text, /you had OHP or Medicaid then, and you are under 26/);
  }
  const label = COVERAGE_STRINGS_EN.questions.situations.options.foster_care_at_18;
  assert.match(label, /in foster care when I turned 18/);
  assert.match(label, /had OHP or Medicaid while I was in foster care/);
  const question = listQuestions().find((item) => item.id === 'situations');
  assert.ok(question?.options?.some((option) => option.value === 'foster_care_at_18' && option.label === label));
});

test('ohp: the foster youth ground stops at 26; at 26 only the Oregon page still names it', () => {
  const at26 = ohp({ age: 26, situations: ['foster_care_at_18'] });
  assert.equal(at26.kind, 'short');
  assert.deepEqual(possibleKeys(at26), ['ohp_foster']);
  assert.equal(at26.possibleGrounds[0].certainty, 'may_apply');
  assert.match(at26.possibleGrounds[0].text, /Federal law covers former foster youth under 26\. The Oregon OHP page says ages 19 to 26/);

  const at27 = ohp({ age: 27, situations: ['foster_care_at_18'] });
  assert.equal(at27.kind, 'short');
  assert.deepEqual(possibleKeys(at27), []);
  assert.equal(at27.headline, COVERAGE_STRINGS_EN.headlines.ohp.short);
});

// 42 CFR 435.554(c)(10): postpartum coverage under 1396a(e)(5) or (e)(16) asks for Medicaid "while pregnant".
test('ohp: a recent pregnancy leaves the result open on one fact, never short and never exempt', () => {
  const outcome = ohp({ pregnancy: 'recent' });

  assert.equal(outcome.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome), ['ohp_postpartum']);
  if (outcome.kind === 'cannot_tell') {
    assert.match(outcome.deciders[0].text, /Whether you had OHP while you were pregnant/);
    assert.deepEqual(outcome.deciders[0].ruleIds, ['ohp.exempt.pregnant', 'ohp.exempt.postpartum']);
    assert.equal(outcome.activity?.hoursShort, 80);
  }
  assert.deepEqual(possibleKeys(outcome), ['ohp_postpartum']);
  assert.equal(outcome.possibleGrounds[0].certainty, 'may_apply');
  assert.ok(outcome.tell.includes(outcome.possibleGrounds[0].claim));
  // The person never said they had OHP then, so they are told to ask, not to state it.
  assert.equal(
    outcome.possibleGrounds[0].claim,
    'Tell ODHS the date your pregnancy ended. Ask ODHS to check if you had OHP then.'
  );
  assert.equal(reasonState(outcome, 'ohp_hours_short'), 'unmet');
  // Enough hours still settle it.
  assert.equal(ohp({ pregnancy: 'recent', workHours: 80, monthlyEarnings: 100 }).kind, 'meeting');
});

// 42 CFR 435.554(c)(5), 435.553(a)(3) and Oregon's table ("Receiving ... SSDI or ... SSI").
test('ohp: SSI or SSDI appears exempt in Oregon\'s own words, and says to tell ODHS', () => {
  const outcome = ohp({ health: ['ssi_ssdi'] });

  assert.equal(outcome.kind, 'exempt');
  assert.deepEqual(directKeys(outcome), ['ohp_disability_benefits']);
  assert.deepEqual(possibleKeys(outcome), []);
  assert.deepEqual(directGrounds(outcome)[0].ruleIds, ['ohp.exempt.medically_frail', 'ohp.auto.other_group']);
  assert.match(directGrounds(outcome)[0].text, /Oregon lists getting SSDI or SSI as a health exemption/);
  assert.ok(outcome.tell.some((line) => /Tell ODHS you get SSI or SSDI/.test(line)));
  assert.ok(outcome.keep.includes('Your award letter from Social Security.'));
  // Other disability pay alone is still for the agency to judge.
  assert.equal(ohp({ health: ['other_disability_pay'] }).kind, 'short');
  assert.equal(ohp({ health: ['ssi_ssdi', 'other_disability_pay'] }).kind, 'exempt');
});

test('ohp: a recent release from jail is a short-term ground only', () => {
  const outcome = ohp({ situations: ['recent_release'] });

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.possibleGrounds[0].key, 'ohp_recent_release');
  assert.equal(outcome.possibleGrounds[0].certainty, 'short_term');
  assert.deepEqual(outcome.possibleGrounds[0].ruleIds, ['ohp.auto.recent_release', 'ohp.timing.lookback']);
  assert.match(outcome.possibleGrounds[0].text, /Federal law covers 3 months/);
  assert.match(outcome.possibleGrounds[0].text, /4 months when you apply and 9 months when you renew/);
  assert.match(outcome.possibleGrounds[0].text, /does not last/);
});

const HARDSHIPS: [OtherFact, string][] = [
  ['hospital_stay', 'ohp_hospital_stay'],
  ['medical_travel', 'ohp_medical_travel'],
  ['disaster', 'ohp_disaster'],
];

for (const [fact, key] of HARDSHIPS) {
  test(`ohp: ${fact} is a hard month Oregon excuses, for that month only`, () => {
    const adopted = ohp({ otherFacts: [fact] });
    assert.equal(adopted.kind, 'short');
    assert.deepEqual(possibleKeys(adopted), [key]);
    assert.equal(adopted.possibleGrounds[0].certainty, 'short_term');
    assert.match(adopted.possibleGrounds[0].text, /Oregon allows this/);
    assert.ok(!adopted.caveats.some((caveat) => caveat.ruleId === 'ohp.hardship.optional'));

    const pending = ohp({ otherFacts: [fact] }, { facts: facts({ ohpAdoptsHardshipMonths: null }) });
    assert.equal(pending.kind, 'short');
    assert.match(pending.possibleGrounds[0].text, /Oregon has not said yet/);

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
    assert.match(short.options[0].text, /You need 1 more a month\./);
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

test('ohp: timing covers the 30-day notice, the months checked, renewals, the start date and the pause on closures', () => {
  const meeting = ohp({ workHours: 90 });
  assert.deepEqual(noteKeys(meeting.timing), [
    'ohp_notice_window',
    'ohp_data_first',
    'ohp_lookback_known',
    'ohp_renewal',
    'ohp_start_known',
    'ohp_no_closure',
  ]);
  const text = meeting.timing.map((note) => note.text).join(' ');
  assert.match(text, /30 days from the day you get it/);
  assert.match(text, /counts as received 5 days after the date printed on it/);
  assert.match(text, /When you apply, Oregon checks the month before/);
  assert.match(text, /at least 1 of the 6 months before your renewal date/);
  assert.match(text, /Oregon says this starts in late 2027/);
  assert.match(text, /Oregon starts this rule on January 1, 2027/);
  assert.match(text, /through June 30, 2027\. Oregon has not said what happens after that date/);
  assert.deepEqual(
    meeting.caveats.map((caveat) => caveat.ruleId),
    ['ohp.timing.six_month_renewal']
  );

  const short = ohp();
  assert.ok(noteKeys(short.timing).includes('ohp_marketplace'));
  assert.match(short.timing.at(-1)?.text ?? '', /You can apply for OHP again at any time/);
});

test('ohp: unsettled Oregon facts fall back to the cautious wording', () => {
  const unsettled = facts({ ohpStartDate: null, ohpLookbackMonths: null, ohpNoClosureThrough: null });
  const outcome = ohp({}, { facts: unsettled });
  const keys = noteKeys(outcome.timing);

  assert.ok(keys.includes('ohp_lookback_unknown'));
  assert.ok(keys.includes('ohp_start_unknown'));
  assert.ok(!keys.includes('ohp_no_closure'));
  assert.match(outcome.timing.map((note) => note.text).join(' '), /not confirmed/);

  const later = ohp({}, { facts: facts({ ohpStartDate: '2027-07-01' }) });
  assert.match(later.timing.map((note) => note.text).join(' '), /Oregon starts this rule on July 1, 2027/);
});

test('ohp: once the last safe day has passed, the timing note says so and stops promising', () => {
  const noteOn = (today: string) => ohp({}, { today }).timing.filter((note) => note.key.startsWith('ohp_no_closure'));

  const [lastDay] = noteOn('2027-06-30');
  assert.equal(lastDay.key, 'ohp_no_closure');

  const dayAfter = noteOn('2027-07-01');
  assert.deepEqual(noteKeys(dayAfter), ['ohp_no_closure_ended']);
  assert.match(dayAfter[0].text, /only through June 30, 2027\. That date has passed/);
  assert.doesNotMatch(dayAfter[0].text, /you will not lose OHP/);
  assert.deepEqual(dayAfter[0].ruleIds, lastDay.ruleIds);
});

test('ohp: a result that rests on household income asks for proof of that income', () => {
  const householdProof = (answers: CoverageAnswers) =>
    ohp(answers).keep.filter((line) => /household income/.test(line)).length;

  assert.equal(householdProof({ workHours: 0, householdMonthlyIncome: 2000 }), 1);
  assert.equal(householdProof({ workHours: 20, monthlyEarnings: 300, householdMonthlyIncome: 2000 }), 1);
  // A parent is exempt, and the income is the backup.
  assert.equal(householdProof({ caresForChild: true, youngestChildAge: 5, workHours: 0, householdMonthlyIncome: 2000 }), 1);

  // Own pay that meets the line needs only the pay stubs, and income under it proves nothing.
  assert.equal(householdProof({ workHours: 40, monthlyEarnings: 580, householdMonthlyIncome: 2000 }), 0);
  assert.equal(householdProof({ workHours: 20, monthlyEarnings: 300, householdMonthlyIncome: 579 }), 0);
});

test('ohp: the hospital question and result cover every month a renewal looks back on', () => {
  const window = new RegExp(`in the last ${OREGON_DETAILS.ohpRenewalWindowMonths} months`);
  const [ground] = ohp({ otherFacts: ['hospital_stay'] }).possibleGrounds;

  assert.match(COVERAGE_STRINGS_EN.questions.otherFacts.options.hospital_stay, window);
  assert.match(ground.text, window);
  assert.doesNotMatch(ground.text, /this month/);
});

test('ohp: the income route counts the household, not only the pay of the person', () => {
  const own = ohp({ workHours: 40, monthlyEarnings: 580 });
  assert.equal(own.kind, 'meeting');
  assert.equal(reasonState(own, 'ohp_income_met'), 'met');
  // The rule counts MAGI-based income, which can be less than the pay a person reports.
  assert.match(own.reasons.find((reason) => reason.key === 'ohp_income_met')?.text ?? '', /ODHS decides what counts as income\.$/);

  const household = ohp({ workHours: 0, householdMonthlyIncome: 580 });
  assert.equal(household.kind, 'meeting');
  assert.equal(reasonState(household, 'ohp_household_income_met'), 'met');
  assert.deepEqual(household.reasons.find((reason) => reason.key === 'ohp_household_income_met')?.ruleIds, ['ohp.activity.income']);
  if (household.kind === 'meeting') {
    assert.deepEqual(household.activity.metBy, ['income']);
    assert.equal(household.activity.income.monthlyEarnings, null);
    assert.equal(household.activity.income.householdMonthlyIncome, 580);
  }
  assert.ok(household.tell.length > 0);

  const short = ohp({ workHours: 40, monthlyEarnings: 300, householdMonthlyIncome: 579.99 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') assert.equal(short.activity.income.shortBy, 0.01);
  assert.match(short.reasons.find((reason) => reason.key === 'ohp_income_short')?.text ?? '', /\$579\.99 a month in income/);

  // An answer that is not an amount is no answer, and the household's income decides.
  for (const odd of [Number.NaN, -5, Number.POSITIVE_INFINITY]) {
    const outcome = ohp({ workHours: 0, householdMonthlyIncome: odd });
    assert.equal(outcome.kind, 'cannot_tell', String(odd));
    assert.deepEqual(outcome.deciders.map((decider) => decider.questionId), ['householdMonthlyIncome']);
  }
});

test('ohp: school below half-time is pointed out as hours to claim, and never counted', () => {
  const outcome = ohp({ school: 'less_than_half_time', workHours: 60, monthlyEarnings: 400 });

  assert.equal(outcome.kind, 'short');
  assert.equal(reasonState(outcome, 'ohp_school_part_time'), 'unknown');
  assert.match(outcome.reasons.find((reason) => reason.key === 'ohp_school_part_time')?.text ?? '', /about 13 hours a month for each credit hour/);
  if (outcome.kind === 'short') assert.equal(outcome.activity.countedHours, 60);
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
    'ohp_hardship_adopted',
    'ohp_ask_exemption',
  ]);
  assert.match(outcome.options[1].text, /\$580/);
  assert.ok(outcome.keep.some((line) => /Pay stubs/.test(line)));
  assert.ok(outcome.keep.some((line) => /log of your hours/.test(line)));
});

test('ohp: every combination of facts that someone else decides still leaves a short person short', () => {
  const health: HealthFact[] = ['other_disability_pay', 'health_condition', 'cares_for_disabled'];
  const situations: SituationFact[] = ['foster_care_at_18', 'recent_release', 'unemployment_benefits'];
  const outcome = ohp({
    age: 26,
    health,
    situations,
    otherFacts: ['hospital_stay', 'medical_travel', 'disaster'],
  });

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.possibleGrounds.length, 8);
  assert.ok(outcome.possibleGrounds.every((ground) => ground.certainty !== 'direct'));
});


// 42 CFR 435.552(f)(2): the income route counts the household.
test('ohp: with household income not answered, short hours and pay leave the result open', () => {
  const outcome = ohp({ workHours: 50, monthlyEarnings: 400, householdMonthlyIncome: undefined });

  assert.equal(outcome.kind, 'cannot_tell');
  if (outcome.kind === 'cannot_tell') {
    assert.deepEqual(outcome.deciders.map((decider) => decider.questionId), ['householdMonthlyIncome']);
  }
});
