import type { ChromeStorage } from './chrome-storage';

// Chrome Web Store reviews page for this extension.
export const RATE_URL =
  'https://chromewebstore.google.com/detail/fpinaaaiplppifhmkjdfkimodkkdnoha/reviews';

// How many result-opens a user makes before we ask, once, for a rating.
export const RATE_PROMPT_OPENS_THRESHOLD = 15;

// The counter and the status live under separate keys. A tab writes only the
// key it changed, so a tab holding a stale copy (loaded before another tab
// showed the prompt) cannot write 'pending' back over 'dismissed'/'rated'.
const OPENS_KEY = 'rating_opens';
const STATUS_KEY = 'rating_status';
// Up to 1.12.x, both were stored together under this key. Still read so
// existing installs keep their state.
const LEGACY_KEY = 'rating_state';

export type RatePromptStatus = 'pending' | 'rated' | 'dismissed';

export interface RatingState {
  readonly opens: number;
  readonly status: RatePromptStatus;
}

export const defaultRatingState: RatingState = { opens: 0, status: 'pending' };

// --- pure state transitions ---

// Count one result-open. Stops once the prompt is resolved or already due, so
// the stored counter (and its sync writes) stay bounded. Returns the same
// reference when nothing changes, so callers can skip a redundant write.
export const incrementOpens = (state: RatingState): RatingState =>
  state.status !== 'pending' || state.opens >= RATE_PROMPT_OPENS_THRESHOLD
    ? state
    : { ...state, opens: state.opens + 1 };

export const markRated = (state: RatingState): RatingState => ({
  ...state,
  status: 'rated',
});

export const markDismissed = (state: RatingState): RatingState => ({
  ...state,
  status: 'dismissed',
});

export const shouldShowRatePrompt = (
  state: RatingState,
  threshold: number = RATE_PROMPT_OPENS_THRESHOLD
): boolean => state.status === 'pending' && state.opens >= threshold;

// --- storage adapters (the only Chrome API seam here) ---

export const getRatingState = async (
  storage: ChromeStorage
): Promise<RatingState> => {
  const stored = await storage.get<{
    rating_opens?: number;
    rating_status?: RatePromptStatus;
    rating_state?: Partial<RatingState>;
  }>([OPENS_KEY, STATUS_KEY, LEGACY_KEY]);
  const legacy = stored?.rating_state ?? {};
  return {
    opens: stored?.rating_opens ?? legacy.opens ?? defaultRatingState.opens,
    status: stored?.rating_status ?? legacy.status ?? defaultRatingState.status,
  };
};

export const saveRatingOpens = (
  storage: ChromeStorage,
  opens: number
): Promise<void> => storage.set({ [OPENS_KEY]: opens });

export const saveRatingStatus = (
  storage: ChromeStorage,
  status: RatePromptStatus
): Promise<void> => storage.set({ [STATUS_KEY]: status });
