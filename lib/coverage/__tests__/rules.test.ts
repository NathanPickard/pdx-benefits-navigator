import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROOF_ORDER } from '../evaluate.js';
import type { UnconfirmedFact } from '../facts.js';
import {
  ALL_THRESHOLDS,
  OHP_LIMITS,
  OREGON_COUNTIES,
  OREGON_DETAILS,
  OREGON_WORDING,
  SNAP_LIMITS,
  UNCONFIRMED_FACTS,
  monthlyAverage,
  weeklyAverage,
} from '../facts.js';
import { RULES, RULE_IDS, isRuleId } from '../rules.js';
import { COVERAGE_STRINGS_EN, fill } from '../strings.js';

const SOURCE_URLS = {
  '42 U.S.C. 1396a': 'https://uscode.house.gov/us/usc/t42/s1396a/',
  '7 U.S.C. 2015': 'https://uscode.house.gov/us/usc/t7/s2015/',
  '7 CFR 273.24': 'https://www.ecfr.gov/current/title-7/section-273.24',
  'Pub. L. 119-21': 'https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm',
};

test('rules: every rule has a quote, a citation, a source URL and a label', () => {
  assert.ok(RULE_IDS.length > 40);
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    assert.equal(rule.id, id);
    assert.ok(rule.quote.trim().length > 20, `${id} quote`);
    assert.ok(rule.citation.trim().length > 5, `${id} citation`);
    assert.match(rule.url, /^https:\/\/(uscode\.house\.gov|www\.ecfr\.gov|www\.govinfo\.gov|www\.oregon\.gov)\//, `${id} url`);
    assert.ok(rule.label.trim().length > 0, `${id} label`);
    assert.ok(id.startsWith(`${rule.program}.`), `${id} program prefix`);
  }
});

test('rules: a quote is short enough to read, and marks what it leaves out', () => {
  for (const id of RULE_IDS) {
    const words = RULES[id].quote.split(/\s+/).filter((word) => word !== '\u2026').length;
    assert.ok(words <= 70, `${id}: ${words} words`);
    assert.doesNotMatch(RULES[id].quote, /\.\.\./, id);
  }
});

test('rules: a quote sits at the address the rule gives', () => {
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    const fromStatute = !/^https:\/\/www\.ecfr\.gov\//.test(rule.url);
    for (const [source, url] of Object.entries(SOURCE_URLS)) {
      // A citation names the statute first, then the regulation; the URL is where the quote is.
      if (rule.citation.startsWith(source) && (fromStatute || source.includes('CFR'))) assert.equal(rule.url, url, id);
    }
    if (/^https:\/\/www\.ecfr\.gov\//.test(rule.url)) {
      const section = /section-([\d.]+)$/.exec(rule.url)?.[1];
      assert.ok(section && rule.citation.includes(section), `${id} cites the section it quotes`);
    }
  }
});

test('rules: the one rule read from an Oregon page says so and is not final', () => {
  const oregon = RULE_IDS.filter((id) => RULES[id].url.startsWith('https://www.oregon.gov/'));
  assert.deepEqual(oregon, ['snap.activity.oregon_earnings']);
  assert.equal(RULES['snap.activity.oregon_earnings'].status, 'not_final');
  assert.match(RULES['snap.activity.oregon_earnings'].citation, /not in 7 U\.S\.C\. 2015/);
});

test('rules: every not-final rule carries a note, and only not-final rules do', () => {
  const notFinal = RULE_IDS.filter((id) => RULES[id].status === 'not_final');
  assert.deepEqual([...notFinal].sort(), Object.keys(COVERAGE_STRINGS_EN.ruleNotes).sort());
  for (const id of RULE_IDS) {
    assert.equal(typeof RULES[id].note === 'string', RULES[id].status === 'not_final', id);
  }
});

test('rules: what Oregon has settled is final, and what it has not is not', () => {
  for (const id of [
    'ohp.hardship.optional',
    'ohp.timing.oregon_start',
    'ohp.timing.lookback',
    'snap.activity.combination',
    'snap.activity.unpaid_work',
  ] as const) {
    assert.equal(RULES[id].status, 'final', id);
  }
  for (const id of ['ohp.timing.six_month_renewal', 'snap.timing.area_waiver', 'snap.activity.oregon_earnings'] as const) {
    assert.equal(RULES[id].status, 'not_final', id);
  }
});

test('rules: corrected citations stay corrected', () => {
  assert.match(RULES['ohp.consequence.marketplace'].citation, /^42 U\.S\.C\. 1396a\(xx\)\(7\)\(B\)/);
  assert.match(RULES['ohp.timing.six_month_renewal'].citation, /1396a\(e\)\(14\)\(L\)/);
  assert.match(RULES['ohp.timing.six_month_renewal'].quote, /first day of the first quarter that begins after December 31, 2026/);
  assert.match(RULES['ohp.timing.federal_start'].citation, /^42 U\.S\.C\. 1396a\(xx\)\(1\)/);
  assert.match(RULES['snap.reporting.good_cause'].citation, /273\.24\(b\)\(2\)/);
  assert.match(RULES['ohp.reporting.notice_30_days'].quote, /received by the individual/);
  assert.match(RULES['ohp.exempt.medically_frail'].quote, /significantly impairs/);
  assert.match(RULES['ohp.activity.income'].quote, /MAGI-based household/);
});

test('rules: the texts behind the foster youth, postpartum and SNAP grounds are in the table', () => {
  const group = RULES['ohp.exempt.former_foster_youth_group'];
  assert.match(group.citation, /^42 U\.S\.C\. 1396a\(a\)\(10\)\(A\)\(i\)\(IX\); 42 CFR 435\.554\(c\)\(1\)/);
  assert.match(group.quote, /are under 26 years of age;/);
  assert.match(group.quote, /in foster care under the responsibility of a State on the date of attaining 18 years of age/);
  assert.match(group.quote, /enrolled in a State plan under this subchapter .* while in such foster care/);

  const postpartum = RULES['ohp.exempt.postpartum'];
  assert.match(postpartum.citation, /1396a\(e\)\(16\)\(A\) and \(e\)\(5\); 42 CFR 435\.554\(c\)\(10\)/);
  assert.match(postpartum.quote, /while pregnant, is eligible for and has received medical assistance/);

  const reading = RULES['ohp.exempt.snap_work_rule_reading'];
  assert.match(reading.citation, /^91 FR 33348, 33377/);
  assert.equal(reading.url, 'https://www.govinfo.gov/content/pkg/FR-2026-06-03/pdf/2026-11094.pdf');
  assert.match(reading.quote, /the State does not need to confirm that the individual is in fact compliant with SNAP work requirements/);

  for (const rule of [group, postpartum, reading]) {
    assert.equal(rule.status, 'final', rule.id);
    assert.equal(rule.verified, true, rule.id);
    assert.equal(rule.lastChecked, '2026-12-29', rule.id);
    assert.equal(rule.program, 'ohp', rule.id);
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

test('facts: thresholds match the law', () => {
  assert.equal(OHP_LIMITS.minAge.value, 19);
  assert.equal(OHP_LIMITS.maxAge.value, 64);
  assert.equal(OHP_LIMITS.childMaxAge.value, 13);
  assert.equal(OHP_LIMITS.monthlyHours.value, 80);
  assert.equal(OHP_LIMITS.monthlyIncome.value, 580);
  assert.equal(OHP_LIMITS.noticeDays.value, 30);
  assert.equal(OHP_LIMITS.noticeReceivedAfterDays.value, 5);
  assert.equal(OHP_LIMITS.federalStartDate.value, '2027-01-01');
  assert.equal(OHP_LIMITS.goodFaithLatestDate.value, '2028-12-31');
  assert.equal(OHP_LIMITS.releaseLookbackMonths.value, 3);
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

test('facts: every Oregon fact has a value, names its oregon.gov page, and matches its rule', () => {
  for (const [name, fact] of Object.entries(UNCONFIRMED_FACTS) as [string, UnconfirmedFact<unknown>][]) {
    assert.notEqual(fact.value, null, name);
    assert.ok(fact.sources && fact.sources.length > 0, `${name} sources`);
    for (const source of fact.sources ?? []) {
      assert.match(source.url, /^https:\/\/www\.oregon\.gov\//, name);
      assert.ok(source.quote.length > 15, name);
      assert.equal(source.read, '2026-12-28', name);
    }
    // A fact that is not final must point at a rule that is not final, so its caveat is shown.
    if (fact.status === 'not_final') assert.equal(RULES[fact.ruleId].status, 'not_final', name);
  }
});

test('facts: Oregon values as read on 2026-12-28', () => {
  assert.equal(UNCONFIRMED_FACTS.ohpStartDate.value, '2027-01-01');
  assert.equal(UNCONFIRMED_FACTS.ohpNoClosureThrough.value, '2027-06-30');
  assert.equal(UNCONFIRMED_FACTS.ohpAdoptsHardshipMonths.value, true);
  assert.equal(UNCONFIRMED_FACTS.ohpLookbackMonths.value, 1);
  assert.equal(UNCONFIRMED_FACTS.snapAddsWorkAndProgramHours.value, true);
  assert.equal(UNCONFIRMED_FACTS.snapCountsVolunteerHours.value, true);
  assert.equal(UNCONFIRMED_FACTS.snapOregonMonthlyEarnings.status, 'not_final');
});

test('facts: the Oregon monthly figure for 30 hours of minimum wage sits just under the weekly figure', () => {
  const oregon = UNCONFIRMED_FACTS.snapOregonThirtyHourMonthlyPay;
  assert.equal(oregon?.value, 935.25);
  assert.equal(oregon?.status, 'final');
  assert.equal(oregon?.ruleId, SNAP_LIMITS.exemptWeeklyEarnings.ruleId);
  // ODHS multiplies the weekly figure by 4.3; averaged over a year it is 52/12.
  assert.equal(Math.round(SNAP_LIMITS.exemptWeeklyEarnings.value * 4.3 * 100) / 100, 935.25);
  assert.ok(935.25 < monthlyAverage(SNAP_LIMITS.exemptWeeklyEarnings.value));
  assert.match(oregon?.sources?.[0].quote ?? '', /earn \$935\.25 a month before taxes/);
});

test('facts: the county list is dated, and the foster youth page age is one year past the law', () => {
  assert.equal(OREGON_DETAILS.snapExemptThrough, `${OREGON_DETAILS.snapExemptThroughYear}-12-31`);
  assert.equal(OREGON_DETAILS.ohpFosterYouthPageMaxAge, OHP_LIMITS.fosterYouthMaxAge.value + 1);
});

test('facts: every Oregon wording the engine leans on names its oregon.gov page', () => {
  const entries = Object.entries(OREGON_WORDING);
  assert.deepEqual(
    entries.map(([name]) => name).sort(),
    ['ohpFosterYouth', 'ohpPostpartum', 'ohpSnapWorkRule', 'ohpSsiSsdi', 'ohpTanf', 'snapIndianHealth', 'snapTanf', 'snapVeteranRating']
  );
  for (const [name, sources] of entries) {
    assert.ok(sources.length > 0, name);
    for (const source of sources) {
      assert.match(source.url, /^https:\/\/www\.oregon\.gov\//, name);
      assert.ok(source.quote.length > 15, name);
      assert.equal(source.read, '2026-12-28', name);
    }
  }
  assert.match(OREGON_WORDING.ohpSnapWorkRule[0].quote, /if you are exempt from SNAP work rules, you still need to meet OHP/);
  assert.match(OREGON_WORDING.ohpFosterYouth[0].quote, /are now 19\u201326/);
  assert.match(OREGON_WORDING.ohpFosterYouth[1].quote, /age 25 or younger/);
});

test('facts: the SNAP limit is in force in 29 counties; the 7 on the 2026 exempt list are dated, never marked waived', () => {
  const counties = UNCONFIRMED_FACTS.snapCountyTimeLimit.value;
  assert.equal(Object.keys(counties).length, 29);
  assert.ok(Object.values(counties).every((status) => status === 'applies'));
  assert.equal(counties.Multnomah, 'applies');
  assert.deepEqual([...OREGON_DETAILS.snapExemptCounties], ['Crook', 'Gilliam', 'Jefferson', 'Lake', 'Morrow', 'Sherman', 'Wheeler']);
  for (const county of OREGON_DETAILS.snapExemptCounties) assert.equal(counties[county], undefined, county);
  assert.equal(UNCONFIRMED_FACTS.snapCountyTimeLimit.status, 'not_final');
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
  for (const [key, text] of Object.entries(COVERAGE_STRINGS_EN.headlineVariants)) {
    assert.match(text, /appear/, key);
    assert.doesNotMatch(text, /you are exempt|you qualify/i, key);
  }
  // A result that rests on SNAP, or on a dated list, says so in the headline itself.
  assert.match(COVERAGE_STRINGS_EN.headlineVariants.ohp_through_snap, /lasts only while you get SNAP and the SNAP work rule applies to you/);
  assert.match(COVERAGE_STRINGS_EN.headlineVariants.snap_county_through, /through \{date\}\. We cannot tell yet about \{nextYear\}/);
  for (const [path, text] of everyString(grounds)) {
    if (path.endsWith('/text')) assert.match(text, /appears|may|count as met/, path);
    assert.doesNotMatch(text, /you are exempt\.|you qualify/i, path);
  }
});

test('fill: replaces named values and leaves unknown names as written', () => {
  assert.equal(fill('{a} of {b}', { a: 1, b: 'two' }), '1 of two');
  assert.equal(fill('{a} and {missing}', { a: 'x' }), 'x and {missing}');
});
