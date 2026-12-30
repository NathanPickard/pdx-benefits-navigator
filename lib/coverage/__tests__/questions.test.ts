import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCoverage } from '../evaluate.js';
import { QUESTION_IDS, listQuestions, questionPath } from '../questions.js';
import { COVERAGE_STRINGS_EN } from '../strings.js';
import type { CoverageAnswers } from '../types.js';
import { LIST_YEAR, NEXT_YEAR, facts } from './helpers.js';

/** The questions a person is asked, given a persona that has an answer for each of them. */
function walk(person: CoverageAnswers, today: string = LIST_YEAR) {
  const path = questionPath(person, { today });
  assert.equal(path.next, null, `persona has no answer for ${path.next?.id}`);
  return { asked: path.answered.map((question) => question.id), answers: path.answers };
}

const NO_GROUNDS: CoverageAnswers = {
  county: 'Jackson',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: false,
  health: [],
  situations: [],
  school: 'none',
  otherActivities: [],
  otherFacts: [],
};

test('questions: the list has every answer field once, in asking order, with wording', () => {
  const all = listQuestions();

  assert.deepEqual(all.map((question) => question.id), [...QUESTION_IDS]);
  assert.deepEqual([...QUESTION_IDS].sort(), Object.keys(COVERAGE_STRINGS_EN.questions).sort());
  assert.equal(QUESTION_IDS.length, 19);
  for (const question of all) {
    assert.ok(question.text.endsWith('?') || question.text.endsWith('.'), question.id);
    if (question.type === 'single' || question.type === 'multi' || question.type === 'yes_no') {
      assert.ok((question.options?.length ?? 0) >= 2, question.id);
      for (const option of question.options ?? []) assert.ok(option.label.length > 0, `${question.id}/${option.value}`);
    }
    if (question.type === 'multi') assert.equal(question.noneLabel, 'None of these');
    if (question.type === 'number') assert.ok(question.unit, question.id);
  }
});

test('questions: the county question is statewide', () => {
  const county = listQuestions().find((question) => question.id === 'county');

  assert.equal(county?.options?.length, 37);
  assert.deepEqual(county?.options?.at(-1), { value: 'not_sure', label: 'I am not sure' });
  assert.ok(county?.options?.some((option) => option.value === 'Umatilla'));
});

test('questions: nobody is asked for a program group or an acronym they would not know', () => {
  const text = listQuestions()
    .flatMap((question) => [question.text, question.help ?? '', ...(question.options ?? []).map((o) => o.label)])
    .join(' ');

  assert.doesNotMatch(text, /ABAWD|eligibility group|expansion|MAGI|category/i);
});

test('questions: hours and pay are asked for as the rules count them, so a total never holds more', () => {
  const { workProgramHours, volunteerHours, monthlyEarnings, householdMonthlyIncome, earningsLast6Months } =
    COVERAGE_STRINGS_EN.questions;

  assert.match(workProgramHours.text, /Leave out time you spend only looking for a job\./);
  assert.match(volunteerHours.help, /For OHP, count only hours with a public agency or a nonprofit that keeps track of them, and leave out political work\./);
  // Oregon's own words for the $580 test: "before taxes/after costs".
  for (const question of [monthlyEarnings, householdMonthlyIncome, earningsLast6Months]) {
    assert.match(question.help, /If you work for yourself, subtract your work costs\./);
  }
});

test('questions: the first question is which benefits, then age', () => {
  assert.equal(questionPath({}).next?.id, 'benefits');
  assert.equal(questionPath({ benefits: 'ohp' }).next?.id, 'age');
});

test('questions: a person outside both rules by age is done after two questions', () => {
  const path = questionPath({ benefits: 'both', age: 70 });

  assert.equal(path.next, null);
  assert.deepEqual(path.answered.map((question) => question.id), ['benefits', 'age']);
});

test('questions: county is asked only for SNAP, Medicare only for OHP', () => {
  const ohpOnly = walk({ ...NO_GROUNDS, benefits: 'ohp', age: 30, workHours: 100 }).asked;
  assert.ok(!ohpOnly.includes('county'));
  assert.ok(ohpOnly.includes('medicare'));

  const snapOnly = walk({ ...NO_GROUNDS, benefits: 'snap', age: 30, workHours: 100 }).asked;
  assert.ok(snapOnly.includes('county'));
  assert.ok(!snapOnly.includes('medicare'));
});

test('questions: a working adult on both programs answers 11 questions', () => {
  const { asked } = walk({ ...NO_GROUNDS, benefits: 'both', age: 30, workHours: 100 });

  assert.deepEqual(asked, [
    'benefits',
    'age',
    'county',
    'pregnancy',
    'medicare',
    'tribal',
    'caresForChild',
    'health',
    'situations',
    'school',
    'workHours',
  ]);
});

test('questions: a parent of a young child stops as soon as both programs are settled', () => {
  const { asked } = walk({ ...NO_GROUNDS, benefits: 'both', age: 30, caresForChild: true, youngestChildAge: 4 });

  assert.equal(asked.at(-1), 'youngestChildAge');
  assert.equal(asked.length, 8);
});

test('questions: a pregnant person is done after the pregnancy question', () => {
  const { asked } = walk({ benefits: 'both', age: 28, county: 'Marion', pregnancy: 'pregnant' });

  assert.deepEqual(asked, ['benefits', 'age', 'county', 'pregnancy']);
});

test('questions: a person on both programs with no work answers 14 questions', () => {
  const { asked } = walk({ ...NO_GROUNDS, benefits: 'both', age: 45, workHours: 0, householdMonthlyIncome: 0 });

  assert.equal(asked.length, 14);
  assert.ok(!asked.includes('monthlyEarnings'));
  assert.deepEqual(asked.slice(-4), ['workHours', 'householdMonthlyIncome', 'otherActivities', 'otherFacts']);
});

test('questions: household income is asked only while the OHP rule is still open', () => {
  const base = { ...NO_GROUNDS, age: 30, otherActivities: undefined } satisfies CoverageAnswers;
  const next = (answers: CoverageAnswers) => questionPath({ ...base, ...answers }).next?.id;

  assert.equal(next({ benefits: 'ohp', workHours: 0 }), 'householdMonthlyIncome');
  assert.equal(next({ benefits: 'ohp', workHours: 40, monthlyEarnings: 300 }), 'householdMonthlyIncome');
  assert.equal(next({ benefits: 'both', workHours: 40, monthlyEarnings: 579 }), 'householdMonthlyIncome');
  // Own pay already meets the OHP rule, so the household is not asked about.
  assert.equal(next({ benefits: 'both', workHours: 40, monthlyEarnings: 640 }), 'otherActivities');
  assert.equal(next({ benefits: 'ohp', workHours: 40, monthlyEarnings: 640 }), undefined);
  // SNAP has no household income route.
  assert.equal(next({ benefits: 'snap', workHours: 0 }), 'otherActivities');

  const settled = questionPath({ ...base, benefits: 'ohp', workHours: 0, householdMonthlyIncome: 900 });
  assert.equal(settled.next, null);
  assert.equal(evaluateCoverage(settled.answers).programs[0].kind, 'meeting');
});

test('questions: typical people answer between 8 and 14 questions', () => {
  const people: CoverageAnswers[] = [
    { ...NO_GROUNDS, benefits: 'ohp', age: 30, workHours: 100 },
    { ...NO_GROUNDS, benefits: 'snap', age: 30, workHours: 100 },
    { ...NO_GROUNDS, benefits: 'both', age: 30, workHours: 100 },
    { ...NO_GROUNDS, benefits: 'both', age: 30, caresForChild: true, youngestChildAge: 4 },
    { ...NO_GROUNDS, benefits: 'both', age: 45, workHours: 0, householdMonthlyIncome: 0 },
    { ...NO_GROUNDS, benefits: 'snap', age: 52, workHours: 0 },
    { ...NO_GROUNDS, benefits: 'ohp', age: 23, workHours: 30, monthlyEarnings: 600 },
    { ...NO_GROUNDS, benefits: 'both', age: 23, school: 'half_time_or_more' },
    { ...NO_GROUNDS, benefits: 'both', age: 38, health: ['ssi_ssdi'], workHours: 0, householdMonthlyIncome: 0 },
    { ...NO_GROUNDS, benefits: 'snap', age: 41, situations: ['unemployment_benefits'] },
    { ...NO_GROUNDS, benefits: 'ohp', age: 60, workHours: 50, monthlyEarnings: 400, householdMonthlyIncome: 400 },
  ];

  for (const person of people) {
    const { asked } = walk(person);
    assert.ok(asked.length >= 8 && asked.length <= 14, `${asked.length}: ${asked.join(', ')}`);
  }
});

test('questions: the longest path stays under the full list', () => {
  const { asked } = walk({
    ...NO_GROUNDS,
    benefits: 'both',
    age: 30,
    caresForChild: true,
    youngestChildAge: 15,
    workHours: 10,
    monthlyEarnings: 100,
    householdMonthlyIncome: 100,
    otherActivities: ['work_program', 'volunteer'],
    workProgramHours: 5,
    volunteerHours: 5,
    otherFacts: ['seasonal'],
    earningsLast6Months: 900,
  });

  assert.equal(asked.length, 19);
});

test('questions: pay is asked only when there is work and the hours alone fall short', () => {
  const base = { ...NO_GROUNDS, benefits: 'ohp', age: 30 } satisfies CoverageAnswers;

  assert.equal(questionPath({ ...base, workHours: 40 }).next?.id, 'monthlyEarnings');
  assert.equal(questionPath({ ...base, workHours: 0, otherActivities: undefined }).next?.id, 'householdMonthlyIncome');
  assert.equal(questionPath({ ...base, workHours: 80 }).next, null);
});

test('questions: once pay settles OHP, only the open program keeps being asked about', () => {
  const person = { ...NO_GROUNDS, benefits: 'both', age: 30, workHours: 40, monthlyEarnings: 600 } satisfies CoverageAnswers;
  const { asked } = walk(person);

  assert.ok(asked.includes('otherActivities'));
  assert.ok(!asked.includes('otherFacts'));
});

test('questions: the situations list offers only choices that matter for the open programs', () => {
  const options = (answers: CoverageAnswers) =>
    questionPath({ ...NO_GROUNDS, ...answers, situations: undefined }).next?.options?.map((option) => option.value);

  // Oregon's SNAP page lists a VA rating "at any percent"; the OHP rule needs a total one.
  assert.deepEqual(options({ benefits: 'snap', age: 30 }), [
    'veteran_total',
    'veteran_partial',
    'tanf_jobs',
    'unemployment_benefits',
  ]);
  assert.deepEqual(options({ benefits: 'ohp', age: 30 }), ['veteran_total', 'tanf_jobs', 'recent_release']);
  assert.deepEqual(options({ benefits: 'both', age: 22 }), [
    'veteran_total',
    'veteran_partial',
    'foster_care_at_18',
    'tanf_jobs',
    'unemployment_benefits',
    'recent_release',
  ]);
});

test('questions: hard-month choices disappear if Oregon declines them', () => {
  const person = {
    ...NO_GROUNDS,
    benefits: 'ohp',
    age: 30,
    workHours: 0,
    householdMonthlyIncome: 0,
    otherFacts: undefined,
  } satisfies CoverageAnswers;

  assert.equal(questionPath(person).next?.options?.length, 4);
  const declined = questionPath(person, { facts: facts({ ohpAdoptsHardshipMonths: false }) });
  assert.deepEqual(declined.next?.options?.map((option) => option.value), ['seasonal']);
});

test('questions: changing an early answer drops later answers that are no longer asked', () => {
  const before: CoverageAnswers = {
    ...NO_GROUNDS,
    benefits: 'both',
    age: 30,
    caresForChild: true,
    youngestChildAge: 15,
    workHours: 0,
    householdMonthlyIncome: 0,
    otherActivities: ['volunteer'],
    volunteerHours: 90,
  };
  assert.equal(walk(before).answers.volunteerHours, 90);

  const after = questionPath({ ...before, otherActivities: [], caresForChild: false });
  assert.equal(after.answers.volunteerHours, undefined);
  assert.equal(after.answers.youngestChildAge, undefined);

  const nowOutside = questionPath({ ...before, age: 70 });
  assert.deepEqual(nowOutside.answers, { benefits: 'both', age: 70 });
});

test('questions: a choice that is not offered is not carried into the answers', () => {
  const path = questionPath({
    ...NO_GROUNDS,
    benefits: 'snap',
    age: 30,
    situations: ['recent_release', 'tanf_jobs'],
    workHours: 0,
  });

  assert.deepEqual(path.answers.situations, ['tanf_jobs']);
});

test('questions: an answer that is not valid is asked again', () => {
  assert.equal(questionPath({ benefits: 'ohp', age: Number.NaN }).next?.id, 'age');
  assert.equal(questionPath({ benefits: 'ohp', age: -1 }).next?.id, 'age');
  assert.equal(questionPath({ benefits: 'medicaid' as never }).next?.id, 'benefits');
});

test('questions: a finished path gives answers the engine can settle or explain', () => {
  const { answers } = walk({ ...NO_GROUNDS, benefits: 'both', age: 45, workHours: 0, householdMonthlyIncome: 0 });
  const [ohp, snap] = evaluateCoverage(answers, { today: LIST_YEAR }).programs;

  assert.equal(snap.kind, 'short');
  assert.equal(ohp.kind, 'exempt');
  if (ohp.kind === 'exempt') assert.equal(ohp.lastsWhile, 'snap');

  const alone = walk({ ...NO_GROUNDS, benefits: 'ohp', age: 45, workHours: 0, householdMonthlyIncome: 0 }).answers;
  assert.deepEqual(evaluateCoverage(alone, { today: LIST_YEAR }).programs.map((outcome) => outcome.kind), ['short']);
});

test('questions: an OHP result that rests on SNAP alone still asks what would count for OHP itself', () => {
  const person = { ...NO_GROUNDS, benefits: 'both', age: 45, workHours: 0 } satisfies CoverageAnswers;

  assert.equal(questionPath({ ...person, otherActivities: undefined }, { today: LIST_YEAR }).next?.id, 'householdMonthlyIncome');
  // Household income that meets the OHP rule turns the conditional result into a lasting one.
  const { asked, answers } = walk({ ...person, householdMonthlyIncome: 700 });
  assert.ok(asked.includes('householdMonthlyIncome'));
  assert.ok(!asked.includes('otherFacts'));
  assert.equal(evaluateCoverage(answers, { today: LIST_YEAR }).programs[0].kind, 'meeting');
});

test('questions: the foster care choice is offered through age 26, the top age on the Oregon OHP page', () => {
  const offered = (age: number) =>
    questionPath({ ...NO_GROUNDS, benefits: 'ohp', age, situations: undefined })
      .next?.options?.some((option) => option.value === 'foster_care_at_18');

  assert.equal(offered(19), true);
  assert.equal(offered(25), true);
  assert.equal(offered(26), true);
  assert.equal(offered(27), false);
});

test('questions: a county that is exempt only through a date does not cut the questions short', () => {
  const person = { ...NO_GROUNDS, benefits: 'snap', age: 30, county: 'Wheeler', workHours: 0 } satisfies CoverageAnswers;

  for (const today of [LIST_YEAR, NEXT_YEAR]) {
    const { asked, answers } = walk(person, today);
    assert.deepEqual(asked.slice(0, 4), ['benefits', 'age', 'county', 'pregnancy'], today);
    assert.equal(asked.at(-1), 'otherActivities', today);
    const [outcome] = evaluateCoverage(answers, { today }).programs;
    assert.equal(outcome.kind, today === LIST_YEAR ? 'not_applicable' : 'cannot_tell');
    // The hours the person gave are in the result either way.
    assert.ok(outcome.reasons.some((reason) => reason.key === 'snap_hours_short'), today);
  }

  // A ground that settles SNAP in its own right still ends the questions early.
  const settled = walk({ ...person, situations: ['unemployment_benefits'] }).asked;
  assert.equal(settled.at(-1), 'situations');
  // In a county where the limit is in force the path is the same on any day.
  const elsewhere = { ...person, county: 'Jackson' } satisfies CoverageAnswers;
  assert.deepEqual(walk(elsewhere, LIST_YEAR), walk(elsewhere, NEXT_YEAR));
});
