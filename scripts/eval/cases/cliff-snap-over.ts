import type { EvalCase } from '../types';

export const cliffSnapOver: EvalCase = {
  id: 'cliff-snap-over',
  title: 'Household of 3 at $36,000 — just over the old federal SNAP line ($35,516), still under the Oregon 200% FPL limit ($54,640)',
  intake: {
    household_size: 3,
    num_children: 1,
    children_ages: [9],
    annual_income: 36000,
    zip_code: '97206',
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
      'oregon-eitc',                 // $36,000 < $50,434 (federal EITC limit, 1 child), employed
      'summer-ebt',                 // school-aged child, under 185% FPL
      'portland-rides-ebike',       // Portland, 18+, under 60% AMI; the drawing is unknown, which does not make it ineligible
      'pdx-parks-access-discount',  // Portland resident under the suggested income guideline
      'ohp',                    // 131.8% < 138% adult cap
      'erdc',                   // child 9 < 13, employed, under 200% FPL
      'school-meals',           // under 185% FPL, school-age child
      'liheap-energy-trust',    // under $65,142 (60% SMI, hh3)
      'pdx-water-fa',           // Portland, under $69,300 (60% AMI, hh3)
      'transportation-wallet',  // Portland, under 200% FPL
      'inclusionary-housing',   // Portland renter, under $92,400 (80% AMI, hh3)
      'sun-service-system',     // Multnomah, school-age child
      'lifeline',               // $36,000 < $36,882 (135% FPL, hh3)
      'trimet-low-income-fare', // under 200% FPL, adult 18-64
      'snap',                   // 131.8% < 200% FPL (Oregon gross limit)
      'double-up-food-bucks',   // rides on SNAP
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',
      'nw-natural-bill-discount',
      'cep-weatherization',
      'advsd',
    ],
  },
  notes:
    'FPL hh3 = $27,320. The Oregon SNAP gross limit is 200% FPL = $54,640, so $36,000 is eligible and Double Up rides on it. Until Dec 2026 the seed used the federal line of $35,516 and this case expected SNAP ineligible; it now checks that the model does not fall back to that line. All verdicts identical to cliff-snap-under: OHP (131.8% < 138%), ERDC, school meals, LIHEAP, Water Bureau, Transportation Wallet, Inclusionary Housing, SUN, Lifeline ($36,000 < $36,882), TriMet. TODO: move this pair to straddle $54,640 so it probes a real cliff again.',
};
