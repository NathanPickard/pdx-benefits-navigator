import { expect, test, type Page } from '@playwright/test';

import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';
import {
  GRAPHIC_MIN_RATIO,
  TEXT_MIN_RATIO,
  borderDifference,
  borderRatio,
  colorRatio,
  installContrast,
  isRed,
  isWarm,
  lowContrastText,
  outlineRatio,
  placeholderRatio,
  renderedColor,
  ringRatio,
  tokenColor,
} from './contrast';
import { SERVER_ERROR, mockAnthropic, seedDemoResults, seedLiveAnalysis, seedStorage } from './helpers';

/** Rendered contrast of text, control boundaries and state colors (WCAG 1.4.1, 1.4.3, 1.4.11). */

const INTAKE_STEP_COUNT = 5;
const INCOME_STEP = 2;
const HOUSING_STEP = 3;
const DANGER_FILL_TOKEN = '--danger-soft';
/** A hue-only swap measures close to 1; this is a lightness step the eye can pick up. */
const STATE_CHANGE_MIN_RATIO = 1.25;

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

async function openIntakeStep(page: Page, step: number): Promise<void> {
  await seedStorage(page, { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) });
  await page.goto('/intake');
  for (let current = 1; current < step; current += 1) {
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(`Step ${current + 1} of ${INTAKE_STEP_COUNT}`)).toBeVisible();
  }
}

function seedEvictionResults(page: Page): Promise<void> {
  return seedDemoResults(page, 'maria', { received_eviction_notice: true });
}

test.beforeEach(async ({ page }) => {
  await installContrast(page);
});

test.describe('the measuring helpers', () => {
  test('a control with its border removed is reported as having no edge', async ({ page }) => {
    // Arrange
    await page.goto('/');
    const button = page.getByRole('link', { name: 'Try a demo first' });

    // Act
    await button.evaluate((el) => {
      (el as HTMLElement).style.border = 'none';
    });
    await settle(page);

    // Assert
    expect(await borderRatio(button)).toBe(0);
  });

  test('the amber of a "Hidden gem" pill is not mistaken for red', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');
    const pill = page.locator('.pill-sun').first();
    await pill.scrollIntoViewIfNeeded();

    expect(isRed(await renderedColor(pill, 'color'))).toBe(false);
  });

  test('a banner with its fill removed no longer matches the danger fill', async ({ page }) => {
    // Arrange
    await seedEvictionResults(page);
    await page.goto('/results');
    const banner = page.getByRole('alert').filter({ hasText: 'Call 211 today' });
    await expect(banner).toBeVisible();
    const dangerFill = await tokenColor(page, DANGER_FILL_TOKEN);
    expect(await renderedColor(banner, 'background')).toEqual(dangerFill);

    // Act
    await banner.evaluate((el) => {
      (el as HTMLElement).style.background = 'transparent';
    });
    await settle(page);

    // Assert
    expect(await renderedColor(banner, 'background')).not.toEqual(dangerFill);
  });
});

test.describe('text contrast', () => {
  const STATIC_PAGES = [
    { name: 'landing page', path: '/' },
    { name: 'about page', path: '/about' },
    { name: 'demo hub', path: '/demo' },
    { name: 'first intake step', path: '/intake' },
  ];
  for (const { name, path } of STATIC_PAGES) {
    test(`all text on the ${name} meets its required contrast`, async ({ page }) => {
      await page.goto(path);
      await settle(page);

      expect(await lowContrastText(page)).toEqual([]);
    });
  }

  for (let step = INCOME_STEP; step <= INTAKE_STEP_COUNT; step += 1) {
    test(`all text on intake step ${step} meets its required contrast`, async ({ page }) => {
      await openIntakeStep(page, step);
      await settle(page);

      expect(await lowContrastText(page)).toEqual([]);
    });
  }

  test('all text on the results page meets its required contrast', async ({ page }) => {
    await seedEvictionResults(page);
    await page.goto('/results');
    // Next's route announcer is also an alert, so wait for the banner by its text.
    await expect(page.getByRole('alert').filter({ hasText: 'Call 211 today' })).toBeVisible();
    await settle(page);

    expect(await lowContrastText(page)).toEqual([]);
  });

  test('all text on the error screen meets its required contrast', async ({ page }) => {
    await mockAnthropic(page, () => SERVER_ERROR);
    await seedLiveAnalysis(page);
    await page.goto('/results');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await settle(page);

    expect(await lowContrastText(page)).toEqual([]);
  });

  test('all text on the key prompt and in the key dialog meets its required contrast', async ({ page }) => {
    await seedStorage(page, { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) });
    await page.goto('/results');
    await page.getByRole('button', { name: 'Add your API key' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);

    expect(await lowContrastText(page)).toEqual([]);
  });

  test('a rejected key is reported in readable red text', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: /API key settings/ }).click();
    const dialog = page.getByRole('dialog');

    // Act
    await dialog.getByLabel('API key', { exact: true }).fill('not-a-key');
    await dialog.getByRole('button', { name: 'Save key' }).click();
    const error = dialog.locator('p[id]').filter({ hasText: /key/i }).last();
    await expect(error).toBeVisible();

    // Assert
    expect(isRed(await renderedColor(error, 'color'))).toBe(true);
    expect(await colorRatio(error)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
  });

  test('a green button keeps a readable label while hovered', async ({ page }) => {
    // Arrange
    await page.goto('/');
    const button = page.getByRole('link', { name: /Find what you/ }).first();
    expect(await colorRatio(button)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);

    // Act
    await button.hover();
    await settle(page);

    // Assert
    expect(await colorRatio(button)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
  });

  test('placeholder text in a field meets the text minimum', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: /API key settings/ }).click();
    const input = page.getByRole('dialog').getByLabel('API key', { exact: true });

    expect(await placeholderRatio(input)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
  });
});

test.describe('control boundaries', () => {
  test('text fields on the intake have a visible edge', async ({ page }) => {
    await openIntakeStep(page, HOUSING_STEP);
    const fields = page.locator('input.rc-input:visible');
    const count = await fields.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i += 1) {
      expect(await borderRatio(fields.nth(i))).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
    }
  });

  test('the income field has a visible edge', async ({ page }) => {
    await openIntakeStep(page, INCOME_STEP);

    expect(await borderRatio(page.locator('.rc-input-group'))).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('a focused text field shows a focus ring that stands out', async ({ page }) => {
    await openIntakeStep(page, HOUSING_STEP);
    const zip = page.locator('input.rc-input:visible').first();

    await zip.focus();
    await settle(page);

    expect(await outlineRatio(zip)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('the focused income field shows a focus ring that stands out', async ({ page }) => {
    await openIntakeStep(page, INCOME_STEP);

    await page.locator('.rc-input-group input').focus();
    await settle(page);

    expect(await outlineRatio(page.locator('.rc-input-group'))).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('unselected intake choices have a visible edge', async ({ page }) => {
    await openIntakeStep(page, INCOME_STEP);
    const unselected = page.locator('button.rc-choice[aria-pressed="false"]').first();

    expect(await borderRatio(unselected)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('outline buttons have a visible edge, at rest and hovered', async ({ page }) => {
    // Arrange
    await page.goto('/');
    const button = page.getByRole('link', { name: 'Try a demo first' });
    expect(await borderRatio(button)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);

    // Act
    await button.hover();
    await settle(page);

    // Assert
    expect(await borderRatio(button)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('the key button in the header has a visible edge', async ({ page }) => {
    await page.goto('/');
    const keyButton = page.getByRole('banner').getByRole('button', { name: /API key settings/ });

    expect(await borderRatio(keyButton)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('the marquee pause button has a visible edge', async ({ page }) => {
    // The button only exists while the marquee moves.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const pause = page.getByRole('button', { name: 'Pause the scrolling program list' });

    expect(await borderRatio(pause)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('switches and icon buttons on the results page have a visible edge', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');

    const controls = [
      page.getByRole('group', { name: 'Choose language' }),
      page.getByRole('group', { name: 'Sort benefits' }),
      page.getByRole('button', { name: /^Collapse / }).first(),
      page.locator('[role="group"][aria-labelledby^="status-label-"]').first(),
      page.getByLabel('Filter benefits').locator('button[aria-pressed="false"]').first(),
    ];
    for (const control of controls) {
      expect(await borderRatio(control)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
    }
  });

  test('the selected option in each switch has an edge that stands out', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');

    const selected = [
      page.getByRole('group', { name: 'Choose language' }).locator('button[aria-pressed="true"]'),
      page.getByRole('group', { name: 'Sort benefits' }).locator('button[aria-pressed="true"]'),
      page.locator('[role="group"][aria-labelledby^="status-label-"]').first().locator('button[aria-pressed="true"]'),
    ];
    for (const option of selected) {
      expect(await ringRatio(option)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
    }
  });

  test('a status marked Applied has an edge that stands out', async ({ page }) => {
    // Arrange
    await seedDemoResults(page, 'maria');
    await page.goto('/results');
    const status = page.locator('[role="group"][aria-labelledby^="status-label-"]').first();

    // Act
    await status.getByRole('button', { name: 'Applied' }).click();
    await settle(page);

    // Assert
    expect(await ringRatio(status.locator('button[aria-pressed="true"]'))).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });

  test('hovering an intake choice changes its edge in lightness, not only in hue', async ({ page }) => {
    // Arrange
    await openIntakeStep(page, INCOME_STEP);
    const unselected = page.locator('button.rc-choice[aria-pressed="false"]');

    // Act
    await unselected.first().hover();
    await settle(page);

    // Assert
    expect(await borderDifference(unselected.first(), unselected.nth(1))).toBeGreaterThanOrEqual(
      STATE_CHANGE_MIN_RATIO,
    );
  });

  test('a selected filter chip can be told from an unselected one by its edge', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');
    const chips = page.getByLabel('Filter benefits');

    const difference = await borderDifference(
      chips.locator('button[aria-pressed="true"]').first(),
      chips.locator('button[aria-pressed="false"]').first(),
    );

    expect(difference).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });
});

test.describe('meaningful graphics', () => {
  test('the "unknown requirement" icon stands out from its card', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');
    const icon = page.getByLabel('Unknown', { exact: true }).first();
    await icon.scrollIntoViewIfNeeded();

    expect(await colorRatio(icon)).toBeGreaterThanOrEqual(GRAPHIC_MIN_RATIO);
  });
});

test.describe('danger color', () => {
  test('the eviction banner is drawn in red, not the green accent', async ({ page }) => {
    await seedEvictionResults(page);
    await page.goto('/results');
    const banner = page.getByRole('alert').filter({ hasText: 'Call 211 today' });
    await expect(banner).toBeVisible();

    expect(isRed(await renderedColor(banner, 'border'))).toBe(true);
    expect(isRed(await renderedColor(banner.locator('.eyebrow'), 'color'))).toBe(true);
    expect(await renderedColor(banner, 'background')).toEqual(await tokenColor(page, DANGER_FILL_TOKEN));
  });

  test('the rent-increase banner stays amber', async ({ page }) => {
    await seedDemoResults(page, 'maria', { received_eviction_notice: false, recent_rent_increase_pct: 12 });
    await page.goto('/results');
    const banner = page.getByRole('alert').filter({ hasText: 'Ask within 45 days' });
    await expect(banner).toBeVisible();

    const eyebrow = await renderedColor(banner.locator('.eyebrow'), 'color');
    expect(isWarm(eyebrow)).toBe(true);
    expect(isRed(eyebrow)).toBe(false);
    expect(isRed(await renderedColor(banner, 'border'))).toBe(false);
  });

  test('the "Time-sensitive" pill is not drawn in the green accent', async ({ page }) => {
    await seedDemoResults(page, 'maria');
    await page.goto('/results');
    const pill = page.locator('.pill').filter({ hasText: 'Time-sensitive' }).first();
    await pill.scrollIntoViewIfNeeded();

    expect(isWarm(await renderedColor(pill, 'color'))).toBe(true);
    expect(await colorRatio(pill)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
  });

  test('a failed packet download is reported in red on a matching fill', async ({ page }) => {
    // Arrange
    await seedDemoResults(page, 'maria');
    await page.route('**/api/packet', (route) => route.fulfill({ status: 500, body: 'failed' }));
    await page.goto('/results');

    // Act
    await page.getByRole('button', { name: /Download packet/ }).click();
    const alert = page.getByRole('alert').filter({ hasText: /PDF/ });
    await expect(alert).toBeVisible();

    // Assert
    expect(isRed(await renderedColor(alert, 'color'))).toBe(true);
    expect(isRed(await renderedColor(alert, 'border'))).toBe(true);
    expect(await renderedColor(alert, 'background')).toEqual(await tokenColor(page, DANGER_FILL_TOKEN));
    expect(await colorRatio(alert)).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
  });
});
