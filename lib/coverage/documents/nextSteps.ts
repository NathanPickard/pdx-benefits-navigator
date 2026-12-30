import { DOCUMENT_FOOTER, asSentence, createNotices, formatLongDate } from './text';
import type { Block, DocumentModel, Field, ListItem, NextStepsInput } from './types';

/**
 * Builds the "what to do next" page the person keeps: the steps, who to call
 * and the dates to remember. Every step, number and date comes from the caller.
 */
export function buildNextSteps(input: NextStepsInput): DocumentModel {
  const notices = createNotices();
  const blocks: Block[] = [
    { type: 'title', text: 'What to do next', sub: 'Keep this page. It is for you, not for the agency.' },
  ];

  const name = notices.text(input.person?.name, 'your name');
  const caseNumber = notices.text(input.person?.caseNumber, 'your case number or Oregon ID');
  const idFields: Field[] = [];
  if (name) idFields.push({ label: 'Name', value: name });
  if (caseNumber) idFields.push({ label: 'Case number or Oregon ID', value: caseNumber });
  if (idFields.length > 0) blocks.push({ type: 'fields', fields: idFields });

  const steps: ListItem[] = [];
  input.steps.forEach((step, i) => {
    const text = asSentence(notices.text(step.text, `step ${i + 1}`));
    if (!text) return;
    const notes: string[] = [];
    const by = formatLongDate(step.by);
    if (by) notes.push(`Do this by ${by}.`);
    const detail = asSentence(notices.text(step.detail, `the details for step ${i + 1}`));
    if (detail) notes.push(detail);
    steps.push(notes.length > 0 ? { text, notes } : { text });
  });
  blocks.push({ type: 'heading', text: 'Steps' });
  blocks.push(
    steps.length > 0 ? { type: 'list', marker: 'check', items: steps } : { type: 'writeIn', lines: 4 }
  );

  const contacts: ListItem[] = [];
  (input.contacts ?? []).forEach((contact, i) => {
    const label = notices.text(contact.label, `contact ${i + 1}`);
    const value = notices.text(contact.value, `contact ${i + 1}`);
    if (!label || !value) return;
    const note = notices.text(contact.note, `the note for contact ${i + 1}`);
    contacts.push(note ? { text: `${label}: ${value}`, notes: [note] } : { text: `${label}: ${value}` });
  });
  if (contacts.length > 0) {
    blocks.push({ type: 'heading', text: 'Who to call' }, { type: 'list', marker: 'bullet', items: contacts });
  }

  const dates: Field[] = [];
  (input.dates ?? []).forEach((entry, i) => {
    const label = notices.text(entry.label, `date ${i + 1}`);
    const value = formatLongDate(entry.date);
    if (label && value) dates.push({ label, value });
  });
  if (dates.length > 0) {
    blocks.push({ type: 'heading', text: 'Dates to remember' }, { type: 'fields', fields: dates });
  }

  blocks.push({
    type: 'note',
    text: 'Keep a copy of everything you send. Write down the date you sent it and how you sent it.',
  });

  return {
    kind: 'next-steps',
    title: 'What to do next',
    fileName: 'what-to-do-next.pdf',
    blocks,
    footer: DOCUMENT_FOOTER,
    notices: notices.list(),
  };
}
