/**
 * Re-bakes the pre-computed demo scenario fixtures at data/scenarios/*.json.
 *
 * Calls analyzeEligibilityStream from lib/claudeBrowser.ts (via
 * scripts/lib/collectAnalysis.ts) directly in a Node context, using ANTHROPIC_API_KEY from .env.local. The runtime app still uses
 * the same function from the browser with the user's BYOK — this script is the
 * build-time path for refreshing demo fixtures after the seed or eligibility
 * prompt changes. The server never sees an API key in production.
 *
 * Usage:
 *   npx tsx scripts/precompute-scenarios.ts                  # all scenarios
 *   npx tsx scripts/precompute-scenarios.ts maria            # one scenario
 *
 * Env (.env.local): ANTHROPIC_API_KEY
 */

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { scenarios } from '../lib/scenarios';
import { formatUsd } from '../lib/estimate';
import type { AnalysisOutput } from '../types/program';
import { parseAnalysis } from '../lib/eligibilitySchema';
import { collectAnalysis } from './lib/collectAnalysis';
import { loadDotEnvLocal } from './lib/env';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'data', 'scenarios');

// Precompute and runtime share ELIGIBILITY_MODEL and ELIGIBILITY_EFFORT, so the
// baked demo fixtures match what live BYOK users get.

async function runOne(
  slug: keyof typeof scenarios,
  apiKey: string,
): Promise<void> {
  const intake = scenarios[slug];
  console.log(`\n→ ${slug}`);

  let progressCount = 0;
  let output: AnalysisOutput;
  try {
    output = await collectAnalysis(apiKey, intake, () => {
      progressCount++;
      process.stdout.write('.');
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${slug}: ${message}`);
  }

  const eligibleCount = output.matches.filter((m) => m.eligible).length;
  console.log(
    `\n✓ ${slug}: ${formatUsd(output.total_estimated_annual_value)} across ${eligibleCount} eligible programs (${progressCount} program IDs streamed)`,
  );

  const path = join(OUT_DIR, `${slug}.json`);
  // Save the validated form: it drops code-only fields such as adjusted_from,
  // so a fixture equals what readPrebaked returns for it.
  await writeFile(path, JSON.stringify(parseAnalysis(output), null, 2) + '\n', 'utf8');
  console.log(`  wrote ${path}`);
}

async function main() {
  await loadDotEnvLocal(ROOT);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('Missing ANTHROPIC_API_KEY in .env.local');
    process.exit(1);
  }

  const filter = process.argv[2];
  const allSlugs = Object.keys(scenarios) as (keyof typeof scenarios)[];
  const targets = filter
    ? (allSlugs.filter((s) => s === filter) as (keyof typeof scenarios)[])
    : allSlugs;

  if (targets.length === 0) {
    console.error(
      `No scenario matches "${filter}". Available: ${allSlugs.join(', ')}`,
    );
    process.exit(1);
  }

  for (const slug of targets) {
    await runOne(slug, apiKey);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
