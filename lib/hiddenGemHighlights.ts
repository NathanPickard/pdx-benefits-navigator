import type { Program } from '@/types/program';

/**
 * Hand-written marketing copy for the hidden-gem programs shown on the landing
 * and about pages. The value strings are literal (they include phrasing like
 * "up to" and "/ yr"), so lib/__tests__/hiddenGemHighlights.test.ts checks that
 * every `$` figure equals the program's min, max or median in programs.json.
 */
export interface HiddenGemHighlight {
  programId: string;
  name: string;
  value: string;
  jurisdiction: Program['jurisdiction'];
  blurb: string;
}

export interface MarqueeItem {
  programId: string;
  name: string;
  value: string;
}

export const HIDDEN_GEM_HIGHLIGHTS: readonly HiddenGemHighlight[] = [
  {
    programId: 'pdx-renter-relocation',
    name: 'Portland Renter Relocation',
    value: '$2,900 – $4,500',
    jurisdiction: 'portland',
    blurb:
      'When your rent goes up 10% or more in a year, your landlord may owe you a lump sum.',
  },
  {
    programId: 'cep-weatherization',
    name: 'CEP Home Weatherization',
    value: 'Free repairs',
    jurisdiction: 'portland',
    blurb:
      "Free weatherization, heat pumps, and home repairs, funded by Portland's clean energy tax on large retailers.",
  },
  {
    programId: 'sun-service-system',
    name: 'SUN Community Schools',
    value: '$741 / yr per child',
    jurisdiction: 'multnomah',
    blurb:
      'After-school programs, food pantries, health links, and adult classes, open to all ages.',
  },
  {
    programId: 'multco-eviction-prev',
    name: 'Multnomah Eviction Prevention',
    value: '$4,500 on average',
    jurisdiction: 'multnomah',
    blurb:
      'Emergency rent help for people facing eviction or at risk of losing housing. Call 211.',
  },
  {
    programId: 'pdx-water-fa',
    name: 'Water Bureau Discount',
    value: 'Up to 80% off',
    jurisdiction: 'portland',
    blurb:
      'For single-family homes: about half off typical water and sewer charges under 60% of state median income, or 80% off under 30%.',
  },
  {
    programId: 'transportation-wallet',
    name: 'Transportation Wallet',
    value: '$275+ / yr',
    jurisdiction: 'portland',
    blurb:
      'Free TriMet, BIKETOWN, and ride funds. Partner community groups choose residents with low incomes.',
  },
];

/** Landing-page marquee: one headline figure per program, or a phrase when no dollar value is published. */
export const MARQUEE_ITEMS: readonly MarqueeItem[] = [
  { programId: 'pdx-renter-relocation', name: 'Portland Renter Relocation', value: '$4,500' },
  { programId: 'cep-weatherization', name: 'CEP Home Weatherization', value: 'Free repairs' },
  { programId: 'sun-service-system', name: 'SUN Community Schools', value: '$741 / child' },
  { programId: 'multco-eviction-prev', name: 'Multnomah Eviction Prevention', value: '$4,500' },
  { programId: 'pdx-water-fa', name: 'Water Bureau Discount', value: 'Up to 80% off' },
  { programId: 'transportation-wallet', name: 'Transportation Wallet', value: '$275+ / yr' },
  { programId: 'inclusionary-housing', name: 'Inclusionary Housing', value: '$2,268 / yr' },
];
