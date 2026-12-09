/**
 * Technical lead's review of #134, 9 December 2026: text typed in the postcode
 * box that isn't a postcode never goes to the postcode lookup, so the chat
 * reads it for the under-16 and safety checks, as it would anywhere else. All
 * inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';

import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[]; e?: boolean };
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;

const INVALID = { success: false, error: 'Invalid postcode' };
async function postcodeBox(typed: string | undefined, session: SessionState, locationData: object = INVALID): Promise<Body> {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: '__LOCATION_RESULT__', s: encode(session), locationData, ...(typed ? { typed } : {}) }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return (await res.json()) as Body;
}

const atPostcode = (): SessionState => ({ ...createSession('test'), currentGate: 'LOCATION_POSTCODE' });
const savedSwitch = process.env.VA_SAFETY_ROUTE;
let logSpy: jest.SpyInstance;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  setClaudeClientForTests({ messages: { create: jest.fn(() => Promise.reject(new Error('the AI is not called'))) } } as unknown as ClaudeClient);
});
afterEach(() => {
  logSpy.mockRestore();
  if (savedSwitch === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = savedSwitch;
});

test('a disclosure typed in the postcode box gets the safety question, not "not valid"', async () => {
  const body = await postcodeBox('my partner hits me', atPostcode());
  expect(decode(body.s).currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
  expect(body.m!.startsWith("If you're in immediate danger, call 999.")).toBe(true);
});

test('an age under 16 typed in the postcode box goes to the under-16 exit', async () => {
  const body = await postcodeBox("I'm 14", atPostcode());
  expect(body.m).toMatch(/sounds like you may be under 16/);
});

test('anything else still gets "not valid", as before', async () => {
  const before = await postcodeBox(undefined, atPostcode());
  const after = await postcodeBox('Jane Smith', atPostcode());
  expect(after.m).toBe(before.m);
  expect(decode(after.s).currentGate).toBe(decode(before.s).currentGate);
});

test('the typed text is never logged', async () => {
  await postcodeBox('my partner hits me', atPostcode());
  for (const call of logSpy.mock.calls) expect(JSON.stringify(call)).not.toContain('partner');
});

