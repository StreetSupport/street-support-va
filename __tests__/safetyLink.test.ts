/**
 * The "Help with staying safe" link through the chat route (design paper H13;
 * Safety Disclosure Check Bounded List Proposal, point 1; Managing Director,
 * 30 November 2026). All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import { getPhrase } from '../lib/phrasebank';
import { SAFETY_CHECK_EXCLUDED_GATES, SAFETY_LINK_MESSAGE, safetyLinkAvailable } from '../lib/handlers/safetyDisclosureCheck';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[]; e?: boolean; sl?: boolean };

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

function atAge(extra: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: 'B5_PROFILE_AGE', localAuthority: 'Wolverhampton', routeType: 'QUICK', supportNeed: 'V4:food', ...extra };
}

const LINK = getPhrase('SAFETY_LINK_CONFIRM', false)!;
const LINK_SUPPORTER = getPhrase('SAFETY_LINK_CONFIRM', true)!;

let create: jest.Mock;
let logSpy: jest.SpyInstance;
const savedSwitch = process.env.VA_SAFETY_ROUTE;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  create = jest.fn(() => Promise.reject(new Error('the AI is not called in these tests')));
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
  process.env.VA_SAFETY_ROUTE = 'on';
});
afterEach(() => {
  logSpy.mockRestore();
  if (savedSwitch === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = savedSwitch;
});

describe('the wording', () => {
  test('999 first, what it shows, the two answers, then the quick exit note', () => {
    expect(LINK.text.startsWith("If you're in immediate danger, call 999. This will show help with staying safe from abuse, exploitation or harm.")).toBe(true);
    expect(LINK.options).toEqual(['Show me help with staying safe', 'Go back']);
    expect(LINK.text.trim().endsWith('You can come back and start again at any time.')).toBe(true);
  });

  test('supporters have their own wording', () => {
    expect(LINK_SUPPORTER.text.startsWith("If they're in immediate danger, call 999.")).toBe(true);
    expect(LINK_SUPPORTER.options).toEqual(['Show help with staying safe', 'Go back']);
  });

  test('no proactive "Would you like" offer', () => {
    expect(LINK.text).not.toMatch(/would you like/i);
    expect(LINK_SUPPORTER.text).not.toMatch(/would you like/i);
  });
});

describe('where the link shows', () => {
  test('shown at an ordinary step while the route is on', () => {
    expect(safetyLinkAvailable(atAge())).toBe(true);
  });

  test('hidden while the Safety route is switched off', () => {
    process.env.VA_SAFETY_ROUTE = 'off';
    expect(safetyLinkAvailable(atAge())).toBe(false);
  });

  test.each([...SAFETY_CHECK_EXCLUDED_GATES, 'INIT' as const])('hidden at %s', gate => {
    expect(safetyLinkAvailable(atAge({ currentGate: gate }))).toBe(false);
  });

  test('hidden on the help after two unclear answers to the crisis question (technical lead, 6 December 2026)', () => {
    expect(safetyLinkAvailable(atAge({ currentGate: 'CRISIS_UNCLEAR_HELP' }))).toBe(false);
  });

  test('two unclear answers to the crisis question: the help screen carries no link', async () => {
    const start: SessionState = { ...createSession('t'), currentGate: 'GATE0_CRISIS_DANGER' };
    const once = await send('qwzx', start);
    const twice = await send('qwzx', decode(once.s));
    expect(decode(twice.s).currentGate).toBe('CRISIS_UNCLEAR_HELP');
    expect(twice.sl).toBe(false);
  });

  test('every reply says whether it shows', async () => {
    const opened = await send(SAFETY_LINK_MESSAGE, atAge());
    expect(opened.sl).toBe(false); // its own question is an excluded step
    const back = await send('Go back', decode(opened.s));
    expect(back.sl).toBe(true);
  });
});

describe('pressing the link', () => {
  test('asks its confirming question and remembers where the person was', async () => {
    const body = await send(SAFETY_LINK_MESSAGE, atAge());
    expect(body.m).toBe(LINK.text);
    expect(body.o).toEqual(LINK.options);
    const s = decode(body.s);
    expect(s.currentGate).toBe('SAFETY_LINK_CONFIRM');
    expect(s.safetyCheckReturnGate).toBe('B5_PROFILE_AGE');
  });

  test('a supporter is asked in supporter wording', async () => {
    const body = await send(SAFETY_LINK_MESSAGE, atAge({ isSupporter: true, userType: 'SUPPORTER' }));
    expect(body.m).toBe(LINK_SUPPORTER.text);
  });

  test('where the link is not available, nothing changes and nothing new is shown', async () => {
    const body = await send(SAFETY_LINK_MESSAGE, atAge({ currentGate: 'GATE0_CRISIS_DANGER' }));
    expect(decode(body.s).currentGate).toBe('GATE0_CRISIS_DANGER');
    expect(body.m).toBe('');
    expect(body.e).toBe(false);
  });

  test.each(['Show me help with staying safe', '1', 'yes'])('"%s" reaches the type-of-harm question with the same state as the other ways in', async yes => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge({ unclearCount: 1 }))).s);
    const body = await send(yes, asked);
    const s = decode(body.s);
    expect(s.currentGate).toBe('SAFETY_TYPE_OF_HARM');
    expect(s.v4Option).toBe('safety');
    expect(s.supportNeed).toBe('V4:safety');
    expect(s.unclearCount).toBe(0);
    expect(s.safetyCheckReturnGate).toBeNull();
    expect(body.m).toBe(getPhrase('SAFETY_TYPE_OF_HARM', false)!.text);
  });

  test('a supporter keeps supporter wording on the route', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge({ isSupporter: true, userType: 'SUPPORTER' }))).s);
    const body = await send('1', asked);
    const s = decode(body.s);
    expect(s.isSupporter).toBe(true);
    expect(s.userType).toBe('SUPPORTER');
    expect(body.m).toBe(getPhrase('SAFETY_TYPE_OF_HARM', true)!.text);
  });

  test.each(['Go back', '2', 'no'])('"%s" goes back to where they were, earlier answers kept, nothing used up', async no => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    const body = await send(no, asked);
    const s = decode(body.s);
    expect(s.currentGate).toBe('B5_PROFILE_AGE');
    expect(s.supportNeed).toBe('V4:food');
    expect(s.safetyCheckDeclined ?? []).toEqual([]);
    expect(body.m).toBe(getPhrase('B5_PROFILE_AGE', false)!.text);
  });

  test('an unclear answer is asked once more, 999 still first, then goes back', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    const again = await send('maybe', asked);
    expect(again.m!.startsWith("If you're in immediate danger, call 999. I didn't quite catch that.")).toBe(true);
    expect(decode(again.s).currentGate).toBe('SAFETY_LINK_CONFIRM');
    const back = await send('hmm', decode(again.s));
    expect(decode(back.s).currentGate).toBe('B5_PROFILE_AGE');
  });

  test('the answer is never sent to the AI', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    await send('I am not sure what this is', asked);
    expect(create).not.toHaveBeenCalled();
  });

  // The step log names each step reached, as for the check (proposal, "What
  // does not change"); nothing typed and no record of the link beyond that.
  test('nothing about the link is logged beyond the step name', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    await send('I need to go back now', asked);
    const logged = logSpy.mock.calls.map(c => c.map(String).join(' ')).join('\n');
    expect(logged).not.toMatch(/staying safe|__SAFETY_LINK__|I need to go back now|SESSION END/i);
  });

  test('the under-16 check still comes first at its question', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    const body = await send("I'm 14", asked);
    expect(decode(body.s).currentGate).not.toBe('SAFETY_LINK_CONFIRM');
    expect(body.m).toMatch(/Childline|Children/);
  });
});

describe('more cases (independent review, 30 November 2026)', () => {
  test('a statement of harm typed at its question is taken as Yes', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    const body = await send('my partner hits me', asked);
    expect(decode(body.s).currentGate).toBe('SAFETY_TYPE_OF_HARM');
  });

  test('pressing it again at its own question changes nothing and shows nothing new', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge())).s);
    const body = await send(SAFETY_LINK_MESSAGE, asked);
    expect(decode(body.s).currentGate).toBe('SAFETY_LINK_CONFIRM');
    expect(decode(body.s).safetyCheckReturnGate).toBe('B5_PROFILE_AGE');
    expect(body.m).toBe('');
  });

  test('a press arriving after the conversation has ended keeps it ended, with no missing phrase', async () => {
    const body = await send(SAFETY_LINK_MESSAGE, atAge({ currentGate: 'SESSION_END' }));
    expect(body.e).toBe(true);
    expect(body.m ?? '').not.toMatch(/Missing phrase/);
    expect(decode(body.s).currentGate).toBe('SESSION_END');
  });

  test('a professional is asked in supporter wording and keeps it', async () => {
    const pro = atAge({ isSupporter: true, userType: 'PROFESSIONAL' });
    const asked = await send(SAFETY_LINK_MESSAGE, pro);
    expect(asked.m).toBe(LINK_SUPPORTER.text);
    const body = await send('1', decode(asked.s));
    expect(decode(body.s).userType).toBe('PROFESSIONAL');
    expect(body.m).toBe(getPhrase('SAFETY_TYPE_OF_HARM', true)!.text);
  });

  test('never sent to the AI at a step where the scope and advice checks run', async () => {
    const intent = atAge({ currentGate: 'GATE1_INTENT' });
    const asked = decode((await send(SAFETY_LINK_MESSAGE, intent)).s);
    await send('I am really not sure about any of this', asked);
    expect(create).not.toHaveBeenCalled();
  });

  test('going back to the postcode question asks for the postcode again', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge({ currentGate: 'LOCATION_POSTCODE' }))).s);
    const body = (await send('Go back', asked)) as Body & { responseType?: string };
    expect(decode(body.s).currentGate).toBe('LOCATION_POSTCODE');
    expect(body.responseType).toBe('postcode_input');
  });

  test('going back to the noticing question keeps it multi-select', async () => {
    const asked = decode((await send(SAFETY_LINK_MESSAGE, atAge({ currentGate: 'B5_NOTICING' }))).s);
    const body = (await send('Go back', asked)) as Body & { ms?: unknown };
    expect(decode(body.s).currentGate).toBe('B5_NOTICING');
    expect(body.ms).toBeDefined();
  });

  test('going back to the first question after the in-person route leaves out "not sure where to start"', async () => {
    const start = atAge({ currentGate: 'B5_MAIN_SUPPORT_NEED', notSureInPersonShown: true });
    const asked = decode((await send(SAFETY_LINK_MESSAGE, start)).s);
    const body = await send('Go back', asked);
    expect(decode(body.s).currentGate).toBe('B5_MAIN_SUPPORT_NEED');
    expect((body.o ?? []).some(o => /not sure where to start/i.test(o))).toBe(false);
  });

  test('the link is not shown on the first reply, at the crisis question', async () => {
    const body = await send('', { ...createSession('test') });
    expect(body.sl).toBe(false);
  });
});


describe('every kind of reply says whether the link shows', () => {
  // Staging's respond(before, result) (#93) met this PR's reply helper:
  // every path now carries sl (4 December 2026).
  test('a reply from the state machine (an answered question) carries sl', async () => {
    const b = await send('3', atAge());
    expect(typeof b.sl).toBe('boolean');
  });

  test('a reply at the strict crisis question carries sl', async () => {
    const b = await send('banana', atAge({ currentGate: 'GATE0_CRISIS_DANGER' }));
    expect(typeof b.sl).toBe('boolean');
  });

  test('the level 1 escalation reply carries sl', async () => {
    const b = await send('qwzx', atAge({ unclearCount: 1 }));
    expect(typeof b.sl).toBe('boolean');
  });
});
