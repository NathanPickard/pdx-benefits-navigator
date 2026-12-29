import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_LABEL,
  BLANK_LOG_ROWS,
  DEFAULT_REQUIRED_HOURS,
  ROOMY_ROW_LIMIT,
  buildHoursLog,
} from '../documents/hoursLog.js';
import { DOCUMENT_FOOTER, documentToText } from '../documents/text.js';
import type { Block, DocumentModel, Field, HoursLogInput, HoursLogRow } from '../documents/types.js';

const person = { name: 'Maria Lopez', dateOfBirth: '1988-03-05', caseNumber: 'AB123456' };
const MARCH = { year: 2027, month: 3 };

const row = (over: Partial<HoursLogRow> = {}): HoursLogRow => ({
  date: '2027-03-01',
  activity: 'work',
  where: 'New Seasons Market',
  hours: 8,
  contact: 'Sam Lee (503) 555-0177',
  ...over,
});

const input = (over: Partial<HoursLogInput> = {}): HoursLogInput => ({ person, month: MARCH, ...over });

function blocksOf<T extends Block['type']>(model: DocumentModel, type: T) {
  const flat = model.blocks.flatMap((b) => (b.type === 'columns' ? [...b.left, ...b.right] : [b]));
  return flat.filter((b): b is Extract<Block, { type: T }> => b.type === type);
}

const table = (model: DocumentModel) => blocksOf(model, 'table')[0];

function field(model: DocumentModel, label: string): Field | undefined {
  return blocksOf(model, 'fields')
    .flatMap((b) => b.fields)
    .find((f) => f.label === label);
}

// ──── pre-filled log ────

test('hours log: titles the chosen month and names the file after it', () => {
  const model = buildHoursLog(input({ rows: [row()], programs: ['ohp', 'snap'] }));
  assert.equal(model.kind, 'hours-log');
  assert.deepEqual(model.blocks[0], {
    type: 'title',
    text: 'My hours for March 2027',
    sub: 'Work rule hours log for OHP and SNAP',
  });
  assert.equal(model.title, 'Hours log for March 2027');
  assert.equal(model.fileName, 'hours-log-2027-03.pdf');
  assert.equal(model.footer, DOCUMENT_FOOTER);
});

test('hours log: has a column for date, activity, place, hours, running total and contact', () => {
  const { columns } = table(buildHoursLog(input({ rows: [row()] })));
  assert.deepEqual(
    columns.map((c) => c.label),
    ['Date', 'What I did', 'Where', 'Hours', 'Total so far', 'Who can confirm']
  );
  assert.equal(columns.reduce((sum, c) => sum + c.width, 0), 100);
});

test('hours log: sorts rows by date and keeps a running total', () => {
  const model = buildHoursLog(
    input({
      rows: [
        row({ date: '2027-03-15', activity: 'school', where: 'PCC', hours: 3.5, contact: undefined }),
        row({ date: '2027-03-02', activity: 'community_service', where: 'Oregon Food Bank', hours: 4 }),
        row({ date: '2027-03-01' }),
      ],
    })
  );
  assert.deepEqual(table(model).rows, [
    ['Mon, Mar 1', 'Work', 'New Seasons Market', '8', '8', 'Sam Lee (503) 555-0177'],
    ['Tue, Mar 2', 'Community service', 'Oregon Food Bank', '4', '12', 'Sam Lee (503) 555-0177'],
    ['Mon, Mar 15', 'School', 'PCC', '3.5', '15.5', ''],
  ]);
  assert.deepEqual(field(model, 'Total hours this month'), {
    label: 'Total hours this month',
    value: '15.5',
    after: `of ${DEFAULT_REQUIRED_HOURS}`,
  });
});

test('hours log: labels the four kinds of activity', () => {
  assert.deepEqual(ACTIVITY_LABEL, {
    work: 'Work',
    school: 'School',
    community_service: 'Community service',
    work_program: 'Work program',
  });
});

test('hours log: fractional hours add up exactly', () => {
  const rows = [row({ hours: 0.1 }), row({ date: '2027-03-02', hours: 0.2 }), row({ date: '2027-03-03', hours: 7.25 })];
  const model = buildHoursLog(input({ rows }));
  assert.deepEqual(table(model).rows.map((r) => r[4]), ['0.1', '0.3', '7.55']);
  assert.equal(field(model, 'Total hours this month')?.value, '7.55');
});

test('hours log: 31 daily rows are all kept and switch the table to compact rows', () => {
  const rows = Array.from({ length: 31 }, (_, i) => row({ date: `2027-03-${String(i + 1).padStart(2, '0')}`, hours: 3 }));
  const model = buildHoursLog(input({ rows }));
  assert.equal(table(model).rows.length, 31);
  assert.equal(table(model).density, 'compact');
  assert.equal(table(model).rows[30][0], 'Wed, Mar 31');
  assert.equal(field(model, 'Total hours this month')?.value, '93');
  assert.equal(table(buildHoursLog(input({ rows: rows.slice(0, ROOMY_ROW_LIMIT) }))).density, 'roomy');
});

test('hours log: rows outside the month or without real hours are left out and reported', () => {
  const model = buildHoursLog(
    input({
      rows: [
        row({ hours: 5 }),
        row({ date: '2027-04-01', hours: 9 }),
        row({ date: '2027-02-28', hours: 9 }),
        row({ date: 'yesterday', hours: 9 }),
        row({ date: '2027-03-05', hours: 0 }),
        row({ date: '2027-03-06', hours: Number.NaN }),
        row({ date: '2027-03-07', hours: 25 }),
      ],
    })
  );
  assert.equal(table(model).rows.length, 1);
  assert.equal(field(model, 'Total hours this month')?.value, '5');
  assert.deepEqual(model.notices, [
    {
      code: 'rows-left-out',
      message: '6 rows were left out of the log. Each row needs a date in March 2027 and hours between 0 and 24.',
    },
  ]);
});

test('hours log: February 29 counts in a leap year', () => {
  const model = buildHoursLog(input({ month: { year: 2028, month: 2 }, rows: [row({ date: '2028-02-29' })] }));
  assert.equal(table(model).rows[0][0], 'Tue, Feb 29');
  assert.deepEqual(model.notices, []);
});

test('hours log: the hours target can be changed by the caller', () => {
  const model = buildHoursLog(input({ rows: [row()], requiredHours: 20 }));
  assert.equal(field(model, 'Total hours this month')?.after, 'of 20');
  assert.match(documentToText(model), /The work rule asks for 20 hours a month/);
});

test('hours log: prints monthly pay before taxes, and the pay target only when given', () => {
  const withPay = buildHoursLog(input({ rows: [row()], monthlyPay: 1240.5, payTarget: 580 }));
  assert.deepEqual(field(withPay, 'My pay this month before taxes'), {
    label: 'My pay this month before taxes',
    value: '$1,240.50',
    after: '(the rule can also be met with pay of at least $580 a month)',
  });
  const noTarget = buildHoursLog(input({ rows: [row()], monthlyPay: 610 }));
  assert.deepEqual(field(noTarget, 'My pay this month before taxes'), {
    label: 'My pay this month before taxes',
    value: '$610',
  });
  assert.equal(field(buildHoursLog(input({ rows: [row()] })), 'My pay this month before taxes')?.value, '');
});

test('hours log: says what proof to keep and has a signature line', () => {
  const model = buildHoursLog(input({ rows: [row()] }));
  const text = documentToText(model);
  assert.match(text, /Proof to keep with this log: pay stubs, a work or class schedule, or a letter from the organization\./);
  assert.match(text, /What I wrote here is true\./);
  assert.deepEqual(blocksOf(model, 'signature'), [{ type: 'signature', printedName: 'Maria Lopez' }]);
});

test('hours log: reports hours and never says the rule was met', () => {
  const rows = Array.from({ length: 12 }, (_, i) => row({ date: `2027-03-${String(i + 1).padStart(2, '0')}` }));
  const text = documentToText(buildHoursLog(input({ rows })));
  assert.match(text, /Total hours this month: 96 of 80/);
  assert.doesNotMatch(text, /\bI (have )?(met|meet|passed|qualify)\b/i);
});

// ──── blank form ────

test('hours log: without rows it is a blank form to fill in by hand', () => {
  for (const rows of [undefined, []]) {
    const model = buildHoursLog({ person: { name: '' }, month: MARCH, rows });
    const t = table(model);
    assert.equal(t.rows.length, BLANK_LOG_ROWS);
    assert.ok(t.rows.every((r) => r.length === t.columns.length && r.every((cell) => cell === '')));
    assert.equal(t.density, 'roomy');
    assert.equal(t.columns[1].hint, 'Work, school, community service or work program');
    assert.equal(field(model, 'Name')?.value, '');
    assert.deepEqual(field(model, 'Total hours this month'), {
      label: 'Total hours this month',
      value: '',
      after: 'of 80',
    });
    assert.equal(field(model, 'My pay this month before taxes')?.value, '');
    assert.equal(model.blocks[0].type === 'title' && model.blocks[0].sub, 'Work rule hours log');
    assert.deepEqual(model.notices, []);
  }
});

test('hours log: school is named only where school hours count', () => {
  const text = (schoolHours?: HoursLogInput['schoolHours']) => documentToText(buildHoursLog(input({ schoolHours })));

  assert.match(text(), /80 hours a month of work, school, community service or a work program\./);
  assert.equal(text('count'), text());
  assert.match(text('count_for_ohp_only'), /School hours count for OHP only\./);

  const without = buildHoursLog(input({ schoolHours: 'do_not_count' }));
  assert.match(documentToText(without), /80 hours a month of work, community service or a work program\./);
  assert.equal(table(without).columns[1].hint, 'Work, community service or work program');
  assert.match(documentToText(without), /Proof to keep with this log: pay stubs, a work schedule, or a letter/);
  assert.doesNotMatch(documentToText(without), /school|class/i);
});

test('hours log: a log whose rows were all left out falls back to the blank form', () => {
  const model = buildHoursLog(input({ rows: [row({ date: '2027-04-01' })] }));
  assert.equal(table(model).rows.length, BLANK_LOG_ROWS);
  assert.equal(field(model, 'Total hours this month')?.value, '');
  assert.equal(model.notices[0].code, 'rows-left-out');
  assert.match(model.notices[0].message, /^1 row was left out/);
});

// ──── input handling ────

test('hours log: rejects a month that is not a real month', () => {
  assert.throws(() => buildHoursLog(input({ month: { year: 2027, month: 13 } })), RangeError);
  assert.throws(() => buildHoursLog(input({ month: { year: 2027, month: 0 } })), RangeError);
  assert.throws(() => buildHoursLog(input({ month: { year: 2027.5, month: 3 } })), RangeError);
});

test('hours log: long place and contact text is kept whole for the page to wrap', () => {
  const where = 'Portland Community College Southeast Campus, Adult Basic Skills and GED Preparation Program';
  const contact = 'Alexandria Montgomery-Whitfield, supervisor.name@a-very-long-organization-name.example.org';
  const model = buildHoursLog(input({ rows: [row({ where, contact })] }));
  assert.equal(table(model).rows[0][2], where);
  assert.equal(table(model).rows[0][5], contact);
});

test('hours log: a place the page cannot print is left blank and reported', () => {
  const model = buildHoursLog(input({ rows: [row({ where: '市场' })] }));
  assert.equal(table(model).rows[0][2], '');
  assert.equal(table(model).rows[0][3], '8');
  assert.equal(model.notices[0].code, 'left-blank');
  assert.match(model.notices[0].message, /the place for Mon, Mar 1/);
});

test('hours log: is deterministic and does not change or reorder its input', () => {
  const rows = [row({ date: '2027-03-09' }), row({ date: '2027-03-02' })];
  const given = input({ rows });
  const snapshot = structuredClone(given);
  const first = buildHoursLog(given);
  assert.deepEqual(given, snapshot);
  assert.deepEqual(buildHoursLog(given), first);
});
