import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  COVERAGE_STRINGS_EN,
  PROOF_ORDER,
  RULES,
  RULE_IDS,
  UNCONFIRMED_FACTS,
  evaluateCoverage,
} from '../../../lib/coverage/index.js';
import type { CoverageAnswers, Ground, ProgramOutcome, RuleId } from '../../../lib/coverage/index.js';
import { COVERAGE_CONTACTS } from '../../../lib/coverage/contacts.js';
import { buildExemptionLetter, buildHoursLog, buildNextSteps, documentToText } from '../../../lib/coverage/documents/index.js';
import { COVERAGE_COPY } from '../copy.js';
import {
  EMPTY_PERSON,
  currentMonthValue,
  exemptionLetterInputs,
  hoursLogInput,
  hoursOutcomes,
  initiallyExcluded,
  letterReasons,
  monthChoices,
  nextStepsInput,
  personDetails,
  reportingWays,
} from '../documentInputs.js';
import { longDate } from '../resultLayout.js';

const TODAY = new Date(2026, 11, 28);

const PARENT: CoverageAnswers = {
  benefits: 'both',
  age: 34,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: true,
  youngestChildAge: 4,
};

const WORKER: CoverageAnswers = {
  benefits: 'both',
  age: 30,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: false,
  health: [],
  situations: [],
  school: 'none',
  workHours: 40,
  monthlyEarnings: 640,
  otherActivities: [],
  otherFacts: [],
};

/** On SNAP only, 30 hours a month for $480: short, whatever the OHP rules say. */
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

const NOBODY = personDetails(EMPTY_PERSON);

type RuleFacts = Record<RuleId, Pick<(typeof RULES)[RuleId], 'citation' | 'verified' | 'lastChecked' | 'status'>>;

/** The rule table with some rules marked as not checked yet. */
function rulesWith(unverified: readonly RuleId[]): RuleFacts {
  return Object.fromEntries(
    RULE_IDS.map((id) => {
      const { citation, status, lastChecked } = RULES[id];
      const checked = !unverified.includes(id);
      return [id, { citation, status, verified: checked, lastChecked: checked ? lastChecked : null }];
    })
  ) as RuleFacts;
}

function outcomes(answers: CoverageAnswers): ProgramOutcome[] {
  return evaluateCoverage(answers).programs;
}

function allChecked(reasons: { id: string }[]) {
  return new Set(reasons.map((reason) => reason.id));
}

// ──── exemption letter ────

test('letter: every ground that is not short-term has first-person wording', () => {
  const shortTerm = ['ohp_recent_release', 'ohp_hospital_stay', 'ohp_medical_travel', 'ohp_disaster'];
  const expected = PROOF_ORDER.filter((key) => !shortTerm.includes(key));

  assert.deepEqual(Object.keys(COVERAGE_COPY.letterGrounds).sort(), [...expected].sort());
  for (const entry of Object.values(COVERAGE_COPY.letterGrounds)) {
    for (const copy of [entry, ...('mayApply' in entry && entry.mayApply ? [entry.mayApply] : [])]) {
      assert.match(copy.label, /^I /);
      assert.doesNotMatch(`${copy.label} ${copy.proof}`, /\byou(r)?\b/i);
    }
  }
});

test('letter: a parent of a young child gets one reason per program, in their own voice', () => {
  const reasons = outcomes(PARENT).flatMap((outcome) => letterReasons(outcome));

  assert.deepEqual(
    reasons.map((reason) => [reason.program, reason.label]),
    [
      ['ohp', 'I am the parent or caregiver of a child age 13 or younger.'],
      ['snap', 'I am responsible for a child under 14 who lives with me.'],
    ]
  );
  assert.equal(reasons[0].citation, RULES['ohp.exempt.caregiver_child'].citation);
});

test('letter: every citation is checked against the official text, and still prints only when asked for', () => {
  const reasons = outcomes(PARENT).flatMap((outcome) => letterReasons(outcome));
  const included = allChecked(reasons);

  const plain = exemptionLetterInputs(reasons, NOBODY, { included, sendProof: false, addCitations: false });
  const cited = exemptionLetterInputs(reasons, NOBODY, { included, sendProof: true, addCitations: true });

  assert.ok(reasons.every((reason) => reason.citationVerified === true));
  assert.equal(reasons[0].citationChecked, RULES['ohp.exempt.caregiver_child'].lastChecked);
  assert.deepEqual(plain.map((input) => input.program), ['ohp', 'snap']);
  assert.deepEqual(plain[0].grounds, [{ label: reasons[0].label }]);
  assert.deepEqual(cited[0].grounds, [
    { label: reasons[0].label, citation: reasons[0].citation, proof: reasons[0].proof },
  ]);
});

test('letter: a citation counts as checked only when every rule behind it is', () => {
  const [, snap] = outcomes(PARENT);

  const oneUnchecked = letterReasons(snap, rulesWith(['snap.exempt.child_under_6']))[0];
  const allChecked = letterReasons(snap, rulesWith([]))[0];

  assert.equal(oneUnchecked.citationVerified, false);
  assert.equal(oneUnchecked.citationChecked, null);
  assert.equal(allChecked.citationVerified, true);
  assert.equal(allChecked.citationChecked, RULES['snap.exempt.child_under_14'].lastChecked);
});

/** On both programs, 30 hours a month for $480: SNAP short, OHP exempt only through SNAP. */
const THROUGH_SNAP: CoverageAnswers = { ...WORKER, workHours: 30, monthlyEarnings: 480, householdMonthlyIncome: 480 };

test('letter: the OHP-through-SNAP reason says the SNAP rule applies to me, and never that I meet it', () => {
  const [ohp, snap] = outcomes(THROUGH_SNAP);
  if (ohp.kind !== 'exempt') throw new Error('the OHP result is expected to be exempt');
  assert.equal(ohp.lastsWhile, 'snap');
  assert.equal(snap.kind, 'short');

  const reasons = letterReasons(ohp);

  assert.deepEqual(reasons.map((reason) => [reason.id, reason.certainty]), [['ohp:ohp_snap_work_rule', 'direct']]);
  assert.equal(reasons[0].label, 'I get SNAP, and the SNAP work rule applies to me.');
  assert.doesNotMatch(reasons[0].label, /\bmeet/i);
  assert.ok(reasons[0].citation.includes(RULES['ohp.exempt.snap_work_rule'].citation));
  assert.deepEqual(letterReasons(snap), [], 'a short SNAP result with no ground offers no SNAP letter');
});

test('letter: while the SNAP rule is an open question, the OHP letter asks it and does not state it', () => {
  const [ohp, snap] = outcomes({ ...THROUGH_SNAP, workHours: 0, monthlyEarnings: 0, householdMonthlyIncome: 0, health: ['health_condition'] });
  assert.equal(ohp.kind, 'cannot_tell');

  const labels = letterReasons(ohp).map((reason) => reason.label);
  const snapLabels = letterReasons(snap).map((reason) => reason.label);

  assert.ok(labels.includes('I get SNAP. If the SNAP work rule applies to me, I ask to be exempt from the OHP work rule.'));
  assert.ok(labels.every((label) => !/the SNAP work rule applies to me\./.test(label)), 'never stated as a fact');
  // The SNAP letter claims a health exemption from the SNAP rule; the OHP letter must not contradict it.
  assert.deepEqual(snapLabels, ['I have a health problem that makes work hard.']);
});

test('letter: TANF and former foster youth are worded as the answers word them', () => {
  const [ohpTanf, snapTanf] = outcomes({ ...WORKER, situations: ['tanf_jobs'] });
  const [foster] = outcomes({ ...WORKER, benefits: 'ohp', age: 22, situations: ['foster_care_at_18'] });
  const tanf = 'I get TANF cash help, and I am meeting its work rules (my JOBS plan).';

  assert.deepEqual([ohpTanf.kind, snapTanf.kind, foster.kind], ['exempt', 'exempt', 'exempt']);
  assert.deepEqual([...letterReasons(ohpTanf), ...letterReasons(snapTanf)].map((reason) => reason.label), [tanf, tanf]);
  assert.deepEqual(
    letterReasons(foster).map((reason) => reason.label),
    ['I was in foster care when I turned 18. I had OHP or Medicaid then. I am under 26.']
  );
});

test('letter: at 26 the foster youth reason asks, and does not say "under 26"', () => {
  const [ohp] = outcomes({
    ...WORKER,
    benefits: 'ohp',
    age: 26,
    workHours: 0,
    monthlyEarnings: 0,
    householdMonthlyIncome: 0,
    situations: ['foster_care_at_18'],
  });

  const [reason] = letterReasons(ohp);

  assert.equal(reason.certainty, 'may_apply');
  assert.equal(
    reason.label,
    'I was in foster care when I turned 18. I had OHP or Medicaid then. I ask if this exemption still covers me at age 26.'
  );
  assert.doesNotMatch(reason.label, /under 26/);
});

test('letter: a veteran with a VA rating states the rating, not disability pay they did not report', () => {
  const ground: Ground = {
    key: 'snap_disability_benefits',
    certainty: 'may_apply',
    state: 'unknown',
    text: 'unused',
    claim: 'unused',
    proof: 'unused',
    ruleIds: ['snap.exempt.unfit'],
  };
  const [snap] = outcomes(SNAP_WORKER);

  const [asked] = letterReasons({ ...snap, possibleGrounds: [ground] });
  const [stated] = letterReasons({ ...snap, possibleGrounds: [{ ...ground, certainty: 'direct' }] });

  // The same ground covers a total rating and a lower one, so the letter names neither.
  assert.equal(asked.label, 'I am a veteran with a VA disability rating. I ask if that exempts me.');
  assert.match(asked.proof, /VA benefits letter/);
  assert.equal(stated.label, 'I get disability pay.');
});

test('letter: on a result we cannot tell, each reason waits to be ticked; elsewhere it starts ticked', () => {
  const [open] = outcomes({ ...WORKER, benefits: 'ohp', workHours: 0, monthlyEarnings: 0, householdMonthlyIncome: 0, pregnancy: 'recent' });
  const [exempt] = outcomes({ ...PARENT, benefits: 'ohp' });
  const [short] = outcomes({ ...WORKER, benefits: 'ohp', monthlyEarnings: 300, householdMonthlyIncome: 300, health: ['health_condition'] });

  const waiting = letterReasons(open);
  const ticked = [...letterReasons(exempt), ...letterReasons(short)];

  assert.equal(open.kind, 'cannot_tell');
  assert.deepEqual(waiting.map((reason) => [reason.label, reason.preselected]), [['I was pregnant in the last 12 months. Please check if I had OHP then.', false]]);
  assert.deepEqual([...initiallyExcluded(waiting)], ['ohp:ohp_postpartum']);
  assert.ok(ticked.length >= 2 && ticked.every((reason) => reason.preselected));
  assert.equal(initiallyExcluded(ticked).size, 0);
});

test('letter: a reason the person unticks is left out, and the letter still builds', () => {
  const reasons = outcomes(PARENT).flatMap((outcome) => letterReasons(outcome));

  const inputs = exemptionLetterInputs(reasons, personDetails({ ...EMPTY_PERSON, name: ' Maria Ortega ' }), {
    included: new Set([reasons[1].id]),
    sendProof: false,
    addCitations: false,
  });
  const text = documentToText(buildExemptionLetter(inputs[0], TODAY));

  // The OHP reason is unticked, so there is no OHP letter: it would claim an exemption and give no reason.
  assert.deepEqual(inputs.map((input) => input.program), ['snap']);
  assert.equal(inputs[0].grounds.length, 1);
  assert.equal(inputs[0].person.name, 'Maria Ortega');
  assert.equal(inputs[0].agency?.name, COVERAGE_CONTACTS.programs.snap.org);
  assert.match(COVERAGE_CONTACTS.programs.snap.org, /Oregon Department of Human Services/);
  assert.equal(inputs[0].agency?.lines, undefined);
  assert.match(text, /Maria Ortega/);
});

test('letter: with nothing changed, a person whose OHP reasons start unticked gets the SNAP letter only', () => {
  const programs = outcomes({ ...THROUGH_SNAP, health: ['health_condition'] });
  const reasons = programs.flatMap((outcome) => letterReasons(outcome));
  const excluded = initiallyExcluded(reasons);

  const inputs = exemptionLetterInputs(reasons, NOBODY, {
    included: new Set(reasons.filter((reason) => !excluded.has(reason.id)).map((reason) => reason.id)),
    sendProof: false,
    addCitations: false,
  });

  assert.deepEqual(programs.map((outcome) => outcome.kind), ['cannot_tell', 'short']);
  assert.deepEqual(inputs.map((input) => [input.program, input.grounds.length]), [['snap', 1]]);
});

test('letter: the SNAP tribal reason claims no more than the answer, which also covers Alaska Native people', () => {
  const [snap] = outcomes({ ...SNAP_WORKER, tribal: 'member' });
  const [reason] = letterReasons(snap);

  assert.equal(reason.label, 'I am an enrolled member of a federally recognized tribe, or I am Alaska Native.');
  assert.match(reason.proof, /or a record that shows I am Alaska Native/);
});

test('letter: grounds that only cover a short time are never offered', () => {
  const [ohp] = outcomes({ ...WORKER, benefits: 'ohp', monthlyEarnings: 300, situations: ['recent_release'] });

  assert.ok(ohp.possibleGrounds.some((ground) => ground.key === 'ohp_recent_release'));
  assert.deepEqual(letterReasons(ohp), []);
});

test('letter: a ground the agency decides is offered with its certainty', () => {
  const [ohp] = outcomes({ ...WORKER, benefits: 'ohp', monthlyEarnings: 300, householdMonthlyIncome: 300, health: ['health_condition'] });

  const reasons = letterReasons(ohp);

  assert.equal(ohp.kind, 'short');
  assert.deepEqual(reasons.map((reason) => [reason.id, reason.certainty]), [['ohp:ohp_health_condition', 'may_apply']]);
});

// ──── hours log ────

test('hours log: offered when hours or pay decide the result, not for an exempt person', () => {
  assert.deepEqual(hoursOutcomes(evaluateCoverage(PARENT)), []);
  assert.deepEqual(
    hoursOutcomes(evaluateCoverage(SNAP_WORKER)).map((outcome) => [outcome.program, outcome.kind]),
    [['snap', 'short']]
  );
});

test('hours log: offered on a result we cannot tell, and on the two results that can end', () => {
  const kinds = (answers: CoverageAnswers, today?: string) =>
    hoursOutcomes(evaluateCoverage(answers, { today })).map((outcome) => [outcome.program, outcome.kind]);
  const inGilliam: CoverageAnswers = { ...SNAP_WORKER, county: 'Gilliam', workHours: 0, monthlyEarnings: undefined };

  assert.deepEqual(kinds({ ...WORKER, benefits: 'ohp', workHours: 0, monthlyEarnings: 0, householdMonthlyIncome: 0, pregnancy: 'recent' }), [
    ['ohp', 'cannot_tell'],
  ]);
  assert.deepEqual(kinds(THROUGH_SNAP), [
    ['ohp', 'exempt'],
    ['snap', 'short'],
  ]);
  assert.deepEqual(kinds(PAID_WORKER), [['snap', 'cannot_tell']]);
  assert.deepEqual(letterReasons(evaluateCoverage(PAID_WORKER).programs[0]), [], 'pay to be counted is not a ground to claim');
  assert.deepEqual(kinds(inGilliam, '2026-12-31'), [['snap', 'not_applicable']]);
  assert.deepEqual(kinds(inGilliam, '2027-01-01'), [['snap', 'cannot_tell']]);
});

test('hours log: for a person exempt only through SNAP, the filled form covers both programs', () => {
  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(THROUGH_SNAP)),
    answers: THROUGH_SNAP,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });

  assert.deepEqual(input.programs, ['ohp', 'snap']);
  assert.equal(input.requiredHours, 80);
  assert.equal(input.payTarget, 942.5);
});

test('hours log: the blank form carries the month and nothing from the answers', () => {
  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(SNAP_WORKER)),
    answers: SNAP_WORKER,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: false,
  });

  assert.deepEqual(input, { person: { name: '' }, month: { year: 2027, month: 1 }, schoolHours: 'do_not_count' });
});

test('hours log: school hours are offered for OHP, marked OHP-only for both, and left out for SNAP alone', () => {
  const log = (answers: CoverageAnswers, prefilled: boolean) =>
    hoursLogInput({
      outcomes: hoursOutcomes(evaluateCoverage(answers)),
      answers,
      person: NOBODY,
      month: { year: 2027, month: 1 },
      prefilled,
    });

  for (const prefilled of [true, false]) {
    assert.equal(log({ ...THROUGH_SNAP, benefits: 'ohp' }, prefilled).schoolHours, 'count');
    assert.equal(log(THROUGH_SNAP, prefilled).schoolHours, 'count_for_ohp_only');
    assert.equal(log(SNAP_WORKER, prefilled).schoolHours, 'do_not_count');
    assert.doesNotMatch(documentToText(buildHoursLog(log(SNAP_WORKER, prefilled))), /school|class/i);
  }
});

test('hours log: no pay target is printed for both programs unless each of them has one', () => {
  const answers: CoverageAnswers = { ...THROUGH_SNAP, county: 'Wheeler' };
  const result = evaluateCoverage(answers, { today: '2026-12-31' });
  const input = hoursLogInput({
    outcomes: hoursOutcomes(result),
    answers,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });

  // SNAP is outside the rule through 2026, so only OHP has a target. $580 does not settle SNAP in 2027.
  assert.deepEqual(result.programs.map((outcome) => outcome.kind), ['cannot_tell', 'not_applicable']);
  assert.deepEqual(input.programs, ['ohp', 'snap']);
  assert.equal(input.payTarget, undefined);
  assert.equal(input.requiredHours, 80);
  assert.doesNotMatch(documentToText(buildHoursLog(input)), /can also be met with pay/);
});

test('hours log: the filled form adds the program, its targets and usual pay, but never day rows', () => {
  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(SNAP_WORKER)),
    answers: SNAP_WORKER,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });
  const text = documentToText(buildHoursLog(input));

  assert.deepEqual(input.programs, ['snap']);
  assert.equal(input.requiredHours, 80);
  assert.equal(input.payTarget, 942.5);
  assert.equal(input.monthlyPay, 480);
  assert.equal(input.rows, undefined);
  assert.match(text, /My hours for January 2027/);
  assert.match(text, /\$480/);
});

test('hours log: with two programs the targets are the higher ones', () => {
  const [snap] = outcomes(SNAP_WORKER);
  if (snap.kind !== 'short') throw new Error('the SNAP worker is expected to be short');
  const ohp = { ...snap, program: 'ohp' as const, activity: { ...snap.activity, income: { ...snap.activity.income, monthlyThreshold: 580 } } };

  const input = hoursLogInput({
    outcomes: [ohp, snap],
    answers: SNAP_WORKER,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });

  assert.deepEqual(input.programs, ['ohp', 'snap']);
  assert.equal(input.payTarget, 942.5);
});

test('hours log: pay is left off for a person who does not work for pay', () => {
  const answers = { ...SNAP_WORKER, workHours: 0, monthlyEarnings: 640 };

  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(answers)),
    answers,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });

  assert.equal(input.monthlyPay, undefined);
});

test('hours log: the month picker covers the six months an OHP renewal looks back on, and four ahead', () => {
  const months = monthChoices(TODAY);

  assert.deepEqual(months.map((month) => month.value), [
    '2026-06',
    '2026-07',
    '2026-08',
    '2026-09',
    '2026-10',
    '2026-11',
    '2026-12',
    '2027-01',
    '2027-02',
    '2027-03',
    '2027-04',
  ]);
  assert.equal(months[7].label, 'January 2027');
  assert.equal(currentMonthValue(TODAY), '2026-12');
});

// ──── what to do next ────

test('next steps: a line both programs give is listed once, for both', () => {
  const input = nextStepsInput(evaluateCoverage(PARENT), NOBODY);
  const confirm = COVERAGE_STRINGS_EN.tell.confirm.replace('{agency}', 'ODHS');

  assert.equal(input.steps.filter((step) => step.text === confirm).length, 1);
  assert.equal(input.steps.find((step) => step.text === confirm)?.detail, 'For OHP and SNAP');
  assert.ok(input.steps.some((step) => step.text.startsWith('Keep: ')));
});

test('next steps: a result we cannot tell names each open question, not only that there is one', () => {
  const [snap] = outcomes(PAID_WORKER);
  if (snap.kind !== 'cannot_tell') throw new Error('the paid worker is expected to be an open result');

  const input = nextStepsInput(evaluateCoverage(PAID_WORKER), NOBODY);

  assert.equal(input.steps[0].text, `Open question: ${snap.deciders[0].text}`);
  assert.match(input.steps[0].text, /Whether ODHS counts your pay of \$640 a month/);
  assert.match(input.steps[1].text, /^Ask ODHS about the open question\./);
});

test('next steps: with two programs, an open question says which one it is for', () => {
  const answers: CoverageAnswers = { ...THROUGH_SNAP, monthlyEarnings: 640, workHours: 40, householdMonthlyIncome: undefined };
  const input = nextStepsInput(evaluateCoverage(answers), NOBODY);

  const open = input.steps.filter((step) => step.text.startsWith('Open question: '));
  assert.deepEqual(open.map((step) => step.detail), ['For SNAP']);
});

test('next steps: a question the person skipped is not listed as one for the agency', () => {
  const input = nextStepsInput(evaluateCoverage({ ...SNAP_WORKER, workHours: undefined, monthlyEarnings: undefined }), NOBODY);

  assert.ok(input.steps.every((step) => !step.text.startsWith('Open question: ')));
  assert.ok(input.steps.some((step) => step.text === COVERAGE_STRINGS_EN.tell.missing_answer));
});

test('next steps: a person on one program gets no "for" line', () => {
  const input = nextStepsInput(evaluateCoverage({ ...PARENT, benefits: 'ohp' }), NOBODY);

  assert.ok(input.steps.every((step) => step.detail === undefined));
  assert.equal(input.contacts?.[0].label, 'Phone for OHP (ONE Customer Service)');
  assert.equal(input.contacts?.[0].value, COVERAGE_CONTACTS.programs.ohp.phone);
});

test('next steps: the page gives each program\u2019s number, the online account and the ways to report', () => {
  const input = nextStepsInput(evaluateCoverage(PARENT), NOBODY);
  const text = documentToText(buildNextSteps(input));

  assert.equal(COVERAGE_CONTACTS.verified, true);
  assert.match(text, /Phone for OHP \(ONE Customer Service\): 800-699-9075/);
  assert.match(text, /Phone for SNAP work rules \(ODHS ABAWD Team\): 833-947-1694/);
  assert.match(text, /Online \(ONE Online\): benefits\.oregon\.gov/);
  assert.match(text, /There you can report your hours, your activities, or an exemption/);
  assert.match(text, /Monday to Friday, 8 a\.m\. to 5 p\.m\. Pacific Time/);
  assert.doesNotMatch(text, /We have not confirmed this phone number/);
  assert.ok(input.steps.every((step) => step.by === undefined), 'no deadline of our own');
});

test('next steps: the ways to report fit the programs a person is on', () => {
  const snapOnly = reportingWays(['snap']).map((way) => way.id);
  const ohpOnly = reportingWays(['ohp']).map((way) => way.id);

  assert.deepEqual(snapOnly, ['phone:snap', 'phone:changes', 'online', 'in-person', 'email', 'mail:snap']);
  assert.deepEqual(ohpOnly, ['phone:ohp', 'online', 'in-person', 'mail:ohp', 'help']);
  assert.equal(reportingWays(['snap']).find((way) => way.id === 'mail:snap')?.value, 'Use the mailing address on your SNAP notices');
  assert.equal(reportingWays(['ohp', 'snap']).filter((way) => way.value === '800-699-9075').length, 1);
});

test('next steps: an OHP member gets the two dates Oregon has confirmed, read from the facts', () => {
  const input = nextStepsInput(evaluateCoverage({ ...PARENT, benefits: 'ohp' }, { today: '2027-06-30' }), NOBODY);
  const text = documentToText(buildNextSteps(input));
  const start = UNCONFIRMED_FACTS.ohpStartDate.value;
  const through = UNCONFIRMED_FACTS.ohpNoClosureThrough.value;
  assert.ok(start && through);

  assert.deepEqual(input.dates?.map((entry) => entry.date), [start, through]);
  assert.match(text, /Dates to remember/);
  assert.ok(text.includes(longDate(start)) && text.includes(longDate(through)));
});

test('next steps: the date nobody loses OHP through is left off once it has passed', () => {
  const input = nextStepsInput(evaluateCoverage({ ...PARENT, benefits: 'ohp' }, { today: '2027-07-01' }), NOBODY);

  assert.deepEqual(input.dates?.map((entry) => entry.date), [UNCONFIRMED_FACTS.ohpStartDate.value]);
  assert.doesNotMatch(documentToText(buildNextSteps(input)), /June 30, 2027/);
});

test('next steps: income from the household that meets the rule is on the list of proof to keep', () => {
  const answers: CoverageAnswers = { ...WORKER, benefits: 'ohp', workHours: 0, monthlyEarnings: undefined, householdMonthlyIncome: 2000 };
  const input = nextStepsInput(evaluateCoverage(answers), NOBODY);

  assert.ok(input.steps.some((step) => step.text === `Keep: ${COVERAGE_STRINGS_EN.keep.household_income}`));
});

test('next steps: no date is printed for SNAP alone, or when Oregon has confirmed none', () => {
  const snap = nextStepsInput(evaluateCoverage(SNAP_WORKER), NOBODY);
  const unknown = nextStepsInput(evaluateCoverage({ ...PARENT, benefits: 'ohp' }), NOBODY, {
    facts: { ...UNCONFIRMED_FACTS, ohpStartDate: { ...UNCONFIRMED_FACTS.ohpStartDate, value: null } },
  });

  assert.equal(snap.dates, undefined);
  assert.equal(unknown.dates, undefined);
  assert.doesNotMatch(documentToText(buildNextSteps(snap)), /Dates to remember/);
});

test('next steps: contacts nobody has confirmed say so, and only the phone numbers are listed', () => {
  const input = nextStepsInput(evaluateCoverage(PARENT), NOBODY, {
    contacts: { ...COVERAGE_CONTACTS, verified: false },
  });
  const text = documentToText(buildNextSteps(input));

  assert.equal(input.contacts?.length, 2);
  assert.ok(input.contacts?.every((contact) => contact.note === COVERAGE_COPY.papers.contactUnverified));
  assert.match(text, /We have not confirmed this phone number/);
});

// ──── person details ────

test('person: empty boxes are left out so the page prints blank lines', () => {
  assert.deepEqual(personDetails(EMPTY_PERSON), { name: '' });
  assert.deepEqual(
    personDetails({
      name: 'Maria Ortega',
      caseNumber: ' AB123 ',
      dateOfBirth: '1990-02-03',
      phone: '',
      address: '12 Main St\n\n Portland, OR 97202 ',
    }),
    {
      name: 'Maria Ortega',
      caseNumber: 'AB123',
      dateOfBirth: '1990-02-03',
      addressLines: ['12 Main St', 'Portland, OR 97202'],
    }
  );
});
