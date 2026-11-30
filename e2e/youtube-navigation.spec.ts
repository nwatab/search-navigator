import { expect, test } from './fixtures';
import { HIGHLIGHT_SELECTOR, serveFixtures } from './helpers';

const YOUTUBE_RESULTS_URL =
  'https://www.youtube.com/results?search_query=prokofiev+piano+concerto+3';

const titleOfHighlighted = async (page: {
  locator: (selector: string) => {
    first: () => {
      evaluate: <R>(fn: (el: Element) => R) => Promise<R>;
    };
  };
}) =>
  page
    .locator(HIGHLIGHT_SELECTOR)
    .first()
    .evaluate(
      (el) =>
        el.querySelector('#video-title')?.textContent?.trim() ??
        el.textContent?.trim().slice(0, 80) ??
        ''
    );

test.describe('regular video navigation', () => {
  test.beforeEach(async ({ context }) => {
    await serveFixtures(context, {
      'https://www.youtube.com/results':
        '20250620-youtube-search-result-prokofiev-piano-concerto-3-tokyo.html',
    });
  });

  test('navigates YouTube results with j and k', async ({ page }) => {
    await page.goto(YOUTUBE_RESULTS_URL);
    const highlighted = page.locator(HIGHLIGHT_SELECTOR);
    await expect(highlighted).toHaveCount(1);

    const first = await titleOfHighlighted(page);
    await page.keyboard.press('j');
    await expect(highlighted).toHaveCount(1);
    const second = await titleOfHighlighted(page);
    expect(second).not.toBe(first);

    await page.keyboard.press('k');
    await expect(highlighted).toHaveCount(1);
    expect(await titleOfHighlighted(page)).toBe(first);
  });

  test('keeps exactly one active listener across SPA navigations', async ({
    page,
  }) => {
    await page.goto(YOUTUBE_RESULTS_URL);
    const highlighted = page.locator(HIGHLIGHT_SELECTOR);
    await expect(highlighted).toHaveCount(1);

    const first = await titleOfHighlighted(page);
    await page.keyboard.press('j');
    const second = await titleOfHighlighted(page);
    expect(second).not.toBe(first);

    // Simulate YouTube SPA navigation, which re-runs the extension's init().
    await page.evaluate(() =>
      document.dispatchEvent(new Event('yt-navigate-finish'))
    );
    // Re-init highlights the first result again, and clears the highlight
    // left on the second one by the previous run.
    await expect(
      page.locator(HIGHLIGHT_SELECTOR).filter({ hasText: first })
    ).toHaveCount(1);
    await expect(highlighted).toHaveCount(1);

    // One keypress must move the highlight exactly one step; with stale
    // listeners piling up (issue #73) it would move several results at once
    // and leave multiple highlights behind.
    await page.keyboard.press('j');
    await expect(highlighted).toHaveCount(1);
    expect(await titleOfHighlighted(page)).toBe(second);
  });
});

test.describe('searching from inside YouTube', () => {
  test.beforeEach(async ({ context }) => {
    // The first document load is the home page; the results arrive by SPA
    // navigation (pushState + yt-navigate-finish), not by a page load.
    await serveFixtures(context, {
      'https://www.youtube.com/':
        '20250620-youtube-search-result-prokofiev-piano-concerto-3-tokyo.html',
    });
  });

  test('shortcuts work after an in-app search from the home page', async ({
    page,
  }) => {
    await page.goto('https://www.youtube.com/');
    const highlighted = page.locator(HIGHLIGHT_SELECTOR);
    // Not a results page yet: the extension stays inert.
    await page.waitForTimeout(300);
    await expect(highlighted).toHaveCount(0);

    await page.evaluate(() => {
      history.pushState(
        null,
        '',
        '/results?search_query=prokofiev+piano+concerto+3'
      );
      document.dispatchEvent(new Event('yt-navigate-finish'));
    });
    await expect(highlighted).toHaveCount(1);
    const first = await titleOfHighlighted(page);
    await page.keyboard.press('j');
    expect(await titleOfHighlighted(page)).not.toBe(first);
  });
});

test.describe('switching to Google from YouTube', () => {
  test.beforeEach(async ({ context }) => {
    await serveFixtures(context, {
      'https://www.youtube.com/results':
        '20250620-youtube-search-result-prokofiev-piano-concerto-3-tokyo.html',
    });
  });

  test('a searches Google for the YouTube query', async ({ page }) => {
    await page.goto(YOUTUBE_RESULTS_URL);
    await expect(page.locator(HIGHLIGHT_SELECTOR)).toHaveCount(1);
    await page.keyboard.press('a');
    await page.waitForURL(/^https:\/\/www\.google\.com\/search\?q=/);
    expect(new URL(page.url()).searchParams.get('q')).toBe(
      'prokofiev piano concerto 3'
    );
  });
});

test.describe('playlist and course navigation', () => {
  test.beforeEach(async ({ context }) => {
    await serveFixtures(context, {
      'https://www.youtube.com/results': '20260704-youtube-qft-tokyo.html',
    });
  });

  test('navigates onto playlist/course results (yt-lockup-view-model)', async ({
    page,
  }) => {
    await page.goto('https://www.youtube.com/results?search_query=qft');
    const highlighted = page.locator(HIGHLIGHT_SELECTOR);
    await expect(highlighted).toHaveCount(1);

    // Walk down until the course lockup is reached; it must be selectable.
    const lockupIndex = await page.evaluate(() => {
      const results = Array.from(
        document.querySelectorAll(
          'ytd-search #contents ytd-video-renderer, ytd-search #contents yt-lockup-view-model'
        )
      );
      return results.findIndex(
        (el) => el.tagName.toLowerCase() === 'yt-lockup-view-model'
      );
    });
    expect(lockupIndex).toBeGreaterThan(-1);
    for (let i = 0; i < lockupIndex; i++) {
      await page.keyboard.press('j');
    }
    await expect(highlighted).toHaveCount(1);
    const highlightedTag = await highlighted
      .first()
      .evaluate((el) => el.tagName.toLowerCase());
    expect(highlightedTag).toBe('yt-lockup-view-model');
  });
});
