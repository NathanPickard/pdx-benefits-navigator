import type { EvalCase } from '../types';

export const cliffOhpOver: EvalCase = {
  id: 'cliff-ohp-over',
  title: 'Single adult at $22,300 — $275 OVER the OHP 138% FPL adult cap ($22,025)',
  intake: {
    household_size: 1,
    num_children: 0,
    children_ages: [],
    annual_income: 22300,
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
      'liheap-energy-trust',    // under $40,326 (60% SMI, hh1)
      'pdx-water-fa',           // Portland renter (landlord verification), under $53,940
      'transportation-wallet',  // Portland, under 200% FPL
      'inclusionary-housing',   // Portland renter, under $71,900 (80% AMI, hh1)
      'trimet-low-income-fare', // under 200% FPL, adult 18-64
      'snap',                   // $22,300 < $31,920 (Oregon 200% FPL gross limit, hh1); employed, so no ABAWD issue
      'double-up-food-bucks',   // rides on SNAP
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',
      'nw-natural-bill-discount',
      'cep-weatherization',
      'advsd',
      'lifeline', // over the 135% income route; the enrollment route is open through SNAP but enrollment is unconfirmed
    ],
  },
  notes:
    'Oregon EITC ineligible: $22,300 is over $19,104 (federal EITC limit, no children). FPL hh1 = $15,960. OHP adult cap 138% = $22,025; $22,300 is $275 over → ineligible (no pregnancy/child path). SNAP is eligible (Oregon gross limit 200% FPL = $31,920). Lifeline is over the 135% income route ($21,546) and can no longer qualify through OHP, but SNAP enrollment would still qualify it, so it is uncertain. Everything else identical to cliff-ohp-under.',
};
