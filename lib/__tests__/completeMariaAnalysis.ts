import { readFileSync } from 'node:fs';
import { PROGRAMS } from '../programs.js';
import type { AnalysisOutput, MatchResult } from '../../types/program.js';

const BAKED_MARIA = JSON.parse(
  readFileSync(new URL('../../data/scenarios/maria.json', import.meta.url), 'utf8'),
) as AnalysisOutput;

const placeholderMatch = (programId: string): MatchResult => ({
  program_id: programId,
  eligible: false,
  confidence: 'high',
  estimated_annual_value: 0,
  reasoning: 'Not in the baked fixture yet.',
  requirements: [{ key: 'residency', met: 'no', detail: 'Placeholder for a test.' }],
  next_steps: [],
  required_documents: [],
});

/**
 * María's baked analysis, completed with an ineligible match for any program
 * added since the last bake. Tests of the analysis client need an output that
 * covers every program; they must not start failing because a fixture is
 * waiting on a re-bake.
 */
export const COMPLETE_MARIA_ANALYSIS: AnalysisOutput = {
  ...BAKED_MARIA,
  matches: [
    ...BAKED_MARIA.matches,
    ...PROGRAMS.filter((p) => !BAKED_MARIA.matches.some((m) => m.program_id === p.id)).map(
      (p) => placeholderMatch(p.id),
    ),
  ],
};
