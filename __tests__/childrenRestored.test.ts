/**
 * Children: outputs restored from the original phrasebank (CHAR_VA_Phrasebank_v7.md,
 * v7.1), Managing Director, 26 November 2026. All sessions are made up.
 */

import { createSession, processInput } from '../lib/stateMachine';
import { crisisQuestionFallback } from '../lib/handlers/crisis';
import type { GateType, SessionState } from '../lib/types';
import { dvExitFirstShown } from '../test-utils/dvExit';
import { parseServiceContent } from '../components/ChatWidget';

const at = (gate: GateType, extra: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('test'), currentGate: gate, ...extra });

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

describe("Domestic abuse: a Yes to children adds the council's Children's Services", () => {
  test.each(['Female', 'Male', 'Non-binary or other', 'Prefer not to say'])('%s: Yes adds it, No does not', (dvGender) => {
    const yes = processInput(at('DV_CHILDREN_ASK', { dvGender, localAuthority: 'Walsall' }), '1');
    const no = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender, localAuthority: 'Walsall' }));
    expect(yes.text).toContain("CHILDREN'S SERVICES\nWalsall Children's Services");
    expect(no.text).not.toContain("CHILDREN'S SERVICES");
  });

  test("area not known yet (crisis question first): how to find Children's Services", () => {
    const yes = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Female' }), '1');
    expect(yes.text).toContain("Ask your local council for Children's Services\nhttps://www.gov.uk/find-local-council");
  });

  test("Children's Services sits before the exit's closing 999 line", () => {
    const yes = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Female', localAuthority: 'Walsall' }), '1');
    // The closing 999 line: the exit also opens with one (Managing Director, 30 November 2026).
    expect(yes.text.indexOf("CHILDREN'S SERVICES")).toBeLessThan(yes.text.lastIndexOf("If you're in immediate danger, call 999"));
  });
});

describe('Prevention with children', () => {
  const base = { localAuthority: 'Walsall', preventionChildren: 'Yes', preventionReason: 'Rent arrears' } as Partial<SessionState>;

  test('urgent: the fuller escalation, the council contact, and the conversation carries on', () => {
    const r = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', { ...base, preventionUrgency: 'Now/soon' }), '2');
    expect(r.text).toContain('You may want to tell them:');
    expect(r.text).toContain('Walsall Housing Options');
    expect(r.sessionEnded).toBeFalsy();
    expect(r.stateUpdates.currentGate).toBe('TERMINAL_ADDITIONAL_NEEDS');
    expect(r.options?.length).toBeGreaterThan(0);
  });

  test('urgent, supporter: their version', () => {
    const r = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', { ...base, preventionUrgency: 'Now/soon', isSupporter: true }), '2');
    expect(r.text).toContain('They may want to tell the council:');
  });

  test('not urgent: the family advice before the results, with Family Fund described correctly', () => {
    const r = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', { ...base, preventionUrgency: 'Not urgent' }), '2');
    expect(r.text.startsWith('Because you have children')).toBe(true);
    expect(r.text).toContain('raising a disabled or seriously ill child');
  });

  test('no children: no family advice', () => {
    const r = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', { ...base, preventionChildren: 'No', preventionUrgency: 'Not urgent' }), '2');
    expect(r.text).not.toContain('Because you have children');
  });

  test("child safety concern: the council's Children's Services", () => {
    const r = processInput(at('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', { localAuthority: 'Walsall' }), '4');
    expect(r.text).toContain("CHILDREN'S SERVICES\nWalsall Children's Services");
    expect(r.text).toContain('NSPCC');
  });
});

describe('Review fixes, 26 November', () => {
  test("child safety concern: Children's Services comes first, before NSPCC and the 999 line", () => {
    const r = processInput(at('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', { localAuthority: 'Walsall' }), '4');
    const cs = r.text.indexOf("CHILDREN'S SERVICES");
    expect(cs).toBeGreaterThan(0);
    expect(cs).toBeLessThan(r.text.indexOf('NSPCC'));
    expect(cs).toBeLessThan(r.text.indexOf('999'));
  });

  test("the follow-up's other answers still get the family ending (urgent, with children)", () => {
    const r = processInput(at('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', {
      localAuthority: 'Sandwell', preventionChildren: 'Yes', preventionUrgency: 'Now/soon', preventionReason: 'Rent arrears',
    }), '5');
    expect(r.text).toContain('You may want to tell them:');
    expect(r.text).toContain('Sandwell');
  });

  test("the follow-up's other answers still get the family advice (not urgent, with children)", () => {
    const r = processInput(at('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', {
      localAuthority: 'Sandwell', preventionChildren: 'Yes', preventionUrgency: 'Not urgent', preventionReason: 'Rent arrears',
    }), '3');
    expect(r.text.startsWith('Because you have children')).toBe(true);
  });

  test('council contacts keep their menu option, hours and notes', () => {
    const wolves = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', {
      localAuthority: 'Wolverhampton', preventionChildren: 'Yes', preventionUrgency: 'Now/soon', preventionReason: 'Rent arrears',
    }), '2');
    expect(wolves.text).toContain('01902 556789, option 2 (Mon-Fri 9am-5pm)');
    const brum = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', {
      localAuthority: 'Birmingham', preventionChildren: 'Yes', preventionUrgency: 'Now/soon', preventionReason: 'Rent arrears',
    }), '2');
    expect(brum.text).toContain('Out of hours: 0121 303 2296 (18+ only. Under 18: 0121 675 4806)');
  });

  test("Walsall Children's Services is shown without a menu option (decision of 26 November)", () => {
    const r = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Female', localAuthority: 'Walsall' }), '1');
    expect(r.text).toContain('0300 555 2866');
    expect(r.text).not.toContain('0300 555 2866, option 2');
  });

  test("supporters are told about their council, not 'your council'", () => {
    const urgent = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', {
      localAuthority: 'Walsall', preventionChildren: 'Yes', preventionUrgency: 'Now/soon', preventionReason: 'Rent arrears', isSupporter: true,
    }), '2');
    expect(urgent.text).toContain("THE COUNCIL'S HOUSING OPTIONS TEAM");
    expect(urgent.text).not.toContain("YOUR COUNCIL'S");
    const dv = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Female', isSupporter: true, userType: 'SUPPORTER' }), '1');
    expect(dv.text).toContain("Ask their local council for Children's Services");
  });

  test('supporters get their own family advice', () => {
    const r = processInput(at('B7D_4_PREVENTION_SAFEGUARDING_SIGNALS', {
      localAuthority: 'Walsall', preventionChildren: 'Yes', preventionUrgency: 'Not urgent', preventionReason: 'Rent arrears', isSupporter: true,
    }), '2');
    expect(r.text.startsWith('Because they have children')).toBe(true);
  });

  test('the supporter version of the domestic abuse children question asks about children only', () => {
    const r = processInput(at('DV_GENDER_ASK', { isSupporter: true, userType: 'SUPPORTER' }), '1');
    expect(r.text).toContain('Do they have dependent children?');
    expect(r.text).not.toMatch(/pregnant/i);
  });

  test.each([['Female', '1'], ['Male', '2'], ['Non-binary or other', '1'], ['Prefer not to say', '2']])(
    "every domestic abuse exit gives the council's Housing Options (%s, answer %s)", (dvGender, answer) => {
      const r = (answer === '2' ? dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender, localAuthority: 'Coventry' })) : processInput(at('DV_CHILDREN_ASK', { dvGender, localAuthority: 'Coventry' }), answer));
      expect(r.text).toContain('HOUSING OPTIONS');
      expect(r.text).toContain('024 7683 4025');
    });
});

describe('Second review fixes, 26 November', () => {
  test.each([
    [{ isSupporter: true, userType: 'SUPPORTER' }, "You don't have to work this out on your own."],
    [{ isSupporter: true, userType: 'PROFESSIONAL' }, "You'll know your next steps from here."],
  ])('supporter and professional exits keep the sign-off after the council contacts', (who, signOff) => {
    const r = processInput(at('DV_CHILDREN_ASK', { dvGender: 'Female', localAuthority: 'Walsall', ...who } as Partial<SessionState>), '1');
    expect(r.text.indexOf("CHILDREN'S SERVICES")).toBeLessThan(r.text.indexOf(signOff));
    expect(r.text.indexOf('HOUSING OPTIONS')).toBeLessThan(r.text.indexOf(signOff));
  });

  test('a second unclear answer at the gender question still gives Housing Options', () => {
    const r = crisisQuestionFallback(at('DV_GENDER_ASK', { localAuthority: 'Coventry' }));
    expect(r.text).toContain('HOUSING OPTIONS');
    expect(r.text).toContain('024 7683 4025');
  });

  test("with no council known, supporters are pointed to 'their' local council", () => {
    const r = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender: 'Male', isSupporter: true, userType: 'SUPPORTER' }));
    expect(r.text).toContain("Their local council's housing team");
    expect(r.text).not.toContain('Find your local council');
  });

  test("a contact's note is shown (Solihull)", () => {
    const r = dvExitFirstShown(at('DV_CHILDREN_ASK', { dvGender: 'Female', localAuthority: 'Solihull' }));
    expect(r.text).toContain('Automatically transfers to out-of-hours service');
  });
});

describe('The contacts first, then the children offer (technical lead\'s review of #105, 2 December 2026)', () => {
  const female = () => processInput(at('DV_GENDER_ASK', { localAuthority: 'Walsall' }), '1');

  test('the gender answer gives the contacts straight away, with the offer after them', () => {
    const r = female();
    expect(r.text).toContain('0808 2000 247');
    expect(r.text).toContain('HOUSING OPTIONS');
    expect(r.text).not.toContain("CHILDREN'S SERVICES");
    const offer = r.text.indexOf("Do you have dependent children? If you do, I can add your council's Children's Services.");
    expect(offer).toBeGreaterThan(r.text.indexOf('0808 2000 247'));
    expect(r.options).toEqual(['Yes', 'No']);
    expect(r.stateUpdates.currentGate).toBe('DV_CHILDREN_ASK');
    expect(r.stateUpdates.safeguardingTriggered).toBe(true);
  });

  test('the offer sits before how to leave quickly, and the closing 999 line stays last', () => {
    const r = processInput(at('DV_GENDER_ASK', { isSupporter: true, userType: 'SUPPORTER' }), '2');
    const offer = r.text.indexOf("Do they have dependent children? If they do, I can add their council's Children's Services.");
    expect(offer).toBeGreaterThan(-1);
    expect(offer).toBeLessThan(r.text.indexOf('Need to leave quickly?'));
    expect(/call 999\.?$/.test(r.text.trim().split('\n').pop() ?? '')).toBe(true);
  });

  test('Yes gives the screen again with Children\'s Services added; No closes', () => {
    const s = { ...at('DV_GENDER_ASK', { localAuthority: 'Walsall' }), ...female().stateUpdates } as SessionState;
    const yes = processInput(s, '1');
    expect(yes.text).toContain("CHILDREN'S SERVICES");
    expect(yes.sessionEnded).toBe(true);
    const no = processInput(s, '2');
    expect(no.text).toBe('Take care of yourself. You can come back anytime if you need more help.');
    expect(no.sessionEnded).toBe(true);
  });

  test('with the area not known yet, each council card has a short name and its link below', () => {
    const s = { ...at('DV_GENDER_ASK'), ...processInput(at('DV_GENDER_ASK'), '1').stateUpdates } as SessionState;
    const cards = parseServiceContent(processInput(s, '1').text).services;
    const ho = cards.find(c => c.category === 'HOUSING OPTIONS');
    const cs = cards.find(c => c.category === "CHILDREN'S SERVICES");
    expect(ho?.name).toBe("Your local council's housing team");
    expect(ho?.website).toBe('https://www.gov.uk/find-local-council');
    expect(cs?.name).toBe("Ask your local council for Children's Services");
    expect(cs?.website).toBe('https://www.gov.uk/find-local-council');
  });
});
