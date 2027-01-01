import type { RuleId } from './rules';
import type { QuestionId } from './types';

/**
 * Every sentence a person can see from this module, in English. A translated
 * bundle has the same shape; pass it to `evaluateCoverage` and `questionPath`.
 * `{name}` marks a value the engine fills in. Wording never states a legal
 * conclusion: results "appear", grounds "may" apply, and the agency decides.
 */

interface QuestionStrings {
  text: string;
  help?: string;
  options?: Record<string, string>;
}

const yesNo = { yes: 'Yes', no: 'No' };

const questions = {
  benefits: {
    text: 'Which of these do you get now?',
    help: 'OHP is the Oregon Health Plan. It is free health coverage. It is also called Medicaid. SNAP is money for food on an Oregon Trail card.',
    options: {
      ohp: 'Oregon Health Plan (OHP)',
      snap: 'SNAP food benefits',
      both: 'Both',
    },
  },
  age: {
    text: 'How old are you?',
    help: 'The rules depend on your age.',
  },
  county: {
    text: 'What county do you live in?',
    help: 'The SNAP rule is in force in most of Oregon. ODHS lists seven counties and some Tribal lands as exempt through 2026.',
    options: { not_sure: 'I am not sure' },
  },
  pregnancy: {
    text: 'Are you pregnant, or were you pregnant in the last 12 months?',
    options: {
      pregnant: 'I am pregnant now',
      recent: 'I was pregnant in the last 12 months',
      no: 'No',
    },
  },
  medicare: {
    text: 'Do you have Medicare?',
    help: 'Medicare is the federal health plan for people 65 or older. Some people with a disability have it too. The card is red, white and blue.',
    options: { yes: 'Yes', no: 'No', not_sure: 'I am not sure' },
  },
  tribal: {
    text: 'Are you American Indian or Alaska Native?',
    options: {
      member: 'Yes, I am an enrolled member of a federally recognized tribe, or I am Alaska Native',
      ihs_eligible:
        'I am not enrolled. But I can get care as an Indian from the Indian Health Service, a tribal clinic, or an urban Indian clinic',
      no: 'No',
    },
  },
  caresForChild: {
    text: 'Does a child you are responsible for live with you?',
    help: 'Say yes if you are the parent or legal guardian of the child, or the relative who takes care of them. If you care for a child who does not live with you, say no here and tell ODHS. For OHP, that may still exempt you.',
    options: yesNo,
  },
  youngestChildAge: {
    text: 'How old is the youngest child?',
    help: 'If the child is not 1 year old yet, enter 0.',
  },
  health: {
    text: 'Are any of these true for you? Pick all that fit.',
    help: 'A health problem can be an injury or a long illness. It can be a mental health condition. It can be a problem with drugs or alcohol. A support group alone, like AA or NA, is not a treatment program.',
    options: {
      ssi_ssdi: 'I get SSI or SSDI (disability pay from Social Security)',
      other_disability_pay: 'I get other disability pay. Examples: VA, workers\u2019 comp, or private insurance.',
      health_condition:
        'I have a health problem, of the body or mind, that makes it hard to work or do daily tasks',
      in_treatment: 'I go to a drug or alcohol treatment program',
      cares_for_disabled: 'I take care of a person who has a disability or is very sick',
    },
  },
  situations: {
    text: 'Are any of these true for you? Pick all that fit.',
    help: 'Did you apply for unemployment, and are you still waiting? Does the VA pay you at the 100% rate? If so, tell ODHS. That may count too. In Oregon, children in foster care get OHP. OHP is Medicaid.',
    options: {
      veteran_total: 'I am a veteran. The VA rates my disability as total (100%)',
      veteran_partial: 'I am a veteran. The VA rates my disability at less than 100%',
      foster_care_at_18: 'I was in foster care when I turned 18. I had OHP or Medicaid while I was in foster care',
      tanf_jobs: 'I get TANF cash help, and I am meeting its work rules (my JOBS plan)',
      unemployment_benefits: 'I get unemployment benefits now',
      recent_release: 'I got out of jail or prison in the last 9 months',
    },
  },
  school: {
    text: 'Are you in high school, a GED program, college, or a career and technical school?',
    help: 'Not sure? Ask your school if you count as at least half-time. A job training program comes up in a later question.',
    options: {
      half_time_or_more: 'Yes, half-time or more',
      less_than_half_time: 'Yes, less than half-time',
      none: 'No',
    },
  },
  workHours: {
    text: 'In a usual month, how many hours do you work for pay?',
    help: 'Count all your jobs, gig work, and work for yourself. Also count work you trade for housing or other needs. If you know your hours for a week, multiply by 4. Enter 0 if you do not work now.',
  },
  monthlyEarnings: {
    text: 'In a usual month, how much do you earn from work before taxes?',
    help: 'Add up the pay from all your jobs. Use the amount before taxes come out. If you work for yourself, subtract your work costs. A close guess is okay.',
  },
  householdMonthlyIncome: {
    text: 'In a usual month, how much income does your household get in all, before taxes?',
    help: 'For OHP, the income of your household can meet the rule. Count your pay and the pay of a spouse who lives with you. If you work for yourself, subtract your work costs. ODHS decides who else counts. Count unemployment pay and Social Security too. Do not count SSI, SNAP, child support, tax refunds, or most VA benefits. A close guess is okay.',
  },
  otherActivities: {
    text: 'Do you do any of these? Pick all that fit.',
    options: {
      work_program: 'A work or job training program, like STEP or a WorkSource program in Oregon',
      volunteer: 'Volunteer work or community service for a group that can confirm my hours',
    },
  },
  workProgramHours: {
    text: 'In a usual month, how many hours do you spend in the work or training program? Leave out time you spend only looking for a job.',
    help: 'Time spent only looking for a job may not count. In most programs, it has to be less than half of your hours. If yours is, ask ODHS to count it too.',
  },
  volunteerHours: {
    text: 'In a usual month, how many hours do you volunteer?',
    help: 'For OHP, count only hours with a public agency or a nonprofit that keeps track of them, and leave out political work. For SNAP, you need a signed letter that shows your hours.',
  },
  otherFacts: {
    text: 'Last few things. Are any of these true for you? Pick all that fit.',
    options: {
      seasonal: 'My work is seasonal. I work only part of the year, like farm, fishing, or holiday work',
      hospital_stay: 'I stayed at least one night in a hospital, nursing home, or mental health hospital in the last 6 months',
      medical_travel:
        'I had to travel far from home for a long time to get care for a serious illness. The care was for me or for someone who depends on me',
      disaster: 'The President declared a disaster or emergency in my county',
    },
  },
  earningsLast6Months: {
    text: 'How much did you earn from work in the last 6 months, in total, before taxes?',
    help: 'Add up all 6 months. If you work for yourself, subtract your work costs. A close guess is okay.',
  },
} satisfies Record<QuestionId, QuestionStrings>;

const ruleLabels = {
  'ohp.covered.adult_group': 'Who the OHP work rule covers: adults ages 19 to 64 in the adult OHP group',
  'ohp.auto.under_19': 'Under 19: the rule counts as met',
  'ohp.auto.medicare': 'On Medicare: the rule counts as met',
  'ohp.auto.other_group': 'In another OHP group: the rule counts as met',
  'ohp.auto.recent_release': 'In jail or prison in the 3 months before a month: that month counts as met',
  'ohp.exempt.former_foster_youth': 'Former foster youth under 26',
  'ohp.exempt.former_foster_youth_group': 'Who counts as former foster youth: under 26, in foster care at 18, with Medicaid then',
  'ohp.exempt.tribal': 'American Indian and Alaska Native people',
  'ohp.exempt.caregiver_child': 'Parent or caregiver of a child age 13 or younger',
  'ohp.exempt.caregiver_disabled': 'Parent or caregiver of a person with a disability: who counts as a caregiver',
  'ohp.exempt.veteran_total': 'Veteran with a total (100 percent) disability rating, lasting or not',
  'ohp.exempt.medically_frail': 'Medically frail or special medical needs: a health condition that makes the rule hard to meet',
  'ohp.exempt.tanf': 'Meeting TANF work rules',
  'ohp.exempt.snap_work_rule': 'In a SNAP household and not exempt from the SNAP work rules',
  'ohp.exempt.snap_work_rule_reading':
    'How the federal agency reads the SNAP ground: the SNAP rule has to apply to you, and the state does not check that you meet it',
  'ohp.exempt.treatment': 'In a drug or alcohol treatment program',
  'ohp.exempt.pregnant': 'Pregnant, or covered after a pregnancy',
  'ohp.exempt.postpartum': 'Coverage for 12 months after a pregnancy, for a person who had Medicaid while pregnant',
  'ohp.activity.work': 'Work at least 80 hours a month',
  'ohp.activity.community_service': 'Community service for at least 80 hours a month: what counts',
  'ohp.activity.work_program': 'A work program for at least 80 hours a month',
  'ohp.activity.school': 'School at least half-time: which schools count',
  'ohp.activity.combination': 'A mix of work, service, work program and school hours that adds up to 80',
  'ohp.activity.income': 'Monthly household income of at least 80 hours at the federal minimum wage',
  'ohp.activity.seasonal': 'Seasonal workers: average income over the last 6 months',
  'ohp.hardship.optional': 'Hard months a state may choose to excuse. Oregon does',
  'ohp.timing.lookback': 'Which months are checked',
  'ohp.timing.six_month_renewal': 'OHP renewal every 6 months for the adult group, except American Indian and Alaska Native members',
  'ohp.reporting.data_first': 'The state must check the records it already has first',
  'ohp.reporting.notice_30_days': 'Notice and 30 days to respond, counted from the day you get it, before OHP can end',
  'ohp.timing.federal_start': 'When states must start the rule',
  'ohp.timing.oregon_start': 'When Oregon starts the rule, and how long a state can be given extra time',
  'ohp.consequence.marketplace': 'Marketplace premium help after losing OHP under this rule',
  'snap.covered.age': 'Who the SNAP time limit covers by age. Oregon applies it to ages 18 to 64',
  'snap.limit.three_in_36': 'The SNAP time limit: 3 months in 36 without meeting the work rule',
  'snap.exempt.unfit': 'Not able to work for a physical or mental health reason',
  'snap.exempt.unfit_proof': 'How to show you are not able to work',
  'snap.exempt.child_under_14': 'Responsible for a child under 14',
  'snap.exempt.general_work_rules': 'Exempt under the general SNAP work rules',
  'snap.exempt.pregnant': 'Pregnant',
  'snap.exempt.tribal': 'American Indian and Alaska Native people',
  'snap.exempt.removed_2023': 'The 2025 law replaced the list of exemptions. Homeless people, veterans and former foster youth are no longer on it',
  'snap.exempt.unemployment_benefits': 'Getting unemployment benefits, or applied and following its work rules',
  'snap.exempt.tanf_work_rules': 'Meeting TANF work rules',
  'snap.exempt.child_under_6': 'Caring for a child under 6',
  'snap.exempt.care_incapacitated': 'Caring for a person who cannot care for themselves',
  'snap.exempt.student': 'Student enrolled at least half-time',
  'snap.exempt.treatment': 'In a drug or alcohol treatment program',
  'snap.exempt.thirty_hours_or_wages': 'Working 30 hours a week, or earning the same as 30 hours at minimum wage',
  'snap.exempt.discretionary': 'Extra exemptions the state can hand out',
  'snap.activity.work': 'Work 20 hours a week, averaged over the month',
  'snap.activity.work_types': 'What counts as work',
  'snap.activity.unpaid_work': 'Unpaid and volunteer work',
  'snap.activity.work_program': 'A work program for 20 hours a week',
  'snap.activity.workfare': 'Workfare',
  'snap.activity.combination': 'Adding work hours and work program hours together',
  'snap.activity.oregon_earnings': 'Oregon: earning at least $580 a month',
  'snap.reporting.good_cause': 'Missed hours for a good reason',
  'snap.reporting.hours_drop': 'Telling the agency when your hours drop below 20 a week',
  'snap.timing.regain': 'How to get SNAP back after the time limit',
  'snap.timing.area_waiver': 'Areas where the time limit is on hold',
} satisfies Record<RuleId, string>;

/** One note for each rule whose status is `not_final`. Shown as a caveat. */
const ruleNotes = {
  'ohp.timing.six_month_renewal':
    'Federal law sets six-month renewals from January 2027. Oregon says they start in late 2027 and has not given a date.',
  'snap.activity.oregon_earnings':
    'This pay test is on the ODHS website, not in the federal rule. Two ODHS pages word it in different ways. Ask ODHS before you rely on it.',
  'snap.timing.area_waiver':
    'ODHS lists seven counties and some Tribal lands as exempt through 2026. It has not published the list for 2027. Check with ODHS.',
} satisfies Partial<Record<RuleId, string>>;

const headlines = {
  ohp: {
    not_applicable: 'The OHP work rule does not appear to apply to you.',
    exempt: 'You appear to be exempt from the OHP work rule.',
    meeting: 'You appear to meet the OHP work rule.',
    short: 'The OHP work rule appears to apply to you, and you appear to be short.',
    cannot_tell: 'We cannot tell yet if you meet the OHP work rule.',
  },
  snap: {
    not_applicable: 'The SNAP work rule does not appear to apply to you.',
    exempt: 'You appear to be exempt from the SNAP work rule.',
    meeting: 'You appear to meet the SNAP work rule.',
    short: 'The SNAP work rule appears to apply to you, and you appear to be short.',
    cannot_tell: 'We cannot tell yet if you meet the SNAP work rule.',
  },
};

/**
 * Other headlines for the same outcome kinds, used when the plain one would
 * mislead: a result that rests on another program, or on a date.
 */
const headlineVariants = {
  /** `exempt`, when the only ground is that the SNAP work rule applies to the person. */
  ohp_through_snap:
    'You appear to be exempt from the OHP work rule for now. This lasts only while you get SNAP and the SNAP work rule applies to you.',
  /** `short`, when a ground that someone else decides, or that lasts a short time, is also in play. */
  ohp_short_may_be_exempt:
    'The OHP work rule appears to apply to you, and you appear to be short. A reason you gave may exempt you. Ask {agency}.',
  snap_short_may_be_exempt:
    'The SNAP work rule appears to apply to you, and you appear to be short. A reason you gave may exempt you. Ask {agency}.',
  /** `not_applicable`, for a county on the dated exempt list. */
  snap_county_through:
    'The SNAP work rule does not appear to apply in {county} County through {date}. We cannot tell yet about {nextYear}.',
};

const reasons = {
  ohp_under_19: 'You are under {minAge}. The OHP work rule starts at age {minAge}.',
  ohp_65_or_older: 'You are older than {maxAge}. The OHP work rule covers adults ages {minAge} to {maxAge}.',
  ohp_medicare: 'You have Medicare. The OHP work rule does not cover people with Medicare.',
  ohp_pregnant: 'You are pregnant. The OHP work rule does not cover people who are pregnant.',
  ohp_group_unknown:
    'The rule covers adults who get OHP through the adult group. {agency} knows which group you are in. If you get OHP another way, the rule may not apply to you.',
  ohp_medicare_unknown:
    'You are not sure if you have Medicare. If you do, the rule does not appear to apply to you.',
  ohp_hours_met:
    'You reported {hours} hours a month of work, volunteering and work programs. The rule asks for {required}.',
  ohp_hours_short:
    'You reported {hours} hours a month of work, volunteering and work programs. The rule asks for {required}. You appear to be short. Hours you still need: {short}.',
  ohp_income_met:
    'You reported {earnings} a month from work. That is at least {threshold}, so your pay appears to meet the rule. {agency} decides what counts as income.',
  ohp_household_income_met:
    'You reported {income} a month in household income. That is at least {threshold}, so it appears to meet the rule. {agency} decides whose income counts.',
  ohp_income_short:
    'You reported {earnings} a month in income. The income route needs at least {threshold} a month for your household.',
  ohp_school_met: 'You are in school at least half-time. That appears to meet the rule.',
  ohp_school_part_time:
    'You are in school less than half-time. Class time can count toward the hours: about {hours} hours a month for each credit hour. Ask {agency} to count it.',
  ohp_seasonal_maybe:
    'Your work is seasonal. Your pay for the last {months} months averages {average} a month. The rule asks for {threshold}. {agency} decides if your work counts as seasonal.',
  ohp_seasonal_short:
    'Your pay for the last {months} months averages {average} a month. The seasonal route needs {threshold}.',
  ohp_unemployment_not_listed: 'Getting unemployment benefits is not on the list of OHP exemptions.',
  ohp_if_snap_stops:
    'If your SNAP stops, the OHP work rule applies to you on its own. The same is true if {agency} exempts you from the SNAP work rule. This is where you would stand then.',
  ohp_snap_not_counted:
    'You get SNAP, but the SNAP work rule does not appear to apply to you. So SNAP does not exempt you from the OHP work rule. Oregon says you then need to meet the OHP rule or have an OHP exemption.',
  snap_under_18: 'You are under {minAge}. The SNAP work rule starts at age {minAge}.',
  snap_65_or_older: 'You are older than {maxAge}. The SNAP work rule covers adults ages {minAge} to {maxAge}.',
  snap_pregnant: 'You are pregnant. The SNAP work rule does not apply during pregnancy.',
  snap_county_waived: 'The SNAP time limit is on hold in {county} County right now.',
  snap_county_unknown:
    'The SNAP time limit may apply where you live. We could not confirm it for your county. Check with {agency}.',
  snap_county_exempt_list:
    '{agency} listed {county} County as exempt from the SNAP work rule through {date}. It has not published a list for {nextYear}. Ask {agency} if the rule applies to you now.',
  snap_county_exempt_through:
    '{agency} lists {county} County as a place where people do not have to meet the SNAP work rule through {date}.',
  snap_county_next_list:
    '{agency} has not published the list of exempt counties for {nextYear}. The list can change each January. Check again in January. Or ask {agency} now.',
  snap_if_rule_returns:
    'If the SNAP work rule applies in {county} County in {nextYear}, this is where you would stand.',
  snap_oregon_pay_maybe:
    'You reported {earnings} a month from work. The {agency} website says pay of at least {threshold} a month may meet the rule. Ask {agency} to count your pay.',
  snap_hours_met: 'You reported {hours} hours a month. The rule asks for {required}. That is {weekly} hours a week.',
  snap_hours_short:
    'You reported {hours} hours a month that count for sure. The rule asks for {required}. You appear to be short. Hours you still need: {short}.',
  snap_hours_maybe:
    'You reported {possible} hours a month in all. Only {hours} of them count for sure. The rule asks for {required}.',
  snap_thirty_hours_met:
    'You work about {weeklyHours} hours a week or more. That appears to meet the rule by itself.',
  snap_wages_met:
    'You reported {earnings} a month from work. That is about {weekly} a week. Pay of {threshold} a week or more appears to meet the rule.',
  snap_wages_met_monthly:
    'You reported {earnings} a month from work. {agency} says pay of {oregon} a month or more is enough. That appears to meet the rule.',
  snap_wages_short:
    'You reported {earnings} a month from work. That is about {weekly} a week. The pay route needs {threshold} a week.',
  snap_veteran_not_exempt: 'Being a veteran does not exempt you from the SNAP work rule by itself. This changed in 2025.',
  snap_foster_not_exempt:
    'Having been in foster care no longer exempts you from the SNAP work rule. This changed in 2025.',
  child_age_unknown: 'You care for a child. We need the age of the child to know if that exempts you.',
  hours_unknown: 'We do not know your work hours yet.',
};

interface GroundStrings {
  text: string;
  claim: string;
  proof: string;
}

const grounds = {
  ohp: {
    ohp_child: {
      text: 'You are the parent or caregiver of a child age {maxAge} or younger. This appears to exempt you.',
      claim: 'Make sure {agency} has your child listed in your home, with the right birth date.',
      proof: 'The birth certificate of your child, or a school or medical record that shows their age and address.',
    },
    ohp_tribal: {
      text: 'You are American Indian or Alaska Native. This appears to exempt you.',
      claim: 'Tell {agency} that you are American Indian or Alaska Native.',
      proof: 'Your tribal ID or enrollment letter. A letter from your Indian health clinic works too.',
    },
    ohp_veteran: {
      text: 'You are a veteran, and the VA rates your disability as total. This appears to exempt you.',
      claim: 'Tell {agency} you are a veteran. Say your VA rating is total (100%). If the rating is not permanent, expect to confirm it each year.',
      proof: 'Your VA benefits letter that shows a total (100%) rating.',
    },
    ohp_treatment: {
      text: 'You are in a drug or alcohol treatment program. This appears to exempt you.',
      claim: 'Tell {agency} you are in a treatment program. Ask if it sets a minimum time in the program.',
      proof: 'A letter from your treatment program that says you take part.',
    },
    ohp_disability_benefits: {
      text: 'You get SSI or SSDI. Oregon lists getting SSDI or SSI as a health exemption. The OHP work rule also does not appear to cover people who get SSI. This appears to exempt you.',
      claim: 'Tell {agency} you get SSI or SSDI. Ask to be marked as exempt. In 2027 Oregon does not ask for a note from a doctor.',
      proof: 'Your award letter from Social Security.',
    },
    ohp_tanf: {
      text: 'You get TANF and are meeting its work rules. This appears to exempt you.',
      claim: 'You do not need to send anything for this. {agency} checks it in its TANF records. A letter may say the OHP work rule applies to you. If so, tell {agency} you are meeting your TANF work rules.',
      proof: 'Your JOBS plan, and any record that shows you took part.',
    },
    ohp_postpartum: {
      text: 'You were pregnant in the last 12 months. If you had OHP while you were pregnant, the OHP work rule may not apply to you for 12 months after the pregnancy ended.',
      claim: 'Tell {agency} the date your pregnancy ended. Ask {agency} to check if you had OHP then.',
      proof: 'A record of the birth, or of the date the pregnancy ended.',
    },
    ohp_foster: {
      text: 'You were in foster care when you turned 18, you had OHP or Medicaid then, and you are under {underAge}. This appears to exempt you.',
      claim: 'You do not need to send anything for this. {agency} checks it in its records. A letter may say the OHP work rule applies to you. If so, tell {agency} you were in foster care at 18.',
      proof: 'Any letter or record that shows you were in foster care at 18.',
    },
    ohp_snap_work_rule: {
      text: 'You get SNAP, and the SNAP work rule appears to apply to you. People in that group appear to be exempt from the OHP work rule. This lasts only while you get SNAP and its work rule applies to you.',
      claim: 'You do not need to send anything for this. {agency} checks it in its SNAP records. Tell {agency} right away if your SNAP stops.',
      proof: 'Your latest SNAP notice, and the proof of hours you keep for SNAP.',
    },
    ohp_health_condition: {
      text: 'You have a health problem that makes work or daily tasks hard. You may count as \u201cmedically frail,\u201d which is an exemption. This can include a drug or alcohol problem in the last 5 years. {agency} decides this.',
      claim: 'Ask {agency} how to be marked as medically frail. In 2027 Oregon does not ask for a note from a doctor.',
      proof: 'A note from your doctor, nurse, or counselor that names your health problem and how it limits you.',
    },
    ohp_care_disabled: {
      text: 'You take care of a person with a disability. This may exempt you if you give that care on a regular basis. If the person is not family and does not live with you, the rule asks for 80 hours of care a month. {agency} decides this.',
      claim: 'Tell {agency} you care for a person with a disability, how often, and if you live together. Ask if that exempts you.',
      proof: 'A note from the doctor or care manager of that person that says you give their care.',
    },
    ohp_recent_release: {
      text: 'You got out of jail or prison not long ago. The months soon after release count as met. Federal law covers {months} months. Oregon looks back {applying} months when you apply and {renewing} months when you renew. This does not last.',
      claim: 'Tell {agency} your release date.',
      proof: 'Your release papers.',
    },
    ohp_hospital_stay: {
      text: 'You stayed in a hospital or care facility in the last 6 months. A state may let the month of your stay count as met if you ask.',
      claim: 'Tell {agency} the dates of your stay. Ask if that month can be excused.',
      proof: 'Your discharge papers or a bill that shows the dates.',
    },
    ohp_medical_travel: {
      text: 'You had to travel far from home for a long time to get care for a serious illness. A state may let that month count as met if you ask.',
      claim: 'Tell {agency} the dates you were away for care. Ask if that month can be excused.',
      proof: 'A letter from the clinic or hospital that shows the dates of care.',
    },
    ohp_disaster: {
      text: 'Your county has a federal disaster or emergency in place. A state may let those months count as met.',
      claim: 'Ask {agency} if months during the disaster can be excused.',
      proof: 'A news story or notice that names your county and the dates.',
    },
  },
  snap: {
    snap_child: {
      text: 'You are responsible for a child under {underAge} who lives with you. This appears to exempt you.',
      claim: 'Make sure {agency} has your child on your SNAP case, with the right birth date.',
      proof: 'The birth certificate of your child, or a school or medical record that shows their age and address.',
    },
    snap_unemployment: {
      text: 'You get unemployment benefits. This appears to exempt you.',
      claim: 'Tell {agency} you get unemployment benefits.',
      proof: 'Your unemployment award letter or payment record.',
    },
    snap_tribal: {
      text: 'You are an enrolled member of a tribe, or you are Alaska Native. This appears to exempt you.',
      claim: 'Tell {agency} that you are a tribal member or Alaska Native.',
      proof: 'Your tribal ID or enrollment letter, or a record that shows you are Alaska Native.',
    },
    snap_disability_benefits: {
      text: 'You get disability pay. That appears to show you are exempt for health reasons.',
      claim: 'Tell {agency} you get disability pay.',
      proof: 'Your award letter from Social Security, the VA, or your insurance company.',
    },
    snap_student: {
      text: 'You are in school at least half-time. This appears to exempt you from the time limit.',
      claim:
        'Tell {agency} you are a student at least half-time. If you are in college, ask about the other SNAP rules for students.',
      proof: 'A letter or class schedule from your school that shows you are at least half-time.',
    },
    snap_treatment: {
      text: 'You go to a drug or alcohol treatment program. This appears to exempt you.',
      claim: 'Tell {agency} you are in a treatment program.',
      proof: 'A letter from your treatment program that says you take part.',
    },
    snap_tanf: {
      text: 'You get TANF and are meeting its work rules. This appears to exempt you.',
      claim: 'Tell {agency} you are meeting your TANF work rules. Ask that your SNAP case shows it.',
      proof: 'Your JOBS plan, and any record that shows you took part.',
    },
    snap_tribal_ihs: {
      text: 'You can get care from Indian health services. You may count as exempt. Oregon lists this as an exemption. {agency} decides this.',
      claim: 'Tell {agency} you can get care from Indian health services. Ask if that exempts you.',
      proof: 'A letter from your Indian health clinic.',
    },
    snap_health_condition: {
      text: 'You have a health problem that makes work hard. You may be exempt if a medical provider says you are not able to work.',
      claim:
        'Ask your doctor, nurse, or counselor for a short note that says you are not able to work. Give it to {agency}.',
      proof: 'A copy of that note.',
    },
    snap_care_disabled: {
      text: 'You take care of a person who is disabled or very sick. This may exempt you if that person cannot care for themselves. The person does not have to live with you. {agency} decides this.',
      claim: 'Tell {agency} you care for this person. Ask if that exempts you.',
      proof: 'A note from the doctor or care manager of that person that says you give their care.',
    },
  },
} satisfies Record<'ohp' | 'snap', Record<string, GroundStrings>>;

export const COVERAGE_STRINGS_EN = {
  /**
   * BCP 47 tag used to write dates. Numbers and dollar amounts are written the
   * US way in every language ("$580", "37.5", "1,200"), because that is how
   * the number questions ask people to type them.
   */
  locale: 'en-US',
  disclaimer:
    'This is an estimate, not legal advice. Only ODHS or OHA can decide your case. Confirm with them before you act.',
  agency: { ohp: 'ODHS', snap: 'ODHS' },
  agencyHelp:
    'ODHS means Oregon Department of Human Services. OHA means Oregon Health Authority. OHA runs OHP.',
  programs: { ohp: 'Oregon Health Plan (OHP)', snap: 'SNAP food benefits' },
  noneOfThese: 'None of these',
  questions,
  ruleLabels,
  ruleNotes,
  headlines,
  headlineVariants,
  reasons,
  grounds,
  /**
   * Other wording for a ground when a different answer leads to it. The
   * ground keeps its key; only the sentences change.
   */
  groundVariants: {
    /** `snap_disability_benefits`, reached through a VA rating, total or lower, instead of an answer about disability pay. */
    snap_veteran_rating: {
      text: 'You are a veteran with a VA disability rating. If you get VA disability pay, that may exempt you for health reasons. Oregon lists veterans with a rating at any percent as exempt. {agency} decides this.',
      claim: 'Tell {agency} you are a veteran with a VA rating. Say if you get VA pay.',
      proof: 'Your VA benefits letter that shows your rating and your pay.',
    },
    /** `ohp_disability_benefits`, reached through disability pay that is not SSI or SSDI. */
    ohp_other_disability_pay: {
      text: 'You get disability pay. You may count as \u201cmedically frail,\u201d which is an exemption. {agency} decides this from your health, not from the pay alone.',
      claim: 'Tell {agency} you get disability pay, and why. Ask to be marked as medically frail. In 2027 Oregon does not ask for a note from a doctor.',
      proof: 'Your award letter from the VA or your insurance company.',
    },
    /** `ohp_foster`, at the one age where the Oregon OHP page and federal law differ. */
    ohp_foster_at_page_age: {
      text: 'You were in foster care when you turned 18. Federal law covers former foster youth under {underAge}. The Oregon OHP page says ages 19 to {pageAge}. So this may still exempt you at {pageAge}.',
      claim: 'Ask {agency} if the former foster youth exemption still covers you at {pageAge}.',
      proof: 'Any letter or record that shows you were in foster care at 18.',
    },
    /** `ohp_snap_work_rule`, while it is not known if the SNAP work rule applies to the person. */
    ohp_snap_work_rule_open: {
      text: 'You get SNAP. If the SNAP work rule applies to you, you may be exempt from the OHP work rule. That lasts only while you get SNAP. If you are exempt from the SNAP rule, the OHP rule applies on its own.',
      claim: 'Ask {agency} if the SNAP work rule applies to you, and if that covers the OHP work rule too.',
      proof: 'Your latest SNAP notice, and the proof of hours you keep for SNAP.',
    },
  },
  /** Added to an optional-hardship ground, by what Oregon has chosen. */
  hardship: {
    pending: 'Oregon has not said yet if it will allow this.',
    adopted: 'Oregon allows this.',
  },
  tell: {
    nothing_to_send: 'You do not need to send anything right now.',
    answer_any_notice:
      'If you get a letter about the work rule anyway, do not ignore it. Answer it and say why the rule does not apply to you.',
    tell_pregnant: 'Tell {agency} you are pregnant, if you have not yet.',
    tell_medicare: 'Make sure {agency} knows you have Medicare.',
    report_hours: 'Report your hours or pay when {agency} asks, and at each renewal.',
    report_drop: 'Tell {agency} if your hours or pay drop.',
    ohp_tell_2027: 'Oregon says that in 2027 you can tell {agency} an exemption fits you without sending proof. If a notice asks for proof, send it. Proof will be needed for more exemptions in 2028.',
    report_both:
      'Report both things: your hours and the reason you may be exempt. If one is not accepted, the other can still protect you.',
    backup_hours: 'Your hours or pay also appear to meet the rule. Report them too, as a backup.',
    claim_and_work:
      'Ask for the exemption now. Also work toward the hours, in case the exemption is not approved.',
    talk_soon: 'Call or visit {agency} soon. Ask what counts for you, and what to do if you cannot reach the hours.',
    report_rise: 'Tell {agency} as soon as your hours or pay go up.',
    snap_ground_plan:
      'Do not count on SNAP alone to keep OHP. If your SNAP stops, the OHP work rule applies to you on its own. Work toward the OHP hours too, if you can.',
    check_county_list:
      'Ask {agency} in January if your county is still on the exempt list. Then run this check again.',
    missing_answer: 'Answer the missing question to get a clearer result.',
    ask_agency: 'Ask {agency} about the open question. Until you know, plan as if the rule applies to you.',
    confirm: 'Confirm this result with {agency}. Only they can decide your case.',
  },
  keep: {
    notices: 'Every letter {agency} sends you.',
    copies: 'A copy of everything you send, with the date you sent it.',
    pay_stubs: 'Pay stubs, or a letter from your boss that shows your hours and pay.',
    household_income:
      'Proof of your household income, like pay stubs, benefit letters, bank statements, or tax forms.',
    hours_log: 'A simple log of your hours for each month.',
    volunteer_note: 'A signed note from the place where you volunteer, with your dates and hours.',
    program_record: 'A letter or attendance record from your work program.',
    school_letter: 'A letter or class schedule from your school that shows you are at least half-time.',
    medicare_card: 'A copy of your Medicare card.',
    pregnancy_note: 'A note from your doctor or clinic that shows you are pregnant and your due date.',
  },
  timing: {
    ohp_notice_window:
      'If {agency} cannot confirm that you meet the rule, it must send you a notice. You then have {days} days from the day you get it to show that you meet the rule, or that it does not apply to you. The notice counts as received {receipt} days after the date printed on it. Your OHP stays on during those {days} days.',
    ohp_data_first:
      '{agency} must first check the records it already has, like pay data. You may not need to send anything.',
    ohp_lookback_unknown:
      'The rule is checked when you apply and before each renewal. Oregon has not said how many months it will check.',
    ohp_lookback_known:
      'The rule is checked when you apply and at each renewal. When you apply, Oregon checks the month before. At a renewal, you need to meet the rule in at least {months} of the {window} months before your renewal date.',
    ohp_renewal:
      'Federal law moves adults in this OHP group to a renewal every {months} months. Oregon says this starts in late 2027. It does not apply to American Indian and Alaska Native members.',
    ohp_start_unknown:
      'Federal law says states must start this rule by {federalDate}, unless they get more time. The latest a state can wait is {latestDate}. The start date for Oregon is not confirmed.',
    ohp_start_known: 'Oregon starts this rule on {date}.',
    ohp_no_closure:
      'Oregon says you will not lose OHP, or be denied it, for not meeting this rule through {date}. Oregon has not said what happens after that date. Keep reporting, and read every letter.',
    /** In place of `ohp_no_closure` once its date has passed. */
    ohp_no_closure_ended:
      'Oregon said you would not lose OHP, or be denied it, for not meeting this rule, but only through {date}. That date has passed. Ask {agency} what happens now. Keep reporting, and read every letter.',
    ohp_marketplace:
      'If OHP ends because of this rule, you may not get help to pay for a Marketplace health plan. You can apply for OHP again at any time.',
    snap_three_months:
      'If you do not meet the rule and are not exempt, you can get SNAP for only {limitMonths} months in a {windowMonths}-month period. In Oregon the current period runs from {periodStart} to {periodEnd}.',
    snap_regain:
      'If SNAP stops, you can get it back. Work, volunteer, or take part in a work program for {hours} hours in {days} days in a row. Then tell {agency}. You can also get it back if you become exempt.',
    snap_good_cause:
      'If you missed hours for a short time for a reason you could not control, tell {agency}. Being sick, a family emergency, or having no ride are examples. You may still count as meeting the rule.',
    snap_report_by: 'If your hours fall below {required} in a month, tell {agency} by day {day} of the next month.',
    snap_county_applies: 'The SNAP time limit is in force in {county} County.',
    ohp_snap_ground_ends:
      'If you do not meet the SNAP work rule, SNAP can stop after {limitMonths} months. Then this reason to be exempt from the OHP work rule ends too.',
  },
  options: {
    ohp_more_hours:
      'Add more hours. You need {short} more a month. Work, volunteer work, and work program hours can be mixed to reach {required}.',
    ohp_income_route:
      'Or have household income of at least {threshold} a month before taxes. Then hours do not matter. Pay of a spouse and unemployment pay can count.',
    ohp_school_route: 'Or enroll at least half-time in high school, a GED program, college, or a career and technical school.',
    ohp_seasonal_route:
      'If your work is seasonal, your average pay for the last {months} months may count instead.',
    ohp_hardship_route:
      'A state may excuse hard months, like a hospital stay or a disaster. Oregon has not said if it will.',
    ohp_hardship_adopted:
      'Oregon excuses some hard months. A night in a hospital, long travel for medical care, or a disaster in your county are examples. Ask {agency}.',
    ohp_ask_exemption:
      'If your health or caring for family makes work hard, ask {agency} if you are exempt. Caring for a child age {maxAge} or younger who does not live with you may count too.',
    snap_more_hours: 'Work more hours. You need {short} more a month to reach {required}. That is {weekly} hours a week.',
    snap_mix_route: 'Paid work, volunteer work, and work program hours can be mixed to reach {required}.',
    snap_program_route:
      'Or join a work program, like STEP or a WorkSource program in Oregon, for {required} hours a month. Job search alone may not count.',
    snap_workfare_route: 'Ask {agency} about workfare. In workfare you work for a public or nonprofit group to keep your SNAP.',
    snap_income_route:
      'Or earn at least {threshold} a week from work before taxes. That is about {monthly} a month.',
    snap_income_route_oregon:
      'Or earn at least {threshold} a week from work before taxes. That is about {monthly} a month. {agency} says {oregon} a month is enough.',
    snap_work_types:
      'Work you do in trade for things like rent or food can count. Volunteer work counts too, with a signed letter that shows your hours.',
    snap_oregon_pay_route:
      'The {agency} website says pay of at least {threshold} a month may also meet the rule. This is not in the federal rule. Ask {agency} first.',
    snap_school_route: 'Students in school or training at least half-time are exempt from the time limit.',
    snap_discretionary:
      '{agency} has a small number of extra exemptions it can give out. You cannot claim one yourself, but you can ask.',
    snap_ask_exemption: 'If your health or caring for family makes work hard, ask {agency} if you are exempt.',
  },
  deciders: {
    missing_answer: 'We need your answer to this question: {question}',
    ohp_medicare: 'Whether you have Medicare. Check your health cards, or ask {agency}.',
    ohp_seasonal:
      'Whether {agency} counts your work as seasonal work. If it does, your pay for the last {months} months appears to meet the rule.',
    snap_combination:
      'Whether {agency} adds your work hours and your work program hours together. Together you have {total} hours a month.',
    snap_volunteer: 'Whether {agency} counts your {hours} volunteer hours a month as work.',
    snap_county:
      'Which county you live in. {agency} lists these counties as exempt from the SNAP work rule through {date}: {counties}.',
    snap_county_list:
      'Whether the SNAP work rule applies in {county} County now. {agency} listed it as exempt through {date}. It has not published a list for {nextYear}. Ask {agency}.',
    snap_ihs:
      'Whether {agency} exempts you because you can get care from Indian health services. The Oregon SNAP page lists this as an exemption. The federal law names tribal members and does not name this. Ask {agency} to mark it on your case.',
    snap_oregon_pay:
      'Whether {agency} counts your pay of {earnings} a month as meeting the rule. The {agency} website says pay of at least {threshold} a month may meet it. The federal rule counts hours. Ask {agency} to count your pay.',
    ohp_postpartum:
      'Whether you had OHP while you were pregnant. If you did, the OHP work rule does not appear to apply to you for now. That lasts until 12 months after the pregnancy ended. Tell {agency}.',
    ohp_snap_rule:
      'Whether the SNAP work rule applies to you. If it does, you appear to be exempt from the OHP work rule while you get SNAP. If {agency} exempts you from the SNAP rule, the OHP rule applies on its own.',
    ohp_snap_county:
      'Whether the SNAP work rule applies in {county} County in {nextYear}. {agency} has not published that list. If the SNAP rule applies to you, you appear to be exempt from the OHP rule while you get SNAP.',
  },
};

export type CoverageStrings = typeof COVERAGE_STRINGS_EN;

/** Replaces each `{name}` in a template. A name with no value is left as written. */
export function fill(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole
  );
}
