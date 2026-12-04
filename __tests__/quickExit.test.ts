// Quick exit ("Exit this page"): "Quick exit: proposal for review",
// Managing Director, 19 November 2026.

import type { SessionState } from '../lib/types';
import { createSession, processInput } from '../lib/stateMachine';
import { QUICK_EXIT_NOTE } from '../lib/phrasebank';
import { EXIT_REPLACE_URL, EXIT_REPLACES_HISTORY, EXIT_URL, createShiftCounter, performExit, shiftPrompt, shouldReloadOnPageShow } from '../lib/quickExit';
import { dvExitFirstShown } from '../test-utils/dvExit';

function sessionAt(gate: SessionState['currentGate'], over: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, localAuthority: 'Wolverhampton', ...over };
}

describe('Exit this page: what happens on press', () => {
  test('someone pressing exit has the screen covered, the conversation cleared and requests cancelled before the tab leaves', () => {
    const order: string[] = [];
    let went: string | null = null;
    performExit({
      cover: () => order.push('cover'),
      cancelRequests: () => order.push('cancel'),
      clear: () => order.push('clear'),
      navigate: (url) => { order.push('navigate'); went = url; },
    });
    expect(order).toEqual(['cover', 'cancel', 'clear', 'navigate']);
    expect(went).toBe(EXIT_URL);
  });

  test('the tab still leaves if clearing the conversation fails', () => {
    let went = false;
    performExit({
      cover: () => { throw new Error('no body'); },
      cancelRequests: () => { throw new Error('nothing to cancel'); },
      clear: () => { throw new Error('state error'); },
      navigate: () => { went = true; },
    });
    expect(went).toBe(true);
  });

  test('people are sent to BBC Weather, a page that is the same for everyone', () => {
    expect(EXIT_URL).toBe('https://www.bbc.co.uk/weather');
  });

  test('BBC Weather opens in a new tab, and this tab is replaced with a weather search, out of its history', () => {
    const calls: string[] = [];
    performExit({
      cover: () => {}, cancelRequests: () => {}, clear: () => {},
      openTab: (url) => calls.push(`open ${url}`),
      navigate: (url, replace) => calls.push(`${replace ? 'replace' : 'go'} ${url}`),
    });
    expect(EXIT_REPLACES_HISTORY).toBe(true);
    expect(calls).toEqual([`open ${EXIT_URL}`, `replace ${EXIT_REPLACE_URL}`]);
  });

  test('if opening the new tab fails, this tab still leaves', () => {
    let went: string | null = null;
    performExit({
      cover: () => {}, cancelRequests: () => {}, clear: () => {},
      openTab: () => { throw new Error('blocked'); },
      navigate: (url) => { went = url; },
    });
    expect(went).toBe(EXIT_REPLACE_URL);
  });

  test('a page restored from the browser cache, for example on Back, reloads empty', () => {
    expect(shouldReloadOnPageShow(true)).toBe(true);
    expect(shouldReloadOnPageShow(false)).toBe(false);
  });
});

describe('Exit this page: Shift three times', () => {
  // A press: Shift down then up, on its own.
  const press = (c: ReturnType<typeof createShiftCounter>, t: number) => { c.onKeyDown('Shift'); return c.onKeyUp('Shift', t); };

  test('someone pressing Shift three times within five seconds leaves, and hears how many are left', () => {
    const c = createShiftCounter();
    expect(press(c, 0)).toBe(2);
    expect(press(c, 800)).toBe(1);
    expect(press(c, 1600)).toBe(0);
    expect(shiftPrompt(2)).toBe('Shift, press 2 more times to exit.');
    expect(shiftPrompt(1)).toBe('Shift, press 1 more time to exit.');
  });

  test('a press counts when Shift is released, not when it goes down', () => {
    const c = createShiftCounter();
    press(c, 0); press(c, 100);
    c.onKeyDown('Shift');
    expect(c.onKeyUp('Shift', 200)).toBe(0);
  });

  test('someone typing capitals at normal speed does not trigger it', () => {
    const c = createShiftCounter();
    const results: (number | null)[] = [];
    'HeLLo WoRLD'.split('').forEach((ch, i) => {
      if (ch !== ch.toLowerCase()) c.onKeyDown('Shift');
      c.onKeyDown(ch);
      c.onKeyUp(ch, i * 150);
      if (ch !== ch.toLowerCase()) results.push(c.onKeyUp('Shift', i * 150 + 50));
    });
    expect(results.every(r => r === null)).toBe(true);
  });

  test('three Shift-clicks to select text never leave', () => {
    const c = createShiftCounter();
    const results = [0, 300, 600].map(t => { c.onKeyDown('Shift'); c.onPointerDown(true); return c.onKeyUp('Shift', t); });
    expect(results).toEqual([null, null, null]);
  });

  test('another key between presses starts the count again', () => {
    const c = createShiftCounter();
    press(c, 0); press(c, 200);
    c.onKeyDown('a'); c.onKeyUp('a', 300);
    expect(press(c, 400)).toBe(2);
  });

  test('presses more than five seconds apart do not add up', () => {
    const c = createShiftCounter();
    press(c, 0); press(c, 3000);
    expect(press(c, 6000)).toBe(1);
  });

  test('holding Shift down counts once', () => {
    const c = createShiftCounter();
    c.onKeyDown('Shift'); c.onKeyDown('Shift', true); c.onKeyDown('Shift', true);
    expect(c.onKeyUp('Shift', 90)).toBe(2);
  });
});

describe('The safety note', () => {
  test('someone choosing Safety from harm is told how to leave quickly before the first question', () => {
    const r = processInput(sessionAt('B5_MAIN_SUPPORT_NEED', { routeType: 'QUICK' }), '2');
    expect(r.stateUpdates.currentGate).toBe('SAFETY_TYPE_OF_HARM');
    expect(r.text).toContain(QUICK_EXIT_NOTE);
    // 999 still comes first, and the question after the note
    expect(r.text.indexOf('999')).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
    expect(r.text.indexOf(QUICK_EXIT_NOTE)).toBeLessThan(r.text.indexOf('Which of these'));
  });

  test('a supporter is shown the same note', () => {
    const r = processInput(sessionAt('B5_MAIN_SUPPORT_NEED', { routeType: 'QUICK', isSupporter: true, userType: 'SUPPORTER' }), '2');
    expect(r.text).toContain(QUICK_EXIT_NOTE);
  });

  test('someone at the domestic abuse exit is shown help first, then how to leave quickly', () => {
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female' }));
    expect(r.stateUpdates.safeguardingTriggered).toBe(true);
    expect(r.text).toContain(QUICK_EXIT_NOTE);
    expect(r.text.indexOf('0808 2000 247')).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
  });

  test('where an exit closes on its 999 line, that line stays last', () => {
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female', isSupporter: true, userType: 'SUPPORTER', localAuthority: null }));
    expect(r.text).toContain(QUICK_EXIT_NOTE);
    expect(r.text.trim().endsWith("If they're in immediate danger, call 999.")).toBe(true);
  });

  test('someone at the sexual violence exit is shown help first, then how to leave quickly', () => {
    const r = processInput(sessionAt('SA_GENDER_ASK'), '2');
    expect(r.sessionEnded).toBe(true);
    expect(r.text).toContain(QUICK_EXIT_NOTE);
    expect(r.text.indexOf('SEXUAL VIOLENCE SUPPORT')).toBeGreaterThan(-1);
    expect(r.text.indexOf(QUICK_EXIT_NOTE)).toBeGreaterThan(r.text.indexOf('SEXUAL VIOLENCE SUPPORT'));
  });

  test('the note never promises the exit clears browsing history', () => {
    expect(QUICK_EXIT_NOTE).toContain('not your browsing history');
  });
});

describe('The safety note on every domestic abuse and sexual violence exit', () => {
  const audiences: Array<[string, Partial<SessionState>]> = [
    ['self', { isSupporter: false, userType: 'SELF' }],
    ['supporter', { isSupporter: true, userType: 'SUPPORTER' }],
    ['professional', { isSupporter: true, userType: 'PROFESSIONAL' }],
  ];
  const genders = ['1', '2', '3', '4']; // female, male, non-binary or other, prefer not to say
  const count = (text: string) => text.split(QUICK_EXIT_NOTE).length - 1;

  test('every exit shows the note exactly once, with and without local services', () => {
    const misses: string[] = [];
    for (const la of ['Wolverhampton', null]) {
      for (const [who, a] of audiences) {
        for (const g of genders) {
          const dvGender = ['Female', 'Male', 'Non-binary or other', 'Prefer not to say'][Number(g) - 1];
          for (const children of ['1', '2']) {
            const s = sessionAt('DV_CHILDREN_ASK', { ...a, dvGender, localAuthority: la });
            const r = children === '2' ? dvExitFirstShown(s) : processInput(s, children);
            if (count(r.text) !== 1) misses.push(`DV ${who} ${dvGender} children=${children} la=${la}`);
          }
          const sa = processInput(sessionAt('SA_GENDER_ASK', { ...a, localAuthority: la }), g);
          if (count(sa.text) !== 1) misses.push(`SA ${who} gender=${g} la=${la}`);
        }
      }
    }
    expect(misses).toEqual([]);
  });

  test('where nothing local follows the help, the 999 line stays last', () => {
    const misses: string[] = [];
    for (const [who, a] of audiences) {
      for (const g of genders) {
        const dvGender = ['Female', 'Male', 'Non-binary or other', 'Prefer not to say'][Number(g) - 1];
        for (const children of ['1', '2']) {
          const s = sessionAt('DV_CHILDREN_ASK', { ...a, dvGender, localAuthority: null });
          const r = children === '2' ? dvExitFirstShown(s) : processInput(s, children);
          // The general exit where gender isn't given puts 999 first instead (#93)
          if (dvGender === 'Prefer not to say') {
            if (!/999/.test(r.text.trim().split('\n')[0])) misses.push(`DV ${who} general: 999 not first`);
            continue;
          }
          const last = r.text.trim().split('\n').pop() ?? '';
          if (!/call 999\.?$/.test(last.trim())) misses.push(`DV ${who} ${dvGender} children=${children}`);
        }
      }
    }
    expect(misses).toEqual([]);
  });
});

describe('The safety note on the Safety route\'s help-now exits', () => {
  test.each([['DOMESTIC_ABUSE', '0808 2000 247'], ['SEXUAL_VIOLENCE', '0808 500 2222']])(
    'someone choosing help now for %s sees the help first, then how to leave quickly, with nothing asked in between',
    (harm: string, line: string) => {
      const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: harm as SessionState['safetyHarm'] }), '2');
      expect(r.sessionEnded).toBe(true);
      expect(r.text.split(QUICK_EXIT_NOTE).length - 1).toBe(1);
      expect(r.text.indexOf('999')).toBeLessThan(r.text.indexOf(line));
      expect(r.text.indexOf(line)).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
    },
  );
});
