// Telling the website the VA is open (lib/hostSignal.ts).

import { HOST_SIGNAL_TYPE, notifyHost } from '../lib/hostSignal';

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
