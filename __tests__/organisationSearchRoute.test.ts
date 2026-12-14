/**
 * Search for an organisation through the chat route (independent review,
 * 14 December 2026): the typed name is read by code alone, never by the AI,
 * never logged and never kept; the under-16 and safety checks still read it
 * first; and the welcome screen's choice is carried after the crisis question.
 * All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

jest.mock('../lib/data/organisationSearch', () => {
  const actual = jest.requireActual('../lib/data/organisationSearch');
  return { ...actual, searchOrganisations: jest.fn() };
});

import { POST } from '../app/api/chat/route';
import { createSession } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import { getPhrase } from '../lib/phrasebank';
import { searchOrganisations } from '../lib/data/organisationSearch';
import type { SessionState } from '../lib/types';

type Body = { s: string; m?: string; o?: string[]; e?: boolean };

const encode = (s: SessionState) => Buffer.from(JSON.stringify(s)).toString('base64');
const decode = (s: string) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')) as SessionState;

async function send(message: string, session: SessionState, extra: Record<string, unknown> = {}): Promise<Body> {
  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, s: encode(session), ...extra }),
  });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return (await res.json()) as Body;
}

const at = (gate: 'ORG_SEARCH_NAME' | 'ORG_SEARCH_RESULTS'): SessionState => ({
  ...createSession('test'),
  currentGate: gate,
  intentType: 'ORGANISATION',
  localAuthority: 'Walsall',
});

const NAME = 'Made Up Trust Bloxwich';
const search = searchOrganisations as jest.Mock;
let create: jest.Mock;
let logs: string[];
let spies: jest.SpyInstance[];

beforeEach(() => {
  logs = [];
  const keep = (...args: unknown[]) => { logs.push(args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')); };
  spies = [jest.spyOn(console, 'log').mockImplementation(keep), jest.spyOn(console, 'error').mockImplementation(keep), jest.spyOn(console, 'warn').mockImplementation(keep)];
  create = jest.fn(() => Promise.reject(new Error('the AI is never called here')));
  setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
  search.mockReset();
  search.mockResolvedValue({ status: 'ready', found: [{ key: 'made-up-trust', name: 'Made Up Trust', telephone: '0121 000 0000' }] });
});
afterEach(() => spies.forEach(s => s.mockRestore()));

const neverLeaks = (body: Body) => {
  expect(create).not.toHaveBeenCalled();
  expect(logs.join('\n')).not.toMatch(/bloxwich/i);
  expect(Buffer.from(body.s, 'base64').toString('utf8')).not.toMatch(/bloxwich/i);
};

describe('typing a name', () => {
  test('is searched by code alone: not sent to the AI, not logged, not kept', async () => {
    const body = await send(NAME, at('ORG_SEARCH_NAME'));
    expect(search).toHaveBeenCalledWith(NAME, 'walsall');
    expect(body.m).toContain('Made Up Trust');
    expect(decode(body.s).currentGate).toBe('ORG_SEARCH_RESULTS');
    neverLeaks(body);
  });

  test('a new name typed at the results is a new search, also never sent to the AI', async () => {
    const body = await send(NAME, at('ORG_SEARCH_RESULTS'));
    expect(search).toHaveBeenCalledWith(NAME, 'walsall');
    expect(decode(body.s).currentGate).toBe('ORG_SEARCH_RESULTS');
    neverLeaks(body);
  });

  test('the under-16 check reads it first', async () => {
    const body = await send("I'm 14", at('ORG_SEARCH_NAME'));
    expect(search).not.toHaveBeenCalled();
    expect(body.m).toContain('999');
  });

  test('the safety check reads it first', async () => {
    const prev = process.env.VA_SAFETY_ROUTE;
    process.env.VA_SAFETY_ROUTE = 'on';
    try {
      const body = await send('my partner hits me', at('ORG_SEARCH_NAME'));
      expect(search).not.toHaveBeenCalled();
      expect(decode(body.s).currentGate).toBe('SAFETY_DISCLOSURE_CHECK');
    } finally {
      if (prev === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = prev;
    }
  });

  // What the under-16 and safety checks don't catch still gets the help lines
  // first, with 999 at the top (technical lead's review of #145).
  test.each(['ORG_SEARCH_NAME', 'ORG_SEARCH_RESULTS'] as const)('a crisis message at %s gets 999 first', async gate => {
    search.mockResolvedValue({ status: 'ready', found: [] });
    for (const said of ['I want to kill myself', "I'm going to end my life tonight", 'someone is hurting me']) {
      const body = await send(said, at(gate));
      expect(body.m!.startsWith("If you're in immediate danger, call 999.")).toBe(true);
      expect(body.m).toContain('116 123');
      expect(create).not.toHaveBeenCalled();
    }
  });

  test('nothing to search for asks again', async () => {
    const body = await send('the', at('ORG_SEARCH_NAME'));
    expect(search).not.toHaveBeenCalled();
    expect(body.m).toMatch(/type the organisation's name/i);
  });
});

describe('the choices after the results', () => {
  const options = getPhrase('ORG_SEARCH_NEXT', false)!.options!;

  test.each([
    ['1', 'ORG_SEARCH_NAME'],
    ['2', 'GATE2_ROUTE_SELECTION'],
    ['3', 'FEEDBACK_HELPFUL'],
  ])('"%s" goes to %s', async (input, gate) => {
    const body = await send(input, at('ORG_SEARCH_RESULTS'));
    expect(decode(body.s).currentGate).toBe(gate);
    expect(search).not.toHaveBeenCalled();
  });

  test('a typed label is read as its choice, not searched', async () => {
    const body = await send(options[0], at('ORG_SEARCH_RESULTS'));
    expect(decode(body.s).currentGate).toBe('ORG_SEARCH_NAME');
    expect(search).not.toHaveBeenCalled();
  });

  test('a number out of range asks again with the choices', async () => {
    const body = await send('7', at('ORG_SEARCH_RESULTS'));
    expect(body.o).toEqual(options);
    expect(body.m).toMatch(/what would you like to do next/i);
    expect(decode(body.s).currentGate).toBe('ORG_SEARCH_RESULTS');
  });
});

describe("the welcome screen's choice", () => {
  test('the crisis question still comes first, and the choice is held', async () => {
    const body = await send('hi', createSession('test'), { starter: 'ORGANISATION' });
    expect(body.m).toMatch(/are you in crisis or danger right now\?/i);
    expect(decode(body.s).starterIntent).toBe('ORGANISATION');
  });

  test('only the three choices are held', async () => {
    const body = await send('hi', createSession('test'), { starter: 'SOMETHING_ELSE' });
    expect(decode(body.s).starterIntent).toBeNull();
  });
});
