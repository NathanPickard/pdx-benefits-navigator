/**
 * Schema + invariant gate for the programs database.
 * Validates BOTH the curated seed and the runtime artifact, and asserts that
 * programs.json is exactly the seed (adr/0004), and checks that data/sources.json
 * is valid and covers every rule and amount. A passed change date only warns.
 *
 * Run: npm run validate:data   (exits non-zero on any violation)
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { Program as ProgramType } from '../types/program';
import { scheduleRangeProblem } from '../lib/benefitSchedule';
import { INCOME_TABLES, incomeTableProblem, type IncomeTableId } from '../lib/incomeTables';
import { todayInPortland } from '../lib/today';
import { canonical } from './lib/canonical';
import { SourceRecords, coverageProblems, passedWarnings, sourceProblems } from './lib/sources';

const ROOT = process.cwd();
const SEED_PATH = path.join(ROOT, 'data', 'programs.seed.json');
const MERGED_PATH = path.join(ROOT, 'data', 'programs.json');
const SOURCES_PATH = path.join(ROOT, 'data', 'sources.json');

const INCOME_TABLE_IDS = Object.keys(INCOME_TABLES) as [IncomeTableId, ...IncomeTableId[]];

const Eligibility = z.object({
  income_max_pct_fpl: z.number().optional(),
  income_basis: z.enum(['fpl', 'smi', 'ami']).optional(),
  income_max_pct: z.number().optional(),
  income_max_annual: z.number().optional(),
  income_table: z.enum(INCOME_TABLE_IDS).optional(),
  household_size_min: z.number().optional(),
  household_size_max: z.number().optional(),
  age_min: z.number().optional(),
  age_max: z.number().optional(),
  must_be_renter: z.boolean().optional(),
  must_be_homeowner: z.boolean().optional(),
  must_have_children_under: z.number().optional(),
  must_be_pregnant: z.boolean().optional(),
  must_be_disabled: z.boolean().optional(),
  must_be_veteran: z.boolean().optional(),
  must_be_senior: z.boolean().optional(),
  must_reside_in: z.array(z.enum(['portland', 'multnomah', 'oregon'])).optional(),
  citizenship_status: z.enum(['citizen', 'lpr_or_citizen', 'any']).optional(),
  employment_required: z.boolean().optional(),
  triggered_by_event: z
    .enum(['eviction_notice', 'rent_increase_10pct', 'disaster', 'job_loss', 'new_baby'])
    .optional(),
  other_requirements: z.array(z.string()).optional(),
});

const ProgramSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  short_name: z.string().min(1),
  category: z.enum([
    'food', 'healthcare', 'housing', 'utility', 'childcare',
    'education', 'tax', 'transportation', 'cash', 'connectivity', 'recreation',
  ]),
  jurisdiction: z.enum(['federal', 'oregon', 'multnomah', 'portland']),
  hidden_gem: z.boolean(),
  urgency: z.enum(['standard', 'time_sensitive', 'event_triggered']),
  description: z.string().min(1),
  legal_basis: z.string().optional(),
  estimated_annual_value: z.object({
    min: z.number(),
    max: z.number(),
    median: z.number(),
  }),
  benefit_schedule: z
    .object({
      description: z.string(),
      unit: z.enum(['usd_monthly', 'usd_annual', 'usd_one_time', 'percent_discount']),
      kind: z.enum(['benefit', 'partial_benefit', 'copay', 'assessed_value_exemption']).optional(),
      amounts: z.array(z.object({ condition: z.string(), value: z.number().finite() })),
      per_additional_person: z.number().positive().optional(),
    })
    .optional(),
  eligibility: Eligibility,
  source_url: z.string().url().optional(),
  last_verified: z.string().optional(),
  application_url: z.string().url(),
  info_urls: z.array(z.string().url()).optional(),
  application_method: z.enum(['online', 'phone', 'in_person', 'mail']),
  documents_required: z.array(z.string()),
  processing_time: z.string(),
  renewal_cycle: z.string().optional(),
  contact_phone: z.string().optional(),
  contact_org: z.string().optional(),
});

type ValidatedProgram = z.infer<typeof ProgramSchema>;

/** Compile-time drift guard: the schema must describe exactly the Program interface. */
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const schemaMatchesProgram: Equals<ValidatedProgram, ProgramType> = true;
void schemaMatchesProgram;

const errors: string[] = [];
const fail = (id: string, msg: string) => errors.push(`  [${id}] ${msg}`);

function load(file: string): unknown[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown[];
}

function validateList(label: string, list: unknown[]): ValidatedProgram[] {
  const parsed: ValidatedProgram[] = [];
  list.forEach((raw, i) => {
    const r = ProgramSchema.safeParse(raw);
    if (!r.success) {
      const id = (raw as { id?: string })?.id ?? `${label}#${i}`;
      fail(id, `schema: ${r.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`);
      return;
    }
    parsed.push(r.data);
  });
  return parsed;
}

/** Local programs that also serve residents outside their jurisdiction: TriMet serves three counties. */
const WIDER_RESIDENCE: ReadonlySet<string> = new Set(['trimet-low-income-fare']);

function checkInvariants(label: string, programs: ValidatedProgram[]): void {
  for (const p of programs) {
    const e = p.eligibility;
    // Income-basis state machine.
    if (e.income_basis === 'smi' || e.income_basis === 'ami') {
      if (e.income_max_pct === undefined)
        fail(p.id, `${label}: income_basis='${e.income_basis}' requires income_max_pct`);
      if (e.income_max_pct_fpl !== undefined)
        fail(p.id, `${label}: income_basis='${e.income_basis}' must not also carry income_max_pct_fpl`);
    }
    if (e.income_max_pct !== undefined && e.income_basis !== 'smi' && e.income_basis !== 'ami')
      fail(p.id, `${label}: income_max_pct set without an 'smi'/'ami' income_basis`);

    const tableProblem = incomeTableProblem(e);
    if (tableProblem) fail(p.id, `${label}: ${tableProblem}`);

    // OR-logic guard: both status flags explicitly false is the contradictory bug.
    if (e.must_be_disabled === false && e.must_be_senior === false)
      fail(p.id, `${label}: both must_be_disabled and must_be_senior are explicitly false (use undefined for OR-style rules)`);

    // Jurisdiction vs residence: a local program must not be widened past its own jurisdiction.
    if ((p.jurisdiction === 'portland' || p.jurisdiction === 'multnomah') && e.must_reside_in && !WIDER_RESIDENCE.has(p.id))
      if (!e.must_reside_in.includes(p.jurisdiction))
        fail(p.id, `${label}: jurisdiction='${p.jurisdiction}' but must_reside_in=${JSON.stringify(e.must_reside_in)} omits it`);

    // benefit_schedule amounts must be finite single numbers (schema enforces .finite()).
    // A benefit schedule must overlap the published range; one that doesn't usually
    // holds copays or assessed values and needs a `kind` label (ADR 0002).
    const scheduleProblem = scheduleRangeProblem(p);
    if (scheduleProblem) fail(p.id, `${label}: ${scheduleProblem}`);

    // hidden_gem programs must cite a source.
    if (p.hidden_gem && !p.application_url)
      fail(p.id, `${label}: hidden_gem program missing application_url citation`);
  }
}

/** programs.json is the seed, field for field: every value users see is curated. */
function checkMatchesSeed(seedList: unknown[], liveList: unknown[]): void {
  type Raw = Record<string, unknown> & { id: string };
  const seedById = new Map((seedList as Raw[]).map((p) => [p.id, p]));
  const liveById = new Map((liveList as Raw[]).map((p) => [p.id, p]));
  for (const id of new Set([...seedById.keys(), ...liveById.keys()])) {
    const s = seedById.get(id);
    const m = liveById.get(id);
    if (!s || !m) {
      fail(id, `merged: program id not present in ${s ? 'programs.json' : 'seed'}`);
      continue;
    }
    const fields = [...new Set([...Object.keys(s), ...Object.keys(m)])].filter(
      (field) => canonical(s[field]) !== canonical(m[field]),
    );
    if (fields.length)
      fail(id, `merged: differs from seed in ${fields.join(', ')} (edit the seed, then run npm run merge)`);
  }
}

function checkSources(list: unknown[], programs: ValidatedProgram[]): void {
  const parsed = SourceRecords.safeParse(list);
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      fail('sources', `schema: ${issue.path.join('.')} ${issue.message}`);
    return;
  }
  const problems = [
    ...sourceProblems(parsed.data, programs),
    ...coverageProblems(parsed.data, programs),
  ];
  for (const problem of problems) fail('sources', problem);
  for (const warning of passedWarnings(parsed.data, todayInPortland()))
    console.warn(`! ${warning}`);
}

// Raw JSON for the comparison, because parsing drops unknown keys.
const rawSeed = load(SEED_PATH);
const rawMerged = load(MERGED_PATH);
const seed = validateList('seed', rawSeed);
const merged = validateList('merged', rawMerged);
checkInvariants('seed', seed);
checkInvariants('merged', merged);
checkMatchesSeed(rawSeed, rawMerged);
checkSources(load(SOURCES_PATH), merged);

if (errors.length) {
  console.error(`\n✗ validate:data found ${errors.length} violation(s):\n`);
  console.error(errors.join('\n'));
  console.error('');
  process.exit(1);
}
console.log(`✓ validate:data passed (${seed.length} seed, ${merged.length} merged programs).`);
