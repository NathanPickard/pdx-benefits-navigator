import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignChildrenAges, IntakeSchema, parseStoredIntakeFields } from '../intakeSchema.js';
import { scenarios } from '../scenarios.js';

const FALLBACK = scenarios.maria;

test('IntakeSchema: every demo scenario intake passes', () => {
  for (const [slug, intake] of Object.entries(scenarios)) {
    const result = IntakeSchema.safeParse(intake);
    assert.ok(result.success, `${slug}: ${result.success ? '' : result.error.message}`);
  }
});

test('IntakeSchema: rejects a malformed ZIP code', () => {
  const result = IntakeSchema.safeParse({ ...FALLBACK, zip_code: '9720' });
  assert.equal(result.success, false);
});

test('parseStoredIntakeFields: keeps valid fields and resets only the bad one', () => {
  const stored = { ...scenarios.maria, household_size: 'four' };
  const seeded = parseStoredIntakeFields(stored, scenarios.james);
  assert.deepEqual(seeded, { ...scenarios.maria, household_size: scenarios.james.household_size });
});

test('parseStoredIntakeFields: a missing field takes the fallback value', () => {
  const stored: Record<string, unknown> = { ...scenarios.james };
  delete stored.received_eviction_notice;
  const seeded = parseStoredIntakeFields(stored, { ...scenarios.james, received_eviction_notice: true });
  assert.equal(seeded.received_eviction_notice, true);
});

test('parseStoredIntakeFields: falls back for every field when input is not an object', () => {
  assert.deepEqual(parseStoredIntakeFields('garbage', FALLBACK), FALLBACK);
  assert.deepEqual(parseStoredIntakeFields(null, FALLBACK), FALLBACK);
});

test('parseStoredIntakeFields: an out-of-range value falls back', () => {
  const seeded = parseStoredIntakeFields({ ...FALLBACK, primary_language: 'fr' }, scenarios.rose);
  assert.equal(seeded.primary_language, scenarios.rose.primary_language);
});

test('parseStoredIntakeFields: a blank age in a saved draft does not erase the other ages', () => {
  // Arrange: JSON has no NaN, so the blank age is stored as null.
  const draft = { ...FALLBACK, num_children: 3, children_ages: [5, Number.NaN, 11] };

  // Act
  const seeded = parseStoredIntakeFields(JSON.parse(JSON.stringify(draft)), scenarios.rose);

  // Assert
  assert.deepEqual(seeded.children_ages, [5, Number.NaN, 11]);
});

test('parseStoredIntakeFields: an invalid age comes back blank and the other ages are kept', () => {
  const seeded = parseStoredIntakeFields({ ...FALLBACK, children_ages: [20, 8, 'x'] }, scenarios.rose);
  assert.deepEqual(seeded.children_ages, [Number.NaN, 8, Number.NaN]);
});

function firstMessage(overrides: Record<string, unknown>): string | undefined {
  const result = IntakeSchema.safeParse({ ...FALLBACK, ...overrides });
  return result.success ? undefined : result.error.issues[0]?.message;
}

test('IntakeSchema: a child age over 17 says which ages are accepted', () => {
  assert.equal(firstMessage({ children_ages: [5, 20] }), 'Enter an age from 0 to 17 for each child');
});

test('IntakeSchema: a blank child age gets the same instruction', () => {
  assert.equal(firstMessage({ children_ages: [5, Number.NaN] }), 'Enter an age from 0 to 17 for each child');
});

test('IntakeSchema: a rent increase over 100 says which percentages are accepted', () => {
  assert.equal(firstMessage({ recent_rent_increase_pct: 150 }), 'Enter a percentage from 0 to 100');
});

test('IntakeSchema: an income over the limit says which incomes are accepted', () => {
  assert.equal(firstMessage({ annual_income: 600000 }), 'Enter a yearly income from $0 to $500,000');
});

test('IntakeSchema: a malformed ZIP code says what to enter', () => {
  assert.equal(firstMessage({ zip_code: '9720' }), 'Enter a 5-digit ZIP code');
});

const HOUSEHOLD_ERROR = 'Include yourself and every child in this count';

test('IntakeSchema: a household with no room for its children says who to count', () => {
  const result = IntakeSchema.safeParse({ ...FALLBACK, household_size: 2, num_children: 2 });
  assert.ok(!result.success);
  assert.deepEqual(
    result.error.issues.map(({ path, message }) => ({ path, message })),
    [{ path: ['household_size'], message: HOUSEHOLD_ERROR }],
  );
});

test('IntakeSchema: one adult and their children is a valid household', () => {
  const result = IntakeSchema.safeParse({ ...FALLBACK, household_size: 3, num_children: 2 });
  assert.ok(result.success);
});

test('IntakeSchema: a blank child age does not hide the household error', () => {
  const result = IntakeSchema.safeParse({
    ...FALLBACK,
    household_size: 1,
    num_children: 1,
    children_ages: [Number.NaN],
  });
  assert.ok(!result.success);
  assert.ok(result.error.issues.some(({ message }) => message === HOUSEHOLD_ERROR));
});

test('alignChildrenAges: new children start blank, not at age 0', () => {
  const ages = alignChildrenAges([5], 3);
  assert.equal(ages.length, 3);
  assert.equal(ages[0], 5);
  assert.ok(Number.isNaN(ages[1]) && Number.isNaN(ages[2]));
});

test('alignChildrenAges: drops ages past the number of children', () => {
  assert.deepEqual(alignChildrenAges([5, 8, 11], 1), [5]);
});
