import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { listQuestions, questionPath } from '../../../lib/coverage/index.js';
import type { CoverageAnswers } from '../../../lib/coverage/index.js';
import { CoverageCheck } from '../CoverageCheck.js';
import { isValidAnswer, restoreState, snapshotState } from '../checkState.js';
import { COVERAGE_COPY } from '../copy.js';

const PARENT: CoverageAnswers = {
  benefits: 'both',
  age: 34,
  county: 'Multnomah',
  pregnancy: 'no',
  medicare: 'no',
  tribal: 'no',
  caresForChild: true,
  youngestChildAge: 5,
};

const ANSWERED = questionPath(PARENT).answered.length;

test('snapshot: holds the answers, the screen and the result flag, and nothing else', () => {
  const snapshot = snapshotState({ started: true, answers: PARENT, index: ANSWERED });

  assert.deepEqual(Object.keys(snapshot).sort(), ['answers', 'resultVisible', 'started', 'step', 'version']);
  assert.deepEqual(snapshot, { version: 1, started: true, answers: PARENT, step: ANSWERED, resultVisible: true });
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), snapshot, 'plain JSON');
});

test('snapshot: the result flag is off on a question, even when every question is answered', () => {
  assert.equal(snapshotState({ started: true, answers: PARENT, index: 2 }).resultVisible, false);
  assert.equal(snapshotState({ started: false, answers: {}, index: 0 }).resultVisible, false);
  assert.equal(snapshotState({ started: true, answers: { benefits: 'both' }, index: 1 }).resultVisible, false);
});

test('snapshot: an answer that is no longer on the path is left out', () => {
  const snapshot = snapshotState({ started: true, answers: { ...PARENT, benefits: 'snap' }, index: 0 });

  assert.equal('medicare' in snapshot.answers, false);
});

test('restore: a snapshot brings back the same screen', () => {
  const atResult = restoreState(JSON.parse(JSON.stringify(snapshotState({ started: true, answers: PARENT, index: ANSWERED }))));
  const atQuestion3 = restoreState(snapshotState({ started: true, answers: PARENT, index: 2 }));
  const midway = restoreState(snapshotState({ started: true, answers: { benefits: 'both', age: 34 }, index: 2 }));

  assert.deepEqual(atResult, { started: true, answers: PARENT, cursor: null });
  assert.deepEqual(atQuestion3, { started: true, answers: PARENT, cursor: 2 });
  assert.deepEqual(midway, { started: true, answers: { benefits: 'both', age: 34 }, cursor: null });
});

test('restore: reading stops at the first answer that is missing or not possible', () => {
  const badAge = restoreState({ version: 1, started: true, answers: { ...PARENT, age: 'thirty' }, step: 8, resultVisible: true });
  const badCounty = restoreState({ version: 1, started: true, answers: { ...PARENT, county: 'Narnia' }, step: 8, resultVisible: true });

  assert.deepEqual(badAge, { started: true, answers: { benefits: 'both' }, cursor: null });
  assert.deepEqual(badCounty?.answers, { benefits: 'both', age: 34 });
});

test('restore: anything else a host kept is ignored, so letter details cannot come back in', () => {
  const restored = restoreState({
    version: 1,
    started: true,
    answers: { ...PARENT, name: 'Maria Ortega' },
    person: { name: 'Maria Ortega', address: '12 Main St' },
    step: ANSWERED,
    resultVisible: true,
  });

  assert.deepEqual(restored, { started: true, answers: PARENT, cursor: null });
  assert.doesNotMatch(JSON.stringify(restored), /Maria|Main St/);
});

test('restore: nothing to restore from no value, another version or a wrong shape', () => {
  for (const value of [undefined, null, 'x', 3, [], {}, { version: 2, answers: {} }, { version: 1, answers: [] }]) {
    assert.equal(restoreState(value), null);
  }
});

test('answers: each kind of question accepts only what its screen can give', () => {
  const byId = Object.fromEntries(listQuestions().map((question) => [question.id, question]));

  assert.equal(isValidAnswer(byId.caresForChild, true), true);
  assert.equal(isValidAnswer(byId.caresForChild, 'yes'), false);
  assert.equal(isValidAnswer(byId.age, 34), true);
  assert.equal(isValidAnswer(byId.age, 34.5), false);
  assert.equal(isValidAnswer(byId.age, -1), false);
  assert.equal(isValidAnswer(byId.age, 500), false);
  assert.equal(isValidAnswer(byId.workHours, 12.5), true);
  assert.equal(isValidAnswer(byId.workHours, Number.NaN), false);
  assert.equal(isValidAnswer(byId.health, []), true);
  assert.equal(isValidAnswer(byId.health, ['ssi_ssdi']), true);
  assert.equal(isValidAnswer(byId.health, ['ssi_ssdi', 'ssi_ssdi']), false);
  assert.equal(isValidAnswer(byId.health, ['made_up']), false);
  assert.equal(isValidAnswer(byId.benefits, 'both'), true);
  assert.equal(isValidAnswer(byId.benefits, 'neither'), false);
});

// ──── the component ────

test('component: with no props it opens on the first screen', () => {
  const html = renderToStaticMarkup(createElement(CoverageCheck));

  assert.ok(html.includes(COVERAGE_COPY.intro.title));
  assert.ok(!html.includes(COVERAGE_COPY.result.title));
});

test('component: a snapshot at the result opens on the result, with empty paper details', () => {
  const initialState = snapshotState({ started: true, answers: PARENT, index: ANSWERED });

  const html = renderToStaticMarkup(createElement(CoverageCheck, { initialState }));

  assert.ok(html.includes(COVERAGE_COPY.result.title));
  assert.ok(html.includes(COVERAGE_COPY.standingLine));
  assert.match(html, /<input[^>]*autoComplete="name"[^>]*value=""|<input[^>]*value=""[^>]*autoComplete="name"/i);
});

test('component: a snapshot on a question opens on that question, with its answer filled in', () => {
  const initialState = snapshotState({ started: true, answers: PARENT, index: 1 });

  const html = renderToStaticMarkup(createElement(CoverageCheck, { initialState }));

  assert.ok(html.includes('How old are you?'));
  assert.match(html, /value="34"/);
});

// ──── the site keeps nothing ────

test('site: the page mounts the check with no state hook, and no coverage screen touches browser storage', () => {
  const page = readFileSync(new URL('../../../app/keep-coverage/page.tsx', import.meta.url), 'utf8');
  const shell = readFileSync(new URL('../CoverageCheckPage.tsx', import.meta.url), 'utf8');
  assert.match(page, /<CoverageCheckPageFromAddress\s*\/>/);
  assert.match(page, /fallback=\{<CoverageCheckPage\s*\/>\}/);
  // The language is the only thing the site hands the check, and the only thing it writes to the address.
  assert.match(shell, /<CoverageCheck language=\{language\} onLanguageChange=\{onLanguageChange\} \/>/);
  assert.doesNotMatch(page + shell, /initialState|onStateChange/);
  assert.deepEqual(shell.match(/history\.\w+\([^\n]*/g), [
    "history.replaceState(null, '', withLanguage(pathname, search, hash, next));",
  ]);

  for (const file of [
    'CoverageCheck.tsx',
    'CoverageCheckPage.tsx',
    'BundleContext.tsx',
    'QuestionScreen.tsx',
    'ResultsScreen.tsx',
    'Papers.tsx',
    'RuleDetails.tsx',
    'bundles.ts',
    'language.ts',
    'checkState.ts',
    'resultLayout.ts',
    'documentInputs.ts',
  ]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\(|sendBeacon/, file);
  }
});
