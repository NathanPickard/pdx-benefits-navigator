import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { coverageBundle, type CoverageBundle } from '../components/coverage/bundles';
import { COVERAGE_COPY } from '../components/coverage/copy';
import { fill } from '../lib/coverage';
import { NARROW_WIDTHS, PHONE_HEIGHT } from './helpers';

/**
 * The "keep your coverage" check in Spanish and Vietnamese. The wording comes
 * from fixed bundles in the build: no key, no request, nothing stored. The
 * language lives in the address (`?lang=`), and nowhere else.
 */

const PATH = '/keep-coverage';
const LANGUAGE_NAMES = { en: 'English', es: 'Espa\u00F1ol', vi: 'Ti\u1EBFng Vi\u1EC7t' } as const;
const TRANSLATED = ['es', 'vi'] as const;
type Translated = (typeof TRANSLATED)[number];

type Step = { pick: string } | { tick: string } | { type: string } | { select: string };

/** A parent of a 5-year-old on both programs: exempt on both after 8 questions. */
function parentSteps({ strings }: CoverageBundle): Step[] {
  const { questions } = strings;
  return [
    { pick: questions.benefits.options.both },
    { type: '34' },
    { select: 'Multnomah' },
    { pick: questions.pregnancy.options.no },
    { pick: questions.medicare.options.no },
    { pick: questions.tribal.options.no },
    { pick: questions.caresForChild.options.yes },
    { type: '5' },
  ];
}

/** On SNAP only, 30, working 30 hours a month for $480: short after 12 questions. */
function workerSteps({ strings }: CoverageBundle): Step[] {
  const { questions, noneOfThese } = strings;
  return [
    { pick: questions.benefits.options.snap },
    { type: '30' },
    { select: 'Multnomah' },
    { pick: questions.pregnancy.options.no },
    { pick: questions.tribal.options.no },
    { pick: questions.caresForChild.options.no },
    { tick: noneOfThese },
    { tick: noneOfThese },
    { pick: questions.school.options.none },
    { type: '30' },
    { type: '480' },
    { tick: noneOfThese },
  ];
}

function questionLabel(bundle: CoverageBundle, n: number): string {
  return fill(bundle.copy.question.progress, { n });
}

async function answer(page: Page, bundle: CoverageBundle, step: Step): Promise<void> {
  if ('pick' in step) await page.getByRole('radio', { name: step.pick, exact: true }).check();
  if ('tick' in step) await page.getByRole('checkbox', { name: step.tick, exact: true }).check();
  if ('type' in step) await page.getByRole('textbox').fill(step.type);
  if ('select' in step) await page.getByRole('combobox').selectOption(step.select);
  await page.getByRole('button', { name: bundle.copy.question.next, exact: true }).click();
}

async function answerSteps(page: Page, bundle: CoverageBundle, steps: Step[], from = 0, to = steps.length): Promise<void> {
  for (let i = from; i < to; i += 1) {
    await expect(page.getByText(questionLabel(bundle, i + 1), { exact: true })).toBeVisible();
    await answer(page, bundle, steps[i]);
  }
}

async function openIn(page: Page, language: Translated): Promise<CoverageBundle> {
  const bundle = coverageBundle(language);
  await page.goto(`${PATH}?lang=${language}`);
  await expect(page.getByRole('heading', { level: 1, name: bundle.copy.intro.title })).toBeVisible();
  return bundle;
}

async function startIn(page: Page, language: Translated): Promise<CoverageBundle> {
  const bundle = await openIn(page, language);
  await page.getByRole('button', { name: bundle.copy.intro.start }).click();
  await expect(page.getByText(questionLabel(bundle, 1), { exact: true })).toBeVisible();
  return bundle;
}

function languageButton(page: Page, bundle: CoverageBundle, language: keyof typeof LANGUAGE_NAMES) {
  return page
    .getByRole('group', { name: bundle.copy.language.choose })
    .getByRole('button', { name: LANGUAGE_NAMES[language], exact: true });
}

async function openEverything(page: Page): Promise<void> {
  const closed = page.locator('details:not([open]) > summary');
  while ((await closed.count()) > 0) await closed.first().click();
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const { content, viewport } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(viewport);
}

/** Every request the page makes that does not go to the site itself. */
function watchOutsideRequests(page: Page, baseURL: string | undefined): string[] {
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (baseURL && !url.startsWith(baseURL) && !url.startsWith('data:') && !url.startsWith('blob:')) outside.push(url);
  });
  return outside;
}

test('the bundles under test are the translated ones', () => {
  for (const language of TRANSLATED) {
    expect(coverageBundle(language).language).toBe(language);
    expect(coverageBundle(language).copy.intro.title).not.toBe(COVERAGE_COPY.intro.title);
  }
});

for (const language of TRANSLATED) {
  test.describe(`the check in ${LANGUAGE_NAMES[language]}`, () => {
    test('?lang= opens it in that language, marks the page, and says the wording is a machine translation', async ({ page }) => {
      const bundle = await openIn(page, language);

      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.getByText(bundle.copy.language.notice)).toBeVisible();
      await expect(languageButton(page, bundle, language)).toHaveAttribute('aria-pressed', 'true');
      await expect(languageButton(page, bundle, 'en')).toHaveAttribute('aria-pressed', 'false');
      await expect(page.getByRole('button', { name: bundle.copy.intro.start })).toBeVisible();
      await expect(page.getByText(COVERAGE_COPY.intro.title)).toHaveCount(0);
      await expect(page.getByRole('contentinfo').getByText(bundle.copy.footerNote)).toBeVisible();
    });

    test('a person can run the check through to a result, with no key and no request to anyone else', async ({ page, baseURL }) => {
      const outside = watchOutsideRequests(page, baseURL);
      const bundle = await startIn(page, language);
      const { copy, strings } = bundle;

      await answerSteps(page, bundle, parentSteps(bundle));

      // The result, in the language of the page.
      await expect(page.getByRole('heading', { level: 1, name: copy.result.title })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: strings.headlines.ohp.exempt })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: strings.headlines.snap.exempt })).toBeVisible();
      await expect(page.getByText(copy.standingLine).first()).toBeVisible();
      await expect(page.getByText(COVERAGE_COPY.result.title)).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page).toHaveURL(new RegExp(`${PATH}\\?lang=${language}$`));

      // The papers are in English, and the page says so.
      await expect(page.getByText(copy.papers.inEnglish)).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: copy.papers.title })).toBeVisible();

      // The law's own words stay in English, marked as English, with a line that says so.
      await openEverything(page);
      await expect(page.getByText(copy.rule.quotesInEnglish).first()).toBeVisible();
      const quote = page.locator('blockquote').first();
      await expect(quote).toHaveAttribute('lang', 'en');
      await expect(page.locator('blockquote:not([lang="en"])')).toHaveCount(0);

      // A paper is still made on the device.
      const pending = page.waitForEvent('download');
      await page.getByRole('button', { name: copy.papers.steps.button }).click();
      const download = await pending;
      const bytes = await readFile(await download.path());
      expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(download.suggestedFilename()).toMatch(/^[a-z-]+\.pdf$/);
      await expect(page.getByText(copy.papers.done)).toBeVisible();

      expect(outside).toEqual([]);
      const stored = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookie: document.cookie }));
      expect(stored).toEqual({ local: [], session: [], cookie: '' });
    });

    test('a short result writes numbers the US way and a wrong number gets an error in the language', async ({ page }) => {
      const bundle = await startIn(page, language);
      const { copy } = bundle;
      const steps = workerSteps(bundle);

      await answerSteps(page, bundle, steps, 0, 9);
      await page.getByRole('textbox').fill('37,5');
      await page.getByRole('button', { name: copy.question.next, exact: true }).click();
      await expect(page.getByRole('main').getByRole('alert')).toHaveText(copy.question.errors.separators);
      await answerSteps(page, bundle, steps, 9);

      await expect(page.getByRole('heading', { level: 1, name: copy.result.title })).toBeVisible();
      await expect(page.getByText(fill(copy.result.hours, { counted: '30', required: '80' }), { exact: true })).toBeVisible();
      await expect(page.getByText(fill(copy.result.hoursShort, { short: '50' }), { exact: true })).toBeVisible();
      await openEverything(page);
      await expect(page.getByText('$217.50').first()).toBeVisible();
      await expect(page.getByRole('main')).not.toContainText(/217,50|\{\w+\}/);
    });

    test('leaving the check puts the page language back to English', async ({ page }) => {
      const bundle = await openIn(page, language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);

      // A link inside the app, so the root layout and its <html> stay in place.
      await page.getByRole('main').getByRole('link', { name: bundle.copy.backHome }).click();
      await expect(page).toHaveURL(/\/$/);

      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });

    for (const width of NARROW_WIDTHS) {
      test(`nothing scrolls sideways at ${width}px, on a question or on the result`, async ({ page }) => {
        await page.setViewportSize({ width, height: PHONE_HEIGHT });
        const bundle = await startIn(page, language);
        await expectNoSidewaysScroll(page);

        await answerSteps(page, bundle, workerSteps(bundle));
        await expect(page.getByRole('heading', { level: 1, name: bundle.copy.result.title })).toBeVisible();
        await openEverything(page);

        await expectNoSidewaysScroll(page);
      });
    }
  });
}

test('switching language in the middle of the check keeps the answers, the place and what is half typed', async ({ page }) => {
  const english = coverageBundle('en');
  const spanish = coverageBundle('es');
  const vietnamese = coverageBundle('vi');
  const steps = parentSteps(english);

  // Arrange: three questions answered in English, and the fourth half answered.
  await page.goto(PATH);
  await page.getByRole('button', { name: english.copy.intro.start }).click();
  await answerSteps(page, english, steps, 0, 3);
  await expect(page.getByText(questionLabel(english, 4), { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: english.strings.questions.pregnancy.options.no, exact: true }).check();

  // Act
  await languageButton(page, english, 'es').click();

  // Assert: the same question, in Spanish, with the same choice still made.
  await expect(page).toHaveURL(new RegExp(`${PATH}\\?lang=es$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByText(questionLabel(spanish, 4), { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: spanish.strings.questions.pregnancy.text })).toBeVisible();
  await expect(page.getByRole('radio', { name: spanish.strings.questions.pregnancy.options.no, exact: true })).toBeChecked();
  await expect(page.getByText(spanish.copy.language.notice)).toBeVisible();

  // The earlier answers are still there.
  await page.getByRole('button', { name: spanish.copy.question.back, exact: true }).click();
  await expect(page.getByRole('combobox')).toHaveValue('Multnomah');
  await page.getByRole('button', { name: spanish.copy.question.back, exact: true }).click();
  await expect(page.getByRole('textbox')).toHaveValue('34');
  await page.getByRole('button', { name: spanish.copy.question.next, exact: true }).click();
  await page.getByRole('button', { name: spanish.copy.question.next, exact: true }).click();

  // The rest is answered in Spanish, and the result is the one the English answers lead to.
  await answerSteps(page, spanish, parentSteps(spanish), 3);
  await expect(page.getByRole('heading', { level: 1, name: spanish.copy.result.title })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: spanish.strings.headlines.ohp.exempt })).toBeVisible();

  // On the result: what is typed for the papers survives a switch too.
  await page.getByLabel(spanish.copy.papers.details.name).fill('Maria Ortega');
  await languageButton(page, spanish, 'vi').click();
  await expect(page).toHaveURL(new RegExp(`${PATH}\\?lang=vi$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { level: 1, name: vietnamese.copy.result.title })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: vietnamese.strings.headlines.snap.exempt })).toBeVisible();
  await expect(page.getByLabel(vietnamese.copy.papers.details.name)).toHaveValue('Maria Ortega');

  // Back to English: the plain address, and no translation notice.
  await languageButton(page, vietnamese, 'en').click();
  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: english.copy.result.title })).toBeVisible();
  await expect(page.getByLabel(english.copy.papers.details.name)).toHaveValue('Maria Ortega');
  await expect(page.getByText(vietnamese.copy.language.notice)).toHaveCount(0);
  await expect(page.getByText(english.copy.language.notice)).toHaveCount(0);
  await expect(page.getByText(english.copy.papers.inEnglish)).toHaveCount(0);
});

test('an error on a question follows the language when it is switched', async ({ page }) => {
  const english = coverageBundle('en');
  const spanish = coverageBundle('es');
  await page.goto(PATH);
  await page.getByRole('button', { name: english.copy.intro.start }).click();
  await page.getByRole('button', { name: english.copy.question.next, exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(english.copy.question.errors.pickOne);

  await languageButton(page, english, 'es').click();

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(spanish.copy.question.errors.pickOne);
});

test('switching language adds no history entry, stores nothing, and does not ask the server for the page again', async ({ page, baseURL }) => {
  const english = coverageBundle('en');
  await page.goto('/');
  await page.goto(PATH);
  await expect(languageButton(page, english, 'es')).toBeVisible();
  // The browser may still fetch the site's own script files, and the pages
  // the links on screen lead to. Nothing asks for this page again, nothing
  // carries the language, and nothing leaves the site.
  const requests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin !== new URL(baseURL ?? '').origin || url.pathname === PATH || url.search.includes('lang')) {
      requests.push(request.url());
    }
  });

  await languageButton(page, english, 'es').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  expect(requests).toEqual([]);
  const stored = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookie: document.cookie }));
  expect(stored).toEqual({ local: [], session: [], cookie: '' });
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test('English has no translation notice, and a language the check does not have opens in English', async ({ page }) => {
  await page.goto(PATH);
  await expect(page.getByRole('heading', { level: 1, name: COVERAGE_COPY.intro.title })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByText(COVERAGE_COPY.language.notice)).toHaveCount(0);
  await expect(page.getByRole('group', { name: COVERAGE_COPY.language.choose }).getByRole('button')).toHaveCount(3);

  await page.goto(`${PATH}?lang=fr`);
  await expect(page.getByRole('heading', { level: 1, name: COVERAGE_COPY.intro.title })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByText(COVERAGE_COPY.language.notice)).toHaveCount(0);
});

test('a reload keeps the language, which is in the address, and not the answers, which are nowhere', async ({ page }) => {
  const bundle = await startIn(page, 'vi');
  await answerSteps(page, bundle, parentSteps(bundle), 0, 2);
  await expect(page.getByText(questionLabel(bundle, 3), { exact: true })).toBeVisible();

  await page.reload();

  await expect(page.getByRole('heading', { level: 1, name: bundle.copy.intro.title })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});
