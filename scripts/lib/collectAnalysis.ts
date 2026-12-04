import {
  analyzeEligibilityStream,
  type AnalysisOptions,
  type RequestUsage,
} from '../../lib/claudeBrowser';
import type { AnalysisOutput, IntakeData } from '../../types/program';

/** Tokens across every API request one analysis made, retries included. */
export interface UsageTotals extends RequestUsage {
  requests: number;
}

export function sumUsage(usages: RequestUsage[]): UsageTotals {
  return usages.reduce<UsageTotals>(
    (total, usage) => ({
      requests: total.requests + 1,
      inputTokens: total.inputTokens + usage.inputTokens,
      cacheWriteTokens: total.cacheWriteTokens + usage.cacheWriteTokens,
      cacheReadTokens: total.cacheReadTokens + usage.cacheReadTokens,
      outputTokens: total.outputTokens + usage.outputTokens,
    }),
    { requests: 0, inputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, outputTokens: 0 },
  );
}

/**
 * Drains one analyzeEligibilityStream run and returns the final analysis. Uses
 * the production model and effort unless `options` overrides them. Calls
 * `onProgress` for each streamed program id. Throws on an error event or when
 * no complete event arrives; callers add their own label to the message.
 */
export async function collectAnalysis(
  apiKey: string,
  intake: IntakeData,
  onProgress?: (programId: string) => void,
  options?: AnalysisOptions,
): Promise<AnalysisOutput> {
  let output: AnalysisOutput | null = null;
  let errorMessage: string | null = null;

  for await (const event of analyzeEligibilityStream(apiKey, intake, options)) {
    if (event.type === 'progress') {
      onProgress?.(event.programId);
    } else if (event.type === 'complete') {
      output = event.output;
    } else if (event.type === 'error') {
      errorMessage = event.message;
    }
  }

  if (errorMessage) throw new Error(errorMessage);
  if (!output) throw new Error('no complete event received');
  return output;
}
