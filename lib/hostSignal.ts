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

interface FrameWindow {
  self: unknown;
  top: unknown;
  parent: { postMessage: (message: HostSignal, targetOrigin: string) => void };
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
