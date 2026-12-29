import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COVERAGE_STRINGS_EN, PROOF_ORDER, RULES, RULE_IDS, evaluateCoverage } from '../../../lib/coverage/index.js';
import type { CoverageAnswers, ProgramOutcome, RuleId } from '../../../lib/coverage/index.js';
import { COVERAGE_CONTACTS } from '../../../lib/coverage/contacts.js';
import { buildExemptionLetter, buildHoursLog, buildNextSteps, documentToText } from '../../../lib/coverage/documents/index.js';
import { COVERAGE_COPY } from '../copy.js';
import {
  EMPTY_PERSON,
  currentMonthValue,
  exemptionLetterInputs,
  hoursLogInput,
  hoursOutcomes,
  letterReasons,
  monthChoices,
  nextStepsInput,
  personDetails,
} from '../documentInputs.js';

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

const NOBODY = personDetails(EMPTY_PERSON);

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
  for (const copy of Object.values(COVERAGE_COPY.letterGrounds)) {
    assert.match(copy.label, /^I /);
    assert.doesNotMatch(`${copy.label} ${copy.proof}`, /\byou(r)?\b/i);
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

test('letter: citations stay off unless asked for, and unchecked rules are reported as such', () => {
  const reasons = outcomes(PARENT).flatMap((outcome) => letterReasons(outcome));
  const included = allChecked(reasons);

  const plain = exemptionLetterInputs(reasons, NOBODY, { included, sendProof: false, addCitations: false });
  const cited = exemptionLetterInputs(reasons, NOBODY, { included, sendProof: true, addCitations: true });

  assert.ok(reasons.every((reason) => reason.citationVerified === false));
  assert.deepEqual(plain.map((input) => input.program), ['ohp', 'snap']);
  assert.deepEqual(plain[0].grounds, [{ label: reasons[0].label }]);
  assert.deepEqual(cited[0].grounds, [
    { label: reasons[0].label, citation: reasons[0].citation, proof: reasons[0].proof },
  ]);
});

test('letter: a citation counts as checked only when every rule behind it is', () => {
  const [, snap] = outcomes(PARENT);
  const checked = Object.fromEntries(
    RULE_IDS.map((id) => [id, { citation: RULES[id].citation, verified: id !== 'snap.exempt.child_under_6' }])
  ) as Record<RuleId, { citation: string; verified: boolean }>;
  const allVerified = Object.fromEntries(
    RULE_IDS.map((id) => [id, { citation: RULES[id].citation, verified: true }])
  ) as Record<RuleId, { citation: string; verified: boolean }>;

  assert.equal(letterReasons(snap, checked)[0].citationVerified, false);
  assert.equal(letterReasons(snap, allVerified)[0].citationVerified, true);
});

test('letter: a reason the person unticks is left out, and the letter still builds', () => {
  const reasons = outcomes(PARENT).flatMap((outcome) => letterReasons(outcome));

  const inputs = exemptionLetterInputs(reasons, personDetails({ ...EMPTY_PERSON, name: ' Maria Ortega ' }), {
    included: new Set([reasons[1].id]),
    sendProof: false,
    addCitations: false,
  });
  const text = documentToText(buildExemptionLetter(inputs[0], TODAY));

  assert.deepEqual(inputs[0].grounds, []);
  assert.equal(inputs[1].grounds.length, 1);
  assert.equal(inputs[0].person.name, 'Maria Ortega');
  assert.equal(inputs[0].agency?.name, COVERAGE_CONTACTS.programs.ohp.org);
  assert.equal(inputs[0].agency?.lines, undefined);
  assert.match(text, /Maria Ortega/);
});

test('letter: grounds that only cover a short time are never offered', () => {
  const [ohp] = outcomes({ ...WORKER, benefits: 'ohp', monthlyEarnings: 300, situations: ['recent_release'] });

  assert.ok(ohp.possibleGrounds.some((ground) => ground.key === 'ohp_recent_release'));
  assert.deepEqual(letterReasons(ohp), []);
});

test('letter: a ground the agency decides is offered with its certainty', () => {
  const [ohp] = outcomes({ ...WORKER, benefits: 'ohp', monthlyEarnings: 300, health: ['health_condition'] });

  const reasons = letterReasons(ohp);

  assert.equal(ohp.kind, 'short');
  assert.deepEqual(reasons.map((reason) => [reason.id, reason.certainty]), [['ohp:ohp_health_condition', 'may_apply']]);
});

// ──── hours log ────

test('hours log: offered when hours or pay decide the result, not for an exempt person', () => {
  assert.deepEqual(hoursOutcomes(evaluateCoverage(PARENT)), []);
  assert.deepEqual(
    hoursOutcomes(evaluateCoverage(WORKER)).map((outcome) => [outcome.program, outcome.kind]),
    [
      ['ohp', 'meeting'],
      ['snap', 'short'],
    ]
  );
});

test('hours log: the blank form carries the month and nothing from the answers', () => {
  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(WORKER)),
    answers: WORKER,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: false,
  });

  assert.deepEqual(input, { person: { name: '' }, month: { year: 2027, month: 1 } });
});

test('hours log: the filled form adds programs, the higher pay target and usual pay, but never day rows', () => {
  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(WORKER)),
    answers: WORKER,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });
  const text = documentToText(buildHoursLog(input));

  assert.deepEqual(input.programs, ['ohp', 'snap']);
  assert.equal(input.requiredHours, 80);
  assert.equal(input.payTarget, 942.5);
  assert.equal(input.monthlyPay, 640);
  assert.equal(input.rows, undefined);
  assert.match(text, /My hours for January 2027/);
  assert.match(text, /\$640/);
});

test('hours log: pay is left off for a person who does not work for pay', () => {
  const answers = { ...WORKER, workHours: 0, monthlyEarnings: 640 };

  const input = hoursLogInput({
    outcomes: hoursOutcomes(evaluateCoverage(answers)),
    answers,
    person: NOBODY,
    month: { year: 2027, month: 1 },
    prefilled: true,
  });

  assert.equal(input.monthlyPay, undefined);
});

test('hours log: the month picker runs from last month to four months ahead, across the year end', () => {
  const months = monthChoices(TODAY);

  assert.deepEqual(months.map((month) => month.value), ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04']);
  assert.equal(months[2].label, 'January 2027');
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

test('next steps: a person on one program gets no "for" line', () => {
  const input = nextStepsInput(evaluateCoverage({ ...PARENT, benefits: 'ohp' }), NOBODY);

  assert.ok(input.steps.every((step) => step.detail === undefined));
  assert.deepEqual(input.contacts?.map((contact) => contact.label), ['Oregon Health Authority (OHP)']);
});

test('next steps: unconfirmed contacts say so on the page, and no date is printed', () => {
  const input = nextStepsInput(evaluateCoverage(WORKER), NOBODY);
  const text = documentToText(buildNextSteps(input));

  assert.equal(COVERAGE_CONTACTS.verified, false);
  assert.equal(input.dates, undefined);
  assert.ok(input.steps.every((step) => step.by === undefined));
  assert.ok(input.contacts?.every((contact) => contact.note === COVERAGE_COPY.papers.contactUnverified));
  assert.match(text, /1-800-699-9075/);
  assert.match(text, /We have not confirmed this phone number/);
  assert.doesNotMatch(text, /Dates to remember/);
});

test('next steps: confirmed contacts carry no warning', () => {
  const input = nextStepsInput(evaluateCoverage(WORKER), NOBODY, { ...COVERAGE_CONTACTS, verified: true });

  assert.ok(input.contacts?.every((contact) => contact.note === undefined));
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
