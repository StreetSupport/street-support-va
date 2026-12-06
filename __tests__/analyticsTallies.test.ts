// The totals counted when a conversation ends (VA backlog item 107; Data
// Minimisation and Lawful Basis Note v2.2, section 9).

import type { SessionState } from '../lib/types';
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import {
  ALLOWED, SENSITIVE, NOT_STATED, ELSEWHERE, AREA_NOT_KNOWN,
  talliesFor, feedbackTallies, areaOf, outcomeOf, type CountableSession, type Dimension,
} from '../lib/analytics/tallies';

const at = (gate: SessionState['currentGate'], p: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('test-session-id'), currentGate: gate, ...p });

// A conversation with every counted answer given, and things that must never
// be counted set too.
const full = (p: Partial<CountableSession> = {}): CountableSession => ({
  ...at('SESSION_END'),
  preferredName: 'Sam',
  localAuthority: 'Walsall',
  userType: 'SELF',
  ageCategory: '18-24',
  housingSituation: 'STAYING_SOMEWHERE',
  routeType: 'FULL',
  supportNeed: 'Emergency Housing',
  returnUser: true,
  returnOutcome: 'Some of it',
  accessLocation: 'Library',
  ethnicity: 'Asian',
  immigrationStatus: 'Refugee',
  publicFunds: 'No',
  gender: 'Female',
  lgbtq: true,
  pregnant: true,
  criminalConvictions: 'Yes',
  careCouncil: 'walsall',
  servedInArmedForces: true,
  helpful: 'Partly',
  contactIntent: 'Maybe',
  ...p,
});

describe('two sensitive answers are never combined within one area', () => {
  test('no total holds more than one sensitive answer', () => {
    const sessions = [full(), full({ safeguardingType: 'DOMESTIC_ABUSE' }), full({ supportNeed: 'V4:health', detailedGender: 'Trans Male' })];
    for (const s of sessions) {
      for (const t of talliesFor(s)) {
        const sensitive = Object.keys(t.values).filter(k => SENSITIVE.has(k as Dimension));
        expect(sensitive.length).toBeLessThanOrEqual(1);
      }
    }
  });

  test('a safety or crisis exit is never counted beside the need', () => {
    const t = talliesFor(full({ safeguardingType: 'SELF_HARM', supportNeed: 'V4:health' }));
    expect(t.find(x => x.tally === 'outcome')).toBeUndefined();
    expect(JSON.stringify(t)).not.toContain('V4:health');
  });

  test('the kind of exit is counted on its own', () => {
    const exit = talliesFor(full({ safeguardingType: 'SEXUAL_VIOLENCE' })).filter(t => t.tally === 'safetyExit');
    expect(exit).toEqual([{ tally: 'safetyExit', values: { safetyExit: 'SEXUAL_VIOLENCE' } }]);
  });
});

describe('nothing typed, nothing identifying, nothing not listed', () => {
  test('no session id, name or other answer reaches a total', () => {
    const json = JSON.stringify(talliesFor(full()));
    for (const never of ['test-session-id', 'Sam', 'lgbtq', 'pregnant', 'criminal', 'care', 'armed', 'walsall', 'Walsall']) {
      expect(json).not.toContain(never);
    }
  });

  test('only the listed totals are counted', () => {
    expect(talliesFor(full()).map(t => t.tally).sort()).toEqual([
      'accessLocation', 'age', 'conversations', 'escalation', 'ethnicity', 'gender',
      'housing', 'immigrationStatus', 'outcome', 'publicFunds', 'returnOutcome', 'usedBefore', 'userType',
    ]);
  });

  test('a value not on its list counts as not stated', () => {
    const t = talliesFor(full({ userType: 'Typed words' as never, accessLocation: 'my sister’s flat', supportNeed: 'whatever I typed' }));
    const v = (tally: string) => t.find(x => x.tally === tally)?.values;
    expect(v('userType')).toEqual({ userType: NOT_STATED });
    expect(v('accessLocation')).toEqual({ accessLocation: NOT_STATED });
    expect(feedbackTallies(full({ helpful: 'very' })).find(x => x.tally === 'helpful')?.values).toEqual({ helpful: NOT_STATED });
    expect(v('outcome')?.need).toBe(NOT_STATED);
  });

  test('a sensitive answer not on its list is not counted at all', () => {
    const t = talliesFor(full({ gender: 'something I typed', ethnicity: 'typed', immigrationStatus: null, publicFunds: undefined as never }));
    expect(t.map(x => x.tally)).not.toEqual(expect.arrayContaining(['gender']));
    expect(t.map(x => x.tally)).not.toEqual(expect.arrayContaining(['ethnicity']));
    expect(t.map(x => x.tally)).not.toEqual(expect.arrayContaining(['immigrationStatus']));
    expect(t.map(x => x.tally)).not.toEqual(expect.arrayContaining(['publicFunds']));
  });

  test('the two feedback answers are counted on their own, not with the rest (review of #127)', () => {
    expect(talliesFor(full()).map(x => x.tally)).not.toEqual(expect.arrayContaining(['helpful']));
    expect(feedbackTallies(full())).toEqual([
      { tally: 'helpful', values: { helpful: 'Partly' } },
      { tally: 'contactIntent', values: { contactIntent: 'Maybe' } },
    ]);
    const s = full();
    delete s.helpful;
    delete s.contactIntent;
    expect(feedbackTallies(s).map(x => x.values)).toEqual([{ helpful: NOT_STATED }, { contactIntent: NOT_STATED }]);
  });
});

describe('council areas', () => {
  test('the seven councils, matched however the name comes', () => {
    expect(areaOf('City of Wolverhampton')).toBe('Wolverhampton');
    expect(areaOf('birmingham')).toBe('Birmingham');
    expect(areaOf(' Walsall ')).toBe('Walsall');
  });
  test('everywhere else is Elsewhere, and no other place name is kept', () => {
    expect(areaOf('Leeds')).toBe(ELSEWHERE);
    expect(areaOf('Other')).toBe(ELSEWHERE);
    expect(areaOf('Walsall and somewhere typed')).toBe(ELSEWHERE);
    expect(areaOf(null)).toBe(AREA_NOT_KNOWN);
  });
});

describe('outcome by fixed rules', () => {
  test.each([
    [{}, 'results'],
    [{ terminalOutcome: 'NO_SUITABLE_PATHWAY' }, 'no_suitable_local_option'],
    [{ terminalOutcome: 'LOCAL_RESULTS_UNAVAILABLE' }, 'local_results_unavailable'],
    [{ localAuthority: 'Other' }, 'outside_area'],
    [{ safeguardingType: 'FIRE_FLOOD' }, 'safety_or_crisis_exit'],
  ] as [Partial<CountableSession>, string][])('%j is %s', (p, expected) => {
    expect(outcomeOf(full(p))).toBe(expected);
  });
});

// Each question's handler, driven through every option: every value it can
// store must be on its list. If a question changes (VA #128, the census
// groups), this fails until the list is brought into line.
describe('each list matches what its question stores', () => {
  const cases: [SessionState['currentGate'], keyof SessionState, Dimension, Partial<SessionState>][] = [
    ['B2_WHO_FOR', 'userType', 'userType', {}],
    ['B5_PROFILE_AGE', 'ageCategory', 'age', { supportNeed: 'Emergency Housing' }],
    ['C3Q3_AGE', 'detailedAge', 'age', { localAuthority: 'Walsall' }],
    ['ACCESS_LOCATION_ASK', 'accessLocation', 'accessLocation', {}],
    ['RETURN_USER_FOLLOWUP', 'returnOutcome', 'returnOutcome', {}],
    ['C3Q1_IMMIGRATION_STATUS', 'immigrationStatus', 'immigrationStatus', {}],
    ['C3Q1B_PUBLIC_FUNDS_FOLLOWUP', 'publicFunds', 'publicFunds', {}],
    ['B5_PROFILE_GENDER', 'gender', 'gender', {}],
    ['C3Q4_GENDER', 'detailedGender', 'gender', {}],
    ['C3Q6_ETHNICITY', 'ethnicity', 'ethnicity', {}],
  ];
  test.each(cases)('%s', (gate, field, dim, p) => {
    const options = getPhrase(gate, false)?.options ?? [];
    expect(options.length).toBeGreaterThan(0);
    let seen = 0;
    for (let choice = 1; choice <= options.length; choice++) {
      const r = processInput(at(gate, p), String(choice));
      const stored = (r.stateUpdates as Record<string, string | number | boolean | null | undefined>)[field];
      if (stored === null || stored === undefined) continue;
      seen++;
      expect(ALLOWED[dim] as readonly string[]).toContain(String(stored));
    }
    // The question really was answered, not skipped.
    expect(seen).toBeGreaterThan(1);
  });
});
