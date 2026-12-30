import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNextSteps } from '../documents/nextSteps.js';
import {
  DOCUMENT_FOOTER,
  asSentence,
  cleanText,
  documentToText,
  formatDollars,
  formatHours,
  formatLongDate,
  formatMonthYear,
  formatRowDate,
  isPrintable,
  joinWithAnd,
  parseIsoDate,
  toIsoDate,
} from '../documents/text.js';
import type { DocumentModel, NextStepsInput } from '../documents/types.js';

// ──── text helpers ────

test('cleanText: one tidy line, composed accents, nothing invisible', () => {
  assert.equal(cleanText('  a \n\t b\u00A0c  '), 'a b c');
  assert.equal(cleanText('soft\u00ADhyphen zero\u200Bwidth'), 'softhyphen zerowidth');
  assert.equal(cleanText('Pen\u0303a'), 'Peña');
  assert.equal(cleanText('non\u2011breaking'), 'non-breaking');
  assert.equal(cleanText(undefined), '');
  assert.equal(cleanText(42), '');
});

test('isPrintable: English, Spanish and Vietnamese pass; other scripts and emoji do not', () => {
  assert.ok(isPrintable('Maria Lopez, Apt #5 (rear) — “home”'));
  assert.ok(isPrintable('¿Señora Peña? ¡Sí! Güero'));
  assert.ok(isPrintable('Nguyễn Thị Hương Đặng Ngọc Ánh'));
  assert.ok(isPrintable(''));
  assert.ok(!isPrintable('Иван'));
  assert.ok(!isPrintable('王'));
  assert.ok(!isPrintable('محمد'));
  assert.ok(!isPrintable('ok 👍'));
});

test('asSentence: adds a full stop only when one is missing', () => {
  assert.equal(asSentence('I am 65 or older'), 'I am 65 or older.');
  assert.equal(asSentence('I am 65 or older.'), 'I am 65 or older.');
  assert.equal(asSentence('Is this right?'), 'Is this right?');
  assert.equal(asSentence('She said "yes."'), 'She said "yes."');
  assert.equal(asSentence(''), '');
});

test('parseIsoDate: only real calendar dates in YYYY-MM-DD', () => {
  assert.equal(parseIsoDate('2027-03-05')?.toISOString(), '2027-03-05T00:00:00.000Z');
  assert.equal(parseIsoDate('2028-02-29')?.toISOString(), '2028-02-29T00:00:00.000Z');
  assert.equal(parseIsoDate('2027-02-29'), null);
  assert.equal(parseIsoDate('2027-13-01'), null);
  assert.equal(parseIsoDate('2027-03-05T10:00:00Z'), null);
  assert.equal(parseIsoDate('03/05/2027'), null);
  assert.equal(parseIsoDate(undefined), null);
});

test('date formats are en-US', () => {
  assert.equal(formatLongDate('2027-03-05'), 'March 5, 2027');
  assert.equal(formatLongDate('2027-12-31'), 'December 31, 2027');
  assert.equal(formatLongDate('nope'), '');
  assert.equal(formatRowDate('2027-03-05'), 'Fri, Mar 5');
  assert.equal(formatRowDate(''), '');
  assert.equal(formatMonthYear(2027, 3), 'March 2027');
  assert.equal(formatMonthYear(2027, 12), 'December 2027');
});

test('toIsoDate: uses the local calendar day', () => {
  assert.equal(toIsoDate(new Date(2026, 11, 28, 23, 59)), '2026-12-28');
  assert.equal(toIsoDate(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
});

test('formatHours and formatDollars', () => {
  assert.equal(formatHours(80), '80');
  assert.equal(formatHours(7.5), '7.5');
  assert.equal(formatHours(7.255), '7.26');
  assert.equal(formatHours(1234), '1,234');
  assert.equal(formatDollars(580), '$580');
  assert.equal(formatDollars(1240.5), '$1,240.50');
  assert.equal(formatDollars(0), '$0');
});

test('joinWithAnd', () => {
  assert.equal(joinWithAnd([]), '');
  assert.equal(joinWithAnd(['OHP']), 'OHP');
  assert.equal(joinWithAnd(['OHP', 'SNAP']), 'OHP and SNAP');
  assert.equal(joinWithAnd(['a', 'b', 'c']), 'a, b and c');
});

test('documentToText: every block type has a plain-text form', () => {
  const model: DocumentModel = {
    kind: 'next-steps',
    title: 't',
    fileName: 't.pdf',
    footer: 'FOOT',
    notices: [],
    blocks: [
      { type: 'title', text: 'Title', sub: 'Sub' },
      {
        type: 'columns',
        left: [{ type: 'fields', fields: [{ label: 'Name', value: '' }] }],
        right: [{ type: 'fields', fields: [{ label: 'Total', value: '5', after: 'of 80' }] }],
      },
      { type: 'lines', label: 'To', lines: ['Agency', 'PO Box 1'] },
      { type: 'heading', text: 'Heading' },
      { type: 'paragraph', text: 'Paragraph.' },
      { type: 'list', marker: 'number', items: [{ text: 'One', notes: ['note'] }, { text: 'Two' }] },
      { type: 'list', marker: 'check', items: [{ text: 'Check' }] },
      { type: 'list', marker: 'bullet', items: [{ text: 'Bullet' }] },
      { type: 'writeIn', lines: 2 },
      {
        type: 'table',
        density: 'roomy',
        columns: [
          { label: 'A', width: 50 },
          { label: 'B', width: 50 },
        ],
        rows: [['1', '2']],
      },
      { type: 'note', text: 'Note.' },
      { type: 'signature', printedName: 'Maria Lopez' },
    ],
  };
  assert.equal(
    documentToText(model),
    [
      'Title',
      'Sub',
      'Name: __________',
      'Total: 5 of 80',
      'To:',
      'Agency',
      'PO Box 1',
      'Heading',
      'Paragraph.',
      '1. One',
      '   note',
      '2. Two',
      '[ ] Check',
      '- Bullet',
      '__________',
      '__________',
      'A | B',
      '1 | 2',
      'Note.',
      'Signature: __________  Date: __________',
      'Printed name: Maria Lopez',
      'FOOT',
    ].join('\n')
  );
});

// ──── what to do next ────

const next: NextStepsInput = {
  person: { name: 'Maria Lopez', caseNumber: 'AB123456' },
  steps: [
    { text: 'Sign the letter' },
    { text: 'Send the letter and your proof to the agency', detail: 'Upload it, mail it, or bring it to an office', by: '2027-01-31' },
  ],
  contacts: [{ label: 'ONE Customer Service Center', value: '800-699-9075', note: 'Monday to Friday' }],
  dates: [
    { label: 'My next renewal', date: '2027-06-30' },
    { label: 'Not a date', date: 'someday' },
  ],
};

test('next steps: prints the caller’s steps, contacts and dates', () => {
  const model = buildNextSteps(next);
  assert.equal(model.kind, 'next-steps');
  assert.equal(model.fileName, 'what-to-do-next.pdf');
  assert.equal(model.footer, DOCUMENT_FOOTER);
  assert.equal(
    documentToText(model),
    [
      'What to do next',
      'Keep this page. It is for you, not for the agency.',
      'Name: Maria Lopez',
      'Case number or Oregon ID: AB123456',
      'Steps',
      '[ ] Sign the letter.',
      '[ ] Send the letter and your proof to the agency.',
      '   Do this by January 31, 2027.',
      '   Upload it, mail it, or bring it to an office.',
      'Who to call',
      '- ONE Customer Service Center: 800-699-9075',
      '   Monday to Friday',
      'Dates to remember',
      'My next renewal: June 30, 2027',
      'Keep a copy of everything you send. Write down the date you sent it and how you sent it.',
      DOCUMENT_FOOTER,
    ].join('\n')
  );
});

test('next steps: has no phone numbers or dates of its own', () => {
  const text = documentToText(buildNextSteps({ steps: [{ text: 'Sign the letter' }] }));
  assert.doesNotMatch(text, /\d{3}[-.)]\s?\d{3}/);
  assert.doesNotMatch(text, /Who to call|Dates to remember|Name:/);
});

test('next steps: no steps leaves blank lines to write on', () => {
  const model = buildNextSteps({ steps: [] });
  assert.ok(model.blocks.some((b) => b.type === 'writeIn'));
});
