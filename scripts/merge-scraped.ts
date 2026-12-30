/**
 * Builds the runtime artifact data/programs.json from data/programs.seed.json,
 * the only source of live values, then lists where the last scrape
 * (data/programs.scraped.json) disagrees with it.
 *
 * Scraped values are suggestions (adr/0004). To accept one, check it against the
 * official page, edit the seed, and run this again.
 *
 * Run: npm run merge
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import type { Program } from '../types/program';
import { canonical } from './lib/canonical';

const ROOT = process.cwd();
const SEED_PATH = path.join(ROOT, 'data', 'programs.seed.json');
const SCRAPED_PATH = path.join(ROOT, 'data', 'programs.scraped.json');
const OUT_PATH = path.join(ROOT, 'data', 'programs.json');

export type ScrapeDifference = { id: string; field: string; seed: unknown; scraped: unknown };

type ScrapedProgram = Partial<Program> & { id: string; _provenance?: unknown };

/** True when the scrape found nothing for a field. */
function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true;
  // Arrays too: [] has no values, so every() is true.
  return typeof value === 'object' && Object.values(value).every(isEmpty);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Compares one value leaf by leaf, so a nested value the scrape did not find is
 * not a difference. Arrays count as one value.
 */
function valueDifferences(
  id: string,
  field: string,
  seed: unknown,
  scraped: unknown,
): ScrapeDifference[] {
  if (isEmpty(scraped)) return [];
  if (isPlainObject(scraped)) {
    const seedObject = isPlainObject(seed) ? seed : {};
    return Object.entries(scraped).flatMap(([key, value]) =>
      valueDifferences(id, `${field}.${key}`, seedObject[key], value),
    );
  }
  return canonical(seed) === canonical(scraped) ? [] : [{ id, field, seed, scraped }];
}

/** Fields, as dotted paths, where the scrape found a value the seed does not have. */
export function scrapeDifferences(
  seed: readonly Program[],
  scraped: readonly ScrapedProgram[],
): ScrapeDifference[] {
  const scrapedById = new Map(scraped.map((p) => [p.id, p]));
  return seed.flatMap((program) =>
    Object.entries(scrapedById.get(program.id) ?? {})
      .filter(([field]) => field !== '_provenance')
      .flatMap(([field, value]) =>
        valueDifferences(program.id, field, program[field as keyof Program], value),
      ),
  );
}

/** The last scrape, or null when there is none. A file that will not parse throws. */
async function readScrape(): Promise<ScrapedProgram[] | null> {
  try {
    return JSON.parse(await fs.readFile(SCRAPED_PATH, 'utf8')) as ScrapedProgram[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function main() {
  const seedText = await fs.readFile(SEED_PATH, 'utf8');
  const seed = JSON.parse(seedText) as Program[];

  await fs.writeFile(OUT_PATH, seedText);
  console.log(`Wrote data/programs.json from the seed (${seed.length} programs).`);

  const scraped = await readScrape();
  if (!scraped) {
    console.log('There is no data/programs.scraped.json, so there is nothing to compare.');
    return;
  }

  const differences = scrapeDifferences(seed, scraped);
  console.log(`\nThe last scrape differs from the seed in ${differences.length} field(s):`);
  for (const d of differences) {
    console.log(`  ${d.id}.${d.field}`);
    console.log(`    seed:    ${JSON.stringify(d.seed)}`);
    console.log(`    scraped: ${JSON.stringify(d.scraped)}`);
  }
}

if (process.argv[1] && process.argv[1].includes('merge-scraped')) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
