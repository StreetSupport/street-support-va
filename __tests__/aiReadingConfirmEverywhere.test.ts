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

describe('the age question: a typed age is read by code, an AI reading confirmed except Under 16', () => {
  // Technical lead's review of #124, 6 December 2026: a typed age goes
  // straight to its band, and Under 16 straight to the exit, as before.
  test.each(['15', 'fifteen', 'I am fifteen', "I'm 15", '15 years old'])('typed "%s" takes the under-16 exit, with no AI and no "Is that right?"', async (typed) => {
    const b = await send(typed, atAge());
    expect(create).not.toHaveBeenCalled();
    expect(b.m).toMatch(/Childline/);
    expect(b.e).toBe(true);
  });

  test.each([['17', '16-17'], ['twenty-two', '18-24'], ['forty', '25+']])('typed "%s" is read as %s by code, with no confirmation', async (typed, band) => {
    const b = await send(typed, atAge());
    expect(create).not.toHaveBeenCalled();
    expect(b.m).not.toContain('Is that right');
    expect(decode(b.s).ageCategory).toBe(band);
  });

  // Technical lead's review of #124, 8 December 2026: a bare "16" was found
  // inside "Under 16" before the typed age was read.
  test.each([['16', '16-17'], ['16.', '16-17'], ['18', '18-24'], ['25', '25+'], ['sixteen', '16-17']])('a bare "%s" is read as the age %s, not matched inside an option', async (typed, band) => {
    const b = await send(typed, atAge());
    expect(create).not.toHaveBeenCalled();
    expect(b.m).not.toMatch(/Childline/);
    expect(decode(b.s).ageCategory).toBe(band);
  });

  test.each([['2', '16-17'], ['3', '18-24'], ['4', '25+']])('the button number "%s" is still the button %s', async (typed, band) => {
    const b = await send(typed, atAge());
    expect(decode(b.s).ageCategory).toBe(band);
  });

  test('an AI reading of Under 16 goes straight to the exit, unconfirmed', async () => {
    reply('1');
    const b = await send('still at school', atAge());
    expect(create).toHaveBeenCalled();
    expect(b.m).toMatch(/Childline/);
    expect(b.e).toBe(true);
  });

  test('any other AI reading is reflected back, not acted on', async () => {
    reply('3');
    const b = await send('in my early twenties', atAge());
    expect(b.m).toBe(READ.text.replace('{option}', '18-24'));
    expect(b.o).toEqual(READ.options);
    expect(decode(b.s).currentGate).toBe('B5_PROFILE_AGE');
  });

  test('"Not quite" shows the age question again with its buttons', async () => {
    reply('3');
    const reflected = decode((await send('in my early twenties', atAge())).s);
    const b = await send('2', reflected);
    expect(b.m).toBe(AGE.text);
    expect(b.o).toEqual(AGE.options);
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
  const reflectedTwenties = async () => { reply('3'); return decode((await send('in my early twenties', atAge())).s); };

  test.each(['yes please', 'yeah', 'Yes.', 'y', 'ok', 'yea', 'yh', 'yess', 'yeh'])('"%s" counts as yes', async (typed) => {
    const reflected = await reflectedTwenties();
    create.mockClear();
    const b = await send(typed, reflected);
    expect(create).not.toHaveBeenCalled();
    expect(decode(b.s).ageCategory).toBe('18-24');
  });

  test.each(['no', 'nope', 'Not quite', 'nah'])('"%s" counts as no: the question again', async (typed) => {
    const b = await send(typed, await reflectedTwenties());
    expect(b.m).toBe(AGE.text);
  });

  test('anything else is taken as a fresh answer to the question, not thrown away', async () => {
    const b = await send('4', await reflectedTwenties());
    // "4" is not a yes-or-no option, so it answers the age question itself.
    expect(decode(b.s).ageCategory).toBe('25+');
  });

  test('a reading waiting at one question is not applied at another', async () => {
    const reflected = await reflectedTwenties();
    const moved: SessionState = { ...reflected, currentGate: 'GATE1_INTENT' };
    create.mockRejectedValue(new Error('offline'));
    const b = await send('yes', moved);
    expect(decode(b.s).ageCategory ?? null).not.toBe('18-24');
  });

  test('a location result clears a reading waiting to be confirmed', async () => {
    const reflected = await reflectedTwenties();
    const req = new Request('http://localhost/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: '__LOCATION_RESULT__', s: encode(reflected), locationData: { success: true, localAuthority: 'Walsall', isWMCA: true } }),
    });
    const res = await POST(req as unknown as Parameters<typeof POST>[0]);
    const b = (await res.json()) as Body;
    expect(decode(b.s).aiReading ?? null).toBeNull();
  });

  test('the safety check clears a reading waiting to be confirmed', async () => {
    const reflected = await reflectedTwenties();
    const b = await send('my partner hits me', reflected);
    expect(decode(b.s).currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
    expect(decode(b.s).aiReading ?? null).toBeNull();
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
    reply('3');
    const b = await send('in my early twenties', atAge());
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
