import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { HIGHLIGHT_SELECTOR, serveFixtures } from './helpers';

const GOOGLE_IMAGE_URL =
  'https://www.google.com/search?tbm=isch&q=ch%C3%A2teau-chalon';

test.beforeEach(async ({ context }) => {
  await serveFixtures(context, {
    'https://www.google.com/search': '20250614-image-château-chalon-tokyo.html',
  });
});

/**
 * The fixture's scripts are stripped, so stand in for Google: a click inside
 * a card's thumbnail opens the preview. Observed in Chrome on 2026-11-30:
 * opening pushes a `#sv=…` hash, switching replaces it, and closing (Esc or
 * the close button) goes back in history. Records which card was previewed.
 */
const simulateGooglePreview = (page: Page) =>
  page.evaluate(() => {
    document.addEventListener('click', (e) => {
      const target = e.target as Element;
      const anchor = target.closest('a');
      const card = target.closest('[data-lpage]');
      if (
        !card ||
        !anchor ||
        /^https?:/.test(anchor.getAttribute('href') ?? '')
      )
        return;
      e.preventDefault();
      document.body.dataset.previewed = card.getAttribute('data-docid') ?? '';
      const hash = `#sv=${card.getAttribute('data-docid')}`;
      if (location.hash.startsWith('#sv=')) {
        history.replaceState(null, '', hash);
      } else {
        history.pushState(null, '', hash);
      }
    });
  });

/** Close the preview the way Google does: back in history. */
const closePreview = async (page: Page) => {
  await page.evaluate(() => history.back());
  await expect(page).not.toHaveURL(/#sv=/);
};

const highlightedBox = (page: Page) =>
  page.locator(HIGHLIGHT_SELECTOR).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: Math.round(r.left),
      top: Math.round(r.top),
      docid: el.getAttribute('data-docid'),
    };
  });

test('Enter enlarges the image, Enter again opens the source page', async ({
  page,
}) => {
  await page.goto(GOOGLE_IMAGE_URL);
  await simulateGooglePreview(page);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);

  // Move to another result so the test also covers per-result state.
  await page.keyboard.press('j');
  await expect(highlighted).toHaveCount(1);
  const sourceHref = await highlighted
    .locator('a[href^="http"]')
    .first()
    .getAttribute('href');
  expect(sourceHref).toMatch(/^https?:\/\//);

  // First Enter opens Google's preview panel and must not leave the results
  // page nor open the source page in a new tab.
  let popupsOpened = 0;
  page.on('popup', () => popupsOpened++);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#sv=/);
  expect(page.url().split('#')[0]).toBe(GOOGLE_IMAGE_URL);
  expect(popupsOpened).toBe(0);

  // Second Enter on the same result opens the source page; the anchor has
  // target="_blank", so it opens in a new tab.
  const [sourcePage] = await Promise.all([
    page.waitForEvent('popup'),
    page.keyboard.press('Enter'),
  ]);
  await sourcePage.waitForURL(sourceHref!);
});

test('after the preview is closed, Enter enlarges again instead of opening the source', async ({
  page,
}) => {
  await page.goto(GOOGLE_IMAGE_URL);
  await simulateGooglePreview(page);
  await expect(page.locator(HIGHLIGHT_SELECTOR)).toHaveCount(1);

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#sv=/);
  await closePreview(page);

  let popupsOpened = 0;
  page.on('popup', () => popupsOpened++);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#sv=/);
  expect(popupsOpened).toBe(0);
});

test('j/k move within a column, h/l move to the neighbouring column', async ({
  page,
}) => {
  await page.goto(GOOGLE_IMAGE_URL);
  await expect(page.locator(HIGHLIGHT_SELECTOR)).toHaveCount(1);
  const start = await highlightedBox(page);

  await page.keyboard.press('j');
  const below = await highlightedBox(page);
  expect(below.docid).not.toBe(start.docid);
  expect(below.left).toBe(start.left);
  expect(below.top).toBeGreaterThan(start.top);

  await page.keyboard.press('k');
  expect((await highlightedBox(page)).docid).toBe(start.docid);

  await page.keyboard.press('l');
  const right = await highlightedBox(page);
  expect(right.left).toBeGreaterThan(start.left);

  await page.keyboard.press('h');
  expect((await highlightedBox(page)).left).toBe(start.left);
});

test('the open preview follows the selection', async ({ page }) => {
  await page.goto(GOOGLE_IMAGE_URL);
  await simulateGooglePreview(page);
  await expect(page.locator(HIGHLIGHT_SELECTOR)).toHaveCount(1);

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#sv=/);

  await page.keyboard.press('l');
  const selected = (await highlightedBox(page)).docid;
  await expect(page.locator('body')).toHaveAttribute(
    'data-previewed',
    selected!
  );
});

test('closing the preview (history back, as Google does on Esc) keeps the selection', async ({
  page,
}) => {
  await page.goto(GOOGLE_IMAGE_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  await page.keyboard.press('l');
  const selected = (await highlightedBox(page)).docid;

  // Google pushes `#sv=…` when the preview opens and goes back on Esc,
  // which fires popstate on the same page (observed in Chrome, 2026-11-30).
  await page.evaluate(() => history.pushState(null, '', '#sv=x'));
  await page.evaluate(() => history.back());
  await expect(page).not.toHaveURL(/#sv=/);
  await page.waitForTimeout(300);

  await expect(highlighted).toHaveCount(1);
  expect((await highlightedBox(page)).docid).toBe(selected);
});

test('closing the preview scrolls the selected card back into view', async ({
  page,
}) => {
  await page.goto(GOOGLE_IMAGE_URL);
  const highlighted = page.locator(HIGHLIGHT_SELECTOR);
  await expect(highlighted).toHaveCount(1);
  await page.keyboard.press('l');

  // Stand in for the reflow when the preview closes: the selected card ends
  // up outside the viewport. Disable the browser's own scroll restoration on
  // history back, which would otherwise mask the behaviour under test.
  await page.evaluate(() => {
    history.scrollRestoration = 'manual';
    history.pushState(null, '', '#sv=x');
  });
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight)
  );
  await expect(highlighted).not.toBeInViewport();

  await page.evaluate(() => history.back());
  await expect(highlighted).toBeInViewport();
});
