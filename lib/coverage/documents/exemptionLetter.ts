import {
  DOCUMENT_FOOTER,
  PROGRAM_TEXT,
  asSentence,
  createNotices,
  formatLongDate,
  toIsoDate,
} from './text';
import type { Block, DocumentModel, ExemptionLetterInput, Field, ListItem } from './types';

/** Blank lines printed for the reasons when the caller supplies no grounds. */
export const BLANK_GROUND_LINES = 4;

/**
 * Builds the letter a person sends to the agency to say they believe they are
 * exempt from the work rule. Pure: the same input and `today` give the same
 * model. The letter states a belief and asks the agency to decide; it never
 * says the person is exempt.
 */
export function buildExemptionLetter(
  input: ExemptionLetterInput,
  today: Date = new Date()
): DocumentModel {
  const notices = createNotices();
  const program = PROGRAM_TEXT[input.program];
  const { person } = input;

  const name = notices.text(person.name, 'your name');
  const address = (person.addressLines ?? [])
    .map((line) => notices.text(line, 'your address'))
    .filter(Boolean)
    .join(', ');
  const phone = notices.text(person.phone, 'your phone number');

  const from: Field[] = [{ label: 'Name', value: name }];
  if (address) from.push({ label: 'Address', value: address });
  if (phone) from.push({ label: 'Phone', value: phone });

  const caseFields: Field[] = [
    { label: 'Date', value: formatLongDate(input.date) || formatLongDate(toIsoDate(today)) },
    { label: 'Date of birth', value: formatLongDate(person.dateOfBirth) },
    {
      label: 'Case number or Oregon ID',
      value: notices.text(person.caseNumber, 'your case number or Oregon ID'),
    },
  ];

  const agencyName = notices.text(input.agency?.name, 'the agency name');
  const agencyLines = (input.agency?.lines ?? [])
    .map((line) => notices.text(line, 'the agency address'))
    .filter(Boolean);
  const to = agencyName
    ? [agencyName, ...agencyLines]
    : [`The office that handles my ${program.short} case`, ...agencyLines];

  const grounds: ListItem[] = [];
  let proofCount = 0;
  input.grounds.forEach((ground, i) => {
    const text = asSentence(notices.text(ground.label, `reason ${i + 1}`));
    if (!text) return;
    const notes: string[] = [];
    const citation = notices.text(ground.citation, `the law or rule for reason ${i + 1}`);
    if (citation) notes.push(`Law or rule: ${citation}`);
    const proof = notices.text(ground.proof, `the proof for reason ${i + 1}`);
    if (proof) {
      notes.push(`Proof I am sending: ${proof}`);
      proofCount += 1;
    }
    grounds.push(notes.length > 0 ? { text, notes } : { text });
  });

  const blocks: Block[] = [
    {
      type: 'columns',
      left: [{ type: 'fields', fields: from }],
      right: [{ type: 'fields', fields: caseFields }],
    },
    { type: 'lines', label: 'To', lines: to },
    {
      type: 'paragraph',
      strong: true,
      text: `Subject: I believe I am exempt from the work rule for ${program.name}`,
    },
    { type: 'paragraph', text: `${program.iHave} I am writing about the work rule.` },
    {
      type: 'paragraph',
      text: 'I believe I am exempt from this rule. That means I believe the rule does not apply to me. Here is why:',
    },
    grounds.length > 0
      ? { type: 'list', marker: 'number', items: grounds }
      : { type: 'writeIn', lines: BLANK_GROUND_LINES },
  ];

  if (proofCount === 0) {
    blocks.push({
      type: 'paragraph',
      text: 'I am not sending proof with this letter. If you need proof, please tell me in writing what to send.',
    });
  }

  blocks.push(
    { type: 'heading', text: 'What I am asking you to do' },
    {
      type: 'paragraph',
      text: 'Please record this exemption on my case. If you need more from me, please tell me in writing. Please tell me what you need and the date you need it by.',
    },
    { type: 'paragraph', text: 'I will tell you if any of this changes. Thank you.' },
    { type: 'signature', printedName: name }
  );

  return {
    kind: 'exemption-letter',
    title: `Exemption letter for ${program.short}`,
    fileName: `exemption-letter-${input.program}.pdf`,
    blocks,
    footer: DOCUMENT_FOOTER,
    notices: notices.list(),
  };
}
