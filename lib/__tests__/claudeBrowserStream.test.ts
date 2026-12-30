/**
 * Runs lib/claudeBrowser.ts through the real Anthropic SDK with a fake fetch,
 * so the SDK's own stream handling and structured-output parsing are covered.
 * Nothing here reaches the network.
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeEligibilityStream,
  buildAnalysisMessage,
  translatePayload,
  type AnalysisOptions,
  type AnalyzeStreamEvent,
  type RequestUsage,
} from '../claudeBrowser.js';
import { ELIGIBILITY_SYSTEM_PROMPT } from '../eligibility.js';
import { scenarios } from '../scenarios.js';
import { todayInPortland } from '../today.js';
import { COMPLETE_MARIA_ANALYSIS } from './completeMariaAnalysis.js';

const MARIA_JSON = JSON.stringify(COMPLETE_MARIA_ANALYSIS);

interface FakeReply {
  stopReason: string;
  text?: string;
}

interface RequestBody {
  model: string;
  system?: { text: string }[];
  messages: { role: string; content: string }[];
  output_config?: { effort?: string; format?: { type: string } };
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function sseBody({ stopReason, text }: FakeReply): string {
  const textEvents =
    text === undefined
      ? []
      : [
          { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
          { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
          { type: 'content_block_stop', index: 0 },
        ];
  const events = [
    {
      type: 'message_start',
      message: {
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'test-model',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: {
          input_tokens: 100,
          output_tokens: 1,
          cache_creation_input_tokens: 20,
          cache_read_input_tokens: 3000,
        },
      },
    },
    ...textEvents,
    {
      type: 'message_delta',
      delta: { stop_reason: stopReason, stop_sequence: null },
      usage: { output_tokens: 500 },
    },
    { type: 'message_stop' },
  ];
  return events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
}

/** Answer each request with the next reply, and record the request bodies. */
function fakeApi(replies: FakeReply[]): RequestBody[] {
  const bodies: RequestBody[] = [];
  globalThis.fetch = async (_url, init) => {
    const reply = replies[bodies.length];
    bodies.push(JSON.parse(String(init?.body)) as RequestBody);
    if (!reply) throw new Error(`unexpected request #${bodies.length}`);
    return new Response(sseBody(reply), {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    });
  };
  return bodies;
}

async function analyze(options?: AnalysisOptions): Promise<AnalyzeStreamEvent | undefined> {
  let last: AnalyzeStreamEvent | undefined;
  for await (const event of analyzeEligibilityStream('test-key', scenarios.maria, options)) {
    last = event;
  }
  return last;
}

for (const [label, text] of [
  ['partial JSON', '{"matches":[{"program_id":"snap"'],
  ['no content', undefined],
] as const) {
  test(`a refusal with ${label} is reported as a refusal and not retried`, async () => {
    const bodies = fakeApi([
      { stopReason: 'refusal', text },
      { stopReason: 'end_turn', text: MARIA_JSON },
    ]);

    const last = await analyze();

    assert.equal(bodies.length, 1);
    assert.equal(last?.type, 'error');
    assert.match(last?.type === 'error' ? last.message : '', /declined/i);
    assert.equal(last?.type === 'error' ? last.recovery : undefined, 'retry');
  });
}

test('the date goes in the user message and never in the cached system prompt', () => {
  assert.match(buildAnalysisMessage(scenarios.maria, '2027-01-25'), /^Today's date: 2027-01-25\n/);
  assert.doesNotMatch(ELIGIBILITY_SYSTEM_PROMPT, /Today's date: \d/);
});

test('every request carries the given date and the intake answers, including a retry', async () => {
  const bodies = fakeApi([
    { stopReason: 'max_tokens', text: '{"matches":[' },
    { stopReason: 'end_turn', text: MARIA_JSON },
  ]);

  await analyze({ today: '2027-01-25' });

  assert.equal(bodies.length, 2);
  for (const { messages, system } of bodies) {
    assert.equal(messages[0].content, buildAnalysisMessage(scenarios.maria, '2027-01-25'));
    assert.ok(messages[0].content.includes(JSON.stringify(scenarios.maria, null, 2)));
    assert.equal(system?.[0].text, ELIGIBILITY_SYSTEM_PROMPT);
  }
});

test('an analysis uses the current date in Portland when none is given', async () => {
  const bodies = fakeApi([{ stopReason: 'end_turn', text: MARIA_JSON }]);
  const before = todayInPortland();

  await analyze();

  // Two dates are allowed so the test cannot fail at midnight.
  const sent = /^Today's date: (\S+)\n/.exec(bodies[0].messages[0].content)?.[1];
  assert.ok(sent === before || sent === todayInPortland(), `sent ${sent}`);
});

test('translatePayload reports a refusal in plain words', async () => {
  fakeApi([{ stopReason: 'refusal', text: '{"greeting":' }]);

  await assert.rejects(
    translatePayload('test-key', { greeting: 'hello' }, 'es'),
    /declined/i,
  );
});

test('onRequestUsage reports the tokens of every request, including a truncated one', async () => {
  fakeApi([
    { stopReason: 'max_tokens', text: '{"matches":[' },
    { stopReason: 'end_turn', text: MARIA_JSON },
  ]);
  const usages: RequestUsage[] = [];

  const last = await analyze({ onRequestUsage: (usage) => usages.push(usage) });

  assert.equal(last?.type, 'complete');
  const expected: RequestUsage = {
    inputTokens: 100,
    cacheWriteTokens: 20,
    cacheReadTokens: 3000,
    outputTokens: 500,
  };
  assert.deepEqual(usages, [expected, expected]);
});

test('the model and effort options are sent alongside the output format', async () => {
  const bodies = fakeApi([{ stopReason: 'end_turn', text: MARIA_JSON }]);

  await analyze({ model: 'some-model', effort: 'medium' });

  assert.equal(bodies[0].model, 'some-model');
  assert.equal(bodies[0].output_config?.effort, 'medium');
  assert.equal(bodies[0].output_config?.format?.type, 'json_schema');
});

test('effort null leaves effort out so the API default applies', async () => {
  const bodies = fakeApi([{ stopReason: 'end_turn', text: MARIA_JSON }]);

  await analyze({ effort: null });

  assert.ok(!('effort' in (bodies[0].output_config ?? {})));
});

test('by default, the analysis runs on Sonnet 5.5 at low effort', async () => {
  const bodies = fakeApi([{ stopReason: 'end_turn', text: MARIA_JSON }]);

  await analyze();

  assert.equal(bodies[0].model, 'claude-sonnet-5-5');
  assert.equal(bodies[0].output_config?.effort, 'low');
});

test('translation stays on Sonnet 4.6 and sends no effort', async () => {
  const bodies = fakeApi([{ stopReason: 'end_turn', text: '{"greeting":"hola"}' }]);

  await translatePayload('test-key', { greeting: 'hello' }, 'es');

  assert.equal(bodies[0].model, 'claude-sonnet-4-6');
  assert.equal(bodies[0].output_config, undefined);
});
