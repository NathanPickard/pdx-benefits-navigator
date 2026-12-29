import { COVERAGE_STRINGS_EN } from './strings';

export type ProgramId = 'ohp' | 'snap';

export type RuleKind =
  | 'who_is_covered'
  | 'exemption'
  | 'counts_automatically'
  | 'activity'
  | 'reporting_notice'
  | 'timing';

/** `not_final`: the rule depends on a choice or a reading that is not settled yet. */
export type RuleStatus = 'final' | 'not_final';

interface RuleSource {
  program: ProgramId;
  kind: RuleKind;
  /**
   * Words copied from the official text at `url`. "…" marks words left out.
   * Checked by `scripts/coverage/check-quotes.ts` once the rule is in `CHECKED`.
   */
  quote: string;
  /** The exact paragraph, statute first, then the regulation that defines its terms. */
  citation: string;
  /** The official page the quote is copied from. */
  url: string;
  status: RuleStatus;
}

/** 42 U.S.C. 1396a, with the 2025 amendments (subsections (e)(14)(L) and (xx)). */
const USC_1396A = 'https://uscode.house.gov/us/usc/t42/s1396a/';
/** 7 U.S.C. 2015, with the 2025 amendment to subsection (o)(3). */
const USC_2015 = 'https://uscode.house.gov/us/usc/t7/s2015/';
const PUBLIC_LAW_119_21 = 'https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm';
const CFR_273_24 = 'https://www.ecfr.gov/current/title-7/section-273.24';
const CFR_273_7 = 'https://www.ecfr.gov/current/title-7/section-273.7';
const OREGON_SNAP_WORK_RULES = 'https://www.oregon.gov/odhs/food/Pages/snap-time-limits.aspx';
/** The interim final rule as printed, 91 FR 33348 (June 3, 2026). Its preamble says how the agency reads the text. */
const FR_2026_11094 = 'https://www.govinfo.gov/content/pkg/FR-2026-06-03/pdf/2026-11094.pdf';

/** 42 CFR 435.550 to 435.563, added by the interim final rule at 91 FR 33348 (June 3, 2026). */
function cfr435(section: number): string {
  return `https://www.ecfr.gov/current/title-42/section-435.${section}`;
}

function rule(
  program: ProgramId,
  url: string,
  kind: RuleKind,
  citation: string,
  quote: string,
  status: RuleStatus = 'final'
): RuleSource {
  return { program, kind, quote, citation, url, status };
}

type Build = (kind: RuleKind, citation: string, quote: string, status?: RuleStatus) => RuleSource;

const ohp: Build = (...rest) => rule('ohp', USC_1396A, ...rest);
const ohpReg =
  (section: number): Build =>
  (...rest) =>
    rule('ohp', cfr435(section), ...rest);
const snap: Build = (...rest) => rule('snap', USC_2015, ...rest);
const snapReg: Build = (...rest) => rule('snap', CFR_273_24, ...rest);
const snapWorkReg: Build = (...rest) => rule('snap', CFR_273_7, ...rest);

const DEEMED =
  'The State shall deem an applicable individual to have demonstrated community engagement under paragraph (2) for a month';
const SNAP_EXCEPT = 'Paragraph (2) shall not apply to an individual if the individual is\u2014';

const RULE_SOURCES = {
  // Oregon Health Plan: community engagement, 42 U.S.C. 1396a(xx); 42 CFR 435.550 to 435.563
  'ohp.covered.adult_group': ohp(
    'who_is_covered',
    '42 U.S.C. 1396a(xx)(9)(A)(i); 42 CFR 435.551',
    'The term \u201Capplicable individual\u201D means an individual (other than a specified excluded individual (as defined in clause (ii)))\u2014 \u2026 who is eligible to enroll (or is enrolled) under the State plan under subsection (a)(10)(A)(i)(VIII); or'
  ),
  'ohp.auto.under_19': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)(i)(II)(aa); 42 CFR 435.553(a)',
    `${DEEMED} \u2026 for part or all of such month, the individual\u2014 \u2026 was\u2014 \u2026 under the age of 19;`
  ),
  'ohp.auto.medicare': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)(i)(II)(bb); 42 CFR 435.553(a)',
    `${DEEMED} \u2026 for part or all of such month, the individual\u2014 \u2026 was\u2014 \u2026 entitled to, or enrolled for, benefits under part A of subchapter XVIII, or enrolled for benefits under part B of subchapter XVIII; or`
  ),
  'ohp.auto.other_group': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)(i)(II)(cc); 42 CFR 435.553(a)',
    `${DEEMED} \u2026 for part or all of such month, the individual\u2014 \u2026 was\u2014 \u2026 described in any of subclauses (I) through (VII) of subsection (a)(10)(A)(i); or`
  ),
  'ohp.auto.recent_release': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)(ii); 42 CFR 435.553(b)',
    `${DEEMED} \u2026 at any point during the 3-month period ending on the first day of such month, the individual was an inmate of a public institution.`
  ),
  'ohp.exempt.former_foster_youth': ohpReg(554)(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(I) and 1396a(a)(10)(A)(i)(IX); 42 CFR 435.554(c)(1)',
    'The individual meets the definition of the eligibility group serving former foster care children, described at section 1902(a)(10)(A)(i)(IX) of the Act as amended by Public Law 115-271, regardless of whether the individual turned age 18 on or after January 1, 2023.'
  ),
  'ohp.exempt.former_foster_youth_group': ohp(
    'exemption',
    '42 U.S.C. 1396a(a)(10)(A)(i)(IX); 42 CFR 435.554(c)(1)',
    'are under 26 years of age; \u2026 were in foster care under the responsibility of a State on the date of attaining 18 years of age or such higher age as the State has elected under section 675(8)(B)(iii) of this title; and \u2026 were enrolled in a State plan under this subchapter or under a waiver of such a plan while in such foster care;'
  ),
  'ohp.exempt.tribal': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(II); 42 CFR 435.554(c)(2)',
    'is an Indian or an Urban Indian (as such terms are defined in paragraphs (13) and (28) of section 1603 of title 25); \u2026 is a California Indian described in section 1679(a) of such title; or \u2026 has otherwise been determined eligible as an Indian for the Indian Health Service under regulations promulgated by the Secretary;'
  ),
  'ohp.exempt.caregiver_child': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(III); 42 CFR 435.554(a), (c)(3)',
    'who is the parent, guardian, caretaker relative, or family caregiver (as defined in section 2 of the RAISE Family Caregivers Act) of a dependent child 13 years of age and under or a disabled individual;'
  ),
  'ohp.exempt.caregiver_disabled': ohpReg(554)(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(III); 42 CFR 435.554(a), (c)(3)',
    'The individual primarily resides with a dependent child or disabled individual, as these terms are defined in this section, for whom he or she provides assistance that occurs on a regular basis and is not solely incidental in nature.'
  ),
  'ohp.exempt.veteran_total': ohpReg(554)(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(IV); 42 CFR 435.554(c)(4)',
    'The individual is a veteran with a temporary or permanent disability from the Department of Veterans Affairs, rated as 100 percent (total) under 38 U.S.C. 1155.'
  ),
  'ohp.exempt.medically_frail': ohpReg(554)(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(V); 42 CFR 435.554(c)(5)',
    'An individual who is medically frail or otherwise has special medical needs is defined as an individual whose physical, mental, or other behavioral health condition significantly impairs the individual\u2019s ability to comply with the community engagement requirement in this subpart and is an individual: \u2026 Who is blind or disabled (as defined in section 1614 of the Social Security Act);'
  ),
  'ohp.exempt.tanf': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VI)(aa); 42 CFR 435.554(c)(6)',
    'is in compliance with any requirements imposed by the State pursuant to section 607 of this title; or'
  ),
  'ohp.exempt.snap_work_rule': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VI)(bb); 42 CFR 435.554(c)(7)',
    'is a member of a household that receives supplemental nutrition assistance program benefits under the Food and Nutrition Act of 2008 and is not exempt from a work requirement under such Act;'
  ),
  'ohp.exempt.snap_work_rule_reading': rule(
    'ohp',
    FR_2026_11094,
    'exemption',
    '91 FR 33348, 33377 (June 3, 2026), preamble on 42 CFR 435.554(c)(7)',
    'for the SNAP exclusion, States only need to determine that the individual is not exempt from SNAP work requirements and is in a household that receives SNAP benefits; the State does not need to confirm that the individual is in fact compliant with SNAP work requirements.'
  ),
  'ohp.exempt.treatment': ohpReg(554)(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VII); 42 CFR 435.554(c)(8)',
    'The individual is participating in a drug addiction or alcoholic treatment and rehabilitation program, as defined in section 3(h) of the Food and Nutrition Act of 2008 (7 U.S.C. 2012(h)). States may establish a minimum time commitment, consistent with appropriate clinical guidelines, for participation in such a program.'
  ),
  'ohp.exempt.pregnant': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(IX); 42 CFR 435.554(c)(10)',
    'who is pregnant or entitled to postpartum medical assistance under paragraph (5) or (16) of subsection (e).'
  ),
  'ohp.exempt.postpartum': ohp(
    'exemption',
    '42 U.S.C. 1396a(e)(16)(A) and (e)(5); 42 CFR 435.554(c)(10)',
    'an individual who, while pregnant, is eligible for and has received medical assistance under the State plan \u2026 remain eligible under the State plan (or waiver) for medical assistance for the period \u2026 ending on the last day of the month in which the 12-month period (beginning on the last day of her pregnancy) ends.'
  ),
  'ohp.activity.work': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(A); 42 CFR 435.552(a)(1), (b)',
    'an applicable individual demonstrates community engagement under this paragraph for a month if such individual meets 1 or more of the following conditions \u2026 The individual works not less than 80 hours.'
  ),
  'ohp.activity.community_service': ohpReg(552)(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(B); 42 CFR 435.552(a)(2), (b)',
    'Community service means unpaid work, completed voluntarily or because of a mandate by court order, with a structured program that is completed for the direct benefit of the community under the auspices of public or nonprofit organizations'
  ),
  'ohp.activity.work_program': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(C) and (9)(D); 7 U.S.C. 2015(o)(1); 42 CFR 435.552(a)(3), (b)',
    'The individual participates in a work program for not less than 80 hours.'
  ),
  'ohp.activity.school': ohpReg(552)(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(D) and (9)(B); 42 CFR 435.552(a)(4), (b), (c)',
    'Educational program means a program that is one of the following: \u2026 An institution of higher education \u2026 A program of career and technical education \u2026 A high school \u2026 A State-approved program of study leading to a certificate of high school equivalence'
  ),
  'ohp.activity.combination': ohpReg(552)(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(E); 42 CFR 435.552(a)(5), (e)',
    'The individual engages in any combination of the activities described in paragraphs (a)(1) through (4) of this section, for a total of not less than 80 hours; however, States are not permitted to combine educational program hours with another activity if the individual is enrolled in an educational program at least half-time.'
  ),
  'ohp.activity.income': ohpReg(552)(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(F); 42 CFR 435.552(f)',
    'the individual has a monthly income that is not less than the applicable Federal minimum wage requirement under 29 U.S.C. 206(a)(1)(C) multiplied by 80 hours. \u2026 The agency must determine the monthly income based on the individual\u2019s MAGI-based income, for their MAGI-based household, as defined at \u00A7 435.603'
  ),
  'ohp.activity.seasonal': ohpReg(552)(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(G); 42 CFR 435.552(g)',
    'the individual is a seasonal worker as described in 26 U.S.C. 45R(d)(5)(B) and had an average monthly income over the preceding six months that is not less than the applicable Federal minimum wage requirement under 29 U.S.C. 206(a)(1)(C) multiplied by 80 hours.'
  ),
  'ohp.hardship.optional': ohpReg(555)(
    'exemption',
    '42 U.S.C. 1396a(xx)(3)(B); 42 CFR 435.555',
    'At State option, the agency may provide that an applicable individual, as defined at \u00A7 435.551, is deemed to have demonstrated community engagement, as defined at \u00A7 435.552, for a month in which, for all or part of such month, the individual experiences any one of the short-term hardship events described in paragraph (d) of this section.'
  ),
  'ohp.timing.lookback': ohp(
    'timing',
    '42 U.S.C. 1396a(xx)(1)(A)-(B); 42 CFR 435.556(a)',
    'for 1 or more but not more than 3 (as specified by the State) consecutive months immediately preceding the month during which such individual applies for such medical assistance; and \u2026 for 1 or more (as specified by the State) months, whether or not consecutive\u2014'
  ),
  'ohp.timing.six_month_renewal': ohp(
    'timing',
    '42 U.S.C. 1396a(e)(14)(L) (added by Pub. L. 119-21, sec. 71107)',
    'scheduled on or after the first day of the first quarter that begins after December 31, 2026, a State shall make such a redetermination once every 6 months for the following individuals: \u2026 Individuals enrolled under subsection (a)(10)(A)(i)(VIII). \u2026 shall not apply to any individual described in subsection (xx)(9)(A)(ii)(II).',
    'not_final'
  ),
  'ohp.reporting.data_first': ohp(
    'reporting_notice',
    '42 U.S.C. 1396a(xx)(5); 42 CFR 435.557(b)',
    'the State shall, in accordance with standards established by the Secretary, establish processes and use reliable information available to the State (such as payroll data \u2026 without requiring, where possible, the applicable individual to submit additional information.'
  ),
  'ohp.reporting.notice_30_days': ohp(
    'reporting_notice',
    '42 U.S.C. 1396a(xx)(6); 42 CFR 435.558(a), (c)(4), (d)',
    'provide such individual with a period of 30 calendar days, beginning on the date on which such notice of noncompliance is received by the individual, to\u2014 \u2026 continue to provide such individual with medical assistance during such 30-calendar-day period; and'
  ),
  'ohp.timing.federal_start': ohp(
    'timing',
    '42 U.S.C. 1396a(xx)(1); 42 CFR 435.559(a)',
    'beginning not later than the first day of the first quarter that begins after December 31, 2026, or, at the option of the State \u2026 such earlier date as the State may specify, \u2026 a State shall provide, as a condition of eligibility for medical assistance for an applicable individual, that such individual is required to demonstrate community engagement'
  ),
  'ohp.timing.oregon_start': ohpReg(560)(
    'timing',
    '42 U.S.C. 1396a(xx)(1) and (11); 42 CFR 435.559 and 435.560(c)',
    'An exemption granted under paragraph (a) of this section shall expire no later than December 31, 2028, and may not be renewed beyond such date. \u2026 CMS will approve initial good faith effort exemptions for a period not to exceed 6 months.'
  ),
  'ohp.consequence.marketplace': ohp(
    'reporting_notice',
    '42 U.S.C. 1396a(xx)(7)(B)',
    'For purposes of section 36B(c)(2)(B) of the Internal Revenue Code of 1986, an individual shall be deemed to be eligible for minimum essential coverage \u2026 for a month if such individual would have been eligible for medical assistance \u2026 but for a failure to meet the requirement to demonstrate community engagement under paragraph (1).'
  ),

  // SNAP: time limit for adults without dependents, 7 U.S.C. 2015(o) and (d)(2); 7 CFR 273.24 and 273.7(b)
  'snap.covered.age': snap(
    'who_is_covered',
    '7 U.S.C. 2015(o)(3)(A)',
    `${SNAP_EXCEPT} \u2026 under 18, or over 65, years of age;`
  ),
  'snap.limit.three_in_36': snap(
    'timing',
    '7 U.S.C. 2015(o)(2); 7 CFR 273.24(b)',
    'no individual shall be eligible to participate in the supplemental nutrition assistance program as a member of any household if, during the preceding 36-month period, the individual received supplemental nutrition assistance program benefits for not less than 3 months (consecutive or otherwise) during which the individual did not\u2014'
  ),
  'snap.exempt.unfit': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(B); 7 CFR 273.24(c)(2)',
    `${SNAP_EXCEPT} \u2026 medically certified as physically or mentally unfit for employment;`
  ),
  'snap.exempt.unfit_proof': snapReg(
    'exemption',
    '7 CFR 273.24(c)(2)(i)-(iii)',
    'An individual is medically certified as physically or mentally unfit for employment if he or she: \u2026 Is receiving temporary or permanent disability benefits issued by governmental or private sources; \u2026 Is obviously mentally or physically unfit for employment as determined by the State agency; or \u2026 If the unfitness is not obvious, provides a statement from a physician'
  ),
  'snap.exempt.child_under_14': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(C)',
    `${SNAP_EXCEPT} \u2026 a parent or other member of a household with responsibility for a dependent child under 14 years of age;`
  ),
  'snap.exempt.general_work_rules': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(D); 7 CFR 273.24(c)(5) and 273.7(b)',
    `${SNAP_EXCEPT} \u2026 otherwise exempt under subsection (d)(2);`
  ),
  'snap.exempt.pregnant': snap('exemption', '7 U.S.C. 2015(o)(3)(E)', `${SNAP_EXCEPT} \u2026 a pregnant woman;`),
  'snap.exempt.tribal': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(F)-(G)',
    `${SNAP_EXCEPT} \u2026 an Indian or an Urban Indian (as such terms are defined in paragraphs (13) and (28) of section 1603 of title 25); or \u2026 a California Indian described in section 1679(a) of title 25.`
  ),
  'snap.exempt.removed_2023': rule(
    'snap',
    PUBLIC_LAW_119_21,
    'who_is_covered',
    'Pub. L. 119-21, sec. 10102(a), replacing 7 U.S.C. 2015(o)(3)',
    'Section 6(o) of the Food and Nutrition Act of 2008 (7 U.S.C. 2015(o)) is amended by striking paragraph (3) and inserting the following: \u2026 a California Indian described in section 809(a) of the Indian Health Care Improvement Act.'
  ),
  'snap.exempt.unemployment_benefits': snapWorkReg(
    'exemption',
    '7 U.S.C. 2015(d)(2)(A); 7 CFR 273.7(b)(1)(v)',
    'A person receiving unemployment compensation. A person who has applied for, but is not yet receiving, unemployment compensation is also exempt if that person is complying with work requirements that are part of the Federal-State unemployment compensation application process.'
  ),
  'snap.exempt.tanf_work_rules': snapWorkReg(
    'exemption',
    '7 U.S.C. 2015(d)(2)(A); 7 CFR 273.7(b)(1)(iii)',
    'A person subject to and complying with any work requirement under title IV of the Social Security Act.'
  ),
  'snap.exempt.child_under_6': snapWorkReg(
    'exemption',
    '7 U.S.C. 2015(d)(2)(B); 7 CFR 273.7(b)(1)(iv)',
    'A parent or other household member responsible for the care of a dependent child under 6 or an incapacitated person.'
  ),
  'snap.exempt.care_incapacitated': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(B); 7 CFR 273.7(b)(1)(iv)',
    'a parent or other member of a household with responsibility for the care of a dependent child under age six or of an incapacitated person;'
  ),
  'snap.exempt.student': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(C); 7 CFR 273.7(b)(1)(viii)',
    'a bona fide student enrolled at least half time in any recognized school, training program, or institution of higher education (except that any such person enrolled in an institution of higher education shall be ineligible to participate in the supplemental nutrition assistance program unless he or she meets the requirements of subsection (e) of this section);'
  ),
  'snap.exempt.treatment': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(D); 7 CFR 273.7(b)(1)(vi)',
    'a regular participant in a drug addiction or alcoholic treatment and rehabilitation program;'
  ),
  'snap.exempt.thirty_hours_or_wages': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(E); 7 CFR 273.7(b)(1)(vii)',
    'employed a minimum of thirty hours per week or receiving weekly earnings which equal the minimum hourly rate under the Fair Labor Standards Act of 1938, as amended (29 U.S.C. 206(a)(1)), multiplied by thirty hours;'
  ),
  'snap.exempt.discretionary': snap(
    'exemption',
    '7 U.S.C. 2015(o)(6)(B); 7 CFR 273.24(g)',
    'Subject to subparagraphs (C) through (I), a State agency may provide an exemption from the requirements of paragraph (2) for covered individuals.'
  ),
  'snap.activity.work': snapReg(
    'activity',
    '7 U.S.C. 2015(o)(2)(A); 7 CFR 273.24(a)(1)(i)',
    'Working 20 hours per week, averaged monthly; for purposes of this provision, 20 hours a week averaged monthly means 80 hours a month;'
  ),
  'snap.activity.work_types': snapReg(
    'activity',
    '7 CFR 273.24(a)(2)',
    'Working means: \u2026 Work in exchange for money; \u2026 Work in exchange for goods or services (\u201Cin kind\u201D work); or \u2026 Unpaid work, verified under standards established by the State agency.'
  ),
  'snap.activity.unpaid_work': snapReg(
    'activity',
    '7 CFR 273.24(a)(2)(iii)',
    'Unpaid work, verified under standards established by the State agency.'
  ),
  'snap.activity.work_program': snap(
    'activity',
    '7 U.S.C. 2015(o)(1) and (o)(2)(B); 7 CFR 273.24(a)(1)(ii), (a)(3)',
    'participate in and comply with the requirements of a work program for 20 hours or more per week, as determined by the State agency;'
  ),
  'snap.activity.workfare': snap(
    'activity',
    '7 U.S.C. 2015(o)(2)(C); 7 CFR 273.24(a)(1)(iv), (a)(4)',
    'participate in and comply with the requirements of a program under section 2029 of this title or a comparable program established by a State or political subdivision of a State; or'
  ),
  'snap.activity.combination': snapReg(
    'activity',
    '7 CFR 273.24(a)(1)(iii)',
    'Any combination of working and participating in a work program for a total of 20 hours per week, as determined by the State agency; or'
  ),
  'snap.activity.oregon_earnings': rule(
    'snap',
    OREGON_SNAP_WORK_RULES,
    'activity',
    'ODHS, \u201CSNAP Work Rules\u201D web page, read 2026-12-28 (an Oregon test; not in 7 U.S.C. 2015(o) or 7 CFR 273.24)',
    'or earn at least $580 a month (before taxes/after costs)',
    'not_final'
  ),
  'snap.reporting.good_cause': snapReg(
    'reporting_notice',
    '7 CFR 273.24(b)(2)',
    'As determined by the State agency, if an individual would have fulfilled the work requirement as defined in paragraph (a)(1) of this section, but missed some hours for good cause, the individual shall be considered to have fulfilled the work requirement if the absence from work, the work program, or the workfare program is temporary.'
  ),
  'snap.reporting.hours_drop': snapReg(
    'reporting_notice',
    '7 CFR 273.24(b)(7)',
    'A change in work hours below 20 hours per week, averaged monthly, is a reportable change in accordance with \u00A7 273.12(a)(1)(viii).'
  ),
  'snap.timing.regain': snap(
    'timing',
    '7 U.S.C. 2015(o)(5); 7 CFR 273.24(d)-(e)',
    'An individual denied eligibility under paragraph (2) shall regain eligibility to participate in the supplemental nutrition assistance program if, during a 30-day period, the individual\u2014 \u2026 works 80 or more hours;'
  ),
  'snap.timing.area_waiver': snap(
    'timing',
    '7 U.S.C. 2015(o)(4); 7 CFR 273.24(f)',
    'the Secretary may waive the applicability of paragraph (2) to any group of individuals in the State if the Secretary makes a determination that the area in which the individuals reside\u2014 \u2026 has an unemployment rate of over 10 percent; or',
    'not_final'
  ),
} satisfies Record<string, RuleSource>;

export type RuleId = keyof typeof RULE_SOURCES;

export interface Rule extends RuleSource {
  id: RuleId;
  /** Plain-language name. English; translated copies live in `CoverageStrings.ruleLabels`. */
  label: string;
  /** True once the quote and citation are checked against the official text. */
  verified: boolean;
  /** ISO date of the last check against the source, or null if never checked. */
  lastChecked: string | null;
  /** Why the rule is not final. Present on every `not_final` rule. */
  note?: string;
}

export const RULE_IDS = Object.keys(RULE_SOURCES) as RuleId[];

/**
 * The ISO date each rule's quote and citation were last checked against the
 * official text. A rule counts as verified only while it is listed here, so
 * each rule is written out: a new rule starts unchecked, and taking a line out
 * marks that rule as unchecked again. After changing a quote, run
 * `scripts/coverage/check-quotes.ts` before dating it.
 */
const CHECKED: Partial<Record<RuleId, string>> = {
  'ohp.covered.adult_group': '2026-12-28',
  'ohp.auto.under_19': '2026-12-28',
  'ohp.auto.medicare': '2026-12-28',
  'ohp.auto.other_group': '2026-12-28',
  'ohp.auto.recent_release': '2026-12-28',
  'ohp.exempt.former_foster_youth': '2026-12-28',
  'ohp.exempt.former_foster_youth_group': '2026-12-29',
  'ohp.exempt.tribal': '2026-12-28',
  'ohp.exempt.caregiver_child': '2026-12-28',
  'ohp.exempt.caregiver_disabled': '2026-12-28',
  'ohp.exempt.veteran_total': '2026-12-28',
  'ohp.exempt.medically_frail': '2026-12-28',
  'ohp.exempt.tanf': '2026-12-28',
  'ohp.exempt.snap_work_rule': '2026-12-28',
  'ohp.exempt.snap_work_rule_reading': '2026-12-29',
  'ohp.exempt.treatment': '2026-12-28',
  'ohp.exempt.pregnant': '2026-12-28',
  'ohp.exempt.postpartum': '2026-12-29',
  'ohp.activity.work': '2026-12-28',
  'ohp.activity.community_service': '2026-12-28',
  'ohp.activity.work_program': '2026-12-28',
  'ohp.activity.school': '2026-12-28',
  'ohp.activity.combination': '2026-12-28',
  'ohp.activity.income': '2026-12-28',
  'ohp.activity.seasonal': '2026-12-28',
  'ohp.hardship.optional': '2026-12-28',
  'ohp.timing.lookback': '2026-12-28',
  'ohp.timing.six_month_renewal': '2026-12-28',
  'ohp.reporting.data_first': '2026-12-28',
  'ohp.reporting.notice_30_days': '2026-12-28',
  'ohp.timing.federal_start': '2026-12-28',
  'ohp.timing.oregon_start': '2026-12-28',
  'ohp.consequence.marketplace': '2026-12-28',
  'snap.covered.age': '2026-12-28',
  'snap.limit.three_in_36': '2026-12-28',
  'snap.exempt.unfit': '2026-12-28',
  'snap.exempt.unfit_proof': '2026-12-28',
  'snap.exempt.child_under_14': '2026-12-28',
  'snap.exempt.general_work_rules': '2026-12-28',
  'snap.exempt.pregnant': '2026-12-28',
  'snap.exempt.tribal': '2026-12-28',
  'snap.exempt.removed_2023': '2026-12-28',
  'snap.exempt.unemployment_benefits': '2026-12-28',
  'snap.exempt.tanf_work_rules': '2026-12-28',
  'snap.exempt.child_under_6': '2026-12-28',
  'snap.exempt.care_incapacitated': '2026-12-28',
  'snap.exempt.student': '2026-12-28',
  'snap.exempt.treatment': '2026-12-28',
  'snap.exempt.thirty_hours_or_wages': '2026-12-28',
  'snap.exempt.discretionary': '2026-12-28',
  'snap.activity.work': '2026-12-28',
  'snap.activity.work_types': '2026-12-28',
  'snap.activity.unpaid_work': '2026-12-28',
  'snap.activity.work_program': '2026-12-28',
  'snap.activity.workfare': '2026-12-28',
  'snap.activity.combination': '2026-12-28',
  'snap.activity.oregon_earnings': '2026-12-28',
  'snap.reporting.good_cause': '2026-12-28',
  'snap.reporting.hours_drop': '2026-12-28',
  'snap.timing.regain': '2026-12-28',
  'snap.timing.area_waiver': '2026-12-28',
};

const NOTES: Partial<Record<RuleId, string>> = COVERAGE_STRINGS_EN.ruleNotes;

function buildRule(id: RuleId): Rule {
  const note = NOTES[id];
  const lastChecked = CHECKED[id] ?? null;
  return {
    id,
    ...RULE_SOURCES[id],
    label: COVERAGE_STRINGS_EN.ruleLabels[id],
    verified: lastChecked !== null,
    lastChecked,
    ...(note ? { note } : {}),
  };
}

export const RULES: Readonly<Record<RuleId, Rule>> = Object.fromEntries(
  RULE_IDS.map((id) => [id, buildRule(id)])
) as Record<RuleId, Rule>;

export function isRuleId(id: string): id is RuleId {
  return Object.prototype.hasOwnProperty.call(RULE_SOURCES, id);
}
