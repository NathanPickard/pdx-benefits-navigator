/**
 * Browser-side Anthropic client. Calls the Claude API directly from the user's
 * browser using a key they provide via the ApiKeyControl. The user's key never
 * touches our server.
 *
 * `dangerouslyAllowBrowser: true` is safe here because the key belongs to the
 * end user (bring-your-own-key), not to us. They are choosing to expose their
 * own key to their own session.
 */

import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

import {
  ELIGIBILITY_EFFORT,
  ELIGIBILITY_MODEL,
  ELIGIBILITY_SYSTEM_PROMPT,
  TRANSLATION_MODEL,
  deriveEligibility,
  assertAllProgramsCovered,
  assertConsistency,
  parseJsonObject,
  recomputeTotals,
  type Effort,
} from './eligibility';
import { AnalysisOutputSchema, parseAnalysis } from './eligibilitySchema';
import { todayInPortland } from './today';
import type { AnalysisOutput, IntakeData } from '@/types/program';

function makeClient(apiKey: string): Anthropic {
  return new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  });
}

/**
 * What the user can do about a failed analysis:
 * - `retry`: the same request may work next time (rate limit, server or
 *   network error, refusal, incomplete result).
 * - `fix-key`: the key was rejected. Saving a new key starts the analysis again.
 * - `edit-answers`: the request itself was rejected, so sending it again fails
 *   the same way.
 */
export type AnalysisErrorRecovery = 'retry' | 'fix-key' | 'edit-answers';

export type AnalyzeStreamEvent =
  | { type: 'progress'; programId: string }
  | { type: 'complete'; output: AnalysisOutput }
  | { type: 'error'; message: string; recovery: AnalysisErrorRecovery };

type AnalyzeErrorEvent = Extract<AnalyzeStreamEvent, { type: 'error' }>;

/** Tokens billed for one API request. */
export interface RequestUsage {
  inputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
}

/** Settings for one analysis. The defaults are what production uses. */
export interface AnalysisOptions {
  model?: string;
  effort?: Effort;
  /** The date the analysis is for, as YYYY-MM-DD. Defaults to today in Portland. */
  today?: string;
  /**
   * Called once per API request that started streaming, including ones that
   * failed or were retried. A callback rather than a stream event, so the UI
   * never sees it.
   */
  onRequestUsage?: (usage: RequestUsage) => void;
}

/** Output cap for streamed requests. Thinking counts toward it. Both models allow up to 128K. */
const MAX_OUTPUT_TOKENS = 64000;

/** Shown when a translation still ran past the output cap. */
const TRANSLATION_TRUNCATED_MESSAGE =
  'The translation was cut off before it finished. Please try again.';

/** Shown when the model's safety system declines the analysis. */
const ANALYSIS_REFUSED_MESSAGE =
  'Claude declined to analyze these answers. This is not a decision about your eligibility. Please try again, or ask a caseworker for help.';

/** Shown when the model's safety system declines a translation. */
const TRANSLATION_REFUSED_MESSAGE =
  'Claude declined to translate these results. You can still read them in English.';

/** The model declined the request. Not retried: the user would pay again for a likely repeat. */
class RefusalError extends Error {}

/** One initial attempt plus one retry on truncation, an incomplete result, parse or server failure. */
const MAX_ATTEMPTS = 2;

/**
 * Shown when every attempt was truncated, left programs out or was otherwise unusable. A
 * parse or pipeline failure on the final attempt also lands here.
 */
const TRUNCATED_MESSAGE = 'The analysis came back incomplete — please try again.';

/**
 * Client errors (status < 500: bad key, rate limit, bad request) fail the same
 * way on a retry. Server errors and mid-stream errors (no status) may not.
 */
function isNonRetryableApiError(
  err: unknown
): err is InstanceType<typeof Anthropic.APIError> & { status: number } {
  return err instanceof Anthropic.APIError && typeof err.status === 'number' && err.status < 500;
}

/**
 * Reject an analysis that does not cover every program (the caller retries),
 * then derive eligibility, check consistency and recompute dollar totals.
 */
function finalize(parsed: AnalysisOutput): AnalysisOutput {
  assertAllProgramsCovered(parsed);
  const derived = deriveEligibility(parsed);
  assertConsistency(derived);
  return recomputeTotals(derived);
}

/**
 * The user message for one analysis. The date goes here, not in the system
 * prompt, so the cached prompt stays the same from day to day.
 */
export function buildAnalysisMessage(intake: IntakeData, today: string): string {
  return `Today's date: ${today}\n\nAnalyze eligibility for this Portland resident:\n\n${JSON.stringify(intake, null, 2)}`;
}

interface StreamAttemptResult {
  parsed: AnalysisOutput;
  stopReason: string | null;
}

function toRequestUsage(usage: Anthropic.Usage): RequestUsage {
  return {
    inputTokens: usage.input_tokens,
    cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
    outputTokens: usage.output_tokens,
  };
}

/**
 * Run one stream attempt. Yields a progress event as soon as each new
 * program_id appears in the streamed text, then returns { parsed, stopReason }.
 * The retry attempt shares the same seenIds set, so no program_id is emitted
 * twice across attempts.
 */
async function* runStreamAttempt(
  anthropic: Anthropic,
  intake: IntakeData,
  {
    model = ELIGIBILITY_MODEL,
    effort = ELIGIBILITY_EFFORT,
    today = todayInPortland(),
    onRequestUsage,
  }: AnalysisOptions,
  seenIds: Set<string>
): AsyncGenerator<AnalyzeStreamEvent, StreamAttemptResult> {
  const stream = anthropic.messages.stream({
    model,
    // On Sonnet 4.6 the full 24-program analysis ran ~8-12K output tokens. 64K
    // leaves room for Sonnet 5.5's higher token counts and its thinking.
    // NOTE: adaptive thinking was tried and removed on Sonnet 4.6: it took
    // several minutes with no accuracy gain. Sonnet 5.5 thinks by default and
    // rejects `thinking: disabled`, so ELIGIBILITY_EFFORT keeps thinking short.
    max_tokens: MAX_OUTPUT_TOKENS,
    system: [
      {
        type: 'text',
        text: ELIGIBILITY_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: buildAnalysisMessage(intake, today),
      },
    ],
    output_config: {
      format: zodOutputFormat(AnalysisOutputSchema),
      ...(effort ? { effort } : {}),
    },
  });

  const programIdRegex = /"program_id"\s*:\s*"([^"]+)"/g;
  let buffer = '';
  let usage = null as RequestUsage | null;

  try {
    for await (const event of stream) {
      if (event.type === 'message_start') {
        usage = toRequestUsage(event.message.usage);
      } else if (event.type === 'message_delta') {
        // Output tokens are cumulative; the input counts came with message_start.
        if (usage) usage = { ...usage, outputTokens: event.usage.output_tokens };
        // Check here, not on the final message: the SDK parses the output when
        // the message stops, and a refusal's partial JSON makes that throw.
        if (event.delta.stop_reason === 'refusal') {
          throw new RefusalError(ANALYSIS_REFUSED_MESSAGE);
        }
      } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        buffer += event.delta.text;
        programIdRegex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = programIdRegex.exec(buffer)) !== null) {
          const id = match[1];
          if (!seenIds.has(id)) {
            seenIds.add(id);
            yield { type: 'progress', programId: id };
          }
        }
      }
    }
  } finally {
    if (usage) onRequestUsage?.(usage);
  }

  const finalMessage = await stream.finalMessage();
  const stopReason = finalMessage.stop_reason;

  // parsed_output comes from the structured-output schema; fall back to
  // parsing the buffered JSON text if the SDK didn't populate it (rare).
  const parsed: AnalysisOutput =
    finalMessage.parsed_output ?? parseAnalysis(JSON.parse(buffer));

  return { parsed, stopReason };
}

export async function* analyzeEligibilityStream(
  apiKey: string,
  intake: IntakeData,
  /**
   * Defaults to ELIGIBILITY_MODEL and ELIGIBILITY_EFFORT, which the runtime
   * BYOK path and the demo bake share so baked fixtures match live results.
   * Only the eval overrides them.
   */
  options: AnalysisOptions = {}
): AsyncGenerator<AnalyzeStreamEvent> {
  const anthropic = makeClient(apiKey);
  // Shared across attempts, so already-seen program ids aren't re-emitted.
  const seenIds = new Set<string>();

  try {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const isFinalAttempt = attempt === MAX_ATTEMPTS;
      let output: AnalysisOutput | null = null;
      try {
        const { parsed, stopReason } = yield* runStreamAttempt(anthropic, intake, options, seenIds);
        // A truncated response leaves output null, so the loop retries.
        if (stopReason !== 'max_tokens') output = finalize(parsed);
      } catch (err) {
        // Refusals and client errors (bad key, rate limit, bad request) are
        // not retried. API errors on the final attempt go to the outer handler for
        // a specific message. Anything else (missing programs, parse or pipeline failure) retries,
        // and on the final attempt falls through to TRUNCATED_MESSAGE.
        if (err instanceof RefusalError || isNonRetryableApiError(err)) throw err;
        if (isFinalAttempt && err instanceof Anthropic.APIError) throw err;
      }
      if (output) {
        yield { type: 'complete', output };
        return;
      }
    }
    yield { type: 'error', message: TRUNCATED_MESSAGE, recovery: 'retry' };
  } catch (e) {
    yield toErrorEvent(e);
  }
}

/** Client errors the SDK itself treats as temporary: request timeout and conflict. */
const TRANSIENT_CLIENT_STATUSES: ReadonlySet<number> = new Set([408, 409]);

/** Where to paste a new key, for the messages that ask for one. */
const NEW_KEY_HINT =
  'Paste a working key with the API key button at the top of the page, and your analysis will start again.';

/**
 * The message and recovery for an analysis that failed with `e`. Client errors
 * other than a rate limit fail the same way on a retry, so they never offer one.
 */
function toErrorEvent(e: unknown): AnalyzeErrorEvent {
  if (e instanceof Anthropic.AuthenticationError) {
    return {
      type: 'error',
      message: `Your API key was rejected. ${NEW_KEY_HINT}`,
      recovery: 'fix-key',
    };
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return {
      type: 'error',
      message: `Anthropic did not allow this API key to run the analysis (error 403). ${NEW_KEY_HINT}`,
      recovery: 'fix-key',
    };
  }
  if (e instanceof Anthropic.RateLimitError) {
    return {
      type: 'error',
      message: 'Anthropic is rate-limiting this key. Wait a moment and try again.',
      recovery: 'retry',
    };
  }
  // Anthropic reports an empty balance as a 400; the same request works once
  // the user adds credits.
  if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) {
    return {
      type: 'error',
      message:
        'Your Anthropic account is out of credits. Add credits at console.anthropic.com, then try again.',
      recovery: 'retry',
    };
  }
  if (isNonRetryableApiError(e) && !TRANSIENT_CLIENT_STATUSES.has(e.status)) {
    return {
      type: 'error',
      message: `Anthropic rejected this request (error ${e.status}). Sending the same answers again would fail the same way.`,
      recovery: 'edit-answers',
    };
  }
  if (e instanceof Anthropic.APIError) {
    return {
      type: 'error',
      message: `Anthropic API error (${e.status ?? '?'}). Please try again.`,
      recovery: 'retry',
    };
  }
  return {
    type: 'error',
    message: e instanceof Error ? e.message : 'Unknown error calling Claude',
    recovery: 'retry',
  };
}

/** Where to paste a new key, for the translation messages that ask for one. */
const TRANSLATION_NEW_KEY_HINT =
  'Paste a working key with the API key button at the top of the page, then choose the language again.';

/**
 * The message for a translation that failed with `e`. Every message says how
 * to try again, and none shows the raw API response. The results stay on
 * screen in English, so there is no recovery screen to pick.
 */
export function describeTranslationError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) {
    return `Your API key was rejected, so the translation did not run. ${TRANSLATION_NEW_KEY_HINT}`;
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return `Anthropic did not allow this API key to translate (error 403). ${TRANSLATION_NEW_KEY_HINT}`;
  }
  if (e instanceof Anthropic.RateLimitError) {
    return 'Anthropic is rate-limiting this key. Wait a moment, then choose the language again.';
  }
  if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) {
    return 'Your Anthropic account is out of credits. Add credits at console.anthropic.com, then choose the language again.';
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return 'We could not reach Anthropic. Check your connection, then choose the language again.';
  }
  if (e instanceof Anthropic.APIError) {
    return `Anthropic could not translate your results (error ${e.status ?? 'unknown'}). Wait a moment, then choose the language again.`;
  }
  if (e instanceof RefusalError || (e instanceof Error && e.message === TRANSLATION_TRUNCATED_MESSAGE)) {
    return e.message;
  }
  return 'The translation came back unreadable. Choose the language again to retry.';
}

export async function translatePayload<T>(
  apiKey: string,
  payload: T,
  targetLanguage: 'es' | 'vi'
): Promise<T> {
  const anthropic = makeClient(apiKey);
  // Streamed so the request can use the full output allowance: a non-streamed
  // call had to cap at 16K tokens, which a Vietnamese translation of a large
  // analysis overflows.
  const response = await anthropic.messages.stream({
    model: TRANSLATION_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    messages: [
      {
        role: 'user',
        content: `Translate the human-readable STRING VALUES in this JSON to ${targetLanguage}. Keep all JSON keys, numbers, IDs (e.g. snake_case program_ids like "snap", "pdx-renter-relocation"), URLs, dates, placeholders in curly braces (e.g. {count}), and the object structure exactly as given. Do not translate proper-noun program names (SNAP, WIC, OHP, ERDC, LIHEAP, PCEF, ADVSD, SUN, PGE), but DO translate descriptive phrases. Return ONLY the translated JSON object — no markdown, no preamble, no trailing prose.\n\n${JSON.stringify(payload)}`,
      },
    ],
  }).finalMessage();

  if (response.stop_reason === 'refusal') {
    throw new RefusalError(TRANSLATION_REFUSED_MESSAGE);
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error(TRANSLATION_TRUNCATED_MESSAGE);
  }

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  // parseJsonObject is translation-only: used here to tolerantly extract the
  // returned JSON blob. The eligibility hot path uses structured output instead.
  return parseJsonObject<T>(text);
}
