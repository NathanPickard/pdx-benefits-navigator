import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OREGON_WORDING, UNCONFIRMED_FACTS } from '../facts.js';
import { RULES, RULE_IDS } from '../rules.js';
import { comparable, containsInOrder, quotePieces } from '../../../scripts/coverage/check-quotes.js';
import { plainText } from '../../../scripts/lib/pageText.js';

/** The official sites a rule may point to. */
const OFFICIAL_HOSTS = [
  'uscode.house.gov',
  'www.govinfo.gov',
  'www.ecfr.gov',
  'www.federalregister.gov',
  'www.medicaid.gov',
  'www.oregon.gov',
];

const DEAD_ADDRESS = /view\.xhtml\?req=granuleid/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const verified = RULE_IDS.filter((id) => RULES[id].verified);

test('sources: the verification pass covered the whole table', () => {
  assert.equal(verified.length, RULE_IDS.length);
});

test('sources: every verified rule carries the date it was checked', () => {
  for (const id of RULE_IDS) {
    const rule = RULES[id];
    assert.equal(rule.verified, rule.lastChecked !== null, id);
    if (!rule.verified) continue;
    assert.match(rule.lastChecked ?? '', ISO_DATE, id);
    assert.ok(!Number.isNaN(Date.parse(`${rule.lastChecked}T00:00:00Z`)), id);
  }
});

test('sources: every verified rule points to a page on an official site, over https', () => {
  for (const id of verified) {
    const url = new URL(RULES[id].url);
    assert.equal(url.protocol, 'https:', id);
    assert.ok(OFFICIAL_HOSTS.includes(url.hostname), `${id}: ${url.hostname}`);
  }
});

test('sources: no rule or Oregon fact uses the US Code address that stopped working', () => {
  for (const id of RULE_IDS) assert.doesNotMatch(RULES[id].url, DEAD_ADDRESS, id);
  for (const [name, fact] of Object.entries(UNCONFIRMED_FACTS)) {
    for (const source of fact.sources ?? []) assert.doesNotMatch(source.url, DEAD_ADDRESS, name);
  }
  for (const [name, sources] of Object.entries(OREGON_WORDING)) {
    for (const source of sources) assert.doesNotMatch(source.url, DEAD_ADDRESS, name);
  }
});

test('sources: US Code rules use the address of the section they cite', () => {
  for (const id of verified) {
    const { url, citation } = RULES[id];
    if (url.startsWith('https://uscode.house.gov/')) {
      assert.match(url, /^https:\/\/uscode\.house\.gov\/us\/usc\/t(42\/s1396a|7\/s2015)\/$/, id);
      assert.ok(citation.includes(url.includes('t42') ? '42 U.S.C. 1396a' : '7 U.S.C. 2015'), id);
    }
  }
});

test('quote check: tags, entities, line breaks and invisible marks do not hide a match', () => {
  const page = comparable(
    plainText('<p>is a member of a house&shy;hold that <i>receives</i>\n benefits&#8212;and is &ldquo;not exempt&rdquo;</p>')
  );

  assert.ok(containsInOrder(page, quotePieces('a member of a household that receives benefits\u2014and is \u201Cnot exempt\u201D')));
  assert.ok(containsInOrder(page, quotePieces('is a member \u2026 not exempt')));
});

test('quote check: a changed word, or pieces out of order, do not match', () => {
  const page = comparable(plainText('<p>works not less than 80 hours in a month</p>'));

  assert.equal(containsInOrder(page, quotePieces('works not less than 20 hours')), false);
  assert.equal(containsInOrder(page, quotePieces('in a month \u2026 works not less')), false);
  assert.equal(containsInOrder(page, quotePieces(' \u2026 ')), false);
});
