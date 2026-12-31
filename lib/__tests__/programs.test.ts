import { test } from 'node:test';
import assert from 'node:assert/strict';
import programsData from '../../data/programs.json';
import { INCOME_TABLES } from '../incomeTables.js';
import {
  HIDDEN_GEM_COUNT,
  PROGRAMS,
  PROGRAM_BY_ID,
  PROGRAM_COUNT,
  compareGemThenValue,
} from '../programs.js';

// ──── list, lookup and counts ────

test('PROGRAMS mirrors programs.json in order', () => {
  assert.deepEqual(
    PROGRAMS.map((p) => p.id),
    (programsData as { id: string }[]).map((p) => p.id)
  );
});

test('PROGRAM_COUNT is the number of programs', () => {
  assert.equal(PROGRAM_COUNT, PROGRAMS.length);
  assert.ok(PROGRAM_COUNT > 0);
});

test('HIDDEN_GEM_COUNT counts programs flagged hidden_gem', () => {
  const expected = PROGRAMS.filter((p) => p.hidden_gem).length;
  assert.equal(HIDDEN_GEM_COUNT, expected);
  assert.ok(HIDDEN_GEM_COUNT > 0);
});

test('PROGRAM_BY_ID finds every program by id', () => {
  assert.equal(PROGRAM_BY_ID.size, PROGRAM_COUNT);
  for (const p of PROGRAMS) assert.equal(PROGRAM_BY_ID.get(p.id), p);
  assert.equal(PROGRAM_BY_ID.get('not-a-program'), undefined);
});

// ──── compareGemThenValue ────

const row = (id: string, hiddenGem: boolean, value: number) => ({
  id,
  match: { estimated_annual_value: value },
  program: { hidden_gem: hiddenGem },
});

test('compareGemThenValue: hidden gems come first, then higher value', () => {
  // Arrange
  const rows = [
    row('federal-small', false, 500),
    row('gem-small', true, 100),
    row('federal-big', false, 9000),
    row('gem-big', true, 3000),
  ];

  // Act
  const ordered = [...rows].sort(compareGemThenValue).map((r) => r.id);

  // Assert
  assert.deepEqual(ordered, ['gem-big', 'gem-small', 'federal-big', 'federal-small']);
});

test('compareGemThenValue: equal rows compare as 0 so sort stays stable', () => {
  assert.equal(compareGemThenValue(row('a', true, 10), row('b', true, 10)), 0);
});

// ──── rules checked against official sources (Dec 2026) ────

const requirementsOf = (id: string): string =>
  (PROGRAM_BY_ID.get(id)?.eligibility.other_requirements ?? []).join(' | ');

test('SNAP uses Oregon’s 200% FPL gross income limit, not the federal 130%', () => {
  // oregon.gov/odhs/food: $2,660/month for one person (Mar 2026–Feb 2027) = 200% FPL.
  assert.equal(PROGRAM_BY_ID.get('snap')?.eligibility.income_max_pct_fpl, 200);
});

test('the property tax programs carry their official filing deadlines', () => {
  assert.match(requirementsOf('senior-prop-tax-deferral'), /April 15/);
  assert.match(requirementsOf('senior-prop-tax-deferral'), /county assessor/i);
  assert.match(requirementsOf('veterans-prop-tax-exempt'), /April 1\b/);
  assert.match(requirementsOf('veterans-prop-tax-exempt'), /county assessor/i);
});

test('Lifeline states income and program enrollment as alternatives', () => {
  assert.match(requirementsOf('lifeline'), /EITHER.*OR/);
});

test('eviction prevention uses the county’s 65% AMI limit', () => {
  // multco.us/info/how-access-emergency-rent-assistance (July 2026 – June 2027).
  const eligibility = PROGRAM_BY_ID.get('multco-eviction-prev')?.eligibility;
  assert.equal(eligibility?.income_basis, 'ami');
  assert.equal(eligibility?.income_max_pct, 65);
});

test('LIHEAP uses the current 60% SMI column and copies no figures from it', () => {
  const eligibility = PROGRAM_BY_ID.get('liheap-energy-trust')?.eligibility;
  assert.equal(eligibility?.income_basis, 'smi');
  assert.equal(eligibility?.income_max_pct, 60);
  assert.doesNotMatch(requirementsOf('liheap-energy-trust'), /38,384|40,326/);
});

test('Community Energy Project lists homeowners insurance', () => {
  assert.match(requirementsOf('cep-weatherization'), /homeowners insurance/i);
});

test('SNAP states the net-income-only rule for households with a member 60+ or disabled', () => {
  assert.match(requirementsOf('snap'), /net income test/i);
});

test('Preschool for All gives the open application window, not a spring-only lottery', () => {
  // multco.us news release, June 16, 2026: second 2026-27 window, June 16, 2026 – January 25, 2027.
  const program = PROGRAM_BY_ID.get('multco-preschool-for-all');
  assert.match(requirementsOf('multco-preschool-for-all'), /January 25, 2027/);
  assert.match(program?.processing_time ?? '', /every two weeks/);
  assert.doesNotMatch(JSON.stringify(program), /lottery|spring/i);
});

// ──── programs added from official sources (Dec 2026 discovery pass) ────

const scheduleValues = (id: string): number[] =>
  (PROGRAM_BY_ID.get(id)?.benefit_schedule?.amounts ?? []).map((row) => row.value);

test('Summer EBT pays $120 per school-aged child and tests income at 185% FPL', () => {
  // oregon.gov/odhs/food/pages/sebt.aspx
  const program = PROGRAM_BY_ID.get('summer-ebt');
  assert.equal(program?.jurisdiction, 'oregon');
  assert.equal(program?.eligibility.income_max_pct_fpl, 185);
  assert.equal(program?.benefit_schedule?.unit, 'usd_annual');
  assert.equal(scheduleValues('summer-ebt')[0], 120);
  assert.match(requirementsOf('summer-ebt'), /EITHER.*OR/);
});

test('Oregon Kids Credit is its own program and needs no earned income', () => {
  // oregon.gov/dor/programs/individuals/pages/credits.aspx (tax year 2026).
  const eligibility = PROGRAM_BY_ID.get('oregon-kids-credit')?.eligibility;
  assert.equal(eligibility?.income_max_annual, 32250);
  assert.equal(eligibility?.must_have_children_under, 6);
  assert.equal(eligibility?.employment_required, undefined);
  assert.match(requirementsOf('oregon-kids-credit'), /\$27,250/);
  assert.equal(scheduleValues('oregon-kids-credit')[0], 1050);
});

test('Oregon EITC no longer bundles the Kids Credit', () => {
  const program = PROGRAM_BY_ID.get('oregon-eitc');
  assert.doesNotMatch(program?.name ?? '', /Kids/);
  assert.doesNotMatch(requirementsOf('oregon-eitc'), /Kids/);
  // 17% (Oregon Laws 2026, ch. 142) of the largest federal credit, $8,231.
  assert.equal(program?.estimated_annual_value.max, Math.round(8231 * 0.17));
});

test('Oregon EITC uses the federal EITC income limits by number of children, not a flat cap', () => {
  // irs.gov/credits-deductions/individuals/earned-income-tax-credit/
  // earned-income-and-earned-income-tax-credit-eitc-tables (tax year 2026).
  const eligibility = PROGRAM_BY_ID.get('oregon-eitc')?.eligibility;
  assert.equal(eligibility?.income_max_annual, undefined);

  // Match each limit to its family size, in order, so swapped pairs fail.
  const requirements = requirementsOf('oregon-eitc');
  assert.match(
    requirements,
    /no children \$19,540; one child \$51,593; two children \$58,629; three or more children \$62,974/,
  );
  assert.match(requirements, /\$26,820, \$58,863, \$65,899, \$70,244/);
});

test('Oregon EITC ties the credit to earned income in the tax year and keeps the age caveat to age only', () => {
  // The intake asks current employment status, not where this year's income came from.
  const requirements = requirementsOf('oregon-eitc');
  assert.match(requirements, /\$0 income or retired, mark it "no"/);
  assert.match(requirements, /unemployed or disabled with income above \$0, mark it "unknown"/);
  assert.match(requirements, /This applies to the age check only/);
});

test('Oregon EITC gives the federal phase-in and phase-out so the model can ground amounts below the largest credit', () => {
  // IRS Rev. Proc. 2025-32, tax year 2026. Each row ties together:
  // phase-in rate x earned amount = largest credit, and
  // phase-out start + largest credit / phase-out rate = the income limit above.
  const requirements = requirementsOf('oregon-eitc');
  assert.match(
    requirements,
    /no children \$664, one child \$4,427, two children \$7,316, three or more children \$8,231/,
  );
  assert.match(requirements, /7\.65% no children, 34% one child, 40% two children, 45% three or more/);
  assert.match(requirements, /\$8,680 no children, \$13,020 one child, \$18,290 two or more/);
  assert.match(requirements, /\$10,860 with no children and \$23,890 with children/);
  assert.match(requirements, /\$18,140 and \$31,160 for married filing jointly/);
  assert.match(requirements, /7\.65% no children, 15\.98% one child, 21\.06% two or more/);

  // Near the income limit the Oregon credit falls to a few dollars, so the
  // official range must reach that low or estimates get clamped upward.
  const value = PROGRAM_BY_ID.get('oregon-eitc')?.estimated_annual_value;
  assert.equal(value?.min, 1);
});

test('Pacific Power discount uses 60% SMI and cannot stack with the PGE discount', () => {
  const eligibility = PROGRAM_BY_ID.get('pacific-power-lid')?.eligibility;
  assert.equal(eligibility?.income_basis, 'smi');
  assert.equal(eligibility?.income_max_pct, 60);
  assert.match(requirementsOf('pacific-power-lid'), /never both/);
});

test('garbage bill discount is $22.55 a month for Portland homeowners at Water Bureau Tier 2', () => {
  // portland.gov/bps/garbage-recycling/garbage-bill-assistance
  const program = PROGRAM_BY_ID.get('pdx-garbage-discount');
  assert.equal(program?.hidden_gem, true);
  assert.equal(program?.eligibility.must_be_homeowner, true);
  assert.deepEqual(program?.eligibility.must_reside_in, ['portland']);
  assert.deepEqual(scheduleValues('pdx-garbage-discount'), [22.55]);
  assert.match(requirementsOf('pdx-garbage-discount'), /Tier 2/);
  assert.equal(program?.eligibility.income_table, 'water-2026');
  assert.equal(program?.eligibility.income_max_pct, 30);
  assert.equal(INCOME_TABLES['water-2026'].columns[30][0], 2242 * 12);
});

test('Portland Rides e-bike rebate is a drawing, so selection is an unknown requirement', () => {
  // portlandebikerebate.com
  const program = PROGRAM_BY_ID.get('portland-rides-ebike');
  assert.equal(program?.hidden_gem, true);
  assert.equal(program?.eligibility.income_basis, 'ami');
  assert.equal(program?.eligibility.income_max_pct, 60);
  assert.equal(program?.eligibility.age_min, 18);
  assert.deepEqual(scheduleValues('portland-rides-ebike'), [1600, 2350]);
  assert.match(requirementsOf('portland-rides-ebike'), /random drawing/);
  assert.match(requirementsOf('portland-rides-ebike'), /unknown/);
});

test('Parks Access Discount publishes its four discount levels', () => {
  // portland.gov/parks/discount
  const program = PROGRAM_BY_ID.get('pdx-parks-access-discount');
  assert.equal(program?.category, 'recreation');
  assert.equal(program?.benefit_schedule?.unit, 'percent_discount');
  assert.deepEqual(scheduleValues('pdx-parks-access-discount'), [25, 50, 75, 90]);
  assert.match(requirementsOf('pdx-parks-access-discount'), /\$49,000/);
});

test('utility entries carry their past-due and crisis help', () => {
  assert.match(requirementsOf('pdx-water-fa'), /crisis.*\$500/i);
  assert.match(requirementsOf('pdx-water-fa'), /leak repair/i);
  assert.match(requirementsOf('nw-natural-bill-discount'), /\$1,500/);
  assert.match(requirementsOf('pge-iqbd'), /Arrearage Relief.*\$500/);
});

test('Lifeline points Oregon residents to Oregon Lifeline', () => {
  // oregon.gov/puc/Pages/Discounted-Service.aspx
  assert.match(requirementsOf('lifeline'), /Oregon Lifeline/);
  assert.match(requirementsOf('lifeline'), /\$24\.25/);
});

test('every program category has a display label', async () => {
  const { categoryLabel } = await import('../programLabels.js');
  for (const p of PROGRAMS) assert.ok(categoryLabel(p.category), `${p.id}: ${p.category}`);
});
