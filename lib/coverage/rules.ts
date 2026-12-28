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
  /** Working-draft wording. Not checked against the official text while `verified` is false. */
  quote: string;
  citation: string;
  url: string;
  status: RuleStatus;
}

const USC_1396A =
  'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section1396a&num=0&edition=prelim';
const USC_2015 =
  'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title7-section2015&num=0&edition=prelim';
const CFR_273_24 = 'https://www.ecfr.gov/current/title-7/section-273.24';
const USC_36B =
  'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section36B&num=0&edition=prelim';

function ohp(kind: RuleKind, citation: string, quote: string, status: RuleStatus = 'final'): RuleSource {
  return { program: 'ohp', kind, quote, citation, url: USC_1396A, status };
}

function snap(kind: RuleKind, citation: string, quote: string, status: RuleStatus = 'final'): RuleSource {
  return { program: 'snap', kind, quote, citation, url: USC_2015, status };
}

function snapReg(kind: RuleKind, citation: string, quote: string, status: RuleStatus = 'final'): RuleSource {
  return { program: 'snap', kind, quote, citation, url: CFR_273_24, status };
}

const RULE_SOURCES = {
  // Oregon Health Plan: community engagement, 42 U.S.C. 1396a(xx)
  'ohp.covered.adult_group': ohp(
    'who_is_covered',
    '42 U.S.C. 1396a(xx)(9)(A)(i)',
    'An applicable individual is an individual who is eligible to enroll, or is enrolled, under subsection (a)(10)(A)(i)(VIII) (adults 19 through 64 who are not pregnant and not entitled to Medicare), or under a waiver that provides minimum essential coverage, and who is not a specified excluded individual.'
  ),
  'ohp.auto.under_19': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)',
    'The State shall deem an applicable individual to have met the requirement for a month if, for part or all of the month, the individual was under 19 years of age.'
  ),
  'ohp.auto.medicare': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)',
    'The State shall deem an applicable individual to have met the requirement for a month if, for part or all of the month, the individual was entitled to, or enrolled for, benefits under part A of Medicare, or enrolled for benefits under part B.'
  ),
  'ohp.auto.other_group': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)',
    'The State shall deem an applicable individual to have met the requirement for a month if, for part or all of the month, the individual was described in any of subclauses (I) through (VII) of subsection (a)(10)(A)(i).'
  ),
  'ohp.auto.recent_release': ohp(
    'counts_automatically',
    '42 U.S.C. 1396a(xx)(3)(A)',
    'The State shall deem an applicable individual to have met the requirement for a month if, at any point during the 3-month period ending on the first day of the month, the individual was an inmate of a public institution.'
  ),
  'ohp.exempt.former_foster_youth': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(I)',
    'A specified excluded individual includes an individual described in subsection (a)(10)(A)(i)(IX) (former foster youth: under 26 years of age and in foster care on attaining 18 years of age).'
  ),
  'ohp.exempt.tribal': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(II)',
    'A specified excluded individual includes an individual who is an Indian or an Urban Indian, a California Indian, or who has otherwise been determined eligible as an Indian for the Indian Health Service.'
  ),
  'ohp.exempt.caregiver_child': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(III)',
    'A specified excluded individual includes the parent, guardian, caretaker relative, or family caregiver of a dependent child 13 years of age and under.'
  ),
  'ohp.exempt.caregiver_disabled': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(III)',
    'A specified excluded individual includes the parent, guardian, caretaker relative, or family caregiver (as defined in section 2 of the RAISE Family Caregivers Act) of a disabled individual.'
  ),
  'ohp.exempt.veteran_total': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(IV)',
    'A specified excluded individual includes a veteran with a disability rated as total under section 1155 of title 38.'
  ),
  'ohp.exempt.medically_frail': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(V)',
    'A specified excluded individual includes an individual who is medically frail or otherwise has special medical needs (as defined by the Secretary), including an individual who is blind or disabled (as defined in section 1614), who has a substance use disorder, a disabling mental disorder, a physical, intellectual or developmental disability that significantly impairs the ability to perform 1 or more activities of daily living, or a serious or complex medical condition.'
  ),
  'ohp.exempt.tanf': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VI)',
    'A specified excluded individual includes an individual who is in compliance with any requirements imposed by the State pursuant to section 407.'
  ),
  'ohp.exempt.snap_work_rule': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VI)',
    'A specified excluded individual includes an individual who is a member of a household that receives supplemental nutrition assistance program benefits and is not exempt from a work requirement under the Food and Nutrition Act of 2008.'
  ),
  'ohp.exempt.treatment': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(VII)',
    'A specified excluded individual includes an individual who is participating in a drug addiction or alcoholic treatment and rehabilitation program (as defined in section 3(h) of the Food and Nutrition Act of 2008).'
  ),
  'ohp.exempt.pregnant': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(9)(A)(ii)(IX)',
    'A specified excluded individual includes an individual who is pregnant or entitled to postpartum medical assistance.'
  ),
  'ohp.activity.work': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(A)',
    'The individual works not less than 80 hours in a month.'
  ),
  'ohp.activity.community_service': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(B)',
    'The individual completes not less than 80 hours of community service in a month.'
  ),
  'ohp.activity.work_program': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(C)',
    'The individual participates in a work program for not less than 80 hours in a month.'
  ),
  'ohp.activity.school': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(D)',
    'The individual is enrolled in an educational program at least half-time.'
  ),
  'ohp.activity.combination': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(E)',
    'The individual engages in any combination of the activities described in subparagraphs (A) through (D) for a total of not less than 80 hours in a month.'
  ),
  'ohp.activity.income': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(F)',
    'The individual has a monthly income that is not less than the applicable minimum wage requirement under section 6 of the Fair Labor Standards Act of 1938, multiplied by 80 hours.'
  ),
  'ohp.activity.seasonal': ohp(
    'activity',
    '42 U.S.C. 1396a(xx)(2)(G)',
    'The individual is a seasonal worker (as described in section 45R(d)(5)(B) of the Internal Revenue Code) and had an average monthly income over the preceding 6 months that is not less than that amount.'
  ),
  'ohp.hardship.optional': ohp(
    'exemption',
    '42 U.S.C. 1396a(xx)(3)(B)',
    'The State may deem an individual to have met the requirement for a month if the individual experiences a short-term hardship event: receiving inpatient hospital, nursing facility, intermediate care facility or inpatient psychiatric hospital services or services of similar acuity; residing in a county with a federally declared emergency or disaster; residing in a county with an unemployment rate at or above the lesser of 8 percent or 1.5 times the national rate; or traveling outside the community for an extended period to receive medical services for a serious or complex medical condition.',
    'not_final'
  ),
  'ohp.timing.lookback': ohp(
    'timing',
    '42 U.S.C. 1396a(xx)(1)',
    'An applicant must show community engagement for 1 or more (as specified by the State, not more than 3) consecutive months immediately preceding the month of application; an enrolled individual must show it for 1 or more months (as specified by the State), whether or not consecutive, between the most recent eligibility determination and the next regularly scheduled redetermination.',
    'not_final'
  ),
  'ohp.timing.six_month_renewal': ohp(
    'timing',
    'Pub. L. 119-21, sec. 71107 (amending 42 U.S.C. 1396a)',
    'For renewals scheduled on or after December 31, 2026, the State shall redetermine the eligibility of individuals enrolled under subsection (a)(10)(A)(i)(VIII) once every 6 months.'
  ),
  'ohp.reporting.data_first': ohp(
    'reporting_notice',
    '42 U.S.C. 1396a(xx)(5)',
    'The State shall use reliable information available to the State (such as payroll data) to verify compliance or an exception without requiring the individual to submit additional information, where possible.'
  ),
  'ohp.reporting.notice_30_days': ohp(
    'reporting_notice',
    '42 U.S.C. 1396a(xx)(6)',
    'If the State is unable to verify compliance, it shall provide a notice of noncompliance. The individual has 30 calendar days from the date of the notice to demonstrate compliance or that the requirement does not apply, and medical assistance continues during that period. If the individual has not done so, the State shall first determine whether there is any other basis for eligibility, provide notice and an opportunity for a fair hearing, and then deny or terminate not later than the end of the month following the month in which the 30-day period ends.'
  ),
  'ohp.timing.federal_start': ohp(
    'timing',
    'Pub. L. 119-21, sec. 71119(b)-(d) (42 U.S.C. 1396a note)',
    'States shall apply the requirement not later than the first day of the first quarter that begins after December 31, 2026, or earlier at State option. The Secretary may exempt a State that demonstrates a good faith effort until not later than December 31, 2028. The State shall notify applicable individuals of the requirement beginning not later than 3 months before it applies to them, and periodically after.'
  ),
  'ohp.timing.oregon_start': ohp(
    'timing',
    'Pub. L. 119-21, sec. 71119(b)-(d) (42 U.S.C. 1396a note)',
    'A State may apply the requirement earlier than the first quarter beginning after December 31, 2026, and may be exempted by the Secretary until not later than December 31, 2028.',
    'not_final'
  ),
  'ohp.consequence.marketplace': {
    program: 'ohp',
    kind: 'reporting_notice',
    quote:
      'An individual who is denied or disenrolled from medical assistance for failing to meet the community engagement requirement is not eligible for the premium tax credit for coverage through an Exchange.',
    citation: 'Pub. L. 119-21, sec. 71119 (conforming amendment to 26 U.S.C. 36B)',
    url: USC_36B,
    status: 'final',
  },

  // SNAP: time limit for adults without dependents, 7 U.S.C. 2015(o) and (d)(2); 7 CFR 273.24
  'snap.covered.age': snap(
    'who_is_covered',
    '7 U.S.C. 2015(o)(3)(A)',
    'Paragraph (2) shall not apply to an individual if the individual is under 18, or over 65, years of age.'
  ),
  'snap.limit.three_in_36': snap(
    'timing',
    '7 U.S.C. 2015(o)(2)',
    'No individual shall be eligible if, during the preceding 36-month period, the individual received benefits for not less than 3 months during which the individual did not work 20 hours or more per week, averaged monthly; participate in and comply with a work program for 20 hours or more per week; or participate in and comply with a workfare program.'
  ),
  'snap.exempt.unfit': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(B)',
    'Paragraph (2) shall not apply to an individual if the individual is medically certified as physically or mentally unfit for employment.'
  ),
  'snap.exempt.unfit_proof': snapReg(
    'exemption',
    '7 CFR 273.24(c)',
    'An individual is medically certified as physically or mentally unfit for employment if he or she is receiving temporary or permanent disability benefits issued by governmental or private sources; is obviously mentally or physically unfit for employment as determined by the State agency; or provides a statement from a physician, physician\u2019s assistant, nurse, nurse practitioner, licensed or certified psychologist, social worker, or other medical personnel the State agency determines appropriate.'
  ),
  'snap.exempt.child_under_14': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(C)',
    'Paragraph (2) shall not apply to an individual if the individual is a parent or other member of a household with responsibility for a dependent child under 14 years of age.'
  ),
  'snap.exempt.general_work_rules': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(D)',
    'Paragraph (2) shall not apply to an individual if the individual is otherwise exempt under subsection (d)(2).'
  ),
  'snap.exempt.pregnant': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(E)',
    'Paragraph (2) shall not apply to an individual if the individual is a pregnant woman.'
  ),
  'snap.exempt.tribal': snap(
    'exemption',
    '7 U.S.C. 2015(o)(3)(F)-(G)',
    'Paragraph (2) shall not apply to an individual if the individual is an Indian or an Urban Indian (as defined in section 4 of the Indian Health Care Improvement Act) or a California Indian described in section 809(a) of that Act.'
  ),
  'snap.exempt.removed_2023': snap(
    'who_is_covered',
    '7 U.S.C. 2015(o)(3), as amended by Pub. L. 119-21, sec. 10102',
    'The exceptions added in 2023 for a homeless individual, a veteran, and an individual 24 years of age or younger who was in foster care at 18 were struck by the 2025 amendment.'
  ),
  'snap.exempt.unemployment_benefits': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(A)',
    'A person is exempt if the person is currently subject to and complying with a work registration requirement under the unemployment compensation system.'
  ),
  'snap.exempt.tanf_work_rules': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(A)',
    'A person is exempt if the person is currently subject to and complying with a work registration requirement under title IV of the Social Security Act.'
  ),
  'snap.exempt.child_under_6': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(B)',
    'A person is exempt if the person is a parent or other member of a household with responsibility for the care of a dependent child under age 6.'
  ),
  'snap.exempt.care_incapacitated': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(B)',
    'A person is exempt if the person is a parent or other member of a household with responsibility for the care of an incapacitated person.'
  ),
  'snap.exempt.student': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(C)',
    'A person is exempt if the person is a bona fide student enrolled at least half time in any recognized school, training program, or institution of higher education (students in higher education must also meet subsection (e)).'
  ),
  'snap.exempt.treatment': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(D)',
    'A person is exempt if the person is a regular participant in a drug addiction or alcoholic treatment and rehabilitation program.'
  ),
  'snap.exempt.thirty_hours_or_wages': snap(
    'exemption',
    '7 U.S.C. 2015(d)(2)(E)',
    'A person is exempt if the person is employed a minimum of 30 hours per week or receiving weekly earnings which equal the minimum hourly rate under the Fair Labor Standards Act of 1938 multiplied by 30 hours.'
  ),
  'snap.exempt.discretionary': snap(
    'exemption',
    '7 U.S.C. 2015(o)(6)',
    'A State agency may provide an exemption from paragraph (2) for covered individuals, up to a limited number of exemptions each fiscal year.'
  ),
  'snap.activity.work': snap(
    'activity',
    '7 U.S.C. 2015(o)(2)(A)',
    'Work 20 hours or more per week, averaged monthly.'
  ),
  'snap.activity.work_types': snapReg(
    'activity',
    '7 CFR 273.24(a)',
    'Working means work in exchange for money; work in exchange for goods or services (\u201cin kind\u201d work); unpaid work, verified under standards established by the State agency; or any combination of these.'
  ),
  'snap.activity.unpaid_work': snapReg(
    'activity',
    '7 CFR 273.24(a)',
    'Unpaid work, verified under standards established by the State agency.',
    'not_final'
  ),
  'snap.activity.work_program': snap(
    'activity',
    '7 U.S.C. 2015(o)(2)(B)',
    'Participate in and comply with the requirements of a work program for 20 hours or more per week. A work program includes a program under the Workforce Innovation and Opportunity Act, a program under section 236 of the Trade Act of 1974, and an employment and training program other than job search alone.'
  ),
  'snap.activity.workfare': snap(
    'activity',
    '7 U.S.C. 2015(o)(2)(C)',
    'Participate in and comply with the requirements of a workfare program.'
  ),
  'snap.activity.combination': snap(
    'activity',
    '7 U.S.C. 2015(o)(2)(A)-(B)',
    'Work 20 hours or more per week, averaged monthly; participate in and comply with the requirements of a work program for 20 hours or more per week.',
    'not_final'
  ),
  'snap.reporting.good_cause': snapReg(
    'reporting_notice',
    '7 CFR 273.24(b)',
    'If an individual would have worked an average of 20 hours per week but missed some work for good cause, the individual shall be considered to have met the work requirement if the absence from work is temporary and the individual retains his or her job.'
  ),
  'snap.timing.regain': snap(
    'timing',
    '7 U.S.C. 2015(o)(5)',
    'An individual denied eligibility under paragraph (2) shall regain eligibility if, during a 30-day period, the individual works 80 or more hours; participates in and complies with a work program for 80 or more hours; or participates in and complies with a workfare program. An individual who regains eligibility and then stops meeting the rule may receive benefits for one additional period of 3 consecutive months in the 36-month period.'
  ),
  'snap.timing.area_waiver': snap(
    'timing',
    '7 U.S.C. 2015(o)(4)',
    'On the request of a State agency, the Secretary may waive paragraph (2) for a group of individuals in the State if the area in which the individuals reside has an unemployment rate of over 10 percent.',
    'not_final'
  ),
} satisfies Record<string, RuleSource>;

export type RuleId = keyof typeof RULE_SOURCES;

export interface Rule extends RuleSource {
  id: RuleId;
  /** Plain-language name. English; translated copies live in `CoverageStrings.ruleLabels`. */
  label: string;
  /** False until the quote and citation are checked against the official text. */
  verified: boolean;
  /** ISO date of the last check against the source, or null if never checked. */
  lastChecked: string | null;
  /** Why the rule is not final. Present on every `not_final` rule. */
  note?: string;
}

export const RULE_IDS = Object.keys(RULE_SOURCES) as RuleId[];

/**
 * The ISO date each rule's quote and citation were last checked against the
 * official text. A rule counts as verified once it is listed here.
 */
const CHECKED: Partial<Record<RuleId, string>> = {};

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
