import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COVERAGE_COPY } from '../copy.js';
import { parseNumber } from '../numberAnswer.js';

const HOURS = { unit: 'hours', min: 0, max: 744 } as const;
const DOLLARS = { unit: 'dollars', min: 0 } as const;
const YEARS = { unit: 'years', min: 0, max: 17 } as const;

const { errors } = COVERAGE_COPY.question;
const NOT_A_NUMBER = { ok: false, error: errors.number };
const UNCLEAR = { ok: false, error: errors.separators };
const NOT_WHOLE = { ok: false, error: errors.whole };

for (const [typed, value] of [
  ['37.5', 37.5],
  ['.5', 0.5],
  ['580.', 580],
  ['1200', 1200],
  ['1,200', 1200],
  ['$1,200.50', 1200.5],
  ['1,234,567', 1234567],
  [' 1 200 ', 1200],
  ['0', 0],
] as const) {
  test(`number: "${typed}" is read as ${value}`, () => {
    assert.deepEqual(parseNumber(DOLLARS, typed), { ok: true, value });
  });
}

// A comma or point used the other way round would be read as a number ten to a thousand times off.
for (const typed of ['37,5', '580,50', '0,580', '12,34,567', '1,2000', '1.200', '2.000', '1.234,50', ',5']) {
  test(`number: "${typed}" is an error that shows how to write it, not a guess`, () => {
    assert.deepEqual(parseNumber(DOLLARS, typed), UNCLEAR);
  });
}

for (const typed of ['', 'forty', '-5']) {
  test(`number: "${typed}" is not a number`, () => {
    assert.deepEqual(parseNumber(DOLLARS, typed), NOT_A_NUMBER);
  });
}

test('number: a decimal comma never turns too few hours into enough', () => {
  assert.deepEqual(parseNumber(HOURS, '37,5'), UNCLEAR);
});

test('number: an age with a decimal comma is not read as an older child', () => {
  assert.deepEqual(parseNumber(YEARS, '1,5'), NOT_WHOLE);
  assert.deepEqual(parseNumber(YEARS, '1.5'), NOT_WHOLE);
});

test('number: a number out of range names the range', () => {
  assert.deepEqual(parseNumber(HOURS, '745'), { ok: false, error: 'Type a number from 0 to 744.' });
});
