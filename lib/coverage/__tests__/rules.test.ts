import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROOF_ORDER } from '../evaluate.js';
import { ALL_THRESHOLDS, OHP_LIMITS, OREGON_COUNTIES, SNAP_LIMITS, UNCONFIRMED_FACTS, monthlyAverage, weeklyAverage } from '../facts.js';
import { RULES, RULE_IDS, isRuleId } from '../rules.js';
import { COVERAGE_STRINGS_EN, fill } from '../strings.js';

const SOURCE_URLS = {
  '42 U.S.C. 1396a':
    'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section1396a&num=0&edition=prelim',
  '7 U.S.C. 2015':
    'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title7-section2015&num=0&edition=prelim',
  '7 CFR 273.24': 'https://www.ecfr.gov/current/title-7/section-273.24',
};

test('rules: every rule has a quote, a citation, a source URL and a label', () => {
  assert.ok(RULE_IDS.length > 40);
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    assert.equal(rule.id, id);
    assert.ok(rule.quote.trim().length > 20, `${id} quote`);
    assert.ok(rule.citation.trim().length > 5, `${id} citation`);
    assert.match(rule.url, /^https:\/\/(uscode\.house\.gov|www\.ecfr\.gov)\//, `${id} url`);
    assert.ok(rule.label.trim().length > 0, `${id} label`);
    assert.ok(id.startsWith(`${rule.program}.`), `${id} program prefix`);
  }
});

test('rules: nothing is marked verified or checked before the verification pass', () => {
  for (const id of RULE_IDS) {
    assert.equal(RULES[id].verified, false, id);
    assert.equal(RULES[id].lastChecked, null, id);
  }
});

test('rules: a citation to one of the three named sources uses its official URL', () => {
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    for (const [source, url] of Object.entries(SOURCE_URLS)) {
      if (rule.citation.startsWith(source)) assert.equal(rule.url, url, id);
    }
  }
});

test('rules: every not-final rule carries a note, and only not-final rules do', () => {
  const notFinal = RULE_IDS.filter((id) => RULES[id].status === 'not_final');
  assert.deepEqual([...notFinal].sort(), Object.keys(COVERAGE_STRINGS_EN.ruleNotes).sort());
  for (const id of RULE_IDS) {
    assert.equal(typeof RULES[id].note === 'string', RULES[id].status === 'not_final', id);
  }
});

test('rules: the open Oregon questions are not final', () => {
  for (const id of [
    'ohp.hardship.optional',
    'ohp.timing.oregon_start',
    'ohp.timing.lookback',
    'snap.timing.area_waiver',
  ] as const) {
    assert.equal(RULES[id].status, 'not_final', id);
  }
});

test('rules: isRuleId accepts table ids only', () => {
  assert.equal(isRuleId('ohp.activity.work'), true);
  assert.equal(isRuleId('ohp.activity.nope'), false);
  assert.equal(isRuleId('toString'), false);
});

test('facts: every threshold names a rule in the table', () => {
  assert.ok(ALL_THRESHOLDS.length > 20);
  for (const threshold of ALL_THRESHOLDS) assert.ok(isRuleId(threshold.ruleId), threshold.ruleId);
});

test('facts: thresholds match the working draft of the law', () => {
  assert.equal(OHP_LIMITS.minAge.value, 19);
  assert.equal(OHP_LIMITS.maxAge.value, 64);
  assert.equal(OHP_LIMITS.childMaxAge.value, 13);
  assert.equal(OHP_LIMITS.monthlyHours.value, 80);
  assert.equal(OHP_LIMITS.monthlyIncome.value, 580);
  assert.equal(OHP_LIMITS.noticeDays.value, 30);
  assert.equal(SNAP_LIMITS.minAge.value, 18);
  assert.equal(SNAP_LIMITS.maxAge.value, 64);
  assert.equal(SNAP_LIMITS.childUnderAge.value, 14);
  assert.equal(SNAP_LIMITS.youngChildUnderAge.value, 6);
  assert.equal(SNAP_LIMITS.monthlyHours.value, 80);
  assert.equal(SNAP_LIMITS.exemptWeeklyEarnings.value, 217.5);
  assert.equal(SNAP_LIMITS.limitMonths.value, 3);
  assert.equal(SNAP_LIMITS.windowMonths.value, 36);
});

test('facts: the weekly and monthly averages convert exactly at the SNAP pay line', () => {
  assert.equal(monthlyAverage(217.5), 942.5);
  assert.equal(weeklyAverage(942.5), 217.5);
  assert.equal(weeklyAverage(130), 30);
});

test('facts: every unconfirmed fact is unknown, not final, and tied to a not-final rule', () => {
  for (const [name, fact] of Object.entries(UNCONFIRMED_FACTS)) {
    assert.equal(fact.status, 'not_final', name);
    assert.equal(RULES[fact.ruleId as keyof typeof RULES].status, 'not_final', name);
    assert.ok(fact.value === null || Object.keys(fact.value as object).length === 0, name);
  }
});

test('facts: Oregon has 36 counties, statewide', () => {
  assert.equal(OREGON_COUNTIES.length, 36);
  assert.equal(new Set(OREGON_COUNTIES).size, 36);
  for (const county of ['Multnomah', 'Malheur', 'Curry', 'Wallowa'] as const) {
    assert.ok(OREGON_COUNTIES.includes(county));
  }
});

test('strings: the proof order ranks every ground exactly once', () => {
  const keys = [...Object.keys(COVERAGE_STRINGS_EN.grounds.ohp), ...Object.keys(COVERAGE_STRINGS_EN.grounds.snap)];
  assert.deepEqual([...PROOF_ORDER].sort(), keys.sort());
});

function everyString(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => everyString(child, `${path}/${key}`));
  }
  return [];
}

test('strings: plain words, short sentences, no agency jargon', () => {
  const jargon = /\b(ABAWD|able-bodied|community engagement|applicable individual|specified excluded|noncompliance|redetermination)\b/i;
  for (const [path, text] of everyString(COVERAGE_STRINGS_EN)) {
    assert.doesNotMatch(text, jargon, path);
    for (const sentence of text.split(/(?<=[.?!])\s+/)) {
      assert.ok(sentence.split(/\s+/).length <= 28, `${path}: "${sentence}"`);
    }
  }
});

test('strings: outcomes are worded as appearances, never as decisions', () => {
  const { headlines, grounds } = COVERAGE_STRINGS_EN;
  for (const text of [...Object.values(headlines.ohp), ...Object.values(headlines.snap)]) {
    assert.match(text, /appear|cannot tell/);
  }
  for (const [path, text] of everyString(grounds)) {
    if (path.endsWith('/text')) assert.match(text, /appears|may|count as met/, path);
    assert.doesNotMatch(text, /you are exempt\.|you qualify/i, path);
  }
});

test('fill: replaces named values and leaves unknown names as written', () => {
  assert.equal(fill('{a} of {b}', { a: 1, b: 'two' }), '1 of two');
  assert.equal(fill('{a} and {missing}', { a: 'x' }), 'x and {missing}');
});
