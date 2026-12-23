import { expect, test, type Page } from '@playwright/test';

import { DEMO_FIXTURES } from '../lib/demoFixtures';
import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';

/** Matches the key name in lib/userKey.tsx, which is not exported. */
const API_KEY_STORAGE_KEY = 'pdx_anthropic_key';
/** Shaped like a key so the app accepts it; every request is mocked. */
const FAKE_API_KEY = 'sk-ant-api03-not-a-real-key-for-tests';

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
};

/** Narrow phone widths: a common one, and the WCAG reflow minimum. */
const NARROW_WIDTHS = [390, 320];
const PHONE_HEIGHT = 800;

/** Seeds browser storage before the page's own scripts run. */
async function seedStorage(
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

/** Shaped like a key and different from FAKE_API_KEY. */
const REPLACEMENT_API_KEY = 'sk-ant-api03-a-replacement-key-for-tests';

/** Status and error type of a mocked Anthropic failure. */
interface MockedFailure {
  status: number;
  errorType: string;
}

const SERVER_ERROR: MockedFailure = { status: 500, errorType: 'api_error' };
const REJECTED_KEY: MockedFailure = { status: 401, errorType: 'authentication_error' };

/**
 * Answers Anthropic requests with the failure `pick` returns for the request's
 * key, and returns a call counter. `pick` may wait before answering. Responses
 * carry `x-should-retry: false` so the SDK's own backoff retries stay out of
 * the count: only the app's retries show.
 */
async function mockAnthropic(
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

/** A promise that settles only when the test calls `open`. */
function gate(): { opened: Promise<void>; open: () => void } {
  let open: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
}

/** Saves `apiKey` through the API key dialog in the header. */
async function saveKeyInHeader(page: Page, apiKey: string): Promise<void> {
  await page.getByRole('banner').getByRole('button', { name: 'API key settings' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('API key', { exact: true }).fill(apiKey);
  await dialog.getByRole('button', { name: 'Save key' }).click();
}

function seedLiveAnalysis(page: Page): Promise<void> {
  return seedStorage(
    page,
    { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) },
    { [API_KEY_STORAGE_KEY]: FAKE_API_KEY },
  );
}

test('a failed analysis offers Try again and a way back to the answers', async ({ page }) => {
  // Arrange: a server error, which the app retries once on its own.
  const calls = await mockAnthropic(page, () => SERVER_ERROR);
  await seedLiveAnalysis(page);

  // Act
  await page.goto('/results');

  // Assert: the error names a next step and gives controls for it.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't finish your analysis");
  await expect(page.getByText('Anthropic API error (500)')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit my answers' })).toHaveAttribute('href', '/intake');
  expect(calls.posts).toBe(2);

  await page.getByRole('button', { name: 'Try again' }).click();
  await expect.poll(() => calls.posts).toBe(4);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't finish your analysis");
});

test('a rejected key offers no Try again, and a new key starts the analysis', async ({ page }) => {
  // Arrange: the first key is rejected. Requests with the new key wait until
  // the test has checked the loading view.
  const newKeyAnswer = gate();
  const calls = await mockAnthropic(page, async (apiKey) => {
    if (apiKey !== REPLACEMENT_API_KEY) return REJECTED_KEY;
    await newKeyAnswer.opened;
    return SERVER_ERROR;
  });
  await seedLiveAnalysis(page);

  // Act
  await page.goto('/results');

  // Assert: retrying with the same key cannot work, so it is not offered.
  await expect(page.getByText('Your API key was rejected')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit my answers' })).toBeVisible();
  expect(calls.posts).toBe(1);

  // Act: paste a new key in the header.
  await saveKeyInHeader(page, REPLACEMENT_API_KEY);

  // Assert: the new analysis shows the loading view, not the old error.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Checking every program for you…');
  await expect.poll(() => calls.posts).toBe(2);
  newKeyAnswer.open();
});

test('saving a key on the key prompt shows the analysis loading', async ({ page }) => {
  // Arrange: no key yet. The request waits until the test has checked the
  // loading view.
  const answer = gate();
  const calls = await mockAnthropic(page, async () => {
    await answer.opened;
    return SERVER_ERROR;
  });
  await seedStorage(page, { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) });
  await page.goto('/results');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('We need your Anthropic API key');

  // Act
  await saveKeyInHeader(page, REPLACEMENT_API_KEY);

  // Assert: the prompt gives way to the loading view while the analysis runs.
  await expect(heading).toHaveText('Checking every program for you…');
  await expect.poll(() => calls.posts).toBe(1);
  answer.open();
});

test('a demo that fails to load offers a way back to the demos', async ({ page }) => {
  // Arrange: a pre-baked analysis that is not valid JSON.
  await seedStorage(page, { [SESSION_KEYS.prebaked]: '{' });

  // Act
  await page.goto('/results');

  // Assert: retrying cannot help, so only the way back is offered.
  await expect(page.getByText('Could not load demo data.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to demos' })).toHaveAttribute('href', '/demo');
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
});

for (const width of NARROW_WIDTHS) {
  test(`the results header keeps every control on screen at ${width}px`, async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width, height: PHONE_HEIGHT });
    await seedStorage(page, {
      [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria),
      [SESSION_KEYS.prebaked]: JSON.stringify(DEMO_FIXTURES.maria),
    });

    // Act
    await page.goto('/results');

    // Assert
    const header = page.getByRole('banner');
    const controls = [
      header.getByRole('button', { name: 'API key settings' }),
      header.getByRole('group', { name: 'Choose language' }),
      header.getByRole('link', { name: 'About' }),
    ];
    for (const control of controls) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    }
  });
}
