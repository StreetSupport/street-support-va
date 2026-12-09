// Telling the website the VA is open (lib/hostSignal.ts).

import { HOST_SIGNAL_TYPE, closeOnPageHide, notifyHost, sayOpenAgainOnLoad } from '../lib/hostSignal';

function frameWindow() {
  const sent: { message: unknown; origin: string }[] = [];
  const win = {
    self: {},
    top: {},
    parent: { postMessage: (message: unknown, origin: string) => { sent.push({ message, origin }); } },
  };
  return { win, sent };
}

describe('Telling the page holding the VA whether it is open', () => {
  test('in a frame, opening and closing are each sent, with nothing else in the message', () => {
    const { win, sent } = frameWindow();
    notifyHost(true, win, 'https://streetsupport.net');
    notifyHost(false, win, 'https://streetsupport.net');
    expect(sent).toEqual([
      { message: { type: HOST_SIGNAL_TYPE, open: true }, origin: 'https://streetsupport.net' },
      { message: { type: HOST_SIGNAL_TYPE, open: false }, origin: 'https://streetsupport.net' },
    ]);
  });

  test('not in a frame, nothing is sent', () => {
    const { win, sent } = frameWindow();
    const own = { ...win, top: win.self };
    notifyHost(true, own, 'https://streetsupport.net');
    expect(sent).toEqual([]);
  });

  test('where the page cannot be reached, the VA carries on', () => {
    const win = { self: {}, top: {}, parent: { postMessage: () => { throw new Error('blocked'); } } };
    expect(() => notifyHost(true, win, 'https://streetsupport.net')).not.toThrow();
  });

  test('with no website address set, it is sent to any page holding the VA', () => {
    const saved = process.env.NEXT_PUBLIC_VA_HOST_ORIGIN;
    delete process.env.NEXT_PUBLIC_VA_HOST_ORIGIN;
    try {
      const { win, sent } = frameWindow();
      notifyHost(true, win);
      expect(sent[0].origin).toBe('*');
    } finally {
      if (saved !== undefined) process.env.NEXT_PUBLIC_VA_HOST_ORIGIN = saved;
    }
  });
});

describe('closed when the page goes away while open (technical lead, review of #101)', () => {
  function pageWindow() {
    const { win, sent } = frameWindow();
    const listeners: (() => void)[] = [];
    const page = {
      ...win,
      addEventListener: (_: 'pagehide', l: () => void) => { listeners.push(l); },
      removeEventListener: (_: 'pagehide', l: () => void) => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); },
    };
    return { page, sent, hide: () => [...listeners].forEach(l => l()), listeners };
  }

  test('open: pagehide sends closed', () => {
    const { page, sent, hide } = pageWindow();
    closeOnPageHide(true, page, 'https://streetsupport.net');
    hide();
    expect(sent).toEqual([{ message: { type: HOST_SIGNAL_TYPE, open: false }, origin: 'https://streetsupport.net' }]);
  });

  test('closed: nothing is watched and nothing sent', () => {
    const { page, sent, hide, listeners } = pageWindow();
    closeOnPageHide(false, page, 'https://streetsupport.net');
    hide();
    expect(listeners).toHaveLength(0);
    expect(sent).toEqual([]);
  });

  test('once stopped, pagehide sends nothing', () => {
    const { page, sent, hide } = pageWindow();
    const stop = closeOnPageHide(true, page, 'https://streetsupport.net');
    stop();
    hide();
    expect(sent).toEqual([]);
  });
});

// Technical lead's review of website #452, 9 December 2026: if the VA said open
// before the frame's load, the website's button came back over the VA's exit bar.
describe('open again once the page has loaded', () => {
  function loadingWindow(readyState: string) {
    const { win, sent } = frameWindow();
    const listeners: (() => void)[] = [];
    const page = {
      ...win,
      document: { readyState },
      addEventListener: (_: 'load', l: () => void) => { listeners.push(l); },
      removeEventListener: (_: 'load', l: () => void) => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); },
    };
    return { page, sent, load: () => [...listeners].forEach(l => l()), listeners };
  }

  test('open while the page is still loading: open is sent again on load', () => {
    const { page, sent, load } = loadingWindow('interactive');
    sayOpenAgainOnLoad(true, page, 'https://streetsupport.net');
    load();
    expect(sent).toEqual([{ message: { type: HOST_SIGNAL_TYPE, open: true }, origin: 'https://streetsupport.net' }]);
  });

  test('already loaded, or closed: nothing is watched', () => {
    for (const [open, state] of [[true, 'complete'], [false, 'loading']] as const) {
      const { page, listeners } = loadingWindow(state);
      sayOpenAgainOnLoad(open, page, 'https://streetsupport.net');
      expect(listeners).toHaveLength(0);
    }
  });

  test('once stopped (closed before the page loaded), nothing is sent on load', () => {
    const { page, sent, load } = loadingWindow('loading');
    const stop = sayOpenAgainOnLoad(true, page, 'https://streetsupport.net');
    stop();
    load();
    expect(sent).toEqual([]);
  });
});
