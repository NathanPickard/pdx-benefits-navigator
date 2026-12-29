/**
 * Rules and amounts checked against the official page named in each comment.
 * A failure means the data moved away from the page, or the page changed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { officialRange } from '../benefitSchedule.js';
import { PROGRAM_BY_ID } from '../programs.js';
import type { Program } from '../../types/program';

function programOf(id: string): Program {
  const program = PROGRAM_BY_ID.get(id);
  assert.ok(program, `no program with id ${id}`);
  return program;
}

const requirementsOf = (id: string): string =>
  (programOf(id).eligibility.other_requirements ?? []).join(' | ');

const scheduleValues = (id: string): number[] =>
  (programOf(id).benefit_schedule?.amounts ?? []).map((row) => row.value);

// ──── SNAP ────

test('SNAP pays the FY 2027 maximum allotments', () => {
  // https://www.fna.usda.gov/snap/allotment/cola (October 1, 2026 – September 30, 2027)
  assert.deepEqual(scheduleValues('snap'), [306, 562, 808, 1023, 1217, 1463, 1616, 1841]);
  assert.equal(programOf('snap').benefit_schedule?.per_additional_person, 225);
});

test('the SNAP range covers a small benefit and a household of 12', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-165-0060.pdf: 1 or 2 people get
  // at least $25 a month; a larger household can be approved for less.
  // https://www.fna.usda.gov/snap/allotment/cola: $225 for each person above 8.
  const [min, max] = officialRange(programOf('snap'));
  assert.ok(min <= 25 * 12, `minimum ${min} would raise a $25/month benefit`);
  assert.equal(max, (1841 + 4 * 225) * 12);
});

test('SNAP checks immigration status for each person and names the open routes', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx, "SNAP for non-citizens in Oregon"
  assert.equal(programOf('snap').eligibility.citizenship_status, undefined);
  const text = requirementsOf('snap');
  assert.match(text, /each person/);
  assert.match(text, /5 years/);
  assert.match(text, /COFA/);
  assert.match(text, /Cuban (and|or) Haitian entrants/i);
  assert.match(text, /'other'.*unknown/);
});

test('the SNAP work rule exempts people caring for a child under 14', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "18 to 64 years old and
  // don't have a child under age 14 on your SNAP case"
  assert.match(requirementsOf('snap'), /under age 14/);
});

test('SNAP carries the public charge notice and the legal help line', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "As of Sep. 18, 2026"
  assert.match(requirementsOf('snap'), /September 18, 2026.*public charge/);
  assert.match(requirementsOf('snap'), /800-520-5292/);
});

// ──── WIC ────

test('WIC lists the FY 2027 monthly fruit and vegetable amounts', () => {
  // https://content.govdelivery.com/accounts/MTDPHHS/bulletins/42c7aac: child $27,
  // breastfeeding $53, others unchanged from October 1, 2026.
  // https://www.health.state.mn.us/docs/people/wic/localagency/fp/fpcvbchanges26.pdf:
  // pregnant and postpartum went from $47 to $48 in FY 2026.
  assert.deepEqual(scheduleValues('wic'), [27, 48, 53]);
});

test('WIC takes low income or enrollment in another program', () => {
  // https://www.oregon.gov/oha/ph/healthypeoplefamilies/wic/pages/income.aspx:
  // Medicaid/OHP, TANF, SNAP or FDPIR members "are automatically income eligible"
  assert.match(requirementsOf('wic'), /EITHER.*185%.*OR.*(OHP|SNAP)/);
  assert.match(requirementsOf('wic'), /TANF.*FDPIR/);
});

test('WIC has no immigration status rule', () => {
  // .../WIC/Documents/wic-coord/myth-busters-partners.pdf: "Citizenship or legal
  // status is not required to receive WIC services"
  assert.equal(programOf('wic').eligibility.citizenship_status, 'any');
});

test('WIC counts an expected baby in the household size', () => {
  // 7 CFR 246.7(d)(2)(vii): a pregnant woman over the limit qualifies when the
  // household counted with each expected baby would be under it
  assert.match(requirementsOf('wic'), /pregnant.*one more.*expected baby/i);
});

// ──── School meals ────

test('school meals use Oregon’s expanded income limit', () => {
  // https://content.govdelivery.com/accounts/ORED/bulletins/4340891, 2026-27:
  // $99,000 for a household of 4, which is 300% of $33,000
  assert.equal(programOf('school-meals').eligibility.income_max_pct_fpl, 300);
  assert.match(requirementsOf('school-meals'), /130%.*185%.*300%/);
});

test('school meals are free by enrollment, whatever the income', () => {
  // Same release, "Direct Certification of Benefits"
  const text = requirementsOf('school-meals');
  assert.match(text, /EITHER.*OR.*SNAP.*TANF.*FDPIR/);
  for (const route of [/foster/, /homeless/, /migrant/, /runaway/, /Head Start/]) {
    assert.match(text, route);
  }
});

test('school meals need a child who attends a participating school', () => {
  // ODE family FAQ, effective July 1, 2026: "families with students attending a
  // school in Oregon offering federal Child Nutrition Programs"
  assert.match(requirementsOf('school-meals'), /attend a (school that takes part|participating school)/);
  assert.match(requirementsOf('school-meals'), /under age 3/);
});

test('school meals ignore immigration status and point to the Oregon application', () => {
  // Same release: "regardless of immigration status"
  const program = programOf('school-meals');
  assert.equal(program.eligibility.citizenship_status, 'any');
  assert.equal(program.application_url, 'https://www.ode.state.or.us/apps/frlapp');
  assert.match(program.contact_org, /Oregon Department of Education/);
});

// ──── Summer EBT ────

test('Summer EBT lists every route the state publishes', () => {
  // https://www.oregon.gov/odhs/food/pages/sebt.aspx, "Who is eligible for Summer EBT?"
  const text = requirementsOf('summer-ebt');
  for (const route of [/SNAP/, /TANF/, /foster care/, /migrant/, /houseless/, /FDPIR/, /Head Start/]) {
    assert.match(text, route);
  }
  assert.match(text, /July 1, 2025/);
});

test('Summer EBT pays $120 for each child, up to the 10 children the intake accepts', () => {
  // Same page: "$120" for each eligible child
  const [min, max] = officialRange(programOf('summer-ebt'));
  assert.deepEqual([min, max], [120, 1200]);
});

// ──── Double Up Food Bucks ────

test('Double Up Food Bucks matches SNAP or Summer EBT', () => {
  // https://doubleuporegon.org/faq/: "If you receive SNAP/EBT-food, P-EBT food and
  // Summer EBT benefits you can use it to get a Double Up match"
  assert.match(requirementsOf('double-up-food-bucks'), /EITHER.*SNAP.*OR.*Summer EBT/);
  assert.doesNotMatch(requirementsOf('double-up-food-bucks'), /sole eligibility/);
});
