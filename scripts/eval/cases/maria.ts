import type { EvalCase } from '../types';

export const maria: EvalCase = {
  id: 'maria',
  title: 'Single parent of 2 in Cully (97218), renter, 12% rent increase, LPR',
  intake: {
    household_size: 4,
    num_children: 2,
    children_ages: [5, 8],
    annual_income: 48000,
    zip_code: '97218',
    housing_status: 'rent',
    recent_rent_increase_pct: 12,
    received_eviction_notice: false,
    has_disability: false,
    is_veteran: false,
    is_pregnant: false,
    has_senior_in_household: false,
    primary_language: 'es',
    employment_status: 'employed_pt',
    citizenship: 'lpr',
  },
  expected: {
    eligible: [
      'oregon-eitc',                 // $48,000 < $57,310 (federal EITC limit, 2 children), employed
      'summer-ebt',                 // school-aged child, under 185% FPL
      'portland-rides-ebike',       // Portland, 18+, under 60% AMI; the drawing is unknown, which does not make it ineligible
      'pdx-parks-access-discount',  // Portland resident under the suggested income guideline
      'ohp',                    // children eligible to 305% FPL (145.5% < 305)
      'pdx-renter-relocation',  // Portland renter, 12% > 10% trigger
      'erdc',                   // 145.5% < 200% FPL, kids under 13, employed
      'liheap-energy-trust',    // $48,000 < $77,550 (60% SMI, hh4)
      'pdx-water-fa',           // Portland, $48,000 < $76,980 (60% AMI, hh4)
      'school-meals',           // 145.5% < 185% FPL, school-age kids
      'transportation-wallet',  // Portland, 145.5% < 200% FPL
      'inclusionary-housing',   // Portland renter, $48,000 < $102,650 (80% AMI, hh4)
      'sun-service-system',     // Multnomah, school-age kids
      'trimet-low-income-fare', // Multnomah, 145.5% < 200% FPL, adult 18-64
      'snap',                   // 145.5% < 200% FPL (Oregon gross limit, hh4 = $66,000); LPR qualifies
      'double-up-food-bucks',   // rides on SNAP
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',                 // income under 60% SMI but PGE customership unknowable from intake
      'nw-natural-bill-discount', // same — NW Natural customership unknown
      'cep-weatherization',       // renter: flagship needs owner-occupant 55+/disabled; other PCEF services vary
      'advsd',                    // ADRC helpline open to all, but no 60+/disability/veteran priority in household
      'lifeline', // qualifies only via the "enrolled in qualifying program" path — prospective OHP eligibility vs actual enrollment is genuinely ambiguous
    ],
    confidence: {
      'pdx-renter-relocation': ['high'],  // trigger facts are explicit in intake
      'school-meals': ['high'],
    },
    valueOverrides: {
      // Phase-out, two children, none under 3 so 9%: $7,152 - 21.06% x ($48,000 - start).
      // Single start $23,350 gives about $176; joint start $30,470 gives about $311.
      'oregon-eitc': [170, 315],
    },
  },
  notes:
    'FPL hh4 = $33,000 → $48,000 = 145.5%. SNAP eligible: the Oregon gross limit is 200% FPL = $66,000 (benefit likely small at this income). ' +
    'WIC ineligible: youngest child is 5 (needs under 5) and not pregnant. ' +
    'Oregon EITC eligible: $48,000 < $57,310 (federal EITC limit, 2 children). TANF ineligible: far over payment standard. ' +
    'Preschool for All ineligible: kids 5 and 8 (needs age 3-4). Double Up rides on SNAP. ' +
    'Veterans exemption / senior deferral ineligible: not veteran, no senior, renter. ' +
    'Eviction prevention ineligible: no eviction notice. Renter Relocation: PCC 30.01.085, >10% increase. ' +
    'Lifeline moved to uncertain after eval run 1 (2026-09-14): the seed\'s program-based path says ENROLLED, not eligible-for — either verdict is defensible.',
};
