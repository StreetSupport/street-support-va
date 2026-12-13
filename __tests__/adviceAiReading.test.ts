// On the advice screens, typed text that AI reads as one of the options is
// reflected back, and acted on only once the person confirms it (AI Usage
// Boundaries Contract 1.1; Managing Director, 27 November 2026; backlog item 98;
// independent review of the contract change, 4 December 2026).

import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { adviceTopicMenu, adviceTypedConfirm } from '../lib/handlers/advice';
import type { GateType, SessionState } from '../lib/types';

function replying(text: string) {
  const create = jest.fn(() => Promise.resolve({ content: [{ type: 'text', text }] }));
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
  return create;
}
const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;

async function send(message: string, session: SessionState) {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, s: encode(session) }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  const body = (await res.json()) as { s: string; m: string; o?: string[] };
  return { ...body, session: decode(body.s) };
}

/** The advice topics screen, as the person sees it. */
function atTopics(): SessionState {
  const base: SessionState = { ...createSession('t'), localAuthority: 'Birmingham', intentType: 'ADVICE', currentGate: 'GATE1_INTENT' as GateType };
  const r = adviceTopicMenu(base);
  return { ...base, ...r.stateUpdates } as SessionState;
}

let logSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  setClaudeClientForTests(null);
  logSpy.mockRestore();
  errorSpy.mockRestore();
});

describe("AI's reading on the advice topics screen", () => {
  test('is reflected back with the option it read, and nothing is acted on yet', async () => {
    replying('2');
    const s = atTopics();
    const r = await send('the thing about bills I think', s);
    const label = s.adviceScreen!.options[1];
    expect(r.m).toContain(`It sounds like you mean this:\n${label}`);
    expect(r.o).toEqual(['Yes', 'Not quite, show me the options again']);
    expect(r.session.currentGate).toBe('ADVICE_TOPIC');
    expect(r.session.aiReading).toEqual({ gate: 'ADVICE_TOPIC', choice: 2, label });
  });

  test('a yes acts on the option read, and AI is not asked again', async () => {
    const create = replying('2');
    const s = atTopics();
    const first = await send('the thing about bills I think', s);
    const calls = create.mock.calls.length;
    const asNumber = await send('2', s);
    const confirmed = await send('Yes', first.session);
    expect(create.mock.calls.length).toBe(calls);
    expect(confirmed.session.aiReading).toBeNull();
    expect(confirmed.session.currentGate).toBe(asNumber.session.currentGate);
    expect(confirmed.m).toBe(asNumber.m);
  });

  test('"not quite" shows the topics again with their buttons, and nothing is acted on', async () => {
    replying('2');
    const s = atTopics();
    const first = await send('the thing about bills I think', s);
    const back = await send('Not quite, show me the options again', first.session);
    expect(back.session.currentGate).toBe('ADVICE_TOPIC');
    expect(back.session.aiReading).toBeNull();
    expect(back.m).toBe(s.adviceScreen!.text);
    expect(back.o).toEqual(s.adviceScreen!.options);
  });

  test('a no shows the topics again', async () => {
    replying('2');
    const s = atTopics();
    const first = await send('the thing about bills I think', s);
    const back = await send('no', first.session);
    expect(back.session.currentGate).toBe('ADVICE_TOPIC');
    expect(back.o).toEqual(s.adviceScreen!.options);
  });

  test('anything other than a yes or no is not read as a yes: it is a fresh answer, read and confirmed again', async () => {
    replying('2');
    const s = atTopics();
    const first = await send('the thing about bills I think', s);
    const back = await send('maybe the one about rent', first.session);
    expect(back.session.currentGate).toBe('ADVICE_TOPIC');
    expect(back.m).toContain('It sounds like you mean this');
  });

  test('a number or the option\'s own words still go straight through, with no question back', async () => {
    const create = replying('2');
    const s = atTopics();
    const r = await send('1', s);
    expect(r.m).not.toContain('It sounds like you mean this');
    expect(create).not.toHaveBeenCalled();
  });
});

describe("the advice screens' own yes-or-no questions", () => {
  test('a typed answer at "is that right?" is never read by AI', async () => {
    const create = replying('1');
    const base: SessionState = { ...createSession('t'), localAuthority: 'Birmingham' };
    const r0 = adviceTypedConfirm(base, 'housing.notice');
    const s = { ...base, ...r0.stateUpdates } as SessionState;
    const r = await send('go on then', s);
    expect(create).not.toHaveBeenCalled();
    expect(r.session.currentGate).toBe('ADVICE_TYPED_CONFIRM');
  });
});
