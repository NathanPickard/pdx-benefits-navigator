import type {
  GroundCertainty,
  GroundKey,
  OutcomeKind,
  ProgramId,
  QuestionId,
  RequirementState,
} from '@/lib/coverage';

/**
 * Grounds that excuse a month or a few months. They are not exemptions, so the
 * exemption letter never lists them; the person claims them by phone instead.
 */
export type ShortTermGroundKey =
  | 'ohp_recent_release'
  | 'ohp_hospital_stay'
  | 'ohp_medical_travel'
  | 'ohp_disaster';

export type LetterGroundKey = Exclude<GroundKey, ShortTermGroundKey>;

interface LetterGroundWording {
  /** The reason, as the person states it in the letter. `{name}` values are filled in. */
  label: string;
  /** The proof, as the person lists it in the letter. */
  proof: string;
}

interface LetterGroundCopy extends LetterGroundWording {
  /**
   * Other wording for the same ground when it only may apply, where the plain
   * wording would state something the person never told us. The letter is
   * signed, so each sentence has to be true as the person gave it.
   */
  mayApply?: LetterGroundWording;
}

const CHILD_PROOF =
  'The birth certificate of my child, or a school or medical record that shows their age and address.';
const TREATMENT_PROOF = 'A letter from my treatment program that says I take part.';
const TANF_LABEL = 'I get TANF cash help, and I am meeting its work rules (my JOBS plan).';
const TANF_PROOF = 'My JOBS plan, and a record that shows I took part.';
const DISABILITY_PAY_PROOF = 'My award letter from Social Security, the VA, or my insurance company.';
const CARE_PROOF = 'A note from the doctor or care manager of that person that says I give their care.';

const letterGrounds: Record<LetterGroundKey, LetterGroundCopy> = {
  ohp_child: {
    label: 'I am the parent or caregiver of a child age {maxAge} or younger.',
    proof: CHILD_PROOF,
  },
  ohp_tribal: {
    label: 'I am American Indian or Alaska Native.',
    proof: 'My tribal ID or enrollment letter, or a letter from my Indian health clinic.',
  },
  ohp_veteran: {
    label: 'I am a veteran. The VA rates my disability as total.',
    proof: 'My VA benefits letter that shows a total (100%) rating.',
  },
  ohp_treatment: {
    label: 'I am in a drug or alcohol treatment program.',
    proof: TREATMENT_PROOF,
  },
  // SSI or SSDI is an exemption Oregon lists by name, so the letter asks for
  // what the result says to ask for. Other disability pay only may count, as
  // "medically frail", and the agency decides that from the person's health.
  ohp_disability_benefits: {
    label: 'I get SSI or SSDI. I ask to be marked as exempt.',
    proof: 'My award letter from Social Security.',
    mayApply: {
      label: 'I get disability pay. I ask to be marked as medically frail.',
      proof: 'My award letter from the VA or my insurance company.',
    },
  },
  // The answer's own words: getting TANF and meeting its work rules.
  ohp_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  // The exemption needs OHP during the pregnancy. When the check does not know that, the letter asks.
  ohp_postpartum: {
    label: 'I was pregnant in the last 12 months.',
    proof: 'A record of the birth, or of the date the pregnancy ended.',
    mayApply: {
      label: 'I was pregnant in the last 12 months. Please check if I had OHP then.',
      proof: 'A record of the birth, or of the date the pregnancy ended.',
    },
  },
  // All three parts of the rule, as the answer gives them. At the one age
  // where only Oregon's page still covers the person, "under 26" is not true.
  ohp_foster: {
    label: 'I was in foster care when I turned 18. I had OHP or Medicaid then. I am under {underAge}.',
    proof: 'A letter or record that shows I was in foster care at 18.',
    mayApply: {
      label:
        'I was in foster care when I turned 18. I had OHP or Medicaid then. I ask if this exemption still covers me at age {pageAge}.',
      proof: 'A letter or record that shows I was in foster care at 18.',
    },
  },
  // The letter claims what the rule asks and no more: that the SNAP work rule
  // applies to the person, never that they meet it. While that is still an
  // open question, the letter asks it and does not state it.
  ohp_snap_work_rule: {
    label: 'I get SNAP, and the SNAP work rule applies to me.',
    proof: 'My latest SNAP notice, and the proof of hours I keep for SNAP.',
    mayApply: {
      label: 'I get SNAP. If the SNAP work rule applies to me, I ask to be exempt from the OHP work rule.',
      proof: 'My latest SNAP notice.',
    },
  },
  ohp_health_condition: {
    label:
      'I have a health problem that makes work or daily tasks hard. I ask to be marked as medically frail.',
    proof: 'A note from my doctor, nurse, or counselor that names my health problem and how it limits me.',
  },
  ohp_care_disabled: {
    label: 'I take care of a person with a disability.',
    proof: CARE_PROOF,
  },
  snap_child: {
    label: 'I am responsible for a child under {underAge} who lives with me.',
    proof: CHILD_PROOF,
  },
  snap_unemployment: {
    label: 'I get unemployment benefits.',
    proof: 'My unemployment award letter or payment record.',
  },
  snap_tribal: {
    label: 'I am an enrolled member of a federally recognized tribe, or I am Alaska Native.',
    proof: 'My tribal ID or enrollment letter, or a record that shows I am Alaska Native.',
  },
  // This ground only may apply for a veteran with a VA rating, total or lower,
  // who did not say they get disability pay, so the letter states the rating and asks.
  snap_disability_benefits: {
    label: 'I get disability pay.',
    proof: DISABILITY_PAY_PROOF,
    mayApply: {
      label: 'I am a veteran with a VA disability rating. I ask if that exempts me.',
      proof: 'My VA benefits letter that shows my rating and my pay.',
    },
  },
  snap_student: {
    label: 'I am in school or training at least half-time.',
    proof: 'A letter or class schedule from my school that shows I am at least half-time.',
  },
  snap_treatment: {
    label: 'I go to a drug or alcohol treatment program.',
    proof: TREATMENT_PROOF,
  },
  snap_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  snap_tribal_ihs: {
    label: 'I can get care from Indian health services.',
    proof: 'A letter from my Indian health clinic.',
  },
  snap_health_condition: {
    label: 'I have a health problem that makes work hard.',
    proof: 'A note from my doctor, nurse, or counselor that says I am not able to work.',
  },
  snap_care_disabled: {
    label: 'I take care of a person who is disabled or very sick.',
    proof: CARE_PROOF,
  },
};

/**
 * Every sentence the "keep your coverage" screens add to the rules bundle
 * (`lib/coverage/strings.ts`), in English. Outcomes, reasons and questions are
 * never re-worded here. `{name}` marks a value the screen fills in.
 */
export const COVERAGE_COPY = {
  path: '/keep-coverage',
  standingLine: 'This is not legal advice. ODHS and OHA decide.',
  programShort: { ohp: 'OHP', snap: 'SNAP' } satisfies Record<ProgramId, string>,

  meta: {
    title: 'Keep your OHP and SNAP: a two-minute check',
    description:
      'New work rules apply to some adults on the Oregon Health Plan (OHP) and SNAP. Answer a few questions to see where you appear to stand. No key, no login, nothing stored.',
  },

  /** The one-line invitations on other pages. */
  entry: {
    landingTag: 'New work rules',
    landing: 'On OHP or SNAP? See if the new work rules apply to you.',
    needsKey: 'On OHP or SNAP? You can check the new work rules without a key.',
    link: 'Take the two-minute check',
    footer: 'Keep your OHP or SNAP: check the new work rules',
  },

  /** The programs in the screener whose result cards point to the check. The words are in lib/i18n.ts, so they are translated with the card. */
  programIds: ['ohp', 'snap'] as readonly string[],

  footerNote:
    'Estimates only. This is not legal advice. ODHS and OHA decide. The coverage check runs in your browser. Your answers are not stored, and they are not sent anywhere.',

  backHome: 'Back to navigator',

  language: {
    /** Names the language switch for screen readers. */
    choose: 'Choose language',
    /** Shown under the switch in every language but English. */
    notice:
      'This translation was made by AI. A native speaker has not checked it yet. If something is not clear, read the English version. The English version is the one to rely on.',
  },

  footer: {
    title: 'Navigate',
    home: 'Home',
    intake: 'Check every program',
    about: 'About',
  },

  intro: {
    eyebrow: 'Keep your coverage',
    title: 'Do the new work rules apply to you?',
    lead: 'New federal work rules cover some adults on OHP or SNAP. OHP is the Oregon Health Plan. They ask for 80 hours a month of work, school, service, or a work program. Other adults are exempt. Answer a few short questions to see where you appear to stand.',
    pills: ['About 2 minutes', 'No login, no key', 'Nothing stored'],
    points: [
      {
        title: 'It is quick.',
        body: 'You see one question at a time. Most people finish in about two minutes.',
      },
      {
        title: 'It stays with you.',
        body: 'Your answers stay on this page, on your device. We do not store them or send them anywhere. If you refresh or close the page, they are gone.',
      },
      {
        title: 'It is a first look.',
        body: 'This is not legal advice. ODHS and OHA decide.',
      },
    ],
    start: 'Start the check',
    who: 'For adults in Oregon who get OHP, SNAP, or both.',
  },

  question: {
    progress: 'Question {n}',
    progressLimit: '{max} at most. Many people finish sooner.',
    progressLabel: 'Questions answered',
    back: 'Back',
    next: 'Next',
    countyPlaceholder: 'Choose a county',
    /** Printed after a number box, to say what the number counts. */
    suffix: {
      age: 'years old',
      youngestChildAge: 'years old',
      workHours: 'hours a month',
      workProgramHours: 'hours a month',
      volunteerHours: 'hours a month',
      monthlyEarnings: 'a month',
      householdMonthlyIncome: 'a month',
      earningsLast6Months: 'in 6 months',
    } satisfies Partial<Record<QuestionId, string>>,
    dollarSign: '$',
    stays: 'Your answers stay on this page only. If you refresh or close the page, they are gone.',
    errors: {
      pickOne: 'Pick one answer to go on.',
      pickSome: 'Pick all that fit, or pick \u201CNone of these\u201D.',
      number: 'Type a number, using digits only.',
      /** The number has a comma or point we cannot read for sure, like 37,5 or 1.200. */
      separators: 'Type a number like 37.5 or 1,200. You can also leave out the decimals.',
      whole: 'Type a whole number, with no decimal point.',
      range: 'Type a number from {min} to {max}.',
      atLeast: 'Type {min} or more.',
    },
  },

  result: {
    eyebrow: 'Your result',
    title: 'Here is where you appear to stand.',
    kind: {
      not_applicable: 'Rule does not appear to apply',
      exempt: 'Appears exempt',
      meeting: 'Appears to meet the rule',
      short: 'Appears short',
      cannot_tell: 'Cannot tell yet',
    } satisfies Record<OutcomeKind, string>,
    /**
     * Pill labels for the two results that can end, so neither reads as a
     * plain "exempt" or "does not apply".
     */
    kindVariants: {
      exempt_while_snap: 'Appears exempt only while you get SNAP',
      not_applicable_through: 'Does not appear to apply through {date}',
    },
    /**
     * The label on each reason under "Why". `spare` is a way that is not met
     * on a result that stands without it. `turning_point` introduces where the
     * person would stand if the result ends.
     */
    reasonMarks: {
      met: 'Appears met',
      unmet: 'Appears not met',
      unknown: 'Not known yet',
      spare: 'Another way. You do not need it.',
      turning_point: 'If that changes',
    } satisfies Record<RequirementState | 'spare' | 'turning_point', string>,
    /** On the SNAP card, when the OHP result holds only while the person gets SNAP. */
    startHere: 'Start here. Your OHP result depends on SNAP.',
    /** Printed with the phone number, next to the fact that would settle a result. */
    askWho: 'Ask {agency}.',
    /** Above the hours picture on a result we cannot tell. */
    hoursSure: 'Hours that count for sure',
    certainty: {
      direct: 'Appears to apply',
      may_apply: 'The agency decides this',
      short_term: 'Lasts a short time',
    } satisfies Record<GroundCertainty, string>,
    hours: '{counted} of {required} hours a month',
    /** Worded so it reads right for any number, 1 included. */
    hoursShort: 'Hours short: {short}',
    /** Built from the dates in the module's facts. One sentence, shown at the top of the OHP result. */
    ohpDates: {
      both: 'The rule starts {start}, but Oregon says no one will lose OHP for it through {through}.',
      startOnly: 'The rule starts {start}.',
      /** In place of `both` once the `through` date has passed. */
      ended:
        'Oregon said no one would lose OHP for this rule, but only through {through}. That date has passed. Ask ODHS what happens now.',
      sourceUpdated: 'Source: oregon.gov, updated {date}',
      sourceRead: 'Source: oregon.gov, read {date}',
    },
    /** Printed before the phone number Oregon gives for the program's work rule. */
    call: {
      ohp: 'Call ONE Customer Service:',
      snap: 'Call the SNAP work rules line:',
    } satisfies Record<ProgramId, string>,
    both: 'For both programs',
    detailsTitle: 'More about {program}',
    /** The labels of the result's parts. All but `next` and `deciders` open and close. */
    sections: {
      next: 'Do this next',
      why: 'Why',
      possible: 'What else may apply',
      options: 'Ways to meet the rule',
      deciders: 'What would settle it',
      tell: 'What else to tell {agency}',
      keep: 'Proof to keep',
      timing: 'Timing',
      caveats: 'Not settled yet',
    },
    proofLabel: 'Proof:',
    askLabel: 'Ask:',
    notFinal: 'Not settled yet',
    draft: {
      title: 'The law quotes here are a working draft.',
      body: 'We have not checked some of this wording against the official text yet. Each quote marked \u201CNot yet checked\u201D has a link to the official text.',
    },
    change: 'Change my answers',
    startOver: 'Start over',
    notSaved:
      'Nothing here is saved. If you refresh or close this page, your answers and your result are gone. Download your papers first.',
    more: 'Want to see what other help you may be able to get?',
    moreLink: 'Check every program',
  },

  rule: {
    summary: 'The rule in the law\u2019s words',
    checked: 'Checked against the official text on {date}.',
    unverifiedTag: 'Not yet checked',
    unverified: 'We have not checked this wording against the official text yet.',
    notFinal: 'Not settled yet.',
    source: 'Read the official text',
    /** Shown with the quotes in every language but English. The quotes themselves are never translated. */
    quotesInEnglish: 'The quotes from the law and from agency pages are shown in the original English.',
    newTab: '(opens in a new tab)',
  },

  papers: {
    eyebrow: 'Take-aways',
    title: 'Papers to take with you',
    lead: 'Each paper is made as a PDF on your device. Nothing is sent to us or to the agency.',
    /** Shown in every language but English. The papers themselves are never translated. */
    inEnglish: 'The papers are in English, because ODHS and OHA staff read them.',
    details: {
      legend: 'Your details (optional)',
      note: 'What you type here is only printed on your papers. It never leaves this device, and it is gone when you refresh or close the page. Leave a box empty to get a blank line you can fill in by hand.',
      name: 'Your name',
      caseNumber: 'Case number or Oregon ID',
      more: 'Add your birth date, phone or address',
      dateOfBirth: 'Date of birth',
      phone: 'Phone number',
      address: 'Mailing address',
      addressHint: 'Use one line for the street and one line for the city, state and ZIP.',
    },
    letter: {
      title: 'Exemption letter',
      body: 'A letter that tells the agency why you believe the work rule does not apply to you. It asks the agency to decide.',
      reasons: 'Reasons to put in the {program} letter',
      chooseReasons: 'Tick each reason you want to claim. Leave one off if you are not sure it is true for you.',
      noReasons: 'Tick at least one reason to make the letter.',
      proofHelps: 'Proof that helps:',
      sendProof: 'I will send proof with the letter',
      sendProofHint: 'The letter then lists the proof for each reason. Leave this off if you are not sending proof yet.',
      citations: 'Add the law citations to the letter',
      citationsChecked: 'We checked them against the official text on {date}.',
      citationsUnverified:
        'We have not checked these citations against the official text yet. They stay off the letter unless you add them.',
      citationLabel: 'Law or rule:',
      addressedTo: 'The {program} letter goes to {org}.',
      addressedToAll: 'Each letter goes to {org}.',
      addresseeUnverified: 'We have not confirmed this name. Check it on a letter from the agency.',
      howToSend: 'Ways to send it are listed under \u201CWhat to do next\u201D.',
      twoLetters: 'You get one letter for each program with a reason ticked, in one file.',
      button: 'Make my exemption letter',
      fileName: 'exemption-letters.pdf',
    },
    log: {
      title: 'Hours log',
      body: 'A page to write down your hours for one month. Keep it with your pay stubs.',
      month: 'Month',
      mode: 'What to fill in',
      blank: 'A blank form',
      blankHint: 'You fill in everything by hand.',
      prefilled: 'Fill in what I told you',
      prefilledHint: 'Adds your programs. If we know the pay that also meets the rule, it adds that too.',
      prefilledPay: 'It also adds your usual pay of {pay} a month. Check that it is right for this month before you sign.',
      rowsStayEmpty: 'The day lines stay empty. We do not know which days you worked.',
      button: 'Make my hours log',
    },
    steps: {
      title: 'What to do next',
      body: 'One page with your steps, who to call, and how to report. It is for you, not for the agency.',
      button: 'Make my next steps page',
      keep: 'Keep: {item}',
      openQuestion: 'Open question: {item}',
      forPrograms: 'For {programs}',
      waysTitle: 'How to report your hours or an exemption',
      waysSource: 'These are the ways Oregon lists on oregon.gov. We read them on {date}.',
      /** One line for each way to reach the agency. `{name}` values come from `lib/coverage/contacts.ts`. */
      ways: {
        /**
         * When each phone line is open, for `{hours}` below. The English is
         * Oregon's own wording in `lib/coverage/contacts.ts`; a test keeps the two the same.
         */
        phoneHours: {
          ohp: 'Monday to Friday, 7 a.m. to 6 p.m. Pacific Time',
          snap: 'Monday to Friday, 8 a.m. to 5 p.m. Pacific Time',
        } satisfies Record<ProgramId, string>,
        phone: {
          ohp: {
            label: 'Phone for OHP ({line})',
            note: 'Call to report your hours or an exemption, or to ask a question. Open {hours}.',
          },
          snap: {
            label: 'Phone for SNAP work rules ({line})',
            note: 'Call to report an exemption, give proof, or ask a question. Open {hours}. You can ask for an interpreter.',
          },
        } satisfies Record<ProgramId, { label: string; note: string }>,
        phoneChanges: {
          label: 'Phone for other SNAP changes ({line})',
          note: 'Call to report a change, like fewer work hours. Open {hours}.',
        },
        online: {
          label: 'Online ({name})',
          note: 'Log in to your ONE account. There you can report your hours, your activities, or an exemption. The {app} app works too.',
        },
        inPerson: {
          label: 'In person',
          note: 'Go to a local ODHS office. This site lists them.',
        },
        email: {
          label: 'Email for SNAP work rules',
          note: 'Put in your full name and your phone number. Say the best time to reach you. Add your SNAP case number if you have one. Say which exemption fits you, or how you meet the rule. Add proof, like a pay stub or a signed letter.',
        },
        mail: {
          label: 'Mail for OHP',
          labelSnap: 'Mail for SNAP',
          valueSnap: 'Use the mailing address on your SNAP notices',
        },
        help: {
          label: 'Help with OHP',
          note: 'Find a certified OHP helper near you.',
        },
      },
      /** Labels for the dates Oregon has confirmed, printed on the next steps page. */
      dates: {
        ohpStart: 'The OHP work rule starts',
        ohpNoClosure: 'Oregon says no one loses OHP for the rule through',
      },
    },
    contactUnverified: 'We have not confirmed this phone number. Check it on a letter from the agency.',
    working: 'Making your PDF\u2026',
    done: 'Your PDF is ready. Look in your downloads.',
    failed: 'We could not make the PDF. Check your connection, then try again.',
    /**
     * What a paper could not print as typed, by notice code. Shown in every
     * language but English, where the paper's own, more exact notice is shown.
     */
    notices: {
      'left-blank':
        'Something you typed has letters or symbols the PDF cannot show. That line is left blank. Please write it in by hand.',
      'rows-left-out':
        'Some rows were left out of the log. Each row needs a date in the month of the log and hours between 0 and 24.',
    },
  },

  letterGrounds,
};

export type CoverageCopy = typeof COVERAGE_COPY;
