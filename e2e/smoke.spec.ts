import { expect, test, type Page } from '@playwright/test';

import { DEMO_FIXTURES, DEMO_SLUGS } from '../lib/demoFixtures';
import { formatUsd } from '../lib/estimate';

/** Demo replay ticks one program every ~440 ms; 24 programs plus slack. */
const DEMO_REPLAY_TIMEOUT_MS = 20_000;

/** Number of Tab presses; well past the dialog's control count. */
const FOCUS_TRAP_TABS = 10;

/** Collects uncaught page errors and console errors for the whole test. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

for (const slug of DEMO_SLUGS) {
  test(`demo ${slug} renders the pre-baked results without an API key`, async ({ page }) => {
    // Arrange
    const errors = trackErrors(page);
    const fixture = DEMO_FIXTURES[slug];
    const eligibleCount = fixture.matches.filter((m) => m.eligible).length;

    // Act
    await page.goto(`/demo/${slug}`);

    // Assert
    await expect(page).toHaveURL(/\/results$/, { timeout: DEMO_REPLAY_TIMEOUT_MS });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      formatUsd(fixture.total_estimated_annual_value),
      { timeout: DEMO_REPLAY_TIMEOUT_MS },
    );
    await expect(page.getByText(`${eligibleCount} programs`).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('an unknown demo slug redirects to the intake form', async ({ page }) => {
  await page.goto('/demo/not-a-persona');
  await expect(page).toHaveURL(/\/intake$/);
});

test('the intake form advances to the next step', async ({ page }) => {
  // Arrange
  const errors = trackErrors(page);
  await page.goto('/intake');
  await expect(page.getByText('Step 1 of 5')).toBeVisible();

  // Act
  await page.getByRole('button', { name: 'Next' }).click();

  // Assert
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  expect(errors).toEqual([]);
});

/** Clicks through Household and Income, then fills in the ZIP on Housing. */
async function goToHousingStep(page: Page): Promise<void> {
  await page.goto('/intake');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByPlaceholder('97218').fill('97218');
}

test('the intake form shows Review before it submits', async ({ page }) => {
  // Arrange
  await goToHousingStep(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();

  // Act
  await page.getByRole('button', { name: 'Next' }).click();

  // Assert: Review is shown, and only its own button submits.
  await expect(page.getByText('Step 5 of 5')).toBeVisible();
  await expect(page).toHaveURL(/\/intake$/);
  // Focus moves to the Review heading, so keyboard users keep their place.
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
  await page.getByRole('button', { name: 'Find my benefits' }).click();
  await expect(page).toHaveURL(/\/results$/);
});

test('Enter in the ZIP field advances one step instead of submitting', async ({ page }) => {
  // Arrange: homeowners see a single text field, so Enter submits the form.
  await goToHousingStep(page);
  await page.getByRole('button', { name: 'Own home' }).click();

  // Act
  await page.getByPlaceholder('97218').press('Enter');

  // Assert
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
  await expect(page).toHaveURL(/\/intake$/);
});

test('a child age over 17 shows an error instead of a dead Next button', async ({ page }) => {
  // Arrange
  await page.goto('/intake');
  await page.getByRole('button', { name: 'Add a person' }).click();
  await page.getByRole('button', { name: 'Add a child' }).click();
  const age = page.getByPlaceholder('Child 1');

  // Act
  await age.fill('20');
  await page.getByRole('button', { name: 'Next' }).click();

  // Assert: the error is shown and tied to the field, which takes focus.
  await expect(page.getByText('Enter an age from 0 to 17 for each child')).toBeVisible();
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
  await expect(age).toBeFocused();
  await expect(age).toHaveAccessibleDescription(/Enter an age from 0 to 17/);
  await age.fill('5');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
});

test('a household too small for its children shows an error until it is fixed', async ({ page }) => {
  // Arrange: one person and one child, so the parent or the child is not counted.
  await page.goto('/intake');
  await page.getByRole('button', { name: 'Add a child' }).click();
  await page.getByPlaceholder('Child 1').fill('7');
  const addPerson = page.getByRole('button', { name: 'Add a person' });
  const error = page.getByText('Include yourself and every child in this count');
  await expect(error).toHaveCount(0);

  // Act
  await page.getByRole('button', { name: 'Next' }).click();

  // Assert: the error describes the button that fixes it, which takes focus.
  await expect(error).toBeVisible();
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
  await expect(addPerson).toBeFocused();
  await expect(addPerson).toHaveAccessibleDescription(/Include yourself and every child/);
  await addPerson.click();
  await expect(error).toHaveCount(0);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('for a household of 2')).toBeVisible();
});

test('removing the child clears the household error', async ({ page }) => {
  // Arrange
  await page.goto('/intake');
  await page.getByRole('button', { name: 'Add a child' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  const error = page.getByText('Include yourself and every child in this count');
  await expect(error).toBeVisible();

  // Act
  await page.getByRole('button', { name: 'Remove a child' }).click();

  // Assert
  await expect(error).toHaveCount(0);
});

test('a new child age starts blank and must be filled in', async ({ page }) => {
  // Arrange
  await page.goto('/intake');

  // Act
  await page.getByRole('button', { name: 'Add a child' }).click();

  // Assert
  await expect(page.getByPlaceholder('Child 1')).toHaveValue('');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Enter an age from 0 to 17 for each child')).toBeVisible();
  await expect(page.getByText('Step 1 of 5')).toBeVisible();
});

test('reloading with one blank child age keeps the other ages', async ({ page }) => {
  // Arrange: two children, only the first age filled in.
  await page.goto('/intake');
  const addChild = page.getByRole('button', { name: 'Add a child' });
  await addChild.click();
  await addChild.click();
  await page.getByPlaceholder('Child 1').fill('5');
  // The draft autosaves after a short delay. JSON stores the blank age as null.
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('pdx_intake_draft')))
    .toContain('"children_ages":[5,null]');

  // Act
  await page.reload();

  // Assert
  await expect(page.getByPlaceholder('Child 1')).toHaveValue('5');
  await expect(page.getByPlaceholder('Child 2')).toHaveValue('');
});

test('removing the child with a blank age clears the age error', async ({ page }) => {
  // Arrange: two children, the second age blank, and the error showing.
  await page.goto('/intake');
  const addChild = page.getByRole('button', { name: 'Add a child' });
  const removeChild = page.getByRole('button', { name: 'Remove a child' });
  const error = page.getByText('Enter an age from 0 to 17 for each child');
  await addChild.click();
  await addChild.click();
  await page.getByPlaceholder('Child 1').fill('5');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(error).toBeVisible();

  // Act
  await removeChild.click();

  // Assert
  await expect(page.getByPlaceholder('Child 2')).toHaveCount(0);
  await expect(error).toHaveCount(0);
});

test('a child added after the age error is cleared does not start as invalid', async ({ page }) => {
  // Arrange: one child with a blank age, and the error showing.
  await page.goto('/intake');
  const addChild = page.getByRole('button', { name: 'Add a child' });
  const removeChild = page.getByRole('button', { name: 'Remove a child' });
  const age = page.getByPlaceholder('Child 1');
  await addChild.click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(age).toHaveAttribute('aria-invalid', 'true');

  // Act
  await removeChild.click();
  await expect(age).toHaveCount(0);
  await addChild.click();

  // Assert
  await expect(age).toBeVisible();
  await expect(age).not.toHaveAttribute('aria-invalid');
  await expect(page.getByText('Enter an age from 0 to 17 for each child')).toHaveCount(0);
});

test('a rent increase over 100% shows an error instead of a dead Next button', async ({ page }) => {
  // Arrange
  await goToHousingStep(page);
  const increase = page.getByRole('spinbutton');

  // Act
  await increase.fill('150');
  await page.getByRole('button', { name: 'Next' }).click();

  // Assert
  await expect(page.getByText('Enter a percentage from 0 to 100')).toBeVisible();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await expect(increase).toBeFocused();
});

test('the income field shows a focus ring', async ({ page }) => {
  // Arrange
  await page.goto('/intake');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  const income = page.getByRole('spinbutton');

  // Act
  await income.focus();

  // Assert: the ring is drawn on the field's bordered wrapper.
  const ring = await income.evaluate((el) => getComputedStyle(el.parentElement!).boxShadow);
  expect(ring).not.toBe('none');
});

test('the API key dialog traps focus and returns it on close', async ({ page }) => {
  // Arrange
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'API key settings' });

  // Act
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  // Assert: focus never leaves the dialog while tabbing. Polled because
  // base-ui wraps focus via a guard element just outside the popup, so
  // focus settles back inside a moment after the wrapping Tab press.
  for (let i = 0; i < FOCUS_TRAP_TABS; i++) {
    await page.keyboard.press('Tab');
    await expect
      .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)), {
        message: `focus escaped the dialog after ${i + 1} Tab presses`,
      })
      .toBe(true);
  }

  // Assert: Escape closes it and focus returns to the trigger.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
