import { test } from 'node:test';
import assert from 'node:assert/strict';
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
