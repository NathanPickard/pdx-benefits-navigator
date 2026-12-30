import { test } from 'node:test';
import assert from 'node:assert/strict';
import { needsCityQuestion, renderZipRules, zipResidency, type Residency } from '../zip';
import { ELIGIBILITY_SYSTEM_PROMPT } from '../eligibility';

const cases: [string, Residency, Residency][] = [
  ['97218', 'inside', 'inside'], // Cully
  ['97202', 'inside', 'inside'], // city inside settles the county
  ['97203', 'inside', 'inside'], // St. Johns
  ['97230', 'split', 'inside'], // a third is Gresham, all Multnomah
  ['97233', 'split', 'inside'],
  ['97229', 'split', 'split'], // mostly Washington County
  ['97231', 'split', 'split'],
  ['97222', 'split', 'split'], // 160 Portland addresses
  ['97267', 'outside', 'outside'], // Oak Grove, none in Portland
  ['97030', 'outside', 'inside'], // Gresham
  ['97208', 'mailing', 'mailing'], // downtown PO boxes
  ['97207', 'mailing', 'mailing'],
  ['97293', 'mailing', 'mailing'],
  ['97253', 'mailing', 'mailing'], // single organization, no addresses
  ['97005', 'outside', 'outside'], // Beaverton
  ['10001', 'outside', 'outside'],
];
for (const [zip, city, county] of cases)
  test(`zipResidency ${zip}`, () => assert.deepEqual(zipResidency(zip), { city, county }));

test('only an undecided city ZIP needs the question', () => {
  assert.deepEqual(
    ['97230', '97208', '97218', '97030', ''].map(needsCityQuestion),
    [true, true, false, false, false],
  );
});

test('the prompt carries the ZIP rules', () => {
  assert.ok(ELIGIBILITY_SYSTEM_PROMPT.includes(renderZipRules()));
});

/** The label of the line that lists `zip`, by area; undefined when no line does. */
function labelsFor(zip: string) {
  const [city, county] = renderZipRules().split('Multnomah County residency:');
  const labelIn = (block: string) =>
    block.split('\n').find((line) => line.startsWith('- ') && line.includes(zip))?.split(' (')[0];
  return { city: labelIn(city), county: labelIn(county) };
}

const YES = '- "yes"';
const MOSTLY_INSIDE = '- "unknown", mostly inside';
const MOSTLY_OUTSIDE = '- "unknown", mostly outside';
const labelCases: [string, string | undefined, string | undefined][] = [
  ['97218', YES, YES],
  ['97030', undefined, YES], // Gresham
  ['97230', MOSTLY_INSIDE, YES], // two thirds Portland
  ['97231', MOSTLY_OUTSIDE, MOSTLY_INSIDE], // 30% Portland, 80% Multnomah
  ['97229', MOSTLY_OUTSIDE, MOSTLY_OUTSIDE], // 10% and 38%
  ['97124', undefined, MOSTLY_OUTSIDE], // Hillsboro, 2% Multnomah
  ['97086', MOSTLY_OUTSIDE, undefined], // Happy Valley, 0.01% Portland
  ['97208', MOSTLY_INSIDE, MOSTLY_INSIDE], // downtown PO boxes
  ['97010', MOSTLY_OUTSIDE, MOSTLY_INSIDE], // Bridal Veil post office
  ['97075', MOSTLY_OUTSIDE, MOSTLY_OUTSIDE], // Beaverton PO boxes
  ['98666', MOSTLY_OUTSIDE, MOSTLY_OUTSIDE], // Vancouver, WA PO boxes
  ['97267', undefined, undefined], // Oak Grove
];
for (const [zip, city, county] of labelCases)
  test(`the ZIP rules label ${zip}`, () => assert.deepEqual(labelsFor(zip), { city, county }));

test('the prompt no longer claims every ZIP is in Multnomah County', () => {
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /All of these ZIPs are also inside Multnomah/);
});
