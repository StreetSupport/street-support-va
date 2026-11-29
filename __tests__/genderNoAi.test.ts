/**
 * The gender questions never send a typed answer to the AI (Managing Director,
 * 29 November 2026, on James Cross's review of #81). An unclear answer is
 * asked again. All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession, GENDER_GATES } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[] };
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;
async function send(message: string, session: SessionState): Promise<Body> {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message, s: encode(session) }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return (await res.json()) as Body;
}

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

describe('an unclear typed answer at a gender question', () => {
  for (const gate of ['B4_GENDER', 'B5_PROFILE_GENDER', 'C3Q4_GENDER']) {
    for (const typed of ['m', 'a', 'no', 'something hard to describe']) {
      test(`${gate}: "${typed}" is not sent to the AI, is not stored as a gender, and the question is asked again`, async () => {
        const create = jest.fn(() => Promise.reject(new Error('not called')));
        setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
        const s: SessionState = { ...createSession('test'), currentGate: gate as SessionState['currentGate'], localAuthority: 'Wolverhampton' };
        const body = await send(typed, s);
        const after = decode(body.s);
        expect(create).not.toHaveBeenCalled();
        expect(after.currentGate).toBe(gate);
        expect(after.gender ?? null).toBeNull();
        expect(after.detailedGender ?? null).toBeNull();
      });
    }
  }

  test('every gender question is covered by the rule', () => {
    expect([...GENDER_GATES].sort()).toEqual(['B4_GENDER', 'B5_PROFILE_GENDER', 'C3Q4_GENDER', 'DV_GENDER_ASK', 'SA_GENDER_ASK']);
  });
});
