import { z } from 'zod';
import type { IntakeData } from '@/types/program';

const HOUSEHOLD_SIZE_ERROR = 'Include yourself and every child in this count';
const CHILD_AGE_ERROR = 'Enter an age from 0 to 17 for each child';
const INCOME_ERROR = 'Enter a yearly income from $0 to $500,000';
const RENT_INCREASE_ERROR = 'Enter a percentage from 0 to 100';
const ZIP_ERROR = 'Enter a 5-digit ZIP code';

const ChildAge = z
  .number({ error: CHILD_AGE_ERROR })
  .int(CHILD_AGE_ERROR)
  .min(0, CHILD_AGE_ERROR)
  .max(17, CHILD_AGE_ERROR);

const IntakeFields = z.object({
  household_size: z.number().int().min(1).max(12),
  num_children: z.number().int().min(0).max(10),
  children_ages: z.array(ChildAge),
  annual_income: z.number().min(0, INCOME_ERROR).max(500000, INCOME_ERROR),
  zip_code: z.string().regex(/^\d{5}$/, ZIP_ERROR),
  housing_status: z.enum(['rent', 'own', 'unhoused', 'staying_with_others']),
  recent_rent_increase_pct: z.number().min(0, RENT_INCREASE_ERROR).max(100, RENT_INCREASE_ERROR).optional(),
  received_eviction_notice: z.boolean().optional(),
  has_disability: z.boolean(),
  is_veteran: z.boolean(),
  is_pregnant: z.boolean(),
  has_senior_in_household: z.boolean(),
  primary_language: z.enum(['en', 'es', 'vi', 'ru', 'zh', 'so', 'ar']),
  employment_status: z.enum([
    'employed_ft',
    'employed_pt',
    'self_employed',
    'unemployed',
    'retired',
    'disabled',
  ]),
  citizenship: z.enum(['citizen', 'lpr', 'other', 'prefer_not_say']),
});

const HouseholdCounts = IntakeFields.pick({ household_size: true, num_children: true });

/**
 * The household count includes the person answering and every child. Income
 * limits depend on it, so a count that leaves the children out is rejected.
 */
export const IntakeSchema = IntakeFields.refine(
  ({ household_size, num_children }) => household_size > num_children,
  {
    path: ['household_size'],
    error: HOUSEHOLD_SIZE_ERROR,
    // By default a blank child age would skip this check. Both counts being
    // valid is all it needs.
    when: ({ value }) => HouseholdCounts.safeParse(value).success,
  }
);

// Compile-time guard: the schema and the IntakeData interface must describe
// the same shape. If either side changes alone, this assignment fails to typecheck.
type MutuallyAssignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const intakeSchemaMatchesIntakeData: MutuallyAssignable<z.infer<typeof IntakeSchema>, IntakeData> = true;
void intakeSchemaMatchesIntakeData;

/**
 * Fits the ages list to the number of children. An age not entered yet is NaN,
 * which the schema rejects, so a blank age is never read as a newborn.
 */
export function alignChildrenAges(ages: readonly number[], count: number): number[] {
  return Array.from({ length: count }, (_, i) => ages[i] ?? Number.NaN);
}

// JSON stores a blank (NaN) age as null, so restore ages one at a time.
function restoreChildAge(age: unknown): number {
  const parsed = ChildAge.safeParse(age);
  return parsed.success ? parsed.data : Number.NaN;
}

type IntakeKey = keyof typeof IntakeSchema.shape;

// Validates a stored intake one field at a time. A field that is missing or
// fails its own schema takes the fallback value; valid fields are kept.
// Children's ages are checked one by one, so one blank age keeps the others.
export function parseStoredIntakeFields(stored: unknown, fallback: IntakeData): IntakeData {
  if (typeof stored !== 'object' || stored === null) return fallback;
  const record = stored as Record<string, unknown>;
  const keys = Object.keys(IntakeSchema.shape) as IntakeKey[];
  return keys.reduce<IntakeData>((seeded, key) => {
    const value = record[key];
    if (value === undefined) return seeded;
    if (key === 'children_ages' && Array.isArray(value)) {
      return { ...seeded, children_ages: value.map(restoreChildAge) };
    }
    const parsed = IntakeSchema.shape[key].safeParse(value);
    return parsed.success ? { ...seeded, [key]: parsed.data } : seeded;
  }, fallback);
}
