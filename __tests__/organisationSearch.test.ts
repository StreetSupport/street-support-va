// Search for an organisation by name, and the welcome screen's choice carried
// to after the crisis question (Managing Director, 14 December 2026).

import { parseServiceContent } from '../components/ChatWidget';
import {
  applyStarterIntent,
  createSession,
  organisationSearchResult,
  processInput,
} from '../lib/stateMachine';
import { namePattern, organisationPageUrl, organisationsPageUrl, searchTerm, searchWords } from '../lib/data/organisationSearch';
import type { SessionState } from '../lib/types';

const atIntent = (extra: Partial<SessionState> = {}): SessionState => ({
  ...createSession('test'),
  currentGate: 'GATE1_INTENT',
  ...extra,
});

describe('choosing "Details for a specific organisation"', () => {
  it('asks for the name, not the person\'s name', () => {
    const r = processInput(atIntent(), '3');
    expect(r.stateUpdates?.currentGate).toBe('ORG_SEARCH_NAME');
    expect(r.text).toMatch(/which organisation/i);
  });
});

describe('the search term', () => {
  it('is trimmed and needs at least two characters', () => {
    expect(searchTerm('  ymca  ')).toBe('ymca');
    expect(searchTerm(' a ')).toBeNull();
  });

  it('is capped, so a pasted paragraph is not searched whole', () => {
    expect(searchTerm('x'.repeat(500))!.length).toBe(80);
  });

  it('matches every word in any order, ignoring case and "the"', () => {
    const p = namePattern('salvation army oldbury');
    expect(p.test('The Salvation Army - Oldbury')).toBe(true);
    expect(p.test('Oldbury Salvation Army')).toBe(true);
    expect(p.test('The Salvation Army - Wolverhampton')).toBe(false);
    expect(namePattern('the').test('The Gap')).toBe(true);
  });

  it('treats special characters as plain text', () => {
    const p = namePattern('st. basil\'s (birmingham)');
    expect(p.test("St. Basil's (Birmingham)")).toBe(true);
    expect(p.test("St Basil's Coventry")).toBe(false);
    expect(() => namePattern('(.*+?[ \\ ^$')).not.toThrow();
    expect(searchWords('(.*+?[ \\ ^$')).toEqual([]);
  });

  it('ignores apostrophes on either side', () => {
    expect(namePattern('womens aid').test("Women's Aid")).toBe(true);
    expect(namePattern("st basil's").test('St Basils')).toBe(true);
    expect(namePattern('st basils').test('St Basil\u2019s')).toBe(true);
  });

  it('drops punctuation, and single letters where there is a longer word', () => {
    expect(searchWords('Salvation Army - Oldbury')).toEqual(['salvation', 'army', 'oldbury']);
    expect(namePattern('Salvation Army - Oldbury').test('The Salvation Army Oldbury')).toBe(true);
    expect(searchWords('y m c a')).toEqual(['y', 'm', 'c', 'a']);
    expect(searchWords('a walsall')).toEqual(['walsall']);
  });

  it('has nothing to search for in "the" or punctuation alone', () => {
    expect(searchTerm('the')).toBeNull();
    expect(searchTerm('- -')).toBeNull();
  });
});

describe('the results screen', () => {
  const session = createSession('test');

  it('shows each organisation as a card linking to its page', () => {
    const r = organisationSearchResult(session, {
      status: 'ready',
      found: [
        { key: 'first-org', name: 'First Organisation', telephone: '0121 000 0001' },
        { key: 'second-org', name: 'Second Organisation', telephone: null },
      ],
    });
    const cards = parseServiceContent(r.text).services;
    expect(cards.map(c => c.name)).toEqual(['First Organisation', 'Second Organisation']);
    expect(cards[0].phone).toContain('0121 000 0001');
    expect(cards[0].website).toBe(organisationPageUrl('first-org'));
    expect(cards[1].website).toBe(organisationPageUrl('second-org'));
    expect(r.stateUpdates?.currentGate).toBe('ORG_SEARCH_RESULTS');
    expect(r.options).toEqual(['Search for another organisation', 'Help connecting to support', "That's all, thanks"]);
  });

  it('the next-step question is not part of the last card', () => {
    const r = organisationSearchResult(session, {
      status: 'ready',
      found: [{ key: 'only', name: 'Only Organisation', telephone: null }],
    });
    const cards = parseServiceContent(r.text).services;
    expect(cards).toHaveLength(1);
    expect(cards[0].description ?? '').not.toMatch(/what would you like to do next/i);
  });

  it('starts a new card at each organisation, whatever its name', () => {
    const r = organisationSearchResult(session, {
      status: 'ready',
      found: [
        { key: 'first-org', name: 'First Organisation', telephone: '0121 000 0001' },
        { key: 'young-people-hub', name: "Young People's Hub", telephone: '0121 000 0002' },
        { key: 'support-for-all', name: 'Support for All', telephone: null },
        { key: 'free-advice', name: 'Free Advice Centre', telephone: '0121 000 0003' },
        { key: 'information-point', name: 'Information Point', telephone: null },
      ],
      more: true,
    });
    const parsed = parseServiceContent(r.text);
    expect(parsed.services.map(c => c.name)).toEqual([
      'First Organisation', "Young People's Hub", 'Support for All', 'Free Advice Centre', 'Information Point',
    ]);
    expect(parsed.services[0].extraPhones ?? []).toEqual([]);
    expect(parsed.services[0].website).toBe(organisationPageUrl('first-org'));
    expect(parsed.services[1].phone).toContain('0121 000 0002');
    expect(parsed.services[1].website).toBe(organisationPageUrl('young-people-hub'));
    expect(parsed.services[4].website).toBe(organisationPageUrl('information-point'));
    // The note about more, and the next-step question, sit below the cards.
    for (const card of parsed.services) expect(card.description ?? '').not.toMatch(/there are more|what would you like/i);
    expect(parsed.outro).toMatch(/there are more organisations/i);
  });

  it('says there are more, where there are', () => {
    const r = organisationSearchResult(session, {
      status: 'ready',
      found: [{ key: 'one', name: 'One Organisation', telephone: null }],
      more: true,
    });
    expect(r.text).toMatch(/there are more organisations with that name/i);
    expect(parseServiceContent(r.text).services).toHaveLength(1);
  });

  it('says so honestly when nothing matches', () => {
    const r = organisationSearchResult(session, { status: 'ready', found: [] });
    expect(r.text).toMatch(/couldn't find an organisation with that name/i);
    expect(parseServiceContent(r.text).services).toHaveLength(0);
  });

  it('points to the website when the search is unavailable', () => {
    const r = organisationSearchResult(session, { status: 'unavailable' });
    expect(r.text).toMatch(/can't search for organisations right now/i);
    expect(r.text).toContain(organisationsPageUrl());
  });

  it('offers another search, help connecting, or to finish', () => {
    const at = { ...session, currentGate: 'ORG_SEARCH_RESULTS' as const };
    expect(processInput(at, '1').stateUpdates?.currentGate).toBe('ORG_SEARCH_NAME');
    expect(processInput(at, '2').stateUpdates?.currentGate).toBe('GATE2_ROUTE_SELECTION');
    expect(processInput(at, '3').stateUpdates?.currentGate).toBe('FEEDBACK_HELPFUL');
  });
});

describe('the welcome screen\'s choice carries through', () => {
  const reachingIntent = { text: 'What are you looking for today?', stateUpdates: { currentGate: 'GATE1_INTENT' as const }, sessionEnded: false };

  it.each([
    ['ADVICE', 'ADVICE_TOPIC'],
    ['SERVICES', 'GATE2_ROUTE_SELECTION'],
    ['ORGANISATION', 'ORG_SEARCH_NAME'],
  ] as const)('%s goes straight to %s', (starter, gate) => {
    const r = applyStarterIntent({ ...createSession('t'), starterIntent: starter }, reachingIntent);
    expect(r.stateUpdates?.currentGate).toBe(gate);
    expect(r.stateUpdates?.starterIntent).toBeNull();
  });

  it('is used once only', () => {
    const first = applyStarterIntent({ ...createSession('t'), starterIntent: 'SERVICES' }, reachingIntent);
    const after = { ...createSession('t'), ...first.stateUpdates };
    expect(applyStarterIntent(after, reachingIntent)).toBe(reachingIntent);
  });

  it('does nothing before "What are you looking for today?"', () => {
    const crisis = { text: 'Are you in danger?', stateUpdates: { currentGate: 'B1_CRISIS' as never }, sessionEnded: false };
    expect(applyStarterIntent({ ...createSession('t'), starterIntent: 'ADVICE' }, crisis)).toBe(crisis);
  });

  it('is spent when the person answers the question themselves', () => {
    const at = { ...createSession('t'), currentGate: 'GATE1_INTENT' as const, starterIntent: 'ADVICE' as const };
    const r = applyStarterIntent(at, processInput(at, '2'));
    expect(r.stateUpdates?.currentGate).toBe('GATE2_ROUTE_SELECTION');
    expect(r.stateUpdates?.starterIntent).toBeNull();
  });

  it('an unknown choice is cleared, not taken as one of the three', () => {
    const forged = { ...createSession('t'), starterIntent: 'OTHER' as never };
    const r = applyStarterIntent(forged, reachingIntent);
    expect(r.stateUpdates?.currentGate).toBe('GATE1_INTENT');
    expect(r.stateUpdates?.starterIntent).toBeNull();
  });

  it('does nothing without a choice', () => {
    expect(applyStarterIntent(createSession('t'), reachingIntent)).toBe(reachingIntent);
  });
});
