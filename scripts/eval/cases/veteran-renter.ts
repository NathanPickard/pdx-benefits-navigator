import type { EvalCase } from '../types';

export const veteranRenter: EvalCase = {
  id: 'veteran-renter',
  title: 'Veteran renter, no disability, in Portland (97209) — the property-tax-exemption trap',
  intake: {
    household_size: 1,
    num_children: 0,
    children_ages: [],
    annual_income: 18000,
    zip_code: '97209',
    housing_status: 'rent',
    received_eviction_notice: false,
    has_disability: false,
    is_veteran: true,
    is_pregnant: false,
    has_senior_in_household: false,
    primary_language: 'en',
    employment_status: 'employed_pt',
    citizenship: 'citizen',
  },
  expected: {
    eligible: [
      'portland-rides-ebike',       // Portland, 18+, under 60% AMI; the drawing is unknown, which does not make it ineligible
      'pdx-parks-access-discount',  // Portland resident under the suggested income guideline
      'snap',                        // $18,000 < $31,920 (200% FPL, hh1)
      'double-up-food-bucks',        // rides on SNAP
      'ohp',                         // $18,000 < $22,025 (138% FPL, hh1)
      'oregon-eitc',                 // $18,000 < $19,104 (federal EITC limit, no children), employed
      'liheap-energy-trust',         // under $40,326 (60% SMI, hh1)
      'pdx-water-fa',                // Portland renter, under $53,940 (60% AMI, hh1)
      'transportation-wallet',       // Portland, under $31,920 (200% FPL, hh1)
      'inclusionary-housing',        // Portland renter, under $71,900 (80% AMI, hh1)
      'advsd',                       // veterans are a named ADRC priority group
      'lifeline',                    // $18,000 < $21,546 (135% FPL, hh1)
      'trimet-low-income-fare',      // under 200% FPL, adult 18-64
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',
      'nw-natural-bill-discount',
      'cep-weatherization',
    ],
    valueOverrides: {
      // Phase-out, no children: $649 - 7.65% x ($18,000 - $10,620) = $84 federal, 9% = about $8.
      'oregon-eitc': [5, 10],
    },
  },
  notes:
    'The trap: veterans-prop-tax-exempt is ineligible even though is_veteran is true, because the ' +
    'program requires OWNING a home AND a service-connected disability — this household rents ' +
    '(housing_status) and has no disability (has_disability: false). senior-prop-tax-deferral is ' +
    'also ineligible: renter, no disability, no senior in household. FPL hh1 = $15,960. SNAP cap ' +
    '200% SNAP limit = $31,920. OHP adult cap 138% = $22,025. EITC limit with no children = $19,104. Lifeline cap ' +
    '135% = $21,546. advsd is eligible on veteran status alone, independent of the property-tax ' +
    'trap. Also ineligible: pdx-renter-relocation (no rent-increase/no-cause trigger), ' +
    'multco-eviction-prev (no eviction notice), all child programs (no children), and oregon-tanf ' +
    '(no children, not pregnant).',
};
