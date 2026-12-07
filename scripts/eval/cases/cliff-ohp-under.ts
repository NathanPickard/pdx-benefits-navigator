import type { EvalCase } from '../types';

export const cliffOhpUnder: EvalCase = {
  id: 'cliff-ohp-under',
  title: 'Single adult at $21,800 — $225 UNDER the OHP 138% FPL adult cap ($22,025)',
  intake: {
    household_size: 1,
    num_children: 0,
    children_ages: [],
    annual_income: 21800,
    zip_code: '97214',
    housing_status: 'rent',
    received_eviction_notice: false,
    has_disability: false,
    is_veteran: false,
    is_pregnant: false,
    has_senior_in_household: false,
    primary_language: 'en',
    employment_status: 'employed_ft',
    citizenship: 'citizen',
  },
  expected: {
    eligible: [
      'portland-rides-ebike',       // Portland, 18+, under 60% AMI; the drawing is unknown, which does not make it ineligible
      'pdx-parks-access-discount',  // Portland resident under the suggested income guideline
      'ohp',                    // 136.6% < 138% — the case's point
      'liheap-energy-trust',    // under $40,326 (60% SMI, hh1)
      'pdx-water-fa',           // Portland renter (landlord verification), under $53,940
      'transportation-wallet',  // Portland, under 200% FPL
      'inclusionary-housing',   // Portland renter, under $71,900 (80% AMI, hh1)
      'trimet-low-income-fare', // under 200% FPL, adult 18-64
      'snap',                   // $21,800 < $31,920 (Oregon 200% FPL gross limit, hh1); employed, so no ABAWD issue
      'double-up-food-bucks',   // rides on SNAP
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',
      'nw-natural-bill-discount',
      'cep-weatherization',
      'advsd',
      'lifeline', // qualifies only via the "enrolled in qualifying program" path — prospective OHP eligibility vs actual enrollment is genuinely ambiguous
    ],
  },
  notes:
    'FPL hh1 = $15,960. OHP adult cap 138% = $22,025; $21,800 is $225 under → eligible. ' +
    'SNAP eligible both sides of this pair: Oregon gross limit 200% FPL = $31,920. ' +
    'Lifeline: over the 135% standalone cap ($21,546) but qualifies via OHP/Medicaid enrollment — ' +
    'this coupling flips in cliff-ohp-over. Oregon EITC ineligible: $21,800 is over $19,104 (federal EITC limit, no children). Child/senior/veteran/homeowner programs ineligible. ' +
    'Lifeline moved to uncertain after eval run 1 (2026-09-14): the seed\'s program-based path says ENROLLED, not eligible-for — either verdict is defensible.',
};
