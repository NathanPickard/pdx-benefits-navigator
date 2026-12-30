import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLANK_GROUND_LINES, buildExemptionLetter } from '../documents/exemptionLetter.js';
import { DOCUMENT_FOOTER, documentToText } from '../documents/text.js';
import type { Block, DocumentModel, ExemptionLetterInput, Field } from '../documents/types.js';

const TODAY = new Date(2026, 11, 28);

const base: ExemptionLetterInput = {
  person: {
    name: 'Maria Lopez',
    dateOfBirth: '1988-03-05',
    caseNumber: 'AB123456',
    addressLines: ['1234 SE Division St Apt 5', 'Portland, OR 97202'],
    phone: '(503) 555-0142',
  },
  program: 'snap',
  grounds: [
    { label: 'I care for a child under 14', citation: '7 CFR 273.24(c)(4)', proof: "My child's birth certificate" },
    { label: 'I am in a treatment program.', citation: '7 CFR 273.24(c)(6)' },
  ],
  agency: { name: 'Oregon Department of Human Services', lines: ['PO Box 14015', 'Salem, OR 97309'] },
  date: '2027-01-04',
};

function blocksOf<T extends Block['type']>(model: DocumentModel, type: T) {
  const flat = model.blocks.flatMap((b) => (b.type === 'columns' ? [...b.left, ...b.right] : [b]));
  return flat.filter((b): b is Extract<Block, { type: T }> => b.type === type);
}

function fieldsOf(model: DocumentModel): Field[] {
  return blocksOf(model, 'fields').flatMap((b) => b.fields);
}

function field(model: DocumentModel, label: string): Field | undefined {
  return fieldsOf(model).find((f) => f.label === label);
}

// ──── wording ────

test('letter: states a belief and never a legal conclusion', () => {
  const text = documentToText(buildExemptionLetter(base, TODAY));
  assert.match(text, /I believe I am exempt from the work rule for SNAP food benefits/);
  assert.match(text, /I believe the rule does not apply to me/);
  // Every "I am exempt" is hedged with "I believe".
  assert.equal(text.match(/I am exempt/g)?.length, text.match(/I believe I am exempt/g)?.length);
  assert.doesNotMatch(text, /\b(qualify|entitled|must|shall|legal right)\b/i);
});

test('letter: asks the agency to record the exemption, to reply in writing, and promises to report changes', () => {
  const text = documentToText(buildExemptionLetter(base, TODAY));
  assert.match(text, /Please record this exemption on my case\./);
  assert.match(text, /If you need more from me, please tell me in writing\./);
  assert.match(text, /I will tell you if any of this changes\./);
});

test('letter: names the program in plain words', () => {
  const snap = documentToText(buildExemptionLetter(base, TODAY));
  assert.match(snap, /I get SNAP food benefits\. I am writing about the work rule\./);
  const ohp = documentToText(buildExemptionLetter({ ...base, program: 'ohp' }, TODAY));
  assert.match(ohp, /I am on the Oregon Health Plan \(OHP\)\. I am writing about the work rule\./);
  assert.match(ohp, /Subject: I believe I am exempt from the work rule for the Oregon Health Plan \(OHP\)/);
});

test('letter: footer is the fixed disclaimer', () => {
  const model = buildExemptionLetter(base, TODAY);
  assert.equal(
    model.footer,
    'Made with PDX Benefits Navigator. This is not legal advice. The agency decides.'
  );
  assert.equal(model.footer, DOCUMENT_FOOTER);
  assert.ok(documentToText(model).endsWith(DOCUMENT_FOOTER));
});

// ──── grounds and proof ────

test('letter: lists each ground in order with its citation and proof', () => {
  const [list] = blocksOf(buildExemptionLetter(base, TODAY), 'list');
  assert.equal(list.marker, 'number');
  assert.deepEqual(list.items, [
    {
      text: 'I care for a child under 14.',
      notes: ['Law or rule: 7 CFR 273.24(c)(4)', "Proof I am sending: My child's birth certificate"],
    },
    { text: 'I am in a treatment program.', notes: ['Law or rule: 7 CFR 273.24(c)(6)'] },
  ]);
});

test('letter: a ground with no citation and no proof prints just the reason', () => {
  const model = buildExemptionLetter({ ...base, grounds: [{ label: 'I am 65 or older' }] }, TODAY);
  assert.deepEqual(blocksOf(model, 'list')[0].items, [{ text: 'I am 65 or older.' }]);
});

test('letter: without any proof it says so and asks what to send', () => {
  const none = buildExemptionLetter({ ...base, grounds: [{ label: 'I am 65 or older' }] }, TODAY);
  assert.match(documentToText(none), /I am not sending proof with this letter\. If you need proof, please tell me in writing what to send\./);
  assert.doesNotMatch(documentToText(buildExemptionLetter(base, TODAY)), /I am not sending proof/);
});

test('letter: no grounds leaves blank lines to finish by hand', () => {
  const model = buildExemptionLetter({ ...base, grounds: [] }, TODAY);
  assert.equal(blocksOf(model, 'list').length, 0);
  assert.deepEqual(blocksOf(model, 'writeIn'), [{ type: 'writeIn', lines: BLANK_GROUND_LINES }]);
  assert.match(documentToText(model), /Here is why:/);
});

test('letter: 6 grounds are all kept', () => {
  const grounds = Array.from({ length: 6 }, (_, i) => ({ label: `Reason number ${i + 1}`, citation: `Cite ${i + 1}` }));
  const [list] = blocksOf(buildExemptionLetter({ ...base, grounds }, TODAY), 'list');
  assert.equal(list.items.length, 6);
  assert.equal(list.items[5].text, 'Reason number 6.');
});

// ──── person, agency, dates ────

test('letter: carries the person details, with optional ones only when given', () => {
  const full = buildExemptionLetter(base, TODAY);
  assert.equal(field(full, 'Name')?.value, 'Maria Lopez');
  assert.equal(field(full, 'Address')?.value, '1234 SE Division St Apt 5, Portland, OR 97202');
  assert.equal(field(full, 'Phone')?.value, '(503) 555-0142');
  assert.equal(field(full, 'Date of birth')?.value, 'March 5, 1988');
  assert.equal(field(full, 'Case number or Oregon ID')?.value, 'AB123456');
  assert.deepEqual(blocksOf(full, 'signature'), [{ type: 'signature', printedName: 'Maria Lopez' }]);

  const bare = buildExemptionLetter({ ...base, person: { name: 'Maria Lopez' } }, TODAY);
  assert.equal(field(bare, 'Address'), undefined);
  assert.equal(field(bare, 'Phone'), undefined);
  // The agency needs these to find the case, so they stay as blanks to fill in.
  assert.equal(field(bare, 'Date of birth')?.value, '');
  assert.equal(field(bare, 'Case number or Oregon ID')?.value, '');
});

test('letter: an empty name prints blanks for the name and the printed name', () => {
  const model = buildExemptionLetter({ ...base, person: { name: '  ' } }, TODAY);
  assert.equal(field(model, 'Name')?.value, '');
  assert.equal(blocksOf(model, 'signature')[0].printedName, '');
  assert.deepEqual(model.notices, []);
});

test('letter: dates are en-US and never shift a day', () => {
  assert.equal(field(buildExemptionLetter(base, TODAY), 'Date')?.value, 'January 4, 2027');
  const noDate = buildExemptionLetter({ ...base, date: undefined }, TODAY);
  assert.equal(field(noDate, 'Date')?.value, 'December 28, 2026');
  const badDate = buildExemptionLetter({ ...base, date: 'soon' }, TODAY);
  assert.equal(field(badDate, 'Date')?.value, 'December 28, 2026');
  const newYear = buildExemptionLetter({ ...base, person: { name: 'A', dateOfBirth: '2000-01-01' } }, TODAY);
  assert.equal(field(newYear, 'Date of birth')?.value, 'January 1, 2000');
  const notReal = buildExemptionLetter({ ...base, person: { name: 'A', dateOfBirth: '1990-02-30' } }, TODAY);
  assert.equal(field(notReal, 'Date of birth')?.value, '');
});

test('letter: prints the agency lines as given, or a plain fallback', () => {
  const [to] = blocksOf(buildExemptionLetter(base, TODAY), 'lines');
  assert.deepEqual(to, {
    type: 'lines',
    label: 'To',
    lines: ['Oregon Department of Human Services', 'PO Box 14015', 'Salem, OR 97309'],
  });
  const [fallback] = blocksOf(buildExemptionLetter({ ...base, agency: undefined, program: 'ohp' }, TODAY), 'lines');
  assert.deepEqual(fallback.lines, ['The office that handles my OHP case']);
});

// ──── safety of the text ────

test('letter: tidies stray whitespace and control characters', () => {
  const model = buildExemptionLetter(
    { ...base, person: { name: '  Maria\n\tLopez\u200B ', caseNumber: 'AB\u0007123' }, grounds: [{ label: ' I am   65 or older ' }] },
    TODAY
  );
  assert.equal(field(model, 'Name')?.value, 'Maria Lopez');
  assert.equal(field(model, 'Case number or Oregon ID')?.value, 'AB 123');
  assert.equal(blocksOf(model, 'list')[0].items[0].text, 'I am 65 or older.');
});

test('letter: keeps Spanish and Vietnamese names as typed', () => {
  const name = 'Nguyễn Thị Hương María-José Peña';
  const model = buildExemptionLetter({ ...base, person: { name } }, TODAY);
  assert.equal(field(model, 'Name')?.value, name);
  assert.deepEqual(model.notices, []);
});

test('letter: text the page cannot print is left blank and reported, not garbled', () => {
  const model = buildExemptionLetter({ ...base, person: { name: 'Иван Петров', caseNumber: 'AB123456' } }, TODAY);
  assert.equal(field(model, 'Name')?.value, '');
  assert.equal(field(model, 'Case number or Oregon ID')?.value, 'AB123456');
  assert.equal(model.notices.length, 1);
  assert.equal(model.notices[0].code, 'left-blank');
  assert.match(model.notices[0].message, /your name/);
  assert.match(model.notices[0].message, /write it in by hand/);
});

test('letter: title and file name never carry the person details', () => {
  const model = buildExemptionLetter(base, TODAY);
  assert.equal(model.kind, 'exemption-letter');
  assert.equal(model.title, 'Exemption letter for SNAP');
  assert.equal(model.fileName, 'exemption-letter-snap.pdf');
  assert.equal(buildExemptionLetter({ ...base, program: 'ohp' }, TODAY).fileName, 'exemption-letter-ohp.pdf');
});

test('letter: is deterministic and does not change its input', () => {
  const input = structuredClone(base);
  const first = buildExemptionLetter(input, TODAY);
  assert.deepEqual(input, base);
  assert.deepEqual(buildExemptionLetter(input, TODAY), first);
});

test('letter: a very long name and address are kept whole for the page to wrap', () => {
  const name = 'Maria-Guadalupe Fernández de la Santísima Trinidad Rodríguez-Villanueva y Montenegro';
  const addressLines = ['Building C, Unit 1217, Rosewood Terrace Apartments', '16125 SE Stark Street', 'Portland, OR 97233'];
  const model = buildExemptionLetter({ ...base, person: { name, addressLines } }, TODAY);
  assert.equal(field(model, 'Name')?.value, name);
  assert.equal(field(model, 'Address')?.value, addressLines.join(', '));
});
