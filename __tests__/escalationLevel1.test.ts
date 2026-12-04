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
