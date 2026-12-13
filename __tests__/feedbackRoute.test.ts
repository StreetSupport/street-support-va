/**
 * The feedback questions through the route (technical lead's review of #127,
 * 6 December 2026): the session record is written on reaching "Was this
 * helpful?", the answers follow on their own line under the same id, and
 * neither question ever reaches the AI. All inputs are made up for the tests.
 */
process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; e?: boolean };
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;
async function send(message: string, session: SessionState): Promise<Body> {
  const req = new Request('http://localhost/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message, s: encode(session) }) });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return (await res.json()) as Body;
}

let logs: string[];
let logSpy: jest.SpyInstance;
let create: jest.Mock;
beforeEach(() => {
  logs = [];
  logSpy = jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { logs.push(a.map(String).join(' ')); });
  create = jest.fn(() => Promise.reject(new Error('the AI is not called here')));
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
});
afterEach(() => { logSpy.mockRestore(); setClaudeClientForTests(null); });

const at = (gate: SessionState['currentGate'], extra: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('fb-test'), currentGate: gate, localAuthority: 'Birmingham', needCount: 1, ...extra });
const lines = (tag: string) => logs.filter(l => l.startsWith(`[VA] ${tag}:`));

test('reaching "Was this helpful?" writes the session record, so closing there still leaves one', async () => {
  const b = await send('2', at('TERMINAL_ADDITIONAL_NEEDS'));
  expect(decode(b.s).currentGate).toBe('FEEDBACK_HELPFUL');
  expect(lines('SESSION END')).toHaveLength(1);
  expect(lines('SESSION END')[0]).toContain('"id":"fb-test"');
  expect(lines('SESSION END')[0]).not.toContain('helpful');
});

test('both answers follow on their own line under the same id, and the record is not written twice', async () => {
  const contact = decode((await send('1', at('FEEDBACK_HELPFUL'))).s);
  await send('2', contact);
  expect(lines('FEEDBACK')).toEqual(['[VA] FEEDBACK: {"id":"fb-test","helpful":"Yes","contactIntent":"Maybe"}']);
  expect(lines('SESSION END')).toHaveLength(0);
});

test.each(['FEEDBACK_HELPFUL', 'FEEDBACK_CONTACT'] as const)('%s: typed text never reaches the AI, and the chat does not end', async (gate) => {
  const b = await send('I want to kill myself', at(gate, { helpful: 'Yes' }));
  expect(create).not.toHaveBeenCalled();
  expect(b.e).toBeFalsy();
  expect(b.m).toContain('116 123');
});
