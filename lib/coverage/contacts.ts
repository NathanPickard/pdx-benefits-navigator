import type { ProgramId } from './rules';

export interface AgencyContact {
  org: string;
  phone: string;
}

export interface CoverageContacts {
  /** False until each value is checked against the agency's own pages. */
  verified: boolean;
  /** Where the values were copied from. A test fails when the two drift apart. */
  source: string;
  programs: Record<ProgramId, AgencyContact>;
}

export const COVERAGE_CONTACTS: CoverageContacts = {
  verified: false,
  source: 'data/programs.seed.json',
  programs: {
    ohp: { org: 'Oregon Health Authority', phone: '1-800-699-9075' },
    snap: { org: 'Oregon DHS', phone: '1-800-699-9075' },
  },
};
