import type { EvalCase } from '../types';

export const kidsCreditNoIncome: EvalCase = {
  id: 'kids-credit-no-income',
  title: 'Single parent of 2 under 5 with no income in East Portland (97233) — Kids Credit without a job',
  intake: {
    household_size: 3,
    num_children: 2,
    children_ages: [1, 3],
    annual_income: 0,
    zip_code: '97233',
    housing_status: 'rent',
    received_eviction_notice: false,
    has_disability: false,
    is_veteran: false,
    is_pregnant: false,
    has_senior_in_household: false,
    primary_language: 'en',
    employment_status: 'unemployed',
    citizenship: 'citizen',
  },
  expected: {
    eligible: [
      'oregon-kids-credit',         // the point: 2 children age 5 or younger, $0 < $31,550, no earned income needed
      'snap',                       // $0 < $54,640 (200% FPL, hh3)
      'double-up-food-bucks',       // rides on SNAP
      'ohp',                        // $0 < $37,702 (138% FPL, hh3)
      'wic',                        // children under 5, under 185% FPL
      'oregon-tanf',                // children under 18, $0 countable income under the $506/mo standard, citizen
      'multco-preschool-for-all',   // child is 3
      'liheap-energy-trust',        // under $65,142 (60% SMI, hh3)
      'pdx-water-fa',               // Portland, under $69,300 (60% AMI, hh3)
      'transportation-wallet',      // Portland, under 200% FPL
      'inclusionary-housing',       // Portland renter, under $92,400 (80% AMI, hh3)
      'trimet-low-income-fare',     // under 200% FPL, adult 18-64
      'lifeline',                   // $0 < $36,882 (135% FPL, hh3)
      'portland-rides-ebike',       // Portland, 18+, under $69,300 (60% AMI, hh3); the drawing is unknown
      'pdx-parks-access-discount',  // Portland resident under the $58,000 guideline for a family of 3
    ],
    uncertain: [
      'pacific-power-lid',          // income qualifies, electric utility unknown
      'pge-iqbd',
      'nw-natural-bill-discount',
      'cep-weatherization',
      'advsd',
      'school-meals',               // children are 1 and 3: under 18, but not yet in school
      'summer-ebt',                 // the 3-year-old qualifies only if in Head Start or preschool at a participating school
      'sun-service-system',         // same: under 18, but SUN serves children at SUN schools
    ],
    confidence: {
      'oregon-kids-credit': ['high'],
    },
    valueOverrides: {
      'oregon-kids-credit': [2100, 2100], // two children at the full $1,050
    },
  },
  notes:
    'FPL hh3 = $27,320. The point: the Oregon Kids Credit needs no earned income, so this household ' +
    'gets the full $1,050 for each of its two children age 5 or younger ($2,100) while oregon-eitc is ' +
    'ineligible (unemployed, no earned income). Before the Kids Credit was split out of the Oregon ' +
    'EITC entry, the employment requirement wrongly excluded this household from both. ' +
    'Also ineligible: erdc (employment required, unemployed), ' +
    'pdx-garbage-discount (renter), pdx-renter-relocation and multco-eviction-prev (no rent increase ' +
    'or eviction notice), and the veteran and senior programs (none apply). TANF: $0 countable income ' +
    'is under the $506/month payment standard for a family of 3. school-meals, summer-ebt ' +
    'and sun-service-system are uncertain because these children are 1 and 3, and the intake does not ' +
    'say whether the 3-year-old is in Head Start or preschool at a participating school.',
};
