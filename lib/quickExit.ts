// Quick exit ("Exit this page"), as set out in "Quick exit: proposal for review"
// (Managing Director, 19 November 2026; for technical lead review). The pattern
// follows the GOV.UK Design System's Exit this page component.
//
// What it is designed to do, in this order and without waiting for anything:
//   1. cover the screen at once, so a slow connection does not leave it showing;
//   2. clear the conversation and any half-typed message, and cancel any request
//      in progress so its reply cannot bring them back;
//   3. open BBC Weather in a new tab, and replace this tab with an ordinary
//      weather search, so our page drops out of its history (Shelter's quick
//      exit; James Cross's review of #69, 24 November 2026). If the new tab is
//      blocked, this tab still leaves.
// The tab's title and icon are made ordinary at once, with the cover, so a slow
// phone never shows our name while the next page loads.
// Nothing is sent to the VA's server on exit. Clearing the screen does not
// delete what has already been sent: see the proposal's decision 5 record.
//
// Kept free of React and the DOM so the behaviour can be tested directly.
// Changes require review: this is safeguarding-adjacent (Safeguarding Contract,
// the Safety from harm route's quick exit).

export const EXIT_URL = 'https://www.bbc.co.uk/weather';
// What this tab becomes when the exit opens BBC Weather in a new tab.
export const EXIT_REPLACE_URL = 'https://www.google.com/search?q=weather';

// Whether the exit replaces the current page in the tab's history, so Back does
// not return to it (proposal, open question 3, settled by the technical lead:
// on, with the new tab, as Shelter's; James Cross, 24 November 2026).
export const EXIT_REPLACES_HISTORY = true;
// The button opens the new tab. From Shift, browsers normally block it (a
// modifier key does not count as the person doing something), so the tab
// itself goes to the weather search instead: it still leaves.
export const EXIT_OPENS_NEW_TAB = true;

// What the tab shows while the next page loads.
export const EXIT_TAB_TITLE = 'Weather';
export const TRANSPARENT_ICON = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// Shift pressed three times within five seconds, as the GOV.UK Exit this page
// component counts it (technical lead's review of website #445, 1 December
// 2026): a press counts when Shift is released on its own; any other key
// resets the count, and so does Shift held with another key or with a click
// (Shift-click to select text never leaves).
export const SHIFT_PRESSES = 3;
export const SHIFT_WINDOW_MS = 5000;

export interface ShiftCounter {
  /** Feed every keydown. */
  onKeyDown(key: string, isRepeat?: boolean): void;
  /**
   * Feed every keyup. Returns how many more presses are needed (0: leave now),
   * or null where the key did not count.
   */
  onKeyUp(key: string, timeMs: number): number | null;
  /** Feed every pointer press, with whether Shift was held. */
  onPointerDown(shiftKey: boolean): void;
}

export function createShiftCounter(presses = SHIFT_PRESSES, windowMs = SHIFT_WINDOW_MS): ShiftCounter {
  let times: number[] = [];
  // Shift was used with something else since it went down.
  let spoiled = false;
  return {
    onKeyDown(key, isRepeat = false) {
      if (key === 'Shift') {
        // Holding Shift down repeats the event; only a fresh press starts clean.
        if (!isRepeat) spoiled = false;
        return;
      }
      times = [];
      spoiled = true;
    },
    onKeyUp(key, timeMs) {
      if (key !== 'Shift') return null;
      if (spoiled) { spoiled = false; times = []; return null; }
      times = [...times.filter(t => timeMs - t < windowMs), timeMs];
      if (times.length >= presses) { times = []; return 0; }
      return presses - times.length;
    },
    onPointerDown(shiftKey) {
      if (shiftKey) { times = []; spoiled = true; }
    },
  };
}

/** What a screen reader hears after each counted press (GOV.UK's wording). */
export function shiftPrompt(remaining: number): string {
  return remaining === 1
    ? 'Shift, press 1 more time to exit.'
    : `Shift, press ${remaining} more times to exit.`;
}

/**
 * Tell the next page nothing about where the person came from. The exit's
 * replace would otherwise send the site's referrer policy's origin. Called in
 * the cover step, before anything navigates.
 */
export const NO_REFERRER_META = { name: 'referrer', content: 'no-referrer' } as const;

export interface ExitSteps {
  cover: () => void;
  clear: () => void;
  cancelRequests: () => void;
  openTab?: (url: string) => void;
  navigate: (url: string, replaceHistory: boolean) => void;
}

/**
 * Run the exit. Each step is guarded so a failure in one never stops the tab
 * leaving: the navigation always runs.
 */
export function performExit(steps: ExitSteps): void {
  const attempt = (f: () => void) => { try { f(); } catch { /* keep going: leaving matters most */ } };
  attempt(steps.cover);
  attempt(steps.cancelRequests);
  attempt(steps.clear);
  const opensTab = EXIT_OPENS_NEW_TAB && !!steps.openTab;
  if (opensTab) attempt(() => steps.openTab!(EXIT_URL));
  steps.navigate(opensTab ? EXIT_REPLACE_URL : EXIT_URL, EXIT_REPLACES_HISTORY);
}

/**
 * A page restored from the browser's back-forward cache would show the
 * conversation as it was. Such a page reloads empty instead.
 */
export function shouldReloadOnPageShow(persisted: boolean): boolean {
  return persisted;
}
