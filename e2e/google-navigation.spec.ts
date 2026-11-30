import { expect, test } from './fixtures';
import { HIGHLIGHT_SELECTOR, serveFixtures } from './helpers';

const GOOGLE_ALL_URL = 'https://www.google.com/search?q=github+closes+comment+pr';

test.beforeEach(async ({ context }) => {
  await serveFixtures(context, {
    'https://www.google.com/search': '20250529_all_tokyo_10.html',
  });
});

test('highlights the first result on load', async ({ page }) => {
  await page.goto(GOOGLE_ALL_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  const firstHeading = page.locator('#rso h3, #search h3').first();
  await expect(highlighted.locator('h3').first()).toHaveText(
    (await firstHeading.textContent()) ?? ''
  );
});

test('moves the highlight down with j and back up with k', async ({
  page,
}) => {
  await page.goto(GOOGLE_ALL_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  const headingOfHighlighted = () =>
    highlighted.locator('h3').first().textContent();

  const first = await headingOfHighlighted();
  await page.keyboard.press('j');
  await expect(highlighted).toHaveCount(1);
  const second = await headingOfHighlighted();
  expect(second).not.toBe(first);

  await page.keyboard.press('k');
  await expect(highlighted).toHaveCount(1);
  expect(await headingOfHighlighted()).toBe(first);
});

test('opens the highlighted result with Enter', async ({ page }) => {
  await page.goto(GOOGLE_ALL_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  const href = await highlighted.locator('a[href]').first().getAttribute('href');
  expect(href).toMatch(/^https?:\/\//);

  await page.keyboard.press('Enter');
  await page.waitForURL(href!);
});

const focusThirdResultLink = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('#rso a[href^="http"]')
    ).filter((a) => a.querySelector('h3'));
    const link = links[2];
    link.focus();
    return link.href;
  });

test('Enter activates a link the user focused with Tab', async ({ page }) => {
  await page.goto(GOOGLE_ALL_URL);
  await expect(page.locator(HIGHLIGHT_SELECTOR)).toHaveCount(1);
  await page.keyboard.press('Tab');
  // Stand in for further Tab presses: land on a result other than the
  // highlighted (first) one.
  const focusedHref = await focusThirdResultLink(page);

  await page.keyboard.press('Enter');
  await page.waitForURL(focusedHref);
});

test('Enter still opens the highlighted result when the page moved focus itself', async ({
  page,
}) => {
  await page.goto(GOOGLE_ALL_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  const href = await highlighted.locator('a[href]').first().getAttribute('href');
  // Focus moved by script, not by Tab (as Google does in the image preview).
  await focusThirdResultLink(page);

  await page.keyboard.press('Enter');
  await page.waitForURL(href!);
});

// Regression guard: the audit suspected Shift+Enter opened a tab, but
// Chromium opens a new window because Shift is held (2026-11-30).
test('Shift+Enter opens the highlighted result in a new window', async ({
  page,
  context,
}) => {
  await page.goto(GOOGLE_ALL_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  const href = await highlighted.locator('a[href]').first().getAttribute('href');

  const [opened] = await Promise.all([
    context.waitForEvent('page'),
    page.keyboard.press('Shift+Enter'),
  ]);
  await opened.waitForURL(href!);

  const windowOf = async (p: import('@playwright/test').Page) => {
    const session = await context.newCDPSession(p);
    const { targetInfo } = await session.send('Target.getTargetInfo');
    const { windowId } = await session.send('Browser.getWindowForTarget', {
      targetId: targetInfo.targetId,
    });
    return windowId;
  };
  expect(await windowOf(opened)).not.toBe(await windowOf(page));
  // A normal window (like Shift+Click), not a toolbar-less popup.
  expect(await opened.evaluate(() => window.toolbar.visible)).toBe(true);
});
