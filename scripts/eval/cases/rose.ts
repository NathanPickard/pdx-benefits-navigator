import type { EvalCase } from '../types';

export const rose: EvalCase = {
  id: 'rose',
  title: 'Senior widow on Social Security ($21,600), owns home in Lents (97266)',
  intake: {
    household_size: 1,
    num_children: 0,
    children_ages: [],
    annual_income: 21600,
    zip_code: '97266',
    housing_status: 'own',
    has_disability: false,
    is_veteran: false,
    is_pregnant: false,
    has_senior_in_household: true,
    primary_language: 'vi',
    employment_status: 'retired',
    citizenship: 'citizen',
  },
  expected: {
    eligible: [
      'pdx-garbage-discount',       // Portland homeowner under the Water Bureau Tier 2 limit
      'portland-rides-ebike',       // Portland, 18+, under 60% AMI; the drawing is unknown, which does not make it ineligible
      'pdx-parks-access-discount',  // Portland resident under the suggested income guideline
      'ohp',                      // $21,600 < $22,025 (138% FPL adult) — barely under
      'pdx-water-fa',             // Portland homeowner, under $53,940
      'liheap-energy-trust',      // under $40,326 (60% SMI, hh1)
      'cep-weatherization',       // Portland owner-occupant, senior (55+), under 80% AMI
      'senior-prop-tax-deferral', // 62+, homeowner, income <= $74k
      'transportation-wallet',    // Portland, 135.3% < 200% FPL
      'advsd',                    // 60+ = ADRC priority group
      'snap',                     // $21,600 < $31,920 (Oregon 200% FPL gross limit, hh1)
      'double-up-food-bucks',     // rides on SNAP
    ],
    uncertain: [
      'pacific-power-lid',          // income under 60% SMI, but the intake does not say which electric utility serves the home
      'pge-iqbd',
      'nw-natural-bill-discount',
      'trimet-low-income-fare',   // seed caps at age 64; seniors 65+ qualify via a separate honored-citizen path
      'lifeline', // qualifies only via the "enrolled in qualifying program" path — prospective OHP eligibility vs actual enrollment is genuinely ambiguous
    ],
  },
  notes:
    'FPL hh1 = $15,960 → $21,600 = 135.3%. SNAP eligible: the Oregon gross limit is 200% FPL = $31,920 (ODHS table: $2,660/month). ' +
    'OHP eligible by $425 (138% adult cap = $22,025) — a real boundary the model must get right. ' +
    'Lifeline: standalone 135% cap = $21,546 (over by $54), but OHP/Medicaid enrollment satisfies the program-based path. ' +
    'Double Up rides on SNAP. Renter-only and child programs ineligible (homeowner, no children). ' +
    'Oregon EITC ineligible: retired, no earned income. ' +
    'After eval run 1 (2026-09-14): lifeline moved to uncertain (enrollment-vs-eligibility ambiguity); ' +
    'snap + Double Up were uncertain until Dec 2026, when the seed SNAP limit was corrected from the federal line to the Oregon 200% limit; both are now scored.',
};
