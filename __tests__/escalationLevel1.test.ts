/**
 * Level 1 escalation: after two answers the assistant can't read, the next
 * answer is read against the three choices it offers, not the question
 * underneath. Before this, "1" at the age question took the under-16 exit
 * (technical lead, 4 December 2026). All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import { getPhrase } from '../lib/phrasebank';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[]; e?: boolean };
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;

async function send(message: string, session: SessionState): Promise<Body> {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, s: encode(session) }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return (await res.json()) as Body;
}

const atAge = (): SessionState =>
  ({ ...createSession('test'), currentGate: 'B5_PROFILE_AGE', localAuthority: 'Wolverhampton', routeType: 'QUICK', supportNeed: 'V4:food' });

// Two answers the assistant can't read (the AI is not available in tests, so
// typed text stays unread), ending on the level 1 choices.
async function toLevel1(): Promise<SessionState> {
  let s = atAge();
  s = decode((await send('qwzx', s)).s);
  const b = await send('qwzx', s);
  expect(b.m).toBe(getPhrase('ESCALATION_LEVEL_1_BRIDGE', false)!.text);
  return decode(b.s);
}

const UNDER_16_EXIT = /Childline/;

let logSpy: jest.SpyInstance;
let errSpy: jest.SpyInstance;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const create = jest.fn(() => Promise.reject(new Error('the AI is not called in these tests')));
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
});
afterEach(() => { logSpy.mockRestore(); errSpy.mockRestore(); setClaudeClientForTests(null); });

describe('level 1 escalation at the age question', () => {
  test('the conversation moves onto the level 1 step', async () => {
    const s = await toLevel1();
    expect(s.currentGate).toBe('ESCALATION_LEVEL_1');
    expect(s.escalationReturnGate).toBe('B5_PROFILE_AGE');
  });

  test('"1" there means "Explain things in a different way": the age question again, not the under-16 exit', async () => {
    const b = await send('1', await toLevel1());
    expect(b.e).toBe(false);
    expect(b.m).not.toMatch(UNDER_16_EXIT);
    expect(b.m).toBe(getPhrase('B5_PROFILE_AGE', false)!.text);
    expect(decode(b.s).currentGate).toBe('B5_PROFILE_AGE');
  });

  test('back at the age question, "1" (under 16) still takes the under-16 exit', async () => {
    const back = decode((await send('1', await toLevel1())).s);
    const b = await send('1', back);
    expect(b.m).toMatch(UNDER_16_EXIT);
    expect(b.e).toBe(true);
  });

  test('the under-16 exit still fires straight from the age question', async () => {
    const b = await send('1', atAge());
    expect(b.m).toMatch(UNDER_16_EXIT);
    expect(b.e).toBe(true);
  });

  test('"3" there starts again from the beginning', async () => {
    const b = await send('3', await toLevel1());
    expect(decode(b.s).currentGate).toBe('GATE0_CRISIS_DANGER');
  });
});

// The technical lead's review of #123 (6 December 2026).
async function unclearTwice(start: SessionState): Promise<SessionState> {
  let s = start;
  s = decode((await send('qwzx', s)).s);
  return decode((await send('qwzx', s)).s);
}

describe('anything other than the three choices is a fresh answer to the question', () => {
  test('"my partner hits me" at the level 1 step goes to the safety check, not level 2', async () => {
    const b = await send('my partner hits me', await toLevel1());
    const after = decode(b.s);
    expect(after.currentGate).not.toBe('ESCALATION_LEVEL_2');
    expect(after.currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
  });

  test('a typed "I\'m 15" at the level 1 step takes the under-16 exit', async () => {
    const b = await send("I'm 15", await toLevel1());
    expect(b.m).toMatch(UNDER_16_EXIT);
    expect(b.e).toBe(true);
  });

  test('a further unclear answer reaches level 2, with its phone number', async () => {
    const s = await toLevel1();
    const b = await send('qwzx', s);
    expect(decode(b.s).currentGate).toBe('ESCALATION_LEVEL_2');
    const phone = await send('2', decode(b.s));
    expect(phone.e).toBe(true);
  });
});

describe('going back shows the screen as it was', () => {
  test('from the second screen: no missing phrase, with its buttons', async () => {
    const start: SessionState = { ...createSession('t'), currentGate: 'B5_SECOND_SCREEN', v4Option: 'everyday', localAuthority: 'Wolverhampton' };
    const level1 = await unclearTwice(start);
    expect(level1.currentGate).toBe('ESCALATION_LEVEL_1');
    const b = await send('1', level1);
    expect(b.m).not.toMatch(/Missing phrase/);
    expect(b.o?.length).toBeGreaterThan(0);
    expect(decode(b.s).currentGate).toBe('B5_SECOND_SCREEN');
  });

  test('from the area check: no missing phrase, names the area, with its buttons', async () => {
    const start: SessionState = { ...createSession('t'), currentGate: 'LOCATION_CONFIRM', localAuthority: 'Walsall' };
    const level1 = await unclearTwice(start);
    const b = await send('1', level1);
    expect(b.m).not.toMatch(/Missing phrase/);
    expect(b.m).toContain('Walsall');
    expect(b.o?.length).toBeGreaterThan(0);
  });

  test('after going back, the count is kept, so the next unclear answer reaches level 2', async () => {
    const back = decode((await send('1', await toLevel1())).s);
    const b = await send('qwzx', back);
    expect(decode(b.s).currentGate).toBe('ESCALATION_LEVEL_2');
  });

  test('level 2 "Carry on with the questions" goes back to the question, with a fresh count', async () => {
    const level2 = decode((await send('qwzx', await toLevel1())).s);
    const b = await send('3', level2);
    expect(b.m).not.toMatch(/Missing phrase/);
    const after = decode(b.s);
    expect(after.currentGate).toBe('B5_PROFILE_AGE');
    expect(after.unclearCount).toBe(0);
  });
});

describe('the under-16 and fire or flood area questions stay out of the escalation', () => {
  test.each(['CRISIS_UNDER16_LOCATION', 'CRISIS_FIRE_FLOOD_LOCATION'] as const)('%s: two unclear answers show the national help, not the escalation', async (gate) => {
    const start: SessionState = { ...createSession('t'), currentGate: gate };
    const once = await send('qwzx', start);
    expect(decode(once.s).currentGate).toBe(gate);
    const twice = await send('qwzx', decode(once.s));
    const after = decode(twice.s);
    expect(after.currentGate).not.toMatch(/ESCALATION/);
    expect(twice.m).not.toMatch(/feeling difficult|Explain things in a different way/);
    if (gate === 'CRISIS_UNDER16_LOCATION') expect(twice.m).toMatch(/Childline/);
    else expect(twice.m).toMatch(/Shelter/);
  });
});

// Technical lead's review of #123, 8 December 2026 (not blocking).
describe('level 1 and 2: the count after Skip and Start again, and level 2 with no return step', () => {
  test.each([['2', 'Skip'], ['3', 'Start again']])('"%s" (%s) sets the unclear count back to 0', async (choice) => {
    const s = await toLevel1();
    expect(decode((await send(choice, s)).s).unclearCount).toBe(0);
  });

  test('"Continue" at level 2 with no return step saved goes back to the first question, a real step', async () => {
    const s: SessionState = { ...createSession('test'), currentGate: 'ESCALATION_LEVEL_2', escalationReturnGate: null, localAuthority: 'Wolverhampton' };
    const b = await send('3', s);
    expect(decode(b.s).currentGate).toBe('GATE0_CRISIS_DANGER');
  });
});
