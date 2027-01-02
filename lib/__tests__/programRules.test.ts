/**
 * Rules and amounts checked against the official page named in each comment.
 * A failure means the data moved away from the page, or the page changed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { officialRange } from '../benefitSchedule.js';
import { ELIGIBILITY_SYSTEM_PROMPT } from '../eligibility.js';
import { HIDDEN_GEM_HIGHLIGHTS, MARQUEE_ITEMS } from '../hiddenGemHighlights.js';
import { INCOME_TABLES, incomeLimit } from '../incomeTables.js';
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

/** The top percent of each utility discount band, checked for one shared wording and no gaps. */
function bandEdges(id: string): number[] {
  const schedule = programOf(id).benefit_schedule;
  assert.match(schedule?.description ?? '', /as a percent of Oregon state median income for the household size/);
  const conditions = (schedule?.amounts ?? []).map((row) => row.condition);
  const edges = conditions.map((condition) => Number(/up to (\d+)%/.exec(condition)?.[1]));
  conditions.forEach((condition, i) => {
    const range = i === 0 ? `Income up to ${edges[0]}%` : `Income above ${edges[i - 1]}% and up to ${edges[i]}%`;
    assert.equal(condition, range);
    assert.ok(INCOME_TABLES['smi-ffy2027'].columns[edges[i]], `no ${edges[i]}% column to compare with`);
  });
  return edges;
}

/** Smallest and largest discount applied to a year of typical bills, and the same figures in the text. */
function assertDiscountRange(id: string, monthlyBill: number): void {
  const yearly = scheduleValues(id).map((pct) => Math.round((monthlyBill * 12 * pct) / 100));
  const { min, max, median } = programOf(id).estimated_annual_value;
  assert.deepEqual([min, max], [Math.min(...yearly), Math.max(...yearly)]);
  assert.ok(yearly.includes(median), `median ${median} is not one of the bands' yearly amounts`);
  for (const value of yearly) {
    const usd = `$${value.toLocaleString('en-US')}`;
    assert.ok(programOf(id).benefit_schedule?.description.includes(usd), `missing ${usd}`);
  }
}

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

test('the public charge notice for five programs lives once, in the prompt', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: "As of Sep. 18, 2026"
  // https://www.oregon.gov/odhs/cash/pages/tanf.aspx, "Public charge notice for immigrants"
  // https://www.oregon.gov/oha/ERD/Pages/public-charge.aspx: "medical, food, housing, cash, or childcare assistance"
  // https://www.oregon.gov/odhs/news/Documents/public-charge-factsheet-sept-2026-en.pdf (hotline)
  // DELC's ERDC page still says child care is not counted; it predates September 18, 2026.
  const notice = /Public charge: as of September 18, 2026.*\n/.exec(ELIGIBILITY_SYSTEM_PROMPT)?.[0] ?? '';
  assert.match(notice, /next_steps.*many immigrants are exempt.*800-520-5292/);
  for (const id of ['snap', 'ohp', 'erdc', 'oregon-tanf', 'summer-ebt']) {
    assert.ok(notice.includes(programOf(id).short_name), `the notice does not name ${id}`);
    assert.doesNotMatch(requirementsOf(id), /public charge/, id);
  }
});

test('the SNAP work rule marks its exemptions as a partial list', () => {
  // https://www.oregon.gov/odhs/food/Pages/snap-time-limits.aspx also lists working 30 hours a
  // week, alcohol or drug treatment, and meeting TANF work requirements
  assert.match(requirementsOf('snap'), /Exempt people, who must tell ODHS, include anyone pregnant/);
});

test('SNAP says how to get net income from gross income', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0430.pdf (1)(a) and (b): 20 percent of earned
  // income, then a standard deduction by household size
  assert.match(
    requirementsOf('snap'),
    /annual_income \/ 12, minus 20% of earnings, minus \$217 for 1 to 3 people, \$229 for 4, \$268 for 5 or \$308 for 6 or more/,
  );
});

test('SNAP estimates $0 for a family of 4 at $58,000 in wages, where the formula goes below $0', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-165-0060.pdf: only 1 or 2 people get a minimum
  assert.ok(58_000 < (incomeLimit(programOf('snap').eligibility, 4) ?? 0), 'under the gross limit');
  const netMonthly = (58_000 / 12) * 0.8 - 229;
  assert.ok(scheduleValues('snap')[3] - netMonthly * 0.3 < 0);
  assert.match(
    requirementsOf('snap'),
    /1 or 2 that qualifies gets at least \$25 a month\. For 3 or more, if this gives \$0 or less, estimate \$0 and say those costs may bring a benefit/,
  );
});

test('a household that gets ERDC or TA-DVS can be over the SNAP gross limit', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-135-0505.pdf (1)(a)(B)(ii), (1)(b)(A):
  // members of an ERDC or TA-DVS group are categorically eligible
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0400.pdf (1): such a group "need not pass this step"
  const text = requirementsOf('snap');
  assert.match(text, /members all get ERDC skips the gross limit.*TA-DVS.*also skips it/);
  assert.match(text, /Over it, unknown, estimate \$0, when.*a child is under 13 and income is below erdc's exit limit for the family size/);
});

test('SNAP states the resource limit for older and disabled members and the ODHS phone number', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0015.pdf (6)(a): $4,750
  // https://www.oregon.gov/odhs/food/Pages/snap.aspx: benefits.oregon.gov, 800-699-9075
  assert.match(requirementsOf('snap'), /\$4,750 resource limit/);
  assert.equal(programOf('snap').contact_phone, '1-800-699-9075');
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

test('WIC takes enrollment in OHP, SNAP or TANF above 185%, and a disability keeps it open above 305%', () => {
  // myth-busters-partners.pdf: proof of enrollment in OHP, SNAP or TANF qualifies
  // "regardless of household income"
  // https://www.oregon.gov/odhs/providers-partners/idd/workerguides/odds-medicaid-guide-families.pdf:
  // a child over the income limit "may qualify based on their disability"
  const text = requirementsOf('wic');
  assert.match(text, /enrollment in OHP, SNAP, TANF or FDPIR .*at any income/);
  assert.match(text, /From 185% to 305% it is unknown.*still estimate a value for each child under 5/);
  assert.match(text, /Above 305%.*estimate \$0.*disability.*foster care/);
  assert.doesNotMatch(text, /is no only above/);
});

test('WIC names a recent pregnancy when the household shows no pregnancy or young child', () => {
  // https://www.fna.usda.gov/wic/eligibility: "postpartum (up to 6 months after the end of a pregnancy)"
  const text = requirementsOf('wic');
  assert.match(text, /within six months after the end of a pregnancy/);
  assert.match(text, /With neither it is no, unless a pregnancy ended in the last 6 months: call 211/);
  assert.doesNotMatch(text, /no child under 5 is no/);
});

test('the WIC range covers 11 participants at the average benefit', () => {
  // https://www.fna.usda.gov/sites/default/files/resource-files/25wifyavgfd-costs-12.pdf:
  // Oregon, $54.47 a month. The intake accepts 10 children and one pregnancy answer.
  const { min, max, median } = programOf('wic').estimated_annual_value;
  assert.deepEqual([min, median, max], [27 * 12, Math.round(54.47 * 12), 11 * median]);
  assert.deepEqual(officialRange(programOf('wic')), [min, max]);
});

test('the WIC schedule is labeled as only part of the benefit', () => {
  // The rows are the fruit and vegetable amount; WIC also provides other foods.
  assert.equal(programOf('wic').benefit_schedule?.kind, 'partial_benefit');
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
  assert.match(program.contact_org ?? '', /Oregon Department of Education/);
});

test('school meals above 300% outside or mostly outside Portland stay unknown at $0, except that homelessness meets its route', () => {
  // Same family FAQ: "Children who meet the definition of homeless, runaway, or migrant
  // are eligible for free meals". The intake records housing_status.
  const text = requirementsOf('school-meals');
  assert.match(text, /For any other ZIP, income above 300% is unknown, estimate \$0/);
  assert.match(text, /unhoused household meets the homeless route at any income/);
  assert.match(text, /'staying_with_others' meets it only if it lost its housing/);
});

test('the school meals range covers the 10 children the intake accepts', () => {
  // https://www.govinfo.gov/content/pkg/FR-2026-07-16/html/2026-14252.htm: lunch $4.76, breakfast $2.54
  const { min, max, median } = programOf('school-meals').estimated_annual_value;
  assert.deepEqual([min, median], [Math.round(4.76 * 165), Math.round(7.3 * 165)]);
  assert.equal(max, 10 * median);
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

test('Summer EBT is open for a child age 3 or 4 in Head Start or a participating preschool class', () => {
  // Same page: "Attending a Head Start that participates in NSLP or SBP"
  // https://www.ecfr.gov/current/title-7/subtitle-B/chapter-II/subchapter-A/part-292 § 292.6(b):
  // a child enrolled in a participating school has no minimum age
  const text = requirementsOf('summer-ebt');
  assert.match(text, /only children ages 3 or 4.*unknown, estimate \$0, because.*Head Start/);
  assert.match(text, /every child is under age 3, it is no/);
  assert.doesNotMatch(text, /younger than school age does not qualify/);
});

test('Summer EBT does not send families to a mailing address', () => {
  // Same page: "Email your paper application to summerebtinfo@odhs.oregon.gov"; online June to September
  assert.notEqual(programOf('summer-ebt').application_method, 'mail');
  assert.match(requirementsOf('summer-ebt'), /summerebtinfo@odhs\.oregon\.gov.*next_steps/);
});

// ──── Double Up Food Bucks ────

test('Double Up Food Bucks matches SNAP or Summer EBT', () => {
  // https://doubleuporegon.org/faq/: "If you receive SNAP/EBT-food, P-EBT food and
  // Summer EBT benefits you can use it to get a Double Up match"
  assert.match(requirementsOf('double-up-food-bucks'), /EITHER.*SNAP.*OR.*Summer EBT/);
  assert.doesNotMatch(requirementsOf('double-up-food-bucks'), /sole eligibility/);
});

test('Double Up is worth no more than the benefits the household has to spend', () => {
  // Same FAQ: "a $1 to $1 match", so $120 of Summer EBT earns at most $120
  const text = requirementsOf('double-up-food-bucks');
  assert.match(text, /When the SNAP estimate is above \$0, use the median/);
  assert.match(text, /With only a Summer EBT estimate above \$0, use \$120 a year for each school-aged child/);
  assert.match(text, /When both estimates are \$0, estimate \$0/);
});

test('the Double Up range is $20 matches, from 6 to 52 a year', () => {
  // Same FAQ: "up to $20 each day" and "$20 per transaction"; the visit counts are our assumption
  assert.deepEqual(programOf('double-up-food-bucks').estimated_annual_value, {
    min: 6 * 20,
    max: 52 * 20,
    median: 26 * 20,
  });
});

// ──── TANF ────

test('TANF uses the $10,000 resource limit for everyone', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0015.pdf (5): "the resource
  // limit is $10,000". The rule is temporary, October 1, 2026 – March 28, 2027.
  assert.match(requirementsOf('oregon-tanf'), /\$10,000/);
  assert.match(requirementsOf('oregon-tanf'), /March 28, 2027/);
  assert.doesNotMatch(requirementsOf('oregon-tanf'), /\$2,500/);
});

test('TANF states both income tests and the 50% earnings deduction', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-155-0030.pdf (2)(a) countable income
  // limits and (4)(a) adjusted income limits, for 1 to 10 people
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0160.pdf: 50 percent deduction
  const text = requirementsOf('oregon-tanf');
  const limits = (amounts: number[]): string =>
    amounts.map((amount, i) => `$${amount.toLocaleString('en-US')} for ${i + 1}`).join(', ');
  const countable = [345, 499, 616, 795, 932, 1060, 1206, 1346, 1450, 1622];
  const adjusted = [326, 416, 485, 595, 695, 796, 886, 976, 1039, 1150];
  assert.ok(text.includes(`${limits(countable)}, plus $172 for each additional person`));
  assert.ok(text.includes(`${limits(adjusted)}, plus $110 for each additional person`));
  assert.match(text, /50%/);
});

test('TANF pays the published payment standard by household size', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-155-0030.pdf (5): sizes 1 to 10,
  // then $110 for each additional person
  assert.deepEqual(
    scheduleValues('oregon-tanf'),
    [339, 432, 506, 621, 721, 833, 923, 1030, 1093, 1204],
  );
  assert.equal(programOf('oregon-tanf').benefit_schedule?.per_additional_person, 110);
});

test('the TANF range does not raise a small benefit', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-165-0060.pdf (2): paid from $10 a month
  assert.ok(officialRange(programOf('oregon-tanf'))[0] <= 10 * 12);
});

test('TANF takes a child or a pregnancy', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-120-0510.pdf (2)(a): under 18, or
  // under 19 and in school full time
  // https://ch461rules.odhs.oregon.gov/rules/461-135-0070.pdf (1)(a)(D): an unborn only
  // child counts from the calendar month before the due month
  assert.equal(programOf('oregon-tanf').eligibility.must_have_children_under, undefined);
  assert.match(requirementsOf('oregon-tanf'), /EITHER.*under 19.*OR.*pregnant/);
});

test('TANF names an 18-year-old in school, or a young head of household, when no child is listed', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-120-0510.pdf (2)(a)(B): an 18-year-old in
  // school full time counts, but the intake accepts child ages only through 17
  // https://www.oregon.gov/odhs/cash/pages/tanf.aspx: "18 or younger and head of their household"
  const text = requirementsOf('oregon-tanf');
  assert.match(text, /under 19 and in school full time/);
  assert.match(text, /it is no, unless an 18-year-old at home is in school full time \(for one person: unless they are 18 or younger, or just no at age 60 or older\)/);
  assert.match(text, /18 or younger who heads/);
});

test('TANF names a relative raising a child when income is over a test but below 185% of the poverty level', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-155-0030.pdf (2)(c): a caretaker relative other
  // than a parent is held to 185 percent of the federal poverty level
  // https://ch461rules.odhs.oregon.gov/rules/461-120-0510.pdf (2)(b): "may be any age"
  const text = requirementsOf('oregon-tanf');
  assert.match(text, /unknown, estimate \$0, below 185% of the federal poverty level.*relative who is not the parent can apply for the child alone/);
  assert.match(text, /no, unless, with a child listed and income below 185%, they are raising a relative's child and are not the parent/);
  assert.match(text, /already gets TANF and its earnings are below twice its benefit_schedule amount/);
});

test('TANF gives the smaller payment for a group with only the child', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-155-0030.pdf (5)(b): benefit group with no adult
  const text = requirementsOf('oregon-tanf');
  assert.match(text, /1 child gets \$228 a month in a household of 2, \$180 in a household of 3 or \$167 in a household of 4/);
  assert.match(text, /2 children get \$348 in a household of 3 or \$322 in a household of 4/);
  assert.match(text, /benefit_schedule does not apply/);
});

test('TANF sends Siletz families to their own program first', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-135-0070.pdf (3) and (5)
  assert.match(requirementsOf('oregon-tanf'), /Confederated Tribes of Siletz Indians.*safety concern/);
});

test('TANF names the noncitizens who qualify and leaves other answers open', () => {
  // https://ch461rules.odhs.oregon.gov/rules/461-120-0125.pdf (1) and (2)
  assert.equal(programOf('oregon-tanf').eligibility.citizenship_status, undefined);
  const text = requirementsOf('oregon-tanf');
  for (const group of [/refugee/, /asylum/, /trafficking/, /parole/, /COFA/, /domestic violence/]) {
    assert.match(text, group);
  }
  assert.match(text, /'other'.*unknown/);
});

// ──── Oregon Health Plan ────

test('OHP gives each group of people its own income limit', () => {
  // https://www.oregon.gov/oha/HSD/OHP/Policies/200-0315-030126.pdf (OAR 410-200-0315, March 1, 2026)
  assert.equal(programOf('ohp').eligibility.income_max_pct_fpl, 305);
  const text = requirementsOf('ohp');
  assert.match(text, /child under 19 at or below 305%/);
  assert.match(text, /pregnant person at or below 190%/);
  assert.match(text, /adult age 19 through 64 at or below 138%/);
  assert.match(text, /limit for children only: never apply it to an adult/);
});

test('OHP counts an expected baby in the household size on every route', () => {
  // https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=1742, OAR 410-200-0015(42)
  const text = requirementsOf('ohp');
  const rule = /When is_pregnant is true, compare every route with the limits for the household size plus one/;
  assert.match(text, rule);
  assert.ok(text.search(rule) < text.indexOf('When no route above fits'), 'the rule comes before the fallback');
  assert.match(text, /An expected baby adds no row/);
});

test('OHP names the routes the intake cannot show', () => {
  // https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=1742 (former foster youth, 410-200-0407)
  // https://www.oregon.gov/odhs/rules-policy/cwrules/413-100-en.pdf (children in foster care, 413-100-0430)
  // https://www.oregon.gov/oha/hsd/ohp/pages/bcctp.aspx
  // https://www.oregon.gov/OHA/HSD/OHP/Pages/Dental-Programs.aspx
  const text = requirementsOf('ohp');
  assert.match(text, /When no route above fits, decide in this order/);
  assert.match(text, /in foster care at 18 and are under 26/);
  assert.match(text, /a child is in foster care/);
  assert.match(text, /under 250%, someone under 65 who needs treatment for breast or cervical cancer/);
  assert.match(text, /two or more people up to 305%, name someone who is 18, who counts as a child, or was in foster care at 18 and is under 26/);
  assert.match(text, /is_veteran is true, up to 400%, for a dental-only program/);
});

test('OHP counts a person 60 or older under the 65+ limit wherever it says whom to value', () => {
  const rule = /a person age 60 or older whose income is at or below the limit for 65 and older/;
  const valueRule = programOf('ohp').eligibility.other_requirements?.find((r) => r.startsWith('The value is')) ?? '';
  assert.match(valueRule, rule);
  assert.match(requirementsOf('ohp'), /at or below these limits, estimate a value for that person/);
});

test('OHP never counts the 138% route as met for someone who may be 65', () => {
  // The intake asks about age 60; the adult route ends at 65 (OAR 410-200-0315)
  const text = requirementsOf('ohp');
  assert.match(text, /never count the 138% route as met for someone 60 or older, who may be 65/);
  assert.match(text, /At or below 138%, say in reasoning that they qualify if they are under 65/);
});

test('the dental-only program for veterans opens no other program as OHP', () => {
  // https://www.oregon.gov/OHA/HSD/OHP/Pages/Dental-Programs.aspx: for people who
  // "don't qualify for full OHP benefits"
  for (const id of ['lifeline', 'transportation-wallet']) {
    assert.match(requirementsOf(id), /the veterans' dental-only program does not count as OHP/, id);
  }
});

test('OHP Bridge lists its three conditions and stays unknown', () => {
  // https://www.oregon.gov/oha/hsd/ohp/pages/bridge.aspx
  // https://www.oregon.gov/oha/HSD/OHP/Tools/Bridge-FAQ-EN.pdf (immigration status)
  const text = requirementsOf('ohp');
  assert.match(text, /OHP Bridge covers an adult age 19 through 64 above 138% and up to 200%/);
  assert.match(text, /no access to affordable health insurance/);
  assert.match(text, /U\.S\. citizen, U\.S\. national or lawfully present immigrant/);
  assert.match(text, /DACA recipients cannot get Bridge/);
  assert.match(text, /Bridge is unknown, never yes: estimate \$0/);
});

test('OHP is open at any immigration status outside Bridge', () => {
  // https://www.oregon.gov/oha/hsd/ohp/pages/healthier-oregon.aspx
  assert.equal(programOf('ohp').eligibility.citizenship_status, 'any');
  assert.match(requirementsOf('ohp'), /child, pregnancy and 138% routes are open regardless of immigration status/);
});

test('OHP treats people 65 and older separately, with both years of limits', () => {
  // https://sharedsystems.dhsoha.state.or.us/DHSForms/Served/de5530.pdf (2026)
  // https://ch461rules.odhs.oregon.gov/rules/461-155-0250.pdf (from January 1, 2027)
  // https://ch461rules.odhs.oregon.gov/rules/461-160-0015.pdf (resources)
  const text = requirementsOf('ohp');
  assert.match(text, /\$994 a month for one person or \$1,491 for two through December 31, 2026/);
  assert.match(text, /\$1,029 or \$1,544 from January 1, 2027/);
  assert.match(text, /resources up to \$2,000 or \$3,000/);
  assert.match(text, /someone 60 or older is unknown at any income/);
  assert.match(text, /855-673-2372/);
});

test('OHP explains the 2027 work rules and the renewal change', () => {
  // https://www.oregon.gov/oha/hsd/ohp/pages/federal-changes.aspx
  const text = requirementsOf('ohp');
  assert.match(text, /80 hours a month/);
  assert.match(text, /more than \$580 a month in household income/);
  assert.match(text, /child under 14/);
  assert.match(text, /through June 30, 2027/);
  assert.match(programOf('ohp').renewal_cycle ?? '', /late 2027: every six months/);
});

test('the OHP work rule marks its exemptions as a partial list and says to tell ODHS', () => {
  // https://www.oregon.gov/oha/hsd/ohp/pages/federal-changes.aspx lists SSDI or SSI with "Tell us
  // this applies". It also lists TANF work rules, treatment programs and former foster youth.
  const text = requirementsOf('ohp');
  assert.match(text, /Exempt people, who should tell ODHS, include anyone pregnant/);
  assert.match(text, /getting SSDI or SSI/);
});

test('the OHP work rule counts meeting the SNAP work rules, but not being exempt from them', () => {
  // Same page: "However, if you are exempt from SNAP work rules, you still need to meet OHP's
  // work or activity rules or qualify for a different exemption."
  assert.match(
    requirementsOf('ohp'),
    /Meeting the SNAP work rules counts for OHP too, but being exempt from them does not: that person must still meet the OHP rule or have an OHP exemption/,
  );
});

test('OHP sends people to the application line, not the member line', () => {
  // https://www.oregon.gov/oha/hsd/ohp/pages/apply.aspx
  assert.equal(programOf('ohp').contact_phone, '1-800-699-9075');
  assert.match(programOf('ohp').application_url, /\/ohp\/pages\/apply\.aspx$/);
  assert.deepEqual(programOf('ohp').info_urls, ['https://benefits.oregon.gov/']);
});

test('OHP is valued per covered person at the 2027 rates', () => {
  // https://www.oregon.gov/oha/ERD/Pages/Oregon-Health-Plan-rates-for-2027-released-10.19.2026.aspx
  // https://www.oregon.gov/oha/FOD/FODOHPRates/CY27%20OR%20CCO%20Rate%20Certification_Final.pdf, table 1
  const youngChild = Math.round(266.45 * 12);
  const olderChild = Math.round(316.67 * 12);
  const adult = Math.round(627.68 * 12);
  assert.deepEqual(scheduleValues('ohp'), [youngChild, olderChild, adult, 12 * adult]);
  assert.match(programOf('ohp').benefit_schedule?.description ?? '', /average for all members, children included/);
  assert.deepEqual(programOf('ohp').estimated_annual_value, {
    min: youngChild,
    max: 2 * adult + 2 * olderChild,
    median: adult,
  });
});

// ──── ERDC child care ────

test('ERDC does not require a job', () => {
  // https://www.oregon.gov/delc/programs/pages/erdc.aspx
  // https://www.oregon.gov/delc/programs/pages/copays-billing.aspx: "Students no longer need to work"
  assert.equal(programOf('erdc').eligibility.employment_required, undefined);
  const text = requirementsOf('erdc');
  for (const activity of [/working/, /going to school/i, /TANF/, /medical leave/, /Child Welfare/]) {
    assert.match(text, activity);
  }
  assert.match(text, /A job is not required/);
  assert.match(text, /Any other answer is unknown: estimate \$0/);
});

test('ERDC leaves a second adult’s activity open but still estimates a value', () => {
  // OAR 414-175-0023, https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=7871
  const text = requirementsOf('erdc');
  assert.match(text, /With one adult in the home .*an employed or self-employed answer is yes/);
  assert.match(text, /With two or more adults it is unknown, because the other parent's activity is not known.*still estimate a value/);
});

test('ERDC has no income limit for families in certain Child Welfare programs', () => {
  // OAR 414-175-0025(3)(c), https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=7871
  const text = requirementsOf('erdc');
  assert.match(text, /foster care, guardianship or other Child Welfare services, which can have no income limit/);
  assert.match(text, /At or below 200% of the federal poverty level, families with a TA-DVS .*referred by Child Welfare skip it/);
});

test('ERDC takes a teenager only in special circumstances', () => {
  // https://www.oregon.gov/delc/programs/pages/erdc.aspx
  assert.equal(programOf('erdc').eligibility.must_have_children_under, 18);
  assert.match(requirementsOf('erdc'), /under 13, or age 13 through 17.*special circumstances.*unknown, estimate \$0/);
});

test('ERDC gives the starting and the ongoing income limits', () => {
  // OAR 414-175-0050, https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=7871
  const { eligibility } = programOf('erdc');
  assert.equal(eligibility.income_max_pct_fpl, 200);
  const text = requirementsOf('erdc');
  assert.match(text, /larger than 8 uses the limit for 8, which is \$9,287 a month/);
  assert.match(text, /250% of the federal poverty level or 85% of state median income, whichever is higher/);
  for (const limit of ['$5,926', '$7,321', '$8,715', '$10,109', '$11,504', '$11,765', '$12,026']) {
    assert.ok(text.includes(limit), limit);
  }
});

test('the ERDC copay table gives the limits for a family of 4, and tops out at the exit limits', () => {
  // https://www.oregon.gov/delc/programs/pages/copays-billing.aspx
  const rows = programOf('erdc').benefit_schedule?.amounts ?? [];
  const limits = (size: string) =>
    rows.flatMap(({ condition, value }) => {
      const limit = new RegExp(`(?:Under |; )${size}: \\$([\\d,]+)`).exec(condition)?.[1];
      return limit ? [[value, Number(limit.replace(',', ''))]] : [];
    });
  assert.deepEqual(limits('4'), [[0, 2750], [5, 4125], [10, 4813], [20, 5500], [60, 6188], [120, 8715]]);
  const top = ['2', '3', '4', '5', '6', '7', '8 or more'].map((size) => limits(size).at(-1)?.[1]);
  assert.deepEqual(top, [5926, 7321, 8715, 10109, 11504, 11765, 12026]);
});

test('ERDC is open at any immigration status', () => {
  // https://www.oregon.gov/delc/programs/pages/erdc.aspx
  assert.equal(programOf('erdc').eligibility.citizenship_status, 'any');
  assert.match(requirementsOf('erdc'), /Children qualify regardless of immigration status/);
});

test('ERDC says the waitlist is active and what changes on January 1, 2027', () => {
  // https://www.oregon.gov/delc/programs/pages/erdc.aspx
  const text = requirementsOf('erdc');
  assert.match(text, /active waitlist/);
  assert.match(text, /a place is not guaranteed/);
  assert.match(text, /TA-DVS/);
  assert.match(text, /Through December 31, 2026, families that get TANF.*starting January 1, 2027, they do not/);
  assert.match(programOf('erdc').processing_time, /waitlist/);
});

test('the ERDC range comes from the Portland provider rates', () => {
  // https://www.oregon.gov/delc/programs/pages/rates.aspx (Group Area A, registered family)
  const preschool = 1033.33 * 12;
  assert.deepEqual(programOf('erdc').estimated_annual_value, {
    min: 700 * 12,
    max: Math.round(preschool * 4),
    median: Math.round(preschool),
  });
  assert.match(requirementsOf('erdc'), /Count at most four children/);
});

// ──── Preschool for All ────

test('Preschool for All goes by age on September 1, not age now', () => {
  // https://multco.us/info/families-preschool-all
  assert.equal(programOf('multco-preschool-for-all').eligibility.must_have_children_under, undefined);
  const text = requirementsOf('multco-preschool-for-all');
  assert.match(text, /3 or 4 years old on September 1 of the preschool year/);
  assert.match(text, /With no child who is 3 or 4 now, a child who is 2 or 5 makes this unknown, estimate \$0/);
  assert.match(text, /turned 5 after September 1, 2026, still qualifies/);
  assert.match(text, /turns 3 by September 1, 2027, can apply for 2027-28/);
  assert.match(text, /no child age 2 through 5, it is no/);
  assert.match(text, /3 now is yes, but the estimate applies to 2026-27 only if the child was 3 by September 1, 2026: say so in reasoning/);
});

test('Preschool for All pays the FY 2027 seat rates', () => {
  // https://multco.us/file/25205a-27_adopted.pdf/download
  assert.deepEqual(scheduleValues('multco-preschool-for-all'), [18228, 26004, 2 * 18228, 2 * 26004]);
  assert.deepEqual(programOf('multco-preschool-for-all').estimated_annual_value, {
    min: 18228,
    max: 26004,
    median: (18228 + 26004) / 2,
  });
});

test('Preschool for All does not ask enrolled families to reapply', () => {
  // https://multco.us/info/provider-frequently-asked-questions
  const cycle = programOf('multco-preschool-for-all').renewal_cycle ?? '';
  assert.match(cycle, /reenrolled automatically/);
  assert.doesNotMatch(cycle, /reapply each/);
});

test('Preschool for All gives the application help line first', () => {
  // https://multco.us/programs/preschool-all
  assert.match(programOf('multco-preschool-for-all').contact_phone ?? '', /^503-988-7818/);
});

// ──── SUN Community Schools ────

test('SUN is open to all ages', () => {
  // https://multco.us/programs/sun-community-schools, "Who can participate?"
  assert.equal(programOf('sun-service-system').eligibility.must_have_children_under, undefined);
  const text = requirementsOf('sun-service-system');
  assert.match(text, /open to people of all ages/);
  assert.match(text, /Never mark a household no because it has no children/);
  assert.match(text, /With no child that age, estimate \$0/);
});

test('SUN is valued at what the county spends for each child served', () => {
  // https://multco.us/file/25145a-27_adopted.pdf/download
  const perChild = Math.round(11861201 / 16000);
  assert.deepEqual(programOf('sun-service-system').estimated_annual_value, {
    min: perChild,
    max: 3 * perChild,
    median: perChild,
  });
  assert.deepEqual(officialRange(programOf('sun-service-system')), [perChild, 10 * perChild]);
});

test('SUN gives a phone number the county publishes', () => {
  // https://multco.us/programs/sun-community-schools (page footer)
  // The card links this text as a phone number, so it holds nothing else.
  assert.equal(programOf('sun-service-system').contact_phone, '503-823-4000 (county information line)');
  assert.match(
    requirementsOf('sun-service-system'),
    /Next step: .*site manager.*multco\.us\/file\/sun_community_school_contact_list-0\/download/,
  );
});

// ──── ADRC Helpline ────

test('the ADRC Helpline has no dollar value', () => {
  // https://multco.us/info/aging-and-disability-resource-connection-helpline: a phone line, no amounts
  assert.deepEqual(programOf('advsd').estimated_annual_value, { min: 0, max: 0, median: 0 });
  assert.match(requirementsOf('advsd'), /always estimate \$0/);
});

test('the ADRC Helpline answers everyone, day and night', () => {
  // https://multco.us/info/aging-and-disability-resource-connection-helpline
  assert.match(requirementsOf('advsd'), /all ages, incomes and abilities/);
  assert.match(programOf('advsd').processing_time, /24 hours a day/);
});

// ──── Multnomah County eviction prevention ────

test('eviction prevention keeps both programs open to the people they serve', () => {
  // https://multco.us/info/eviction-prevention: STRA covers mortgages and hotel vouchers
  const { eligibility } = programOf('multco-eviction-prev');
  assert.equal(eligibility.must_be_renter, undefined);
  assert.equal(eligibility.triggered_by_event, undefined);
  const text = requirementsOf('multco-eviction-prev');
  assert.match(text, /renters who have an eviction notice/);
  assert.match(text, /homeless or at risk of homelessness, whether they rent, own or have no home/);
  assert.match(text, /renter with no notice, or someone staying with others, is unknown, estimate \$0/);
});

test('eviction prevention names the notices and sends a 10-day notice to 211', () => {
  // https://multco.us/info/eviction-prevention and
  // https://multco.us/info/get-help-rent-or-eviction-notice
  const text = requirementsOf('multco-eviction-prev');
  assert.match(text, /written notice to vacate/);
  assert.match(text, /within the next 21 days/);
  assert.match(text, /10-day termination notice.*call 211 right away/);
  assert.match(text, /rapid response rent assistance, though funds are limited and not guaranteed/);
  assert.match(text, /10 days to pay the rent before the landlord can go to court/);
  assert.match(text, /888-585-9638/);
});

test('eviction prevention gives an unhoused household its own reason for unknown', () => {
  // https://multco.us/info/eviction-prevention: STRA is for households "experiencing homelessness"
  assert.match(
    requirementsOf('multco-eviction-prev'),
    /unhoused household fits the STRA description, but help is limited and the county publishes no STRA amount: unknown, estimate \$0/,
  );
});

test('eviction prevention gives both ways to measure income and the weekly limit', () => {
  // https://multco.us/info/how-access-emergency-rent-assistance
  const text = requirementsOf('multco-eviction-prev');
  assert.match(text, /current gross income.*full calendar year before intake/);
  assert.match(text, /help is not guaranteed/);
  assert.match(text, /call again the next week/);
});

test('eviction prevention uses the current page and leaves energy bills to LIHEAP', () => {
  // https://multco.us/info/eviction-prevention
  const program = programOf('multco-eviction-prev');
  assert.equal(program.application_url, 'https://multco.us/info/eviction-prevention');
  assert.doesNotMatch(JSON.stringify(program), /energy/i);
});

test('eviction prevention is valued at the published average payment', () => {
  // https://www.portland.gov/phb/news/2026/6/2/city-and-county-bolster-emergency-rent-assistance-efforts-5m
  const average = 4_500_000 / 1000;
  assert.deepEqual(programOf('multco-eviction-prev').estimated_annual_value, {
    min: average,
    max: average,
    median: average,
  });
});

// ──── Portland renter relocation assistance ────

test('renter relocation starts at a 10% increase and has no landlord size rule', () => {
  // https://www.portland.gov/phb/rental-services/renter-relocation-assistance:
  // "Rent increase of 10% or more over a 12-month period"
  assert.match(requirementsOf('pdx-renter-relocation'), /10% or more/);
  assert.doesNotMatch(requirementsOf('pdx-renter-relocation'), /2 or more|two or more|2\+/i);
  assert.match(ELIGIBILITY_SYSTEM_PROMPT, /rent increase of 10% or more/);
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /rent increase >10%/);
});

test('renter relocation names all five events and leaves an eviction notice open', () => {
  // https://www.portland.gov/phb/rental-services/renter-relocation-assistance
  assert.equal(programOf('pdx-renter-relocation').eligibility.triggered_by_event, undefined);
  const text = requirementsOf('pdx-renter-relocation');
  assert.match(text, /no-cause eviction/);
  assert.match(text, /not renewing a fixed-term lease/);
  assert.match(text, /qualified landlord reason/);
  assert.match(text, /substantial change of lease terms/);
});

test('renter relocation names the events the intake does not ask about', () => {
  // The intake asks only about a rent increase and an eviction notice, two of the five events.
  const text = requirementsOf('pdx-renter-relocation');
  assert.match(text, /rent increase of 10% or more is yes/);
  assert.match(text, /eviction notice is unknown, estimate \$0, because a notice for cause .*does not count/);
  assert.match(text, /unless the landlord did not renew the lease, ended it for a landlord reason, or changed its terms/);
});

test('renter relocation names who is exempt, including regulated affordable housing', () => {
  // https://www.portland.gov/code/30/01/085, subsections I.1, I.2, I.3 and I.8
  const text = requirementsOf('pdx-renter-relocation');
  assert.match(text, /must not live with the landlord or rent week to week/);
  assert.match(text, /Most exemptions need a city acknowledgment letter/);
  assert.match(text, /Regulated affordable housing needs no letter.*own share rises less than 10%.*income or program rules/);
  assert.match(text, /does not cover terminations, or voucher holders in market-rate homes/);
});

test('renter relocation gives the request and payment deadlines for each kind of event', () => {
  // https://www.portland.gov/code/30/01/085, subsections B and D
  const text = requirementsOf('pdx-renter-relocation');
  assert.match(text, /within 45 days of receiving the notice/);
  assert.match(text, /within 31 days of the request/);
  assert.match(text, /at least 45 days before the tenancy ends/);
  assert.match(text, /Rent increase or lease change:.*Within six months.*pay it back.*or give notice/);
  assert.match(text, /not certified mail/);
  assert.match(programOf('pdx-renter-relocation').processing_time, /31 days/);
});

test('renter relocation uses the middle of the four amounts when bedrooms are unknown', () => {
  // https://www.portland.gov/code/30/01/085: $2,900, $3,300, $4,200 and $4,500
  assert.deepEqual(scheduleValues('pdx-renter-relocation'), [2900, 3300, 4200, 4500]);
  const { min, max, median } = programOf('pdx-renter-relocation').estimated_annual_value;
  assert.deepEqual([min, median, max], [2900, (3300 + 4200) / 2, 4500]);
});

// ──── Portland inclusionary housing ────

test('inclusionary housing tests income only and is open to people who do not rent now', () => {
  // https://www.portland.gov/phb/inclusionary-housing/affordability-requirements:
  // "Program eligibility is determined using income limits."
  const { eligibility } = programOf('inclusionary-housing');
  assert.equal(eligibility.must_be_renter, undefined);
  assert.equal(eligibility.income_max_annual, undefined);
  assert.equal(eligibility.income_basis, 'ami');
  assert.equal(eligibility.income_max_pct, 80);
  assert.equal(programOf('inclusionary-housing').contact_phone, '503-823-9042');
});

test('inclusionary housing is open to people who live outside Portland now', () => {
  // https://www.portland.gov/policies/housing/program-specific-administrative-rules/hou-304-inclusionary-housing-program:
  // owners check income before move-in; no rule covers where the applicant lives now.
  assert.equal(programOf('inclusionary-housing').eligibility.must_reside_in, undefined);
  assert.match(
    requirementsOf('inclusionary-housing'),
    /apartments are in Portland, but applicants do not have to live in Portland already/,
  );
});

test('inclusionary housing shows no saving to a household that pays no market rent', () => {
  assert.match(
    requirementsOf('inclusionary-housing'),
    /owns its home, is unhoused or is staying with others can qualify, but estimate \$0/,
  );
});

test('inclusionary housing offers the purchase route only up to 100% of median, with its savings limit', () => {
  // https://www.portland.gov/policies/housing/program-specific-administrative-rules/hou-304-inclusionary-housing-program:
  // "100 percent MFI for an 80 percent MFI IH Program option"; "Not hold liquid assets after
  // closing that total more than $20,000"
  const text = requirementsOf('inclusionary-housing');
  assert.match(text, /Above 80% and up to 100% it is no, unless they want to buy a home.*\$20,000 in savings after closing/);
  assert.match(text, /Above 100% it is just no/);
});

test('inclusionary housing treats an open unit as unknown and still gives an estimate', () => {
  // https://www.portland.gov/phb/inclusionary-housing: a list of buildings, no central application
  assert.match(
    requirementsOf('inclusionary-housing'),
    /Whether a unit is open is always unknown.*still give the estimate/,
  );
});

test('inclusionary housing savings are HUD fair market rent minus the 60% rent limit', () => {
  // Rent limits: https://www.portland.gov/phb/inclusionary-housing/affordability-requirements
  // Fair market rents, FY 2027: https://www.huduser.gov/portal/datasets/fmr/fmr2027/FY2027_FMR_Schedule.pdf
  const fairMarketRent = [1527, 1633, 1878, 2550, 3069];
  const rentLimit60 = [1348, 1444, 1732, 2001, 2233];
  const rentLimit80 = [1797, 1925, 2310, 2669, 2977];
  const savings = fairMarketRent.map((rent, i) => (rent - rentLimit60[i]) * 12);
  assert.deepEqual(scheduleValues('inclusionary-housing'), savings);
  assert.deepEqual(programOf('inclusionary-housing').estimated_annual_value, {
    min: 0,
    max: Math.max(...savings),
    median: savings[1],
  });
  // The 80% limit is above HUD's rent for a studio to three bedrooms, so it saves nothing there.
  assert.ok(rentLimit80.slice(0, 4).every((limit, i) => limit > fairMarketRent[i]));
  // On four bedrooms, the size for six or more people, it is a little below.
  const text = requirementsOf('inclusionary-housing');
  const saving80 = (fairMarketRent[4] - rentLimit80[4]) * 12;
  assert.match(text, /Above 60%.*estimate \$0 for up to five people/);
  assert.ok(text.includes(`$${saving80.toLocaleString('en-US')} for six or more`));
});

// ──── Community Energy Project ────

test('CEP keeps income from 50% to 80% AMI open, and names the retrofit program above that', () => {
  // https://www.communityenergyproject.org/portland-home-retrofits: "Depending on funding and
  // eligibility, households may qualify"; its example limits run to 100% AMI, with no cutoff.
  const text = requirementsOf('cep-weatherization');
  assert.match(text, /From 50% to 80% income is unknown/);
  assert.match(text, /Above 80% it is no, unless the free retrofit program accepts them/);
  assert.match(text, /Portland Home Retrofits.*does not publish its income limit/);
});

test('CEP home repairs need an owner at 50% AMI, with some accepted up to 80%', () => {
  // https://www.communityenergyproject.org/home-and-energy-repairs: "Own and occupy their homes",
  // "Earn 50% of median income or less (situationally up to 80% MFI)"
  const { eligibility } = programOf('cep-weatherization');
  assert.equal(eligibility.must_be_homeowner, true);
  assert.equal(eligibility.income_basis, 'ami');
  assert.equal(eligibility.income_max_pct, 50);
  assert.match(requirementsOf('cep-weatherization'), /own the home and live in it/);
  assert.match(requirementsOf('cep-weatherization'), /households up to 80% are accepted/);
});

test('CEP leaves the age test open because the intake cannot show ages 55 to 59', () => {
  // https://www.communityenergyproject.org/home-and-energy-repairs: "Are 55 or older and/or have a disability"
  assert.match(
    requirementsOf('cep-weatherization'),
    /EITHER.*55 or older.*OR.*disability.*60 or older.*neither reported this is unknown/,
  );
});

test('CEP names the separate retrofit program and its own phone number', () => {
  // https://www.communityenergyproject.org/portland-home-retrofits
  const text = requirementsOf('cep-weatherization');
  assert.match(text, /Portland Home Retrofits/);
  assert.match(text, /971-544-8710/);
  assert.match(text, /lists no age or disability rule/);
});

test('CEP has no dollar value, because the nonprofit publishes none', () => {
  // https://www.communityenergyproject.org/home-and-energy-repairs
  assert.deepEqual(programOf('cep-weatherization').estimated_annual_value, { min: 0, max: 0, median: 0 });
  assert.match(requirementsOf('cep-weatherization'), /always estimate \$0/);
});

// ──── Property tax deferral ────

const PORTLAND_TAX_RATE = 27.5984; // per $1,000, levy code 001, https://multco.us/file/2026-2027-levy-code-rates/download

test('property tax deferral is described as a loan with a lien and 6% interest', () => {
  // https://www.oregon.gov/dor/programs/property/pages/senior-and-disabled-property-tax-deferral-program.aspx
  const program = programOf('senior-prop-tax-deferral');
  assert.match(JSON.stringify(program), /loan.*6%/i);
  assert.match(program.description, /loan/);
  assert.match(requirementsOf('senior-prop-tax-deferral'), /lien.*6% simple interest.*The taxes, interest and lien fees must be repaid/);
});

test('property tax deferral needs five years of owning and living in the home', () => {
  // https://www.oregon.gov/dor/forms/FormsPubs/deferral-disabled-senior_490-015-1.pdf:
  // "owned and lived on the property for at least the last five full years ending April 15"
  assert.match(requirementsOf('senior-prop-tax-deferral'), /last five full years.*unknown/);
});

test('property tax deferral caps the home value by county and years owned', () => {
  // 2027 RMV table, Multnomah County, linked from the DOR deferral page
  const text = requirementsOf('senior-prop-tax-deferral');
  assert.match(text, /\$767,805 in Multnomah County in 2027/);
  assert.match(text, /\$1,279,675 at 25 years/);
});

test('property tax deferral needs federal disability benefits or age 62, which the intake cannot show', () => {
  // Same booklet: "62 years old or older, or Disabled and receiving or eligible to
  // receive federal Social Security Disability benefits"
  assert.match(
    requirementsOf('senior-prop-tax-deferral'),
    /EITHER.*62 or older.*OR.*Social Security Disability benefits.*60 or older.*unknown/,
  );
});

test('property tax deferral dates its 2027 limits and lists the real paperwork', () => {
  const program = programOf('senior-prop-tax-deferral');
  assert.equal(program.eligibility.income_max_annual, 74000);
  assert.match(requirementsOf('senior-prop-tax-deferral'), /2027 limits: 2026 income of \$74,000 or less.*\$500,000.*unknown/);
  const documents = program.documents_required.join(' | ');
  assert.match(documents, /property tax statement/);
  assert.match(documents, /award letter/);
  // Booklet: "Include a copy of your most recent reverse mortgage statement"
  assert.match(documents, /most recent reverse mortgage statement/);
  assert.doesNotMatch(documents, /OR-RMI|Online application/);
});

test('property tax deferral counts only the income of the applicants and their spouses', () => {
  // https://www.oregon.gov/dor/programs/property/pages/senior-and-disabled-property-tax-deferral-program.aspx:
  // "income of the applicant(s) and their spouse(s) that reside in the home"
  const text = requirementsOf('senior-prop-tax-deferral');
  assert.match(text, /Only the income of the owners who apply and their spouses counts/);
  assert.match(text, /Over \$74,000 with another adult in the home is unknown, estimate \$0/);
  // The 2027 booklet sets the limit for every 2027 application, so no margin is left open.
  assert.match(text, /only adult, income above \$74,000 is no, unless their 2026 income was \$74,000 or less/);
  assert.doesNotMatch(text, /5% over/);
});

test('property tax deferral covers co-owners, the deed, fire insurance and reverse mortgages', () => {
  // Booklet: "If you own the property with someone else, all owners must apply jointly"
  const text = requirementsOf('senior-prop-tax-deferral');
  assert.match(text, /other than a spouse is also on the deed, every owner must apply and qualify/);
  assert.match(text, /in the owner's own name/);
  assert.match(text, /insured for fire/);
  assert.match(text, /reverse mortgage, which usually rules the home out/);
});

test('property tax deferral gives the filing window without the late fee formula', () => {
  const text = requirementsOf('senior-prop-tax-deferral');
  assert.match(text, /January 1 and April 15.*through December 1 with a fee/);
  assert.doesNotMatch(text, /\$1[89]0/);
});

test('property tax deferral is valued at a Portland tax bill', () => {
  // Assessed value is 49.9% of market value: https://multco.us/file/2026-2027_changed_property_ratios.pdf/download
  // Median homeowner pays $310 on a $1.40 levy: https://www.portland.gov/parks/parks-levy
  const taxOnMarketValue = (value: number) => Math.round((value * 0.499 * PORTLAND_TAX_RATE) / 1000);
  assert.deepEqual(programOf('senior-prop-tax-deferral').estimated_annual_value, {
    min: taxOnMarketValue(310_500),
    max: taxOnMarketValue(1_279_675),
    median: Math.round((310 / 1.4) * PORTLAND_TAX_RATE),
  });
});

// ──── Disabled veteran and surviving spouse property tax exemption ────

test('the veterans exemption stays open to a surviving spouse or partner', () => {
  // https://www.oregon.gov/dor/forms/FormsPubs/veteran-spouse-exemption_310-676.pdf:
  // "even though your spouse/partner wasn't disabled or never filed a claim"
  assert.equal(programOf('veterans-prop-tax-exempt').eligibility.must_be_veteran, undefined);
  const text = requirementsOf('veterans-prop-tax-exempt');
  assert.match(text, /EITHER.*40% or more.*OR.*surviving spouse or registered domestic partner/);
  assert.match(text, /even if the veteran was not disabled/);
  assert.match(text, /no veteran but someone 60 or older: unknown/);
  assert.match(text, /^Qualify.* \| Must own the home: any other housing answer is no/);
  assert.match(text, /Confirm: the person lives in the home/);
  assert.doesNotMatch(text, /Confirm: the person owns/);
});

test('the veterans exemption never reads the household citizenship answer as a no', () => {
  // Same publication, "Who is a veteran?": the citizenship and service rules are about the veteran.
  const text = requirementsOf('veterans-prop-tax-exempt');
  assert.match(text, /Confirm:.*For a veteran, not a surviving spouse, also: U\.S\. citizen/);
  assert.match(text, /Write no separate citizenship requirement/);
});

test('the veterans exemption links to a page that serves both groups', () => {
  // https://multco.us/info/exemptions-special-assessments-deferrals links to each claim page
  const { application_url, info_urls } = programOf('veterans-prop-tax-exempt');
  assert.equal(application_url, 'https://multco.us/info/exemptions-special-assessments-deferrals');
  assert.deepEqual(info_urls, [
    'https://multco.us/info/disabled-veteran-exemption',
    'https://multco.us/info/veterans-surviving-spouse-exemption',
  ]);
});

test('the veterans exemption amounts name who gets each one and the tax year', () => {
  // Same publication, January 2026: $27,092 or $32,512, up 3 percent each year
  const schedule = programOf('veterans-prop-tax-exempt').benefit_schedule;
  assert.deepEqual(scheduleValues('veterans-prop-tax-exempt'), [27092, 32512]);
  assert.match(schedule?.description ?? '', /2026-27.*3% each year/);
  assert.match(
    schedule?.amounts[0].condition ?? '',
    /any eligible surviving spouse or partner, even if the veteran was not disabled/,
  );
  assert.doesNotMatch(JSON.stringify(schedule), /active duty|National Guard/);
});

test('the veterans exemption is valued at the exempt amount times Portland tax rates', () => {
  // https://multco.us/file/2026-2027-levy-code-rates/download: lowest Portland rate is code 006
  const LOWEST_PORTLAND_TAX_RATE = 23.6845;
  assert.deepEqual(programOf('veterans-prop-tax-exempt').estimated_annual_value, {
    min: Math.round((27092 * LOWEST_PORTLAND_TAX_RATE) / 1000),
    max: Math.round((32512 * PORTLAND_TAX_RATE) / 1000),
    median: Math.round((27092 * PORTLAND_TAX_RATE) / 1000),
  });
});

test('the veterans exemption pairs the Department of Revenue with its own phone number', () => {
  // Same publication, "Do you have questions or need help?"
  const program = programOf('veterans-prop-tax-exempt');
  assert.equal(program.contact_org, 'Oregon Department of Revenue');
  assert.equal(program.contact_phone, '503-378-4988 or 800-356-4222');
});

// ──── Oregon earned income credit ────

test('Oregon EITC pays 14% or 17% of the 2026 federal credit', () => {
  // https://www.oregonlegislature.gov/bills_laws/lawsstatutes/2026orlaw0142.pdf, sections 3 and 10
  // Federal credits: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf
  assert.match(requirementsOf('oregon-eitc'), /14%.*17%/);
  assert.match(programOf('oregon-eitc').description, /14%.*17%/);
  assert.doesNotMatch(requirementsOf('oregon-eitc'), /\b9% of it|\$966/);
  const largest = [664, 4427, 7316, 8231].map((credit) => Math.round(credit * 0.14));
  const largestUnder3 = [4427, 7316, 8231].map((credit) => Math.round(credit * 0.17));
  const usd = (value: number) => `$${value.toLocaleString('en-US')}`;
  for (const value of [...largest, ...largestUnder3]) {
    assert.ok(requirementsOf('oregon-eitc').includes(usd(value)), `missing ${usd(value)}`);
  }
  assert.equal(programOf('oregon-eitc').estimated_annual_value.median, largest[1]);
});

test('the Oregon EITC worked example matches its own formula', () => {
  // Two children, $48,000, not married: $7,316 - 21.06% x ($48,000 - $23,890)
  const federal = 7316 - 0.2106 * (48_000 - 23_890);
  assert.ok(requirementsOf('oregon-eitc').includes(`about $${Math.round(federal * 0.14)} Oregon`));
});

test('Oregon EITC names part-year earnings to a retired person only when income is within the limit', () => {
  assert.match(
    requirementsOf('oregon-eitc'),
    /retired with income within the limit: unless part of it was earned from work this year; over the limit, just no/,
  );
});

test('Oregon EITC is open to people who file with an ITIN', () => {
  // https://www.oregon.gov/dor/programs/individuals/pages/credits.aspx, "Oregon EIC for ITIN filers"
  assert.match(requirementsOf('oregon-eitc'), /ITIN.*OR-EIC-ITIN/);
  assert.match(programOf('oregon-eitc').documents_required.join(' | '), /ITIN/);
});

// ──── Oregon Kids Credit ────

test('Oregon Kids Credit uses the 2026 figures and closes at the income limit', () => {
  // https://www.oregon.gov/dor/programs/individuals/pages/credits.aspx, December 31, 2026:
  // "For 2026, if your adjusted gross income (AGI) ... is $27,250 or less, the full credit is
  // $1,050 per child"; "the credit is zero if your income is $32,250 or more"
  const text = requirementsOf('oregon-kids-credit');
  assert.match(text, /2026 figures.*\$27,250 or less.*\$0 at \$32,250 or more/);
  assert.match(programOf('oregon-kids-credit').description, /2026/);
  assert.match(programOf('oregon-kids-credit').benefit_schedule?.description ?? '', /\$27,250.*2026/);
  // The 2025 figures and the margin that covered the wait for 2026 are gone.
  assert.doesNotMatch(JSON.stringify(programOf('oregon-kids-credit')), /2025|26,550|31,?550|33,100|5% over|not published/);
});

test('Oregon Kids Credit goes by age on December 31 of the tax year', () => {
  // https://www.oregonlegislature.gov/bills_laws/ors/ors315.html, ORS 315.273(1)(a):
  // "under the age of six years at the close of the tax year"
  assert.match(
    requirementsOf('oregon-kids-credit'),
    /December 31 of the tax year.*turned 6 after December 31, 2026 still counts on a 2026 return/,
  );
});

test('Oregon Kids Credit gives the reduction so a partial credit can be worked out', () => {
  // ORS 315.273(4): divide the income over the threshold by 5,000
  assert.match(requirementsOf('oregon-kids-credit'), /\$5,000/);
  // Not the midpoint ($29,750), where using the share backward gives the same answer.
  const partial = Math.round(1050 * (1 - (31_250 - 27_250) / 5000));
  assert.ok(requirementsOf('oregon-kids-credit').includes(`at $31,250: $${partial} per child`));
});

// ──── PGE bill discount ────

test('PGE gives the larger discount to the lower income, in five bands', () => {
  // PGE Schedule 18 (linked in data/sources.json): "A 0-5% 80%, B 6-15% 50%,
  // C 16-30% 25%, D 31-45% 20%, E 46-60% 15%"
  assert.deepEqual(scheduleValues('pge-iqbd'), [80, 50, 25, 20, 15]);
  assert.deepEqual(bandEdges('pge-iqbd'), [5, 15, 30, 45, 60]);
});

test('the PGE range is each discount applied to a typical bill', () => {
  // PR-202633, from January 1, 2027: "decrease by about $4.69 or 2.8 percent"
  assertDiscountRange('pge-iqbd', 4.69 / 0.028 - 4.69);
});

test('PGE keeps its two-year term, both ends of its range and its company name', () => {
  // https://portlandgeneral.com/income-qualified-bill-discount: "The discount will last for two years"
  const program = programOf('pge-iqbd');
  assert.equal(program.renewal_cycle, 'Every two years');
  assert.match(program.description, /15% to 80%/);
  assert.equal(program.short_name, 'PGE Bill Discount');
});

test('PGE says how to treat an account the intake never asks about', () => {
  assert.match(requirementsOf('pge-iqbd'), /does not say which company.*unknown but still estimate.*unhoused or staying with others, estimate \$0/);
});

test('PGE asks for no proof of income to apply', () => {
  // https://portlandgeneral.com/income-qualified-bill-discount: "No financial documents are required."
  const documents = programOf('pge-iqbd').documents_required.join(' | ');
  assert.doesNotMatch(documents, /^Proof of income|\| Proof of income/);
  assert.match(documents, /No proof of income is needed to apply/);
});

// ──── Pacific Power bill discount ────

test('Pacific Power gives 80, 40 or 20 percent off by income band', () => {
  // Pacific Power Schedule 7 (linked in data/sources.json): "0-10% 80%, 11-20% 40%, 21-60% 20%"
  assert.deepEqual(scheduleValues('pacific-power-lid'), [80, 40, 20]);
  assert.deepEqual(bandEdges('pacific-power-lid'), [10, 20, 60]);
  assert.match(programOf('pacific-power-lid').description, /20% to 80%/);
});

test('the Pacific Power range is each discount applied to a typical bill', () => {
  // PR-202634, from January 1, 2027: "decrease by about $4.55 or 3.1 percent"
  assertDiscountRange('pacific-power-lid', 4.55 / 0.031 - 4.55);
});

test('Pacific Power states its past-due help by discount level', () => {
  // https://www.pacificpower.net/my-account/payments/bill-payment-assistance/oregon-arrearage-management.html
  assert.match(requirementsOf('pacific-power-lid'), /up to \$500 forgiven at the 80% discount or \$250 at the 40% discount/);
});

// ──── NW Natural bill discount ────

test('NW Natural sets its Oregon discount by percent of state median income, for every household size', () => {
  // https://www.nwnatural.com/account/bill-discount-program: a family of four gets
  // 85% to $19,388, 50% to $38,775, 30% to $58,163, 15% to $77,550
  assert.deepEqual(scheduleValues('nw-natural-bill-discount'), [85, 50, 30, 15]);
  const edges = bandEdges('nw-natural-bill-discount');
  assert.deepEqual(edges, [15, 30, 45, 60]);
  const familyOfFour = edges.map((pct) => INCOME_TABLES['smi-ffy2027'].columns[pct][3]);
  assert.deepEqual(familyOfFour, [19388, 38775, 58163, 77550]);
  assert.doesNotMatch(JSON.stringify(programOf('nw-natural-bill-discount')), /Washington|18,454/);
});

test('the NW Natural range is each discount applied to a typical bill', () => {
  // PR-202625: "$6.30 a month, or about 7.3 percent"
  assertDiscountRange('nw-natural-bill-discount', 6.3 / 0.073 + 6.3);
});

test('NW Natural names its company and says how to treat gas service the intake never asks about', () => {
  assert.equal(programOf('nw-natural-bill-discount').short_name, 'NW Natural Bill Discount');
  assert.match(requirementsOf('nw-natural-bill-discount'), /does not say whether the home uses gas.*unknown but still estimate.*unhoused or staying with others, estimate \$0/);
});

test('NW Natural asks for no photo ID or proof of income to apply', () => {
  // The Oregon application form asks for name, address, account, household size and income
  const documents = programOf('nw-natural-bill-discount').documents_required.join(' | ');
  assert.doesNotMatch(documents, /Photo ID|\| Proof of income/i);
});

// ──── Energy bill assistance ────

test('LIHEAP pays the published electric heat amounts for Multnomah County', () => {
  // OHCS PY2027 Energy Assistance manual, "Benefit Matrix - Region 1", Electricity column
  assert.deepEqual(scheduleValues('liheap-energy-trust'), [
    475, 370, 310, 250, // 1 person: income to 15, 30, 45 and 60% of state median
    600, 465, 390, 280,
    655, 510, 425, 305,
    695, 540, 450, 320,
    725, 565, 470, 340,
    750, 590, 490, 350, // 6 or more people
  ]);
  assert.deepEqual(officialRange(programOf('liheap-energy-trust')), [250, 750]);
  assert.match(requirementsOf('liheap-energy-trust'), /Crisis payments.*never part of the estimate/);
});

test('energy help in Multnomah County starts with 211, not the state office', () => {
  // https://multco.us/info/energy-bill-assistance: "contact 211info"; OHCS "does not provide direct assistance"
  const program = programOf('liheap-energy-trust');
  assert.equal(program.contact_phone, '211');
  assert.match(program.contact_org ?? '', /211info/);
  assert.equal(program.application_url, 'https://multco.us/info/energy-bill-assistance');
});

test('income above the bill help limit leaves home energy upgrades open', () => {
  // Energy Trust, June 1, 2026: no-cost offers "≤80% AMI", moderate income "≤150% AMI"
  const text = requirementsOf('liheap-energy-trust');
  assert.match(text, /EITHER for bill help.*60% of Oregon state median.*OR for free home energy upgrades.*80% of area median/);
  assert.match(text, /Above 60% of state median income there is no bill help: estimate \$0/);
  assert.match(text, /From there up to 80% of area median income only the upgrade route is left.*mark income unknown/);
  assert.match(text, /Energy Trust discounts.*up to 150% of area median/);
});

test('income above the bill help limit opens no other program through LIHEAP', () => {
  // TriMet and the Transportation Wallet both list LIHEAP
  assert.match(requirementsOf('liheap-energy-trust'), /Above 60%.*never count LIHEAP as a possible enrollment for another program/);
});

test('energy help lists its real documents and claims no processing time', () => {
  // OHCS PY2027 Energy Assistance manual; no page publishes a processing time
  const program = programOf('liheap-energy-trust');
  assert.match(program.documents_required.join(' | '), /last 30 days.*not required for OEAP/);
  assert.match(program.processing_time, /Not published/);
});

test('a missing Social Security number does not end energy help', () => {
  // The same manual: "SSNs can be requested but are not required for OEAP"
  assert.match(requirementsOf('liheap-energy-trust'), /OEAP.*does not require one/);
});

// ──── Lifeline ────

test('Lifeline shows the Oregon discounts and how to apply in Oregon', () => {
  // https://www.oregon.gov/puc/Pages/Oregon-Lifeline.aspx: phone "up to $20.25",
  // "high-speed internet bill of up to $24.25"; Discounted Service page: slower internet up to $15
  const program = programOf('lifeline');
  assert.equal(program.contact_phone, '800-848-4442');
  assert.equal(program.application_url, 'https://www.oregon.gov/puc/Pages/Oregon-Lifeline.aspx');
  assert.match(program.contact_org ?? '', /Oregon Public Utility Commission/);
  assert.deepEqual(scheduleValues('lifeline'), [24.25, 20.25, 15]);
  assert.deepEqual(program.estimated_annual_value, {
    min: 15 * 12,
    median: 20.25 * 12,
    max: 24.25 * 12,
  });
  assert.doesNotMatch(JSON.stringify(program), /19\.25|9\.25 |usac\.org/);
});

test('SNAP and OHP members send no Lifeline documents, and the discount can take 60 days', () => {
  // Same page, "No Documentation Required with Application"; Discounted Service page, "up to 60 days"
  assert.match(programOf('lifeline').documents_required.join(' | '), /None with SNAP or OHP/);
  assert.match(programOf('lifeline').processing_time, /60 days/);
});

// ──── Portland Water Bureau ────

test('Water Bureau help is a yearly credit of about $1,033 at Tier 1 or $1,653 at Tier 2', () => {
  // City rate ordinance 192183, Exhibit A: $106.30 / $170.10 for 90 days (water)
  // https://www.portland.gov/bes/full-list-environmental-services-rates-and-charges:
  // $49.49 / $79.19 for 30 days (sewer and stormwater)
  const yearly = (water: number, sewer: number) => Math.round((water * 365) / 90 + (sewer * 365) / 30);
  assert.deepEqual(scheduleValues('pdx-water-fa'), [yearly(106.3, 49.49), yearly(170.1, 79.19)]);
  assert.deepEqual(officialRange(programOf('pdx-water-fa')), [1033, 1653]);
  assert.match(requirementsOf('pdx-water-fa'), /50% \(Tier 1\) or 80% \(Tier 2\)/);
});

test('Water Bureau limits come from its own table, with no copied figures', () => {
  // https://www.portland.gov/water/customer-service/pay-your-utility-bill/apply-financial-assistance
  const { eligibility } = programOf('pdx-water-fa');
  assert.equal(eligibility.income_table, 'water-2026');
  assert.equal(eligibility.income_max_annual, undefined);
  assert.doesNotMatch(requirementsOf('pdx-water-fa'), /52,128/);
  assert.match(requirementsOf('pdx-water-fa'), /60% column.*30% column/);
});

test('Water Bureau help is for single-family homes, so renters are unknown', () => {
  // Same page: "single-family residential customers"; "You must live at the service address"
  const text = requirementsOf('pdx-water-fa');
  assert.match(text, /single-family/);
  assert.match(text, /renters and people staying with others unknown and estimate \$0/);
  assert.doesNotMatch(text, /landlord/);
});

test('Water Bureau proof covers at least 30 days and takes no tax forms or bank statements', () => {
  // Same page, the rules on proof of income
  const documents = programOf('pdx-water-fa').documents_required;
  assert.match(documents.join(' | '), /at least 30 days/);
  assert.match(documents.join(' | '), /Self-employment:.*tax forms are not accepted/);
  for (const item of documents.filter((d) => /bank statement/i.test(d))) {
    assert.match(item, /bank statements.*not accepted/);
  }
});

test('Water Bureau help cites the rate ordinance, because city code has no chapter 21.03', () => {
  // https://www.portland.gov/code/21
  const { legal_basis = '' } = programOf('pdx-water-fa');
  assert.match(legal_basis, /Ordinance 192183/);
  assert.doesNotMatch(legal_basis, /21\.03/);
});

test('the landing page ties 80% off water to the lowest incomes', () => {
  // The city's page calls its limits "state median family income", but the figures follow
  // the area median, so the copy names no scale.
  const blurb = HIDDEN_GEM_HIGHLIGHTS.find((h) => h.programId === 'pdx-water-fa')?.blurb ?? '';
  assert.match(blurb, /lower incomes.*half.*80% off at the lowest incomes/);
  assert.doesNotMatch(blurb, /median/);
  assert.match(blurb, /single-family/);
});

// ──── Garbage bill discount ────

test('extra garbage service for incontinence supplies has the income limits too', () => {
  // https://www.portland.gov/bps/garbage-recycling/garbage-bill-assistance: "and your
  // household meets the income eligibility requirements"
  assert.match(requirementsOf('pdx-garbage-discount'), /incontinence supplies, with income within the program's limits/);
});

test('the garbage discount keeps its estimate while Tier 2 enrollment is unconfirmed', () => {
  assert.match(requirementsOf('pdx-garbage-discount'), /Enrollment is unknown: still estimate \$271/);
});

// ──── Transportation Wallet ────

test('partner groups choose who gets a Transportation Wallet, so it stays unknown with no estimate', () => {
  // https://www.portland.gov/transportation/wallet/access-all: "not open to the general public"
  // https://www.portland.gov/transportation/wallet/access-all-faqs: "a fixed number of Wallets"
  const text = requirementsOf('transportation-wallet');
  assert.match(text, /Not open to the public/);
  assert.match(text, /fixed number.*mark it unknown and estimate \$0/);
  assert.match(text, /2027.*not been announced/);
});

test('the Transportation Wallet uses a list of programs, not a poverty level', () => {
  // https://www.portland.gov/transportation/wallet/low-income-criteria-access-all
  const { eligibility } = programOf('transportation-wallet');
  assert.equal(eligibility.income_max_pct_fpl, undefined);
  assert.equal(eligibility.age_min, 18);
  assert.match(requirementsOf('transportation-wallet'), /Water Bureau.*unemployment/i);
  assert.match(requirementsOf('transportation-wallet'), /yes when, on these answers, the household qualifies for one of them; unknown when one is only unknown/);
});

test('people in the two parking districts are told about the separate wallet they can apply for', () => {
  // https://www.portland.gov/transportation/wallet/iqpdtw: "Residents and employees in the Central
  // Eastside and Northwest Parking Districts who live on low incomes can apply"
  // https://www.portland.gov/transportation/wallet/access-all: others may purchase one for $99
  const text = requirementsOf('transportation-wallet');
  assert.match(
    text,
    /Next step: anyone who lives or works in the Northwest or Central Eastside parking district can apply for the separate Parking District wallet at portland\.gov\/transportation\/wallet\/iqpdtw, free with proof of/,
  );
  assert.match(
    text,
    /otherwise it is no, unless they get one of these benefits, or live or work in the Northwest or Central Eastside parking district and buy a Parking District wallet \(\$99\)/,
  );
});

test('the Transportation Wallet keeps its name and one price on the landing page', () => {
  assert.equal(programOf('transportation-wallet').short_name, 'Transportation Wallet');
  const valueIn = (items: readonly { programId: string; value: string }[]) =>
    items.find((item) => item.programId === 'transportation-wallet')?.value;
  assert.equal(valueIn(HIDDEN_GEM_HIGHLIGHTS), '$275+ / yr');
  assert.equal(valueIn(MARQUEE_ITEMS), valueIn(HIDDEN_GEM_HIGHLIGHTS));
});

test('the Transportation Wallet range covers its 2026 options and pays for no parking', () => {
  // https://www.portland.gov/transportation/wallet/once-you-receive-your-wallet: $200 + $75
  // https://trimet.org/fares/1yearpass.htm: $308 Honored Citizen, $1,100 adult
  assert.deepEqual(programOf('transportation-wallet').estimated_annual_value, {
    min: 200 + 75,
    median: 308,
    max: 1100,
  });
  const blurb = HIDDEN_GEM_HIGHLIGHTS.find((h) => h.programId === 'transportation-wallet')?.blurb ?? '';
  assert.doesNotMatch(blurb, /parking/i);
  assert.match(blurb, /community groups/);
});

// ──── TriMet reduced fare ────

test('the TriMet income fare is for Oregon residents in any county', () => {
  // https://trimet.org/income/: "between 18 and 64 years old, an Oregon resident"
  assert.deepEqual(programOf('trimet-low-income-fare').eligibility.must_reside_in, ['oregon']);
  assert.match(requirementsOf('trimet-low-income-fare'), /ERDC/);
});

test('TriMet gives the same fare for age, disability or military service at any income', () => {
  // https://trimet.org/fares/honoredcitizen.htm
  const { eligibility } = programOf('trimet-low-income-fare');
  assert.equal(eligibility.age_max, undefined);
  const text = requirementsOf('trimet-low-income-fare');
  assert.match(text, /any ONE of these.*age 65 or older.*Medicare.*disability.*veteran.*no income limit/);
  assert.match(text, /asks about age 60, not 65.*unknown/);
});

test('the TriMet range runs from one ride each weekday to a monthly pass', () => {
  // https://trimet.org/fares/: $1.40 vs $2.80 a ride, $28 vs $100 a month
  const min = Math.round(260 * (2.8 - 1.4));
  const max = 12 * (100 - 28);
  assert.deepEqual(programOf('trimet-low-income-fare').estimated_annual_value, {
    min,
    max,
    median: (min + max) / 2,
  });
});

test('TriMet names one savings figure to report', () => {
  assert.match(requirementsOf('trimet-low-income-fare'), /Estimate one ride each weekday, which saves \$364 a year, and say a monthly pass saves \$864/);
});

test('the TriMet routes and fares agree: LIHEAP means bill help, and the fares are not only for low income', () => {
  assert.match(requirementsOf('trimet-low-income-fare'), /WIC, LIHEAP bill help, ERDC/);
  assert.equal(
    programOf('trimet-low-income-fare').benefit_schedule?.description,
    'Honored Citizen fares compared with regular adult fares',
  );
});

test('no TriMet renewal period is claimed, because no current page gives one', () => {
  assert.equal(programOf('trimet-low-income-fare').renewal_cycle, undefined);
});

// ──── Portland Rides e-bike rebate ────

test('the e-bike rebate gives its own 2026 limits and leaves income between them and the 2026 table open', () => {
  // https://portlandebikerebate.com/standard-cargo-applicants/: "2025 AMI: 60%, For use through 12/31/2026"
  const text = requirementsOf('portland-rides-ebike');
  assert.match(text, /through December 31, 2026.*\$52,140; 2 \$59,580; 3 \$67,020; 4 \$74,460; 5 \$80,460/);
  assert.match(text, /2027 limits were not published.*unknown/);
});

test('a disability keeps the adaptive e-bike rebate open up to 80% of area median income', () => {
  // https://portlandebikerebate.com/adaptive-applicants/
  const text = requirementsOf('portland-rides-ebike');
  assert.match(text, /EITHER for a standard or cargo rebate.*60% of area median income, OR.*adaptive e-bike rebate.*80%/);
  assert.match(text, /has a disability, income between the two is unknown\./);
});

test('the e-bike rebate names the income proof it takes and the deadlines after selection', () => {
  // Standard and Cargo Program Guide: "W2 and recent paystubs are not acceptable";
  // "within 8 calendar days"; "60 days to redeem"
  assert.match(programOf('portland-rides-ebike').documents_required.join(' | '), /pay stubs and W-2s are not accepted/);
  assert.match(requirementsOf('portland-rides-ebike'), /selected for a standard or cargo rebate: upload proof within 8 calendar days.*within 60 days or lose them/);
});

test('adaptive e-bike applicants have their own, longer deadlines', () => {
  // https://portlandebikerebate.com/adaptive-applicants/: documents "within 60 days of
  // beginning their application"; both rebates "within 120 days of receiving your rebate code"
  assert.match(requirementsOf('portland-rides-ebike'), /Adaptive applicants have 60 days from starting the application to upload proof, and 120 days to use the rebates/);
});

// ──── Parks Access Discount ────

test('the Parks Access Discount has no income limit', () => {
  // https://www.portland.gov/parks/discount: "No proof of income is required. City of
  // Portland residents may choose the discount that works for them"; "suggested income guideline"
  const text = requirementsOf('pdx-parks-access-discount');
  assert.match(text, /no income limit.*never mark income/i);
  assert.match(text, /suggest/);
  assert.doesNotMatch(text, /as the income test/);
});

// ──── Prompt rule for programs with several routes ────

test('the prompt lets one listed route satisfy the income requirement above the structured ceiling', () => {
  assert.match(
    ELIGIBILITY_SYSTEM_PROMPT,
    /Alternative routes:.*meeting any one listed route satisfies the income requirement, even when the household's income is above the program's structured income ceiling/,
  );
});

// ──── Rare exceptions are "no, unless ...", common ones "unknown" ────
// Owner's decision, December 29, 2026. The exceptions themselves are sourced in each program's section.

type UnaskedFact = readonly [id: string, situation: string, rule: RegExp];

const UNASKED_FACTS: readonly UnaskedFact[] = [
  ['ohp', 'no route met, no child listed', /Otherwise it is no\..*With no child listed: unless you were in foster care at 18 .*or need long-term care/],
  ['ohp', 'no child listed, two or more people up to 305%', /for two or more people up to 305%, name someone who is 18, who counts as a child, or was in foster care at 18/],
  ['ohp', 'child listed above 305%', /Otherwise it is no\. With a child listed: unless a child is in foster care or has a disability/],
  ['ohp', 'a disability, at any income', /Unknown, estimate \$0: has_disability is true, at any income/],
  ['ohp', 'someone 60 or older', /someone 60 or older is unknown at any income/],
  ['ohp', 'a veteran up to 400%', /is_veteran is true, up to 400%, for a dental-only program/],
  ['wic', 'no pregnancy and no child under 5', /With neither it is no, unless a pregnancy ended in the last 6 months: call 211/],
  ['wic', '185% to 305%', /From 185% to 305% .*unknown.*a child under 5 can get OHP/],
  ['wic', 'above 305% without a disability', /Above 305% .*otherwise it is no, unless a child is in foster care or gets OHP or SNAP/],
  ['wic', 'above 305% with a disability', /Above 305% it is unknown, estimate \$0, when has_disability is true/],
  ['erdc', 'above the exit limit', /Above the exit limit it is no, unless the family gets foster care, guardianship or other Child Welfare services/],
  ['erdc', 'between the starting and exit limits', /Between the two limits it is unknown, estimate \$0/],
  ['oregon-tanf', 'no child under 18 and no pregnancy', /With no child under 18 and no pregnancy it is no, unless an 18-year-old at home is in school full time/],
  ['oregon-tanf', 'fails an income test with a child listed', /Otherwise it is no, unless, with a child listed .*raising a relative's child/],
  ['oregon-tanf', 'fails an income test, someone 60 or older', /unknown, estimate \$0, .*below 185% .*child is listed and someone is 60 or older/],
  ['oregon-tanf', 'fails an income test, a disability and no work', /unknown, estimate \$0, at any income when has_disability is true and employment_status shows no work/],
  ['summer-ebt', 'above 185%, not unhoused', /Above 185% .*otherwise it is no, unless the child gets SNAP, TANF or FDPIR, or is in foster care/],
  ['summer-ebt', 'above 185%, staying with others', /Above 185% .*a household 'staying_with_others' is unknown, estimate \$0, because the child meets that route if the family lost its housing; otherwise it is no/],
  ['double-up-food-bucks', 'neither SNAP nor Summer EBT', /unknown when you found either one eligible, and no when both are no/],
  ['lifeline', 'above 135%', /Above 135% it is unknown, estimate \$0, only when you found SNAP or OHP eligible; otherwise it is no, unless/],
  ['pdx-renter-relocation', 'no 10% increase and no notice', /With neither it is no, unless the landlord did not renew the lease, ended it for a landlord reason, or changed its terms: call 503-823-1303/],
  ['pdx-renter-relocation', 'a notice or a 10% increase', /rent increase of 10% or more is yes\. A reported eviction notice is unknown, estimate \$0/],
  ['cep-weatherization', 'above 80% of area median', /Above 80% it is no, unless the free retrofit program accepts them: call 971-544-8710/],
  ['veterans-prop-tax-exempt', 'no veteran reported', /Any other homeowner is no, unless they are the surviving spouse or partner of a veteran/],
  ['veterans-prop-tax-exempt', 'no veteran, someone 60 or older', /no veteran but someone 60 or older: unknown, estimate \$0/],
  ['transportation-wallet', 'income that fits no listed program', /otherwise it is no, unless they get one of these benefits/],
  ['liheap-energy-trust', 'above 80% of area median', /Above 80% it is no, unless they want Energy Trust discounts .*150% of area median/],
  ['liheap-energy-trust', 'someone without a home of their own', /home energy costs: unknown, estimate \$0, for someone unhoused or staying with others/],
  ['pge-iqbd', 'electric company not known', /does not say which company.*unknown/],
  ['pacific-power-lid', 'electric company not known', /does not say which company.*unknown/],
  ['nw-natural-bill-discount', 'gas service not known', /does not say whether the home uses gas.*unknown/],
  // The same three steps, for programs outside the owner's table
  ['snap', 'over the gross limit', /Otherwise it is no, unless the household gets TA-DVS/],
  ['snap', 'someone 60 or older or a disability, up to 400%', /unknown, estimate \$0, when \(1\) income is up to 400% and someone is 60 or older or has a disability/],
  ['snap', 'someone 60 or older or a disability, above 400%', /above 400% with someone 60 or older or a disability, name instead very high medical or housing costs that bring net income under the poverty level/],
  ['erdc', 'only teenagers, no disability', /Only children 13 through 17: unknown, estimate \$0, when has_disability is true; otherwise no, unless/],
  ['school-meals', 'no child listed', /With no child listed it is no, unless an 18-year-old at home is still in high school \(two or more people only\)/],
  ['summer-ebt', 'no child listed', /With no child listed it is no, unless an 18-year-old at home is still in high school \(two or more people only\)/],
  ['multco-eviction-prev', 'a homeowner who reports no notice', /A homeowner is no, unless they are behind on the mortgage or could lose the home within 21 days: call 211/],
  ['multco-eviction-prev', 'a renter who reports no notice', /renter with no notice.*unknown.*behind on rent/],
  ['inclusionary-housing', 'above 80% of area median', /Above 80% and up to 100% it is no, unless they want to buy a home through the program/],
  ['trimet-low-income-fare', 'above 200%', /otherwise it is no, unless someone is on active duty or a reservist/],
  // The intake asks for pre-tax income and the limit is on adjusted gross income. The $35,000 end is ours.
  ['oregon-kids-credit', 'income just over the limit', /From \$32,250 to \$35,000 it is no, unless pre-tax deductions such as health premiums or 401\(k\) contributions bring adjusted gross income under \$32,250; above that it is just no/],
];

for (const [id, situation, rule] of UNASKED_FACTS) {
  test(`${id}: ${situation}`, () => {
    assert.match(requirementsOf(id), rule);
  });
}

test('programs leave the reason for "unknown" to the prompt', () => {
  for (const id of PROGRAM_BY_ID.keys()) {
    assert.doesNotMatch(requirementsOf(id), /never no\b|not no\b/, id);
  }
});

test('Portland Public Schools students eat free at any income in 2026-27, except charter and CBO students', () => {
  // https://www.pps.net/about/back-to-school, opened by a person on December 29, 2026: "All PPS students –
  // with the exception of charter school and CBO students – are automatically eligible for free
  // breakfast and lunch for the 2026-27 school year."
  const rule = programOf('school-meals').eligibility.other_requirements?.find((r) => r.startsWith('Portland Public Schools')) ?? '';
  assert.match(rule, /every student.*free.*any income.*2026-27.*no application/);
  assert.match(rule, /except.*charter schools.*community-based organization \(CBO\)/);
  assert.match(rule, /does not ask the district.*unknown.*still estimate/);
  assert.match(rule, /next_steps.*confirm the district and that the school is not a charter school or CBO program/);
});

test('charter school and CBO students in the Portland district are told to apply', () => {
  assert.match(
    requirementsOf('school-meals'),
    /Next step for schools outside Portland Public Schools, and for charter school and CBO students: send one application/,
  );
});

test('the Portland Public Schools rule is only for homes that may be in the district', () => {
  const text = requirementsOf('school-meals');
  assert.match(text, /only for a ZIP inside or mostly inside Portland/);
  assert.match(text, /any other ZIP, income above 300%.*unknown.*estimate \$0/);
});

test('the program data stays small enough to send with every analysis', () => {
  // All 30 programs go into every prompt. ERDC's copay table, TANF's two
  // income tables and OHP's routes need more room. The caps are ours: raise them
  // rather than cut a rule that decides who qualifies.
  const size = (value: unknown) => JSON.stringify(value).length;
  const NEEDS_MORE_ROOM = new Set(['erdc', 'oregon-tanf', 'ohp']);
  for (const [id, program] of PROGRAM_BY_ID) {
    if (!NEEDS_MORE_ROOM.has(id)) assert.ok(size(program) <= 4500, `${id}: ${size(program)}`);
  }
  assert.ok(size([...PROGRAM_BY_ID.values()]) <= 91_000);
});
