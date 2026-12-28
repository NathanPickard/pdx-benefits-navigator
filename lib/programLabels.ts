import { CHROME_EN, type Chrome } from './i18n';
import type { Program } from '@/types/program';

const CATEGORY_KEY: Record<Program['category'], keyof Chrome> = {
  food: 'categoryFood',
  healthcare: 'categoryHealthcare',
  housing: 'categoryHousing',
  utility: 'categoryUtility',
  childcare: 'categoryChildcare',
  education: 'categoryEducation',
  tax: 'categoryTax',
  transportation: 'categoryTransportation',
  cash: 'categoryCash',
  connectivity: 'categoryConnectivity',
  recreation: 'categoryRecreation',
};

const JURISDICTION_KEY: Record<Program['jurisdiction'], keyof Chrome> = {
  federal: 'jurisdictionFederal',
  oregon: 'jurisdictionOregon',
  multnomah: 'jurisdictionMultnomah',
  portland: 'jurisdictionPortland',
};

/** Display label for a program category, shared by result cards and filter chips. */
export function categoryLabel(category: Program['category'], chrome: Chrome = CHROME_EN): string {
  return chrome[CATEGORY_KEY[category]];
}

/** Display label for a jurisdiction, shared by every pill and filter chip. */
export function jurisdictionLabel(
  jurisdiction: Program['jurisdiction'],
  chrome: Chrome = CHROME_EN
): string {
  return chrome[JURISDICTION_KEY[jurisdiction]];
}
