import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CoverageAnswers } from '../types.js';
import { deciderKeys, directGrounds, directKeys, facts, noteKeys, possibleKeys, reasonState, snap } from './helpers.js';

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

test('snap: with no confirmed county list, the limit is treated as possibly in force everywhere', () => {
  for (const county of ['Multnomah', 'Harney', 'not_sure', undefined] as const) {
    const outcome = snap({ county });
    assert.equal(outcome.kind, 'short', String(county));
    assert.equal(reasonState(outcome, 'snap_county_unknown'), 'unknown');
    assert.match(outcome.reasons.find((reason) => reason.key === 'snap_county_unknown')?.text ?? '', /may apply where you live/);
    assert.ok(outcome.caveats.some((caveat) => caveat.ruleId === 'snap.timing.area_waiver'));
  }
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
  ['Indian health service eligibility without enrollment', { tribal: 'ihs_eligible' }, 'snap_tribal_ihs', 'snap.exempt.tribal'],
  ['TANF with a JOBS plan', { situations: ['tanf_jobs'] }, 'snap_tanf', 'snap.exempt.tanf_work_rules'],
  ['a health condition with no disability pay', { health: ['health_condition'] }, 'snap_health_condition', 'snap.exempt.unfit'],
  ['caring for a disabled person', { health: ['cares_for_disabled'] }, 'snap_care_disabled', 'snap.exempt.care_incapacitated'],
];

for (const [name, answers, key, ruleId] of MAY_APPLY) {
  test(`snap: ${name} may exempt, is never treated as exempt, and keeps the hours guidance`, () => {
    const outcome = snap(answers);

    assert.equal(outcome.kind, 'short');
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

test('snap: veterans and former foster youth are no longer exempt', () => {
  const outcome = snap({ age: 22, situations: ['veteran_total', 'foster_care_at_18'] });

  assert.equal(outcome.kind, 'short');
  assert.deepEqual(possibleKeys(outcome), []);
  assert.equal(reasonState(outcome, 'snap_veteran_not_exempt'), 'unmet');
  assert.equal(reasonState(outcome, 'snap_foster_not_exempt'), 'unmet');
  const cited = outcome.reasons.find((reason) => reason.key === 'snap_veteran_not_exempt')?.ruleIds;
  assert.deepEqual(cited, ['snap.exempt.removed_2023']);
});

test('snap: recent release from jail and hard months are OHP grounds only', () => {
  const outcome = snap({ situations: ['recent_release'], otherFacts: ['hospital_stay', 'disaster'] });

  assert.equal(outcome.kind, 'short');
  assert.deepEqual(possibleKeys(outcome), []);
});

test('snap: 79 hours of work is short by 1; 80 hours meets the rule', () => {
  const short = snap({ workHours: 79, monthlyEarnings: 600 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') {
    assert.equal(short.activity.hoursShort, 1);
    assert.match(short.options[0].text, /Work 1 more hours/);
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

test('snap: work plus work program hours are not added until that reading is confirmed', () => {
  const split = {
    workHours: 40,
    monthlyEarnings: 300,
    otherActivities: ['work_program'],
    workProgramHours: 40,
  } satisfies CoverageAnswers;

  const open = snap(split);
  assert.equal(open.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(open), ['snap_combination']);
  assert.equal(reasonState(open, 'snap_hours_maybe'), 'unknown');
  if (open.kind === 'cannot_tell') {
    assert.equal(open.activity?.countedHours, 40);
    assert.equal(open.activity?.possibleHours, 80);
  }
  assert.ok(open.caveats.some((caveat) => caveat.ruleId === 'snap.activity.combination'));

  assert.equal(snap(split, { facts: facts({ snapAddsWorkAndProgramHours: true }) }).kind, 'meeting');
  assert.equal(snap(split, { facts: facts({ snapAddsWorkAndProgramHours: false }) }).kind, 'short');
});

test('snap: volunteer hours are not counted until Oregon confirms they count', () => {
  const volunteer = { otherActivities: ['volunteer'], volunteerHours: 80 } satisfies CoverageAnswers;

  const open = snap(volunteer);
  assert.equal(open.kind, 'cannot_tell');
  assert.deepEqual(deciderKeys(open), ['snap_volunteer']);
  if (open.kind === 'cannot_tell') assert.equal(open.activity?.countedHours, 0);

  assert.equal(snap(volunteer, { facts: facts({ snapCountsVolunteerHours: true }) }).kind, 'meeting');
  assert.equal(snap(volunteer, { facts: facts({ snapCountsVolunteerHours: false }) }).kind, 'short');
});

test('snap: when both readings are open and both are needed, both are named', () => {
  const outcome = snap({
    workHours: 30,
    monthlyEarnings: 200,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 30,
    volunteerHours: 30,
  });

  assert.deepEqual(deciderKeys(outcome), ['snap_volunteer', 'snap_combination']);
});

test('snap: an open reading that could not change the result is not raised', () => {
  const outcome = snap({
    workHours: 10,
    monthlyEarnings: 100,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 10,
    volunteerHours: 10,
  });

  assert.equal(outcome.kind, 'short');
  if (outcome.kind === 'short') {
    assert.equal(outcome.activity.countedHours, 10);
    assert.equal(outcome.activity.possibleHours, 30);
    assert.equal(outcome.activity.hoursShort, 70);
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

  const short = snap({ workHours: 10, monthlyEarnings: 942.49 });
  assert.equal(short.kind, 'short');
  if (short.kind === 'short') assert.equal(short.activity.income.shortBy, 0.01);
  assert.equal(reasonState(short, 'snap_wages_short'), 'unmet');
});

test('snap: the $580 a month that meets the OHP rule does not meet the SNAP rule', () => {
  assert.equal(snap({ workHours: 40, monthlyEarnings: 580 }).kind, 'short');
});

test('snap: a missing fact that decides the outcome is named', () => {
  assert.deepEqual(deciderKeys(snap({ age: undefined })), ['age']);
  assert.deepEqual(deciderKeys(snap({ workHours: undefined })), ['workHours']);
  assert.deepEqual(deciderKeys(snap({ workHours: 40 })), ['monthlyEarnings']);
  assert.deepEqual(deciderKeys(snap({ caresForChild: true })), ['youngestChildAge']);
  assert.deepEqual(deciderKeys(snap({ otherActivities: ['work_program'] })), ['workProgramHours']);
});

test('snap: timing covers 3 months in 36 and how to get SNAP back', () => {
  const outcome = snap();
  const text = outcome.timing.map((note) => note.text).join(' ');

  assert.deepEqual(noteKeys(outcome.timing), ['snap_three_months', 'snap_regain', 'snap_good_cause']);
  assert.match(text, /only 3 months in a 36-month period/);
  assert.match(text, /80 hours in a 30-day period/);
  assert.deepEqual(outcome.timing[1].ruleIds, ['snap.timing.regain']);
});

test('snap: a short result lists the other ways to meet the rule', () => {
  const outcome = snap();

  assert.equal(outcome.kind, 'short');
  if (outcome.kind !== 'short') return;
  assert.deepEqual(noteKeys(outcome.options), [
    'snap_more_hours',
    'snap_program_route',
    'snap_workfare_route',
    'snap_income_route',
    'snap_work_types',
    'snap_school_route',
    'snap_discretionary',
    'snap_ask_exemption',
  ]);
  assert.match(outcome.options[3].text, /\$217\.50 a week/);
  assert.match(outcome.options[3].text, /\$942\.50 a month/);
});
