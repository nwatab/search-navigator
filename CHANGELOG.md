# Changelog

All notable changes to this project will be documented in this file.  
This project adheres to [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [1.13.0] - 2026-11-30

### Fixed

- Google Images: j/k and Enter work again. Google's current image grid no longer puts a heading (`<h3>`) in each card, so no results were found and j/k did nothing. Clicking a card's link also no longer opens the preview, so Enter did not enlarge. Cards are now found by `div[data-lpage]`, and Enter clicks the element Google listens on (both observed in Chrome on 2026-11-30). Images loaded by infinite scroll are reachable too (#115).
- YouTube: shortcuts now work after searching from inside YouTube (the home page or a video page). The extension used to load only on pages opened directly at `/results` (#116).
- YouTube: no second highlight left behind after going back from a video (#116).
- YouTube: `a` searches Google for the YouTube query instead of opening the google.com home page, and `i`/`v`/`s`/`n`/`m` work there too (#116).
- A shortcut set to the `+` key is no longer saved as disabled (#117).
- With Caps Lock on, letter shortcuts (j/k/h/l, …) keep working (#117).
- Saving shortcuts no longer re-writes them to sync storage from every open tab. That spent the sync write quota and could leave a tab on its old shortcuts (#117).
- Enter activates a link or button you moved to with Tab, instead of opening the highlighted result (#118).
- The rating prompt can no longer reappear when an older tab saves its counter after another tab showed the prompt (#119).
- On a Google search page without the usual results container, tab-switch keys still work (#120).

### Changed

- Google Images: navigation follows the masonry grid. j/k move down/up within the column, and h/l (and ←/→) move to the vertically closest image in the left/right column. Image search has no pages, so h/l used to do nothing there. While the preview is open, it follows the selection. Esc or the close button (Google's own) closes the preview, after which Enter enlarges again and the previewed image is scrolled back into view (#115).
- The content script now loads on all `www.youtube.com` pages, so it is present when YouTube navigates to search results without a page load. Outside search results it stays inert, and YouTube's own keys (e.g. on video pages) are untouched (#116).

## [1.12.1] - 2026-09-25

### Fixed

- Shortcuts no longer fire while typing in Google's AI Overview follow-up box ("Ask anything"): pressing Enter there used to open the highlighted result and cancel the message. The keydown handler now judges the event's own target (which stays fixed even if the page moves focus while handling the keystroke) and recognizes `contenteditable` regions, ARIA text boxes and inputs inside open shadow roots; keystrokes during IME composition are ignored as well. Reported in a Chrome Web Store review (2026-09-10).

## [1.12.0] - 2026-08-13

### Added

- Individual shortcuts can now be disabled: press Backspace (or Delete) in a shortcut field in the popup to clear it, then Save. A cleared shortcut is stored as disabled and no longer reacts to any key. Requested in a Chrome Web Store review (2026-08-06, "How do I delete a shortcut?").

## [1.11.0] - 2026-07-14

### Added

- Internationalization (`_locales`): the extension name and store summary are now localized via `__MSG__` placeholders, with English (`en`, default) and Japanese (`ja`) messages. This unlocks a localized Japanese store listing in the Chrome Web Store dashboard after the next upload.

### Fixed

- Rating prompt now appears at most once per install. Previously, ignoring the toast (closing the tab without clicking) let it reappear on every later search page; it is now marked as shown the moment it is displayed.

## [1.10.0] - 2026-07-12

### Added

- In-page rating prompt: after opening enough search results, a one-time, dismissible toast invites a Chrome Web Store rating. The open counter is stored locally in `chrome.storage.sync`; no tracking and no external requests (clicking "Rate" opens the store page).

### Changed

- Optimize the store listing for discoverability: keyword-rich extension `name` and `description` in the manifest, plus a `short_name` for cramped surfaces.

## [1.9.6] - 2026-07-04

### Fixed

- Make YouTube playlist, course and Mix results selectable again: they render as `yt-lockup-view-model` host elements, and the CSS classes the old selector relied on were removed from YouTube's DOM. (#100)

### Maintenance

- Add E2E regression tests for previously uncaught errors (warmup page, SPA navigation to a watch page, empty result list). (#99)

## [1.9.5] - 2026-07-04

### Fixed

- Fix tab type detection on search URLs with `udm=1` (Web tab); recognize `udm` Web variants and fall back to the default tab type instead of throwing on unknown `tbm`/`udm` values (#90)
- Include results loaded by infinite scroll into `#botstuff` in All tab navigation. (#76)
- Stabilize YouTube search result navigation: remove stale keydown listeners piling up across SPA navigations, scope the search root to `ytd-search #contents`, and recover when results have not rendered yet. (#73)

### Changed

- On the Images tab, Enter now opens the preview (enlarge) panel and pressing Enter again opens the image's source page; Ctrl/Cmd/Shift+Enter opens the source page directly. (#72)

### Maintenance

- Add Playwright E2E tests that load the built extension and run against saved page snapshots without network access. (#92)
- Refactor dependency injection to wire only the Chrome API boundary; pure functions are now imported directly. (#97)

## [1.9.4] - 2025-08-14

### Fixed

- Fix arrow key navigation not called when modifier keys are pressed (#87)

## [1.9.3] - 2025-08-12

### Fixed

- Fix UX so reset button functionality only updates UI without saving to storage. (#75)
- Preserve text color for visited links. (#77)
- Fixed continuous loading triggered by auto-expanding "People also ask" sections.
- Fix highlight styles that were causing text alignment issues. (#84)

### Maintenance

- Refactor to split highlight.ts into separate modules. (#83)

## [1.9.2] - 2025-06-28

### Fixed

- Fix to stop scrolling on load.
- Fix to mix up of move up / down shortcut key customization.
- Fix a communication between content and background to immediately .update shortcut customization.
- Polish popup design.

### Maintenance

- Replace element IDs placeholders with actual IDs on build.

## [1.9.1] - 2025-06-24

### Fixed

- Fixed popup.ts's invalid import

## [1.9.0] - 2025-06-24

### Added

- Add YouTube Scroll up/down, open navigation (#32)

### Maintenance

- Refactor to separate dependency injections

## [1.8.0] - 2025-06-18

### Added

- Add YouTube shortcut key

### Fixed

- Instantly apply shortcut key changes without reloading

### Maintenance

- Add more unit tests

## [1.7.3] - 2025-06-15

### Fixed

- Fix Google Image search scroll and click (#31)
- Fix Google Video search scroll and click
- Fix Google News scroll and click

## [1.7.2] - 2025-05-29

### Fixed

- Fix Google search results scraping algorithm (#42)
- Fix "People also ask" section to be selectable and openable (#6)

### Maintenance

- Set up Jest
- Added GitHub Actions to run tests on pull requests against main

## [1.7.1] - 2025-05-29

### Fixed

- Fix tab type detector to work on all tabs (#35).

### Maintenance

- Set up Jest

## [1.7.0] - 2025-05-09

### Added

- Switch search tabs between videos, news, shopping, and map

## [1.6.2] - 2025-05-05

### Fixed

- Fix modifier key to click a link not working. In customization of open link, modifer keys are no longer allowed.

- Remove gradient background of popup.

## [1.6.1] - 2025-05-05

### Fixed

- Replace an error-prone blacklist with a whitelist for customizable shortcut keys to avoid a bug.

## [1.6.0] - 2025-05-04

### Added

- Add extension icons.
- Customize shortcut keys from popup (#20).

## [1.5.0] - 2025-04-04

### Added

- Open in a new tab ([#18](https://github.com/nwatab/search-navigator/pull/18)) by @nwatab

## [1.4.2] - 2025-04-03

### Fixed

- Stop scrolling on content load; only call `scrollIntoView` when a selected item is outside the viewport.
- Disable incorrect image-search element selection.

### Maintenance

- Separate some side-effects to improve maintainability.
- Add Prettier for consistent code formatting.

## [1.4.1] - 2025-03-21

### Changed

- Adapt to Google Search result HTML variations.

## [1.4.0] - 2025-03-14

### Added

- Google Image search support.
- Highlight visibility enhancements.

## [1.3.0] - 2025-03-14

### Fixed

- Corrected light/dark theme detection.
- Improved arrow-key navigation.

---

[1.9.4]: https://github.com/nwatab/search-navigator/compare/v1.9.3...v1.9.4
[1.9.3]: https://github.com/nwatab/search-navigator/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/nwatab/search-navigator/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/nwatab/search-navigator/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/nwatab/search-navigator/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/nwatab/search-navigator/compare/v1.7.3...v1.8.0
[1.7.3]: https://github.com/nwatab/search-navigator/compare/v1.7.2...v1.7.3
[1.7.2]: https://github.com/nwatab/search-navigator/compare/v1.7.1...v1.7.2
[1.7.1]: https://github.com/nwatab/search-navigator/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/nwatab/search-navigator/compare/v1.6.2...v1.7.0
[1.6.2]: https://github.com/nwatab/search-navigator/compare/v1.6.1...v1.6.2
[1.6.1]: https://github.com/nwatab/search-navigator/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/nwatab/search-navigator/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/nwatab/search-navigator/compare/v1.4.2...v1.5.0
[1.4.2]: https://github.com/nwatab/search-navigator/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/nwatab/search-navigator/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/nwatab/search-navigator/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/nwatab/search-navigator/releases/tag/v1.3.0
