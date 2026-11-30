/**
 * Back/forward detection that knows the URL being left.
 *
 * popstate only reports the URL arrived at. To tell "closed the Google Images
 * preview" (only the hash changes) apart from "went back to another page", we
 * need the URL left behind as well, which the Navigation API provides.
 *
 * Observed on live Google Images in Chrome on 2026-11-30: opening the preview
 * is a `push` (no hash → #sv…), switching it a `replace`, and closing it with
 * Esc or the close button a `traverse` (#sv… → no hash) that also fires
 * popstate.
 */

/** Minimal shape of the Navigation API used here (not in TS's DOM lib). */
interface NavigationLike {
  readonly currentEntry: { readonly url: string | null } | null;
  addEventListener(
    type: 'currententrychange',
    listener: (e: {
      readonly navigationType: string | null;
      readonly from: { readonly url: string | null };
    }) => void,
    options?: AddEventListenerOptions
  ): void;
}

export interface Traverse {
  /** URL left behind, or null when the browser cannot tell. */
  readonly from: string | null;
  readonly to: string;
}

/**
 * Calls `listener` on every back/forward within the page. Falls back to
 * popstate (with `from: null`) where the Navigation API is unavailable.
 */
export const onHistoryTraverse = (
  win: Window,
  listener: (t: Traverse) => void,
  options?: AddEventListenerOptions
): void => {
  const navigation = (win as unknown as { navigation?: NavigationLike })
    .navigation;
  if (navigation) {
    navigation.addEventListener(
      'currententrychange',
      (e) => {
        if (e.navigationType !== 'traverse') return;
        listener({
          from: e.from.url,
          to: navigation.currentEntry?.url ?? win.location.href,
        });
      },
      options
    );
    return;
  }
  win.addEventListener(
    'popstate',
    () => listener({ from: null, to: win.location.href }),
    options
  );
};

/**
 * Whether a back/forward only changed the hash (e.g. the Google Images
 * preview closing). Unknown origins count as a real navigation.
 */
export const isHashOnlyTraverse = ({ from, to }: Traverse): boolean =>
  from !== null && from.split('#')[0] === to.split('#')[0];
