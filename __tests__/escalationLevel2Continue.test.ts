/**
 * "Carry on with the questions" at the level 2 step goes back to the question
 * the person was on (technical lead's review, 6 December 2026: it showed
 * "[Missing phrase: ESCALATION_LEVEL_2]" and the conversation could not move on).
 * All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[]; e?: boolean };
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;
async function send(message: string, session: SessionState): Promise<{ body: Body; after: SessionState }> {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message, s: encode(session) }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  const body = (await res.json()) as Body;
  return { body, after: decode(body.s) };
}

let logSpy: jest.SpyInstance;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  setClaudeClientForTests({ messages: { create: jest.fn(() => Promise.reject(new Error('offline'))) } } as unknown as ClaudeClient);
});
afterEach(() => logSpy.mockRestore());

describe('the level 2 step', () => {
  for (const isSupporter of [false, true]) {
    test(`supporter=${isSupporter}: "Carry on with the questions" goes back to the question, and it can then be answered`, async () => {
      const gate = 'ARMED_FORCES_ASK' as SessionState['currentGate'];
      const start: SessionState = { ...createSession('t'), currentGate: gate, localAuthority: 'Wolverhampton', isSupporter,
        supportNeed: 'Emergency Housing', housingSituation: 'STAYING_SOMEWHERE', homeless: true, routeType: 'FULL', unclearCount: 2 };

      const atLevel2 = await send('qwxz', start);
      expect(atLevel2.after.currentGate).toBe('ESCALATION_LEVEL_2');
      expect(atLevel2.body.m).toContain('Carry on with the questions');

      const back = await send('3', atLevel2.after);
      expect(back.body.m).not.toContain('Missing phrase');
      expect(back.after.currentGate).toBe(gate);
      expect(back.after.unclearCount).toBe(0);
      expect(back.body.m).toContain('armed forces');

      const answered = await send('2', back.after);
      expect(answered.after.currentGate).not.toBe(gate);
      expect(answered.body.m).not.toContain('Missing phrase');
    });
  }

  test('anything other than the three options shows the step again, not a missing phrase', async () => {
    const s: SessionState = { ...createSession('t'), currentGate: 'ESCALATION_LEVEL_2', escalationReturnGate: 'ARMED_FORCES_ASK', localAuthority: 'Wolverhampton' };
    const { body } = await send('9', s);
    expect(body.m).not.toContain('Missing phrase');
  });
});
