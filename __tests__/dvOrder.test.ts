/**
 * One order for every domestic abuse screen (Managing Director, 30 November 2026):
 * 999 and the opening; local domestic abuse services, each with who it is for and
 * when it is open; the national lines; the forced marriage or FGM line; the
 * council's Housing Options; Children's Services where there are children; Shelter;
 * the Safety route's local section; how to leave quickly; and, on the gendered
 * exits, their closing 999 line too, which stays last. All sessions are made up.
 */

import { createSession, processInput } from '../lib/stateMachine';
import { crisisQuestionFallback, genderedDVText } from '../lib/handlers/crisis';
import { QUICK_EXIT_NOTE, phrasebank } from '../lib/phrasebank';
import type { GateType, SessionState } from '../lib/types';
import { dvExitFirstShown } from '../test-utils/dvExit';

const at = (gate: GateType, extra: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('test'), currentGate: gate, localAuthority: 'Coventry', ...extra });
const route = { v4Option: 'safety', supportNeed: 'V4:safety', safetyHarm: 'DOMESTIC_ABUSE' } as Partial<SessionState>;

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

/** Each marker is present, and each comes after the one before it. */
function expectInOrder(text: string, markers: string[]): void {
  let from = -1;
  for (const m of markers) {
    const i = text.indexOf(m, from + 1);
    if (i < 0) throw new Error(`"${m}" missing, or not after "${markers[markers.indexOf(m) - 1]}"`);
    from = i;
  }
}

const LOCAL = 'LOCAL DOMESTIC ABUSE SUPPORT';
const HOUSING = 'HOUSING OPTIONS\n';
const FAMILY_CS = "CHILDREN'S SERVICES\n";
const SHELTER = 'HOUSING ADVICE\nShelter';

describe('Gender given: the gendered exits in the one order', () => {
  test.each([
    ['Female', 'National Domestic Abuse Helpline\nFor women\n0808 2000 247 (24/7'],
    ['Male', 'ManKind Initiative\nFor men\n0808 800 1170 (Monday to Friday'],
    ['Non-binary or other', 'Galop\nFor LGBTQ+ people aged 18 and over'],
  ])('%s, children Yes: local, matched line, Housing Options, Children\'s Services, Shelter, quick exit, 999 last', (dvGender, line) => {
    const r = processInput(at('DV_CHILDREN_ASK', { dvGender }), '1');
    expectInOrder(r.text, [LOCAL, 'Open to everyone', 'DOMESTIC ABUSE SUPPORT\n', line, HOUSING, FAMILY_CS, SHELTER, QUICK_EXIT_NOTE]);
    expect(r.text.startsWith("If you're in immediate danger, call 999.\n\n")).toBe(true);
    expect(r.text.trim()).toMatch(/call 999\.$/);
    expect(r.text.match(/call 999/g)).toHaveLength(2);
  });

  test("Who each local service is for: a man sees that Valley House is for anyone aged 16 and over", () => {
    const r = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender: 'Male' }));
    expect(r.text).toContain('Valley House\nFor anyone aged 16 and over');
    expect(r.text).toContain('Coventry Haven: Safe to Talk Helpline\nOpen to everyone');
    expect(r.text).not.toContain(FAMILY_CS);
  });

  test('Supporter and professional wording keep their sign-off before the quick exit and 999', () => {
    const s = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender: 'Female', isSupporter: true, userType: 'SUPPORTER' }));
    expect(s.text.startsWith("If they're in immediate danger, call 999.")).toBe(true);
    expectInOrder(s.text, [LOCAL, SHELTER, "You don't have to work this out on your own.", QUICK_EXIT_NOTE, "If they're in immediate danger, call 999."]);
    const p = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender: 'Female', userType: 'PROFESSIONAL' }));
    expectInOrder(p.text, [LOCAL, SHELTER, "You'll know your next steps from here.", QUICK_EXIT_NOTE, 'call 999.']);
  });

  test('Every gendered entry in the phrasebank has the shape the order needs', () => {
    const keys = Object.keys(phrasebank).filter(k => /^DV_(FEMALE|MALE|LGBTQ)_CHILDREN_(YES|NO)/.test(k));
    expect(keys).toHaveLength(18);
    for (const k of keys) {
      expect(genderedDVText(phrasebank[k].text, 'X', at('DV_CHILDREN_ASK'), {})).not.toBe('');
    }
  });

  test('From the Safety route: forced marriage after the national line, the local section after Shelter', () => {
    const r = processInput(at('DV_CHILDREN_ASK', { ...route, dvGender: 'Female', safetyHarmDetail: 'FORCED_MARRIAGE' }), '1');
    expectInOrder(r.text, [LOCAL, 'DOMESTIC ABUSE SUPPORT\n', 'FORCED MARRIAGE', HOUSING, FAMILY_CS, SHELTER, QUICK_EXIT_NOTE, 'call 999.']);
  });
});

describe('Gender not given: the general exit in the one order', () => {
  test('Prefer not to say, children Yes', () => {
    const r = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Prefer not to say' }), '1');
    expect(r.text.startsWith("If you're in immediate danger, call 999.")).toBe(true);
    expectInOrder(r.text, [LOCAL, 'NATIONAL DOMESTIC ABUSE LINES', 'National Domestic Abuse Helpline', 'ManKind', 'Galop', HOUSING, FAMILY_CS, SHELTER, QUICK_EXIT_NOTE]);
  });

  test('From the Safety route: Housing Options and Children\'s Services above the local section', () => {
    const r = processInput(at('DV_CHILDREN_ASK', { ...route, dvGender: 'Prefer not to say' }), '1');
    const local = r.text.lastIndexOf('\n\n', r.text.indexOf(QUICK_EXIT_NOTE) - 3);
    expect(r.text.indexOf(HOUSING)).toBeLessThan(r.text.indexOf(SHELTER));
    expect(r.text.indexOf(FAMILY_CS)).toBeLessThan(r.text.indexOf(SHELTER));
    expect(r.text.indexOf(SHELTER)).toBeLessThan(local + 1);
  });

  test('A second unclear answer to the gender question: the general exit with Housing Options', () => {
    const r = crisisQuestionFallback(at('DV_GENDER_ASK'));
    expectInOrder(r.text, [LOCAL, 'NATIONAL DOMESTIC ABUSE LINES', HOUSING, SHELTER, QUICK_EXIT_NOTE]);
  });
});

describe('"No, show me help now" on the Safety route: the one order', () => {
  // Option 1: someone close is hurting, threatening or controlling me. Option 2: forced marriage.
  const helpNow = (option = '1') => {
    let s = at('SAFETY_TYPE_OF_HARM', { v4Option: 'safety', supportNeed: 'V4:safety' });
    const r = processInput(s, option);
    s = { ...s, ...r.stateUpdates } as SessionState;
    return processInput(s, '2');
  };

  test('999, local with who it is for, national, Housing Options, Shelter, local section, quick exit', () => {
    const r = helpNow();
    expect(r.text).toMatch(/^If you('re| are) in immediate danger, call 999/);
    expectInOrder(r.text, [LOCAL, 'Valley House\nFor anyone aged 16 and over', 'NATIONAL DOMESTIC ABUSE LINES', HOUSING, SHELTER, QUICK_EXIT_NOTE]);
    expect(r.text).toContain('Coventry');
  });

  test('Forced marriage: its line after the national lines, before Housing Options', () => {
    const r = helpNow('2');
    expectInOrder(r.text, [LOCAL, 'NATIONAL DOMESTIC ABUSE LINES', 'FORCED MARRIAGE', HOUSING, SHELTER, QUICK_EXIT_NOTE]);
  });

  test("Children are not asked about here, so no family Children's Services above Shelter", () => {
    const r = helpNow();
    const cs = r.text.indexOf(FAMILY_CS);
    expect(cs < 0 || cs > r.text.indexOf(SHELTER)).toBe(true);
  });
});
