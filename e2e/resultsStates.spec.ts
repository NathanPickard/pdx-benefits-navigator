import { expect, test } from '@playwright/test';

import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';
import {
  NARROW_WIDTHS,
  PHONE_HEIGHT,
  REJECTED_KEY,
  REPLACEMENT_API_KEY,
  SERVER_ERROR,
  mockAnthropic,
  saveKeyInHeader,
  seedDemoResults,
  seedLiveAnalysis,
  seedStorage,
} from './helpers';

/** A promise that settles only when the test calls `open`. */
function gate(): { opened: Promise<void>; open: () => void } {
  let open: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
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
    await seedDemoResults(page, 'maria');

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
