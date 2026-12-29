import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COVERAGE_CONTACTS, contactSources } from '../contacts.js';

interface SeedProgram {
  id: string;
  contact_phone?: string;
}

function seedPrograms(): SeedProgram[] {
  const raw: unknown = JSON.parse(readFileSync(new URL('../../../data/programs.seed.json', import.meta.url), 'utf8'));
  return (Array.isArray(raw) ? raw : (raw as { programs: SeedProgram[] }).programs) as SeedProgram[];
}

/** Letters and digits only, so "Salem, OR, 97309" and "Salem, OR 97309" compare equal. */
function bare(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

test('contacts: marked verified, with the day the pages were read', () => {
  assert.equal(COVERAGE_CONTACTS.verified, true);
  assert.match(COVERAGE_CONTACTS.read, /^\d{4}-\d{2}-\d{2}$/);
});

test('contacts: every value names an oregon.gov page and quotes it', () => {
  const sources = contactSources();

  assert.ok(sources.length >= 8);
  for (const source of sources) {
    assert.match(source.url, /^https:\/\/www\.oregon\.gov\//);
    assert.ok(source.quote.length > 20, source.url);
  }
});

test('contacts: each number, address and site appears in the words quoted for it', () => {
  const { programs, online, inPerson, email, mail, help } = COVERAGE_CONTACTS;
  const quoted = (sources: { quote: string }[]) => bare(sources.map((source) => source.quote).join(' '));

  for (const contact of Object.values(programs)) {
    assert.match(contact.phone, /^\d{3}-\d{3}-\d{4}$/);
    assert.ok(quoted(contact.sources).includes(bare(contact.phone)), contact.phone);
    assert.ok(quoted(contact.sources).includes(bare(contact.line)), contact.line);
  }
  assert.ok(quoted(programs.ohp.sources).includes(bare('7 a.m. to 6 p.m.')));
  assert.ok(quoted(programs.snap.sources).includes(bare('8 a.m. to 5 p.m.')));
  assert.ok(quoted([online.source]).includes(bare(online.display)));
  assert.ok(quoted([online.source]).includes(bare(online.name)));
  assert.ok(quoted([online.source]).includes(bare(online.app)));
  assert.ok(quoted([inPerson.source]).includes(bare(inPerson.display)));
  assert.ok(quoted([email.source]).includes(bare(email.address)));
  assert.ok(quoted([mail.source]).includes(bare(mail.lines.join(' '))));
  assert.ok(quoted([help.source]).includes(bare(help.display)));
});

test('contacts: links are https, and the two phone lines are different numbers', () => {
  const { programs, online, inPerson, help } = COVERAGE_CONTACTS;

  for (const url of [online.url, inPerson.url, help.url]) assert.match(url, /^https:\/\//);
  assert.notEqual(programs.ohp.phone, programs.snap.phone);
});

test('contacts: the ONE number is the one the programs database gives for OHP and SNAP', () => {
  const seed = seedPrograms();

  for (const id of ['ohp', 'snap']) {
    const program = seed.find((entry) => entry.id === id);
    assert.ok(program?.contact_phone, `${id} is in the seed with a phone`);
    assert.equal(program.contact_phone.replace(/^1-/, ''), COVERAGE_CONTACTS.programs.ohp.phone);
  }
});
