import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  countText,
  fillTemplate,
  mergeTranslatedChrome,
  templateSegments,
} from '../chromeText';
import { CHROME_EN, type Chrome } from '../i18n';
import { categoryLabel, jurisdictionLabel } from '../programLabels';
import { PROGRAMS } from '../programs';

test('fillTemplate replaces every named placeholder', () => {
  assert.equal(
    fillTemplate('Showing {shown} of {total}', { shown: 3, total: 21 }),
    'Showing 3 of 21'
  );
});

test('fillTemplate leaves a placeholder it has no value for', () => {
  assert.equal(fillTemplate('Expand {name}', {}), 'Expand {name}');
});

test('countText uses the singular string for exactly one', () => {
  assert.equal(countText(1, '1 program', '{count} programs'), '1 program');
});

test('countText fills the template for zero and for many', () => {
  assert.equal(countText(0, '1 program', '{count} programs'), '0 programs');
  assert.equal(countText(21, '1 program', '{count} programs'), '21 programs');
});

test('templateSegments splits a template into text and slots, in order', () => {
  assert.deepEqual(templateSegments('across {programs}, including {gems}.'), [
    { kind: 'text', value: 'across ' },
    { kind: 'slot', value: 'programs' },
    { kind: 'text', value: ', including ' },
    { kind: 'slot', value: 'gems' },
    { kind: 'text', value: '.' },
  ]);
});

test('every Chrome template has a placeholder to fill', () => {
  const templates = Object.entries(CHROME_EN).filter(([key]) => key.endsWith('Template'));

  assert.ok(templates.length > 0);
  for (const [key, value] of templates) {
    assert.match(value, /\{\w+\}/, `${key} has no placeholder`);
  }
});

test('every program category and jurisdiction has an English label', () => {
  for (const p of PROGRAMS) {
    assert.ok(categoryLabel(p.category), `${p.id}: ${p.category}`);
    assert.ok(jurisdictionLabel(p.jurisdiction), `${p.id}: ${p.jurisdiction}`);
  }
});

test('category and jurisdiction labels come from the bundle they are given', () => {
  const translated: Chrome = {
    ...CHROME_EN,
    categoryHousing: 'Vivienda',
    jurisdictionPortland: 'Ciudad de Portland',
  };

  assert.equal(categoryLabel('housing', translated), 'Vivienda');
  assert.equal(jurisdictionLabel('portland', translated), 'Ciudad de Portland');
});

test('a card and a filter chip name a jurisdiction the same way', () => {
  assert.equal(jurisdictionLabel('oregon'), 'Oregon');
  assert.equal(jurisdictionLabel('multnomah'), 'Multnomah County');
});

test('the likely range is named as CONTEXT.md names it', () => {
  assert.match(CHROME_EN.likelyRangeTemplate, /^Likely range /);
});

test('one eligible program is counted in the singular', () => {
  assert.equal(CHROME_EN.programsCountSingular, '1 program you qualify for');
});

test('mergeTranslatedChrome keeps a translation whose placeholders match', () => {
  const merged = mergeTranslatedChrome(
    { greeting: 'Showing {shown} of {total}' },
    { greeting: 'De {total}, {shown} visibles' }
  );

  assert.equal(merged.greeting, 'De {total}, {shown} visibles');
});

test('mergeTranslatedChrome falls back to English when a placeholder was renamed', () => {
  const merged = mergeTranslatedChrome(
    { summary: 'across {programs}' },
    { summary: 'en {programas}' }
  );

  assert.equal(merged.summary, 'across {programs}');
});

test('mergeTranslatedChrome falls back to English for a missing or non-string value', () => {
  const merged = mergeTranslatedChrome(
    { title: 'Your household', print: 'Print' },
    { print: 7 }
  );

  assert.deepEqual(merged, { title: 'Your household', print: 'Print' });
});
