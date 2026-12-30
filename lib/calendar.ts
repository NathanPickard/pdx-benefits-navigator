/**
 * Generates an RFC 5545 .ics file of benefit-program renewal reminders.
 * Pure string builder — no external dependencies.
 */

import type { MatchResult, Program } from '@/types/program';
import { downloadBlob } from './download';
import { formatEstimate, hasEstimate } from './estimate';

export interface CalendarEntry {
  match: MatchResult;
  program: Program;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function formatDate(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

function formatDateTime(d: Date): string {
  return `${formatDate(d)}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(
    d.getUTCSeconds()
  )}Z`;
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

// Per RFC 5545, lines should be folded at 75 octets. Most clients handle long
// lines fine, but folding keeps strict parsers happy.
function fold(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let i = 0;
  while (i < line.length) {
    const chunkSize = i === 0 ? 75 : 74;
    const chunk = line.slice(i, i + chunkSize);
    chunks.push(i === 0 ? chunk : ' ' + chunk);
    i += chunkSize;
  }
  return chunks.join('\r\n');
}

/** Wording that says there is nothing to renew, even when the text also names a year. */
const NO_RENEWAL = /no new application|file once|continues while/;

/** Months between renewals, or null when the text states no period or says none is needed. */
export function renewalIntervalMonths(cycle: string | undefined): number | null {
  const lower = (cycle ?? '').toLowerCase();
  if (NO_RENEWAL.test(lower)) return null;
  if (/monthly|every month/.test(lower)) return 1;
  if (/quarterly/.test(lower)) return 3;
  if (/6.{0,6}month|biannual|twice a year/.test(lower)) return 6;
  if (/annual|yearly|year\b|12 months|each summer/.test(lower)) return 12;
  if (/(two|2) years/.test(lower)) return 24;
  return null;
}

/** The next renewal date for a program, one renewal interval after `from`; null when it has no interval. */
export function nextRenewalDate(program: Pick<Program, 'renewal_cycle'>, from: Date): Date | null {
  const months = renewalIntervalMonths(program.renewal_cycle);
  if (months === null) return null;
  const next = new Date(from);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

/** Adds each entry's next renewal date. Entries without one are dropped, because any date would be a guess. */
export function withRenewalDates<T extends { program: Pick<Program, 'renewal_cycle'> }>(
  entries: readonly T[],
  from: Date
): (T & { renewalDate: Date })[] {
  return entries.flatMap((entry) => {
    const renewalDate = nextRenewalDate(entry.program, from);
    return renewalDate ? [{ ...entry, renewalDate }] : [];
  });
}

export function buildIcsCalendar(entries: CalendarEntry[]): string {
  const now = new Date();
  const stamp = formatDateTime(now);

  const events = withRenewalDates(entries, now).map(({ match, program, renewalDate: start }) => {
    const descParts: string[] = [];
    const value = match.estimated_annual_value;
    descParts.push(`Estimated value: ${formatEstimate(value)}${hasEstimate(value) ? '/year' : ''}`);
    if (program.renewal_cycle) descParts.push(`Renewal cycle: ${program.renewal_cycle}`);
    if (program.contact_org) descParts.push(`Contact: ${program.contact_org}`);
    if (program.contact_phone) descParts.push(`Phone: ${program.contact_phone}`);
    if (program.application_url) descParts.push(`Apply: ${program.application_url}`);
    if (match.reasoning) descParts.push(`\n${match.reasoning}`);

    const lines: string[] = [
      'BEGIN:VEVENT',
      `UID:${program.id}-renewal-${start.getUTCFullYear()}@pdxbenefits.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${formatDate(start)}`,
      fold(`SUMMARY:${escapeText('Renew: ' + program.name)}`),
      fold(`DESCRIPTION:${escapeText(descParts.join('\n'))}`),
    ];
    if (program.application_url) lines.push(fold(`URL:${program.application_url}`));
    lines.push(
      'BEGIN:VALARM',
      'TRIGGER:-P14D',
      'ACTION:DISPLAY',
      fold(`DESCRIPTION:${escapeText('Renew ' + program.name + ' in 2 weeks')}`),
      'END:VALARM',
      'END:VEVENT'
    );
    return lines.join('\r\n');
  });

  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PDX Benefits Navigator//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:PDX Benefits — Renewals',
    'X-WR-CALDESC:Renewal reminders for your benefits programs',
    ...events,
    'END:VCALENDAR',
    '',
  ];

  return calendar.join('\r\n');
}

export function downloadIcsFile(ics: string, filename = 'pdx-benefits-renewals.ics'): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  downloadBlob(blob, filename);
}
