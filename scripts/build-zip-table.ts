/**
 * Builds data/zip-residency.json: the share of each ZIP code inside the City of
 * Portland and inside Multnomah County, from free public requests. A mailing ZIP
 * has 1 where its post office is inside the area and 0 where it is not.
 *
 * Run: npx tsx scripts/build-zip-table.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.join(process.cwd(), 'data', 'zip-residency.json');
const USER_AGENT = 'Mozilla/5.0 (compatible; data-freshness-check)';
const PORTLAND_MAPS = 'https://www.portlandmaps.com/arcgis/rest/services/Public';
/** City and county outlines are simplified to this many feet, to keep the request small. */
const OUTLINE_TOLERANCE_FEET = 10;
const CENSUS_URL =
  'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt';
const MULTNOMAH_GEOID = '41051';

type Attributes = Record<string, string | number | null>;

interface QueryResult {
  features?: { attributes: Attributes; geometry?: { rings: number[][][] } }[];
  spatialReference?: Record<string, number>;
  exceededTransferLimit?: boolean;
  error?: { message: string };
}

async function fetchText(url: string, body?: URLSearchParams): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    ...(body && { method: 'POST', body }),
  });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.text();
}

/** ArcGIS reports errors in a 200 body, and truncates long results without one. */
async function queryLayer(layer: string, params: Record<string, string>) {
  const query = new URLSearchParams({ where: '1=1', f: 'json', ...params });
  const { features, spatialReference, exceededTransferLimit, error } = JSON.parse(
    await fetchText(`${PORTLAND_MAPS}/${layer}/query`, query),
  ) as QueryResult;
  if (!features?.length || exceededTransferLimit)
    throw new Error(`layer ${layer}: ${error?.message ?? 'empty or truncated result'}`);
  return { features, spatialReference };
}

const ADDRESSES = 'CGIS_Layers/MapServer/12';
const ZIP_CODES = 'CGIS_Layers/MapServer/22';
const CITY_OUTLINES = 'Boundaries/MapServer/0';
const COUNTY_OUTLINES = 'Boundaries/MapServer/5';

/**
 * Addresses per ZIP, all and inside Portland (layer 12). The layer's COUNTY
 * field is blank for Gresham and others, so county shares come from the Census.
 */
async function addressCounts(): Promise<Map<string, { all: number; portland: number }>> {
  const { features } = await queryLayer(ADDRESSES, {
    groupByFieldsForStatistics: 'ZIP_CODE,JURISDICTION_NAME',
    outStatistics: JSON.stringify([
      { statisticType: 'count', onStatisticField: 'OBJECTID', outStatisticFieldName: 'n' },
    ]),
  });
  const counts = new Map<string, { all: number; portland: number }>();
  for (const { attributes: row } of features) {
    const zip = String(row.ZIP_CODE);
    const n = Number(row.n);
    const prev = counts.get(zip) ?? { all: 0, portland: 0 };
    const inCity = row.JURISDICTION_NAME === 'PORTLAND' ? n : 0;
    counts.set(zip, { all: prev.all + n, portland: prev.portland + inCity });
  }
  return counts;
}

/** Share of each ZIP's land area in Multnomah County. */
async function multnomahShares(): Promise<Map<string, number>> {
  const [header, ...lines] = (await fetchText(CENSUS_URL)).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const names = header.split('|');
  const column = (name: string) => {
    const i = names.indexOf(name);
    if (i < 0) throw new Error(`Census file has no ${name} column`);
    return i;
  };
  const [zip, county, part, total] = [
    'GEOID_ZCTA5_20', 'GEOID_COUNTY_20', 'AREALAND_PART', 'AREALAND_ZCTA5_20',
  ].map(column);
  const shares = new Map<string, number>();
  for (const cells of lines.map((line) => line.split('|'))) {
    if (cells[county] !== MULTNOMAH_GEOID || !cells[zip]) continue;
    shares.set(cells[zip], Number(cells[part]) / Number(cells[total]));
  }
  if (!shares.size) throw new Error('Census file has no Multnomah rows');
  return shares;
}

/** Post office ZIPs, and single-organization ZIPs with no addresses (layer 22). */
async function mailingZips(withAddresses: ReadonlySet<string>): Promise<Set<string>> {
  const { features } = await queryLayer(ZIP_CODES, {
    outFields: 'ZIPCODE,TYPE',
    returnGeometry: 'false',
  });
  return new Set(
    features
      .map((f) => f.attributes)
      .filter(
        (row) =>
          row.TYPE === 'POST OFFICE' ||
          (row.TYPE === 'UNIQUE ZIPCODE' && !withAddresses.has(String(row.ZIPCODE))),
      )
      .map((row) => String(row.ZIPCODE)),
  );
}

/** ZIPs whose area on the map touches one city or county. */
async function zipsTouching(outlines: string, where: string): Promise<Set<string>> {
  const outline = await queryLayer(outlines, {
    where,
    returnGeometry: 'true',
    maxAllowableOffset: String(OUTLINE_TOLERANCE_FEET),
  });
  const { features } = await queryLayer(ZIP_CODES, {
    geometry: JSON.stringify({
      rings: outline.features.flatMap((f) => f.geometry?.rings ?? []),
      spatialReference: outline.spatialReference,
    }),
    geometryType: 'esriGeometryPolygon',
    spatialRel: 'esriSpatialRelIntersects',
    outFields: 'ZIPCODE',
    returnGeometry: 'false',
  });
  return new Set(features.map((f) => String(f.attributes.ZIPCODE)));
}

/** Four decimals, rounded down so a split ZIP never becomes all or nothing. */
const round = (share: number) =>
  share > 0 ? Math.max(Math.floor(share * 10_000) / 10_000, 0.0001) : 0;

async function main(): Promise<void> {
  const [counts, county, inPortland, inMultnomah] = await Promise.all([
    addressCounts(),
    multnomahShares(),
    zipsTouching(CITY_OUTLINES, "CITYNAME='Portland'"),
    zipsTouching(COUNTY_OUTLINES, "COUNTY='Multnomah'"),
  ]);
  const mailing = await mailingZips(new Set(counts.keys()));
  const rows = [...new Set([...counts.keys(), ...county.keys(), ...mailing])]
    .filter((zip) => /^\d{5}$/.test(zip))
    .sort()
    .map((zip) => {
      const { all, portland } = counts.get(zip) ?? { all: 0, portland: 0 };
      const isMailing = mailing.has(zip);
      return {
        zip,
        addresses: all,
        portland_share: isMailing ? Number(inPortland.has(zip)) : round(all ? portland / all : 0),
        multnomah_share: isMailing ? Number(inMultnomah.has(zip)) : round(county.get(zip) ?? 0),
        mailing: isMailing,
      };
    })
    .filter((row) => row.portland_share > 0 || row.multnomah_share > 0 || row.mailing);

  const body = rows.map((row) => `  ${JSON.stringify(row)}`).join(',\n');
  fs.writeFileSync(OUT_PATH, `[\n${body}\n]\n`);
  console.log(`Wrote ${rows.length} ZIP codes to ${path.relative(process.cwd(), OUT_PATH)}`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
