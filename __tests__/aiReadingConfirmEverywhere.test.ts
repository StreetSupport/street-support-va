/**
 * Backlog item 98: wherever AI reads typed text, the assistant reflects its
 * reading back and acts only on the person's yes. This covers the age
 * questions, so age is never guessed, and the check that a message is about
 * housing or support (Managing Director, 27 November and 4 December 2026).
 * All inputs are made up for the tests.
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
const atFirst = (): SessionState => ({ ...createSession('test'), currentGate: 'GATE1_INTENT' });

const READ = getPhrase('AI_READING_CONFIRM', false)!;
const SCOPE = getPhrase('AI_SCOPE_CONFIRM', false)!;
const AGE = getPhrase('B5_PROFILE_AGE', false)!;
const FIRST = getPhrase('GATE1_INTENT', false)!;
const OUT = getPhrase('OUT_OF_SCOPE_GENERAL', false)!;

let create: jest.Mock;
let logSpy: jest.SpyInstance;
const reply = (text: string) => create.mockResolvedValue({ content: [{ type: 'text', text }] });
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  create = jest.fn();
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
});
afterEach(() => { logSpy.mockRestore(); setClaudeClientForTests(null); });

describe('the age question: AI reading confirmed, never guessed', () => {
  test('typed age read as Under 16 is reflected back, not acted on', async () => {
    reply('1');
    const b = await send('I am fifteen', atAge());
    expect(create).toHaveBeenCalled();
    expect(b.m).toBe(READ.text.replace('{option}', 'Under 16'));
    expect(b.o).toEqual(READ.options);
    expect(b.e).toBe(false);
    expect(b.m).not.toMatch(/Childline/);
    expect(decode(b.s).currentGate).toBe('B5_PROFILE_AGE');
  });

  test('a yes takes the under-16 exit, and the yes itself is not sent to AI', async () => {
    reply('1');
    const reflected = decode((await send('I am fifteen', atAge())).s);
    create.mockClear();
    const b = await send('1', reflected);
    expect(create).not.toHaveBeenCalled();
    expect(b.m).toMatch(/Childline/);
    expect(b.e).toBe(true);
  });

  test('"Not quite" shows the age question again with its buttons', async () => {
    reply('1');
    const reflected = decode((await send('I am fifteen', atAge())).s);
    const b = await send('2', reflected);
    expect(b.m).toBe(AGE.text);
    expect(b.o).toEqual(AGE.options);
    expect(b.e).toBe(false);
    expect(decode(b.s).currentGate).toBe('B5_PROFILE_AGE');
  });

  test('a number or the option\'s own words still need no AI and no confirmation', async () => {
    const b = await send('1', atAge());
    expect(create).not.toHaveBeenCalled();
    expect(b.m).toMatch(/Childline/);
  });
});

describe('the housing-or-support check: confirmed before the out-of-scope reply', () => {
  test('a message AI reads as off-topic is reflected back first', async () => {
    reply('out_of_scope');
    const b = await send('can you plan my holiday to Spain', atFirst());
    expect(b.m).toBe(SCOPE.text);
    expect(b.o).toEqual(SCOPE.options);
    expect(b.m).not.toBe(OUT.text);
  });

  test('a yes gives the out-of-scope reply with the question\'s buttons', async () => {
    reply('out_of_scope');
    const reflected = decode((await send('can you plan my holiday to Spain', atFirst())).s);
    create.mockClear();
    const b = await send('1', reflected);
    expect(create).not.toHaveBeenCalled();
    expect(b.m).toBe(OUT.text);
    expect(b.o).toEqual(FIRST.options);
    expect(decode(b.s).currentGate).toBe('GATE1_INTENT');
  });

  test('a no shows the first question again', async () => {
    reply('out_of_scope');
    const reflected = decode((await send('can you plan my holiday to Spain', atFirst())).s);
    const b = await send('2', reflected);
    expect(b.m).toBe(FIRST.text);
    expect(b.o).toEqual(FIRST.options);
  });

  test('a keyword read as off-topic ("credit score") is confirmed too, not acted on', async () => {
    const b = await send('my credit score is stopping me renting', atFirst());
    expect(b.m).toBe(SCOPE.text);
  });
});

describe('answering "Is that right?" in your own words', () => {
  test.each(['yes please', 'yeah', 'Yes.', 'y', 'ok'])('"%s" counts as yes', async (typed) => {
    reply('1');
    const reflected = decode((await send('I am fifteen', atAge())).s);
    create.mockClear();
    const b = await send(typed, reflected);
    expect(create).not.toHaveBeenCalled();
    expect(b.m).toMatch(/Childline/);
  });

  test.each(['no', 'nope', 'Not quite'])('"%s" counts as no: the question again', async (typed) => {
    reply('1');
    const reflected = decode((await send('I am fifteen', atAge())).s);
    const b = await send(typed, reflected);
    expect(b.m).toBe(AGE.text);
  });

  test('anything else is taken as a fresh answer to the question, not thrown away', async () => {
    reply('1');
    const reflected = decode((await send('I am fifteen', atAge())).s);
    const b = await send('3', reflected);
    // "3" is a yes-or-no option number only up to 2, so it answers the age
    // question itself: 18-24.
    expect(b.m).not.toBe(AGE.text);
    expect(b.m).not.toMatch(/Childline/);
    expect(decode(b.s).currentGate).not.toBe('B5_PROFILE_AGE');
  });

  test('a fresh answer to the off-topic question is read again, not thrown away', async () => {
    reply('out_of_scope');
    const reflected = decode((await send('can you plan my holiday to Spain', atFirst())).s);
    const b = await send('2', { ...reflected });
    expect(b.m).toBe(FIRST.text);
    reply('in_scope');
    const again = decode((await send('can you plan my holiday to Spain', atFirst())).s);
    expect(again.aiScopeReading ?? null).toBeNull();
  });
});

describe('the opening says plainly that AI is used', () => {
  test('the first message tells people the assistant uses AI', () => {
    expect(getPhrase('OPENING_LINE', false)!.text).toContain('I use AI to help understand what you type.');
    // Counting is said plainly, and nothing promises answers are used only to find help.
    expect(getPhrase('OPENING_LINE', false)!.text).toContain('we count answers anonymously to help improve local services');
    expect(getPhrase('OPENING_LINE', false)!.text).not.toMatch(/used only to find help/i);
  });

  test('999 is shown only where AI has read the Safety option, not on other readings', async () => {
    reply('1');
    const b = await send('I am fifteen', atAge());
    expect(b.m).not.toContain('999');
  });
});

describe('a reading waiting to be confirmed, when the safety check steps in', () => {
  test('after the check, the question is answered afresh, not by the old reading', async () => {
    process.env.VA_SAFETY_ROUTE = 'on';
    reply('3');
    const reflected = decode((await send('in my twenties', atAge())).s);
    expect(reflected.aiReading?.choice).toBe(3);
    const asked = decode((await send('my partner hits me', reflected)).s);
    expect(asked.currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
    expect(asked.aiReading ?? null).toBeNull();
    const back = decode((await send('No', asked)).s);
    expect(back.currentGate).toBe('B5_PROFILE_AGE');
    // "1" now answers the age question itself (Under 16), not "yes" to the old 18-24 reading.
    const b = await send('1', back);
    expect(b.m).toMatch(/Childline/);
    delete process.env.VA_SAFETY_ROUTE;
  });
});

describe('a reading waiting to be confirmed, when the person opens "Help with staying safe" and goes back', () => {
  // #100 meeting item 98 (independent review, 4 December 2026).
  test('after "Go back", a typed "1" answers the question shown, not "yes" to the old reading', async () => {
    process.env.VA_SAFETY_ROUTE = 'on';
    reply('4');
    const reflected = decode((await send('over twenty five', atAge())).s);
    expect(reflected.aiReading?.choice).toBe(4);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { SAFETY_LINK_MESSAGE } = require('../lib/handlers/safetyDisclosureCheck') as { SAFETY_LINK_MESSAGE: string };
    const opened = decode((await send(SAFETY_LINK_MESSAGE, reflected)).s);
    expect(opened.aiReading ?? null).toBeNull();
    const back = decode((await send('Go back', opened)).s);
    expect(back.currentGate).toBe('B5_PROFILE_AGE');
    const b = await send('1', back);
    expect(b.m).toMatch(/Childline/);
    delete process.env.VA_SAFETY_ROUTE;
  });
});
