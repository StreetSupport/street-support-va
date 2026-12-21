/**
 * Places to start and youth provision on the "not sure where to start" route
 * (design paper 3.4 and 3.5, work items 20 and 22; Managing Director,
 * 30 November 2026). All places, people and inputs here are made up for the
 * tests, apart from the youth provision entries, which are read from the data
 * files.
 */

process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? 'test-key-not-used';

import { createSession, processInput } from '../lib/stateMachine';
import { visibleFirstOptions } from '../lib/data/v4Categories';
import { getPhrase } from '../lib/phrasebank';
import {
  NO_PLACE_TO_START, notSureOptions, placeToStartLead, youthProvisionLead,
} from '../lib/noticing';
import {
  mapPlaces, runWithPlacesPool, placeToStartPage, PLACE_TO_START_RESTRICTIONS, restrictionGroupFor, type PlacesPool, type PlaceToStart, type RawPlaceToStart,
} from '../lib/data/placesToStart';
import { placesReadThisTurn, readsLiveAt } from '../lib/data/liveReadGates';
import { youthProvisionFor, youthCard, MAX_SHOWN, placeCard, placesText, orderForPerson } from '../lib/placeToStart';
import { parseServiceContent } from '../components/ChatWidget';
import type { SessionState } from '../lib/types';

// A made-up point in central Wolverhampton.
const HERE = { latitude: 52.586, longitude: -2.128 };

const at = (over: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('test'), currentGate: 'B5_MAIN_SUPPORT_NEED', localAuthority: 'Wolverhampton', routeType: 'QUICK', ...HERE, ...over });
const firstNumber = (id: string) => String(visibleFirstOptions().findIndex(o => o.id === id) + 1);
const pick = (label: string) => String(notSureOptions().indexOf(label) + 1);
const step = (s: SessionState, input: string, pool: PlacesPool | null = null) => {
  const r = runWithPlacesPool(pool, () => processInput(s, input));
  return { r, s: { ...s, ...r.stateUpdates } as SessionState };
};
const toAge = (label: string, over: Partial<SessionState> = {}) =>
  step(step(at(over), firstNumber('not-sure')).s, pick(label)).s;

const place = (n: number, over: Partial<PlaceToStart> = {}): PlaceToStart => ({
  id: `aaaaaaaaaaaaaaaaaaaaaaa${n}`, title: `Test Drop-in ${n}`, text: `Made-up text ${n}.`, orgName: `Test Org ${n}`,
  restriction: null, address: `${n} Test Street, Wolverhampton`, distanceKm: n / 2, phone: null, hours: null, ...over,
});
const ready = (places: PlaceToStart[]): PlacesPool => ({ status: 'ready', places });
const AGE = { under16: '1', youth: '2', young: '3', adult: '4' };
const additional = getPhrase('TERMINAL_ADDITIONAL_NEEDS', false)!;

describe('the read: which places to start are shown', () => {
  const doc = (over: Partial<RawPlaceToStart>): RawPlaceToStart => ({
    _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', OrganisationKey: 'test-org', ListingId: 'test-org#L1', Title: 'A Test Drop-in',
    Text: 'Made-up card text.', Publish: 'show at the switch',
    Addresses: [{ StreetLine1: '1 Test Street', City: 'Wolverhampton', Postcode: 'WV1 1AA', Location: { coordinates: [HERE.longitude, HERE.latitude + 0.01] } }],
    ...over,
  });
  const orgs = new Map([['test-org', 'Test Org']]);

  test('"show at the switch" within 5 km: shown, with its title, text, address and distance', () => {
    const [p] = mapPlaces([doc({})], orgs, HERE.latitude, HERE.longitude);
    expect(p.title).toBe('A Test Drop-in');
    expect(p.text).toBe('Made-up card text.');
    expect(p.address).toBe('1 Test Street, Wolverhampton WV1 1AA');
    expect(p.distanceKm).toBeGreaterThan(1);
    expect(p.distanceKm).toBeLessThan(1.2);
  });

  test('"confirm first", or any other Publish value: not shown', () => {
    for (const Publish of ['confirm first', 'Show at the switch', '', undefined]) {
      expect(mapPlaces([doc({ Publish })], orgs, HERE.latitude, HERE.longitude)).toEqual([]);
    }
  });

  test('beyond 5 km: not shown, and the radius is not widened', () => {
    const far = doc({ Addresses: [{ City: 'Elsewhere', Location: { coordinates: [HERE.longitude, HERE.latitude + 0.06] } }] });
    expect(mapPlaces([far], orgs, HERE.latitude, HERE.longitude)).toEqual([]);
  });

  test('an organisation that is not published: not shown', () => {
    expect(mapPlaces([doc({})], new Map(), HERE.latitude, HERE.longitude)).toEqual([]);
  });

  test('nearest first, by its nearest address', () => {
    const a = doc({ _id: 'a', Addresses: [{ Location: { coordinates: [HERE.longitude, HERE.latitude + 0.03] } }] });
    const b = doc({ _id: 'b', Addresses: [
      { Location: { coordinates: [HERE.longitude, HERE.latitude + 0.04] } },
      { Location: { coordinates: [HERE.longitude, HERE.latitude + 0.005] } },
    ] });
    expect(mapPlaces([a, b], orgs, HERE.latitude, HERE.longitude).map(p => p.id)).toEqual(['b', 'a']);
  });

  // Managing Director, 14 December 2026: a family hub came first for someone
  // who hadn't mentioned children. Nothing is hidden; the order changes.
  test('places open to everyone come first, then places for particular groups, each nearest first', () => {
    const near = { Location: { coordinates: [HERE.longitude, HERE.latitude + 0.003] } };
    const mid = { Location: { coordinates: [HERE.longitude, HERE.latitude + 0.01] } };
    const far = { Location: { coordinates: [HERE.longitude, HERE.latitude + 0.02] } };
    const forFamilies = doc({ _id: 'families', Addresses: [near], Restriction: { group: 'families', groupName: 'Families', label: 'For parents and families' } });
    const openFar = doc({ _id: 'open-far', Addresses: [far] });
    const openMid = doc({ _id: 'open-mid', Addresses: [mid] });
    expect(mapPlaces([forFamilies, openFar, openMid], orgs, HERE.latitude, HERE.longitude).map(p => p.id)).toEqual(['open-mid', 'open-far', 'families']);
  });

  test('a restricted place carries the same line as the website', () => {
    const [p] = mapPlaces([doc({ ListingId: 'fwt-a-centre-for-women#PTS-organisation' })], orgs, HERE.latitude, HERE.longitude);
    expect(p.restriction).toBe('For women only');
  });

  test('every family hub network carries the families line, and Aspiring Futures is for women and young people', () => {
    const ids = [
      'birmingham-family-hubs#PTS-confirm-first', 'coventry-family-hubs#PTS-organisation',
      'sandwell-family-hubs#PTS-organisation', 'solihull-family-hubs#PTS-organisation',
      'walsall-family-hubs#PTS-organisation', 'wolverhampton-best-start-family-hubs#PTS-organisation',
      'family-hub-network-dudley#O1',
    ];
    for (const id of ids) {
      const [p] = mapPlaces([doc({ ListingId: id })], orgs, HERE.latitude, HERE.longitude);
      expect(p.restriction).toBe('For parents and families');
    }
    const [af] = mapPlaces([doc({ ListingId: 'aspiring-futures-cic#PTS-LD-aspiring-futures-cic-04' })], orgs, HERE.latitude, HERE.longitude);
    expect(af.restriction).toBe('For women and young people');
  });

  test('the record says who it is for first, once the admin has written it', () => {
    const fwt = 'fwt-a-centre-for-women#PTS-organisation';
    const [own] = mapPlaces([doc({ ListingId: fwt, Restriction: { group: 'women', groupName: 'Women', label: 'For women' } })], orgs, HERE.latitude, HERE.longitude);
    expect(own.restriction).toBe('For women');
    // Saved in the admin as open to everyone: the list no longer applies.
    const [open] = mapPlaces([doc({ ListingId: fwt, Restriction: null, ModifiedBy: 'user-1' })], orgs, HERE.latitude, HERE.longitude);
    expect(open.restriction).toBeNull();
    // Not yet saved in the admin: the list, as before.
    const [listed] = mapPlaces([doc({ ListingId: fwt })], orgs, HERE.latitude, HERE.longitude);
    expect(listed.restriction).toBe('For women only');
    // A label on its own (a hand edit, say) is not a whole Restriction: the
    // list applies, as on the website (technical lead's review of #142).
    const [partial] = mapPlaces([doc({ ListingId: fwt, Restriction: { label: 'For women' } })], orgs, HERE.latitude, HERE.longitude);
    expect(partial.restriction).toBe('For women only');
  });
});

describe('the offer, 18 and over', () => {
  test.each([
    ["I'd rather talk to someone in person", 'asked'],
    ["I'm not sure", 'not-sure'],
    ['Family or relationships', 'no-topic'],
  ] as const)('%s: the lead for that reason, the cards, then "anything else"', (label, reason) => {
    const { r, s } = step(toAge(label), AGE.adult, ready([place(1), place(2)]));
    expect(r.text.startsWith(placeToStartLead(reason, false))).toBe(true);
    expect(r.text).toContain('Test Drop-in 1\nTest Org 1\nMade-up text 1.\n1 Test Street, Wolverhampton\n0.5 km away\n');
    expect(r.text).toContain(`${placeToStartPage()}aaaaaaaaaaaaaaaaaaaaaaa1`);
    expect(r.text.endsWith(additional.text)).toBe(true);
    expect(s.currentGate).toBe('TERMINAL_ADDITIONAL_NEEDS');
    expect(s.placeToStartReason).toBeNull();
    expect(s.ageCategory).toBe('25+');
  });

  test('at most five, counted as results', () => {
    const { r } = step(toAge("I'm not sure"), AGE.young, ready([1, 2, 3, 4, 5, 6, 7].map(n => place(n))));
    expect(r.text).toContain('Test Drop-in 5');
    expect(r.text).not.toContain('Test Drop-in 6');
    expect(MAX_SHOWN).toBe(5);
  });

  test('none near, or the read failed: the honest line and the first question again', () => {
    for (const pool of [ready([]), { status: 'unavailable' } as PlacesPool, null]) {
      const { r, s } = step(toAge("I'm not sure"), AGE.adult, pool);
      expect(r.text.startsWith(NO_PLACE_TO_START)).toBe(true);
      expect(s.currentGate).toBe('B5_MAIN_SUPPORT_NEED');
      expect(s.notSureInPersonShown).toBe(true);
    }
  });

  test('a supporter gets the supporter wording', () => {
    const s = step(at({ isSupporter: true, userType: 'SUPPORTER' }), firstNumber('not-sure')).s;
    const { r } = step(s, AGE.adult, ready([place(1)]));
    expect(r.text.startsWith(placeToStartLead('not-sure', true))).toBe(true);
  });

  test('none of the place to start wording mentions housing', () => {
    for (const reason of ['asked', 'not-sure', 'no-topic'] as const) {
      for (const supporter of [false, true]) expect(placeToStartLead(reason, supporter)).not.toMatch(/housing|homeless/i);
    }
    expect(NO_PLACE_TO_START).not.toMatch(/housing|homeless/i);
  });
});

describe('under 16: never a place to start', () => {
  test('"Under 16" takes the under-16 exit, whatever places are near', () => {
    const { r, s } = step(toAge("I'd rather talk to someone in person"), AGE.under16, ready([place(1)]));
    expect(r.text).not.toContain('Test Drop-in 1');
    expect(s.currentGate).not.toBe('TERMINAL_ADDITIONAL_NEEDS');
  });

  test('the read never starts on that answer', () => {
    expect(placesReadThisTurn(toAge("I'd rather talk to someone in person"), AGE.under16)).toBe(false);
  });

  test('an answer that cannot be read asks the age question again, so no one is offered a place without an age', () => {
    const { s } = step(toAge("I'm not sure"), 'not telling', ready([place(1)]));
    expect(s.currentGate).toBe('B5_PROFILE_AGE');
    expect(s.placeToStartReason).toBe('not-sure');
  });
});

describe('16 and 17: youth provision in their borough first', () => {
  test('Wolverhampton: the Young Persons Team and Base 25, not places to start', () => {
    const { r, s } = step(toAge("I'd rather talk to someone in person"), AGE.youth, ready([place(1)]));
    expect(r.text.startsWith(youthProvisionLead(false))).toBe(true);
    expect(r.text).toContain('Young Persons Team (Wolverhampton Homes)');
    expect(r.text).toContain('Base 25 Wellbeing Hub');
    expect(r.text).not.toContain('Test Drop-in 1');
    expect(s.currentGate).toBe('TERMINAL_ADDITIONAL_NEEDS');
  });

  test('the distance shows where the entry has a location, and not where it has none', () => {
    const { r } = step(toAge("I'm not sure"), AGE.youth);
    const base25 = r.text.slice(r.text.indexOf('Base 25 Wellbeing Hub'));
    expect(base25.split('\n\n')[0]).toMatch(/\d\.\d km away/);
    const ypt = r.text.slice(r.text.indexOf('Young Persons Team'));
    expect(ypt.split('\n\n')[0]).not.toMatch(/km away/);
  });

  test.each([
    ['Birmingham', "St Basil's Birmingham"],
    ['Coventry', 'Bardsley Youth Project'],
    ['Coventry', "St Basil's Coventry Youth Hub"],
    ['Solihull', "St Basil's Solihull Youth Hub"],
    ['Dudley', 'ROUTES Youth Advice Hub (Cranstoun)'],
  ])('%s: %s', (la, name) => {
    expect(youthProvisionFor(la).map(e => e.name)).toContain(name);
  });

  test('matched by borough, not distance: no adult navigators', () => {
    expect(youthProvisionFor('Coventry').map(e => e.name)).not.toContain('P3 Coventry');
    expect(youthProvisionFor('Birmingham').map(e => e.name)).not.toContain('SIFA Fireside');
  });

  // St Basil's hubs as their own hub pages describe them, not as housing only;
  // by appointment, so the card gives the address and hours to book against
  // (read 6 December 2026).
  test("St Basil's Birmingham: its own description, address and hours on the card", () => {
    const [hub] = youthProvisionFor('Birmingham').filter(e => e.name === "St Basil's Birmingham");
    const card = youthCard(hub, { latitude: null, longitude: null });
    expect(card).toContain('Youth Hub for 16 to 24 year olds: advice, mediation');
    expect(card).toContain('Heath Mill Lane, Birmingham B9 4AX');
    expect(card).toContain('Mon, Tue, Thu, Fri 9am-5pm; Wed 1pm-5pm');
    expect(card).not.toContain('Specialist housing support');
  });

  test("St Basil's Solihull: the email its hub page gives", () => {
    const [hub] = youthProvisionFor('Solihull').filter(e => e.name.startsWith("St Basil's"));
    expect(hub.email).toBe('solihull.youthhub@stbasils.org.uk');
  });

  test('Sandwell has none, so a place to start is offered', () => {
    expect(youthProvisionFor('Sandwell')).toEqual([]);
    const { r } = step(toAge("I'm not sure", { localAuthority: 'Sandwell' }), AGE.youth, ready([place(1)]));
    expect(r.text.startsWith(placeToStartLead('not-sure', false))).toBe(true);
    expect(r.text).toContain('Test Drop-in 1');
  });
});

describe('Walsall: the Young Person\'s Team for 16 and 17 year olds', () => {
  test('offered in place of a place to start, with option 1', () => {
    const y = youthProvisionFor('Walsall');
    expect(y.map(e => e.name)).toEqual(["Young Person's Team (Walsall Council)"]);
    expect(y[0].phone).toBe('01922 652250, option 1');
  });
});

describe('who a place to start is for', () => {
  test("Pioneer Group's Men's Wellbeing Group reads for men only, as the website", () => {
    expect(PLACE_TO_START_RESTRICTIONS['pioneergroup#PTS-LD-pioneergroup-11']).toBe('For men only');
  });

  test('Walsall Connected Women reads "For women", without "only", as the website', () => {
    expect(PLACE_TO_START_RESTRICTIONS['walsall-black-sisters-collective#PTS-LD-walsall-black-sisters-collective-04']).toBe('For women');
  });
});

describe('when the read runs', () => {
  test('on the age answer of the in-person route, for 16 and over', () => {
    const s = toAge("I'd rather talk to someone in person");
    for (const a of [AGE.youth, AGE.young, AGE.adult]) expect(placesReadThisTurn(s, a)).toBe(true);
  });

  test('never at the age question anywhere else', () => {
    expect(placesReadThisTurn(at({ currentGate: 'B5_PROFILE_AGE', supportNeed: 'V4:health' }), AGE.adult)).toBe(false);
  });

  test('never without a location', () => {
    const s = toAge("I'd rather talk to someone in person", { latitude: null, longitude: null });
    expect(placesReadThisTurn(s, AGE.adult)).toBe(false);
  });

  test('where age is already known, on the answer that takes the in-person route, and the offer follows at once', () => {
    const s = step(at({ ageCategory: '25+' }), firstNumber('not-sure')).s;
    expect(placesReadThisTurn(s, pick("I'd rather talk to someone in person"))).toBe(true);
    expect(placesReadThisTurn(s, pick('Money, work or bills'))).toBe(false);
    const { r } = step(s, pick("I'd rather talk to someone in person"), ready([place(1)]));
    expect(r.text.startsWith(placeToStartLead('asked', false))).toBe(true);
  });

  test('the services read is unchanged at the first question', () => {
    expect(readsLiveAt(at(), firstNumber('not-sure'))).toBe(true);
    expect(placesReadThisTurn(at(), firstNumber('not-sure'))).toBe(false);
  });
});

// They showed as one block of plain text (Managing Director, 14 December 2026).
describe('places to start as cards in the chat', () => {
  const cardPlace = (id: string, over: Record<string, unknown> = {}) => ({
    id, title: `Title ${id}`, orgName: `Organisation ${id}`, restriction: null, text: `What ${id} does.`,
    address: `1 Street, Wolverhampton WV1 1AA`, distanceKm: 1.2, phone: null, hours: null, ...over,
  }) as unknown as Parameters<typeof placeCard>[0];

  test('each place is its own card, with its number and page, whatever its title', () => {
    const text = placesText([
      cardPlace('a', { title: 'Wolverhampton Best Start Family Hubs: information, advice and support', phone: '01902 000001', hours: 'Monday to Friday, 9am to 4.30pm' }),
      cardPlace('b', { title: 'A welcoming community charity for all ages', phone: '01902 000002' }),
      cardPlace('c', { title: 'Support for anyone who needs it' }),
    ], 'no-topic', false);
    const cards = parseServiceContent(text).services;
    expect(cards.map(c => c.name)).toEqual([
      'Wolverhampton Best Start Family Hubs: information, advice and support',
      'A welcoming community charity for all ages',
      'Support for anyone who needs it',
    ]);
    expect(cards.every(c => c.category === 'PLACES TO START')).toBe(true);
    expect(cards[0].phone).toContain('01902 000001');
    expect(cards[0].extraPhones ?? []).toEqual([]);
    expect(cards[0].description).toContain('Monday to Friday');
    expect(cards[1].phone).toContain('01902 000002');
    expect(cards.map(c => c.website)).toEqual(['a', 'b', 'c'].map(id => expect.stringMatching(new RegExp(`/place-to-start/${id}$`))));
  });
});

describe('the place to start card: phone and hours from the address', () => {
  // Technical lead's review of #102, 6 December 2026: the lead says "walk in
  // or ring", so the card carries the number and hours the copy holds on the
  // address. Made-up values.
  const HERE2 = { latitude: 52.586, longitude: -2.128 };
  const orgs2 = new Map([['test-org', 'Test Org']]);
  const addr = (dLat: number, extra: Record<string, unknown> = {}) => ({ Location: { coordinates: [HERE2.longitude, HERE2.latitude + dLat] }, ...extra });
  const doc2 = (addresses: Record<string, unknown>[]): RawPlaceToStart => ({
    _id: 'p1', OrganisationKey: 'test-org', ListingId: 'x', Title: 'Test Drop-in', Text: 'Made up.', Publish: 'show at the switch',
    Addresses: addresses as RawPlaceToStart['Addresses'],
  });

  test('the nearest address\'s phone and hours go on the place', () => {
    const [p] = mapPlaces([doc2([addr(0.01, { Telephone: '01234 000001', Hours: 'Mondays 10am to 2pm' }), addr(0.02, { Telephone: '01234 000002' })])], orgs2, HERE2.latitude, HERE2.longitude);
    expect(p.phone).toBe('01234 000001');
    expect(p.hours).toBe('Mondays 10am to 2pm');
  });

  test('where the nearest address has none, nothing is borrowed from another site', () => {
    // Times or a number from another site under this site's address could send
    // someone to the wrong place at the wrong time.
    const [p] = mapPlaces([doc2([addr(0.01), addr(0.02, { Telephone: '01234 000002', Hours: 'Fridays 1pm to 3pm' })])], orgs2, HERE2.latitude, HERE2.longitude);
    expect(p.phone).toBeNull();
    expect(p.hours).toBeNull();
  });

  test('with none on any address, nothing is shown and nothing is made up', () => {
    const [p] = mapPlaces([doc2([addr(0.01, { Telephone: '  ' })])], orgs2, HERE2.latitude, HERE2.longitude);
    expect(p.phone).toBeNull();
    expect(p.hours).toBeNull();
    expect(placeCard(p)).not.toMatch(/01234/);
  });

  test('the card shows the number as its own line, then the hours', () => {
    const card = placeCard(place(1, { phone: '01234 000001', hours: 'Mondays 10am to 2pm' }));
    expect(card).toContain('\n01234 000001\nMondays 10am to 2pm\n');
  });
});

describe('the in-person reason does not outlive its route', () => {
  // Technical lead's review of #102, 6 December 2026: stuck at the age
  // question, "Look for services using what I know so far", another need,
  // housing, then an age answer showed places to start with no Housing
  // Options or Shelter.
  test('"Look for services using what I know so far" clears it', () => {
    const s = { ...at(), currentGate: 'ESCALATION_LEVEL_2', placeToStartReason: 'not-sure' } as SessionState;
    const r = processInput(s, '1');
    expect(({ ...s, ...r.stateUpdates } as SessionState).placeToStartReason ?? null).toBeNull();
  });

  test('still at the age question, it is kept', () => {
    const s = { ...at(), currentGate: 'B5_PROFILE_AGE', placeToStartReason: 'not-sure' } as SessionState;
    const r = processInput(s, 'qwzx');
    expect(r.stateUpdates?.currentGate ?? 'B5_PROFILE_AGE').toBe('B5_PROFILE_AGE');
    expect('placeToStartReason' in (r.stateUpdates ?? {}) ? r.stateUpdates!.placeToStartReason : 'not-sure').toBe('not-sure');
  });

  test('a later age answer on the housing route gives housing results, not places to start', () => {
    const start = { ...at(), currentGate: 'ESCALATION_LEVEL_2', placeToStartReason: 'not-sure' } as SessionState;
    const first = processInput(start, '1');
    const later = { ...start, ...first.stateUpdates, currentGate: 'B5_PROFILE_AGE', supportNeed: 'Emergency Housing', homeless: true, ageCategory: null } as SessionState;
    const r = processInput(later, '4');
    // Not the in-person route's offer (places, or the "no drop-in near you" line).
    expect(r.stateUpdates?.terminalOutcome).not.toBe('place_to_start');
    expect(r.stateUpdates?.notSureInPersonShown).toBeFalsy();
    expect(r.text).not.toContain("There isn't a drop-in near you");
  });
});

describe('the place to start link follows VA_WEBSITE_URL (technical lead, review of #102)', () => {
  const saved = process.env.VA_WEBSITE_URL;
  afterEach(() => { if (saved === undefined) delete process.env.VA_WEBSITE_URL; else process.env.VA_WEBSITE_URL = saved; });
  test('unset: streetsupport.net', () => {
    delete process.env.VA_WEBSITE_URL;
    expect(placeToStartPage()).toBe('https://streetsupport.net/find-help/place-to-start/');
  });
  test('set: the preview it names, trailing slash or not', () => {
    process.env.VA_WEBSITE_URL = 'https://preview.example.test/';
    expect(placeToStartPage()).toBe('https://preview.example.test/find-help/place-to-start/');
  });
});

// Technical lead's review of #146, 20 December 2026: on real records a place
// whose text has two paragraphs split into two cards, and the question after
// the places showed as a card.
describe('places to start cards on real-shaped records', () => {
  const twoParagraphs = (supporter: boolean) => {
    const closing = getPhrase('TERMINAL_ADDITIONAL_NEEDS', supporter)!.text;
    const text = placesText([
      place(1, { title: 'Family hub drop-in', text: 'First paragraph about the hub.\n\nSecond paragraph. It says more.', phone: '01902 000001' }),
      place(2, { title: 'Community drop-in', phone: '01902 000002' }),
    ], 'no-topic', supporter);
    return parseServiceContent(`${text}${closing}`);
  };

  test.each([false, true])('a two-paragraph place stays one card, with its number and page (supporter: %s)', supporter => {
    const parsed = twoParagraphs(supporter);
    expect(parsed.services.map(c => c.name)).toEqual(['Family hub drop-in', 'Community drop-in']);
    expect(parsed.services[0].description).toContain('Second paragraph');
    expect(parsed.services[0].phone).toContain('01902 000001');
    expect(parsed.services[0].website).toMatch(/\/place-to-start\/aaaaaaaaaaaaaaaaaaaaaaa1$/);
  });

  test.each([false, true])('the closing question sits below the cards, not as a card (supporter: %s)', supporter => {
    const parsed = twoParagraphs(supporter);
    expect(parsed.services).toHaveLength(2);
    expect(parsed.services.some(c => /anything else/i.test(c.name))).toBe(false);
    expect(JSON.stringify(parsed)).toMatch(/anything else/i);
  });
});

// Managing Director, 21 December 2026: a place for a group the person has told
// us they're in keeps its place by distance.
describe('the order when we know who someone is', () => {
  const womenOnly = place(1, { title: 'Women only', restriction: 'For women only', restrictionGroup: 'women', distanceKm: 0.3 });
  const families = place(2, { title: 'Family hub', restriction: 'For parents and families', restrictionGroup: 'families', distanceKm: 0.4 });
  const menOnly = place(3, { title: 'Men only', restriction: 'For men only', restrictionGroup: 'men', distanceKm: 0.5 });
  const veterans = place(4, { title: 'Veterans', restriction: 'For veterans', restrictionGroup: 'veterans', distanceKm: 0.6 });
  const open = place(5, { title: 'Open', distanceKm: 2 });
  const all = [womenOnly, families, menOnly, veterans, open];
  const titles = (person: Parameters<typeof orderForPerson>[1]) => orderForPerson(all, person).map(p => p.title);

  test('knowing nothing, open places come first', () => {
    expect(titles({})).toEqual(['Open', 'Women only', 'Family hub', 'Men only', 'Veterans']);
  });

  test('a woman: women-only places keep their place by distance', () => {
    expect(titles({ gender: 'Female' })).toEqual(['Women only', 'Open', 'Family hub', 'Men only', 'Veterans']);
  });

  test('a man: men-only places keep their place by distance', () => {
    expect(titles({ gender: 'Male' })).toEqual(['Men only', 'Open', 'Women only', 'Family hub', 'Veterans']);
  });

  test('someone with children, or pregnant: family places keep their place', () => {
    expect(titles({ hasChildren: true })).toEqual(['Family hub', 'Open', 'Women only', 'Men only', 'Veterans']);
    expect(titles({ pregnant: true })[0]).toBe('Family hub');
  });

  test('an answer that is not a plain yes changes nothing', () => {
    for (const person of [{ gender: 'Prefer not to say' }, { gender: 'Non-binary or other' }, { hasChildren: false }]) {
      expect(titles(person)).toEqual(titles({}));
    }
  });

  test('the detailed answer counts where there is one', () => {
    expect(titles({ gender: null, detailedGender: 'Female' })[0]).toBe('Women only');
  });

  test('the read carries the group, from the document or the list', () => {
    expect(restrictionGroupFor({ _id: 'x', ListingId: 'the-women-and-families-resource-centre-wfrc#PTS-LD-the-women-and-families-resource-centre-wfrc-03' })).toBe('women');
    expect(restrictionGroupFor({ _id: 'x', ListingId: 'walsall-family-hubs#PTS-organisation' })).toBe('families');
    expect(restrictionGroupFor({ _id: 'x', Restriction: { group: 'men', groupName: 'Men', label: 'For men only' } })).toBe('men');
    expect(restrictionGroupFor({ _id: 'x', ListingId: 'none#L1' })).toBeNull();
  });

  test('through the route: a woman sees her nearest women-only place first', () => {
    const { r } = step(toAge("I'm not sure", { gender: 'Female' }), AGE.adult, ready([open, womenOnly]));
    expect(r.text.indexOf('Women only')).toBeGreaterThan(-1);
    expect(r.text.indexOf('Women only')).toBeLessThan(r.text.indexOf('\nOpen\n'));
    const { r: unknown } = step(toAge("I'm not sure"), AGE.adult, ready([open, womenOnly]));
    expect(unknown.text.indexOf('\nOpen\n')).toBeLessThan(unknown.text.indexOf('Women only'));
  });
});
