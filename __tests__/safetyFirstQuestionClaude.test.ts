/**
 * Claude may read typed text on the first question (AI boundaries contract):
 * the Safety screen then asks the person to choose. Whatever Claude picks, the
 * Safety option must land on the type-of-harm question, never straight on an
 * exit (James Cross's review of #69). All inputs are made up for the tests.
 */

const create = jest.fn();
jest.mock('@anthropic-ai/sdk', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({ messages: { create } })),
}));

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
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

const atFirstQuestion = (): SessionState => ({
  ...createSession('test'), currentGate: 'B5_MAIN_SUPPORT_NEED', localAuthority: 'Wolverhampton', routeType: 'QUICK',
});

let logSpy: jest.SpyInstance;
beforeEach(() => {
  create.mockReset();
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => logSpy.mockRestore());

describe('Claude on the first question never skips the Safety screen', () => {
  const safetyNumber = String((getPhrase('B5_MAIN_SUPPORT_NEED', false)!.options ?? []).indexOf('Staying safe from abuse, exploitation or harm') + 1);

  test.each([
    'someone keeps hurting me and I am scared',
    'my boss holds on to my documents',
    'I need to get away from him tonight',
  ])('Claude picks Safety for "%s": once the person confirms, they land on the type-of-harm question', async (typed) => {
    create.mockResolvedValue({ content: [{ type: 'text', text: safetyNumber }] });
    // AI's reading is reflected back first (backlog item 98).
    const reflected = await send(typed, atFirstQuestion());
    expect(create).toHaveBeenCalled();
    expect(reflected.m).toContain('Staying safe from abuse, exploitation or harm');
    expect(reflected.m!.startsWith("If you're in immediate danger, call 999.")).toBe(true);
    expect(reflected.o).toEqual(getPhrase('AI_READING_CONFIRM', false)!.options);
    expect(reflected.e).toBeFalsy();
    const body = await send('1', decode(reflected.s));
    const s = decode(body.s);
    expect(s.currentGate).toBe('SAFETY_TYPE_OF_HARM');
    expect(body.e).toBeFalsy();
    expect(s.safeguardingTriggered).toBeFalsy();
  });

  // A statement in the safety disclosure check's list is caught before Claude
  // is asked (Safety Disclosure Check Design Note v1.0, section 6).
  test('a statement in the check\'s list gets the clarifying question, and Claude is not called', async () => {
    create.mockResolvedValue({ content: [{ type: 'text', text: safetyNumber }] });
    const body = await send('my boss took my passport', atFirstQuestion());
    expect(create).not.toHaveBeenCalled();
    expect(decode(body.s).currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
  });

  test('a typed disclosure Claude cannot place never ends on an exit either', async () => {
    create.mockResolvedValue({ content: [{ type: 'text', text: 'unclear' }] });
    const body = await send('it is not safe at home', atFirstQuestion());
    expect(decode(body.s).currentGate).toBe('B5_MAIN_SUPPORT_NEED');
    expect(body.e).toBeFalsy();
  });
});

describe('On the Safety route itself, typed text never reaches Claude', () => {
  // Guards the merge with #85, which conflicts on the line that keeps Claude
  // off these questions: resolved the wrong way, this fails.
  test.each(['SAFETY_TYPE_OF_HARM', 'SAFETY_OK_TO_CONTINUE'] as const)(
    'at %s, free text asks again and Claude is not called',
    async (gate) => {
      create.mockResolvedValue({ content: [{ type: 'text', text: '1' }] });
      const body = await send('he watches my phone all the time', { ...atFirstQuestion(), currentGate: gate });
      expect(create).not.toHaveBeenCalled();
      expect(decode(body.s).currentGate).toBe(gate);
    },
  );
});

describe('With the Safety switch off', () => {
  test('typing the Safety label through the route does not reach the Safety route', async () => {
    create.mockResolvedValue({ content: [{ type: 'text', text: 'unclear' }] });
    process.env.VA_SAFETY_ROUTE = 'off';
    try {
      const body = await send('Staying safe from abuse, exploitation or harm', atFirstQuestion());
      expect(decode(body.s).currentGate).not.toBe('SAFETY_TYPE_OF_HARM');
    } finally {
      process.env.VA_SAFETY_ROUTE = 'on';
    }
  });
});
