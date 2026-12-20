import { expect, test, type Page } from '@playwright/test';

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

/** Answers every Anthropic request with a 400 and returns a call counter. */
async function failAnthropicRequests(page: Page): Promise<{ posts: number }> {
  const calls = { posts: 0 };
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }
    calls.posts += 1;
    await route.fulfill({
      status: 400,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify({
        type: 'error',
        error: { type: 'invalid_request_error', message: 'mocked failure' },
      }),
    });
  });
  return calls;
}

test('a failed analysis offers Try again and a way back to the answers', async ({ page }) => {
  // Arrange
  const calls = await failAnthropicRequests(page);
  await seedStorage(
    page,
    { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) },
    { [API_KEY_STORAGE_KEY]: FAKE_API_KEY },
  );

  // Act
  await page.goto('/results');

  // Assert: the error names a next step and gives controls for it.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't finish your analysis");
  await expect(page.getByText('Anthropic API error (400)')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit my answers' })).toHaveAttribute('href', '/intake');
  expect(calls.posts).toBe(1);

  await page.getByRole('button', { name: 'Try again' }).click();
  await expect.poll(() => calls.posts).toBe(2);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't finish your analysis");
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
