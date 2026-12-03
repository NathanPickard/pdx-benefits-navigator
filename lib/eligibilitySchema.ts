import { z } from 'zod';
import type { AnalysisOutput } from '@/types/program';

export const RequirementSchema = z.object({
  key: z.enum(['income', 'residency', 'citizenship', 'household', 'age', 'status', 'event', 'enrollment']),
  // Detail before met, for the same reason as the match field order below:
  // the model must work out the comparison before it commits to a verdict.
  detail: z.string(),
  met: z.enum(['yes', 'no', 'unknown']),
});

export const MatchSchema = z.object({
  // FIELD ORDER MATTERS: the model writes fields in this order and cannot go
  // back. Requirements and reasoning come before the verdict, so it works
  // through the rules before committing to eligible and a dollar value. With
  // the verdict first, Sonnet 5.5 at low effort contradicted its own
  // requirements and twice stopped after one or two programs (Dec 2026 eval).
  // That the old order caused this is a hypothesis; no eval has confirmed it.
  program_id: z.string(),
  // Required as the live structured-output contract — forces the model to emit
  // per-requirement breakdowns on every match. The TS type keeps requirements
  // optional for fixture compatibility; the schema's output is still assignable
  // to AnalysisOutput, so parseAnalysis returns it without a cast.
  requirements: z.array(RequirementSchema),
  reasoning: z.string(),
  eligible: z.boolean(),
  confidence: z.enum(['high', 'medium', 'low']),
  estimated_annual_value: z.number(),
  next_steps: z.array(z.string()),
  required_documents: z.array(z.string()),
  // nullable (model emits null when absent) + optional. NO .transform() here:
  // zodOutputFormat() throws "Transforms cannot be represented in JSON Schema",
  // which would break the structured-output stream. The TS type allows `| null`.
  application_deadline: z.string().nullable().optional(),
  urgency_note: z.string().nullable().optional(),
});

export const AnalysisOutputSchema = z.object({
  matches: z.array(MatchSchema),
  total_estimated_annual_value: z.number(),
  federal_only_value: z.number(),
  pdx_specific_value: z.number(),
  priority_application_order: z.array(z.string()),
  warnings: z.array(z.string()),
  // Present in AnalysisOutput type but omitted from current fixtures.
  caseworker_notes: z.string().optional(),
});

/**
 * Validate a parsed object as AnalysisOutput (throws ZodError on mismatch).
 * No cast: if the schema drifts from the TS type, this stops compiling.
 */
export function parseAnalysis(obj: unknown): AnalysisOutput {
  return AnalysisOutputSchema.parse(obj);
}
