import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIcsCalendar, nextRenewalDate, renewalIntervalMonths, withRenewalDates } from '../calendar.js';
import type { CalendarEntry } from '../calendar.js';
import type { MatchResult, Program } from '../../types/program.js';
import { PROGRAM_BY_ID } from '../programs.js';

// ──── renewalIntervalMonths ────

test('renewalIntervalMonths: annual keywords map to 12', () => {
  assert.equal(renewalIntervalMonths('Annual recertification'), 12);
  assert.equal(renewalIntervalMonths('Renew yearly'), 12);
  assert.equal(renewalIntervalMonths('Every year'), 12);
});

test('renewalIntervalMonths: monthly keywords map to 1', () => {
  assert.equal(renewalIntervalMonths('Monthly'), 1);
  assert.equal(renewalIntervalMonths('Every month'), 1);
});

test('renewalIntervalMonths: quarterly maps to 3', () => {
  assert.equal(renewalIntervalMonths('Quarterly'), 3);
});

test('renewalIntervalMonths: 6-month keywords map to 6', () => {
  assert.equal(renewalIntervalMonths('Every 6 months'), 6);
  assert.equal(renewalIntervalMonths('Biannual renewal'), 6);
  assert.equal(renewalIntervalMonths('Twice a year'), 6);
});

test('renewalIntervalMonths: two-year cycles map to 24, and a shorter period in the same text wins', () => {
  assert.equal(renewalIntervalMonths('Every two years'), 24);
  assert.equal(renewalIntervalMonths('Every 2 years'), 24);
  assert.equal(renewalIntervalMonths(PROGRAM_BY_ID.get('pge-iqbd')?.renewal_cycle), 24);
  // OHP: two years now, but once a year or every six months from late 2027
  assert.equal(renewalIntervalMonths(PROGRAM_BY_ID.get('ohp')?.renewal_cycle), 12);
  // https://ch461rules.odhs.oregon.gov/rules/461-115-0450.pdf: 12 months, or 24 for some older or disabled adults
  assert.equal(renewalIntervalMonths(PROGRAM_BY_ID.get('snap')?.renewal_cycle), 12);
});

test('renewalIntervalMonths: "every 12 months" and "each summer" map to 12', () => {
  assert.equal(renewalIntervalMonths('Every 12 months'), 12);
  assert.equal(renewalIntervalMonths('Each summer'), 12);
});

test('renewalIntervalMonths: no cycle gives no interval', () => {
  assert.equal(renewalIntervalMonths(undefined), null);
});

test('renewalIntervalMonths: text with no period gives no interval', () => {
  assert.equal(renewalIntervalMonths('Upon re-application'), null);
});

test('renewalIntervalMonths: WIC is reminded at its shortest check, 6 months', () => {
  // https://www.oregon.gov/oha/PH/HEALTHYPEOPLEFAMILIES/WIC/Documents/wic-coord/myth-busters-partners.pdf:
  // infants and children "at 12 and 18 months, then once a year"
  assert.equal(renewalIntervalMonths(PROGRAM_BY_ID.get('wic')?.renewal_cycle), 6);
});

test('renewalIntervalMonths: text that says no renewal is needed gives no interval, even when it names a year', () => {
  for (const id of ['multco-preschool-for-all', 'veterans-prop-tax-exempt', 'pdx-garbage-discount']) {
    const cycle = PROGRAM_BY_ID.get(id)?.renewal_cycle;
    assert.ok(cycle, id);
    assert.equal(renewalIntervalMonths(cycle), null, id);
  }
});

test('every other program with a renewal cycle states a period', () => {
  const noPeriod = [...PROGRAM_BY_ID.values()]
    .filter((p) => p.renewal_cycle && renewalIntervalMonths(p.renewal_cycle) === null)
    .map((p) => p.id)
    .sort();
  assert.deepEqual(noPeriod, ['multco-preschool-for-all', 'pdx-garbage-discount', 'veterans-prop-tax-exempt']);
});

// ──── nextRenewalDate ────

test('nextRenewalDate: adds the renewal interval to the given date', () => {
  const from = new Date(Date.UTC(2026, 0, 15));
  assert.equal(nextRenewalDate({ renewal_cycle: 'Annual' }, from)?.toISOString(), '2027-01-15T00:00:00.000Z');
  assert.equal(nextRenewalDate({ renewal_cycle: 'Quarterly' }, from)?.toISOString(), '2026-04-15T00:00:00.000Z');
  assert.equal(nextRenewalDate({ renewal_cycle: 'Monthly' }, from)?.toISOString(), '2026-02-15T00:00:00.000Z');
});

test('nextRenewalDate: no date when the cycle is missing', () => {
  const from = new Date(Date.UTC(2026, 5, 1));
  assert.equal(nextRenewalDate({}, from), null);
});

test('nextRenewalDate: does not mutate the input date', () => {
  const from = new Date(Date.UTC(2026, 0, 15));
  nextRenewalDate({ renewal_cycle: 'Annual' }, from);
  assert.equal(from.toISOString(), '2026-01-15T00:00:00.000Z');
});

// ──── buildIcsCalendar ────

const makeEntry = (overMatch: Partial<MatchResult> = {}, overProgram: Partial<Program> = {}): CalendarEntry => ({
  match: {
    program_id: 'snap',
    eligible: true,
    confidence: 'high',
    estimated_annual_value: 1800,
    reasoning: 'Household of 3 below 130% FPL',
    next_steps: ['Apply at OregonFoodBankPortal.gov'],
    required_documents: ['ID', 'Proof of income'],
    ...overMatch,
  },
  program: {
    id: 'snap',
    name: 'SNAP Food Benefits',
    short_name: 'SNAP',
    category: 'food',
    jurisdiction: 'oregon',
    hidden_gem: false,
    urgency: 'standard',
    description: 'Federal food assistance program',
    estimated_annual_value: { min: 1000, max: 3600, median: 2200 },
    eligibility: { income_max_pct_fpl: 130 },
    application_url: 'https://www.oregon.gov/dhs/ASSISTANCE/FOOD-BENEFITS/Pages/index.aspx',
    application_method: 'online',
    documents_required: ['ID', 'Proof of income'],
    processing_time: '30 days',
    renewal_cycle: 'Annual recertification',
    contact_phone: '503-555-0100',
    contact_org: 'Oregon DHS',
    ...overProgram,
  },
});

test('buildIcsCalendar: emits a valid VCALENDAR wrapper', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /END:VCALENDAR/);
  assert.match(ics, /VERSION:2\.0/);
  assert.match(ics, /CALSCALE:GREGORIAN/);
});

test('buildIcsCalendar: emits a VEVENT for each entry', () => {
  const ics = buildIcsCalendar([makeEntry(), makeEntry({ program_id: 'wic' }, { id: 'wic', name: 'WIC' })]);
  const beginCount = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
  const endCount = (ics.match(/END:VEVENT/g) ?? []).length;
  assert.equal(beginCount, 2);
  assert.equal(endCount, 2);
});

test('a program with no renewal cycle gets no reminder', () => {
  const entries = [makeEntry(), makeEntry({}, { id: 'trimet', name: 'TriMet', renewal_cycle: undefined })];
  const from = new Date(Date.UTC(2026, 11, 29));
  assert.deepEqual(withRenewalDates(entries, from), [
    { ...entries[0], renewalDate: new Date(Date.UTC(2027, 11, 29)) },
  ]);
  const ics = buildIcsCalendar(entries);
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 1);
  assert.doesNotMatch(ics, /TriMet/);
});

test('Preschool for All gets no reminder, because enrolled children are reenrolled automatically', () => {
  const program = PROGRAM_BY_ID.get('multco-preschool-for-all');
  assert.ok(program);
  const entry = makeEntry({ program_id: program.id }, program);
  assert.deepEqual(withRenewalDates([entry], new Date(Date.UTC(2026, 11, 29))), []);
  assert.doesNotMatch(buildIcsCalendar([entry]), /BEGIN:VEVENT/);
});

test('buildIcsCalendar: VEVENT contains DTSTART, SUMMARY, DTSTAMP, UID', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.match(ics, /DTSTART;VALUE=DATE:/);
  assert.match(ics, /SUMMARY:/);
  assert.match(ics, /DTSTAMP:/);
  assert.match(ics, /UID:/);
});

test('buildIcsCalendar: SUMMARY includes program name', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.match(ics, /SUMMARY:Renew: SNAP Food Benefits/);
});

test('buildIcsCalendar: DTSTART is a future date for annual renewal', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  const match = ics.match(/DTSTART;VALUE=DATE:(\d{8})/);
  assert.ok(match, 'DTSTART line should exist');
  const dateStr = match![1];
  const year = parseInt(dateStr.slice(0, 4), 10);
  const month = parseInt(dateStr.slice(4, 6), 10);
  const day = parseInt(dateStr.slice(6, 8), 10);
  const dtstart = new Date(Date.UTC(year, month - 1, day));
  // For an annual renewal cycle, the start date should be ~12 months from now
  const now = new Date();
  assert.ok(dtstart > now, 'DTSTART should be in the future');
});

test('buildIcsCalendar: includes VALARM reminder block', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /TRIGGER:-P14D/);
  assert.match(ics, /END:VALARM/);
});

test('buildIcsCalendar: empty entries produces VCALENDAR with no VEVENT', () => {
  const ics = buildIcsCalendar([]);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /END:VCALENDAR/);
  assert.ok(!(ics.includes('BEGIN:VEVENT')), 'Should have no VEVENTs for empty input');
});

test('buildIcsCalendar: uses \r\n line endings (RFC 5545)', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.ok(ics.includes('\r\n'), 'ICS output must use CRLF line endings per RFC 5545');
});

test('buildIcsCalendar: URL property included when program has application_url', () => {
  const ics = buildIcsCalendar([makeEntry()]);
  assert.match(ics, /URL:https:\/\/www\.oregon\.gov/);
});

// Undo RFC 5545 line folding so assertions don't depend on where lines wrap.
const unfold = (ics: string) => ics.replace(/\r\n /g, '');

test('buildIcsCalendar: DESCRIPTION shows the estimate for an estimated match', () => {
  const ics = unfold(buildIcsCalendar([makeEntry()]));
  // RFC 5545 escapes commas in TEXT values.
  assert.ok(ics.includes('Estimated value: $1\\,800/year'));
});

test('buildIcsCalendar: DESCRIPTION says "Ask the program" for an unestimated match, never $0', () => {
  const ics = unfold(buildIcsCalendar([makeEntry({ estimated_annual_value: 0 })]));
  assert.ok(ics.includes('Estimated value: Ask the program'));
  assert.ok(!ics.includes('$0'));
});
