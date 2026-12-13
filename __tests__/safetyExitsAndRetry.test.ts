/**
 * Safety exits and retries (technical lead's test runs, 13 December 2026).
 * - The modern slavery exit carries the quick exit note and Housing Options.
 * - The sexual violence exits carry Housing Options.
 * - A first unclear answer on the Safety from harm route keeps 999 first.
 */
import { handleSafetyOkToContinue, handleSafetyTypeOfHarm, startSafetyRoute } from '../lib/handlers/safety';
import { QUICK_EXIT_NOTE } from '../lib/phrasebank';
import { handleSAGenderAsk } from '../lib/handlers/crisis';
import { createSession } from '../lib/stateMachine';
import type { SessionState } from '../lib/types';

function base(extra: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), localAuthority: 'Wolverhampton', ...extra } as SessionState;
}

function exitFor(option: number, okChoice: number, extra: Partial<SessionState> = {}) {
  const s = base(extra);
  const harm = handleSafetyTypeOfHarm(s, option);
  return handleSafetyOkToContinue({ ...s, ...harm.stateUpdates } as SessionState, okChoice);
}

describe('Safety exits: Housing Options and the quick exit note', () => {
  test.each([[5], [6]])('modern slavery (option %i) has 999 first, Housing Options and the quick exit note', (opt) => {
    for (const ok of [1, 2]) {
      const r = exitFor(opt, ok);
      expect(r.text.indexOf('999')).toBeLessThan(r.text.indexOf('MODERN SLAVERY'));
      expect(r.text).toContain('HOUSING OPTIONS');
      expect(r.text).toContain(QUICK_EXIT_NOTE);
      expect(r.text.indexOf('HOUSING OPTIONS')).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
    }
  });

  test('modern slavery, supporter: same structure', () => {
    const r = exitFor(5, 1, { isSupporter: true, userType: 'SUPPORTER' } as Partial<SessionState>);
    expect(r.text.startsWith('If they are in immediate danger, call 999.')).toBe(true);
    expect(r.text).toContain('HOUSING OPTIONS');
    expect(r.text).toContain(QUICK_EXIT_NOTE);
  });

  test.each([[1], [2], [3], [4]])('sexual violence exit (gender option %i) has Housing Options before the quick exit note', (g) => {
    const r = handleSAGenderAsk(base({ currentGate: 'SA_GENDER_ASK' } as Partial<SessionState>), g);
    expect(r.text).toContain('HOUSING OPTIONS');
    expect(r.text).toContain(QUICK_EXIT_NOTE);
    expect(r.text.indexOf('HOUSING OPTIONS')).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
  });

  test.each([['SELF', false], ['SUPPORTER', true], ['PROFESSIONAL', false]])('sexual violence exits (%s): 999 first, Housing Options once, quick exit note once', (ut, sup) => {
    for (const g of [1, 2, 3, 4]) {
      const r = handleSAGenderAsk(base({ currentGate: 'SA_GENDER_ASK', userType: ut, isSupporter: sup } as Partial<SessionState>), g);
      expect(r.text.split('\n\n')[0]).toMatch(/immediate danger, call 999\.$/);
      expect(r.text.split('HOUSING OPTIONS').length - 1).toBe(1);
      expect(r.text.split(QUICK_EXIT_NOTE).length - 1).toBe(1);
      // Gendered exits: 999 first and last, twice in all, with nothing after the last but the quick exit note.
      if (g === 4) continue; // gender not given: the general exit, 999 first only
      expect((r.text.match(/immediate danger, call 999\./g) || []).length).toBe(2);
      const afterLast999 = r.text.slice(r.text.lastIndexOf('call 999.') + 'call 999.'.length);
      expect(afterLast999).not.toContain('HOUSING OPTIONS');
      expect(afterLast999).not.toContain('Rape Crisis');
    }
  });

  test('modern slavery: Housing Options and the quick exit note once each', () => {
    const r = exitFor(5, 1);
    expect(r.text.split('HOUSING OPTIONS').length - 1).toBe(1);
    expect(r.text.split(QUICK_EXIT_NOTE).length - 1).toBe(1);
  });

  test('sexual violence from the safety route (agreement given): 999 first, Housing Options once', () => {
    const s = base({ v4Option: 'safety', currentGate: 'SA_GENDER_ASK', safetyHarm: 'SEXUAL_VIOLENCE' } as Partial<SessionState>);
    const r = handleSAGenderAsk(s, 1);
    expect(r.text.startsWith("If you're in immediate danger, call 999.")).toBe(true);
    expect(r.text.split('HOUSING OPTIONS').length - 1).toBe(1);
  });

  test('the safety route question still opens with 999', () => {
    expect(startSafetyRoute(base()).text.startsWith('If you are in danger right now, call 999.')).toBe(true);
  });
});

// Through the chat route: a first unclear answer on the Safety from harm route
// keeps 999 first, the retry line after it.
import { POST } from '../app/api/chat/route';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import { getPhrase } from '../lib/phrasebank';

describe('Safety from harm route: a first unclear answer keeps 999 first', () => {
  const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
  async function send(message: string, session: SessionState): Promise<{ m?: string; s: string }> {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message, s: encode(session) }),
    });
    const res = await POST(req as unknown as Parameters<typeof POST>[0]);
    return (await res.json()) as { m?: string; s: string };
  }
  let logSpy: jest.SpyInstance;
  const saved = process.env.VA_SAFETY_ROUTE;
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    setClaudeClientForTests({ messages: { create: jest.fn(() => Promise.reject(new Error('not called'))) } } as unknown as ClaudeClient);
    process.env.VA_SAFETY_ROUTE = 'on';
  });
  afterEach(() => {
    logSpy.mockRestore();
    if (saved === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = saved;
  });

  test.each([[false], [true]])('supporter %s: 999 first, then "didn\'t catch that", then the question', async (sup) => {
    const s = base({ currentGate: 'SAFETY_TYPE_OF_HARM', isSupporter: sup, userType: sup ? 'SUPPORTER' : 'SELF' } as Partial<SessionState>);
    const body = await send('hmm not sure', s);
    const q = getPhrase('SAFETY_TYPE_OF_HARM', sup)!.text;
    const first = q.split('\n\n')[0];
    expect(first).toContain('999');
    expect(body.m!.startsWith(`${first} I didn't quite catch that.`)).toBe(true);
    expect(body.m).toContain(q.split('\n\n').slice(1).join('\n\n'));
  });
});
