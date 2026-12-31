import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CoverageAnswers } from '../types.js';
import { evaluateCoverage, todayInOregon } from '../evaluate.js';
import { OREGON_DETAILS, UNCONFIRMED_FACTS } from '../facts.js';
import { COVERAGE_STRINGS_EN } from '../strings.js';
import { ADULT, NEXT_YEAR, deciderKeys, directGrounds, directKeys, facts, noteKeys, possibleKeys, reasonState, snap } from './helpers.js';

const LISTED = ['Crook', 'Gilliam', 'Jefferson', 'Lake', 'Morrow', 'Sherman', 'Wheeler'] as const;

test('snap: the baseline adult with no hours is subject and short', () => {
  const outcome = snap();

  assert.equal(outcome.kind, 'short');
  assert.equal(outcome.program, 'snap');
  assert.equal(reasonState(outcome, 'snap_hours_short'), 'unmet');
});

test('snap: under 18 the rule does not apply; at 18 it does', () => {
  const at17 = snap({ age: 17 });
  assert.equal(at17.kind, 'not_applicable');
  assert.equal(reasonState(at17, 'snap_under_18'), 'met');
  assert.deepEqual(at17.reasons[0].ruleIds, ['snap.covered.age']);

  assert.equal(snap({ age: 18 }).kind, 'short');
});

test('snap: at 64 the rule applies; at 65 it does not', () => {
  assert.equal(snap({ age: 64 }).kind, 'short');

  const at65 = snap({ age: 65 });
  assert.equal(at65.kind, 'not_applicable');
  assert.equal(reasonState(at65, 'snap_65_or_older'), 'met');
});

test('snap: pregnancy puts a person outside the rule; a past pregnancy does not', () => {
  const pregnant = snap({ pregnancy: 'pregnant' });
  assert.equal(pregnant.kind, 'not_applicable');
  assert.deepEqual(pregnant.reasons[0].ruleIds, ['snap.exempt.pregnant']);
  assert.ok(pregnant.tell.some((line) => /pregnant/.test(line)));

  const recent = snap({ pregnancy: 'recent' });
  assert.equal(recent.kind, 'short');
  assert.deepEqual(possibleKeys(recent), []);
});

test('snap: a way out of the rule that can end still explains the time limit', () => {
  assert.deepEqual(noteKeys(snap({ pregnancy: 'pregnant' }).timing), ['snap_three_months']);
  assert.deepEqual(noteKeys(snap({ age: 17 }).timing), ['snap_three_months']);
  assert.deepEqual(noteKeys(snap({ age: 65 }).timing), []);
});

test('snap: the limit is in force statewide, outside the counties ODHS lists as exempt', () => {
  for (const county of ['Multnomah', 'Harney', 'Lane'] as const) {
    const outcome = snap({ county });
    assert.equal(outcome.kind, 'short', county);
    assert.equal(reasonState(outcome, 'snap_county_unknown'), undefined, county);
    assert.match(outcome.timing.find((note) => note.key === 'snap_county_applies')?.text ?? '', new RegExp(`in force in ${county} County`));
  }
});

test('snap: in a county on the exempt list, the rule does not apply through the last day the list covers', () => {
  assert.equal(OREGON_DETAILS.snapExemptThrough, '2026-12-31');
  for (const county of LISTED) {
    for (const today of ['2026-01-01', '2026-12-29', '2026-12-31']) {
      const outcome = snap({ county }, { today });
      assert.equal(outcome.kind, 'not_applicable', `${county} ${today}`);
      if (outcome.kind !== 'not_applicable') continue;
      assert.equal(outcome.through, '2026-12-31');
      assert.equal(
        outcome.headline,
        `The SNAP work rule does not appear to apply in ${county} County through December 31, 2026. We cannot tell yet about 2027.`
      );
      assert.equal(reasonState(outcome, 'snap_county_exempt_through'), 'met');
      assert.equal(reasonState(outcome, 'snap_county_next_list'), 'unknown');
      assert.ok(outcome.tell.some((line) => /Ask ODHS in January if your county is still on the exempt list/.test(line)));
      assert.ok(outcome.caveats.some((caveat) => caveat.ruleId === 'snap.timing.area_waiver'), county);
      assert.deepEqual(noteKeys(outcome.timing), ['snap_three_months']);
    }
  }
});

test('snap: a dated county result still shows where the person would stand if the rule returns', () => {
  const outcome = snap({ county: 'Lake', workHours: 30, monthlyEarnings: 250 });

  assert.equal(outcome.kind, 'not_applicable');
  assert.deepEqual(
    outcome.reasons.map((reason) => reason.key),
    ['snap_county_exempt_through', 'snap_county_next_list', 'snap_if_rule_returns', 'snap_hours_short', 'snap_wages_short']
  );
  assert.match(outcome.reasons[2].text, /If the SNAP work rule applies in Lake County in 2027/);
  assert.match(outcome.reasons[3].text, /Hours you still need: 50\./);
});

test('snap: once the listed year is over, a listed county is a question for ODHS, never short and never exempt', () => {
  for (const county of LISTED) {
    for (const today of ['2027-01-01', NEXT_YEAR, '2027-06-30']) {
      const outcome = snap({ county }, { today });
      assert.equal(outcome.kind, 'cannot_tell', `${county} ${today}`);
      assert.deepEqual(deciderKeys(outcome), ['snap_county_list']);
      assert.equal(reasonState(outcome, 'snap_county_exempt_list'), 'unknown', county);
      assert.match(
        outcome.reasons.find((reason) => reason.key === 'snap_county_exempt_list')?.text ?? '',
        new RegExp(`${county} County as exempt from the SNAP work rule through December 31, 2026\\. It has not published a list for 2027`)
      );
      if (outcome.kind === 'cannot_tell') assert.equal(outcome.activity?.hoursShort, 80);
      assert.ok(outcome.caveats.some((caveat) => caveat.ruleId === 'snap.timing.area_waiver'), county);
    }
  }
  // Hours and direct grounds still settle it.
  assert.equal(snap({ county: 'Crook', workHours: 80, monthlyEarnings: 100 }, { today: NEXT_YEAR }).kind, 'meeting');
  assert.equal(snap({ county: 'Crook', tribal: 'member' }, { today: NEXT_YEAR }).kind, 'exempt');
});

test('snap: the date only changes results in the listed counties', () => {
  for (const today of ['2026-12-29', NEXT_YEAR]) {
    assert.equal(snap({ county: 'Multnomah' }, { today }).kind, 'short');
    assert.equal(snap({ county: 'Multnomah', workHours: 90, monthlyEarnings: 100 }, { today }).kind, 'meeting');
  }
});

test('today: the result is the same for the same day, and the default is the date in Oregon', () => {
  const answers: CoverageAnswers = { ...ADULT, benefits: 'both', county: 'Sherman' };
  for (const today of ['2026-12-31', '2027-01-01']) {
    assert.deepEqual(evaluateCoverage(answers, { today }), evaluateCoverage(structuredClone(answers), { today }));
  }
  assert.notDeepEqual(evaluateCoverage(answers, { today: '2026-12-31' }), evaluateCoverage(answers, { today: '2027-01-01' }));

  // Pacific time: late evening on December 31 in Oregon is already January 1 in UTC.
  assert.equal(todayInOregon(new Date('2027-01-01T07:59:00Z')), '2026-12-31');
  assert.equal(todayInOregon(new Date('2027-01-01T08:00:00Z')), '2027-01-01');
  assert.equal(todayInOregon(new Date('2026-07-01T06:59:00Z')), '2026-06-30');
  assert.deepEqual(evaluateCoverage(answers), evaluateCoverage(answers, { today: todayInOregon() }));
  // A value that is not a date falls back to the real date instead of failing.
  assert.deepEqual(evaluateCoverage(answers, { today: 'soon' }), evaluateCoverage(answers));
});

test('snap: not knowing the county, or not answering, is the one fact that decides', () => {
  const unsure = snap({ county: 'not_sure' });
  assert.equal(unsure.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(unsure), ['snap_county']);
  if (unsure.kind === 'cannot_tell') {
    assert.match(unsure.deciders[0].text, /through December 31, 2026: Crook, Gilliam, Jefferson, Lake, Morrow, Sherman, Wheeler\./);
  }
  assert.equal(reasonState(unsure, 'snap_county_unknown'), 'unknown');
  assert.match(unsure.reasons.find((reason) => reason.key === 'snap_county_unknown')?.text ?? '', /may apply where you live/);
  assert.ok(unsure.caveats.some((caveat) => caveat.ruleId === 'snap.timing.area_waiver'));

  const unanswered = snap({ county: undefined });
  assert.equal(unanswered.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(unanswered), ['county']);

  // It decides a short result only.
  assert.equal(snap({ county: 'not_sure', workHours: 90, monthlyEarnings: 100 }).kind, 'meeting');
  assert.equal(snap({ county: 'not_sure', tribal: 'member' }).kind, 'exempt');
});

test('snap: a confirmed county list changes the county wording, and only a waived county lifts the rule', () => {
  const known = facts({ snapCountyTimeLimit: { Multnomah: 'applies', Harney: 'waived' } });

  const applies = snap({ county: 'Multnomah' }, { facts: known });
  assert.equal(applies.kind, 'short');
  assert.equal(reasonState(applies, 'snap_county_unknown'), undefined);
  assert.ok(noteKeys(applies.timing).includes('snap_county_applies'));

  const waived = snap({ county: 'Harney' }, { facts: known });
  assert.equal(waived.kind, 'not_applicable');
  assert.equal(reasonState(waived, 'snap_county_waived'), 'met');
  assert.deepEqual(waived.reasons[0].ruleIds, ['snap.timing.area_waiver']);

  const unlisted = snap({ county: 'Lane' }, { facts: known });
  assert.equal(unlisted.kind, 'short');
  assert.equal(reasonState(unlisted, 'snap_county_unknown'), 'unknown');

  const unsure = snap({ county: 'not_sure' }, { facts: known });
  assert.equal(unsure.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(unsure), ['snap_county']);
});

test('snap: a child of 13 exempts; a child of 14 does not', () => {
  const at13 = snap({ caresForChild: true, youngestChildAge: 13 });
  assert.equal(at13.kind, 'exempt');
  assert.deepEqual(directKeys(at13), ['snap_child']);
  assert.deepEqual(directGrounds(at13)[0].ruleIds, ['snap.exempt.child_under_14']);

  assert.equal(snap({ caresForChild: true, youngestChildAge: 14 }).kind, 'short');
});

test('snap: a child of 5 also meets the under-6 rule; a child of 6 does not', () => {
  const at5 = directGrounds(snap({ caresForChild: true, youngestChildAge: 5 }))[0];
  assert.deepEqual(at5.ruleIds, [
    'snap.exempt.child_under_14',
    'snap.exempt.child_under_6',
    'snap.exempt.general_work_rules',
  ]);

  const at6 = directGrounds(snap({ caresForChild: true, youngestChildAge: 6 }))[0];
  assert.deepEqual(at6.ruleIds, ['snap.exempt.child_under_14']);
});

const DIRECT: [string, CoverageAnswers, string, string][] = [
  ['unemployment benefits', { situations: ['unemployment_benefits'] }, 'snap_unemployment', 'snap.exempt.unemployment_benefits'],
  ['tribal membership', { tribal: 'member' }, 'snap_tribal', 'snap.exempt.tribal'],
  ['SSI or SSDI', { health: ['ssi_ssdi'] }, 'snap_disability_benefits', 'snap.exempt.unfit_proof'],
  ['other disability pay', { health: ['other_disability_pay'] }, 'snap_disability_benefits', 'snap.exempt.unfit_proof'],
  ['half-time school', { school: 'half_time_or_more' }, 'snap_student', 'snap.exempt.student'],
  ['a treatment program', { health: ['in_treatment'] }, 'snap_treatment', 'snap.exempt.treatment'],
  // 7 CFR 273.7(b)(1)(iii): "subject to and complying with any work requirement under title IV".
  ['TANF with its work rules met', { situations: ['tanf_jobs'] }, 'snap_tanf', 'snap.exempt.tanf_work_rules'],
];

for (const [name, answers, key, ruleId] of DIRECT) {
  test(`snap: ${name} appears to exempt`, () => {
    const outcome = snap(answers);

    assert.equal(outcome.kind, 'exempt');
    assert.deepEqual(directKeys(outcome), [key]);
    const ground = directGrounds(outcome)[0];
    assert.ok(ground.ruleIds.includes(ruleId as (typeof ground.ruleIds)[number]));
    assert.equal(ground.certainty, 'direct');
    assert.equal(reasonState(outcome, key), 'met');
    assert.ok(outcome.tell.includes(ground.claim));
    assert.ok(outcome.keep.includes(ground.proof));
  });
}

test('snap: less than half-time school does not exempt', () => {
  assert.equal(snap({ school: 'less_than_half_time' }).kind, 'short');
});

test('snap: a college student is pointed to the separate student rules', () => {
  const outcome = snap({ school: 'half_time_or_more' });

  assert.ok(outcome.tell.some((line) => /other SNAP rules for students/.test(line)));
});

const MAY_APPLY: [string, CoverageAnswers, string, string][] = [
  ['a health condition with no disability pay', { health: ['health_condition'] }, 'snap_health_condition', 'snap.exempt.unfit'],
  ['caring for a disabled person', { health: ['cares_for_disabled'] }, 'snap_care_disabled', 'snap.exempt.care_incapacitated'],
];

for (const [name, answers, key, ruleId] of MAY_APPLY) {
  test(`snap: ${name} may exempt, is never treated as exempt, and keeps the hours guidance`, () => {
    const outcome = snap(answers);

    assert.equal(outcome.kind, 'short');
    assert.match(outcome.headline, /you appear to be short\. A reason you gave may exempt you\. Ask ODHS\./);
    assert.deepEqual(possibleKeys(outcome), [key]);
    const ground = outcome.possibleGrounds[0];
    assert.equal(ground.certainty, 'may_apply');
    assert.equal(ground.state, 'unknown');
    assert.ok(ground.ruleIds.includes(ruleId as (typeof ground.ruleIds)[number]));
    assert.ok(outcome.tell.includes(ground.claim));
    assert.ok(outcome.keep.includes(ground.proof));
    if (outcome.kind === 'short') {
      assert.equal(outcome.activity.hoursShort, 80);
      assert.ok(noteKeys(outcome.options).includes('snap_more_hours'));
    }
  });
}

// Oregon lists it; 7 U.S.C. 2015(o)(3)(F)-(G) names tribal members only.
test('snap: care from Indian health services leaves the result open on what ODHS applies', () => {
  const outcome = snap({ tribal: 'ihs_eligible' });

  assert.equal(outcome.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome), ['snap_ihs']);
  if (outcome.kind === 'cannot_tell') {
    assert.match(outcome.deciders[0].text, /The Oregon SNAP page lists this as an exemption/);
    assert.deepEqual(outcome.deciders[0].ruleIds, ['snap.exempt.tribal']);
    assert.equal(outcome.activity?.hoursShort, 80);
  }
  assert.deepEqual(possibleKeys(outcome), ['snap_tribal_ihs']);
  assert.equal(outcome.possibleGrounds[0].certainty, 'may_apply');
  assert.ok(outcome.tell.includes(outcome.possibleGrounds[0].claim));
  assert.equal(snap({ tribal: 'ihs_eligible', workHours: 80, monthlyEarnings: 100 }).kind, 'meeting');
});

test('snap: the TANF option says the work rules are being met', () => {
  assert.match(COVERAGE_STRINGS_EN.questions.situations.options.tanf_jobs, /I am meeting its work rules/);
  assert.match(directGrounds(snap({ situations: ['tanf_jobs'] }))[0].text, /are meeting its work rules/);
});

test('snap: veterans and former foster youth are no longer exempt as such', () => {
  const outcome = snap({ age: 22, situations: ['veteran_total', 'foster_care_at_18'] });

  assert.equal(outcome.kind, 'short');
  assert.equal(reasonState(outcome, 'snap_veteran_not_exempt'), 'unmet');
  assert.equal(reasonState(outcome, 'snap_foster_not_exempt'), 'unmet');
  const cited = outcome.reasons.find((reason) => reason.key === 'snap_veteran_not_exempt')?.ruleIds;
  assert.deepEqual(cited, ['snap.exempt.removed_2023']);
});

test('snap: a total VA rating only may apply, as disability pay; an answer that says disability pay is direct', () => {
  const rated = snap({ situations: ['veteran_total'] });
  assert.equal(rated.kind, 'short');
  assert.deepEqual(possibleKeys(rated), ['snap_disability_benefits']);
  assert.equal(rated.possibleGrounds[0].certainty, 'may_apply');
  assert.match(rated.possibleGrounds[0].text, /If you get VA disability pay, that may exempt you/);
  assert.deepEqual(rated.possibleGrounds[0].ruleIds, ['snap.exempt.unfit', 'snap.exempt.unfit_proof']);

  const paid = snap({ situations: ['veteran_total'], health: ['other_disability_pay'] });
  assert.equal(paid.kind, 'exempt');
  assert.deepEqual(directKeys(paid), ['snap_disability_benefits']);
  assert.deepEqual(possibleKeys(paid), []);
});

test('snap: a VA rating below 100% is a ground to ask about, with the same wording as a total one', () => {
  const partial = snap({ situations: ['veteran_partial'] });

  assert.equal(partial.kind, 'short');
  assert.deepEqual(possibleKeys(partial), ['snap_disability_benefits']);
  assert.equal(partial.possibleGrounds[0].certainty, 'may_apply');
  assert.match(partial.possibleGrounds[0].text, /at any percent/);
  assert.doesNotMatch(partial.possibleGrounds[0].text, /total/);
  assert.equal(partial.possibleGrounds[0].text, snap({ situations: ['veteran_total'] }).possibleGrounds[0].text);
  assert.equal(reasonState(partial, 'snap_veteran_not_exempt'), 'unmet');
  assert.equal(snap({ situations: ['veteran_partial'], health: ['other_disability_pay'] }).kind, 'exempt');
});

test('snap: tribal wording covers both halves of the answer, enrolled or Alaska Native', () => {
  const [ground] = directGrounds(snap({ tribal: 'member' }));

  for (const line of [ground.text, ground.claim, ground.proof]) assert.match(line, /Alaska Native/);
});

test('snap: a result we cannot tell carries the caveats of the ways to meet the rule it shows', () => {
  const outcome = snap({ county: 'not_sure' });

  assert.equal(outcome.kind, 'cannot_tell');
  assert.ok(outcome.kind === 'cannot_tell' && noteKeys(outcome.options ?? []).includes('snap_oregon_pay_route'));
  assert.ok(outcome.caveats.some((caveat) => caveat.ruleId === 'snap.activity.oregon_earnings'));
});

test('snap: recent release from jail and hard months are OHP grounds only', () => {
  const outcome = snap({ situations: ['recent_release'], otherFacts: ['hospital_stay', 'disaster'] });

  assert.equal(outcome.kind, 'short');
  assert.deepEqual(possibleKeys(outcome), []);
});

test('snap: 79 hours of work is short by 1; 80 hours meets the rule', () => {
  const short = snap({ workHours: 79, monthlyEarnings: 500 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') {
    assert.equal(short.activity.hoursShort, 1);
    assert.match(short.options[0].text, /You need 1 more a month to reach 80\./);
  }

  const meeting = snap({ workHours: 80 });
  assert.equal(meeting.kind, 'meeting');
  if (meeting.kind === 'meeting') assert.deepEqual(meeting.activity.metBy, ['hours']);
  assert.equal(reasonState(meeting, 'snap_hours_met'), 'met');
});

test('snap: 80 hours in a work program meets the rule; 79 does not', () => {
  const meeting = snap({ otherActivities: ['work_program'], workProgramHours: 80 });
  assert.equal(meeting.kind, 'meeting');
  assert.deepEqual(meeting.reasons[0].ruleIds, ['snap.activity.work_program']);

  assert.equal(snap({ otherActivities: ['work_program'], workProgramHours: 79 }).kind, 'short');
});

test('snap: work and work program hours add together', () => {
  const split = {
    workHours: 40,
    monthlyEarnings: 300,
    otherActivities: ['work_program'],
    workProgramHours: 40,
  } satisfies CoverageAnswers;

  const added = snap(split);
  assert.equal(added.kind, 'meeting');
  if (added.kind === 'meeting') assert.equal(added.activity.countedHours, 80);
  assert.ok(added.reasons[0].ruleIds.includes('snap.activity.combination'));
  assert.equal(snap({ ...split, workProgramHours: 39 }).kind, 'short');

  const open = snap(split, { facts: facts({ snapAddsWorkAndProgramHours: null }) });
  assert.equal(open.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(open), ['snap_combination']);
  assert.equal(snap(split, { facts: facts({ snapAddsWorkAndProgramHours: false }) }).kind, 'short');
});

test('snap: volunteer hours count as work', () => {
  const volunteer = { otherActivities: ['volunteer'], volunteerHours: 80 } satisfies CoverageAnswers;

  const counted = snap(volunteer);
  assert.equal(counted.kind, 'meeting');
  assert.ok(counted.reasons[0].ruleIds.includes('snap.activity.unpaid_work'));
  assert.ok(counted.keep.some((line) => /signed note/.test(line)));
  assert.equal(snap({ ...volunteer, volunteerHours: 79 }).kind, 'short');

  const open = snap(volunteer, { facts: facts({ snapCountsVolunteerHours: null }) });
  assert.equal(open.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(open), ['snap_volunteer']);
  assert.equal(snap(volunteer, { facts: facts({ snapCountsVolunteerHours: false }) }).kind, 'short');
});

test('snap: a mix of work, work program and volunteer hours reaches 80', () => {
  const mix = {
    workHours: 30,
    monthlyEarnings: 200,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 30,
    volunteerHours: 30,
  } satisfies CoverageAnswers;

  assert.equal(snap(mix).kind, 'meeting');
  const unsettled = facts({ snapAddsWorkAndProgramHours: null, snapCountsVolunteerHours: null });
  assert.deepEqual(deciderKeys(snap(mix, { facts: unsettled })), ['snap_volunteer', 'snap_combination']);
});

test('snap: a mix that stays under 80 is short by the difference', () => {
  const outcome = snap({
    workHours: 10,
    monthlyEarnings: 100,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 10,
    volunteerHours: 10,
  });

  assert.equal(outcome.kind, 'short');
  if (outcome.kind === 'short') {
    assert.equal(outcome.activity.countedHours, 30);
    assert.equal(outcome.activity.possibleHours, 30);
    assert.equal(outcome.activity.hoursShort, 50);
  }
});

test('snap: about 30 hours a week is its own route', () => {
  const at130 = snap({ workHours: 130 });
  assert.equal(at130.kind, 'meeting');
  if (at130.kind === 'meeting') assert.deepEqual(at130.activity.metBy, ['hours', 'thirty_hours']);
  assert.equal(reasonState(at130, 'snap_thirty_hours_met'), 'met');

  const at129 = snap({ workHours: 129 });
  if (at129.kind === 'meeting') assert.deepEqual(at129.activity.metBy, ['hours']);
  assert.equal(at129.kind, 'meeting');
});

test('snap: pay of $217.50 a week meets the rule whatever the hours; a cent less does not', () => {
  const meeting = snap({ workHours: 10, monthlyEarnings: 942.5 });
  assert.equal(meeting.kind, 'meeting');
  if (meeting.kind === 'meeting') {
    assert.deepEqual(meeting.activity.metBy, ['income']);
    assert.equal(meeting.activity.income.weeklyThreshold, 217.5);
    assert.equal(meeting.activity.income.monthlyThreshold, 942.5);
  }
  assert.ok(meeting.reasons[0].ruleIds.includes('snap.exempt.thirty_hours_or_wages'));
  assert.match(meeting.reasons[0].text, /\$217\.50 a week/);

  // A cent under the figure ODHS publishes is short of this line. Pay that high is still over the $580 ODHS also names.
  const under = snap({ workHours: 10, monthlyEarnings: 935.24 });
  assert.equal(under.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(under), ['snap_oregon_pay']);
  if (under.kind === 'cannot_tell') assert.equal(under.activity?.income.shortBy, 7.26);
  assert.equal(reasonState(under, 'snap_wages_short'), 'unmet');

  const short = snap({ workHours: 10, monthlyEarnings: 500 });
  assert.equal(short.kind, 'short');
  assert.equal(reasonState(short, 'snap_wages_short'), 'unmet');
});

// The statute is weekly ($217.50, about $942.50 a month); ODHS publishes $935.25 a month, the weekly figure times 4.3.
test('snap: pay at the monthly figure ODHS publishes meets the pay route', () => {
  assert.equal(UNCONFIRMED_FACTS.snapOregonThirtyHourMonthlyPay?.value, 935.25);
  for (const monthlyEarnings of [935.25, 940, 942.49]) {
    const outcome = snap({ workHours: 10, monthlyEarnings });
    assert.equal(outcome.kind, 'meeting', String(monthlyEarnings));
    assert.equal(reasonState(outcome, 'snap_wages_met_monthly'), 'met');
    assert.equal(reasonState(outcome, 'snap_wages_short'), undefined);
    const reason = outcome.reasons.find((item) => item.key === 'snap_wages_met_monthly');
    assert.match(reason?.text ?? '', /ODHS says pay of \$935\.25 a month or more is enough/);
    assert.ok(reason?.ruleIds.includes('snap.exempt.thirty_hours_or_wages'));
  }
  // Below it the pay route is short, and without the Oregon figure the weekly line is the only one.
  assert.equal(reasonState(snap({ workHours: 10, monthlyEarnings: 935.24 }), 'snap_wages_met_monthly'), undefined);
  const weeklyOnly = facts({ snapOregonThirtyHourMonthlyPay: null });
  assert.notEqual(snap({ workHours: 10, monthlyEarnings: 940 }, { facts: weeklyOnly }).kind, 'meeting');
});

// ODHS: "or earn at least $580 a month". 7 CFR 273.24(a)(1) counts hours only.
test('snap: the $580 a month on the ODHS website decides the outcome and is never reported as short or as meeting', () => {
  const outcome = snap({ workHours: 40, monthlyEarnings: 580 });

  assert.equal(outcome.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(outcome), ['snap_oregon_pay']);
  assert.equal(reasonState(outcome, 'snap_oregon_pay_maybe'), 'unknown');
  assert.ok(outcome.caveats.some((caveat) => caveat.ruleId === 'snap.activity.oregon_earnings'));
  if (outcome.kind === 'cannot_tell') {
    assert.match(outcome.deciders[0].text, /pay of at least \$580 a month may meet it/);
    assert.equal(outcome.activity?.hoursShort, 40);
    // The ways to meet the rule stay in view while ODHS decides.
    assert.ok(noteKeys(outcome.options ?? []).includes('snap_more_hours'));
  }
  const below = snap({ workHours: 40, monthlyEarnings: 579 });
  assert.equal(below.kind, 'short');
  assert.equal(reasonState(below, 'snap_oregon_pay_maybe'), undefined);
  // Enough hours still settle it.
  assert.equal(snap({ workHours: 80, monthlyEarnings: 600 }).kind, 'meeting');
});

test('snap: a missing fact that decides the outcome is named', () => {
  assert.deepEqual(deciderKeys(snap({ age: undefined })), ['age']);
  assert.deepEqual(deciderKeys(snap({ workHours: undefined })), ['workHours']);
  assert.deepEqual(deciderKeys(snap({ workHours: 40 })), ['monthlyEarnings']);
  assert.deepEqual(deciderKeys(snap({ caresForChild: true })), ['youngestChildAge']);
  assert.deepEqual(deciderKeys(snap({ otherActivities: ['work_program'] })), ['workProgramHours']);
});

test('snap: timing covers 3 months in 36, getting SNAP back, missed hours and when to report a drop', () => {
  const outcome = snap();
  const text = outcome.timing.map((note) => note.text).join(' ');

  assert.deepEqual(noteKeys(outcome.timing), [
    'snap_three_months',
    'snap_regain',
    'snap_good_cause',
    'snap_report_by',
    'snap_county_applies',
  ]);
  assert.match(text, /only 3 months in a 36-month period/);
  assert.match(text, /from January 1, 2025 to December 31, 2027/);
  assert.match(text, /80 hours in 30 days in a row/);
  assert.match(text, /below 80 in a month, tell ODHS by day 10 of the next month/);
  assert.deepEqual(outcome.timing[1].ruleIds, ['snap.timing.regain']);
  assert.deepEqual(outcome.timing[3].ruleIds, ['snap.reporting.hours_drop']);
});

test('snap: a short result lists the other ways to meet the rule', () => {
  const outcome = snap();

  assert.equal(outcome.kind, 'short');
  if (outcome.kind !== 'short') return;
  assert.deepEqual(noteKeys(outcome.options), [
    'snap_more_hours',
    'snap_mix_route',
    'snap_program_route',
    'snap_workfare_route',
    'snap_income_route_oregon',
    'snap_work_types',
    'snap_oregon_pay_route',
    'snap_school_route',
    'snap_discretionary',
    'snap_ask_exemption',
  ]);
  assert.match(outcome.options[4].text, /\$217\.50 a week/);
  assert.match(outcome.options[4].text, /\$942\.50 a month/);
  assert.match(outcome.options[4].text, /ODHS says \$935\.25 a month is enough/);

  const weeklyOnly = snap({}, { facts: facts({ snapOregonThirtyHourMonthlyPay: null }) });
  if (weeklyOnly.kind === 'short') assert.equal(weeklyOnly.options[4].key, 'snap_income_route');
});
