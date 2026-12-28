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
    help: 'OHP is the Oregon Health Plan. It is free health coverage, also called Medicaid. SNAP is money for food on an Oregon Trail card.',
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
    help: 'The SNAP rule can change from county to county.',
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
    help: 'Medicare is the federal health plan for people 65 or older and for some people with a disability. The card is red, white and blue.',
    options: { yes: 'Yes', no: 'No', not_sure: 'I am not sure' },
  },
  tribal: {
    text: 'Are you American Indian or Alaska Native?',
    options: {
      member: 'Yes, I am an enrolled member of a tribe',
      ihs_eligible:
        'I am not enrolled, but I can get care from the Indian Health Service, a tribal clinic, or an urban Indian clinic',
      no: 'No',
    },
  },
  caresForChild: {
    text: 'Does a child you are responsible for live with you?',
    help: 'Say yes if you are the parent or legal guardian of the child, or the relative who takes care of them.',
    options: yesNo,
  },
  youngestChildAge: {
    text: 'How old is the youngest child?',
    help: 'If the child is not 1 year old yet, enter 0.',
  },
  health: {
    text: 'Are any of these true for you? Pick all that fit.',
    help: 'A health problem can be an injury, a long illness, a mental health condition, or a problem with drugs or alcohol.',
    options: {
      ssi_ssdi: 'I get SSI or Social Security disability (SSDI)',
      other_disability_pay:
        'I get other disability pay, like VA disability, workers\u2019 comp, or private disability insurance',
      health_condition:
        'I have a health problem, of the body or mind, that makes it hard to work or do daily tasks',
      in_treatment: 'I go to a drug or alcohol treatment program',
      cares_for_disabled: 'I take care of a person who has a disability or is very sick',
    },
  },
  situations: {
    text: 'Are any of these true for you? Pick all that fit.',
    options: {
      veteran_total: 'I am a veteran, and the VA rates my disability as total (100%)',
      foster_care_at_18: 'I was in foster care when I turned 18',
      tanf_jobs: 'I get TANF cash help, and I follow my JOBS plan',
      unemployment_benefits: 'I get unemployment benefits now',
      recent_release: 'I was in jail or prison in the last 3 months',
    },
  },
  school: {
    text: 'Are you in school or a training program?',
    help: 'Not sure? Ask your school if you count as at least half-time.',
    options: {
      half_time_or_more: 'Yes, half-time or more',
      less_than_half_time: 'Yes, less than half-time',
      none: 'No',
    },
  },
  workHours: {
    text: 'In a usual month, how many hours do you work for pay?',
    help: 'Count all your jobs, gig work, and work for yourself. If you know your hours for a week, multiply by 4. Enter 0 if you do not work now.',
  },
  monthlyEarnings: {
    text: 'In a usual month, how much do you earn from work before taxes?',
    help: 'Add up the pay from all your jobs. Use the amount before taxes come out. A close guess is okay.',
  },
  otherActivities: {
    text: 'Do you do any of these? Pick all that fit.',
    options: {
      work_program: 'A work or job training program, like the STEP program in Oregon',
      volunteer: 'Volunteer work or community service',
    },
  },
  workProgramHours: {
    text: 'In a usual month, how many hours do you spend in the work or training program?',
    help: 'Time spent only looking for a job may not count.',
  },
  volunteerHours: {
    text: 'In a usual month, how many hours do you volunteer?',
  },
  otherFacts: {
    text: 'Last few things. Are any of these true for you? Pick all that fit.',
    options: {
      seasonal: 'My work is seasonal. I work only part of the year, like farm, fishing, or holiday work',
      hospital_stay: 'I stayed in a hospital, nursing home, or mental health hospital this month',
      medical_travel:
        'I had to travel far from home for a long time to get care for a serious illness. The care was for me or for someone who depends on me',
      disaster: 'My county has a federal disaster or emergency in place',
    },
  },
  earningsLast6Months: {
    text: 'How much did you earn from work in the last 6 months, in total, before taxes?',
    help: 'Add up all 6 months. A close guess is okay.',
  },
} satisfies Record<QuestionId, QuestionStrings>;

const ruleLabels = {
  'ohp.covered.adult_group': 'Who the OHP work rule covers: adults ages 19 to 64 in the adult OHP group',
  'ohp.auto.under_19': 'Under 19: the rule counts as met',
  'ohp.auto.medicare': 'On Medicare: the rule counts as met',
  'ohp.auto.other_group': 'In another OHP group: the rule counts as met',
  'ohp.auto.recent_release': 'Left jail or prison in the last 3 months: the rule counts as met',
  'ohp.exempt.former_foster_youth': 'Former foster youth under 26',
  'ohp.exempt.tribal': 'American Indian and Alaska Native people',
  'ohp.exempt.caregiver_child': 'Parent or caregiver of a child age 13 or younger',
  'ohp.exempt.caregiver_disabled': 'Parent or caregiver of a person with a disability',
  'ohp.exempt.veteran_total': 'Veteran with a total disability rating',
  'ohp.exempt.medically_frail': 'Medically frail or special medical needs',
  'ohp.exempt.tanf': 'Meeting TANF work rules',
  'ohp.exempt.snap_work_rule': 'In a SNAP household and meeting the SNAP work rule',
  'ohp.exempt.treatment': 'In a drug or alcohol treatment program',
  'ohp.exempt.pregnant': 'Pregnant, or covered after a pregnancy',
  'ohp.activity.work': 'Work at least 80 hours a month',
  'ohp.activity.community_service': 'Community service for at least 80 hours a month',
  'ohp.activity.work_program': 'A work program for at least 80 hours a month',
  'ohp.activity.school': 'School at least half-time',
  'ohp.activity.combination': 'A mix of work, service, work program and school hours that adds up to 80',
  'ohp.activity.income': 'Monthly income of at least 80 hours at the federal minimum wage',
  'ohp.activity.seasonal': 'Seasonal workers: average income over the last 6 months',
  'ohp.hardship.optional': 'Hard months a state may choose to excuse',
  'ohp.timing.lookback': 'Which months are checked',
  'ohp.timing.six_month_renewal': 'OHP renewal every 6 months for the adult group',
  'ohp.reporting.data_first': 'The state must check the records it already has first',
  'ohp.reporting.notice_30_days': 'Notice and 30 days to respond before OHP can end',
  'ohp.timing.federal_start': 'When states must start the rule',
  'ohp.timing.oregon_start': 'When Oregon starts the rule',
  'ohp.consequence.marketplace': 'No Marketplace premium help after losing OHP under this rule',
  'snap.covered.age': 'Who the SNAP time limit covers: adults ages 18 to 64',
  'snap.limit.three_in_36': 'The SNAP time limit: 3 months in 36 without meeting the work rule',
  'snap.exempt.unfit': 'Not able to work for a physical or mental health reason',
  'snap.exempt.unfit_proof': 'How to show you are not able to work',
  'snap.exempt.child_under_14': 'Responsible for a child under 14',
  'snap.exempt.general_work_rules': 'Exempt under the general SNAP work rules',
  'snap.exempt.pregnant': 'Pregnant',
  'snap.exempt.tribal': 'American Indian and Alaska Native people',
  'snap.exempt.removed_2023': 'No longer exempt: homeless people, veterans, and former foster youth',
  'snap.exempt.unemployment_benefits': 'Getting unemployment benefits',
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
  'snap.reporting.good_cause': 'Missed work for a good reason',
  'snap.timing.regain': 'How to get SNAP back after the time limit',
  'snap.timing.area_waiver': 'Areas where the time limit is on hold',
} satisfies Record<RuleId, string>;

/** One note for each rule whose status is `not_final`. Shown as a caveat. */
const ruleNotes = {
  'ohp.hardship.optional':
    'Oregon has not said if it will excuse hard months, like a hospital stay or a disaster. Do not count on this yet.',
  'ohp.timing.lookback': 'Oregon has not said how many months it will check.',
  'ohp.timing.oregon_start':
    'Oregon has not confirmed the date it will start the OHP work rule. Check with ODHS or OHA.',
  'snap.activity.unpaid_work':
    'We have not confirmed if Oregon counts volunteer hours as work for SNAP. Ask ODHS.',
  'snap.activity.combination':
    'We have not confirmed if work hours and work program hours are added together for SNAP. Ask ODHS.',
  'snap.timing.area_waiver':
    'We have not confirmed which Oregon counties apply the SNAP time limit. It may apply where you live. Check with ODHS.',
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
    'You reported {hours} hours a month of work, volunteering and work programs. The rule asks for {required}. You appear to be {short} hours short.',
  ohp_income_met:
    'You reported {earnings} a month from work. That is at least {threshold}, so your pay appears to meet the rule.',
  ohp_income_short: 'You reported {earnings} a month from work. The pay route needs at least {threshold}.',
  ohp_school_met: 'You are in school at least half-time. That appears to meet the rule.',
  ohp_seasonal_maybe:
    'Your work is seasonal. Your pay for the last {months} months averages {average} a month. The rule asks for {threshold}. {agency} decides if your work counts as seasonal.',
  ohp_seasonal_short:
    'Your pay for the last {months} months averages {average} a month. The seasonal route needs {threshold}.',
  ohp_unemployment_not_listed: 'Getting unemployment benefits is not on the list of OHP exemptions.',
  snap_under_18: 'You are under {minAge}. The SNAP work rule starts at age {minAge}.',
  snap_65_or_older: 'You are older than {maxAge}. The SNAP work rule covers adults ages {minAge} to {maxAge}.',
  snap_pregnant: 'You are pregnant. The SNAP work rule does not apply during pregnancy.',
  snap_county_waived: 'The SNAP time limit is on hold in {county} County right now.',
  snap_county_unknown:
    'The SNAP time limit may apply where you live. We could not confirm it for your county. Check with {agency}.',
  snap_hours_met: 'You reported {hours} hours a month. The rule asks for {required}. That is {weekly} hours a week.',
  snap_hours_short:
    'You reported {hours} hours a month that count for sure. The rule asks for {required}. You appear to be {short} hours short.',
  snap_hours_maybe:
    'You reported {possible} hours a month in all. Only {hours} of them count for sure. The rule asks for {required}.',
  snap_thirty_hours_met:
    'You work about {weeklyHours} hours a week or more. That appears to meet the rule by itself.',
  snap_wages_met:
    'You reported {earnings} a month from work. That is about {weekly} a week. Pay of {threshold} a week or more appears to meet the rule.',
  snap_wages_short:
    'You reported {earnings} a month from work. That is about {weekly} a week. The pay route needs {threshold} a week.',
  snap_veteran_not_exempt: 'Being a veteran no longer exempts you from the SNAP work rule. This changed in 2025.',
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
      proof: 'Your tribal ID or enrollment letter, or a letter from your Indian health clinic.',
    },
    ohp_veteran: {
      text: 'You are a veteran, and the VA rates your disability as total. This appears to exempt you.',
      claim: 'Tell {agency} you are a veteran with a total disability rating.',
      proof: 'Your VA benefits letter that shows a total (100%) rating.',
    },
    ohp_treatment: {
      text: 'You are in a drug or alcohol treatment program. This appears to exempt you.',
      claim: 'Tell {agency} you are in a treatment program.',
      proof: 'A letter from your treatment program that says you take part.',
    },
    ohp_disability_benefits: {
      text: 'You get disability pay. You may count as \u201cmedically frail,\u201d which is an exemption. {agency} decides this.',
      claim: 'Tell {agency} you get disability pay. Ask to be marked as medically frail.',
      proof: 'Your award letter from Social Security, the VA, or your insurance company.',
    },
    ohp_tanf: {
      text: 'You get TANF and follow your JOBS plan. This may exempt you. {agency} decides if you are meeting the TANF work rules.',
      claim: 'Ask {agency} to confirm that you are meeting your TANF work rules.',
      proof: 'Your JOBS plan, and any record that shows you took part.',
    },
    ohp_postpartum: {
      text: 'You were pregnant in the last 12 months. You may still have OHP coverage for the time after a pregnancy. If so, the rule does not apply. {agency} decides this.',
      claim: 'Tell {agency} the date your pregnancy ended.',
      proof: 'A record of the birth, or of the date the pregnancy ended.',
    },
    ohp_foster: {
      text: 'You were in foster care when you turned 18, and you are under {underAge}. You may be in the former foster youth group, which is exempt. {agency} checks this in its records.',
      claim: 'Tell {agency} you were in foster care at 18. Ask which OHP group you are in.',
      proof: 'Any letter or record that shows you were in foster care at 18.',
    },
    ohp_snap_work_rule: {
      text: 'You appear to meet the SNAP work rule. People in a SNAP household who meet that rule may be excused from the OHP rule. {agency} decides this.',
      claim: 'Tell {agency} you get SNAP and meet its work rule.',
      proof: 'The same proof of hours you keep for SNAP.',
    },
    ohp_health_condition: {
      text: 'You have a health problem that makes work or daily tasks hard. You may count as \u201cmedically frail,\u201d which is an exemption. {agency} decides this.',
      claim: 'Ask {agency} how to be marked as medically frail.',
      proof: 'A note from your doctor, nurse, or counselor that names your health problem and how it limits you.',
    },
    ohp_care_disabled: {
      text: 'You take care of a person with a disability. This may exempt you. It depends on how the law defines a caregiver. {agency} decides this.',
      claim: 'Tell {agency} you care for a person with a disability. Ask if that exempts you.',
      proof: 'A note from the doctor or care manager of that person that says you give their care.',
    },
    ohp_recent_release: {
      text: 'You were in jail or prison in the last {months} months. The first months after release count as met. This does not last.',
      claim: 'Tell {agency} your release date.',
      proof: 'Your release papers.',
    },
    ohp_hospital_stay: {
      text: 'You stayed in a hospital or care facility this month. A state may let that month count as met.',
      claim: 'Tell {agency} the dates of your stay. Ask if that month can be excused.',
      proof: 'Your discharge papers or a bill that shows the dates.',
    },
    ohp_medical_travel: {
      text: 'You had to travel far from home for a long time to get care for a serious illness. A state may let that month count as met.',
      claim: 'Tell {agency} the dates you were away for care. Ask if that month can be excused.',
      proof: 'A letter from the clinic or hospital that shows the dates of care.',
    },
    ohp_disaster: {
      text: 'Your county has a federal disaster or emergency in place. A state may let that month count as met.',
      claim: 'Ask {agency} if months during the disaster can be excused.',
      proof: 'A news story or notice that names your county and the dates.',
    },
  },
  snap: {
    snap_child: {
      text: 'You are responsible for a child under {underAge} who lives with you. This appears to exempt you.',
      claim: 'Make sure {agency} has your child listed in your home, with the right birth date.',
      proof: 'The birth certificate of your child, or a school or medical record that shows their age and address.',
    },
    snap_unemployment: {
      text: 'You get unemployment benefits. This appears to exempt you.',
      claim: 'Tell {agency} you get unemployment benefits.',
      proof: 'Your unemployment award letter or payment record.',
    },
    snap_tribal: {
      text: 'You are an enrolled member of a tribe. This appears to exempt you.',
      claim: 'Tell {agency} that you are a tribal member.',
      proof: 'Your tribal ID or enrollment letter.',
    },
    snap_disability_benefits: {
      text: 'You get disability pay. That appears to show you are exempt for health reasons.',
      claim: 'Tell {agency} you get disability pay.',
      proof: 'Your award letter from Social Security, the VA, or your insurance company.',
    },
    snap_student: {
      text: 'You are in school or training at least half-time. This appears to exempt you from the time limit.',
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
      text: 'You get TANF and follow your JOBS plan. This may exempt you. {agency} decides if you are meeting the TANF work rules.',
      claim: 'Ask {agency} to confirm that you are meeting your TANF work rules.',
      proof: 'Your JOBS plan, and any record that shows you took part.',
    },
    snap_tribal_ihs: {
      text: 'You can get care from Indian health services. You may count as exempt. {agency} decides this.',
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
      text: 'You take care of a person who is disabled or very sick. This may exempt you if that person cannot care for themselves. {agency} decides this.',
      claim: 'Tell {agency} you care for this person. Ask if that exempts you.',
      proof: 'A note from the doctor or care manager of that person that says you give their care.',
    },
  },
} satisfies Record<'ohp' | 'snap', Record<string, GroundStrings>>;

export const COVERAGE_STRINGS_EN = {
  /** BCP 47 tag used to write numbers, dollar amounts and dates. */
  locale: 'en-US',
  disclaimer:
    'This is an estimate, not legal advice. Only ODHS or OHA can decide your case. Confirm with them before you act.',
  agency: { ohp: 'ODHS', snap: 'ODHS' },
  agencyHelp:
    'ODHS is the Oregon Department of Human Services. OHA is the Oregon Health Authority, which runs OHP.',
  programs: { ohp: 'Oregon Health Plan (OHP)', snap: 'SNAP food benefits' },
  noneOfThese: 'None of these',
  questions,
  ruleLabels,
  ruleNotes,
  headlines,
  reasons,
  grounds,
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
    report_both:
      'Report both things: your hours and the reason you may be exempt. If one is not accepted, the other can still protect you.',
    backup_hours: 'Your hours or pay also appear to meet the rule. Report them too, as a backup.',
    claim_and_work:
      'Ask for the exemption now. Also work toward the hours, in case the exemption is not approved.',
    talk_soon: 'Call or visit {agency} soon. Ask what counts for you, and what to do if you cannot reach the hours.',
    report_rise: 'Tell {agency} as soon as your hours or pay go up.',
    missing_answer: 'Answer the missing question to get a clearer result.',
    ask_agency: 'Ask {agency} about the open question. Until you know, plan as if the rule applies to you.',
    confirm: 'Confirm this result with {agency}. Only they can decide your case.',
  },
  keep: {
    notices: 'Every letter {agency} sends you.',
    copies: 'A copy of everything you send, with the date you sent it.',
    pay_stubs: 'Pay stubs, or a letter from your boss that shows your hours and pay.',
    hours_log: 'A simple log of your hours for each month.',
    volunteer_note: 'A signed note from the place where you volunteer, with your dates and hours.',
    program_record: 'A letter or attendance record from your work program.',
    school_letter: 'A letter or class schedule from your school that shows you are at least half-time.',
    medicare_card: 'A copy of your Medicare card.',
    pregnancy_note: 'A note from your doctor or clinic that shows you are pregnant and your due date.',
  },
  timing: {
    ohp_notice_window:
      'If {agency} cannot confirm that you meet the rule, it must send you a notice. You then have {days} days to show that you meet it, or that it does not apply to you. Your OHP stays on during those {days} days.',
    ohp_data_first:
      '{agency} must first check the records it already has, like pay data. You may not need to send anything.',
    ohp_lookback_unknown:
      'The rule is checked when you apply and before each renewal. Oregon has not said how many months it will check.',
    ohp_lookback_known:
      'The rule is checked when you apply and before each renewal. Oregon checks {months} month(s).',
    ohp_renewal: 'Adults in this OHP group now renew every {months} months.',
    ohp_start_unknown:
      'Federal law says states must start this rule by {federalDate}, unless they get more time. The latest a state can wait is {latestDate}. The start date for Oregon is not confirmed.',
    ohp_start_known: 'Oregon starts this rule on {date}.',
    ohp_marketplace:
      'If OHP ends because of this rule, you also cannot get help to pay for a Marketplace health plan.',
    snap_three_months:
      'If you do not meet the rule and are not exempt, you can get SNAP for only {limitMonths} months in a {windowMonths}-month period.',
    snap_regain:
      'If SNAP stops, you can get it back. Work, or take part in a work program, for {hours} hours in a {days}-day period. Then tell {agency}.',
    snap_good_cause:
      'If you missed work for a short time for a good reason, like being sick or having no ride, tell {agency}. You may still count as meeting the rule.',
    snap_county_applies: 'The SNAP time limit is in force in {county} County.',
  },
  options: {
    ohp_more_hours:
      'Add {short} more hours a month. Work, volunteer work, and work program hours can be mixed to reach {required}.',
    ohp_income_route: 'Or earn at least {threshold} a month from work before taxes. Then hours do not matter.',
    ohp_school_route: 'Or enroll in school at least half-time.',
    ohp_seasonal_route:
      'If your work is seasonal, your average pay for the last {months} months may count instead.',
    ohp_hardship_route:
      'A state may excuse hard months, like a hospital stay or a disaster. Oregon has not said if it will.',
    ohp_ask_exemption:
      'If your health or caring for family makes work hard, ask {agency} if you are exempt.',
    snap_more_hours: 'Work {short} more hours a month to reach {required}. That is {weekly} hours a week.',
    snap_program_route:
      'Or join a work program, like the STEP program in Oregon, for {required} hours a month. Job search alone may not count.',
    snap_workfare_route: 'Ask {agency} about workfare. In workfare you work for a public or nonprofit group to keep your SNAP.',
    snap_income_route:
      'Or earn at least {threshold} a week from work before taxes. That is about {monthly} a month.',
    snap_work_types:
      'Work you do in trade for things like rent or food can count. Unpaid work may count too. Ask {agency}.',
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
      'Which county you live in. The SNAP time limit is on hold in some counties.',
  },
};

export type CoverageStrings = typeof COVERAGE_STRINGS_EN;

/** Replaces each `{name}` in a template. A name with no value is left as written. */
export function fill(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole
  );
}
