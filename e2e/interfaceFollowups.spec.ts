import { expect, test, type Page } from '@playwright/test';

import { DEMO_FIXTURES } from '../lib/demoFixtures';
import { LANGUAGES } from '../lib/i18n';
import { PROGRAMS } from '../lib/programs';
import { scenarios } from '../lib/scenarios';
import {
  API_KEY_STORAGE_KEY,
  FAKE_API_KEY,
  PHONE_HEIGHT,
  goToIntakeStep,
  mockTranslation,
  seedDemoResults,
} from './helpers';

/** The WCAG reflow minimum. */
const REFLOW_WIDTH = 320;
/** A wide laptop, where an uncapped paragraph runs longest. */
const WIDE_SCREEN = { width: 1440, height: 900 };
/** The most characters a line of running text may hold; 60 to 75 reads best. */
const MAX_LINE_CHARS = 80;
/** A spinner slower than this reads as stuck. */
const MAX_SPIN_SECONDS = 2;
/** The intake step that asks about citizenship. */
const ABOUT_YOU_STEP = 4;
/** Put in front of every interface string by the mocked translation. */
const TRANSLATED_MARK = 'ZZ';
/** How long a new tab may take to open. */
const NEW_TAB_TIMEOUT_MS = 5_000;

/** Every string value inside `value`, however deeply nested. */
function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringsIn);
  return [];
}

/**
 * Marks each run of words in an interface string as translated. A template's
 * placeholders stay as they are, and the words on each side are marked, since
 * the page may render them as separate pieces.
 */
function markTranslated(english: string): string {
  return english
    .split(/(\{\w+\})/)
    .map((part) => (part.startsWith('{') || !/\p{L}/u.test(part) ? part : `${TRANSLATED_MARK} ${part}`))
    .join('');
}

/** Opens James's demo results with a key saved, then switches them to Spanish. */
async function openTranslatedResults(page: Page): Promise<void> {
  await mockTranslation(page, markTranslated);
  await seedDemoResults(page, 'james', {}, { [API_KEY_STORAGE_KEY]: FAKE_API_KEY });
  await page.goto('/results');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByText(`${TRANSLATED_MARK} Translated by AI`)).toBeVisible();
}

/* ─────────────────────── Motion ─────────────────────── */

test('a loading spinner keeps turning when reduced motion is on', async ({ page }) => {
  // Arrange: the packet request never answers, so the button stays loading.
  await page.route('**/api/packet', () => new Promise(() => {}));
  await seedDemoResults(page, 'james');
  await page.goto('/results');

  // Act
  await page.getByRole('button', { name: /Download packet/ }).click();
  const spinner = page.locator('main .animate-spin');
  await expect(spinner).toBeVisible();

  // Assert
  const animation = await spinner.evaluate((el) => {
    const style = getComputedStyle(el);
    return { iterations: style.animationIterationCount, seconds: parseFloat(style.animationDuration) };
  });
  expect(animation.iterations).toBe('infinite');
  expect(animation.seconds).toBeGreaterThan(0.1);
  expect(animation.seconds).toBeLessThanOrEqual(MAX_SPIN_SECONDS);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

/* ─────────────────────── Type ─────────────────────── */

test('the About page sets its quotation in a face that has a real italic', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(() => document.fonts.ready);

  const hasItalicFace = await page.locator('main em').first().evaluate((el) => {
    const unquote = (name: string) => name.trim().replace(/^["']|["']$/g, '');
    const family = unquote(getComputedStyle(el).fontFamily.split(',')[0]);
    return [...document.fonts].some(
      (face) => unquote(face.family) === family && face.style === 'italic',
    );
  });

  expect(hasItalicFace).toBe(true);
});

test('running text on the results page stays a readable width on a wide screen', async ({ page }) => {
  // Arrange
  await page.setViewportSize(WIDE_SCREEN);
  await seedDemoResults(page, 'maria');

  // Act
  await page.goto('/results');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();

  // Assert: the longest line in any block of text. A block is the nearest
  // ancestor that is not inline, so a row of separate columns is not one line.
  const lines = await page.evaluate(() => {
    const textBlocks = (): Element[] => {
      const blocks = new Set<Element>();
      const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        let block = node.parentElement;
        while (block && getComputedStyle(block).display === 'inline') block = block.parentElement;
        if (block) blocks.add(block);
      }
      return [...blocks];
    };
    const longestLine = (el: Element): number => {
      const fontSize = parseFloat(getComputedStyle(el).fontSize);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let best = 0;
      let count = 0;
      let lineTop = -Infinity;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const length = node.textContent?.length ?? 0;
        for (let i = 0; i < length; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getBoundingClientRect();
          if (rect.width === 0) continue;
          // A character more than half a line lower starts a new line.
          if (rect.top - lineTop > fontSize / 2) {
            lineTop = rect.top;
            count = 0;
          }
          count += 1;
          best = Math.max(best, count);
        }
      }
      return best;
    };
    const blocks = textBlocks();
    return blocks
      .filter((el) => !blocks.some((other) => other !== el && el.contains(other)))
      .map((el) => ({ chars: longestLine(el), startsWith: (el.textContent ?? '').slice(0, 50) }));
  });
  expect(lines.filter((block) => block.chars > MAX_LINE_CHARS)).toEqual([]);
});

/* ─────────────────────── One word for one thing ─────────────────────── */

test('a parent with one child is not shown a range that counts larger households', async ({ page }) => {
  // Arrange: an analysis with an ERDC estimate, whose published maximum is for four children.
  const estimate = DEMO_FIXTURES.maria.matches.find((m) => m.program_id === 'erdc');
  expect(estimate?.eligible && estimate.estimated_annual_value).toBeGreaterThan(0);
  await seedDemoResults(page, 'maria', { household_size: 2, num_children: 1, children_ages: [3] });

  // Act
  await page.goto('/results');

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toContainText('$');
  await expect(page.getByText(/likely range/i)).toHaveCount(0);
});

test('the citizenship question spells out permanent residency', async ({ page }) => {
  await page.setViewportSize({ width: REFLOW_WIDTH, height: PHONE_HEIGHT });

  await goToIntakeStep(page, ABOUT_YOU_STEP);

  const choice = page.getByRole('button', { name: 'Green card holder' });
  await expect(choice).toBeVisible();
  await expect(page.getByText('LPR', { exact: true })).toHaveCount(0);
  // The longer label still fits its button on the narrowest screen.
  expect(await choice.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('the child age hint says what ERDC is', async ({ page }) => {
  await page.goto('/intake');

  // The hint belongs to the ages field, which appears with the first child.
  await page.getByRole('button', { name: 'Add a child' }).click();

  await expect(page.getByText(/child care help \(ERDC\)/)).toBeVisible();
});

test('the demo hub spells out permanent residency', async ({ page }) => {
  await page.goto('/demo');

  await expect(page.getByText('Spanish · green card holder')).toBeVisible();
});

test('a message that points to the key button calls it the API key button', async ({ page }) => {
  // Arrange: demo results need no key.
  await seedDemoResults(page, 'james');
  await page.goto('/results');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();

  // Act
  await page.getByRole('button', { name: 'Español' }).click();

  // Assert
  await expect(page.getByText(/the API key button at the top of the page/)).toBeVisible();
});

/* ─────────────────────── Translated results ─────────────────────── */

test('every label on a translated results page comes from the translation', async ({ page }) => {
  // Arrange: text that is the household's or a program's own data stays as it is.
  const dataText = [
    ...stringsIn(DEMO_FIXTURES.james),
    ...stringsIn(PROGRAMS),
    ...stringsIn(scenarios.james),
    ...LANGUAGES.map((language) => language.label),
  ];

  // Act
  await openTranslatedResults(page);

  // Assert
  const untranslated = await page.evaluate(
    ({ mark, known }) => {
      const months = Array.from({ length: 12 }, (_, month) =>
        new Intl.DateTimeFormat(document.documentElement.lang, {
          month: 'short',
          timeZone: 'UTC',
        }).format(new Date(Date.UTC(2026, month, 1))),
      );
      const isDate = (text: string) =>
        months.includes(text) || months.includes(text.replace(/^\d{1,2} | \d{4}$/g, ''));
      const walker = document.createTreeWalker(
        document.querySelector('main')!,
        NodeFilter.SHOW_TEXT,
      );
      const found: string[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = (node.textContent ?? '').trim();
        if (!/\p{L}{3,}/u.test(text)) continue;
        if (node.parentElement?.getClientRects().length === 0) continue;
        if (text.includes(mark) || isDate(text)) continue;
        if (known.some((value) => value.includes(text))) continue;
        found.push(text);
      }
      return [...new Set(found)];
    },
    { mark: TRANSLATED_MARK, known: dataText },
  );
  expect(untranslated).toEqual([]);
});

test('the coverage check opens in a new tab, so the translation is kept and not paid for twice', async ({ page }) => {
  // Arrange
  let translationRequests = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().startsWith('https://api.anthropic.com/')) translationRequests += 1;
  });
  await openTranslatedResults(page);
  const link = page.getByTestId('coverage-link-ohp').getByRole('link', { includeHidden: true });
  await expect(link).toHaveAccessibleName(/opens in a new tab/);

  // Act: the card may be folded away, so the click does not depend on where it is on screen.
  const popup = page.waitForEvent('popup', { timeout: NEW_TAB_TIMEOUT_MS });
  await link.dispatchEvent('click');
  const check = await popup;

  // Assert
  // The check opens in the language the results are showing in.
  await expect(check).toHaveURL(/\/keep-coverage\?lang=es$/);
  await expect(check.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page).toHaveURL(/\/results$/);
  await expect(page.getByText(`${TRANSLATED_MARK} Translated by AI`)).toBeVisible();
  expect(translationRequests).toBe(1);
});

test('leaving translated results sets the page language back to English', async ({ page }) => {
  // Arrange
  await openTranslatedResults(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  // Act: a link inside the app, so the root layout and its <html> stay in place.
  await page.getByRole('banner').locator('a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);

  // Assert
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('every accessible name on a translated results page comes from the translation', async ({ page }) => {
  await openTranslatedResults(page);

  // Assert: names set with aria-label, in the page body and on the language switch.
  const untranslated = await page.evaluate(
    (mark) =>
      [...document.querySelectorAll('main [aria-label], [role="group"][aria-label]')]
        .map((el) => el.getAttribute('aria-label') ?? '')
        .filter((label) => !label.startsWith(mark)),
    TRANSLATED_MARK,
  );
  // Each language is named in its own language, so those stay as they are.
  const languageNames = LANGUAGES.map((language) => language.label);
  expect(untranslated.filter((label) => !languageNames.includes(label))).toEqual([]);
});

test('the sort and filter controls are named for programs', async ({ page }) => {
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  await expect(page.getByRole('group', { name: 'Sort programs' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Filter programs' })).toBeVisible();
});

test('the progress bar is named for what it measures and says how far along it is', async ({ page }) => {
  await seedDemoResults(page, 'maria');

  await page.goto('/results');

  const bar = page.getByRole('progressbar', { name: 'Application progress' });
  await expect(bar).toHaveAttribute('aria-valuetext', /^0 of \d+ applied$/);
});
