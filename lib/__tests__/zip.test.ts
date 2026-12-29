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

test('the ZIP rules list each ZIP under its residency', () => {
  const [city, county] = renderZipRules().split('Multnomah County residency:');
  const line = (block: string, label: string) =>
    block.split('\n').find((l) => l.startsWith(`- ${label}`)) ?? '';

  assert.match(line(city, '"yes"'), /97218/);
  assert.match(line(city, '"unknown" (split'), /97230/);
  assert.match(line(city, '"unknown" (mailing'), /97208/);
  assert.match(line(county, '"yes"'), /97030/);
  assert.match(line(county, '"unknown" (split'), /97229/);
  assert.doesNotMatch(city + county, /97267/);
});

test('the prompt no longer claims every ZIP is in Multnomah County', () => {
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /All of these ZIPs are also inside Multnomah/);
});
