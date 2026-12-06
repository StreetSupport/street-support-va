// Advice in the assistant reads the website's answers (Service Matching and
// Questions Design Note, section 17; Managing Director, 1 December 2026).

import fixture from './fixtures/website-advice.json';
import type { SessionState } from '../lib/types';
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import { adviceTopics } from '../lib/claudeClassifiers';
import { ADVICE_QUESTION_IDS, adviceAnswer, adviceLinkIds, adviceReadNeeded, adviceTypedConfirm, readMoreBlock } from '../lib/handlers/advice';
import { runWithServicePool } from '../lib/data/servicePool';
import {
  ADVICE_FRESH_MS,
  ADVICE_HELD_MS,
  clearHeldAdvice,
  loadAdvice,
  parseAdviceFeed,
  adviceHomeUrl,
  adviceSourceUrl,
  questionUrl,
  runWithAdvice,
  type AdviceRead,
} from '../lib/data/websiteAdvice';

const feed = parseAdviceFeed(fixture)!;
const ready: AdviceRead = { status: 'ready', source: 'website', feed };
const unavailable: AdviceRead = { status: 'unavailable' };
const websiteIds = new Set([...fixture.questions, ...fixture.localQuestions].map(q => q.id));

function sessionAt(gate: SessionState['currentGate'], over: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, localAuthority: 'Birmingham', ...over };
}

function step(s: SessionState, input: string, read: AdviceRead | null = ready) {
  const r = runWithAdvice(read, () => processInput(s, input));
  return { r, s: { ...s, ...r.stateUpdates } as SessionState };
}

const okFetch = (body: unknown) => jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(body) }));
const failFetch = () => jest.fn(() => Promise.reject(new Error('down')));

beforeEach(() => clearHeldAdvice());

describe('reading the website advice', () => {
  test('a good read is used for 10 minutes', async () => {
    const f = okFetch(fixture);
    const t = 1_000_000;
    await expect(loadAdvice('birmingham', f, t)).resolves.toMatchObject({ status: 'ready', source: 'website' });
    await loadAdvice('birmingham', f, t + ADVICE_FRESH_MS - 1);
    expect(f).toHaveBeenCalledTimes(1);
    await loadAdvice('birmingham', f, t + ADVICE_FRESH_MS + 1);
    expect(f).toHaveBeenCalledTimes(2);
  });

  test('only the area is sent to the website', async () => {
    const f = okFetch(fixture);
    await loadAdvice('walsall', f, 0);
    expect(f).toHaveBeenCalledWith('https://streetsupport.net/api/advice?location=walsall');
  });

  test('if the website fails, the last good read from the past 24 hours is used', async () => {
    const t = 5_000_000;
    await loadAdvice('birmingham', okFetch(fixture), t);
    await expect(loadAdvice('birmingham', failFetch(), t + ADVICE_FRESH_MS + 1)).resolves.toMatchObject({ status: 'ready', source: 'held' });
  });

  test('after 24 hours with no good read, the advice is unavailable', async () => {
    const t = 9_000_000;
    await loadAdvice('birmingham', okFetch(fixture), t);
    await expect(loadAdvice('birmingham', failFetch(), t + ADVICE_HELD_MS + 1)).resolves.toEqual({ status: 'unavailable' });
  });

  test('with no read ever made, a failure is unavailable', async () => {
    await expect(loadAdvice('dudley', failFetch(), 0)).resolves.toEqual({ status: 'unavailable' });
  });

  test('something that is not the advice is not used', async () => {
    await expect(loadAdvice('dudley', okFetch({ hello: 'world' }), 0)).resolves.toEqual({ status: 'unavailable' });
  });

  test('one 2.5 second limit covers the whole read, body included', async () => {
    const slowBody = jest.fn(() => Promise.resolve({ ok: true, json: () => new Promise(r => setTimeout(() => r(fixture), 2_600)) }));
    const started = Date.now();
    await expect(loadAdvice('coventry', slowBody, 0)).resolves.toEqual({ status: 'unavailable' });
    expect(Date.now() - started).toBeLessThan(2_590);
  }, 10_000);

  test('a failure for one area does not hold off reads for another', async () => {
    await loadAdvice('sandwell', failFetch(), 0);
    await expect(loadAdvice('solihull', okFetch(fixture), 1)).resolves.toMatchObject({ status: 'ready' });
  });

  test('a successful read always replaces the held copy', async () => {
    const t = 20_000_000;
    await loadAdvice('birmingham', okFetch(fixture), t);
    const changed = { ...fixture, questions: fixture.questions.map(q => (q.id === 'housing.notice' ? { ...q, shortAnswer: 'Corrected.' } : q)) };
    const r = await loadAdvice('birmingham', okFetch(changed), t + ADVICE_FRESH_MS + 1);
    expect(r.status === 'ready' && r.feed.questions.find(q => q.id === 'housing.notice')?.shortAnswer).toBe('Corrected.');
  });
});

describe('every question the assistant links to is on the website', () => {
  test('the advice menus and results links', () => {
    for (const id of ADVICE_QUESTION_IDS) expect(websiteIds).toContain(id);
  });

  test('typed questions matched to advice', () => {
    for (const t of Object.values(adviceTopics)) expect(websiteIds).toContain(t.questionId);
  });

  test('the assistant keeps no advice texts of its own', () => {
    for (const key of ['ADVICE_COUNCIL_PROCESS', 'ADVICE_PRIORITY_NEED', 'ADVICE_SLEEP_TONIGHT', 'ADVICE_REPORT_ROUGH_SLEEPING', 'B4_ADVICE_TOPIC_SELECTION', 'B5A_ADVICE_TYPE']) {
      expect(getPhrase(key, false)).toBeNull();
    }
  });
});

describe('the advice path', () => {
  test('advice comes early: the first question offers the topics, without "Things to do"', () => {
    const { r } = step(sessionAt('GATE1_INTENT'), '1');
    expect(r.stateUpdates.currentGate).toBe('ADVICE_TOPIC');
    expect(r.options).toContain('If any of these apply to you');
    expect(r.options).not.toContain('Things to do and people to meet');
    expect(r.options!.length).toBeLessThanOrEqual(8);
    expect(r.options!.at(-1)).toMatch(/not sure/i);
  });

  test('a topic lists its questions, by the website titles', () => {
    const at = step(sessionAt('GATE1_INTENT'), '1').s;
    const out = step(at, String(getTopicNumber(at, 'Money, debt, benefits or work')));
    expect(out.r.stateUpdates.currentGate).toBe('ADVICE_QUESTION');
    expect(out.r.options).toEqual(['Question money.benefits', 'Question money.bills_debt', 'Question money.emergency']);
  });

  test('housing asks one short question first, then lists no more than five', () => {
    const at = step(sessionAt('GATE1_INTENT'), '1').s;
    const housing = step(at, String(getTopicNumber(at, 'Somewhere to live, or help to keep my home')));
    expect(housing.r.stateUpdates.currentGate).toBe('ADVICE_HOUSING_SITUATION');
    const keep = step(housing.s, '1');
    expect(keep.r.options!.length).toBeLessThanOrEqual(5);
    expect(keep.r.options![0]).toBe('Question housing.worried_losing_home');
  });

  test('an answer: the short answer, the full answer, Find Help, the boundary once, then the bridge', () => {
    const s = sessionAt('ADVICE_QUESTION', { adviceList: ['money.benefits', 'money.bills_debt'], adviceTopic: 'money-work' });
    const { r, s: after } = step(s, '1');
    expect(r.stateUpdates.currentGate).toBe('ADVICE_BRIDGE');
    expect(r.text).toContain('Short answer for money.benefits.');
    expect(r.text).toContain(`${getPhrase('ADVICE_READ_FULL', false)!.text}\nhttps://streetsupport.net/birmingham/advice/money#money.benefits`);
    expect(r.text).toContain('https://streetsupport.net/find-help?lat=52.479537&lng=-1.903691&locationSlug=birmingham&cat=finance&subcat=benefits');
    expect(r.text).toContain(getPhrase('ADVICE_BOUNDARY', false)!.text);
    expect(r.options).toEqual(getPhrase('ADVICE_BRIDGE', false)!.options);
    // The boundary line shows once per conversation.
    const again = runWithAdvice(ready, () => adviceAnswer(after, 'money.bills_debt'));
    expect(again.text).not.toContain(getPhrase('ADVICE_BOUNDARY', false)!.text);
  });

  // The council's number with the questions the website shows its council box
  // with (technical lead's review of #114, 6 December 2026).
  test("sleep tonight: the area's Housing Options contact, out-of-hours line and its note included", () => {
    const r = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_QUESTION'), 'urgent.sleep_tonight'));
    expect(r.text).toContain("YOUR COUNCIL'S HOUSING OPTIONS TEAM\nBirmingham City Council Housing Options\n0121 303 7410");
    expect(r.text).toContain('Out of hours: 0121 303 2296 (18+ only. Under 18: 0121 675 4806)');
  });

  test('a question without the council box has no council block', () => {
    const r = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_QUESTION'), 'money.bills_debt'));
    expect(r.text).not.toContain('HOUSING OPTIONS TEAM');
  });

  test('someone asking for another person sees the supporter version', () => {
    const r = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_QUESTION', { isSupporter: true }), 'housing.notice'));
    expect(r.text).toContain('Supporter short answer for housing.notice.');
  });

  test('if the website cannot be read: the link for later and the bridge, never an advice text of our own', () => {
    const r = runWithAdvice(unavailable, () => adviceAnswer(sessionAt('ADVICE_QUESTION'), 'housing.notice'));
    expect(r.text).toContain(getPhrase('ADVICE_UNAVAILABLE', false)!.text);
    expect(r.text).toContain('https://streetsupport.net/birmingham/advice/housing#housing.notice');
    expect(r.text).not.toContain('Short answer');
    expect(r.options).toEqual(getPhrase('ADVICE_BRIDGE', false)!.options);
  });

  test('a topic list without the website: the topic page and the bridge', () => {
    const at = step(sessionAt('GATE1_INTENT'), '1', unavailable).s;
    const out = step(at, String(getTopicNumber(at, 'Health, drugs, alcohol or gambling')), unavailable);
    expect(out.r.stateUpdates.currentGate).toBe('ADVICE_BRIDGE');
    expect(out.r.text).toContain('https://streetsupport.net/birmingham/advice/health');
  });

  test('"Connect me to support services" goes straight to the same need, not the first question again', () => {
    let s = sessionAt('ADVICE_BRIDGE', { intentType: 'ADVICE', adviceTopic: 'money-work' });
    s = step(s, '1').s; // connect
    expect(s.currentGate).toBe('GATE2_ROUTE_SELECTION');
    s = step(s, '2').s; // quicker route
    s = step(s, 'Sam').s; // name
    s = step(s, '7').s; // where from: prefer not to say
    s = step(s, '3').s; // used before: prefer not to say
    const who = step(s, '1'); // for myself
    expect(who.r.stateUpdates.currentGate).toBe('B5_SECOND_SCREEN');
    expect(who.s.v4Option).toBe('money-work');
    expect(who.s.adviceTopic).toBeNull();
  });

  const toWhoFor = (situation: string) => {
    const s = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_QUESTION', { intentType: 'ADVICE' }), situation)).stateUpdates as Partial<SessionState>;
    let at: SessionState = { ...sessionAt('ADVICE_BRIDGE', { intentType: 'ADVICE' }), ...s };
    at = step(at, '1').s; // connect
    at = step(at, '2').s; // quicker route
    at = step(at, 'Sam').s;
    at = step(at, '7').s;
    at = step(at, '3').s;
    return at;
  };

  test('from a situation question, the VA asks once whether it applies, then uses only a yes', () => {
    const at = toWhoFor('situations.parents');
    const ask = step(at, '1'); // for myself
    expect(ask.r.stateUpdates.currentGate).toBe('ADVICE_SITUATION_CONFIRM');
    expect(ask.r.text).toContain('You looked at advice for parents. Does that apply to you?');
    const yes = step(ask.s, '1');
    expect(yes.r.stateUpdates.currentGate).toBe('B5_MAIN_SUPPORT_NEED');
    expect(yes.s.hasChildren).toBe(true);
    expect(yes.s.profileAsked).toContain('children');
    expect(yes.s.adviceSituation).toBeNull();
  });

  // LGBTQ+ is left to each pathway's own question (technical lead's review of #114).
  test('LGBTQ+: no confirming question, nothing recorded', () => {
    const out = step(toWhoFor('situations.lgbtq'), '1');
    expect(out.r.stateUpdates.currentGate).toBe('B5_MAIN_SUPPORT_NEED');
    expect(out.s.lgbtq ?? null).toBeNull();
    expect(out.s.profileAsked ?? []).not.toContain('lgbtq');
  });

  test('a no or prefer not to say assumes nothing', () => {
    for (const answer of ['2', '3']) {
      const ask = step(toWhoFor('situations.armed_forces'), '1');
      const out = step(ask.s, answer);
      expect(out.r.stateUpdates.currentGate).toBe('B5_MAIN_SUPPORT_NEED');
      expect(out.s.servedInArmedForces).toBeNull();
    }
  });

  test('asking for someone else, the question says "them"', () => {
    const ask = step(toWhoFor('situations.care_leaver'), '2');
    expect(ask.r.text).toContain('You looked at advice for people who have been in care. Does that apply to them?');
  });

  // Leaving prison is not a conviction (decisions log, 62): no confirming
  // question, nothing recorded, and both later questions still asked.
  test('leaving prison: no confirming question, no conviction recorded, and both questions still asked later', () => {
    const out = step(toWhoFor('situations.leaving_prison'), '1');
    expect(out.r.stateUpdates.currentGate).toBe('B5_MAIN_SUPPORT_NEED');
    expect(out.s.criminalConvictions ?? null).toBeNull();
    expect(out.s.profileAsked ?? []).not.toContain('convictions');
    expect(out.s.housingSituation ?? null).toBeNull();
    expect(getPhrase('B6_HOMELESSNESS_STATUS', false)?.options).toContain('Leaving prison with nowhere to go');
  });

  test('another question forgets the situation', () => {
    const at = { ...sessionAt('ADVICE_BRIDGE', { intentType: 'ADVICE' }), adviceSituation: 'situations.parents' };
    expect(step(at, '2').s.adviceSituation).toBeNull();
  });

  test('while the Safety route is off, Safety is not offered as advice', () => {
    const before = process.env.VA_SAFETY_ROUTE;
    process.env.VA_SAFETY_ROUTE = 'off';
    try {
      const at = step(sessionAt('GATE1_INTENT'), '1').s;
      expect(getTopicNumber(at, 'Staying safe from abuse, exploitation or harm')).toBe(0);
    } finally {
      if (before === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = before;
    }
  });

  test('with the Safety route on, Safety goes to that route, with no website advice', () => {
    const before = process.env.VA_SAFETY_ROUTE;
    process.env.VA_SAFETY_ROUTE = 'on';
    try {
      const at = step(sessionAt('GATE1_INTENT'), '1').s;
      const n = getTopicNumber(at, 'Staying safe from abuse, exploitation or harm');
      expect(n).toBeGreaterThan(0);
      const out = step(at, String(n));
      expect(out.r.text).not.toContain('Short answer');
      expect(out.r.stateUpdates.currentGate).toBe('SAFETY_TYPE_OF_HARM');
      expect(at.currentGate).toBe('ADVICE_TOPIC');
    } finally {
      if (before === undefined) delete process.env.VA_SAFETY_ROUTE; else process.env.VA_SAFETY_ROUTE = before;
    }
  });
});

describe('the advice is read only on a turn that shows it', () => {
  test('a topic with questions, the housing question and a question list read it', () => {
    const at = step(sessionAt('GATE1_INTENT'), '1').s;
    expect(adviceReadNeeded(at, getTopicNumber(at, 'Money, debt, benefits or work'))).toBe(true);
    expect(adviceReadNeeded(sessionAt('ADVICE_HOUSING_SITUATION'), 1)).toBe(true);
    expect(adviceReadNeeded(sessionAt('ADVICE_QUESTION', { adviceList: ['money.benefits'] }), 1)).toBe(true);
  });

  test('Safety, the housing topic, the first question, the crisis question and the bridge do not', () => {
    const at = step(sessionAt('GATE1_INTENT'), '1').s;
    expect(adviceReadNeeded(at, getTopicNumber(at, 'Staying safe from abuse, exploitation or harm'))).toBe(false);
    expect(adviceReadNeeded(at, getTopicNumber(at, 'Somewhere to live, or help to keep my home'))).toBe(false);
    for (const gate of ['GATE0_CRISIS_DANGER', 'GATE1_INTENT', 'ADVICE_BRIDGE', 'B5_MAIN_SUPPORT_NEED', 'SAFETY_TYPE_OF_HARM'] as const) {
      expect(adviceReadNeeded(sessionAt(gate), 1)).toBe(false);
    }
  });

  test('a built screen keeps what it showed, so a typed answer can be read against it', () => {
    const { r, s } = step(sessionAt('GATE1_INTENT'), '1');
    expect(s.adviceScreen).toEqual({ text: r.text, options: r.options });
  });

  test('"I have another question" starts afresh', () => {
    const { s } = step(sessionAt('ADVICE_BRIDGE', { adviceTopic: 'health' }), '2');
    expect(s.currentGate).toBe('ADVICE_TOPIC');
    expect(s.adviceTopic).toBeNull();
  });

  test('outside the seven councils, the website instead of a blank answer', () => {
    const r = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_QUESTION', { localAuthority: 'Other' }), 'housing.notice'));
    expect(r.text).toContain('https://streetsupport.net');
    expect(r.text).toContain(getPhrase('ADVICE_OUTSIDE_AREA', false)!.text);
  });

  test('a number outside the list reads nothing', () => {
    expect(adviceReadNeeded(sessionAt('ADVICE_HOUSING_SITUATION'), 4)).toBe(false);
    expect(adviceReadNeeded(sessionAt('ADVICE_QUESTION', { adviceList: ['money.benefits'] }), 2)).toBe(false);
  });

  test('a question with no first-screen need clears an earlier topic', () => {
    const r = runWithAdvice(ready, () => adviceAnswer(sessionAt('ADVICE_BRIDGE', { adviceTopic: 'health' }), 'helping.someone_else'));
    expect(r.stateUpdates.adviceTopic).toBeNull();
  });
});

describe('results link back to advice', () => {
  test('on a real results screen, before the question about anything else', () => {
    const s = sessionAt('B5_SECOND_SCREEN', { v4Option: 'health', supportNeed: 'V4:health', routeType: 'QUICK', ageCategory: '25 or over', profileAsked: ['age', 'gender', 'lgbtq', 'convictions', 'children', 'nrpf'], noticingAsked: true });
    const r = runWithServicePool({ status: 'ready', services: [], contacts: {}, radiusKm: 5 }, () => processInput(s, '1'));
    const text = r.text;
    expect(text).toContain(`${getPhrase('ADVICE_READ_MORE', false)!.text}\n${questionUrl('birmingham', 'health.mental_health')}`);
    // The "see everything" link uses the new website's Find Help, not the old address.
    expect(text).toContain('https://streetsupport.net/find-help?lat=52.479537&lng=-1.903691&locationSlug=birmingham&cat=health');
    expect(text).not.toContain('/find-help/category/');
    expect(text.indexOf('Read more about this')).toBeLessThan(text.indexOf(getPhrase('TERMINAL_ADDITIONAL_NEEDS', false)!.text.split('\n')[0]));
  });

  test('a matched need links to its question', () => {
    const s = sessionAt('TERMINAL_ADDITIONAL_NEEDS', { v4Option: 'health', v4Choice: 'Mental health', supportNeed: 'V4:health:Mental health' });
    expect(adviceLinkIds(s)).toEqual(['health.mental_health']);
    expect(readMoreBlock(s)).toBe(`${getPhrase('ADVICE_READ_MORE', false)!.text}\n${questionUrl('birmingham', 'health.mental_health')}`);
  });

  test('housing links by what was answered', () => {
    const base = { v4Option: 'housing', supportNeed: 'Emergency Housing' };
    expect(adviceLinkIds(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { ...base, housingSituation: 'NOWHERE_TONIGHT' }))).toEqual(['urgent.sleep_tonight']);
    expect(adviceLinkIds(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { ...base, housingSituation: 'LOSING_HOME', preventionReason: 'Eviction notice' }))).toEqual(['housing.notice']);
    expect(adviceLinkIds(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { ...base, housingSituation: 'KEEP_STEADY', preventionReason: 'Rent arrears' }))).toEqual(['housing.rent_arrears']);
  });

  test('the full route adds a situation an answer already marks; the quicker route adds nothing', () => {
    const marked = { v4Option: 'housing', supportNeed: 'Emergency Housing', housingSituation: 'STAYING_SOMEWHERE' as const, careExperience: 'LEFT_CARE' as const, servedInArmedForces: true };
    expect(adviceLinkIds(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { ...marked, routeType: 'FULL' }))).toEqual(['housing.ask_council', 'situations.care_leaver', 'situations.armed_forces']);
    expect(adviceLinkIds(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { ...marked, routeType: 'QUICK' }))).toEqual(['housing.ask_council']);
  });

  test('never on the Safety route', () => {
    expect(readMoreBlock(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { v4Option: 'safety' }))).toBe('');
    expect(readMoreBlock(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { v4Option: 'housing', supportNeed: 'Emergency Housing', safeguardingTriggered: true }))).toBe('');
  });

  test('outside the seven councils, no links', () => {
    expect(readMoreBlock(sessionAt('TERMINAL_ADDITIONAL_NEEDS', { localAuthority: 'Other', v4Option: 'immigration' }))).toBe('');
  });
});

function getTopicNumber(at: SessionState, label: string): number {
  const r = runWithAdvice(ready, () => processInput(at, '0'));
  const options = r.options ?? [];
  return options.indexOf(label) + 1;
}

describe('A typed question is reflected back before any answer', () => {
  const typed = (read: AdviceRead | null = ready, over: Partial<SessionState> = {}) => {
    const r = runWithAdvice(read, () => adviceTypedConfirm(sessionAt('GATE1_INTENT', over), 'money.benefits'));
    return { r, s: { ...sessionAt('GATE1_INTENT', over), ...r.stateUpdates } as SessionState };
  };

  test('someone who types a question is asked whether AI read it right, and shown no answer yet', () => {
    const { r, s } = typed();
    expect(r.text).toContain("It sounds like you're asking about this:\nQuestion money.benefits");
    expect(r.text).not.toContain('/advice');
    expect(s.currentGate).toBe('ADVICE_TYPED_CONFIRM');
  });

  test('someone who says yes sees the answer, read from the website then', () => {
    const { s } = typed();
    expect(adviceReadNeeded(s, 1)).toBe(true);
    const yes = step(s, '1');
    expect(yes.r.text).toContain(questionUrl('birmingham', 'money.benefits'));
    expect(yes.s.adviceTyped).toBeNull();
  });

  test('someone who says not quite goes to the advice topics, with no answer and no website read', () => {
    const { s } = typed();
    expect(adviceReadNeeded(s, 2)).toBe(false);
    const no = step(s, '2');
    expect(no.s.currentGate).toBe('ADVICE_TOPIC');
    expect(no.r.text).not.toContain('/advice');
  });

  test('where the website cannot be read, the topic is reflected back in place of the question', () => {
    const { r } = typed(unavailable);
    expect(r.text).toContain("It sounds like you're asking about this:");
    expect(r.text).not.toContain('Question money.benefits');
    expect(r.options).toEqual(['Yes, show me the answer', 'Not quite, show me the topics']);
  });

  test('anything else typed at the reflect-back asks it again', () => {
    const { s } = typed();
    const again = step(s, 'hmm');
    expect(again.s.currentGate).toBe('ADVICE_TYPED_CONFIRM');
  });
});

describe('the advice boundary line', () => {
  // Matches the website's "About this advice": the assistant can't say what a
  // council or service will decide (Managing Director, 4 December 2026).
  test.each([false, true])('says it cannot tell anyone what a council or service will decide (supporter: %s)', supporter => {
    const t = getPhrase('ADVICE_BOUNDARY', supporter)?.text ?? '';
    expect(t).toContain("I can't tell you what a council or service will decide.");
    expect(t).toContain('how things usually work');
  });
});

// Staging reads the website's v4-copy preview before the switch, and its links
// follow it; unset, as on the live assistant, both are streetsupport.net
// (Managing Director, 6 December 2026, from the technical lead's review of #109).
describe('which website the assistant reads and links to', () => {
  const before = process.env.VA_WEBSITE_URL;
  afterEach(() => {
    if (before === undefined) delete process.env.VA_WEBSITE_URL; else process.env.VA_WEBSITE_URL = before;
  });

  test('unset: streetsupport.net for the read and the links', () => {
    delete process.env.VA_WEBSITE_URL;
    expect(adviceSourceUrl()).toBe('https://streetsupport.net');
    expect(adviceHomeUrl('birmingham')).toBe('https://streetsupport.net/birmingham/advice');
  });

  test('set on staging: the read and the links both use it', () => {
    process.env.VA_WEBSITE_URL = 'https://preview.example/';
    expect(adviceSourceUrl()).toBe('https://preview.example');
    expect(adviceHomeUrl('birmingham')).toBe('https://preview.example/birmingham/advice');
    expect(questionUrl('birmingham', 'housing.q1')).toBe('https://preview.example/birmingham/advice/housing#housing.q1');
  });
});
