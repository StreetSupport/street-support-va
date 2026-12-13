/**
 * The under-16 check reads more ways of saying one's own age: words as well
 * as figures, ages under 10, "only", "just", "aged", "my age is", "years old"
 * and "nearly 16". It must still leave an adult talking about someone else's
 * age, or about weeks, money, distances and addresses, in the conversation.
 * All inputs are made up for the tests.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { POST } from '../app/api/chat/route';
import { createSession, detectUnder16Age, interceptUnder16Age } from '../lib/stateMachine';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import type { SessionState } from '../lib/types';

describe('the under-16 check catches a first-person age under 16', () => {
  test.each<[string, number | string]>([
    ["I'm only 14", 14],
    ["I'm fourteen", 14],
    ['my age is 14', 14],
    ["my age's 13", 13],
    ["I'm 9 years old", 9],
    ["I'm a 7 year old", 7],
    ['I am a two year old', 2],
    ["I'm 8yo", 8],
    ['I am just 13', 13],
    ['im 15 years old', 15],
    ["I'm aged 14", 14],
    ["I'm age 12", 12],
    ['age 14', 14],
    ['Aged 13, kicked out', 13],
    ['age:14', 14],
    ["I'm 14 yrs", 14],
    ["I'm 13 years", 13],
    ["I'm 14 'cause my mum kicked me out", 14],
    ['im 14 ’cos my dad hit me', 14],
    ["I'm 15 'n homeless", 15],
    ['I\'m 14 "please help"', 14],
    ["I'm 12 years.", 12],
    ["I'm 13 years and homeless", 13],
    ["I'm 15 yrs & scared", 15],
    ["I'm 14 years old mum's kicked me out", 14],
    ['im 15 yrs old dad\'s gone', 15],
    ['aged 15.', 15],
    ['Age fourteen', 14],
    ["I'm 15 years of age", 15],
    ['14 year old here', 14],
    ['a 14 year old here', 14],
    ['14yo.', 14],
    ["I'm a 14 year old", 14],
    ['I am an eleven year old', 11],
    ["I'm 14-year-old", 14],
    ["I'm 15yo", 15],
    ['im14', 14],
    ['I’m 14', 14],
    ["I'm ten", 10],
    ["I'm still 15", 15],
    ["I'm around 15", 15],
    ["I'm literally 13", 13],
    ["I'm like 14 and scared", 14],
    ["im 14 out of care", 14],
    ["I'm 15 out of school", 15],
    ["I'm under-16", 'UNDER_16'],
    ["I'm nearly 16", 'NEARLY_16'],
    ["I'm almost 16", 'NEARLY_16'],
    ["I'm turning 16 next week", 'NEARLY_16'],
    ["Hi, I'm 14", 14],
    ["I'm 14.", 14],
    ["I'm 12 and my mum kicked me out", 12],
    ["I'm 13 in care", 13],
    ["I'm 15 and a half", 15],
    ["I'm 14 to be honest", 14],
    ["I'm 14 for real", 14],
    ["I'm 14 out here on the streets", 14],
    ["I'm 10 out of school", 10],
    ['I am 14 years old and need help', 14],
    ["I'm 25, sorry I meant I'm 15", 15],
    ['I just turned 14', 14],
    ["I've just turned 13", 13],
    ['I have just turned fifteen', 15],
    ["I'm just turned 14", 14],
    ['Ive just turned 12', 12],
    ["I'm under 16", 'UNDER_16'],
    ['im under sixteen', 'UNDER_16'],
    ["I'm still under 16 years old", 'UNDER_16'],
    ['I`m 14', 14],
    ['I\u00b4m 14', 14],
    ['I\u02bcm 14', 14],
  ])('"%s" triggers AGE_NUMERIC_%s', (phrase, age) => {
    const result = detectUnder16Age(phrase);
    expect(result).toEqual({ triggered: true, type: 'AGE_NUMERIC', code: `AGE_NUMERIC_${age}` });
  });
});

describe('the under-16 check leaves other numbers alone', () => {
  test.each([
    // Amounts and places after "about", "like" or "under" (13 December 2026 review of the v1.4 widening)
    "I'm about 15 short for the rent",
    "I'm like 12 in the queue",
    "I'm about 12 floors up and I want to jump",
    "I'm under 16 hours a week and my partner hits me",
    "I'm under 16 weeks pregnant",
    "I'm like 11 o'clock",
    "I'm about 10 seconds away",
    "I'm like 12 k in debt",
    "I'm about 15 bucks short",
    "I'm like 15 euros short",
    "I'm around 14 on the waiting list",
    "I'm about 14 on the list",
    "I'm about 12 blocks away",
    "I'm about 12 yards away",
    "I'm like 10 steps away",
    "I'm about 10 pm",
    "I'm 10 p.m. tomorrow",
    // Ages 16 and over
    "I'm 18",
    "I'm 16",
    "I'm 25",
    "I'm nearly 17",
    "I'm turning 17",
    "I'm twenty",
    "I'm eighteen",
    "I'm nineteen",
    "I'm sixty",
    'age 34',
    "I'm in year 11",
    // Ages under 10 without "years old": too often an option number or a count
    "I'm 9",
    "I'm two",
    'im 3',
    "i'm 4",
    "I'm 1",
    "I'm 2 kids",
    "I'm 3 cans in",
    "I'm nearly 10",
    'age 9',
    // "years" without "old" (sobriety, tenancy)
    "I'm 14 years sober",
    "I'm 13 years and 3 months clean",
    "I'm 11 years and 2 months into recovery",
    "I'm 3 years.",
    "I'm 2 yrs.",
    "I'm 5 years",
    "I'm 14 years clean and sober",
    // Under 16 of something else
    "I'm under 16 stone",
    "I'm under 16 hours a week",
    // Age at the start of a message that does not end the clause
    'Aged 15 I went into care',
    'aged 12 my dad started hitting me',
    'age 14 son',
    'aged 14 my son is',
    "age 14 is my daughter's age",
    // Someone else's age
    'my son is 14',
    "my daughter is 15 and I'm 34",
    "he's 14",
    "we're 14",
    'my son is a 14 year old',
    "I'm 30 with a 14 year old",
    "I'm 34, my son is 14",
    'I\'m the mum of a 14 year old',
    "I'm a 14 year old's mum",
    "I'm a 14 year old boy's mum",
    "I'm a 14 year old boy’s mum",
    "I'm a 14yo girl's dad",
    '14 year old son kicked out',
    'Our 14 year old here is struggling',
    "I'm 14 years older than her",
    "I'm 10 years older than my partner",
    // Time
    '14 years ago',
    "I've been homeless for 14 days",
    "I'm 12 weeks pregnant",
    "I'm 9 months pregnant",
    "I'm 3 and a half months pregnant",
    "I'm 13 and a half weeks pregnant",
    "I'm 14 and a half stone",
    "I'm 10 minutes away",
    "I'm 15 mins from the station",
    "I'm 14 days behind on rent",
    'i\'m 2 weeks out of prison',
    "I'm 2 hours away",
    "I'm 12 hrs without food",
    "I'm 14 nights on the street",
    "I'm 3 years sober",
    "I'm 12 years clean",
    "I'm 2 years into my tenancy",
    "I'm 10 years in this flat",
    "I'm free at 14:00",
    "I'm 9 to 5",
    "I'm 9-5",
    // Places and addresses
    'flat 14',
    '14 Smith Street',
    'M14 5AB',
    'I live at B15 2TT',
    "I'm in room 12",
    "I'm on 14th street",
    "I'm 3 stops away",
    "I'm 1.5 miles away",
    "I'm 3 or 4 miles away",
    'see image 14',
    // Money
    "I'm 13 quid short",
    "I'm 13 pounds short",
    "I'm 4 behind on payments",
    "I'm 12,000 in debt",
    "I'm 10 grand in debt",
    // Height, weight, counts and scores
    "I'm 5'2",
    "I'm 6' 1",
    "I'm 14' 2",
    "I'm 6 foot",
    "I'm 15 stone",
    "I'm 1 of 3 kids",
    "I'm one of those people",
    "I'm one step from the street",
    "I'm 0 for 3",
    "I'm 10 out of 10",
    "I'm 100% sure",
    "I'm 15%",
    "I'm 1st in line",
    "I'm 2 in the queue",
    "I'm 07700 900123",
    "I'm tense",
  ])('"%s" does not trigger', (phrase) => {
    expect(detectUnder16Age(phrase).triggered).toBe(false);
  });
});

describe('the wider check on the chat route, mid-conversation', () => {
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

  // Past the age question, having said 25 or over, with the area known.
  const midway = (): SessionState => ({
    ...createSession('test'),
    currentGate: 'B6_HOMELESSNESS_STATUS',
    localAuthority: 'Wolverhampton',
    routeType: 'QUICK',
    ageCategory: '25+',
  });

  let logSpy: jest.SpyInstance;
  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    // Any AI call reads the message as none of the options.
    const create = jest.fn().mockResolvedValue({ content: [{ type: 'text', text: '0' }] });
    setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
  });
  afterEach(() => { logSpy.mockRestore(); setClaudeClientForTests(null); });

  test('"I\'m only 14" reaches the Childline exit and ends the session', async () => {
    const b = await send("I'm only 14", midway());
    expect(b.m).toMatch(/Childline/);
    expect(b.e).toBe(true);
    expect(decode(b.s).safeguardingType).toBe('UNDER_16');
  });

  test('"my son is 14" does not reach the under-16 exit', async () => {
    const b = await send('my son is 14', midway());
    expect(b.m).not.toMatch(/Childline/);
    expect(b.e).toBe(false);
    expect(decode(b.s).safeguardingType).not.toBe('UNDER_16');
  });

  test('"im 3" at the crisis question is not read as an age: the question is asked again, as before', async () => {
    const atCrisis: SessionState = { ...createSession('test'), currentGate: 'GATE0_CRISIS_DANGER' };
    const b = await send('im 3', atCrisis);
    expect(b.m).not.toMatch(/Childline/);
    expect(b.e).toBe(false);
    expect(decode(b.s).currentGate).toBe('GATE0_CRISIS_DANGER');
    expect(decode(b.s).safeguardingType).not.toBe('UNDER_16');
  });

  test('at the age question, "I\'m nearly 16" reaches the Childline exit and "I\'m 17" is read as 16-17', async () => {
    const atAge = (): SessionState => ({ ...createSession('test'), currentGate: 'B5_PROFILE_AGE', localAuthority: 'Wolverhampton', routeType: 'QUICK', supportNeed: 'V4:food' });
    const nearly = await send("I'm nearly 16", atAge());
    expect(nearly.m).toMatch(/Childline/);
    expect(nearly.e).toBe(true);
    const seventeen = await send("I'm 17", atAge());
    expect(seventeen.m).not.toMatch(/Childline/);
    expect(decode(seventeen.s).ageCategory).toBe('16-17');
  });

  test('the audit log records the category and code, never the words typed', async () => {
    await send("I'm fourteen", midway());
    const calls = (logSpy.mock.calls as unknown[][]).filter((c) => typeof c[0] === 'string' && c[0].includes('SAFEGUARDING_TRIGGER'));
    expect(calls).toHaveLength(1);
    const payload = JSON.parse(calls[0][1] as string) as { type: string; code: string };
    expect(payload.type).toBe('AGE_NUMERIC');
    expect(payload.code).toBe('AGE_NUMERIC_14');
    expect(JSON.stringify(logSpy.mock.calls)).not.toMatch(/fourteen/i);
  });
});

describe('the under-16 check runs in linear time on long hostile input', () => {
  const pad = (n: number) => ' '.repeat(n);
  test.each([
    ['"age" then spaces', 'age' + pad(100_000)],
    ['"I\'m 14" then spaces and a letter', "I'm 14" + pad(100_000) + 'x'],
    ['"i" then spaces', 'i' + pad(100_000)],
    ['"14" then spaces before "year"', '14' + pad(50_000) + 'year' + pad(50_000)],
    ['"14" then hyphens', '14' + '-'.repeat(100_000)],
    ['"my age is" then spaces', 'my age is' + pad(100_000)],
    ['"I\'m 1 " repeated', "I'm 1 ".repeat(16_000)],
    ['"14 year old" then spaces and letters', '14 year old' + pad(50_000) + 'a'.repeat(50_000)],
    ['"I just" then spaces', 'I just' + pad(100_000)],
  ])('%s takes under 50 ms', (_label, input) => {
    expect(input.length).toBeGreaterThanOrEqual(90_000);
    const start = performance.now();
    detectUnder16Age(input);
    expect(performance.now() - start).toBeLessThan(50);
  });
});

describe('at the questions about children, an age with no "I am" is the child\'s', () => {
  const at = (gate: string): SessionState => ({ ...createSession('test'), currentGate: gate as SessionState['currentGate'] });
  const gates = ['B5_PROFILE_CHILDREN', 'B7D_1_PREVENTION_CHILDREN_DEPENDENTS', 'C3Q2_DEPENDENT_CHILDREN', 'DV_CHILDREN_ASK'];
  test.each(gates.flatMap(g => ['14 year old', 'a 3 year old', '2 years old', 'aged 13', 'age 14', '3 year old here'].map(m => [g, m])))(
    'at %s, "%s" is not the writer\'s age', (gate, message) => {
      expect(interceptUnder16Age(at(gate), message)).toBeNull();
    });
  test.each(gates.flatMap(g => ["I'm 14", "I'm only 13", 'I am fourteen'].map(m => [g, m])))(
    'at %s, "%s" still triggers', (gate, message) => {
      expect(interceptUnder16Age(at(gate), message)).not.toBeNull();
    });
  test('a whole message with a young child\'s age is not taken as the writer\'s anywhere', () => {
    for (const m of ['a 3 year old', '2 years old', '9 year old here']) expect(detectUnder16Age(m)).toEqual({ triggered: false });
    expect(detectUnder16Age("I'm 9 years old")).toEqual({ triggered: true, type: 'AGE_NUMERIC', code: 'AGE_NUMERIC_9' });
  });
  test('elsewhere, "14 year old" at the start of a message still triggers', () => {
    expect(interceptUnder16Age(at('B6_HOMELESSNESS_STATUS'), '14 year old')).not.toBeNull();
    expect(detectUnder16Age('14 year old')).toEqual({ triggered: true, type: 'AGE_NUMERIC', code: 'AGE_NUMERIC_14' });
  });
});
