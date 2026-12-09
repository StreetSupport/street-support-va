// Telling the website the VA is open (Managing Director, 30 November 2026).
//
// Where the VA sits in a frame on the website, the website hides its own phone
// exit bar while the VA is open, so only the VA's exit shows and nothing covers
// it (website: src/app/globals.css, data-va-full-screen). A page from another
// address cannot see into the frame, so the VA tells it. The message carries
// only whether the VA is open: nothing the person has said or chosen.
//
// The website checks the message comes from the VA's address before acting on
// it. NEXT_PUBLIC_VA_HOST_ORIGIN, where set, limits who receives it to the
// website's address.

export const HOST_SIGNAL_TYPE = 'ssn-va-open';

export interface HostSignal {
  type: typeof HOST_SIGNAL_TYPE;
  open: boolean;
}

export const HOST_CLOSE_TYPE = 'ssn-va-close';

export interface HostCloseSignal {
  type: typeof HOST_CLOSE_TYPE;
}

interface FrameWindow {
  self: unknown;
  top: unknown;
  parent: { postMessage: (message: HostSignal | HostCloseSignal, targetOrigin: string) => void };
}

function framed(win: FrameWindow): boolean {
  try { return win.top !== win.self; } catch { return true; }
}

/** Send the open state to the page holding the VA. Does nothing outside a frame; never throws. */
export function notifyHost(open: boolean, win: FrameWindow, targetOrigin: string = process.env.NEXT_PUBLIC_VA_HOST_ORIGIN || '*'): void {
  if (!framed(win)) return;
  try {
    win.parent.postMessage({ type: HOST_SIGNAL_TYPE, open }, targetOrigin);
  } catch {
    // The page holding the VA is not told; the VA itself works as before.
  }
}

interface PageWindow extends FrameWindow {
  addEventListener: (type: 'pagehide', listener: () => void) => void;
  removeEventListener: (type: 'pagehide', listener: () => void) => void;
}

/**
 * While the VA is open, say closed when the page goes away (pagehide): a page
 * that unloads, or reloads and fails, does not run React's cleanup, so the
 * website's button would stay hidden (technical lead's review of #101,
 * 6 December 2026). Returns the function that stops listening.
 */
export function closeOnPageHide(open: boolean, win: PageWindow, targetOrigin?: string): () => void {
  if (!open) return () => {};
  const onHide = () => notifyHost(false, win, targetOrigin);
  win.addEventListener('pagehide', onHide);
  return () => win.removeEventListener('pagehide', onHide);
}

/**
 * On /embed, ask the page holding the VA to close its frame, after the person
 * has closed the chat. The message is a fixed value: nothing the person has
 * said or chosen. Does nothing outside a frame; never throws.
 */
export function notifyHostClose(win: FrameWindow, targetOrigin: string = process.env.NEXT_PUBLIC_VA_HOST_ORIGIN || '*'): void {
  if (!framed(win)) return;
  try {
    win.parent.postMessage({ type: HOST_CLOSE_TYPE }, targetOrigin);
  } catch {
    // The page holding the VA is not told; the chat is already closed.
  }
}

interface LoadingWindow extends FrameWindow {
  document: { readyState: string };
  addEventListener: (type: 'load', listener: () => void, options?: { once: boolean }) => void;
  removeEventListener: (type: 'load', listener: () => void) => void;
}

/**
 * While the VA is open, say so again once its page has finished loading. The
 * website watches the frame's load to bring its button back after a reload, so
 * if the VA says open before the frame's load (a slow image on the page), the
 * button would come back over the VA's exit bar while it is still open
 * (technical lead's review of website #452, 9 December 2026). Returns the
 * function that stops listening.
 */
export function sayOpenAgainOnLoad(open: boolean, win: LoadingWindow, targetOrigin?: string): () => void {
  if (!open || win.document.readyState === 'complete') return () => {};
  const onLoad = () => notifyHost(true, win, targetOrigin);
  win.addEventListener('load', onLoad, { once: true });
  return () => win.removeEventListener('load', onLoad);
}
