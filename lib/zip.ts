/**
 * What a ZIP code alone says about living in Portland and Multnomah County. The
 * shares in data/zip-residency.json come from scripts/build-zip-table.ts.
 */
import table from '../data/zip-residency.json';

export type Residency = 'inside' | 'split' | 'mailing' | 'outside';

export interface ZipResidency {
  city: Residency;
  county: Residency;
}

/** At this share or above, the rest of the ZIP is small enough to ignore. */
const INSIDE_SHARE = 0.99;

function fromShare(share: number): Residency {
  if (share >= INSIDE_SHARE) return 'inside';
  return share > 0 ? 'split' : 'outside';
}

/** A mailing ZIP says where mail goes, not where the person lives. */
function residencyOf(row: (typeof table)[number]): ZipResidency {
  if (row.mailing) return { city: 'mailing', county: 'mailing' };
  const city = fromShare(row.portland_share);
  return { city, county: city === 'inside' ? 'inside' : fromShare(row.multnomah_share) };
}

const BY_ZIP: ReadonlyMap<string, ZipResidency> = new Map(
  table.map((row) => [row.zip, residencyOf(row)]),
);

export function zipResidency(zip: string): ZipResidency {
  return BY_ZIP.get(zip) ?? { city: 'outside', county: 'outside' };
}

/** True when the ZIP alone can't settle city residency ('split' or 'mailing'). */
export function needsCityQuestion(zip: string): boolean {
  const { city } = zipResidency(zip);
  return city === 'split' || city === 'mailing';
}

const zipsWhere = (area: keyof ZipResidency, residency: Residency): string =>
  [...BY_ZIP]
    .filter(([, found]) => found[area] === residency)
    .map(([zip]) => zip)
    .join(', ');

function renderArea(heading: string, area: keyof ZipResidency): string {
  return [
    `${heading} residency:`,
    `- "yes" (inside): ${zipsWhere(area, 'inside')}`,
    `- "unknown" (split: only part of the ZIP is inside): ${zipsWhere(area, 'split')}`,
    `- "unknown" (mailing: a PO box or single-organization ZIP, not where the person lives): ${zipsWhere(area, 'mailing')}`,
    '- "no" (outside): every ZIP not listed above.',
  ].join('\n');
}

/** The ZIP lists as prompt text. */
export function renderZipRules(): string {
  return [
    '==== PORTLAND AND MULTNOMAH COUNTY RESIDENCY — ZIP CODES ====',
    'For a program that requires living in the City of Portland or in Multnomah County, set the residency requirement\'s "met" from the applicant\'s ZIP using these lists. When it is "unknown", say in next_steps to confirm that their address is inside the city or county.',
    renderArea('City of Portland', 'city'),
    renderArea('Multnomah County', 'county'),
  ].join('\n\n');
}
