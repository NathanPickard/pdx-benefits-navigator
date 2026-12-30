import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import live from '../../data/programs.json';
import seed from '../../data/programs.seed.json';
import type { Program } from '../../types/program';
import { scrapeDifferences } from '../merge-scraped';

const seedStub = [{ id: 'x', contact_phone: '1' }] as unknown as Program[];

test('programs.json is exactly the seed', () => {
  assert.deepEqual(live, seed);
});

test('scrapeDifferences reports a differing field and never changes the seed', () => {
  const before = structuredClone(seedStub);
  const diffs = scrapeDifferences(seedStub, [{ ...seedStub[0], contact_phone: '2' }]);
  assert.deepEqual(diffs, [{ id: 'x', field: 'contact_phone', seed: '1', scraped: '2' }]);
  assert.deepEqual(seedStub, before);
});

test('scrapeDifferences ignores null and _provenance', () => {
  const scraped = [{ ...seedStub[0], contact_phone: null, _provenance: {} }] as never;
  assert.deepEqual(scrapeDifferences(seedStub, scraped), []);
});

test('scrapeDifferences ignores empty values and key order', () => {
  const stub = [
    { id: 'x', documents_required: ['id'], estimated_annual_value: { min: 1, max: 2 } },
  ] as unknown as Program[];
  const scraped = [
    { id: 'x', documents_required: [], estimated_annual_value: { max: 2, min: 1 } },
  ] as never;
  assert.deepEqual(scrapeDifferences(stub, scraped), []);
});

const nestedStub = [
  { id: 'x', eligibility: { must_reside_in: 'multnomah', min_age: 60, flags: ['a'] } },
] as unknown as Program[];

test('scrapeDifferences ignores a nested value the scrape did not find', () => {
  const scraped = [
    { id: 'x', eligibility: { must_reside_in: 'multnomah', min_age: null, flags: [] } },
  ] as never;
  assert.deepEqual(scrapeDifferences(nestedStub, scraped), []);
});

test('scrapeDifferences names a nested difference by its dotted path', () => {
  const scraped = [
    { id: 'x', eligibility: { must_reside_in: 'oregon', min_age: null, flags: ['a'] } },
  ] as never;
  assert.deepEqual(scrapeDifferences(nestedStub, scraped), [
    { id: 'x', field: 'eligibility.must_reside_in', seed: 'multnomah', scraped: 'oregon' },
  ]);
});

/** Runs the merge script in a throwaway root holding the given data files. */
function runMerge(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-'));
  fs.mkdirSync(path.join(root, 'data'));
  for (const [name, text] of Object.entries(files))
    fs.writeFileSync(path.join(root, 'data', name), text);
  const run = spawnSync(
    path.resolve('node_modules/.bin/tsx'),
    [path.resolve('scripts/merge-scraped.ts')],
    { cwd: root, encoding: 'utf8' },
  );
  const out = path.join(root, 'data', 'programs.json');
  const written = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null;
  fs.rmSync(root, { recursive: true, force: true });
  return { ...run, written };
}

const SEED_TEXT = '[{"id":"x"}]\n';

test('merge writes programs.json when there is no scrape file', () => {
  const run = runMerge({ 'programs.seed.json': SEED_TEXT });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.written, SEED_TEXT);
  assert.match(run.stdout, /nothing to compare/);
});

test('merge writes programs.json, then fails loudly on a malformed scrape file', () => {
  const run = runMerge({ 'programs.seed.json': SEED_TEXT, 'programs.scraped.json': '{oops' });
  assert.equal(run.status, 1);
  assert.equal(run.written, SEED_TEXT);
  assert.match(run.stderr, /JSON/);
});
