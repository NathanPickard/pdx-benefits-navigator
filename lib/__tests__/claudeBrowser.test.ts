import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import {
  analyzeEligibilityStream,
  describeTranslationError,
  translatePayload,
  type AnalyzeStreamEvent,
} from '../claudeBrowser.js';
import { scenarios } from '../scenarios.js';
import { COMPLETE_MARIA_ANALYSIS } from './completeMariaAnalysis.js';
import type { AnalysisOutput } from '../../types/program.js';

const MARIA_ANALYSIS = COMPLETE_MARIA_ANALYSIS;

const TRUNCATED = 'The analysis came back incomplete — please try again.';

/** One scripted stream attempt: either throws mid-stream or finishes. */
type AttemptScript =
  | { kind: 'throw'; error: unknown }
  | { kind: 'finish'; stopReason: string; parsed: AnalysisOutput };

const originalStream = Anthropic.Messages.prototype.stream;

/** Replace messages.stream with a fake that plays the scripts in order. */
function mockStream(scripts: AttemptScript[]): { calls: () => number } {
  let calls = 0;
  Anthropic.Messages.prototype.stream = function fakeStream() {
    const script = scripts[calls];
    calls += 1;
    if (!script) throw new Error(`unexpected stream call #${calls}`);
    return {
      async *[Symbol.asyncIterator]() {
        if (script.kind === 'throw') throw script.error;
        yield {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: '"program_id": "snap"' },
        };
      },
      finalMessage: async () => {
        if (script.kind === 'throw') throw script.error;
        return { stop_reason: script.stopReason, parsed_output: script.parsed };
      },
    } as unknown as ReturnType<typeof originalStream>;
  };
  return { calls: () => calls };
}

async function collect(): Promise<AnalyzeStreamEvent[]> {
  const events: AnalyzeStreamEvent[] = [];
  for await (const event of analyzeEligibilityStream('test-key', scenarios.maria)) {
    events.push(event);
  }
  return events;
}

function lastEvent(events: AnalyzeStreamEvent[]): AnalyzeStreamEvent {
  const last = events.at(-1);
  assert.ok(last, 'expected at least one event');
  return last;
}

afterEach(() => {
  Anthropic.Messages.prototype.stream = originalStream;
});

/** The final event, which must be an error. */
function lastError(events: AnalyzeStreamEvent[]): Extract<AnalyzeStreamEvent, { type: 'error' }> {
  const last = lastEvent(events);
  assert.equal(last.type, 'error');
  return last as Extract<AnalyzeStreamEvent, { type: 'error' }>;
}

test('a 401 is not retried, reports a rejected key and asks for a new key', async () => {
  const authError = new Anthropic.AuthenticationError(401, undefined, 'bad key', new Headers());
  const mock = mockStream([{ kind: 'throw', error: authError }]);

  const events = await collect();

  assert.equal(mock.calls(), 1);
  const error = lastError(events);
  assert.match(error.message, /API key was rejected/);
  assert.equal(error.recovery, 'fix-key');
});

test('a 403 is not retried and asks for a new key', async () => {
  const denied = new Anthropic.PermissionDeniedError(403, undefined, 'no access', new Headers());
  const mock = mockStream([{ kind: 'throw', error: denied }]);

  const events = await collect();

  assert.equal(mock.calls(), 1);
  assert.equal(lastError(events).recovery, 'fix-key');
});

test('a 429 is not retried automatically, but the user may try again', async () => {
  const rateError = new Anthropic.RateLimitError(429, undefined, 'slow down', new Headers());
  const mock = mockStream([{ kind: 'throw', error: rateError }]);

  const events = await collect();

  assert.equal(mock.calls(), 1);
  assert.equal(lastError(events).recovery, 'retry');
});

test('a 400 is not retried and does not invite the user to try again', async () => {
  const badRequest = new Anthropic.BadRequestError(400, undefined, 'bad request', new Headers());
  const mock = mockStream([{ kind: 'throw', error: badRequest }]);

  const events = await collect();

  assert.equal(mock.calls(), 1);
  const error = lastError(events);
  assert.equal(error.recovery, 'edit-answers');
  assert.doesNotMatch(error.message, /try again/i);
});

test('an account with no credits is told to add them, then may try again', async () => {
  // Anthropic reports an empty balance as a 400 invalid_request_error.
  const body = {
    type: 'error',
    error: {
      type: 'invalid_request_error',
      message: 'Your credit balance is too low to access the Anthropic API.',
    },
  };
  const noCredits = new Anthropic.BadRequestError(400, body, undefined, new Headers());
  const mock = mockStream([{ kind: 'throw', error: noCredits }]);

  const events = await collect();

  assert.equal(mock.calls(), 1);
  const error = lastError(events);
  assert.match(error.message, /credits/);
  assert.equal(error.recovery, 'retry');
});

for (const status of [408, 409]) {
  test(`a ${status}, which the SDK treats as temporary, lets the user try again`, async () => {
    const transient = Anthropic.APIError.generate(status, undefined, 'busy', new Headers());
    mockStream([{ kind: 'throw', error: transient }]);

    const events = await collect();

    assert.equal(lastError(events).recovery, 'retry');
  });
}

test('a 5xx on both attempts lets the user try again', async () => {
  const serverError = new Anthropic.InternalServerError(500, undefined, 'oops', new Headers());
  const mock = mockStream([
    { kind: 'throw', error: serverError },
    { kind: 'throw', error: serverError },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  const error = lastError(events);
  assert.match(error.message, /500/);
  assert.equal(error.recovery, 'retry');
});

test('a mid-stream error with no status is retried once', async () => {
  const midStream = new Anthropic.APIError(undefined, undefined, 'stream dropped', undefined);
  const mock = mockStream([
    { kind: 'throw', error: midStream },
    { kind: 'finish', stopReason: 'end_turn', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.equal(lastEvent(events).type, 'complete');
});

test('a 5xx is retried once', async () => {
  const serverError = new Anthropic.InternalServerError(500, undefined, 'oops', new Headers());
  const mock = mockStream([
    { kind: 'throw', error: serverError },
    { kind: 'finish', stopReason: 'end_turn', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.equal(lastEvent(events).type, 'complete');
});

test('max_tokens on both attempts yields the truncated message', async () => {
  const mock = mockStream([
    { kind: 'finish', stopReason: 'max_tokens', parsed: MARIA_ANALYSIS },
    { kind: 'finish', stopReason: 'max_tokens', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.deepEqual(lastEvent(events), { type: 'error', message: TRUNCATED, recovery: 'retry' });
});

test('a malformed result on the final attempt yields the truncated message', async () => {
  const malformed = { ...MARIA_ANALYSIS, matches: undefined } as unknown as AnalysisOutput;
  const mock = mockStream([
    { kind: 'finish', stopReason: 'end_turn', parsed: malformed },
    { kind: 'finish', stopReason: 'end_turn', parsed: malformed },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.deepEqual(lastEvent(events), { type: 'error', message: TRUNCATED, recovery: 'retry' });
});

/** Valid output that stops after the first two programs, as Sonnet 5.5 did in the eval. */
const INCOMPLETE_ANALYSIS: AnalysisOutput = {
  ...MARIA_ANALYSIS,
  matches: MARIA_ANALYSIS.matches.slice(0, 2),
};

test('an analysis missing programs is retried, and a complete retry is used', async () => {
  const mock = mockStream([
    { kind: 'finish', stopReason: 'end_turn', parsed: INCOMPLETE_ANALYSIS },
    { kind: 'finish', stopReason: 'end_turn', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  const last = lastEvent(events);
  assert.equal(last.type, 'complete');
  assert.equal(
    last.type === 'complete' ? last.output.matches.length : 0,
    MARIA_ANALYSIS.matches.length,
  );
});

test('an analysis missing programs on both attempts is an error, never a result', async () => {
  const mock = mockStream([
    { kind: 'finish', stopReason: 'end_turn', parsed: INCOMPLETE_ANALYSIS },
    { kind: 'finish', stopReason: 'end_turn', parsed: INCOMPLETE_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.deepEqual(lastEvent(events), { type: 'error', message: TRUNCATED, recovery: 'retry' });
  assert.ok(!events.some((e) => e.type === 'complete'));
});

test('an analysis that lists a program twice is retried', async () => {
  const duplicated: AnalysisOutput = {
    ...MARIA_ANALYSIS,
    matches: [...MARIA_ANALYSIS.matches, MARIA_ANALYSIS.matches[0]],
  };
  const mock = mockStream([
    { kind: 'finish', stopReason: 'end_turn', parsed: duplicated },
    { kind: 'finish', stopReason: 'end_turn', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(mock.calls(), 2);
  assert.equal(lastEvent(events).type, 'complete');
});

test('progress ids are not re-emitted across attempts', async () => {
  mockStream([
    { kind: 'finish', stopReason: 'max_tokens', parsed: MARIA_ANALYSIS },
    { kind: 'finish', stopReason: 'end_turn', parsed: MARIA_ANALYSIS },
  ]);

  const events = await collect();

  assert.equal(events.filter((e) => e.type === 'progress').length, 1);
  assert.equal(lastEvent(events).type, 'complete');
});

/** Replace messages.stream with a fake whose final message carries `text`. */
function mockTranslationStream(stopReason: string, text: string): void {
  Anthropic.Messages.prototype.stream = function fakeStream() {
    return {
      finalMessage: async () => ({
        stop_reason: stopReason,
        content: [{ type: 'text', text }],
      }),
    } as unknown as ReturnType<typeof originalStream>;
  };
}

test('translatePayload returns the translated JSON object', async () => {
  mockTranslationStream('end_turn', '{"greeting":"hola","total":42}');

  const result = await translatePayload('test-key', { greeting: 'hello', total: 42 }, 'es');

  assert.deepEqual(result, { greeting: 'hola', total: 42 });
});

test('translatePayload reports a cut-off translation in plain words', async () => {
  mockTranslationStream('max_tokens', '{"greeting":"xin ch');

  await assert.rejects(
    translatePayload('test-key', { greeting: 'hello' }, 'vi'),
    /translation was cut off/i,
  );
});

test('a rejected key during translation asks for a new key and another try', () => {
  const authError = new Anthropic.AuthenticationError(401, undefined, 'bad key', new Headers());

  const message = describeTranslationError(authError);

  assert.match(message, /API key was rejected, so the translation did not run/);
  assert.match(message, /choose the language again/);
});

test('a rate limit during translation says to wait, then choose the language again', () => {
  const rateError = new Anthropic.RateLimitError(429, undefined, 'slow down', new Headers());

  const message = describeTranslationError(rateError);

  assert.match(message, /rate-limiting this key/);
  assert.match(message, /choose the language again/);
});

test('a server error during translation never shows the raw response body', () => {
  const body = { type: 'error', error: { type: 'api_error', message: 'internal' } };
  const serverError = new Anthropic.InternalServerError(500, body, undefined, new Headers());

  const message = describeTranslationError(serverError);

  assert.match(message, /error 500/);
  assert.doesNotMatch(message, /[{}]/);
  assert.match(message, /choose the language again/);
});

test('a cut-off translation keeps its plain-words message', () => {
  const cutOff = new Error('The translation was cut off before it finished. Please try again.');

  assert.equal(describeTranslationError(cutOff), cutOff.message);
});
