import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COVERAGE_CONTACTS } from '../contacts.js';

interface SeedProgram {
  id: string;
  contact_org?: string;
  contact_phone?: string;
}

function seedPrograms(): SeedProgram[] {
  const raw: unknown = JSON.parse(readFileSync(new URL(`../../../${COVERAGE_CONTACTS.source}`, import.meta.url), 'utf8'));
  return (Array.isArray(raw) ? raw : (raw as { programs: SeedProgram[] }).programs) as SeedProgram[];
}

test('contacts: each value matches the program record it was copied from', () => {
  const seed = seedPrograms();
  for (const [id, contact] of Object.entries(COVERAGE_CONTACTS.programs)) {
    const program = seed.find((entry) => entry.id === id);
    assert.ok(program, `${id} is in the seed`);
    assert.equal(contact.org, program.contact_org, `${id} org`);
    assert.equal(contact.phone, program.contact_phone, `${id} phone`);
  }
});

test('contacts: nothing is marked verified before someone checks it', () => {
  assert.equal(COVERAGE_CONTACTS.verified, false);
});
