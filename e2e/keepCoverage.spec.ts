import { readFile } from 'node:fs/promises';

import { expect, test, type Locator, type Page, type Request } from '@playwright/test';

import { scenarios } from '../lib/scenarios';
import { SESSION_KEYS } from '../lib/sessionState';
import { installContrast, lowContrastText } from './contrast';
import { NARROW_WIDTHS, PHONE_HEIGHT, seedStorage } from './helpers';

/** The "keep your coverage" check: no key, nothing stored, nothing sent. */

const PATH = '/keep-coverage';
const STANDING_LINE = 'This is not legal advice. ODHS and OHA decide.';
const RESULT_HEADING = 'Here is where you appear to stand.';
const PDF_MAGIC = '%PDF-';

type Step =
  | { pick: string }
  | { tick: string }
  | { type: string }
  | { select: string };

const CHECKED_LINE = 'Checked against the official text on December 28, 2026.';
const OHP_DATES =
  'The rule starts January 1, 2027, but Oregon says no one will lose OHP for it through June 30, 2027.';

/** A parent of a 5-year-old on both programs: exempt on both after 8 questions. */
const PARENT: Step[] = [
  { pick: 'Both' },
  { type: '34' },
  { select: 'Multnomah' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'Yes' },
  { type: '5' },
];

/** The answers of a 30-year-old on SNAP only, in Multnomah County, up to the question about work hours. */
const ON_SNAP: Step[] = [
  { pick: 'SNAP food benefits' },
  { type: '30' },
  { select: 'Multnomah' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { tick: 'None of these' },
  { tick: 'None of these' },
  { pick: 'No' },
];

/** Works 30 hours a month for $480: short after 12 questions. */
const WORKER: Step[] = [...ON_SNAP, { type: '30' }, { type: '480' }, { tick: 'None of these' }];

/** Works 40 hours a month for $640: short on hours, but ODHS may count pay that high. */
const PAID_WORKER: Step[] = [...ON_SNAP, { type: '40' }, { type: '640' }, { tick: 'None of these' }];

/** On both programs, 30, no exemption, 30 hours a month for $480: short on SNAP, and exempt from the OHP rule only through SNAP. */
const ON_BOTH_AND_SHORT: Step[] = [
  { pick: 'Both' },
  { type: '30' },
  { select: 'Multnomah' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { tick: 'None of these' },
  { tick: 'None of these' },
  { pick: 'No' },
  { type: '30' },
  { type: '480' },
  { type: '480' },
  { tick: 'None of these' },
  { tick: 'None of these' },
];

/** On SNAP only, 30, not working, in a county Oregon lists as exempt through December 31, 2026. */
const IN_GILLIAM: Step[] = [
  { pick: 'SNAP food benefits' },
  { type: '30' },
  { select: 'Gilliam' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { tick: 'None of these' },
  { tick: 'None of these' },
  { pick: 'No' },
  { type: '0' },
  { tick: 'None of these' },
];

/** The last minutes of the listed year in Oregon, and the first minutes after it. Both are January 1 in UTC. */
const LAST_LISTED_EVENING = '2026-12-31T23:30:00-08:00';
const NEW_YEAR_MORNING = '2027-01-01T00:30:00-08:00';

/** The first minutes in Oregon after the last day it says nobody loses OHP for the rule. */
const SAFE_DAYS_OVER = '2027-07-01T00:30:00-07:00';

/** On OHP only, 30, not working, pregnant in the last 12 months: one open fact decides it. */
const RECENTLY_PREGNANT: Step[] = [
  { pick: 'Oregon Health Plan (OHP)' },
  { type: '30' },
  { pick: 'I was pregnant in the last 12 months' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { tick: 'None of these' },
  { tick: 'None of these' },
  { pick: 'No' },
  { type: '0' },
  { type: '0' },
  { tick: 'None of these' },
  { tick: 'None of these' },
];

/** On both programs, 30, not working, with a health problem: open for OHP, short for SNAP, a reason to claim on each. */
const ON_BOTH_WITH_HEALTH_PROBLEM: Step[] = [
  { pick: 'Both' },
  { type: '30' },
  { select: 'Multnomah' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { pick: 'No' },
  { tick: 'I have a health problem, of the body or mind, that makes it hard to work or do daily tasks' },
  { tick: 'None of these' },
  { pick: 'No' },
  { type: '0' },
  { type: '0' },
  { tick: 'None of these' },
  { tick: 'None of these' },
];

const HEALTH_QUESTION = 7;
const WORK_HOURS_QUESTION = 10;

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const { content, viewport } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(viewport);
}

async function start(page: Page): Promise<void> {
  await page.goto(PATH);
  await page.getByRole('button', { name: 'Start the check' }).click();
  await expect(page.getByText('Question 1', { exact: true })).toBeVisible();
}

async function next(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Next' }).click();
}

async function answer(page: Page, step: Step): Promise<void> {
  if ('pick' in step) await page.getByRole('radio', { name: step.pick, exact: true }).check();
  if ('tick' in step) await page.getByRole('checkbox', { name: step.tick, exact: true }).check();
  if ('type' in step) await page.getByRole('textbox').fill(step.type);
  if ('select' in step) await page.getByRole('combobox').selectOption(step.select);
  await next(page);
}

/** Answers the first `count` steps, checking the question number before each one. */
async function answerSteps(page: Page, steps: Step[], count = steps.length): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await expect(page.getByText(`Question ${i + 1}`, { exact: true })).toBeVisible();
    await answer(page, steps[i]);
  }
}

async function reachResult(page: Page, steps: Step[]): Promise<void> {
  await start(page);
  await answerSteps(page, steps);
  await expect(page.getByRole('heading', { level: 1, name: RESULT_HEADING })).toBeVisible();
}

/** Opens every closed disclosure, one click at a time, as a person would. */
async function openEverything(page: Page): Promise<void> {
  const closed = page.locator('details:not([open]) > summary');
  while ((await closed.count()) > 0) await closed.first().click();
}

/** The card that says where a person stands for one program, and what to do next. */
function programCard(page: Page, headline: string | RegExp) {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { level: 2, name: headline }) });
}

/** The card that holds everything else about one program, behind expanders. */
function moreAbout(page: Page, program: 'OHP' | 'SNAP') {
  return page.getByRole('region', { name: `More about ${program}` });
}

/** One expander, by its label. */
function expander(scope: Locator, label: string) {
  return scope.locator('details').filter({ has: scope.page().locator('summary', { hasText: new RegExp(`^${label}`) }) }).first();
}

async function open(scope: Locator, label: string): Promise<Locator> {
  const details = expander(scope, label);
  await details.locator('summary').first().click();
  await expect(details).toHaveAttribute('open', '');
  return details;
}

/** Records every storage write and cookie write a page makes, from its first script on. */
async function watchBrowserState(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const writes: string[] = [];
    Object.defineProperty(window, '__stateWrites', { value: writes });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      writes.push(`storage:${key}`);
      setItem.call(this, key, value);
    };
    const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    if (cookie?.get && cookie.set) {
      const { get, set } = cookie;
      Object.defineProperty(document, 'cookie', {
        get() {
          return get.call(document) as string;
        },
        set(value: string) {
          writes.push(`cookie:${value}`);
          set.call(document, value);
        },
      });
    }
  });
}

async function browserState(page: Page) {
  return page.evaluate(async () => ({
    writes: (window as unknown as { __stateWrites: string[] }).__stateWrites,
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    cookie: document.cookie,
    databases: (await indexedDB.databases()).map((db) => db.name),
  }));
}

const EMPTY_STATE = { writes: [], local: [], session: [], cookie: '', databases: [] };

async function downloadedBytes(page: Page, buttonName: string): Promise<{ name: string; bytes: Buffer }> {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: buttonName }).click();
  const download = await pending;
  const path = await download.path();
  return { name: download.suggestedFilename(), bytes: await readFile(path) };
}

/* ─────────────────────── Ways in ─────────────────────── */

test('the landing page links to the check', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('main').getByRole('link', { name: 'Take the two-minute check' }).click();

  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Do the new work rules apply to you?' })).toBeVisible();
  await expect(page.getByText('If you refresh or close the page, they are gone.')).toBeVisible();
  await expect(page.getByText(STANDING_LINE).first()).toBeVisible();
});

test('the OHP and SNAP result cards link to the check, and other cards do not', async ({ page }) => {
  await page.goto('/demo/maria');
  await expect(page).toHaveURL(/\/results$/);

  // The line is in every OHP and SNAP card, shown or folded away, and in no other card.
  // The demo plays its checking animation first.
  await expect(page.getByTestId('coverage-link-snap')).toHaveCount(1, { timeout: 30_000 });
  await expect(page.getByTestId('coverage-link-ohp')).toHaveCount(1);
  await expect(page.locator('[data-testid^="coverage-link-"]')).toHaveCount(2);

  const href = await page.getByTestId('coverage-link-snap').getByRole('link', { includeHidden: true }).getAttribute('href');
  expect(href).toBe(PATH);
});

test('a person with no key is offered the check from the key prompt', async ({ page }) => {
  await seedStorage(page, { [SESSION_KEYS.intake]: JSON.stringify(scenarios.maria) });
  await page.goto('/results');
  await expect(page.getByRole('button', { name: 'Add your API key' })).toBeVisible();

  await page.getByRole('link', { name: 'Take the two-minute check' }).click();

  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
});

test('the footer links to the check, and marks it as the current page there', async ({ page }) => {
  await page.goto('/about');
  const link = () => page.locator('footer.rc-container').getByRole('link', { name: /check the new work rules/ });
  await expect(link()).not.toHaveAttribute('aria-current', 'page');

  await link().click();

  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
  await expect(link()).toHaveAttribute('aria-current', 'page');
});

/* ─────────────────────── The two personas ─────────────────────── */

test('a parent of a young child on both programs appears exempt and can download a letter', async ({ page }) => {
  // Arrange and act
  await reachResult(page, PARENT);

  // Assert: one card per program, each with where the person stands and the one thing to do next.
  const ohp = programCard(page, 'You appear to be exempt from the OHP work rule.');
  const snap = programCard(page, 'You appear to be exempt from the SNAP work rule.');
  await expect(ohp.getByText('Appears exempt')).toBeVisible();
  await expect(ohp.getByText('Do this next')).toBeVisible();
  await expect(ohp.getByText('Make sure ODHS has your child listed in your home, with the right birth date.')).toBeVisible();
  await expect(snap.getByText('Make sure ODHS has your child on your SNAP case, with the right birth date.')).toBeVisible();
  await expect(ohp.getByRole('link', { name: '800-699-9075' })).toHaveAttribute('href', 'tel:800-699-9075');
  await expect(snap.getByRole('link', { name: '833-947-1694' })).toHaveAttribute('href', 'tel:833-947-1694');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  // The reason is one tap away, under "Why".
  const reason = moreAbout(page, 'OHP').getByText('You are the parent or caregiver of a child age 13 or younger.');
  await expect(reason).toBeHidden();
  const why = await open(moreAbout(page, 'OHP'), 'Why');
  await expect(reason).toBeVisible();
  await expect(why.getByText('Appears met')).toBeVisible();
  await open(moreAbout(page, 'SNAP'), 'Why');
  await expect(moreAbout(page, 'SNAP').getByText('You are responsible for a child under 14 who lives with you.')).toBeVisible();

  // Act: fill in a name and make the letter.
  await page.getByLabel('Your name').fill('Maria Ortega');
  const letter = await downloadedBytes(page, 'Make my exemption letter');

  // Assert
  expect(letter.name).toBe('exemption-letters.pdf');
  expect(letter.bytes.length).toBeGreaterThan(5_000);
  expect(letter.bytes.subarray(0, PDF_MAGIC.length).toString('latin1')).toBe(PDF_MAGIC);
  await expect(page.getByText('Your PDF is ready. Look in your downloads.')).toBeVisible();
});

test('a 30-year-old on SNAP working 30 hours a month appears short, and the gap is stated', async ({ page }) => {
  await reachResult(page, WORKER);

  const snap = programCard(page, 'The SNAP work rule appears to apply to you, and you appear to be short.');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(snap.getByText('Appears short')).toBeVisible();
  await expect(snap.getByText('30 of 80 hours a month')).toBeVisible();
  await expect(snap.getByText('Hours short: 50', { exact: true })).toBeVisible();
  await expect(snap.getByText('Call or visit ODHS soon.')).toBeVisible();
  await expect(snap.getByRole('link', { name: '833-947-1694' })).toBeVisible();
  await expect(page.getByText('For both programs')).toHaveCount(0);

  const more = moreAbout(page, 'SNAP');
  await open(more, 'Why');
  await expect(more.getByText('You appear to be short. Hours you still need: 50.')).toBeVisible();
  await expect(more.getByText('Appears not met').first()).toBeVisible();
  await open(more, 'Ways to meet the rule');
  await expect(more.getByText('Work more hours. You need 50 more a month to reach 80.')).toBeVisible();
});

/* ─────────────────────── Results that can end, and results we cannot tell ─────────────────────── */

test('on both programs and short on SNAP, the OHP card says it holds only while SNAP does, and SNAP comes first', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: PHONE_HEIGHT });
  await reachResult(page, ON_BOTH_AND_SHORT);
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));

  const snap = programCard(page, 'The SNAP work rule appears to apply to you, and you appear to be short.');
  const ohp = programCard(page, /^You appear to be exempt from the OHP work rule for now\./);

  // The SNAP card is the one to act on: it is first, it says so, and it shows the gap.
  await expect(page.getByRole('article').first()).toContainText('SNAP food benefits');
  await expect(snap.getByText('Start here. Your OHP result depends on SNAP.')).toBeInViewport({ ratio: 1 });
  await expect(snap.getByText('Appears short')).toBeVisible();
  await expect(snap.getByText('30 of 80 hours a month')).toBeInViewport({ ratio: 1 });
  await expect(snap.getByText('Hours short: 50', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(snap.getByText('Call or visit ODHS soon.')).toBeInViewport({ ratio: 1 });

  // The OHP card never says plain "exempt": the pill and the headline carry the condition.
  await expect(ohp.getByText('Appears exempt only while you get SNAP', { exact: true })).toBeVisible();
  await expect(ohp.getByText('Appears exempt', { exact: true })).toHaveCount(0);
  await expect(ohp.getByRole('heading', { level: 2 })).toHaveText(
    'You appear to be exempt from the OHP work rule for now. This lasts only while you get SNAP and the SNAP work rule applies to you.',
  );
  await expect(ohp.getByText(/^If your SNAP stops, the OHP work rule applies to you on its own\./)).toBeVisible();

  // Where the person would stand for OHP by itself is on the card, with nothing to open.
  await expect(ohp.getByText('30 of 80 hours a month')).toBeVisible();
  await expect(ohp.getByText('Hours short: 50', { exact: true })).toBeVisible();
  await expect(ohp.getByText(/^Do not count on SNAP alone to keep OHP\./)).toBeVisible();
  await expect(ohp.locator('details[open]')).toHaveCount(0);

  // The ways to meet the OHP rule are one tap away, and the SNAP route is not called a failure of the person.
  await open(moreAbout(page, 'OHP'), 'Ways to meet the rule');
  const why = await open(moreAbout(page, 'OHP'), 'Why');
  await expect(why.getByText('If that changes')).toBeVisible();
});

test('a parent exempt on both programs is not told a route they do not need is "not met"', async ({ page }) => {
  await reachResult(page, PARENT);

  const why = await open(moreAbout(page, 'OHP'), 'Why');

  await expect(why.getByText('Appears met').first()).toBeVisible();
  await expect(why.getByText('Another way. You do not need it.')).toBeVisible();
  await expect(why.getByText('Appears not met')).toHaveCount(0);
});

test('in a county on Oregon\u2019s exempt list, the result gives the date the list ends and says to check in January', async ({ page }) => {
  await page.clock.install({ time: new Date(LAST_LISTED_EVENING) });
  await reachResult(page, IN_GILLIAM);

  const snap = programCard(
    page,
    'The SNAP work rule does not appear to apply in Gilliam County through December 31, 2026. We cannot tell yet about 2027.',
  );

  await expect(snap.getByText('Does not appear to apply through December 31, 2026', { exact: true })).toBeVisible();
  await expect(snap.getByText(/^ODHS has not published the list of exempt counties for 2027\./)).toBeVisible();
  await expect(snap.getByText(/You appear to be short\. Hours you still need: 80\./)).toBeVisible();
  await expect(snap.getByText('Ask ODHS in January if your county is still on the exempt list. Then run this check again.')).toBeVisible();
  await expect(snap.getByRole('link', { name: '833-947-1694' })).toBeVisible();
  await expect(snap.locator('details[open]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Make my hours log' })).toBeVisible();
});

test('the day after the list ends, the same answers give an open result that names the county question', async ({ page }) => {
  await page.clock.install({ time: new Date(NEW_YEAR_MORNING) });
  await reachResult(page, IN_GILLIAM);

  const snap = programCard(page, 'We cannot tell yet if you meet the SNAP work rule.');

  await expect(snap.getByText('Cannot tell yet', { exact: true })).toBeVisible();
  await expect(snap.getByText(/^Whether the SNAP work rule applies in Gilliam County now\./)).toBeVisible();
  await expect(snap.getByText(/through December 31, 2026/)).toHaveCount(1);
  await expect(page.getByText(/does not appear to apply in Gilliam County/)).toHaveCount(0);
  await expect(snap.getByText('0 of 80 hours a month')).toBeVisible();
});

test('a result we cannot tell puts the fact that would settle it, and who to ask, right under the headline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: PHONE_HEIGHT });
  await reachResult(page, RECENTLY_PREGNANT);
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));

  const ohp = programCard(page, 'We cannot tell yet if you meet the OHP work rule.');
  const settles = ohp.getByRole('region', { name: 'What would settle it' });

  // Nothing is opened: the open fact, who to ask and the number are on the first screen.
  await expect(ohp.locator('details[open]')).toHaveCount(0);
  await expect(settles.getByText(/^Whether you had OHP while you were pregnant\./)).toBeInViewport({ ratio: 1 });
  await expect(settles.getByText('Ask ODHS.', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(settles.getByRole('link', { name: '800-699-9075' })).toBeInViewport({ ratio: 1 });
  await expect(ohp.getByRole('link', { name: '800-699-9075' })).toHaveCount(1);
  await expect(ohp.getByText('Hours that count for sure')).toBeVisible();
  await expect(ohp.getByText('Hours short: 80', { exact: true })).toBeVisible();

  // The papers fit an open result: an hours log and next steps, and a letter only for a reason the person ticks.
  await expect(page.getByRole('button', { name: 'Make my hours log' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make my next steps page' })).toBeVisible();
  const letter = page.getByRole('button', { name: 'Make my exemption letter' });
  const reason = page.getByRole('checkbox', { name: /^I was pregnant in the last 12 months/ });
  await expect(page.getByText('Tick each reason you want to claim. Leave one off if you are not sure it is true for you.')).toBeVisible();
  await expect(reason).not.toBeChecked();
  await expect(letter).toBeDisabled();
  await expect(page.getByText('Tick at least one reason to make the letter.')).toBeVisible();

  await reason.check();

  await expect(page.getByText('Tick at least one reason to make the letter.')).toHaveCount(0);
  const made = await downloadedBytes(page, 'Make my exemption letter');
  expect(made.bytes.subarray(0, PDF_MAGIC.length).toString('latin1')).toBe(PDF_MAGIC);
});

test('a letter is made only for a program with a reason ticked', async ({ page }) => {
  await reachResult(page, ON_BOTH_WITH_HEALTH_PROBLEM);

  // OHP is an open result, so its reasons wait to be ticked. SNAP is short, so its reason starts ticked.
  await expect(page.getByRole('checkbox', { name: /^I have a health problem that makes work or daily tasks hard/ })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^I have a health problem that makes work hard/ })).toBeChecked();
  const snapOnly = await downloadedBytes(page, 'Make my exemption letter');
  expect(snapOnly.name).toBe('exemption-letter-snap.pdf');

  await page.getByRole('checkbox', { name: /^I have a health problem that makes work or daily tasks hard/ }).check();
  const forBoth = await downloadedBytes(page, 'Make my exemption letter');
  expect(forBoth.name).toBe('exemption-letters.pdf');
});

test('pay that ODHS may count is an open result: "ask ODHS to count your pay" sits by the headline, with the hours gap', async ({ page }) => {
  await reachResult(page, PAID_WORKER);

  const snap = programCard(page, 'We cannot tell yet if you meet the SNAP work rule.');
  const settles = snap.getByRole('region', { name: 'What would settle it' });

  await expect(snap.getByText('Appears short')).toHaveCount(0);
  await expect(settles.getByText(/^Whether ODHS counts your pay of \$640 a month as meeting the rule\./)).toBeVisible();
  await expect(settles.getByText(/Ask ODHS to count your pay\.$/)).toBeVisible();
  await expect(settles.getByRole('link', { name: '833-947-1694' })).toBeVisible();
  await expect(snap.getByText('40 of 80 hours a month')).toBeVisible();
  await expect(snap.getByText('Hours short: 40', { exact: true })).toBeVisible();
  await expect(snap.locator('details[open]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Make my hours log' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make my exemption letter' })).toHaveCount(0);
});

test('a short result offers an hours log for a chosen month and a next steps page', async ({ page }) => {
  // The month picker follows today's date, so the month this test picks needs a fixed day.
  await page.clock.install({ time: new Date(LAST_LISTED_EVENING) });
  await reachResult(page, WORKER);
  await expect(page.getByRole('button', { name: 'Make my exemption letter' })).toHaveCount(0);

  await page.getByLabel('Month', { exact: true }).selectOption({ label: 'January 2027' });
  await page.getByRole('radio', { name: /Fill in what I told you/ }).check();
  const log = await downloadedBytes(page, 'Make my hours log');
  const steps = await downloadedBytes(page, 'Make my next steps page');

  expect(log.name).toBe('hours-log-2027-01.pdf');
  expect(log.bytes.subarray(0, PDF_MAGIC.length).toString('latin1')).toBe(PDF_MAGIC);
  expect(steps.name).toBe('what-to-do-next.pdf');
  expect(steps.bytes.length).toBeGreaterThan(5_000);
});

test('a name the PDF cannot print is reported next to the download button', async ({ page }) => {
  await reachResult(page, PARENT);

  await page.getByLabel('Your name').fill('Мария Ортега');
  await downloadedBytes(page, 'Make my next steps page');

  await expect(page.getByRole('status').filter({ hasText: 'We could not print your name.' })).toBeVisible();
});

/* ─────────────────────── What the result must always show ─────────────────────── */

test('the standing line is on the result and beside every download button', async ({ page }) => {
  await reachResult(page, PARENT);

  const buttons = page.getByRole('button', { name: /^Make my / });
  const count = await buttons.count();

  expect(count).toBe(2);
  await expect(page.getByRole('main').getByText(STANDING_LINE)).toHaveCount(count + 1);
  await expect(page.getByRole('main').getByText(STANDING_LINE).first()).toBeInViewport();
  for (let i = 0; i < count; i += 1) {
    await expect(buttons.nth(i).locator('xpath=..')).toContainText(STANDING_LINE);
  }
});

test('on a phone, the first screen says where the person stands and what to do next, for each program', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: PHONE_HEIGHT });
  await reachResult(page, PARENT);
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));

  const ohp = programCard(page, 'You appear to be exempt from the OHP work rule.');
  const snap = programCard(page, 'You appear to be exempt from the SNAP work rule.');

  await expect(page.getByText(STANDING_LINE).first()).toBeInViewport({ ratio: 1 });
  await expect(ohp.getByRole('heading', { level: 2 })).toBeInViewport({ ratio: 1 });
  await expect(ohp.getByText('Make sure ODHS has your child listed in your home')).toBeInViewport({ ratio: 1 });
  await expect(snap.getByRole('heading', { level: 2 })).toBeInViewport({ ratio: 1 });
  // The last line sits at the bottom edge, and how much of it shows depends on the
  // machine's font rendering. It has to start on the first screen, not fit whole.
  await expect(snap.getByText('Make sure ODHS has your child on your SNAP case')).toBeInViewport();
});

test('what both programs share is said once, in a block of its own', async ({ page }) => {
  await reachResult(page, PARENT);

  const both = page.getByRole('region', { name: 'For both programs' });

  await expect(both.getByText('Confirm this result with ODHS. Only they can decide your case.')).toBeVisible();
  await expect(page.getByText('Confirm this result with ODHS. Only they can decide your case.')).toHaveCount(1);
  await open(both, 'Proof to keep');
  await expect(both.getByText('Every letter ODHS sends you.')).toBeVisible();
  await expect(page.getByText('Every letter ODHS sends you.')).toHaveCount(1);
});

test('Oregon\u2019s OHP dates are on the OHP result with their source, before anything is opened', async ({ page }) => {
  // The promise not to close OHP has an end date, so this needs a fixed day.
  await page.clock.install({ time: new Date(LAST_LISTED_EVENING) });
  await reachResult(page, PARENT);
  const ohp = programCard(page, 'You appear to be exempt from the OHP work rule.');

  await expect(ohp.getByText(OHP_DATES)).toBeVisible();
  await expect(ohp.getByRole('link', { name: /Source: oregon\.gov, updated December 17, 2026/ })).toHaveAttribute(
    'href',
    /^https:\/\/www\.oregon\.gov\/oha\//,
  );
  await expect(programCard(page, 'You appear to be exempt from the SNAP work rule.').getByText(/June 30, 2027/)).toHaveCount(0);
});

test('once Oregon\u2019s promise not to close OHP has run out, the result stops making it', async ({ page }) => {
  await installContrast(page);
  await page.clock.install({ time: new Date(SAFE_DAYS_OVER) });
  await reachResult(page, PARENT);
  const ohp = programCard(page, 'You appear to be exempt from the OHP work rule.');

  await expect(ohp.getByText(/only through June 30, 2027\. That date has passed\. Ask ODHS what happens now\./)).toBeVisible();
  await expect(page.getByText(/no one will lose OHP/)).toHaveCount(0);
  await settle(page);
  expect(await lowContrastText(page)).toEqual([]);
});

test('checked law wording carries its date, and unsettled rules are flagged without opening anything', async ({ page }) => {
  await reachResult(page, PARENT);
  const snap = moreAbout(page, 'SNAP');

  // Closed: no draft warning anywhere, and the unsettled rules have a row of their own.
  await expect(page.getByText('Not yet checked')).toHaveCount(0);
  await expect(page.getByText(/working draft/)).toHaveCount(0);
  await expect(expander(snap, 'Not settled yet').locator('summary').first()).toBeVisible();
  await expect(expander(moreAbout(page, 'OHP'), 'Not settled yet').locator('summary').first()).toBeVisible();

  // Opened, a rule gives its quote, its citation, the day it was checked and a link to the source.
  const why = await open(snap, 'Why');
  await why.locator('summary', { hasText: 'The rule in the law\u2019s words' }).click();
  await expect(why.getByText('7 U.S.C. 2015(o)(3)(C)')).toBeVisible();
  await expect(why.getByText(CHECKED_LINE).first()).toBeVisible();
  await expect(why.getByText('We have not checked this wording against the official text yet.')).toHaveCount(0);
  await expect(why.getByRole('link', { name: /Read the official text/ }).first()).toHaveAttribute(
    'href',
    /^https:\/\/uscode\.house\.gov\//,
  );

  // The unsettled rule says what is not settled.
  const unsettled = await open(snap, 'Not settled yet');
  await expect(unsettled.getByText(/It has not published the list for 2027/).first()).toBeVisible();
});

test('every expander opens and closes from the keyboard', async ({ page }) => {
  await reachResult(page, WORKER);
  const more = moreAbout(page, 'SNAP');
  const labels = ['Why', 'Ways to meet the rule', 'What else to tell ODHS', 'Proof to keep', 'Timing', 'Not settled yet'];

  await expect(more.locator(':scope > details > summary')).toHaveText(labels.map((label) => new RegExp(`^${label}`)));
  for (const label of labels) {
    const details = expander(more, label);
    const summary = details.locator('summary').first();

    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(details).not.toHaveAttribute('open', '');
  }

  // Tab reaches the first one from the heading, so no expander needs a mouse.
  await page.getByRole('heading', { level: 2, name: 'More about SNAP' }).evaluate((heading) => {
    (heading as HTMLElement).tabIndex = -1;
    (heading as HTMLElement).focus();
  });
  await page.keyboard.press('Tab');
  await expect(expander(more, 'Why').locator('summary').first()).toBeFocused();
});

test('the letter adds the checked citations unless the person takes them off', async ({ page }) => {
  await reachResult(page, PARENT);

  const citations = page.getByRole('checkbox', { name: /Add the law citations to the letter/ });

  await expect(citations).toBeChecked();
  await expect(citations).toHaveAccessibleName(/We checked them against the official text on December 28, 2026/);
  await expect(page.getByText('We have not confirmed this name.')).toHaveCount(0);
  await expect(page.getByText('We have not confirmed this phone number.')).toHaveCount(0);
  await citations.uncheck();
  await expect(citations).not.toBeChecked();
});

test('what to do next lists Oregon\u2019s phone lines, the online account and how to report', async ({ page }) => {
  await reachResult(page, PARENT);
  const ways = page.getByRole('heading', { name: 'How to report your hours or an exemption' }).locator('xpath=..');

  await expect(ways.getByRole('link', { name: '800-699-9075' })).toHaveAttribute('href', 'tel:800-699-9075');
  await expect(ways.getByRole('link', { name: '833-947-1694' })).toHaveAttribute('href', 'tel:833-947-1694');
  await expect(ways.getByRole('link', { name: /benefits\.oregon\.gov/ })).toHaveAttribute('href', 'https://benefits.oregon.gov');
  await expect(ways.getByText(/Log in to your ONE account/)).toBeVisible();
  await expect(ways.getByText('Monday to Friday, 8 a.m. to 5 p.m. Pacific Time', { exact: false }).first()).toBeVisible();
  await expect(ways.getByText('PO Box 14015')).toBeVisible();
});

/* ─────────────────────── Moving through the questions ─────────────────────── */

test('Back shows the earlier answer again, for every kind of question', async ({ page }) => {
  // Arrange: answer up to the health question, a pick-all list.
  await start(page);
  await answerSteps(page, WORKER, HEALTH_QUESTION - 1);
  await page.getByRole('checkbox', { name: /I have a health problem/ }).check();
  await page.getByRole('checkbox', { name: /I get SSI/ }).check();
  await next(page);
  // SSI exempts a person from the SNAP rule, so the check ends here.
  await expect(page.getByRole('heading', { level: 1, name: RESULT_HEADING })).toBeVisible();

  // Act and assert: each step back shows what was answered.
  await page.getByRole('button', { name: 'Change my answers' }).click();
  await expect(page.getByText(`Question ${HEALTH_QUESTION}`, { exact: true })).toBeVisible();
  const back = page.getByRole('button', { name: 'Back' });
  await expect(page.getByRole('checkbox', { name: /I have a health problem/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /I get SSI/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'None of these' })).not.toBeChecked();
  await back.click();
  await expect(page.getByRole('radio', { name: 'No', exact: true })).toBeChecked();
  for (let i = 0; i < 3; i += 1) await back.click();
  await expect(page.getByRole('combobox')).toHaveValue('Multnomah');
  await back.click();
  await expect(page.getByRole('textbox')).toHaveValue('30');
  await back.click();
  await expect(page.getByRole('radio', { name: 'SNAP food benefits' })).toBeChecked();

  // Going forward again keeps the later answers too.
  await next(page);
  await expect(page.getByRole('textbox')).toHaveValue('30');
});

test('changing an answer from the result changes the result', async ({ page }) => {
  await reachResult(page, PARENT);

  await page.getByRole('button', { name: 'Change my answers' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('5');
  await page.getByRole('textbox').fill('15');
  await next(page);

  // A 15-year-old does not exempt the parent, so the check goes on to the next question.
  await expect(page.getByText('Question 9', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('each new question takes focus, and is named for its group of answers', async ({ page }) => {
  await start(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Which of these do you get now?' })).toBeFocused();
  await expect(page.getByRole('group', { name: 'Which of these do you get now?' })).toHaveAccessibleDescription(
    /OHP is the Oregon Health Plan/,
  );
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Oregon Health Plan (OHP)' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Both' })).toBeChecked();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { level: 1, name: 'How old are you?' })).toBeFocused();
  await expect(page.getByRole('progressbar', { name: 'Questions answered' })).toHaveAttribute('aria-valuenow', '1');
});

test('Next without an answer says what is missing and moves to the field', async ({ page }) => {
  await start(page);

  // A choice with nothing picked.
  await next(page);
  await expect(page.getByRole('alert').filter({ hasText: 'Pick one answer to go on.' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Oregon Health Plan (OHP)' })).toBeFocused();
  await expect(page.getByRole('group', { name: 'Which of these do you get now?' })).toHaveAccessibleDescription(
    /Pick one answer to go on/,
  );
  await page.getByRole('radio', { name: 'Both' }).check();
  await expect(page.getByText('Pick one answer to go on.')).toHaveCount(0);
  await next(page);

  // A number that is not a number, then one that is out of range.
  const age = page.getByRole('textbox', { name: 'How old are you?' });
  await age.fill('thirty');
  await next(page);
  await expect(age).toBeFocused();
  await expect(age).toHaveAttribute('aria-invalid', 'true');
  await expect(age).toHaveAccessibleDescription(/Type a number, using digits only/);
  await age.fill('130');
  await next(page);
  await expect(page.getByRole('alert').filter({ hasText: 'Type a number from 0 to 120.' })).toBeVisible();
  await expect(page.getByText('Question 2', { exact: true })).toBeVisible();
});

test('hours typed with a decimal comma are an error, not ten times the hours', async ({ page }) => {
  await start(page);
  await answerSteps(page, WORKER, WORK_HOURS_QUESTION - 1);
  const hours = page.getByRole('textbox');

  await hours.fill('37,5');
  await next(page);
  await expect(page.getByRole('alert').filter({ hasText: 'Type a number like 37.5 or 1,200.' })).toBeVisible();
  await expect(page.getByText(`Question ${WORK_HOURS_QUESTION}`, { exact: true })).toBeVisible();

  await hours.fill('37.5');
  await next(page);
  await expect(page.getByText(`Question ${WORK_HOURS_QUESTION + 1}`, { exact: true })).toBeVisible();
});

test('number questions ask a phone for a number pad', async ({ page }) => {
  await start(page);
  await answerSteps(page, WORKER, 1);
  await expect(page.getByRole('textbox')).toHaveAttribute('inputmode', 'numeric');

  await answer(page, WORKER[1]);
  for (let i = 2; i < WORK_HOURS_QUESTION - 1; i += 1) await answer(page, WORKER[i]);

  await expect(page.getByText(`Question ${WORK_HOURS_QUESTION}`, { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveAttribute('inputmode', 'decimal');
  await expect(page.getByRole('textbox')).toHaveAccessibleDescription(/hours a month/);
});

test('in a pick-all list, "None of these" and the other answers switch each other off', async ({ page }) => {
  await start(page);
  await answerSteps(page, WORKER, HEALTH_QUESTION - 1);
  const none = page.getByRole('checkbox', { name: 'None of these' });
  const treatment = page.getByRole('checkbox', { name: 'I go to a drug or alcohol treatment program' });

  await treatment.check();
  await none.check();
  await expect(treatment).not.toBeChecked();
  await treatment.check();

  await expect(none).not.toBeChecked();
});

test('a refresh clears every answer', async ({ page }) => {
  await reachResult(page, PARENT);
  await page.getByLabel('Your name').fill('Maria Ortega');

  await page.reload();

  await expect(page.getByRole('heading', { level: 1, name: 'Do the new work rules apply to you?' })).toBeVisible();
  await page.getByRole('button', { name: 'Start the check' }).click();
  await expect(page.getByText('Question 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Both' })).not.toBeChecked();
});

/* ─────────────────────── Nothing kept, nothing sent ─────────────────────── */

test('the whole check writes nothing to storage or cookies and sends nothing anywhere', async ({ page, baseURL, context }) => {
  // Arrange
  const origin = new URL(baseURL ?? '').origin;
  const requests: Request[] = [];
  page.on('request', (request) => requests.push(request));
  await watchBrowserState(page);

  // Act: both personas, every document, with personal details typed in.
  await reachResult(page, PARENT);
  await page.getByLabel('Your name').fill('Maria Ortega');
  await page.getByLabel('Case number or Oregon ID').fill('AB123456');
  await page.getByText('Add your birth date, phone or address').click();
  await expect(page.getByLabel('Date of birth')).toBeVisible();
  await page.getByLabel('Date of birth').fill('1992-04-05');
  await page.getByLabel('Phone number').fill('503-555-0142');
  await page.getByLabel('Mailing address').fill('12 Main St\nPortland, OR 97202');
  await page.getByRole('checkbox', { name: /I will send proof with the letter/ }).check();
  await expect(page.getByRole('checkbox', { name: /Add the law citations to the letter/ })).toBeChecked();
  await openEverything(page);
  await downloadedBytes(page, 'Make my exemption letter');
  await downloadedBytes(page, 'Make my next steps page');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Start the check' }).click();
  await answerSteps(page, WORKER);
  await expect(page.getByRole('heading', { level: 1, name: RESULT_HEADING })).toBeVisible();
  await downloadedBytes(page, 'Make my hours log');
  await page.getByRole('button', { name: 'Change my answers' }).click();
  await page.getByRole('button', { name: 'Back' }).click();

  // Assert: nothing was written, at any point.
  expect(await browserState(page)).toEqual(EMPTY_STATE);
  expect(await context.cookies()).toEqual([]);
  expect(page.url()).toBe(`${origin}${PATH}`);

  // Assert: every request stayed on this site, and none carried anything.
  expect(requests.length).toBeGreaterThan(0);
  const leaving = requests.map((request) => request.url()).filter((url) => new URL(url).origin !== origin);
  const withBody = requests.filter((request) => request.postData() !== null).map((request) => request.url());
  const notGet = requests.filter((request) => request.method() !== 'GET').map((request) => request.url());
  const withAnswers = requests.map((request) => request.url()).filter((url) => /Maria|Ortega|AB123456|Multnomah/i.test(url));
  expect(leaving).toEqual([]);
  expect(withBody).toEqual([]);
  expect(notGet).toEqual([]);
  expect(withAnswers).toEqual([]);
});

/* ─────────────────────── Phones ─────────────────────── */

for (const width of NARROW_WIDTHS) {
  test(`the check fits a ${width}px screen from the first screen to the result`, async ({ page }) => {
    await page.setViewportSize({ width, height: PHONE_HEIGHT });

    await page.goto(PATH);
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'Start the check' }).click();
    for (let i = 0; i < WORKER.length; i += 1) {
      await expect(page.getByText(`Question ${i + 1}`, { exact: true })).toBeVisible();
      await expectNoSidewaysScroll(page);
      await answer(page, WORKER[i]);
    }
    await expect(page.getByRole('heading', { level: 1, name: RESULT_HEADING })).toBeVisible();
    await expectNoSidewaysScroll(page);

    // Long citations and quotes must wrap too.
    await openEverything(page);
    await expectNoSidewaysScroll(page);
  });

  test(`the letter form fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: PHONE_HEIGHT });

    await reachResult(page, PARENT);
    await page.getByText('Add your birth date, phone or address').click();
    await page.getByLabel('Mailing address').fill('12345 Southeast Division Street Apartment 5\nPortland, OR 97202');

    await expectNoSidewaysScroll(page);
  });
}

/* ─────────────────────── Contrast ─────────────────────── */

test.describe('text contrast', () => {
  test.beforeEach(async ({ page }) => {
    await installContrast(page);
  });

  test('the first screen meets its required contrast', async ({ page }) => {
    await page.goto(PATH);
    await settle(page);

    expect(await lowContrastText(page)).toEqual([]);
  });

  test('a choice question with an answer picked and a number question with an error meet it', async ({ page }) => {
    await start(page);
    await page.getByRole('radio', { name: 'Both' }).check();
    await settle(page);
    expect(await lowContrastText(page)).toEqual([]);

    await next(page);
    await page.getByRole('textbox').fill('abc');
    await next(page);
    await expect(page.getByRole('alert').filter({ hasText: 'Type a number' })).toBeVisible();
    await settle(page);
    expect(await lowContrastText(page)).toEqual([]);
  });

  test('a pick-all question and the county list meet it', async ({ page }) => {
    await start(page);
    await answerSteps(page, WORKER, 2);
    await settle(page);
    expect(await lowContrastText(page)).toEqual([]);

    for (let i = 2; i < HEALTH_QUESTION - 1; i += 1) await answer(page, WORKER[i]);
    await page.getByRole('checkbox', { name: 'None of these' }).check();
    await settle(page);
    expect(await lowContrastText(page)).toEqual([]);
  });

  for (const [name, steps] of [
    ['exempt', PARENT],
    ['short', WORKER],
    ['exempt only through SNAP', ON_BOTH_AND_SHORT],
    ['dated', IN_GILLIAM],
    ['open', RECENTLY_PREGNANT],
  ] as const) {
    test(`the ${name} result meets it, with every rule and form opened`, async ({ page }) => {
      // The dated result exists only while the county list is in force.
      if (name === 'dated') await page.clock.install({ time: new Date(LAST_LISTED_EVENING) });
      await reachResult(page, [...steps]);
      await settle(page);
      expect(await lowContrastText(page)).toEqual([]);

      await openEverything(page);
      await downloadedBytes(page, 'Make my next steps page');
      await expect(page.getByText('Your PDF is ready. Look in your downloads.')).toBeVisible();
      await settle(page);

      expect(await lowContrastText(page)).toEqual([]);
    });
  }
});
