import { expect, test, type Page } from '@playwright/test';

import { LOCAL_LAYER_MAX, LOCAL_LAYER_MIN, MARIA_GEMS } from '../components/landing/content';
import { DEMO_FIXTURES } from '../lib/demoFixtures';
import { formatUsd } from '../lib/estimate';
import { MARQUEE_ITEMS } from '../lib/hiddenGemHighlights';
import { HIDDEN_GEM_COUNT } from '../lib/programs';
import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';
import {
  API_KEY_STORAGE_KEY,
  DENIED_KEY,
  FAKE_API_KEY,
  NARROW_WIDTHS,
  PHONE_HEIGHT,
  REJECTED_KEY,
  mockAnthropic,
  saveKeyInHeader,
  seedDemoResults,
  seedLiveAnalysis,
  seedStorage,
} from './helpers';

/** The WCAG reflow minimum. */
const REFLOW_WIDTH = 320;
const INTAKE_STEP_COUNT = 5;
/** The Housing step, whose ZIP code must be filled in before Next works. */
const HOUSING_STEP = 3;
/** Far enough down the results page that the top of the page is off screen. */
const SCROLLED_DOWN_PX = 2000;
/** Programs the demo replay ticks off before the test restarts it. */
const REPLAY_HEAD_START = 4;
/** Long enough for a toast that is about to be removed to go. */
const SETTLE_MS = 800;

/** Opens the intake form and clicks Next until `step` (1-based) is showing. */
async function goToIntakeStep(page: Page, step: number): Promise<void> {
  await page.goto('/intake');
  for (let current = 1; current < step; current++) {
    if (current === HOUSING_STEP) await page.getByPlaceholder('97218').fill('97218');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(`Step ${current + 1} of ${INTAKE_STEP_COUNT}`)).toBeVisible();
  }
}

/** Fails when the page is wider than the viewport, which forces sideways scrolling. */
async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const { content, viewport } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(viewport);
}

/* ─────────────────────── Phone widths ─────────────────────── */

for (const width of NARROW_WIDTHS) {
  test(`the income step fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: PHONE_HEIGHT });

    await goToIntakeStep(page, 2);

    await expectNoSidewaysScroll(page);
  });

  test(`result cards keep their steps and Apply button inside the card at ${width}px`, async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width, height: PHONE_HEIGHT });
    await seedDemoResults(page, 'maria');

    // Act
    await page.goto('/results');
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();

    // Assert: nothing in a card's detail area runs past the card's right edge.
    const clipped = await page.evaluate(() => {
      const offenders: string[] = [];
      for (const card of document.querySelectorAll('article')) {
        const cardRight = card.getBoundingClientRect().right;
        const name = card.querySelector('h3')?.textContent ?? 'unnamed card';
        for (const el of card.querySelectorAll('ol li, aside, aside a')) {
          const overhang = Math.round(el.getBoundingClientRect().right - cardRight);
          if (overhang > 0) offenders.push(`${name}: <${el.tagName.toLowerCase()}> by ${overhang}px`);
        }
      }
      return offenders;
    });
    expect(clipped).toEqual([]);
  });
}

test('choice labels stay inside their buttons on a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: REFLOW_WIDTH, height: PHONE_HEIGHT });

  await goToIntakeStep(page, 2);

  // The label must end before the button's padding box does.
  const overflowing = await page.evaluate(() =>
    [...document.querySelectorAll('.rc-choice')]
      .filter((button) => button.scrollWidth > button.clientWidth)
      .map((button) => button.textContent),
  );
  expect(overflowing).toEqual([]);
});

test('the marquee pause button does not cover the scrolling programs', async ({ browser }) => {
  // Arrange: motion allowed, so the button is shown.
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto('/');

  // Act
  const overlap = await page.evaluate(() => {
    const pause = document.querySelector('.rc-marquee-pause')!.getBoundingClientRect();
    const scroller = document.querySelector('.rc-marquee-track')!.parentElement!.getBoundingClientRect();
    return Math.round(scroller.right - pause.left);
  });
  await context.close();

  // Assert: the clipped scrolling area ends before the button starts.
  expect(overlap).toBeLessThanOrEqual(0);
});

test('the Review step fits a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: REFLOW_WIDTH, height: PHONE_HEIGHT });

  await goToIntakeStep(page, INTAKE_STEP_COUNT);

  await expectNoSidewaysScroll(page);
});

/* ─────────────────────── Intake names and states ─────────────────────── */

test('the income field is named by its visible label', async ({ page }) => {
  await goToIntakeStep(page, 2);

  await expect(
    page.getByRole('spinbutton', { name: 'Total household annual income (USD)' }),
  ).toBeVisible();
});

test('the ZIP code and rent increase fields are named by their visible labels', async ({ page }) => {
  await goToIntakeStep(page, HOUSING_STEP);

  await expect(page.getByRole('textbox', { name: 'ZIP code' })).toBeVisible();
  await expect(
    page.getByRole('spinbutton', { name: 'Rent increase in the past 12 months' }),
  ).toBeVisible();
});

test('each child age field has its own name', async ({ page }) => {
  await page.goto('/intake');

  await page.getByRole('button', { name: 'Add a child' }).click();

  await expect(page.getByRole('spinbutton', { name: 'Age of child 1' })).toBeVisible();
});

test('choice buttons say which answer is selected', async ({ page }) => {
  // Arrange
  await goToIntakeStep(page, HOUSING_STEP);
  const housing = page.getByRole('group', { name: 'Housing situation' });
  const renting = housing.getByRole('button', { name: 'Renting' });
  const ownHome = housing.getByRole('button', { name: 'Own home' });
  await expect(renting).toHaveAttribute('aria-pressed', 'true');
  await expect(ownHome).toHaveAttribute('aria-pressed', 'false');

  // Act
  await ownHome.click();

  // Assert
  await expect(ownHome).toHaveAttribute('aria-pressed', 'true');
  await expect(renting).toHaveAttribute('aria-pressed', 'false');
});

test('the household steppers name their buttons and announce the count', async ({ page }) => {
  // Arrange
  await page.goto('/intake');
  const children = page.getByRole('group', { name: 'Children under 18' });
  await expect(children.getByRole('status')).toHaveText('0');

  // Act
  await children.getByRole('button', { name: 'Add a child' }).click();

  // Assert
  await expect(children.getByRole('status')).toHaveText('1');
  await expect(children.getByRole('button', { name: 'Remove a child' })).toBeVisible();
});

test('the Review step uses the singular for one person', async ({ page }) => {
  await goToIntakeStep(page, INTAKE_STEP_COUNT);

  await expect(page.getByText('1 person · 0 children')).toBeVisible();
});

/* ─────────────────────── API key control ─────────────────────── */

test('the key button says that no key is set', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'API key settings, no key' })).toBeVisible();
});

test('the key button says that a key is set', async ({ page }) => {
  await seedStorage(page, {}, { [API_KEY_STORAGE_KEY]: FAKE_API_KEY });

  await page.goto('/');

  await expect(page.getByRole('button', { name: 'API key settings, key set' })).toBeVisible();
});

test('an invalid key is marked and described on its field', async ({ page }) => {
  // Arrange
  await page.goto('/');
  await page.getByRole('button', { name: 'API key settings' }).click();
  const input = page.getByRole('dialog').getByLabel('API key', { exact: true });

  // Act
  await input.fill('not-a-key');
  await page.getByRole('button', { name: 'Save key' }).click();

  // Assert
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription(/should start with sk-ant/);
  await expect(input).toBeFocused();
});

test('saving the same key again after a rejection restarts the analysis', async ({ page }) => {
  // Arrange: the key lacks permission, which the user can fix at Anthropic
  // without changing the key itself.
  const calls = await mockAnthropic(page, () => DENIED_KEY);
  await seedLiveAnalysis(page);
  await page.goto('/results');
  await expect(page.getByText('did not allow this API key')).toBeVisible();
  expect(calls.posts).toBe(1);

  // Act
  await saveKeyInHeader(page, FAKE_API_KEY);

  // Assert
  await expect.poll(() => calls.posts).toBe(2);
});

test('saving the key again while the analysis is running does not start a second one', async ({ page }) => {
  // Arrange: an analysis that never answers, so the loading view stays up.
  let posts = 0;
  await page.route('https://api.anthropic.com/**', (route) => {
    if (route.request().method() === 'POST') posts += 1;
    // Never fulfilled: the request stays pending for the whole test.
  });
  await seedLiveAnalysis(page);
  await page.goto('/results');
  await expect(page.getByRole('progressbar', { name: 'Programs checked' })).toBeVisible();
  await expect.poll(() => posts).toBe(1);

  // Act
  await saveKeyInHeader(page, FAKE_API_KEY);

  // Assert: still loading, and still the one request.
  await expect(page.getByRole('progressbar', { name: 'Programs checked' })).toBeVisible();
  expect(posts).toBe(1);
});

test('a demo replay that restarts counts its programs from zero again', async ({ page }) => {
  // Arrange: a simulated demo that has already ticked off a few programs.
  await seedStorage(page, {
    [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria),
    [SESSION_KEYS.prebaked]: JSON.stringify(DEMO_FIXTURES.maria),
    [SESSION_KEYS.demoSimulate]: '1',
  });
  await page.goto('/results');
  const bar = page.getByRole('progressbar', { name: 'Programs checked' });
  const checked = async () => Number(await bar.getAttribute('aria-valuenow'));
  await expect.poll(checked, { timeout: 10_000 }).toBeGreaterThanOrEqual(REPLAY_HEAD_START);

  // Act: a new key restarts the replay.
  await saveKeyInHeader(page, FAKE_API_KEY);

  // Assert
  expect(await checked()).toBeLessThan(REPLAY_HEAD_START);
});

test('the key prompt has a button that opens the key dialog', async ({ page }) => {
  // Arrange: answers but no key.
  await seedStorage(page, { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) });
  await page.goto('/results');

  // Act
  await page.getByRole('button', { name: 'Add your API key' }).click();

  // Assert
  await expect(page.getByRole('dialog')).toBeVisible();
});

/* ─────────────────────── Results ─────────────────────── */

test('the loading view exposes its progress', async ({ page }) => {
  await page.goto('/demo/maria');

  await expect(page.getByRole('progressbar', { name: 'Programs checked' })).toBeVisible();
});

test('the results page has its own title', async ({ page }) => {
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page).toHaveTitle('Your results — PDX Benefits Navigator');
});

test('clearing saved progress can be undone', async ({ page }) => {
  // Arrange
  await seedDemoResults(page, 'maria');
  await page.goto('/results');
  const applied = page.getByRole('button', { name: 'Applied', exact: true }).first();
  await applied.click();
  await expect(applied).toHaveAttribute('aria-pressed', 'true');

  // Act
  await page.getByRole('button', { name: 'Clear my saved progress' }).click();
  await expect(applied).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Undo' }).click();

  // Assert
  await expect(applied).toHaveAttribute('aria-pressed', 'true');
});

test('undo after clearing twice restores everything that was cleared', async ({ page }) => {
  // Arrange
  await seedDemoResults(page, 'maria');
  await page.goto('/results');
  const firstApplied = page.getByRole('button', { name: 'Applied', exact: true }).nth(0);
  const secondApplied = page.getByRole('button', { name: 'Applied', exact: true }).nth(1);
  const clear = page.getByRole('button', { name: 'Clear my saved progress' });
  await firstApplied.click();
  await clear.click();
  await expect(firstApplied).toHaveAttribute('aria-pressed', 'false');
  await secondApplied.click();
  await clear.click();
  await expect(secondApplied).toHaveAttribute('aria-pressed', 'false');

  // Act
  await page.getByRole('button', { name: 'Undo' }).click();

  // Assert
  await expect(firstApplied).toHaveAttribute('aria-pressed', 'true');
  await expect(secondApplied).toHaveAttribute('aria-pressed', 'true');
});

test('the undo offer goes away when the results page is left', async ({ page }) => {
  // Arrange
  await seedDemoResults(page, 'maria');
  await page.goto('/results');
  await page.getByRole('button', { name: 'Applied', exact: true }).first().click();
  await page.getByRole('button', { name: 'Clear my saved progress' }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();

  // Act
  await page.getByRole('link', { name: 'Back to navigator' }).click();
  await expect(page).toHaveURL('/');

  // Assert
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

test('asking for a translation with no key says how to add one, and the message stays', async ({ page }) => {
  // Arrange: demo results need no key.
  await seedDemoResults(page, 'james');
  await page.goto('/results');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();

  // Act
  await page.getByRole('button', { name: 'Español' }).click();

  // Assert: still there after the toast library has settled.
  const message = page.getByText(/Translation needs an Anthropic API key/);
  await expect(message).toBeVisible();
  await page.waitForTimeout(SETTLE_MS);
  await expect(message).toBeVisible();
});

test('a card marked Applied stays at full strength', async ({ page }) => {
  await seedDemoResults(page, 'maria');
  await page.goto('/results');

  const card = page.getByRole('article').first();
  const applied = card.getByRole('button', { name: 'Applied', exact: true });

  await applied.click();

  // Let any fade finish first, so the check reads the settled value.
  await expect(applied).toHaveAttribute('aria-pressed', 'true');
  await card.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  await expect(card).toHaveCSS('opacity', '1');
});

test('a failed packet download says what to do next', async ({ page }) => {
  // Arrange
  await page.route('**/api/packet', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Failed to generate packet' }),
    }),
  );
  await seedDemoResults(page, 'james');
  await page.goto('/results');

  // Act
  await page.getByRole('button', { name: 'Download packet (PDF)' }).click();

  // Assert
  const error = page.getByRole('alert').filter({ hasText: 'PDF' });
  await expect(error).toContainText("We couldn't build your PDF");
  await expect(error).toContainText('Try again, or use Print');
});

test('a failed translation names the fix and stays on screen', async ({ page }) => {
  // Arrange: James answers in English, so nothing is translated on load.
  await mockAnthropic(page, () => REJECTED_KEY);
  await seedDemoResults(page, 'james', {}, { [API_KEY_STORAGE_KEY]: FAKE_API_KEY });
  await page.goto('/results');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await page.evaluate((y) => window.scrollTo(0, y), SCROLLED_DOWN_PX);

  // Act: the language toggle sits in the sticky header.
  await page.getByRole('button', { name: 'Español' }).click();

  // Assert
  const error = page.getByText(/API key was rejected, so the translation did not run/);
  await expect(error).toBeInViewport();
  await expect(error).toContainText('choose the language again');
});

test('the sort control marks the active order without disabling it', async ({ page }) => {
  // Arrange
  await seedDemoResults(page, 'maria');
  await page.goto('/results');
  const sort = page.getByRole('group', { name: 'Sort benefits' });
  const gemsFirst = sort.getByRole('button', { name: 'Hidden gems first' });
  const largest = sort.getByRole('button', { name: 'Largest amount' });
  await expect(gemsFirst).toHaveAttribute('aria-pressed', 'true');
  await expect(gemsFirst).toBeEnabled();

  // Act
  await largest.click();

  // Assert
  await expect(largest).toHaveAttribute('aria-pressed', 'true');
  await expect(gemsFirst).toHaveAttribute('aria-pressed', 'false');
});

test('each Apply link names its program', async ({ page }) => {
  const eligibleCount = DEMO_FIXTURES.maria.matches.filter((m) => m.eligible).length;
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page.getByRole('link', { name: /^Apply now: / })).toHaveCount(eligibleCount);
});

test('program phone numbers are links that dial', async ({ page }) => {
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page.locator('article a[href^="tel:"]').first()).toBeVisible();
});

test('the eviction banner offers a link that calls 211', async ({ page }) => {
  await seedDemoResults(page, 'maria', { received_eviction_notice: true });

  await page.goto('/results');

  await expect(page.getByRole('alert').getByRole('link', { name: 'Call 211' })).toHaveAttribute(
    'href',
    'tel:211',
  );
});

test('with no matches, 211 has a link that dials and a link to its website', async ({ page }) => {
  // Arrange: María's demo analysis with every program turned down.
  await page.setViewportSize({ width: REFLOW_WIDTH, height: PHONE_HEIGHT });
  await seedStorage(page, {
    [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria),
    [SESSION_KEYS.prebaked]: JSON.stringify({
      ...DEMO_FIXTURES.maria,
      matches: DEMO_FIXTURES.maria.matches.map((match) => ({ ...match, eligible: false })),
    }),
  });

  // Act
  await page.goto('/results');
  await expect(page.getByRole('heading', { name: 'No programs matched this time' })).toBeVisible();

  // Assert
  await expect(page.getByRole('link', { name: 'Call 211', exact: true })).toHaveAttribute(
    'href',
    'tel:211',
  );
  await expect(page.getByRole('link', { name: 'Visit 211info.org', exact: true })).toHaveAttribute(
    'href',
    'https://www.211info.org/',
  );
  await expectNoSidewaysScroll(page);
});

test('the household summary uses the singular for one person', async ({ page }) => {
  await seedDemoResults(page, 'james');

  await page.goto('/results');

  await expect(page.getByText('1 person', { exact: true })).toBeVisible();
});

test('the renewal list is labeled for every upcoming renewal', async ({ page }) => {
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page.getByText('Upcoming renewals')).toBeVisible();
});

/* ─────────────────────── Landing and demo hub ─────────────────────── */

test('the landing headline is correct before any script runs', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto('/');

  await expect(page.locator('body')).toContainText(`skip ${HIDDEN_GEM_COUNT} benefits`);
  await context.close();
});

test("the landing card counts María's hidden gems from the demo data", async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText(`${MARIA_GEMS} only Portland tools find`)).toBeVisible();
});

test('the hidden-gem dollar claim comes from the demo data', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByText(`${formatUsd(LOCAL_LAYER_MIN)}–${formatUsd(LOCAL_LAYER_MAX)} a year`),
  ).toBeVisible();
});

test('with reduced motion the marquee shows every program once, on screen', async ({ page }) => {
  // Arrange: the Playwright config already asks for reduced motion.
  await page.setViewportSize({ width: REFLOW_WIDTH, height: PHONE_HEIGHT });

  // Act
  await page.goto('/');

  // Assert
  const items = page.getByRole('list', { name: 'Example hidden-gem programs' }).getByRole('listitem');
  await expect(items).toHaveCount(MARQUEE_ITEMS.length);
  for (const item of await items.all()) {
    const box = await item.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(REFLOW_WIDTH);
  }
});

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the marquee can be paused', async ({ page }) => {
    // Arrange
    await page.goto('/');
    const pause = page.getByRole('button', { name: 'Pause the scrolling program list' });

    // Act
    await pause.click();

    // Assert
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.rc-marquee-track')).toHaveCSS('animation-play-state', 'paused');
  });
});

test('the demo hub spells María with her accent, as the landing page does', async ({ page }) => {
  await page.goto('/demo');

  await expect(page.getByRole('heading', { name: 'María & family' })).toBeVisible();
});

test('each demo card has one link, named for its household', async ({ page }) => {
  await page.goto('/demo');

  await expect(page.getByRole('link', { name: 'See María’s results' })).toHaveAttribute(
    'href',
    '/demo/maria',
  );
  await expect(page.getByRole('main').getByRole('link', { name: /^See .+ results$/ })).toHaveCount(3);
});

/* ─────────────────────── Copy that must match the facts ─────────────────────── */

test('the intake key banner has a button that opens the key dialog', async ({ page }) => {
  await page.goto('/intake');

  await page.getByRole('button', { name: 'Add your key' }).click();

  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the About page says where answers go and does not claim they stay in the browser', async ({ page }) => {
  await page.goto('/about');

  await expect(page.getByRole('heading', { name: 'We never store your answers.' })).toBeVisible();
  await expect(page.getByText('Nothing leaves your browser')).toHaveCount(0);
  await expect(page.getByText('runs entirely in your browser')).toHaveCount(0);
});

test('the About page footer marks its own link as the current page', async ({ page }) => {
  await page.goto('/about');

  const aboutLink = page.locator('footer.rc-container').getByRole('link', { name: 'About', exact: true });

  await expect(aboutLink).toHaveAttribute('aria-current', 'page');
});

test('the About page footer sets its own link apart by weight, not only by color', async ({ page }) => {
  await page.goto('/about');
  const footer = page.locator('footer.rc-container');
  const fontWeight = (name: string) =>
    footer.getByRole('link', { name, exact: true }).evaluate((el) => Number(getComputedStyle(el).fontWeight));

  expect(await fontWeight('About')).toBeGreaterThan(await fontWeight('Get screened'));
});

test('the rent increase hint gives the 10% or more threshold without a promise', async ({ page }) => {
  await goToIntakeStep(page, HOUSING_STEP);

  await expect(
    page.getByText('A rent increase of 10% or more in a year may qualify you'),
  ).toBeVisible();
});

test('the landing hidden-gem card gives the 10% or more threshold', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText(/rent goes up 10% or more in a year/)).toBeVisible();
});

test('the rent increase banner says an amount may be owed, not that it is', async ({ page }) => {
  // María's rent went up 12%, which shows the rent increase banner.
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page.getByRole('alert').filter({ hasText: '30.01.085' })).toContainText(
    'you may be owed',
  );
});

test('the demo hub has the site header and a way home', async ({ page }) => {
  await page.goto('/demo');

  await expect(
    page.getByRole('banner').getByRole('link', { name: /PDX Benefits Navigator/ }),
  ).toHaveAttribute('href', '/');
});
