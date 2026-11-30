import { waitForSelector } from './dom-utils';

/** Hidden via inline display:none or aria-hidden="true". */
const isHidden = (el: Element): boolean =>
  /\bdisplay\s*:\s*none\b/.test(el.getAttribute('style') || '') ||
  el.getAttribute('aria-hidden') === 'true';

/** Whether `el` or an ancestor up to (excluding) `root` is hidden, using the
 * same rules as getVisibleElements. */
const isHiddenWithin = (el: Element, root: Element): boolean =>
  el !== root &&
  (isHidden(el) ||
    (el.parentElement !== null && isHiddenWithin(el.parentElement, root)));

/**
 * Return an array of visible children (not display:none, not aria-hidden="true").
 */
const getVisibleElements = (el: Element): Element[] =>
  Array.from(el.children).filter((child) => !isHidden(child));

const collectSingleHeadingsForGoogle = (
  searchRootEl: Element,
  tabType: 'all' | 'image' | 'videos' | 'shopping' | 'news'
): HTMLDivElement[] => {
  return getVisibleElements(searchRootEl).flatMap((el) => {
    const selector = tabType === 'news' ? 'div div[role="heading"]' : 'div h3';
    const headings = el.querySelectorAll(selector);
    if (headings.length === 0) {
      return []; // skip if no headings found
    }
    if (headings.length === 1) {
      return [el as HTMLDivElement]; // leaf match
    }
    return collectSingleHeadingsForGoogle(el, tabType); // dig deeper
  });
};

/**
 * Image result cards in Google's current image grid. Each card is a
 * `div[data-lpage]` and no longer contains an <h3> (observed in Chrome on
 * 2026-11-30: 100 cards, 0 <h3> under #rso).
 */
const collectGoogleImageCards = (root: Element): HTMLDivElement[] =>
  Array.from(root.querySelectorAll<HTMLDivElement>('div[data-lpage]')).filter(
    (card) =>
      card.parentElement?.closest('[data-lpage]') == null &&
      !isHiddenWithin(card, root)
  );

export type GoogleSearchTabType =
  | 'all'
  | 'image'
  | 'videos'
  | 'shopping'
  | 'news';
export type PageType = GoogleSearchTabType | 'youtube-search-result';

export function getSearchRootSelector(pageType: PageType): string {
  if (pageType === 'youtube-search-result') {
    // Many YouTube elements share id="contents"; scope to the search page
    // container so we don't match an unrelated node (issue #73).
    return 'ytd-search #contents';
  }
  return '#rso, #search';
}

function getSearchRoots(pageType: PageType, doc: Document): HTMLDivElement[] {
  if (pageType === 'youtube-search-result') {
    return [doc.querySelector('ytd-search #contents')].filter(
      (el): el is HTMLDivElement => el !== null
    );
  }
  const roots = [doc.getElementById('rso') ?? doc.getElementById('search')];
  if (pageType === 'all') {
    // On the "All" tab, infinite scroll appends extra results inside
    // #botstuff, outside #rso/#search (issue #76).
    roots.push(doc.getElementById('botstuff'));
  }
  return roots.filter((el): el is HTMLDivElement => el !== null);
}

export interface YouTubeSearchOptions {
  shorts?: boolean;
  /** Mixes, playlists and courses, all rendered as yt-lockup-view-model. */
  playlists?: boolean;
  ads?: boolean;
}

export const getGoogleSearchResults = (
  tabType: GoogleSearchTabType,
  doc: Document = document
): HTMLDivElement[] => {
  const roots = getSearchRoots(tabType, doc);

  // No search root: nothing to navigate (callers treat [] as "no results").
  if (roots.length === 0) return [];

  if (tabType === 'image') {
    // Infinite scroll appends image cards inside #botstuff too (observed in
    // Chrome on 2026-11-30: 100 cards in #rso, 199 more in #botstuff). Only
    // cards are taken from there: its <h3>s are not images.
    const cardRoots = [...roots, doc.getElementById('botstuff')].filter(
      (el): el is HTMLElement => el !== null
    );
    const cards = cardRoots.flatMap(collectGoogleImageCards);
    if (cards.length > 0) return cards;
    // Older image layout: cards were found by their <h3> titles.
  }
  return roots.flatMap((root) => collectSingleHeadingsForGoogle(root, tabType));
};

export const getYouTubeSearchResults = (
  doc: Document,
  options: YouTubeSearchOptions = {}
): HTMLDivElement[] => {
  const { shorts = false, playlists = false, ads = false } = options;

  // Build a single selector based on options
  const selectors: string[] = ['ytd-video-renderer'];
  if (ads) {
    selectors.push('ytd-ad-slot-renderer');
  }
  if (shorts) {
    selectors.push(
      'ytm-shorts-lockup-view-model-v2.shortsLockupViewModelHost.yt-horizontal-list-renderer'
    );
  }
  if (playlists) {
    // Select the host element: the inner
    // .yt-lockup-view-model-wiz--collection-stack-2 classes it used to be
    // matched by were removed from YouTube's DOM, which made mixes,
    // playlists and courses unselectable.
    selectors.push('yt-lockup-view-model');
  }

  const combinedSelector = selectors.join(',');

  // Scope the query to the search results container: YouTube keeps DOM of
  // previously visited pages around, and a document-wide query could pick up
  // renderers from those hidden pages (issue #73).
  const root = doc.querySelector('ytd-search #contents') ?? doc;
  const elements = root.querySelectorAll(combinedSelector);
  return Array.from(elements) as HTMLDivElement[];
};

export const getSearchResults = (
  doc: Document,
  pageType: PageType
): HTMLDivElement[] => {
  if (pageType === 'youtube-search-result') {
    return getYouTubeSearchResults(doc, {
      shorts: false,
      ads: false,
      playlists: true,
    });
  }
  return getGoogleSearchResults(pageType, doc);
};

export const waitForSearchRoot = async (
  doc: Document = document,
  pageType: PageType,
  timeout = 5_000
): Promise<HTMLDivElement> => {
  const selector = getSearchRootSelector(pageType);
  const el = await waitForSelector(doc, selector, timeout);
  return el as HTMLDivElement;
};
