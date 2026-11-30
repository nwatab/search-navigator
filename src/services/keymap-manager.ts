import type { ChromeStorage } from './chrome-storage';
import type { KeyConfig } from './keymap-utils';

// `null` means the shortcut is disabled: it never matches any key.
export interface KeyConfigs<T extends string> {
  move_up: KeyConfig<T> | null;
  move_down: KeyConfig<T> | null;
  open_link: Pick<KeyConfig<T>, 'key'> | null; // open link only needs the key
  navigate_previous: KeyConfig<T> | null;
  navigate_next: KeyConfig<T> | null;
  // Arrow key alternatives for navigation
  arrow_move_up: KeyConfig<T> | null;
  arrow_move_down: KeyConfig<T> | null;
  arrow_navigate_previous: KeyConfig<T> | null;
  arrow_navigate_next: KeyConfig<T> | null;
  switch_to_image_search: KeyConfig<T> | null;
  switch_to_all_search: KeyConfig<T> | null;
  switch_to_videos: KeyConfig<T> | null;
  switch_to_shopping: KeyConfig<T> | null;
  switch_to_news: KeyConfig<T> | null;
  switch_to_map: KeyConfig<T> | null;
  switch_to_youtube: KeyConfig<T> | null;
}

export type Action = keyof KeyConfigs<string>;

export interface KeymapManager<T extends string> {
  getKeyConfigs: () => KeyConfigs<T>;
  isKeyMatch: (
    event: {
      key: string;
      ctrlKey: boolean;
      altKey: boolean;
      shiftKey: boolean;
      metaKey: boolean;
    },
    action: Action
  ) => boolean;
  saveKeyConfigs: (configs: KeyConfigs<T>) => Promise<KeyConfigs<T>>;
  /** Replace the in-memory configs only (another context already saved). */
  setKeyConfigs: (configs: KeyConfigs<T>) => KeyConfigs<T>;
  clearKeyConfigs: () => Promise<KeyConfigs<T>>;
}

export const defaultKeyConfigs: KeyConfigs<string> = {
  move_up: { key: 'k', ctrl: false, alt: false, shift: false, meta: false },
  move_down: { key: 'j', ctrl: false, alt: false, shift: false, meta: false },
  open_link: {
    key: 'Enter',
  },
  navigate_previous: {
    key: 'h',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  navigate_next: {
    key: 'l',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  // Arrow key alternatives - only activate when no modifier keys that conflict with browser shortcuts
  arrow_move_up: {
    key: 'ArrowUp',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  arrow_move_down: {
    key: 'ArrowDown',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  arrow_navigate_previous: {
    key: 'ArrowLeft',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  arrow_navigate_next: {
    key: 'ArrowRight',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_image_search: {
    key: 'i',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_all_search: {
    key: 'a',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_videos: {
    key: 'v',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_shopping: {
    key: 's',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_news: {
    key: 'n',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_map: {
    key: 'm',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
  switch_to_youtube: {
    key: 'y',
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  },
} as const;

/**
 * Whether a pressed key equals a configured one. Unshifted single Latin
 * letters compare case-insensitively, so Caps Lock (which turns `j` into
 * `J` without Shift) does not disable letter shortcuts.
 */
export const keysEqual = (
  pressed: string,
  configured: string,
  shift: boolean
): boolean =>
  pressed === configured ||
  (!shift &&
    /^[a-z]$/i.test(pressed) &&
    pressed.toLowerCase() === configured.toLowerCase());

export const createKeymapManager = async (
  storage: ChromeStorage
): Promise<KeymapManager<string>> => {
  const currentData = await storage.get<{ key_configs?: KeyConfigs<string> }>(
    'key_configs'
  );
  // Merge stored configs with defaults to ensure new default keys are included
  let current = currentData.key_configs
    ? { ...defaultKeyConfigs, ...currentData.key_configs }
    : defaultKeyConfigs;

  return {
    getKeyConfigs() {
      return current;
    },
    isKeyMatch(e, action) {
      if (action === 'open_link') {
        const cfg = current[action];
        return cfg ? e.key === cfg.key : false;
      }
      const cfg = current[action];
      return cfg
        ? keysEqual(e.key, cfg.key, e.shiftKey) &&
            e.ctrlKey === cfg.ctrl &&
            e.altKey === cfg.alt &&
            e.shiftKey === cfg.shift &&
            e.metaKey === cfg.meta
        : false;
    },
    async saveKeyConfigs(configs: KeyConfigs<string>) {
      await storage.set({ key_configs: configs });
      current = configs;
      return configs;
    },
    setKeyConfigs(configs: KeyConfigs<string>) {
      current = { ...defaultKeyConfigs, ...configs };
      return current;
    },
    async clearKeyConfigs() {
      await storage.remove('key_configs');
      current = defaultKeyConfigs;
      return defaultKeyConfigs;
    },
  };
};
