// Asking the website to close its frame when the chat is closed on /embed (lib/hostSignal.ts).

import { HOST_CLOSE_TYPE, notifyHostClose } from '../lib/hostSignal';

function frameWindow() {
  const sent: { message: unknown; origin: string }[] = [];
  const win = {
    self: {},
    top: {},
    parent: { postMessage: (message: unknown, origin: string) => { sent.push({ message, origin }); } },
  };
  return { win, sent };
}

describe('Closing the chat on /embed', () => {
  test('in a frame, the close request is sent with nothing else in the message', () => {
    const { win, sent } = frameWindow();
    notifyHostClose(win, 'https://www.streetsupport.net');
    expect(sent).toEqual([{ message: { type: 'ssn-va-close' }, origin: 'https://www.streetsupport.net' }]);
    expect(HOST_CLOSE_TYPE).toBe('ssn-va-close');
    expect(Object.keys(sent[0].message as object)).toEqual(['type']);
  });

  test('not in a frame, nothing is sent', () => {
    const { win, sent } = frameWindow();
    notifyHostClose({ ...win, top: win.self }, 'https://www.streetsupport.net');
    expect(sent).toEqual([]);
  });

  test('where the frame cannot tell whether it is framed, it treats itself as framed', () => {
    const { win, sent } = frameWindow();
    const crossOrigin = { self: win.self, parent: win.parent, get top(): unknown { throw new Error('cross-origin'); } };
    notifyHostClose(crossOrigin, 'https://www.streetsupport.net');
    expect(sent).toHaveLength(1);
  });

  test('where the page cannot be reached, it does not throw', () => {
    const win = { self: {}, top: {}, parent: { postMessage: () => { throw new Error('blocked'); } } };
    expect(() => notifyHostClose(win, 'https://www.streetsupport.net')).not.toThrow();
  });

  describe('target origin', () => {
    const saved = process.env.NEXT_PUBLIC_VA_HOST_ORIGIN;
    afterEach(() => {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_VA_HOST_ORIGIN;
      else process.env.NEXT_PUBLIC_VA_HOST_ORIGIN = saved;
    });

    test('the website address, where NEXT_PUBLIC_VA_HOST_ORIGIN is set', () => {
      process.env.NEXT_PUBLIC_VA_HOST_ORIGIN = 'https://www.streetsupport.net';
      const { win, sent } = frameWindow();
      notifyHostClose(win);
      expect(sent[0].origin).toBe('https://www.streetsupport.net');
    });

    test('any page holding the VA, where it is not set', () => {
      delete process.env.NEXT_PUBLIC_VA_HOST_ORIGIN;
      const { win, sent } = frameWindow();
      notifyHostClose(win);
      expect(sent[0].origin).toBe('*');
    });
  });
});
