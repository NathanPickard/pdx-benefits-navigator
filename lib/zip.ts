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

/** At this share or above, an undecided ZIP is more likely inside than not. */
const MOSTLY_INSIDE_SHARE = 0.5;

type ZipRow = (typeof table)[number];
type Area = keyof ZipResidency;

/** For a mailing ZIP, the share is 1 when its post office is inside the area. */
const SHARE_FIELD = { city: 'portland_share', county: 'multnomah_share' } as const satisfies Record<
  Area,
  keyof ZipRow
>;

function fromShare(share: number): Residency {
  if (share >= INSIDE_SHARE) return 'inside';
  return share > 0 ? 'split' : 'outside';
}

/** A mailing ZIP says where mail goes, not where the person lives. */
function residencyOf(row: ZipRow): ZipResidency {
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

const zipList = (rows: readonly ZipRow[]): string => rows.map(({ zip }) => zip).join(', ');

function renderArea(heading: string, area: Area): string {
  const inside = table.filter(({ zip }) => zipResidency(zip)[area] === 'inside');
  const undecided = table.filter(({ zip }) => ['split', 'mailing'].includes(zipResidency(zip)[area]));
  const isMostlyInside = (row: ZipRow) => row[SHARE_FIELD[area]] >= MOSTLY_INSIDE_SHARE;
  return [
    `${heading} residency:`,
    `- "yes" (inside): ${zipList(inside)}`,
    `- "unknown", mostly inside (split or mailing): ${zipList(undecided.filter(isMostlyInside))}`,
    `- "unknown", mostly outside (split or mailing): ${zipList(undecided.filter((row) => !isMostlyInside(row)))}`,
    '- "no" (outside): every ZIP not listed above.',
  ].join('\n');
}

/** The ZIP lists as prompt text. */
export function renderZipRules(): string {
  return [
    '==== PORTLAND AND MULTNOMAH COUNTY RESIDENCY — ZIP CODES ====',
    'For a program that requires living in the City of Portland or in Multnomah County, set the residency requirement\'s "met" from the applicant\'s ZIP using these lists. When it is "unknown", say in next_steps to confirm that their address is inside the city or county. An "unknown" ZIP is split (only part of it is inside) or mailing (a PO box or single-organization ZIP, not where the person lives; it is listed by where its post office is).',
    renderArea('City of Portland', 'city'),
    renderArea('Multnomah County', 'county'),
  ].join('\n\n');
}
