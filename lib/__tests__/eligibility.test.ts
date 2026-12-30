import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ELIGIBILITY_SYSTEM_PROMPT,
  assertAllProgramsCovered,
  deriveEligibility,
  recomputeTotals,
} from '../eligibility.js';
import { officialRange } from '../benefitSchedule.js';
import type { AnalysisOutput, MatchResult, Program } from '../../types/program.js';
import programs from '../../data/programs.json';

const mk = (over: Partial<MatchResult>): MatchResult => ({
  program_id: 'x',
  eligible: true,
  confidence: 'high',
  estimated_annual_value: 100,
  reasoning: '',
  next_steps: [],
  required_documents: [],
  ...over,
});

const wrap = (matches: MatchResult[]): AnalysisOutput => ({
  matches,
  total_estimated_annual_value: 0,
  federal_only_value: 0,
  pdx_specific_value: 0,
  priority_application_order: [],
  warnings: [],
});

// ──── deriveEligibility ────

test('deriveEligibility: a met=no requirement makes ineligible and zeroes value', () => {
  const out = deriveEligibility(
    wrap([mk({ requirements: [{ key: 'income', met: 'no', detail: 'Over income limit' }] })]),
  );
  assert.equal(out.matches[0].eligible, false);
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

test('deriveEligibility: unknown does NOT exclude (stays eligible)', () => {
  const out = deriveEligibility(
    wrap([mk({ requirements: [{ key: 'income', met: 'unknown', detail: 'Income not captured' }] })]),
  );
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, 100);
});

test('deriveEligibility: all yes stays eligible', () => {
  const out = deriveEligibility(
    wrap([mk({ requirements: [{ key: 'income', met: 'yes', detail: 'Income within limit' }] })]),
  );
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, 100);
});

test('deriveEligibility: NO requirements array → match untouched (demo-compat passthrough)', () => {
  // Matches without a requirements array (pre-rebake demo fixtures) must pass through unchanged.
  const input = wrap([mk({ eligible: true, estimated_annual_value: 250 })]);
  // No 'requirements' key at all
  delete (input.matches[0] as unknown as Record<string, unknown>).requirements;
  const out = deriveEligibility(input);
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, 250);
});

test('deriveEligibility: empty requirements array → match untouched', () => {
  // An explicitly empty requirements array also passes through (no reqs = nothing fails).
  const out = deriveEligibility(
    wrap([mk({ requirements: [] })]),
  );
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, 100);
});

test('deriveEligibility: does not mutate the input', () => {
  const input = wrap([mk({ requirements: [{ key: 'income', met: 'no', detail: 'Fails' }] })]);
  deriveEligibility(input);
  // Original object must be untouched
  assert.equal(input.matches[0].eligible, true);
  assert.equal(input.matches[0].estimated_annual_value, 100);
});

test('deriveEligibility: multiple requirements — any no makes ineligible', () => {
  const out = deriveEligibility(
    wrap([
      mk({
        requirements: [
          { key: 'income', met: 'yes', detail: 'Income ok' },
          { key: 'residency', met: 'no', detail: 'Not in Oregon' },
          { key: 'citizenship', met: 'unknown', detail: 'Unknown citizenship' },
        ],
      }),
    ]),
  );
  assert.equal(out.matches[0].eligible, false);
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

// ──── recomputeTotals ────

test('recomputeTotals: sums only eligible values', () => {
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'snap', eligible: true, estimated_annual_value: 100 }),
      mk({ program_id: 'x', eligible: false, estimated_annual_value: 999 }),
    ]),
  );
  assert.equal(out.total_estimated_annual_value, 100);
});

test('recomputeTotals: federal programs (wic, lifeline, school-meals) → federal_only_value', () => {
  // 'wic' and 'lifeline' are both federal jurisdiction programs in programs.json
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'wic', eligible: true, estimated_annual_value: 500 }),
      mk({ program_id: 'lifeline', eligible: true, estimated_annual_value: 300 }),
    ]),
  );
  assert.equal(out.federal_only_value, 800);
  assert.equal(out.pdx_specific_value, 0);
  assert.equal(out.total_estimated_annual_value, 800);
});

test('recomputeTotals: oregon programs (snap, ohp) → federal_only_value bucket', () => {
  // 'snap' and 'ohp' are oregon jurisdiction — they go into federal_only_value
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'snap', eligible: true, estimated_annual_value: 200 }),
      mk({ program_id: 'ohp', eligible: true, estimated_annual_value: 400 }),
    ]),
  );
  assert.equal(out.federal_only_value, 600);
  assert.equal(out.pdx_specific_value, 0);
});

test('recomputeTotals: portland programs → pdx_specific_value bucket', () => {
  // 'pdx-renter-relocation' and 'pdx-water-fa' are portland jurisdiction
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'pdx-renter-relocation', eligible: true, estimated_annual_value: 1000 }),
      mk({ program_id: 'pdx-water-fa', eligible: true, estimated_annual_value: 200 }),
    ]),
  );
  assert.equal(out.pdx_specific_value, 1200);
  assert.equal(out.federal_only_value, 0);
});

test('recomputeTotals: multnomah programs → pdx_specific_value bucket', () => {
  // 'multco-eviction-prev' and 'sun-service-system' are multnomah jurisdiction
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'multco-eviction-prev', eligible: true, estimated_annual_value: 750 }),
      mk({ program_id: 'sun-service-system', eligible: true, estimated_annual_value: 250 }),
    ]),
  );
  assert.equal(out.pdx_specific_value, 1000);
  assert.equal(out.federal_only_value, 0);
});

test('recomputeTotals: mixed jurisdictions bucket correctly', () => {
  const out = recomputeTotals(
    wrap([
      mk({ program_id: 'snap', eligible: true, estimated_annual_value: 100 }),         // oregon → federal_only_value
      mk({ program_id: 'wic', eligible: true, estimated_annual_value: 200 }),          // federal → federal_only_value
      mk({ program_id: 'pdx-water-fa', eligible: true, estimated_annual_value: 300 }), // portland → pdx_specific_value
      mk({ program_id: 'advsd', eligible: true, estimated_annual_value: 400 }),        // multnomah → pdx_specific_value
    ]),
  );
  assert.equal(out.total_estimated_annual_value, 1000);
  assert.equal(out.federal_only_value, 300);
  assert.equal(out.pdx_specific_value, 700);
});

test('recomputeTotals: unknown program_id goes into neither bucket', () => {
  const out = recomputeTotals(
    wrap([mk({ program_id: 'unknown-program-xyz', eligible: true, estimated_annual_value: 100 })]),
  );
  assert.equal(out.total_estimated_annual_value, 100);
  assert.equal(out.federal_only_value, 0);
  assert.equal(out.pdx_specific_value, 0);
});

// ──── deriveEligibility: zero-value guard ────

const allMet = [{ key: 'income' as const, met: 'yes' as const, detail: 'Within limit' }];

test('deriveEligibility: eligible at $0 falls back to the published median', () => {
  const out = deriveEligibility(
    wrap([mk({ program_id: 'erdc', estimated_annual_value: 0, requirements: allMet })]),
  );
  // Derived, not hardcoded: a data refresh that moves ERDC's median must not
  // fail this test.
  const erdc = (programs as Program[]).find((p) => p.id === 'erdc');
  assert.ok(erdc, 'erdc must exist in programs.json');
  assert.ok(erdc.estimated_annual_value.min > 0, 'fixture assumes a range above $0');
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, erdc.estimated_annual_value.median);
});

test('deriveEligibility: keeps $0 when the published range starts at $0', () => {
  const out = deriveEligibility(
    wrap([mk({ program_id: 'advsd', estimated_annual_value: 0, requirements: allMet })]),
  );
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

test('deriveEligibility: ineligible stays $0 (no median fallback)', () => {
  const out = deriveEligibility(
    wrap([
      mk({
        program_id: 'erdc',
        estimated_annual_value: 0,
        requirements: [{ key: 'income', met: 'no', detail: 'Over limit' }],
      }),
    ]),
  );
  assert.equal(out.matches[0].eligible, false);
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

test('deriveEligibility: a nonzero model estimate is kept as-is', () => {
  const out = deriveEligibility(
    wrap([mk({ program_id: 'erdc', estimated_annual_value: 9000, requirements: allMet })]),
  );
  assert.equal(out.matches[0].estimated_annual_value, 9000);
});

test('deriveEligibility: unknown program id at $0 stays $0', () => {
  const out = deriveEligibility(
    wrap([mk({ program_id: 'not-a-program', estimated_annual_value: 0, requirements: allMet })]),
  );
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

// ──── deriveEligibility: official-range clamp (hard rule #2) ────

function programById(id: string): Program {
  const program = (programs as Program[]).find((p) => p.id === id);
  assert.ok(program, `${id} must exist in programs.json`);
  return program;
}

const deriveOne = (over: Partial<MatchResult>) =>
  deriveEligibility(wrap([mk({ requirements: allMet, ...over })])).matches[0];

test('deriveEligibility: an eligible estimate above the official range is clamped to the max', () => {
  const [, max] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: max * 2 });
  assert.equal(out.estimated_annual_value, max);
});

test('deriveEligibility: an eligible estimate below the official range is raised to the min', () => {
  const [min] = officialRange(programById('ohp'));
  assert.ok(min > 1, 'test needs an OHP official minimum above $1');
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: 1 });
  assert.equal(out.estimated_annual_value, min);
});

test('deriveEligibility: an estimate inside the official range is unchanged', () => {
  const [min, max] = officialRange(programById('ohp'));
  const inside = Math.round((min + max) / 2);
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: inside });
  assert.equal(out.estimated_annual_value, inside);
});

test('deriveEligibility: the clamp uses the schedule-widened official range', () => {
  const snap = programById('snap');
  const [, max] = officialRange(snap);
  assert.ok(max > snap.estimated_annual_value.max, 'test needs a SNAP schedule above the published max');
  const out = deriveOne({ program_id: 'snap', estimated_annual_value: max });
  assert.equal(out.estimated_annual_value, max);
});

test('deriveEligibility: a negative estimate is treated as $0', () => {
  const advsd = programById('advsd');
  assert.equal(advsd.estimated_annual_value.min, 0, 'test needs a range starting at $0');
  const out = deriveOne({ program_id: 'advsd', estimated_annual_value: -500 });
  assert.equal(out.estimated_annual_value, 0);
});

test('deriveEligibility: a negative estimate falls back to the median when the range starts above $0', () => {
  const erdc = programById('erdc');
  const out = deriveOne({ program_id: 'erdc', estimated_annual_value: -1 });
  assert.equal(out.estimated_annual_value, erdc.estimated_annual_value.median);
});

test('deriveEligibility: an unknown program id is not clamped', () => {
  const out = deriveOne({ program_id: 'not-a-program', estimated_annual_value: 999_999 });
  assert.equal(out.estimated_annual_value, 999_999);
});

// ──── deriveEligibility: adjusted_from records the model's value ────

test('deriveEligibility: a clamped estimate records the model value in adjusted_from', () => {
  const [, max] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: max * 2 });
  assert.equal(out.estimated_annual_value, max);
  assert.equal(out.adjusted_from, max * 2);
});

test('deriveEligibility: the $0 median fallback records adjusted_from = 0', () => {
  const out = deriveOne({ program_id: 'erdc', estimated_annual_value: 0 });
  assert.equal(out.adjusted_from, 0);
});

test('deriveEligibility: an unchanged estimate has no adjusted_from', () => {
  const [min, max] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: Math.round((min + max) / 2) });
  assert.equal('adjusted_from' in out, false);
});

test('deriveEligibility: zeroing an ineligible match is not an adjustment', () => {
  const out = deriveEligibility(
    wrap([mk({ program_id: 'ohp', estimated_annual_value: 4000, requirements: [{ key: 'income', met: 'no', detail: 'Over limit' }] })]),
  ).matches[0];
  assert.equal(out.estimated_annual_value, 0);
  assert.equal('adjusted_from' in out, false);
});

// ──── deriveEligibility: $0 with an unknown requirement is the model's caution ────

const enrollmentUnknown = [
  { key: 'income' as const, met: 'yes' as const, detail: 'Within limit' },
  { key: 'enrollment' as const, met: 'unknown' as const, detail: 'SNAP enrollment not confirmed' },
];

test('deriveEligibility: $0 with an unknown requirement stays $0 (no median fallback)', () => {
  const out = deriveOne({ program_id: 'erdc', estimated_annual_value: 0, requirements: enrollmentUnknown });
  assert.equal(out.eligible, true);
  assert.equal(out.estimated_annual_value, 0);
  assert.equal('adjusted_from' in out, false);
});

test('deriveEligibility: a negative estimate with an unknown requirement becomes $0', () => {
  const out = deriveOne({ program_id: 'erdc', estimated_annual_value: -50, requirements: enrollmentUnknown });
  assert.equal(out.estimated_annual_value, 0);
  assert.equal(out.adjusted_from, -50);
});

test('deriveEligibility: a positive estimate with an unknown requirement is still clamped', () => {
  const [, max] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: max * 2, requirements: enrollmentUnknown });
  assert.equal(out.estimated_annual_value, max);
});

// ──── deriveEligibility: matches without requirements are still grounded ────

test('deriveEligibility: an empty requirements array still clamps an eligible estimate', () => {
  const [, max] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: max * 2, requirements: [] });
  assert.equal(out.eligible, true);
  assert.equal(out.estimated_annual_value, max);
  assert.equal(out.adjusted_from, max * 2);
});

test('deriveEligibility: a missing requirements array still clamps an eligible estimate', () => {
  const [, max] = officialRange(programById('ohp'));
  const input = wrap([mk({ program_id: 'ohp', estimated_annual_value: max * 2 })]);
  delete (input.matches[0] as unknown as Record<string, unknown>).requirements;
  assert.equal(deriveEligibility(input).matches[0].estimated_annual_value, max);
});

test('deriveEligibility: without requirements, $0 stays $0 (nothing shows every requirement met)', () => {
  const out = deriveOne({ program_id: 'erdc', estimated_annual_value: 0, requirements: [] });
  assert.equal(out.estimated_annual_value, 0);
});

test('deriveEligibility: without requirements, the model’s ineligible verdict is kept', () => {
  const out = deriveOne({ program_id: 'ohp', eligible: false, estimated_annual_value: 0, requirements: [] });
  assert.equal(out.eligible, false);
  assert.equal(out.estimated_annual_value, 0);
});

test('deriveEligibility: a small positive estimate with an unknown requirement is raised to the official minimum', () => {
  // Intended: the official minimum is the smallest real benefit, so a positive
  // estimate below it is a model error, not caution. Only $0 signals caution.
  const [min] = officialRange(programById('ohp'));
  const out = deriveOne({ program_id: 'ohp', estimated_annual_value: 1, requirements: enrollmentUnknown });
  assert.equal(out.estimated_annual_value, min);
  assert.equal(out.adjusted_from, 1);
});

// ──── assertAllProgramsCovered ────

const allProgramMatches = (): MatchResult[] =>
  (programs as Program[]).map((p) => mk({ program_id: p.id }));

test('assertAllProgramsCovered: accepts one match for every program', () => {
  assert.doesNotThrow(() => assertAllProgramsCovered(wrap(allProgramMatches())));
});

test('assertAllProgramsCovered: throws and names the programs that are missing', () => {
  const onlySnap = wrap([mk({ program_id: 'snap' })]);

  assert.throws(() => assertAllProgramsCovered(onlySnap), /missing.*\bohp\b/i);
});

test('assertAllProgramsCovered: throws when a program appears twice', () => {
  const withDuplicate = wrap([...allProgramMatches(), mk({ program_id: 'snap' })]);

  assert.throws(() => assertAllProgramsCovered(withDuplicate), /duplicate.*\bsnap\b/i);
});

test('assertAllProgramsCovered: throws on a program id that is not in the database', () => {
  const withUnknown = wrap([...allProgramMatches(), mk({ program_id: 'made-up' })]);

  assert.throws(() => assertAllProgramsCovered(withUnknown), /unknown.*made-up/i);
});

// ──── prompt field order ────

test('the prompt lists requirements and reasoning before eligible and the estimate', () => {
  const schemaSection = ELIGIBILITY_SYSTEM_PROMPT.split('==== OUTPUT SCHEMA ====')[1];
  const at = (field: string) => schemaSection.indexOf(`"${field}"`);

  assert.ok(at('requirements') < at('reasoning'));
  assert.ok(at('reasoning') < at('eligible'));
  assert.ok(at('eligible') < at('estimated_annual_value'));
});

// ──── income tables in the prompt ────

test('the prompt carries the FFY 2027 state median income table', () => {
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /^1 \| .*\| \$40,326$/m);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /^8 \| .*\| \$107,019$/m);
  assert.ok(!ELIGIBILITY_SYSTEM_PROMPT.includes('$38,384'));
});

test('the prompt AMI table has a 65% column for every household size', () => {
  for (const limit of ['$58,435', '$66,755', '$75,075', '$83,395', '$90,090', '$96,785', '$103,415', '$110,110']) {
    assert.ok(ELIGIBILITY_SYSTEM_PROMPT.includes(limit), limit);
  }
});

test('the prompt shows each requirement as key, detail, then met', () => {
  const schemaSection = ELIGIBILITY_SYSTEM_PROMPT.split('==== OUTPUT SCHEMA ====')[1];

  assert.ok(schemaSection.indexOf('"detail": string') < schemaSection.indexOf('"met":'));
});

test('the prompt does not tell the model to quote "the data" to the resident', () => {
  assert.ok(!ELIGIBILITY_SYSTEM_PROMPT.includes('what the data says happens otherwise'));
});

test('the prompt says a household with no table row is unknown', () => {
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /no row for the household.*"unknown"/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /1\.5 to 4\.5 times FPL, depending on household size/);
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /3-5x/);
});

test('the prompt lets a program say that an unreported event is unknown', () => {
  // Eviction prevention: a household with no notice can still be homeless or at risk.
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /mark the event requirement "no" .*When the program's own rules say an unreported event is "unknown", follow the program\./,
  );
});

test('the prompt reports $0 for a program with no dollar value', () => {
  assert.ok(
    ELIGIBILITY_SYSTEM_PROMPT.includes(
      'If every requirement is "yes", report a nonzero estimate grounded in the program\'s estimated_annual_value, ' +
        "unless the program's estimated_annual_value is 0 to 0 or its own rules say to estimate $0, in which case report 0.",
    ),
  );
  assert.ok(!ELIGIBILITY_SYSTEM_PROMPT.includes('— never 0.'));
});

test("deriveEligibility: SNAP's own $0 stands when every requirement is met", () => {
  // A working family of 4 at $58,000 is under the gross limit, but the formula gives $0.
  const out = deriveEligibility(
    wrap([mk({ program_id: 'snap', estimated_annual_value: 0, requirements: allMet })]),
  );
  assert.equal(out.matches[0].eligible, true);
  assert.equal(out.matches[0].estimated_annual_value, 0);
});

// ──── facts the intake does not ask about ────

const askedInOrder = (...parts: RegExp[]): void => {
  const at = parts.map((part) => ELIGIBILITY_SYSTEM_PROMPT.search(part));
  parts.forEach((part, i) => assert.ok(at[i] >= 0, `the prompt has no ${part}`));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
};

test('the prompt decides an unasked fact in three steps, in order', () => {
  // Owner's decision, December 29, 2026: common is "unknown", a rare exception is "no, unless ..."
  askedInOrder(
    /Facts the intake does not ask about/,
    /1\. The answers settle it: "yes" or "no"/,
    /2\. It is common, or an answer hints at it: "unknown"/,
    /3\. It is rare and no answer hints at it: "no"/,
  );
  assert.equal(ELIGIBILITY_SYSTEM_PROMPT.match(/Facts the intake does not ask about/g)?.length, 1);
});

test('the prompt says which unasked facts are common', () => {
  const common = /2\. It is common.*\n/.exec(ELIGIBILITY_SYSTEM_PROMPT)?.[0] ?? '';
  for (const fact of [
    /already getting SNAP, OHP, TANF or WIC when their income makes that plausible/,
    /missed rent payment for a renter with low income/,
    /school or district/,
    /electric or gas company/,
    /60 or older/,
    /has_disability is true/,
    /"other" or "prefer_not_say"/,
    /split or mailing/,
    /in school or on leave when not working/,
    /savings and home value/,
  ]) {
    assert.match(common, fact);
  }
});

test('the prompt puts a rare exception in the detail the near-miss list shows', () => {
  const rare = /3\. It is rare.*\n/.exec(ELIGIBILITY_SYSTEM_PROMPT)?.[0] ?? '';
  assert.match(rare, /"detail".*unless/);
  assert.match(rare, /at most the two likeliest exceptions/);
  assert.match(rare, /who to call/);
  assert.match(rare, /Programs you just missed/);
});

test("the prompt compares dated rules and deadlines with today's date", () => {
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /The user message starts with today's date in Portland/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /"as of" date in the program data is when that fact was checked, not today/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /Compare every window and deadline with today's date/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /Never tell someone to apply in a window that has closed/);
});

test('the prompt keeps the rules that any "no" excludes and enrollment is unknown', () => {
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /Set "eligible" = true unless ANY requirement has met="no"/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /"unknown" when you found it eligible but the intake does not confirm enrollment/);
});

test('an unconfirmed enrollment above the income limit is worth $0', () => {
  // Lifeline and TriMet take OHP enrollment at any income; the household may not have it.
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /over this program's own income limit and only an unconfirmed enrollment is left, report 0 unless the program says to estimate/,
  );
});

test('a mostly inside ZIP or unknown immigration status does not lower the estimate', () => {
  // Every benefit depends on both, so without this rule the same household gets $0 or the full amount.
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /Unknown residency in a "mostly inside" ZIP, or unknown immigration status, does not lower the estimate/,
  );
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /For any other "unknown", report 0 only when the program says so or when an unconfirmed enrollment in another program is all that is left/,
  );
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /you may report 0/);
});

test('a mostly outside ZIP counts no money until the address is confirmed', () => {
  // 97124 is 2% in Multnomah County: Preschool for All alone would add $22,116 to the total.
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /residency is "unknown" in a "mostly outside" ZIP, report 0 even when the program says to estimate/,
  );
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /"mostly outside" ZIP.*first next_step/);
});

test('the prompt puts each program after the programs it depends on', () => {
  const line = /Write the matches for these programs first, in this order: (.*?)\. Then/.exec(ELIGIBILITY_SYSTEM_PROMPT)?.[1] ?? '';
  const order = line.split(', ');
  for (const id of order) assert.ok(programById(id));
  const dependsOn: Record<string, string[]> = {
    'wic': ['snap', 'ohp', 'oregon-tanf'],
    'summer-ebt': ['snap', 'ohp', 'oregon-tanf'],
    'trimet-low-income-fare': ['snap', 'ohp', 'oregon-tanf', 'wic', 'liheap-energy-trust', 'erdc', 'school-meals'],
    // Not in the list, so written after all of it
    'lifeline': ['snap', 'ohp'],
    'double-up-food-bucks': ['snap', 'summer-ebt'],
    'transportation-wallet': ['trimet-low-income-fare', 'pdx-water-fa'],
    'pdx-garbage-discount': ['pdx-water-fa'],
  };
  for (const [id, needed] of Object.entries(dependsOn)) {
    const position = order.includes(id) ? order.indexOf(id) : order.length;
    for (const other of needed) {
      assert.ok(order.includes(other) && order.indexOf(other) < position, `${other} must come before ${id}`);
    }
  }
});

test('the prompt says how to read the labels that programs use', () => {
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /starts with "Next step" goes in next_steps when it fits the household and is never a requirement/);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /starts with "Confirm" .*name them in next_steps, .*do not lower the estimate/);
});

test('the prompt carries the public charge notice once, with the legal help line', () => {
  // https://www.oregon.gov/oha/ERD/Pages/public-charge.aspx: "medical, food, housing, cash, or childcare assistance"
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "As of Sep. 18, 2026"
  // https://www.oregon.gov/odhs/cash/pages/tanf.aspx, "Public charge notice for immigrants"
  const notice = /Public charge:.*\n/.exec(ELIGIBILITY_SYSTEM_PROMPT)?.[0] ?? '';
  assert.match(notice, /as of September 18, 2026, this covers SNAP, OHP, ERDC, TANF and Summer EBT/);
  assert.match(
    notice,
    /When citizenship is not "citizen".*next_steps.*"This benefit may count in an immigrant's public charge test, though many immigrants are exempt, including refugees and people seeking asylum\. Before applying, .*800-520-5292\."/,
  );
  assert.equal(ELIGIBILITY_SYSTEM_PROMPT.match(/800-520-5292/g)?.length, 1);
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /not counted in a public charge test/);
});
