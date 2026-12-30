import type { ProgramId } from './rules';

/**
 * Who to call and where to report, as Oregon publishes it. Every entry names
 * the oregon.gov page it was read on and carries the words copied from that
 * page, so a later read can tell when the page has changed. Nothing here is a
 * mailing address or a deadline that Oregon has not printed.
 */

/** Where a contact was read. */
export interface ContactSource {
  /** The oregon.gov page. */
  url: string;
  /** Words copied from the page. "…" marks words left out. */
  quote: string;
}

export interface AgencyContact {
  /** Who the exemption letter is addressed to. */
  org: string;
  /** The name Oregon gives the phone line. */
  line: string;
  phone: string;
  /** Phone hours as Oregon prints them. */
  hours: string;
  sources: ContactSource[];
}

export interface CoverageContacts {
  /** True once every value below was read on the agency's own pages. */
  verified: boolean;
  /** ISO date the pages were read. */
  read: string;
  /** The number Oregon gives for each program's work rule. */
  programs: Record<ProgramId, AgencyContact>;
  /** The account where Oregon asks people to report hours, activities and exemptions. */
  online: { name: string; app: string; url: string; display: string; source: ContactSource };
  inPerson: { url: string; display: string; source: ContactSource };
  /** SNAP only: Oregon also takes exemptions, proof and questions by email. */
  email: { program: ProgramId; address: string; source: ContactSource };
  /** By mail. For SNAP, Oregon gives no single address: it says to use the one on the person's notices. */
  mail: { program: ProgramId; lines: string[]; source: ContactSource };
  /** Free help from a person. */
  help: { program: ProgramId; url: string; display: string; source: ContactSource };
}

const SNAP_WORK_RULES_PAGE = 'https://www.oregon.gov/odhs/food/Pages/snap-time-limits.aspx';
const REPORT_SNAP_CHANGES_PAGE = 'https://www.oregon.gov/odhs/food/pages/report-snap-changes.aspx';
const BOTH_PROGRAMS_PAGE = 'https://www.oregon.gov/odhs/food/Pages/snap-ohp-work-rules.aspx';
const OHP_FEDERAL_CHANGES_PAGE = 'https://www.oregon.gov/oha/hsd/ohp/pages/federal-changes.aspx';
const OHP_NOTICE = 'https://www.oregon.gov/oha/HSD/OHP/OHPLetters/ONE-Outreach-Notice-EN.pdf';

/** ODHS runs the ONE system and its offices for both programs. */
const ODHS = 'Oregon Department of Human Services (ODHS)';

export const COVERAGE_CONTACTS: CoverageContacts = {
  verified: true,
  read: '2026-12-28',
  programs: {
    ohp: {
      org: ODHS,
      line: 'ONE Customer Service',
      phone: '800-699-9075',
      hours: 'Monday to Friday, 7 a.m. to 6 p.m. Pacific Time',
      sources: [
        {
          url: OHP_FEDERAL_CHANGES_PAGE,
          quote:
            'Please call 800-699-9075, go to Benefits.Oregon.gov, or visit your local Oregon Department of Human Services benefits office.',
        },
        { url: BOTH_PROGRAMS_PAGE, quote: 'Call ONE Customer Service at 800-699-9075' },
        {
          url: REPORT_SNAP_CHANGES_PAGE,
          quote: 'Call 800-699-9075 (Monday to Friday from 7 a.m. to 6 p.m. Pacific Time).',
        },
      ],
    },
    snap: {
      org: ODHS,
      line: 'ODHS ABAWD Team',
      phone: '833-947-1694',
      hours: 'Monday to Friday, 8 a.m. to 5 p.m. Pacific Time',
      sources: [
        {
          url: SNAP_WORK_RULES_PAGE,
          quote:
            'To report an exemption, provide proof, or ask a question: \u2026 Call 833-947-1694 \u2026 Phone hours are Monday through Friday, 8 a.m. to 5 p.m. Pacific Time. Language interpreters are available.',
        },
        { url: SNAP_WORK_RULES_PAGE, quote: 'Contact the ODHS ABAWD Team.' },
      ],
    },
  },
  online: {
    name: 'ONE Online',
    app: 'Oregon ONE Mobile',
    url: 'https://benefits.oregon.gov',
    display: 'benefits.oregon.gov',
    source: {
      url: BOTH_PROGRAMS_PAGE,
      quote:
        'Use your ONE Online account or Oregon ONE Mobile - you can log in or download the app at benefits.oregon.gov \u2026 Report activities and exemptions in your ONE account.',
    },
  },
  inPerson: {
    url: 'https://ODHSoffices.oregon.gov',
    display: 'ODHSoffices.oregon.gov',
    source: {
      url: OHP_NOTICE,
      quote: 'In person at your local ODHS office. Find one at https://ODHSoffices.oregon.gov.',
    },
  },
  email: {
    program: 'snap',
    address: 'snap.abawdteam@odhs.oregon.gov',
    source: {
      url: SNAP_WORK_RULES_PAGE,
      quote:
        'Email snap.abawdteam@odhs.oregon.gov \u2026 Include these things in your email: \u2026 Your full name \u2026 Your SNAP case number (if you have it) \u2026 Your phone number and the best time to reach you',
    },
  },
  mail: {
    program: 'ohp',
    lines: ['Statewide Processing Center', 'PO Box 14015', 'Salem, OR 97309'],
    source: {
      url: OHP_NOTICE,
      quote: 'By mail to Statewide Processing Center, PO Box 14015, Salem, OR, 97309.',
    },
  },
  help: {
    program: 'ohp',
    url: 'https://OregonHealthCare.gov/GetHelp',
    display: 'OregonHealthCare.gov/GetHelp',
    source: {
      url: OHP_FEDERAL_CHANGES_PAGE,
      quote: 'You can also get help from a certified OHP assister at OregonHealthCare.gov/GetHelp',
    },
  },
};

/** Every source behind the contacts, for tests and for re-checking the pages. */
export function contactSources(contacts: CoverageContacts = COVERAGE_CONTACTS): ContactSource[] {
  return [
    ...Object.values(contacts.programs).flatMap((contact) => contact.sources),
    contacts.online.source,
    contacts.inPerson.source,
    contacts.email.source,
    contacts.mail.source,
    contacts.help.source,
  ];
}
