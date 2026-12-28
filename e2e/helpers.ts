import type { Page } from '@playwright/test';

import { DEMO_FIXTURES, type DemoSlug } from '../lib/demoFixtures';
import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';
import type { IntakeData } from '../types/program';

/** Matches the key name in lib/userKey.tsx, which is not exported. */
export const API_KEY_STORAGE_KEY = 'pdx_anthropic_key';
/** Shaped like a key so the app accepts it; every request is mocked. */
export const FAKE_API_KEY = 'sk-ant-api03-not-a-real-key-for-tests';
/** Shaped like a key and different from FAKE_API_KEY. */
export const REPLACEMENT_API_KEY = 'sk-ant-api03-a-replacement-key-for-tests';

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
};

/** Narrow phone widths: a common one, and the WCAG reflow minimum. */
export const NARROW_WIDTHS = [390, 320];
export const PHONE_HEIGHT = 800;

/** Seeds browser storage before the page's own scripts run. */
export async function seedStorage(
  page: Page,
  session: Record<string, string>,
  local: Record<string, string> = {},
): Promise<void> {
  await page.addInitScript(
    ([sessionEntries, localEntries]) => {
      for (const [key, value] of Object.entries(sessionEntries)) sessionStorage.setItem(key, value);
      for (const [key, value] of Object.entries(localEntries)) localStorage.setItem(key, value);
    },
    [session, local] as const,
  );
}

/** Status and error type of a mocked Anthropic failure. */
export interface MockedFailure {
  status: number;
  errorType: string;
}

export const SERVER_ERROR: MockedFailure = { status: 500, errorType: 'api_error' };
export const REJECTED_KEY: MockedFailure = { status: 401, errorType: 'authentication_error' };
export const DENIED_KEY: MockedFailure = { status: 403, errorType: 'permission_error' };

/**
 * Answers Anthropic requests with the failure `pick` returns for the request's
 * key, and returns a call counter. `pick` may wait before answering. Responses
 * carry `x-should-retry: false` so the SDK's own backoff retries stay out of
 * the count: only the app's retries show.
 */
export async function mockAnthropic(
  page: Page,
  pick: (apiKey: string) => MockedFailure | Promise<MockedFailure>,
): Promise<{ posts: number }> {
  const calls = { posts: 0 };
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }
    calls.posts += 1;
    const { status, errorType } = await pick(route.request().headers()['x-api-key'] ?? '');
    await route.fulfill({
      status,
      // The browser hides response headers from the SDK unless CORS exposes them.
      headers: {
        ...CORS_HEADERS,
        'access-control-expose-headers': 'x-should-retry',
        'x-should-retry': 'false',
      },
      contentType: 'application/json',
      body: JSON.stringify({ type: 'error', error: { type: errorType, message: 'mocked failure' } }),
    });
  });
  return calls;
}

/** Saves `apiKey` through the API key dialog in the header. */
export async function saveKeyInHeader(page: Page, apiKey: string): Promise<void> {
  await page.getByRole('banner').getByRole('button', { name: 'API key settings' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('API key', { exact: true }).fill(apiKey);
  await dialog.getByRole('button', { name: 'Save key' }).click();
}

/** Seeds María's answers and a key, so /results starts a live (mocked) analysis. */
export function seedLiveAnalysis(page: Page): Promise<void> {
  return seedStorage(
    page,
    { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) },
    { [API_KEY_STORAGE_KEY]: FAKE_API_KEY },
  );
}

/**
 * Seeds a demo persona's answers and pre-baked analysis, so /results shows the
 * dashboard at once with no key and no request. `intakeOverrides` replaces
 * individual answers.
 */
export function seedDemoResults(
  page: Page,
  slug: DemoSlug,
  intakeOverrides: Partial<IntakeData> = {},
  local: Record<string, string> = {},
): Promise<void> {
  return seedStorage(
    page,
    {
      [SESSION_KEYS.intake]: JSON.stringify({ ...scenarios[slug], ...intakeOverrides }),
      [SESSION_KEYS.prebaked]: JSON.stringify(DEMO_FIXTURES[slug]),
    },
    local,
  );
}

export const INTAKE_STEP_COUNT = 5;
/** The Housing step, whose ZIP code must be filled in before Next works. */
export const HOUSING_STEP = 3;

/** Opens the intake form and clicks Next until `step` (1-based) is showing. */
export async function goToIntakeStep(page: Page, step: number): Promise<void> {
  await page.goto('/intake');
  for (let current = 1; current < step; current++) {
    if (current === HOUSING_STEP) await page.getByPlaceholder('97218').fill('97218');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByText(`Step ${current + 1} of ${INTAKE_STEP_COUNT}`).waitFor();
  }
}

/** One server-sent event, as Anthropic's streaming API frames it. */
function sseEvent(type: string, data: Record<string, unknown>): string {
  return `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
}

/** A complete streamed reply whose only content is `text`. */
function streamedReply(text: string): string {
  return [
    sseEvent('message_start', {
      message: {
        id: 'msg_mocked',
        type: 'message',
        role: 'assistant',
        model: 'mocked',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    }),
    sseEvent('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }),
    sseEvent('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }),
    sseEvent('content_block_stop', { index: 0 }),
    sseEvent('message_delta', {
      delta: { stop_reason: 'end_turn', stop_sequence: null },
      usage: { output_tokens: 1 },
    }),
    sseEvent('message_stop', {}),
  ].join('');
}

/** The interface strings sent for translation: the `chrome` half of the payload. */
type ChromeStrings = Record<string, string>;

/**
 * Answers translation requests. The analysis comes back unchanged, and each
 * interface string comes back as `translate` returns it, so a test can tell a
 * translated label from one written into a component.
 */
export async function mockTranslation(
  page: Page,
  translate: (english: string) => string,
): Promise<void> {
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }
    const prompt: string = route.request().postDataJSON().messages[0].content;
    // The payload follows the instructions, after the first blank line.
    const payload = JSON.parse(prompt.slice(prompt.indexOf('\n\n') + 2)) as {
      output: unknown;
      chrome: ChromeStrings;
    };
    const chrome = Object.fromEntries(
      Object.entries(payload.chrome).map(([key, english]) => [key, translate(english)]),
    );
    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'text/event-stream',
      body: streamedReply(JSON.stringify({ output: payload.output, chrome })),
    });
  });
}
