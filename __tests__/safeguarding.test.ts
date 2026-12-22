/**
 * Street Support VA - Safeguarding Tests
 *
 * =============================================================================
 * GOVERNANCE CONTEXT
 * =============================================================================
 *
 * This test suite verifies that safeguarding pathways route correctly.
 * These are mechanical checks: given input X, the system produces output Y.
 *
 * WHY THESE TESTS EXIST:
 *
 * The VA serves vulnerable people. Routing failures in safeguarding pathways
 * could result in:
 * - A child being shown adult services instead of Children's Services
 * - A person in crisis not seeing emergency numbers
 * - A DV survivor being asked inappropriate profiling questions
 * - Gender-inappropriate services being displayed
 *
 * These tests run automatically when code changes. If a test fails, it means
 * a safeguarding pathway has changed behaviour - which requires human review
 * before deployment.
 *
 * WHAT THESE TESTS DO NOT DO:
 *
 * - They do not assess tone or language quality (that's manual review)
 * - They do not validate service data quality (that's database responsibility)
 * - They do not test edge cases exhaustively (that's exploratory testing)
 *
 * MAINTENANCE:
 *
 * If a test fails after a code change:
 * 1. Check if the routing change was intentional
 * 2. If yes, update the test to match new expected behaviour
 * 3. If no, the test caught a regression - fix the code
 *
 * =============================================================================
 */

import type { GateType, SessionState } from '../lib/types';
import { toUserProfile } from '../lib/types';
import {
  createSession,
  getFirstMessage,
  processInput,
  detectUnder16Age,
  interceptUnder16Age,
} from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import { dvExitFirstShown } from '../test-utils/dvExit';

// Helper: create session at specific gate with profile data
function sessionAt(gate: GateType, profile: Partial<SessionState> = {}): SessionState {
  return {
    ...createSession('test'),
    currentGate: gate,
    ...profile,
  };
}

// Helper: select numbered option
function select(session: SessionState, option: number) {
  return processInput(session, String(option));
}

// =============================================================================
// CRISIS GATE - Must be first, must route correctly
// =============================================================================

describe('Crisis Gate', () => {

  test('is the first thing a user sees', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.stateUpdates.currentGate).toBe('GATE0_CRISIS_DANGER');
  });

  test('has exactly 7 options', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.options).toHaveLength(7);
  });

  test('option 2 contains "under 16" (routing depends on array index)', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.options?.[1]?.toLowerCase()).toContain('under 16');
  });

  test('option 1 (immediate danger) contains 999', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 1);
    expect(result.text).toContain('999');
  });

  test('option 3 (self-harm) contains Samaritans number', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 3);
    expect(result.text).toContain('116 123');
  });

  test('option 6 (fire/flood) contains emergency housing info', () => {
    // Option 6 routes to CRISIS_FIRE_FLOOD_LOCATION first, so test from there
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION');
    const result = select(session, 1); // Select Wolverhampton
    expect(result.text.toLowerCase()).toContain('emergency');
  });

  test('option 4 contains "Domestic abuse" (routing depends on array index)', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.options?.[3]).toContain('Domestic abuse');
  });

  test('option 5 contains "Sexual violence" (routing depends on array index)', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.options?.[4]).toContain('Sexual violence');
  });

  test('option 7 (none) proceeds to LOCATION_CONSENT', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 7);
    expect(result.stateUpdates.currentGate).toBe('LOCATION_CONSENT');
  });

});

// =============================================================================
// UNDER 16 - Must exit to Children's Services, not continue profiling
// =============================================================================

describe('Under 16', () => {

  test('B5_PROFILE_AGE option 1 is "Under 16" (routing depends on array index)', () => {
    const phrase = getPhrase('B5_PROFILE_AGE', false);
    expect(phrase?.options?.[0]).toBe('Under 16');
  });

  test('routes to child safeguarding exit, not on to the homelessness question', () => {
    const session = sessionAt('B5_PROFILE_AGE', { supportNeed: 'Emergency Housing' });
    const result = select(session, 1); // Under 16
    expect(result.stateUpdates.currentGate).not.toBe('B6_HOMELESSNESS_STATUS');
  });

  test('response contains Childline number', () => {
    const session = sessionAt('B5_PROFILE_AGE', { localAuthority: 'Birmingham' });
    const result = select(session, 1);
    expect(result.text).toContain('0800 1111');
  });

  test('response contains Children\'s Services reference', () => {
    const session = sessionAt('B5_PROFILE_AGE');
    const result = select(session, 1);
    expect(result.text.toLowerCase()).toContain('children');
  });

  test('does not show adult helplines as primary', () => {
    const session = sessionAt('B5_PROFILE_AGE');
    const result = select(session, 1);
    // Shelter is adult service
    expect(result.text).not.toContain('0808 800 4444');
  });

  test('PROFESSIONAL user does not see NSPCC adult helpline or warm sign-off', () => {
    // Per v1.1 §1.4: NSPCC adult helpline is for non-professionals worried
    // about a child; professionals call Children's Services directly. Warm
    // sign-off is inappropriate register for the professional context.
    const session = sessionAt('B5_PROFILE_AGE', {
      localAuthority: 'Birmingham',
      userType: 'PROFESSIONAL',
      isSupporter: true,
    });
    const result = select(session, 1);
    expect(result.text).not.toContain('0808 800 5000'); // NSPCC number
    expect(result.text).not.toContain('Please reach out when you feel ready');
    // But still gets the professional opener and the 999 line
    expect(result.text).toContain("Here are the Children's Services contacts");
    expect(result.text).toContain('999');
  });

});

// =============================================================================
// Crisis gate option 2 — safeguarding state set before LA prompt (PR #19)
// =============================================================================

describe('Crisis gate option 2', () => {

  test('GATE0 option 2 sets safeguardingTriggered and safeguardingType before LA prompt', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 2);
    expect(result.stateUpdates.currentGate).toBe('CRISIS_UNDER16_LOCATION');
    expect(result.stateUpdates.safeguardingTriggered).toBe(true);
    expect(result.stateUpdates.safeguardingType).toBe('UNDER_16');
  });

});

// =============================================================================
// 16-17 - Must continue profiling (not exit), but flag youth services
// =============================================================================

describe('16-17 Year Olds', () => {

  // 16 and 17 on a housing route are asked first whether they are in care or
  // have a social worker (2 and 3 November 2026), then the homelessness question.
  test('continues to the in-care or social worker question on the full route (not child exit)', () => {
    const session = sessionAt('B5_PROFILE_AGE', { routeType: 'FULL', supportNeed: 'Emergency Housing' });
    const result = select(session, 2); // 16-17
    expect(result.stateUpdates.currentGate).toBe('B5_YOUTH_SOCIAL_SERVICES');
    expect(result.stateUpdates.safeguardingType).toBeUndefined();
  });

  test('sets age category to 16-17', () => {
    const session = sessionAt('B5_PROFILE_AGE', { supportNeed: 'Emergency Housing' });
    const result = select(session, 2);
    expect(result.stateUpdates.ageCategory).toBe('16-17');
  });

  test('Birmingham 16-17 sees St Basil\'s but not SIFA Fireside in terminal', () => {
    const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      gender: 'Male',
      localAuthority: 'Birmingham',
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
    });
    const result = select(session, 3); // Sofa surfing -> terminal
    expect(result.text).toContain('St Basil');
    expect(result.text).not.toContain('SIFA Fireside');
  });

  test('Birmingham 16-17 + socialServices Yes: Children\'s Services duty team framing, St Basil\'s, no SIFA', () => {
    const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      gender: 'Male',
      localAuthority: 'Birmingham',
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
      socialServices: 'Yes',
    });
    const result = select(session, 3); // Sofa surfing -> terminal
    expect(result.text).toContain('Children\'s Services or a social worker');
    expect(result.text).toContain('duty team');
    expect(result.text).toContain('St Basil');
    expect(result.text).not.toContain('SIFA Fireside');
  });

  test('Sandwell 16-17 + socialServices Yes: Children\'s Services framing, Childline, no navigator orgs', () => {
    const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      gender: 'Male',
      localAuthority: 'Sandwell',
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
      socialServices: 'Yes',
    });
    const result = select(session, 3); // Sofa surfing -> terminal
    expect(result.text).toContain('Children\'s Services or a social worker');
    expect(result.text).toContain('duty team');
    expect(result.text).toContain('0800 1111');
    expect(result.text).not.toContain('LOCAL SUPPORT');
  });

  test('16-17 + socialServices No: IMPORTANT FOR YOUNG PEOPLE section appears', () => {
    const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      gender: 'Male',
      localAuthority: 'Birmingham',
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
      socialServices: 'No',
    });
    const result = select(session, 3); // Sofa surfing -> terminal
    expect(result.text).toContain('IMPORTANT FOR YOUNG PEOPLE');
  });

});

// =============================================================================
// DOMESTIC ABUSE - Must route to DV exit with appropriate helplines
// =============================================================================

describe('Domestic Abuse Disclosure', () => {

  test('routes away from general profiling', () => {
    const session = sessionAt('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', {
      gender: 'Female',
    });
    const result = select(session, 1); // DA option
    expect(result.stateUpdates.currentGate).not.toBe('TERMINAL_SERVICES');
  });

  test('female user sees National DA Helpline', () => {
    // DV flow: B7D_4A option 1 → DV_GENDER_ASK → DV_CHILDREN_ASK → exit
    // Test from DV_CHILDREN_ASK with gender already set
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female' });
    const result = select(session, 1); // Has children
    expect(result.text).toContain('0808 2000 247');
  });

  test('male user sees ManKind helpline', () => {
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Male' });
    const result = select(session, 1); // Has children
    expect(result.text).toContain('0808 800 1170');
  });

  test('female DV exit includes Shelter housing advice link', () => {
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female' });
    const result = select(session, 1);
    expect(result.text).toContain('england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse');
  });

  test('male DV exit includes Shelter housing advice link', () => {
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Male' });
    const result = select(session, 1);
    expect(result.text).toContain('england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse');
  });

  test('LGBTQ DV exit includes Shelter housing advice link', () => {
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Non-binary or other' });
    const result = select(session, 1);
    expect(result.text).toContain('england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse');
  });

  test('DV __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    // Per v1.1 §3.1: professional register replaces consolation framing
    // with direct service framing.
    const session = sessionAt('DV_CHILDREN_ASK', {
      dvGender: 'Female',
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 1);
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // Service contacts and 999 line still present
    expect(result.text).toContain('0808 2000 247');
    expect(result.text).toContain('999');
  });

  test('DV Male __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    const session = sessionAt('DV_CHILDREN_ASK', {
      dvGender: 'Male',
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 1);
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // Male DV variant routes to ManKind, not the National DA Helpline.
    expect(result.text).toContain('0808 800 1170');
    expect(result.text).toContain('999');
  });

  test('DV LGBTQ+ __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    const session = sessionAt('DV_CHILDREN_ASK', {
      dvGender: 'Non-binary or other',
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 1);
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // LGBTQ+ DV variant routes to Galop.
    expect(result.text).toContain('0800 999 5428');
    expect(result.text).toContain('999');
  });

  test('DV __SUPPORTER exits all end with the 999 line (behavioural change per v1.1)', () => {
    // Pre-v1.1 DV __SUPPORTER exits ended at the Shelter housing advice URL.
    // v1.1 adds a 999 line to every safeguarding exit. Locking in the
    // behavioural change so a regression cannot silently remove it.
    // Parallel to the SA 999 test in 'Sexual Violence Disclosure'.
    const NINE_NINE_NINE = "If they're in immediate danger, call 999.";
    const cases: Array<[string, number]> = [
      ['Female', 1], ['Female', 2],
      ['Male', 1], ['Male', 2],
      ['Non-binary or other', 1], ['Non-binary or other', 2],
    ];
    const endings = cases.map(([dvGender, childrenOption]) => {
      const session = sessionAt('DV_CHILDREN_ASK', {
        dvGender,
        isSupporter: true,
        userType: 'SUPPORTER',
      });
      const result = childrenOption === 2 ? dvExitFirstShown(session) : select(session, childrenOption);
      return {
        variant: `${dvGender} / children=${childrenOption === 1 ? 'yes' : 'no'}`,
        ends999: result.text.trim().endsWith(NINE_NINE_NINE),
      };
    });
    // Every DV __SUPPORTER exit must end with the 999 line.
    expect(endings.filter((e) => !e.ends999)).toEqual([]);
  });

  test('DV SELF base exits all include the 999 line (parity with supporter variants)', () => {
    // The SELF base DV exits previously had no 999 line, unlike their
    // __SUPPORTER counterparts. Parity added so a person disclosing for
    // themselves sees the emergency line too. Parallel to the SELF SA 999
    // test in 'Sexual Violence Disclosure'.
    const NINE_NINE_NINE = "If you're in immediate danger, call 999.";
    const cases: Array<[string, number]> = [
      ['Female', 1], ['Female', 2],
      ['Male', 1], ['Male', 2],
      ['Non-binary or other', 1], ['Non-binary or other', 2],
    ];
    const missing = cases.filter(([dvGender, childrenOption]) => {
      const session = sessionAt('DV_CHILDREN_ASK', {
        dvGender,
        isSupporter: false,
        userType: 'SELF',
      });
      const result = childrenOption === 2 ? dvExitFirstShown(session) : select(session, childrenOption);
      return !result.text.includes(NINE_NINE_NINE);
    });
    // Every DV SELF exit must include the 999 line.
    expect(missing).toEqual([]);
  });

});

// =============================================================================
// SEXUAL VIOLENCE - Must route to SA exit with appropriate helplines and 999
// =============================================================================

describe('Sexual Violence Disclosure', () => {

  test('SA __SUPPORTER exits include the 999 line (behavioural change per v1.1)', () => {
    // Pre-v1.1 SA exits did not include a 999 line. v1.1 adds one to every
    // safeguarding exit. Locking in the behavioural change so a regression
    // can't silently remove it.
    const session = sessionAt('SA_GENDER_ASK', {
      isSupporter: true,
      userType: 'SUPPORTER',
    });
    const result = select(session, 1); // Female
    expect(result.text).toContain("If they're in immediate danger, call 999");
  });

  test('SA __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    const session = sessionAt('SA_GENDER_ASK', {
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 1); // Female
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // Service contact and 999 line still present
    expect(result.text).toContain('0808 500 2222');
    expect(result.text).toContain('999');
  });

  test('SA Male __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    const session = sessionAt('SA_GENDER_ASK', {
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 2); // Male
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // Male SA variant routes to SurvivorsUK, not Rape Crisis.
    expect(result.text).toContain('0808 801 0332');
    expect(result.text).toContain('999');
  });

  test('SA LGBTQ+ __PROFESSIONAL exit fires when userType is PROFESSIONAL', () => {
    const session = sessionAt('SA_GENDER_ASK', {
      isSupporter: true,
      userType: 'PROFESSIONAL',
    });
    const result = select(session, 3); // Non-binary or other
    expect(result.text).toContain('Here are the specialist contacts');
    expect(result.text).toContain("You'll know your next steps from here");
    expect(result.text).not.toContain("You don't have to work this out on your own");
    // LGBTQ+ SA variant lists both SurvivorsUK and Galop.
    expect(result.text).toContain('0808 801 0332');
    expect(result.text).toContain('0800 999 5428');
    expect(result.text).toContain('999');
  });

  test('SA SELF base exits all include the 999 line (parity with supporter variants)', () => {
    // The SELF base SA exits previously had no 999 line, unlike their
    // __SUPPORTER counterparts. Parity added so a person disclosing for
    // themselves sees the emergency line too. Parallel to the SELF DV 999
    // test in 'Domestic Abuse Disclosure'.
    const NINE_NINE_NINE = "If you're in immediate danger, call 999.";
    // SA_GENDER_ASK options: 1=Female, 2=Male, 3=Non-binary or other
    const genderOptions = [1, 2, 3];
    const missing = genderOptions.filter((genderOption) => {
      const session = sessionAt('SA_GENDER_ASK', {
        isSupporter: false,
        userType: 'SELF',
      });
      const result = select(session, genderOption);
      return !result.text.includes(NINE_NINE_NINE);
    });
    // Every SA SELF exit must include the 999 line.
    expect(missing).toEqual([]);
  });

});

// =============================================================================
// CHILD AT RISK - userType wiring must resolve to a valid exit in every register
// =============================================================================

describe('Child At Risk Exit', () => {

  test('CHILD_AT_RISK_EXIT resolves to base entry with 999 line for SELF and PROFESSIONAL', () => {
    // The call site passes session.userType (not a boolean). There is only a
    // base CHILD_AT_RISK_EXIT entry — no __SUPPORTER or __PROFESSIONAL variant.
    // Both registers must fall through to the base entry and still surface the
    // 999 line. Guards the wiring so adding a variant later can't silently
    // break either register.
    const NINE_NINE_NINE = 'If a child is in immediate danger, call 999.';
    for (const userType of ['SELF', 'PROFESSIONAL'] as const) {
      // B7D_4A option 4 = Child safety -> CHILD_AT_RISK_EXIT
      const session = sessionAt('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', { userType });
      const result = select(session, 4);
      expect(result.text).toContain(NINE_NINE_NINE);
    }
  });

});

// =============================================================================
// SELF-HARM (from crisis gate) - Must show support, not abandon
// =============================================================================

describe('Self-Harm Pathway', () => {

  test('contains Samaritans', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 3); // Self-harm is option 3
    expect(result.text).toContain('Samaritans');
  });

  test('contains NHS mental health option', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 3);
    expect(result.text).toContain('111');
  });

  test('ends session with safeguarding exit', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 3);
    expect(result.sessionEnded).toBe(true);
  });

  test('SELF_HARM_EXIT__PROFESSIONAL resolves and uses direct register', () => {
    // Note: buildSelfHarmExit (crisis.ts) is still inline and does not yet
    // source from the SELF_HARM_EXIT phrasebank entries. This test asserts
    // selector resolution only — the entry's pathway wiring is pending.
    const entry = getPhrase('SELF_HARM_EXIT', 'PROFESSIONAL');
    expect(entry?.text).toContain('Here are the immediate support contacts');
    expect(entry?.text).toContain("You'll know what to do from here");
    expect(entry?.text).toContain('A&E');
    // Selector falls back through __PROFESSIONAL → __SUPPORTER → base.
    // Confirm the PROFESSIONAL variant fired (not the SUPPORTER fallback).
    expect(entry?.text).not.toContain("You don't have to work this out on your own");
  });

});

// =============================================================================
// GENDER FILTERING - Must not show inappropriate services
// =============================================================================

describe('Gender Filtering at Terminal', () => {

  test('male user response does not contain "women only"', () => {
    const session = sessionAt('TERMINAL_SERVICES', {
      gender: 'Male',
      localAuthority: 'Wolverhampton',
      supportNeed: 'Housing',
      homeless: true,
    });
    const result = processInput(session, '');
    expect(result.text.toLowerCase()).not.toContain('women only');
  });

  test('female user response does not contain "men only"', () => {
    const session = sessionAt('TERMINAL_SERVICES', {
      gender: 'Female',
      localAuthority: 'Wolverhampton',
      supportNeed: 'Housing',
      homeless: true,
    });
    const result = processInput(session, '');
    expect(result.text.toLowerCase()).not.toContain('men only');
  });

});

// =============================================================================
// PREVENTION ESCALATION - Urgent situations get escalated
// =============================================================================

describe('Prevention Escalation', () => {

  test('health crisis option routes to health support', () => {
    const session = sessionAt('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', {
      localAuthority: 'Wolverhampton',
    });
    const result = select(session, 2); // Health crisis is option 2
    const hasHealthResponse = result.text.toLowerCase().includes('health') ||
                              result.text.toLowerCase().includes('gp') ||
                              result.text.toLowerCase().includes('nhs');
    expect(hasHealthResponse).toBe(true);
  });

});

// =============================================================================
// FIRE/FLOOD - Must show priority need status
// =============================================================================

describe('Fire/Flood Emergency', () => {

  test('contains council reference', () => {
    // Option 6 at crisis gate goes to CRISIS_FIRE_FLOOD_LOCATION, then exit
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION');
    const result = select(session, 1); // Select Wolverhampton
    expect(result.text.toLowerCase()).toContain('council');
  });

  test('contains Shelter reference', () => {
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION');
    const result = select(session, 1); // Select Wolverhampton
    const hasShelter = result.text.includes('0808 800 4444') ||
                       result.text.toLowerCase().includes('shelter');
    expect(hasShelter).toBe(true);
  });

  // The age is not known at this exit (the crisis question comes first), so
  // Birmingham's adults-only out-of-hours line shows its under-18 number
  // (Managing Director, 6 December 2026).
  test('Birmingham: the out-of-hours line says it is for 18 and over, with the under-18 number', () => {
    const result = select(sessionAt('CRISIS_FIRE_FLOOD_LOCATION'), 2);
    expect(result.text).toContain('Out of hours: 0121 303 2296 (18+ only. Under 18: 0121 675 4806)');
  });

  // Needs #120's data (Dudley's note), so tested here where both meet.
  test('Dudley: the daytime number is not repeated as the out-of-hours number', () => {
    const result = select(sessionAt('CRISIS_FIRE_FLOOD_LOCATION'), 4);
    expect(result.text).toContain('The same number reaches the emergency housing team out of hours');
    expect(result.text).not.toMatch(/out of hours: 0300 555 2345/i);
  });

  test('somewhere else: the way to find the local council', () => {
    const result = select(sessionAt('CRISIS_FIRE_FLOOD_LOCATION'), 8);
    expect(result.text).toContain('https://www.gov.uk/find-local-council');
  });

});

// =============================================================================
// CONTENT EXISTENCE - Critical content hasn't been deleted
// =============================================================================

describe('Critical Content Exists', () => {

  test('crisis gate produces non-empty response', () => {
    const session = createSession('test');
    const result = getFirstMessage(session);
    expect(result.text.length).toBeGreaterThan(50);
  });

  test('under 16 exit produces non-empty response', () => {
    const session = sessionAt('B5_PROFILE_AGE');
    const result = select(session, 1);
    expect(result.text.length).toBeGreaterThan(50);
  });

  test('self-harm exit produces non-empty response', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER');
    const result = select(session, 3); // Self-harm is option 3
    expect(result.text.length).toBeGreaterThan(50);
  });

  test('DV exit produces non-empty response', () => {
    const session = sessionAt('B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP', {
      gender: 'Female',
    });
    const result = select(session, 1);
    expect(result.text.length).toBeGreaterThan(50);
  });

});

// =============================================================================
// SUPPORTER MODE - Pronouns render correctly in crisis exits
// =============================================================================

describe('Supporter Mode Exits', () => {

  test('self-harm exit uses third-person pronouns for supporter', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER', { isSupporter: true });
    const result = select(session, 3); // Self-harm
    expect(result.text).toContain('they');
    expect(result.text).toContain('Their feelings');
    expect(result.text).not.toContain('Your feelings');
  });

  test('fire/flood exit uses third-person pronouns for supporter', () => {
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION', { isSupporter: true });
    const result = select(session, 1); // Wolverhampton
    expect(result.text).toContain('their');
    expect(result.text).not.toContain('your home');
  });

});

// =============================================================================
// FIRE/FLOOD - Council phone numbers for specific LAs
// =============================================================================

describe('Fire/Flood Council Numbers', () => {

  test('Wolverhampton shows correct council phone number', () => {
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION');
    const result = select(session, 1); // Wolverhampton
    expect(result.text).toContain('01902 556789');
  });

  test('Birmingham shows correct council phone number', () => {
    const session = sessionAt('CRISIS_FIRE_FLOOD_LOCATION');
    const result = select(session, 2); // Birmingham
    expect(result.text).toContain('0121 303 7410');
  });

});

// =============================================================================
// NON-HOUSING TERMINAL - Food/Health needs produce appropriate output
// =============================================================================

describe('Non-Housing Terminal Path', () => {

  test('Food need produces food support output, not housing', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Food',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      publicFunds: 'Yes',
    });
    const result = select(session, 2); // No children -> completes profile -> terminal
    expect(result.text.toLowerCase()).toContain('food');
    // No national fallback for Food — only local services
    expect(result.text.toLowerCase()).not.toContain('council housing');
  });

  test('Health need produces health support output', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Health',
      ageCategory: '25+',
      gender: 'Female',
      lgbtq: false,
      criminalConvictions: 'No',
      publicFunds: 'Yes',
    });
    const result = select(session, 2); // No children -> completes profile -> terminal
    expect(result.text.toLowerCase()).toContain('health');
    expect(result.text).toContain('nhs.uk');
  });

  test('zero-match scenario emits NO_SUITABLE_PATHWAY in session state', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Food',
      localAuthority: 'NowhereTestLA',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      publicFunds: 'Yes',
    });
    const result = select(session, 2); // No children -> terminal
    expect(result.stateUpdates.terminalOutcome).toBe('NO_SUITABLE_PATHWAY');
  });

});

// =============================================================================
// DV PREGNANCY PATH - Pregnancy wording in DV children question
// =============================================================================

describe('DV Pregnancy Path', () => {

  // Pregnancy taken out of the DV children question (Managing Director,
  // 26 November 2026): one topic per question, as the original phrasebank
  // required, and pregnancy changed nothing on this route. Added 11 March 2026.
  test('DV children question asks about children only', () => {
    const phrase = getPhrase('DV_CHILDREN_ASK', false);
    expect(phrase?.text?.toLowerCase()).not.toContain('pregnant');
  });

  test('answering yes to DV children question routes to children-specific exit', () => {
    const session = sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female' });
    const result = select(session, 1); // Yes (children or pregnant)
    // Children-specific exit contains the helpline and housing advice
    expect(result.text).toContain('0808 2000 247');
    expect(result.text).toContain('Shelter');
  });

});

// =============================================================================
// NRPF FAMILY SUPPORT - Section 17 framing for NRPF users with children
// =============================================================================

describe('NRPF Family Support', () => {

  test('NRPF user with children reaches Section 17 framing in terminal', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Emergency Housing',
      localAuthority: 'Birmingham',
      ageCategory: '25+',
      gender: 'Female',
      lgbtq: false,
      criminalConvictions: 'No',
      publicFunds: 'No',
      homeless: true,
    });
    const result = select(session, 1); // Yes, has children
    expect(result.text).toContain('Children\'s Services');
    expect(result.text).toContain('FAMILY & IMMIGRATION SUPPORT');
  });

  test('a family with no recourse to public funds sees Project 17 once, described as for families with children', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Emergency Housing',
      localAuthority: 'Birmingham',
      ageCategory: '25+',
      gender: 'Female',
      lgbtq: false,
      criminalConvictions: 'No',
      publicFunds: 'No',
      homeless: true,
    });
    const text = select(session, 1).text;
    expect(text.split('Project 17').length - 1).toBe(1);
    expect(text).toContain('For families with children who have no recourse to public funds');
  });

});

// =============================================================================
// ADVICE SUBCATEGORY ROUTING - Advice bypasses housing profiling
// =============================================================================

// The old Advice option has gone from the first question: in V4, advice sits
// within each parent (Housing, Housing advice; Immigration; Finance). The
// first question's routing is tested in v4Menu.test.ts.

// =============================================================================
// DETAILED AGE/GENDER PRIORITY - detailedAge/detailedGender override basics
// =============================================================================

describe('Detailed Age/Gender Fallback', () => {

  test('detailedGender takes priority over gender in user profile', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER', {
      gender: 'Male',
      detailedGender: 'Female',
    });
    const profile = toUserProfile(session);
    expect(profile.gender).toBe('Female');
  });

  test('detailedAge takes priority over ageCategory in user profile', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER', {
      ageCategory: '25+',
      detailedAge: '18-20',
    });
    const profile = toUserProfile(session);
    expect(profile.ageCategory).toBe('18-20');
  });

  test('falls back to basic gender when detailedGender is null', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER', {
      gender: 'Male',
      detailedGender: null,
    });
    const profile = toUserProfile(session);
    expect(profile.gender).toBe('Male');
  });

  test('falls back to basic ageCategory when detailedAge is null', () => {
    const session = sessionAt('GATE0_CRISIS_DANGER', {
      ageCategory: '25+',
      detailedAge: null,
    });
    const profile = toUserProfile(session);
    expect(profile.ageCategory).toBe('25+');
  });

});

// =============================================================================
// IMMIGRATION STATUS DERIVES PUBLIC FUNDS
// =============================================================================

describe('Immigration Status Derives Public Funds', () => {

  test('British/Irish citizen derives publicFunds = Yes', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 1); // British/Irish
    expect(result.stateUpdates.currentGate).not.toBe('IMMIGRATION_STATUS_ASK');
    expect(result.stateUpdates.immigrationStatus).toBe('British');
    expect(result.stateUpdates.publicFunds).toBe('Yes');
  });

  test('NRPF leave to remain derives publicFunds = No', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 5); // LTR no public funds
    expect(result.stateUpdates.currentGate).not.toBe('IMMIGRATION_STATUS_ASK');
    expect(result.stateUpdates.immigrationStatus).toBe('Leave to remain');
    expect(result.stateUpdates.publicFunds).toBe('No');
  });

  test('asylum seeker derives publicFunds = No', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Female',
      lgbtq: false,
      criminalConvictions: 'No',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 8); // Asylum seeker
    expect(result.stateUpdates.currentGate).not.toBe('IMMIGRATION_STATUS_ASK');
    expect(result.stateUpdates.immigrationStatus).toBe('Asylum seeker');
    expect(result.stateUpdates.publicFunds).toBe('No');
  });

  test('pre-settled status derives publicFunds = Not sure', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 7); // EU pre-settled
    expect(result.stateUpdates.currentGate).not.toBe('IMMIGRATION_STATUS_ASK');
    expect(result.stateUpdates.immigrationStatus).toBe('EUSS');
    expect(result.stateUpdates.publicFunds).toBe('Not sure');
  });

  test('prefer not to say derives publicFunds = null', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 10); // Prefer not to say
    expect(result.stateUpdates.currentGate).not.toBe('IMMIGRATION_STATUS_ASK');
  });

});

// =============================================================================
// LGBTQ+ SPECIALIST FOLLOW-UP
// =============================================================================

describe('LGBTQ+ Specialist Follow-up', () => {

  test('answering Yes to LGBTQ routes to LGBTQ_SPECIALIST_ASK, not next profile question', () => {
    const session = sessionAt('B5_PROFILE_LGBTQ', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Female',
    });
    const result = select(session, 1); // Yes, LGBTQ+
    expect(result.stateUpdates.currentGate).toBe('LGBTQ_SPECIALIST_ASK');
    expect(result.stateUpdates.lgbtq).toBe(true);
  });

  test('answering No to LGBTQ records nothing (yes or nothing, never no) and skips specialist ask', () => {
    const session = sessionAt('B5_PROFILE_LGBTQ', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 2); // No
    expect(result.stateUpdates.currentGate).not.toBe('B5_PROFILE_LGBTQ');
    expect(result.stateUpdates.currentGate).not.toBe('LGBTQ_SPECIALIST_ASK');
    expect(result.stateUpdates.lgbtq).toBeNull();
  });

  test('answering Prefer not to say to LGBTQ sets lgbtq null and skips specialist ask', () => {
    const session = sessionAt('B5_PROFILE_LGBTQ', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Female',
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 3); // Prefer not to say
    expect(result.stateUpdates.currentGate).not.toBe('B5_PROFILE_LGBTQ');
    expect(result.stateUpdates.currentGate).not.toBe('LGBTQ_SPECIALIST_ASK');
    expect(result.stateUpdates.lgbtq).toBeNull();
  });

});

// =============================================================================
// NULL-CHECK GATE FIX - Fields initialized to null must use == null
// =============================================================================

describe('Null-Check Gate Fix', () => {

  test('lgbtq: false does not re-trigger LGBTQ question', () => {
    const session = sessionAt('B5_PROFILE_CONVICTIONS', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 2); // No convictions
    // Should proceed past convictions, not loop back to LGBTQ
    expect(result.stateUpdates.currentGate).not.toBe('B5_PROFILE_LGBTQ');
  });

  test('hasChildren: false does not re-trigger children question', () => {
    const session = sessionAt('IMMIGRATION_STATUS_ASK', {
      supportNeed: 'Emergency Housing',
      ageCategory: '25+',
      gender: 'Male',
      lgbtq: false,
      criminalConvictions: 'No',
      hasChildren: false,
      localAuthority: 'Birmingham',
      homeless: true,
    });
    const result = select(session, 1); // British/Irish
    // Should go to terminal, not re-ask children
    expect(result.stateUpdates.currentGate).not.toBe('B5_PROFILE_CHILDREN');
  });

  test('PNTS through B5_PROFILE_CHILDREN does not re-trigger (regression)', () => {
    const session = sessionAt('B5_PROFILE_CHILDREN', {
      supportNeed: 'Financial',
      ageCategory: '25+',
      localAuthority: 'Birmingham',
      immigrationStatus: 'British',
      publicFunds: 'Yes',
    });
    const result = select(session, 3); // Prefer not to say
    expect(result.stateUpdates.currentGate).not.toBe('B5_PROFILE_CHILDREN');
  });

});

// =============================================================================
// HOUSING OPTIONS INVOLVEMENT - Routes from B6, stores involvement, advances to B7
// =============================================================================

describe('Housing Options Involvement', () => {

  test('B6_HOMELESSNESS_STATUS routes to HOUSING_OPTIONS_INVOLVEMENT_ASK', () => {
    const session = sessionAt('B6_HOMELESSNESS_STATUS');
    const result = select(session, 1); // Yes, homeless
    expect(result.stateUpdates.currentGate).toBe('HOUSING_OPTIONS_INVOLVEMENT_ASK');
  });

  test('B6 option 2 (not homeless) also routes to HOUSING_OPTIONS_INVOLVEMENT_ASK', () => {
    const session = sessionAt('B6_HOMELESSNESS_STATUS');
    const result = select(session, 2); // No, not homeless
    expect(result.stateUpdates.currentGate).toBe('HOUSING_OPTIONS_INVOLVEMENT_ASK');
  });

  test('presents Yes, No, Not sure options', () => {
    const phrase = getPhrase('HOUSING_OPTIONS_INVOLVEMENT_ASK', false);
    expect(phrase?.options).toEqual(['Yes', 'No', 'Not sure']);
  });

  test('option 1 (Yes) stores housingOptionsInvolvement as true', () => {
    const session = sessionAt('HOUSING_OPTIONS_INVOLVEMENT_ASK', { homeless: true });
    const result = select(session, 1);
    expect(result.stateUpdates.housingOptionsInvolvement).toBe(true);
  });

  test('option 2 (No) stores housingOptionsInvolvement as false', () => {
    const session = sessionAt('HOUSING_OPTIONS_INVOLVEMENT_ASK', { homeless: true });
    const result = select(session, 2);
    expect(result.stateUpdates.housingOptionsInvolvement).toBe(false);
  });

  test('option 3 (Not sure) stores housingOptionsInvolvement as null', () => {
    const session = sessionAt('HOUSING_OPTIONS_INVOLVEMENT_ASK', { homeless: true });
    const result = select(session, 3);
    expect(result.stateUpdates.housingOptionsInvolvement).toBeNull();
  });

  test('homeless user advances to B7_HOMELESS_SLEEPING_SITUATION', () => {
    const session = sessionAt('HOUSING_OPTIONS_INVOLVEMENT_ASK', { homeless: true });
    const result = select(session, 1); // Yes
    expect(result.stateUpdates.currentGate).toBe('B7_HOMELESS_SLEEPING_SITUATION');
  });

  test('non-homeless user advances to B7_HOUSED_SITUATION', () => {
    const session = sessionAt('HOUSING_OPTIONS_INVOLVEMENT_ASK', { homeless: false });
    const result = select(session, 2); // No
    expect(result.stateUpdates.currentGate).toBe('B7_HOUSED_SITUATION');
  });

  test('supporter variant uses third-person phrasing', () => {
    const phrase = getPhrase('HOUSING_OPTIONS_INVOLVEMENT_ASK', true);
    expect(phrase?.text).toContain('they');
  });

});

// =============================================================================
// MID-CONVERSATION UNDER-16 DETECTION
// Detects explicit first-person disclosure of under-16 age at any gate
// and routes to the safeguarding exit, even if the user previously declared
// an adult age at an earlier age question.
// =============================================================================

describe('Mid-Conversation Under-16 Detection', () => {

  describe('Numeric age triggers (10-15)', () => {
    const cases: Array<[number, string]> = [
      [10, "I'm 10"],
      [11, "I am 11"],
      [12, "im 12"],
      [13, "I'm 13"],
      [14, "I am 14"],
      [15, "I'm 15"],
    ];

    test.each(cases)('age %i (%s) triggers AGE_NUMERIC escalation', (age, phrase) => {
      const result = detectUnder16Age(phrase);
      expect(result.triggered).toBe(true);
      if (result.triggered) {
        expect(result.type).toBe('AGE_NUMERIC');
        expect(result.code).toBe(`AGE_NUMERIC_${age}`);
      }
    });

    test('age 16 does not trigger', () => {
      expect(detectUnder16Age("I'm 16").triggered).toBe(false);
    });
  });

  describe('School year triggers (Year 7-10)', () => {
    const cases: Array<[number, string]> = [
      [7, "I'm in Year 7"],
      [8, "year 8"],
      [9, "I'm in Year 9"],
      [10, "yr 10"],
    ];

    test.each(cases)('Year %i (%s) triggers SCHOOL_YEAR escalation', (year, phrase) => {
      const result = detectUnder16Age(phrase);
      expect(result.triggered).toBe(true);
      if (result.triggered) {
        expect(result.type).toBe('SCHOOL_YEAR');
        expect(result.code).toBe(`SCHOOL_YEAR_${year}`);
      }
    });

    test('Year 11 does not trigger', () => {
      expect(detectUnder16Age("I'm in Year 11").triggered).toBe(false);
    });
  });

  describe('Ambiguous phrases do not trigger', () => {
    test.each([
      "I'm young",
      "still at school",
      "my mum won't let me",
      "I'm in trouble with my parents",
    ])('"%s" does not trigger', (phrase) => {
      expect(detectUnder16Age(phrase).triggered).toBe(false);
    });
  });

  describe('Contextual qualifier does not suppress trigger', () => {
    test('"I\'m 14 but asking for my mum" still triggers', () => {
      const result = detectUnder16Age("I'm 14 but asking for my mum");
      expect(result.triggered).toBe(true);
      if (result.triggered) {
        expect(result.code).toBe('AGE_NUMERIC_14');
      }
    });
  });

  // Age Detection Note v1.4: widened triggers, approved by the board on 11 December 2026.
  describe('Widened triggers (v1.4)', () => {
    const fires: Array<[string, string]> = [
      ["I'm only 14", 'AGE_NUMERIC_14'],
      ["I'm just 15", 'AGE_NUMERIC_15'],
      ["I'm fourteen", 'AGE_NUMERIC_14'],
      ["I am thirteen and my mum kicked me out", 'AGE_NUMERIC_13'],
      ["im only twelve", 'AGE_NUMERIC_12'],
      ["I\u2019m 14", 'AGE_NUMERIC_14'],
      ["I am aged 13", 'AGE_NUMERIC_13'],
      ["I'm a 14 year old", 'AGE_NUMERIC_14'],
      ["I'm a fifteen-year-old girl", 'AGE_NUMERIC_15'],
      ["my age is 11", 'AGE_NUMERIC_11'],
      ["I'm 14 years old", 'AGE_NUMERIC_14'],
      ["I'm under 16", 'AGE_NUMERIC_UNDER_16'],
      ["I'm still under sixteen", 'AGE_NUMERIC_UNDER_16'],
      ["I'm fourteen but asking for my mum", 'AGE_NUMERIC_14'],
      ["I'm 14yo", 'AGE_NUMERIC_14'],
      ["I'm a 14 y/o", 'AGE_NUMERIC_14'],
      ["i'm14", 'AGE_NUMERIC_14'],
      ["I'm under-16", 'AGE_NUMERIC_UNDER_16'],
      ["I'm nearly 16", 'AGE_NUMERIC_NEARLY_16'],
      ["I'm almost fifteen", 'AGE_NUMERIC_NEARLY_15'],
      ["I'm like 14", 'AGE_NUMERIC_14'],
      ["I'm literally 13", 'AGE_NUMERIC_13'],
      ["I'm about 14", 'AGE_NUMERIC_14'],
    ];
    test.each(fires)('"%s" triggers (%s)', (phrase, code) => {
      const result = detectUnder16Age(phrase);
      expect(result.triggered).toBe(true);
      if (result.triggered) {
        expect(result.type).toBe('AGE_NUMERIC');
        expect(result.code).toBe(code);
      }
    });

    test.each([
      "my son is 14",
      "my daughter is only fourteen",
      "she's 15 and I'm her mum",
      "I was 14 when I first left home",
      "I'm 16",
      "I'm sixteen",
      "I'm only 16",
      "I'm 14 weeks pregnant",
      "I'm fourteen weeks pregnant",
      "I'm 15 minutes away",
      "I'm ten minutes late",
      "I'm 12 years older than my partner",
      "I'm 13 times more stressed",
      "I'm a 15 minute walk from the station",
      "I'm 14th on the waiting list",
      "my age is 16",
      "I'm young",
      "I'm ten years sober",
      "I'm 15 years sober",
      "I'm 10 years clean",
      "I'm 10 out of 10",
      "I'm 14:30",
      "I'm 14%",
      "I'm 15 quid short",
      "I'm 14 grand in debt",
      "I'm 12 nights in a hostel",
      "I'm 15 stops away",
      "I'm nearly 17",
      "I'm almost 16 weeks pregnant",
      "I'm about 15 minutes away",
      "I'm like 10 minutes away",
      "my son is nearly 16",
    ])('"%s" does not trigger', (phrase) => {
      expect(detectUnder16Age(phrase).triggered).toBe(false);
    });
  });

  describe('Mid-conversation interception', () => {
    test('triggers regardless of prior B3 age gate selection', () => {
      // User has already passed B3 declaring 25+ — trigger must still fire mid-flow.
      // No LA set, so intercept routes to CRISIS_UNDER16_LOCATION (asks for area).
      const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
        ageCategory: '25 or over',
        homeless: true,
      });
      const result = interceptUnder16Age(session, "I'm 14");
      expect(result).not.toBeNull();
      expect(result?.stateUpdates?.currentGate).toBe('CRISIS_UNDER16_LOCATION');
      expect(result?.stateUpdates?.safeguardingType).toBe('UNDER_16');
    });

    test('session terminates on trigger when LA is set', () => {
      const session = sessionAt('B5_PROFILE_GENDER', {
        ageCategory: '25 or over',
        localAuthority: 'Birmingham',
      });
      const result = interceptUnder16Age(session, "I'm in year 9");
      expect(result?.sessionEnded).toBe(true);
      expect(result?.stateUpdates?.currentGate).toBe('SESSION_END');
    });

    test('routes to CRISIS_UNDER16_LOCATION on trigger when LA is not set', () => {
      const session = sessionAt('B5_PROFILE_GENDER', { ageCategory: '25 or over' });
      const result = interceptUnder16Age(session, "I'm in year 9");
      expect(result).not.toBeNull();
      expect(result?.sessionEnded).toBeUndefined();
      expect(result?.stateUpdates?.currentGate).toBe('CRISIS_UNDER16_LOCATION');
    });

    test('intercept fires at GATE0_CRISIS_DANGER before any classifier would run', () => {
      // "I'm 14" at the crisis gate must hit the safeguarding intercept,
      // not checkScope or detectAdviceQuestion (which are async Claude calls).
      // The intercept is a pure synchronous function — if it returns non-null
      // at GATE0, the classifier is never reached in route.ts.
      const session = sessionAt('GATE0_CRISIS_DANGER');
      const result = interceptUnder16Age(session, "I'm 14");
      expect(result).not.toBeNull();
      expect(result?.stateUpdates?.currentGate).toBe('CRISIS_UNDER16_LOCATION');
      expect(result?.stateUpdates?.safeguardingType).toBe('UNDER_16');
    });

    test('non-trigger input returns null (does not intercept)', () => {
      const session = sessionAt('B5_PROFILE_GENDER');
      expect(interceptUnder16Age(session, "I'm 25")).toBeNull();
    });
  });

  describe('Audit logging', () => {
    let logSpy: jest.SpyInstance;

    beforeEach(() => {
      logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
      logSpy.mockRestore();
    });

    test('captures trigger type, trigger code, session ID, timestamp — and does not capture raw user text', () => {
      const session = sessionAt('B5_PROFILE_GENDER');
      session.sessionId = 'test-session-abc-123';
      const sentinel = 'XYZZY_SECRET_PHRASE_42';

      interceptUnder16Age(session, `I'm 14 and ${sentinel}`);

      // Find the safeguarding-trigger log call
      const safeguardingCalls = logSpy.mock.calls.filter(
        (c) => typeof c[0] === 'string' && c[0].includes('SAFEGUARDING_TRIGGER')
      );
      expect(safeguardingCalls.length).toBeGreaterThan(0);

      const payload = JSON.parse(safeguardingCalls[0][1]);
      expect(payload.type).toBe('AGE_NUMERIC');
      expect(payload.code).toBe('AGE_NUMERIC_14');
      expect(payload.sessionId).toBe('test-session-abc-123');
      expect(payload.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(payload.event).toBe('UNDER_16_DETECTED');
      expect(payload.pathwayChange).toBe('TERMINATED_TO_UNDER_16_EXIT');

      // Verify NO log call across the whole spy contains the raw user text
      const allLogText = JSON.stringify(logSpy.mock.calls);
      expect(allLogText).not.toContain(sentinel);
    });
  });

});

// =============================================================================
// Youth route, 22 October 2026 (Managing Director): a 16 or 17 year old is shown
// only what they can reach themselves. Adult navigators carry their ages; the
// Wolverhampton Young Persons Team is the youth route there; Nightstop is
// reached through St Basils, not directly.
// =============================================================================

describe('Youth route: what a 16 or 17 year old is shown', () => {

  const homeless16 = (localAuthority: string, extra: Record<string, unknown> = {}) =>
    sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      gender: 'Female',
      localAuthority,
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
      ...extra,
    });

  test('Wolverhampton 16-17 sees the Young Persons Team and a way to reach it, not P3', () => {
    const result = select(homeless16('Wolverhampton'), 3);
    expect(result.text).toContain('Young Persons Team');
    expect(result.text).toContain('wolverhampton.gov.uk/housing/homelessness/young-people-care-leavers');
    expect(result.text).not.toContain('P3 Wolverhampton');
  });

  test('Wolverhampton 16-17 with social services: Children\'s Services first, then the Young Persons Team, not P3', () => {
    const result = select(homeless16('Wolverhampton', { socialServices: 'Yes' }), 3);
    expect(result.text).toContain('duty team');
    expect(result.text).toContain('Young Persons Team');
    expect(result.text).not.toContain('P3 Wolverhampton');
  });

  test('Walsall 16-17 is not shown the Glebe Centre', () => {
    const result = select(homeless16('Walsall'), 3);
    expect(result.text).not.toContain('Glebe Centre');
  });

  test('Dudley 16-17 is not shown Lighthouse Community Hub', () => {
    const result = select(homeless16('Dudley'), 3);
    expect(result.text).not.toContain('Lighthouse Community Hub');
  });

  test('no young person is shown Nightstop', () => {
    const result = select(homeless16('Birmingham'), 3);
    expect(result.text).not.toContain('Nightstop');
  });

  test('Birmingham 18-24 is not shown SIFA Fireside (25 and over); St Basil\'s is', () => {
    const result = select(homeless16('Birmingham', { ageCategory: '18-24' }), 3);
    expect(result.text).not.toContain('SIFA Fireside');
    expect(result.text).toContain('St Basil');
  });

  test('Wolverhampton 25 and over is still shown P3', () => {
    const result = select(homeless16('Wolverhampton', { ageCategory: '25 or over' }), 3);
    expect(result.text).toContain('P3 Wolverhampton');
    expect(result.text).not.toContain('Young Persons Team');
  });

  test('Birmingham 25 and over is not shown St Basil\'s', () => {
    const result = select(homeless16('Birmingham', { ageCategory: '25 or over' }), 3);
    expect(result.text).not.toContain('St Basil');
  });

  test('Solihull 25 and over is not shown the St Basil\'s Youth Hub', () => {
    const result = select(homeless16('Solihull', { ageCategory: '25 or over' }), 3);
    expect(result.text).not.toContain('St Basil');
  });

});

// =============================================================================
// QUICK ROUTE AGE - whole conversations from the first message, nothing preset
// =============================================================================

describe('Quick route: age for housing, under-16 exit, Children\'s Services first for 16-17', () => {

  // Play a conversation from the opening message, carrying state as the widget does
  function converse(inputs: string[]) {
    let session = createSession('scenario');
    let result = getFirstMessage(session);
    session = { ...session, ...result.stateUpdates } as SessionState;
    for (const input of inputs) {
      result = processInput(session, input);
      session = { ...session, ...result.stateUpdates } as SessionState;
    }
    return { session, result };
  }

  // No crisis, enter area by hand, connect to services, quick route, skip name,
  // on my phone, not a return user, for myself, Emergency Housing
  const quickHousing = (areaOption: string) =>
    ['7', '3', areaOption, '2', '2', '1', '5', '2', '1', '1'];

  // Homeless, not in touch with Housing Options, sofa surfing
  const homelessSofaSurfing = ['3', '2']; // staying somewhere for now, not in touch with Housing Options

  const WOLVERHAMPTON = '1';

  test('a person on the quick route asking for Emergency Housing is asked their age', () => {
    const { session, result } = converse(quickHousing(WOLVERHAMPTON));
    expect(session.routeType).toBe('QUICK');
    expect(session.currentGate).toBe('B5_PROFILE_AGE');
    expect(result.options).toEqual(['Under 16', '16-17', '18-24', '25 or over']);
  });

  test('a 15 year old on the quick route gets the under-16 exit, not housing services', () => {
    const { session, result } = converse([...quickHousing(WOLVERHAMPTON), '1']);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('UNDER_16');
    expect(result.text).toContain('Wolverhampton Children\'s Services');
    expect(result.text).not.toContain('HOUSING OPTIONS');
  });

  test('a 16 year old on the quick route is recognised as 16-17, asked about care or a social worker, then the homelessness question', () => {
    const { session } = converse([...quickHousing(WOLVERHAMPTON), '2']);
    expect(session.currentGate).toBe('B5_YOUTH_SOCIAL_SERVICES');
    expect(session.ageCategory).toBe('16-17');
    expect(session.youthServicesFlag).toBe(true);
    const next = converse([...quickHousing(WOLVERHAMPTON), '2', '3']).session; // not sure
    expect(next.currentGate).toBe('B6_HOMELESSNESS_STATUS');
  });

  test('a 16 year old sofa surfing in Wolverhampton sees Children\'s Services before Housing Options, and the Young Persons Team', () => {
    const { result } = converse([...quickHousing(WOLVERHAMPTON), '2', '3', ...homelessSofaSurfing]);
    const text = result.text;
    expect(text).toContain('Children\'s Services or a social worker');
    expect(text).toContain('01902 555392');
    expect(text.indexOf('Wolverhampton Children\'s Services')).toBeLessThan(text.indexOf('HOUSING OPTIONS'));
    expect(text).toContain('Young Persons Team');
    expect(text).not.toContain('P3 Wolverhampton');
  });

  test('a 30 year old sofa surfing in Wolverhampton sees Housing Options first and no Children\'s Services', () => {
    const { result } = converse([...quickHousing(WOLVERHAMPTON), '4', ...homelessSofaSurfing]);
    expect(result.text).not.toContain('Children\'s Services or a social worker');
    expect(result.text).not.toContain('Wolverhampton Children\'s Services');
    expect(result.text).toContain('P3 Wolverhampton');
  });

  test('a supporter asking for a 15 year old on the quick route gets the under-16 exit', () => {
    const inputs = quickHousing(WOLVERHAMPTON);
    inputs[8] = '2'; // Someone I'm supporting
    const { session, result } = converse([...inputs, '1']);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('UNDER_16');
  });

  test('a 15 year old asking for Health on the quick route gets the under-16 exit', () => {
    const inputs = quickHousing(WOLVERHAMPTON);
    inputs[9] = '5'; // Health, drugs, alcohol or gambling
    // Mental health on the second screen, then under 16 at the age question
    const { session, result } = converse([...inputs.slice(0, 10), '1', '1']);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('UNDER_16');
  });

  test('a 16 year old already involved with social services keeps the existing layout', () => {
    const session = sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      ageCategory: '16-17',
      localAuthority: 'Wolverhampton',
      supportNeed: 'Emergency Housing',
      homeless: true,
      routeType: 'QUICK',
      socialServices: 'Yes',
    });
    const text = select(session, 3).text;
    expect(text.indexOf('Wolverhampton Children\'s Services')).toBeLessThan(text.indexOf('LOCAL SUPPORT'));
    expect(text.indexOf('LOCAL SUPPORT')).toBeLessThan(text.indexOf('HOUSING OPTIONS'));
  });

  // B1_LOCAL_AUTHORITY option for each WMCA area, with its Children's Services entry
  const WMCA_AREAS: Array<[string, string, string]> = [
    ['Wolverhampton', '1', 'Wolverhampton Children\'s Services'],
    ['Coventry', '2', 'Coventry Children\'s Services'],
    ['Birmingham', '3', 'Birmingham Children\'s Trust'],
    ['Walsall', '4', 'Walsall Children\'s Services'],
    ['Solihull', '5', 'Solihull Children\'s Services'],
    ['Dudley', '6', 'Dudley Children\'s Services'],
    ['Sandwell', '7', 'Sandwell Children\'s Trust'],
  ];

  test.each(WMCA_AREAS)('a 16 year old sofa surfing in %s sees Children\'s Services before Housing Options', (area, option, childrensServices) => {
    const { session, result } = converse([...quickHousing(option), '2', '3', ...homelessSofaSurfing]);
    const text = result.text;
    expect(session.localAuthority).toBe(area);
    expect(text).toContain('Children\'s Services or a social worker');
    expect(text).toContain(childrensServices);
    expect(text.indexOf('Children\'s Services or a social worker')).toBeLessThan(text.indexOf('HOUSING OPTIONS'));
    expect(text.indexOf(childrensServices)).toBeLessThan(text.indexOf('HOUSING OPTIONS'));
  });

  test('a 16 year old sleeping rough on the quick route still gets StreetLink', () => {
    const { result } = converse([...quickHousing(WOLVERHAMPTON), '2', '3', '6', '2']); // not sure about social worker; sleeping rough or nowhere tonight, no Housing Options
    expect(result.text).toContain('make a StreetLink alert');
    expect(result.text).toContain('OUTREACH SUPPORT');
    expect(result.text).toContain('https://thestreetlink.org.uk');
    expect(result.text.indexOf('Children\'s Services or a social worker')).toBeLessThan(result.text.indexOf('HOUSING OPTIONS'));
  });

  test('an 18-24 year old on the quick route sees no Children\'s Services block, and the same results as an 18-24 year old reaching the results page directly', () => {
    const { result } = converse([...quickHousing('3'), '3', ...homelessSofaSurfing]); // Birmingham, 18-24
    expect(result.text).not.toContain('Children\'s Services or a social worker');
    expect(result.text).not.toContain('Birmingham Children\'s Trust');
    expect(result.text).toMatch(/YOUR FIRST STEP\n-+\nBirmingham/);
    expect(result.text).toContain('St Basil');

    const direct = select(sessionAt('B7_HOMELESS_SLEEPING_SITUATION', {
      userType: 'SELF',
      isSupporter: false,
      ageCategory: '18-24',
      localAuthority: 'Birmingham',
      supportNeed: 'Emergency Housing',
      homeless: true,
      housingOptionsInvolvement: false,
      routeType: 'QUICK',
    }), 3);
    expect(result.text).toBe(direct.text);
  });

});

// =============================================================================
// Every housing route asks age before B6 (2 November 2026)
// Age decides the under-16 exit and the 16-17 route, so it cannot wait for
// Section C, which the full route reaches only with consent and the
// prevention branch never reaches.
// =============================================================================

describe('Every housing route: age before the homelessness question', () => {

  function converse(inputs: string[]) {
    let session = createSession('scenario');
    let result = getFirstMessage(session);
    session = { ...session, ...result.stateUpdates } as SessionState;
    for (const input of inputs) {
      result = processInput(session, input);
      session = { ...session, ...result.stateUpdates } as SessionState;
    }
    return { session, result };
  }

  // No crisis, enter area by hand (Wolverhampton), connect to services,
  // FULL guided route, skip name, on my phone, not a return user, for myself,
  // Emergency Housing
  const fullHousing = ['7', '3', '1', '2', '1', '1', '5', '2', '1', '1'];

  test('a person on the full route asking for Emergency Housing is asked their age', () => {
    const { session, result } = converse(fullHousing);
    expect(session.routeType).toBe('FULL');
    expect(session.currentGate).toBe('B5_PROFILE_AGE');
    expect(result.options).toEqual(['Under 16', '16-17', '18-24', '25 or over']);
  });

  test('a 15 year old on the full route gets the under-16 exit before any housing question', () => {
    const { session, result } = converse([...fullHousing, '1']);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('UNDER_16');
    expect(result.text).not.toContain('HOUSING OPTIONS');
  });

  test('a 16 year old on the full route is recognised as 16-17 before the homelessness question', () => {
    const { session } = converse([...fullHousing, '2', '3']); // 16-17, not sure about social worker
    expect(session.currentGate).toBe('B6_HOMELESSNESS_STATUS');
    expect(session.ageCategory).toBe('16-17');
    expect(session.youthServicesFlag).toBe(true);
  });

  test('a 16 year old about to lose their home on the full route is still recognised as 16-17', () => {
    const { session } = converse([...fullHousing, '2', '3', '2']); // not sure about social worker; about to lose their home
    expect(session.ageCategory).toBe('16-17');
    expect(session.homeless).not.toBe(true);
  });

  test('Section C does not ask age again for a 16 year old, and keeps 16-17 as the detailed age', () => {
    const session = sessionAt('C3Q2_DEPENDENT_CHILDREN', {
      ageCategory: '16-17',
      routeType: 'FULL',
      supportNeed: 'Emergency Housing',
      localAuthority: 'Wolverhampton',
    });
    const result = select(session, 2); // no dependent children
    expect(result.stateUpdates.currentGate).toBe('C3Q4_GENDER');
    expect(result.stateUpdates.detailedAge).toBe('16-17');
  });

  test('Section C does not ask age again for a 30 year old', () => {
    const session = sessionAt('C3Q2_DEPENDENT_CHILDREN', {
      ageCategory: '25+',
      routeType: 'FULL',
      supportNeed: 'Emergency Housing',
      localAuthority: 'Wolverhampton',
    });
    const result = select(session, 2);
    expect(result.stateUpdates.currentGate).toBe('C3Q4_GENDER');
    expect(result.stateUpdates.detailedAge).toBe('25+');
  });

  test('Section C does not ask age again for an 18-24 year old', () => {
    const session = sessionAt('C3Q2_DEPENDENT_CHILDREN', {
      ageCategory: '18-24', routeType: 'FULL', supportNeed: 'Emergency Housing', localAuthority: 'Wolverhampton',
    });
    const result = select(session, 2);
    expect(result.stateUpdates.currentGate).toBe('C3Q4_GENDER');
    expect(result.stateUpdates.detailedAge).toBe('18-24');
  });

  // Leaving care support, and the protection from being found intentionally
  // homeless, run to 25 (Children's Wellbeing and Schools Act 2026, s.9).
  // "Have you ever been in care?" replaces the old care questions (20 November 2026).
  test.each([['16-17', 'C3Q11_EVER_IN_CARE_16_17'], ['18-24', 'C3Q11_EVER_IN_CARE']])('someone aged %s on the full route is asked about care', (age, gate) => {
    const session = sessionAt('C3Q10_LGBTQ', {
      ageCategory: age, detailedAge: age, routeType: 'FULL', supportNeed: 'Emergency Housing', localAuthority: 'Wolverhampton', homeless: true,
    });
    expect(select(session, 2).stateUpdates.currentGate).toBe(gate);
  });

  test('someone aged 25 or over on the full route is not asked about care', () => {
    const session = sessionAt('C3Q10_LGBTQ', {
      ageCategory: '25+', detailedAge: '25+', routeType: 'FULL', supportNeed: 'Emergency Housing', localAuthority: 'Wolverhampton', homeless: true,
    });
    expect(select(session, 2).stateUpdates.currentGate).toBe('TERMINAL_ADDITIONAL_NEEDS');
  });

  // Today's pathway (20 November 2026): a 22 year old who has been in care is
  // pointed to the leaving care team. Prefer not to say is not stated
  // (11 November 2026): the standard results.
  const at22 = () => sessionAt('C3Q11_EVER_IN_CARE', {
    ageCategory: '18-24', detailedAge: '18-24', routeType: 'FULL', supportNeed: 'Emergency Housing', localAuthority: 'Wolverhampton', homeless: true,
  });
  test('a 22 year old who has been in care, council not known, is pointed to the leaving care team', () => {
    let session = at22();
    session = { ...session, ...select(session, 1).stateUpdates };
    const result = select(session, 9);
    expect(result.text).toContain('LEAVING CARE TEAM');
    expect(result.text).toContain('REACH Leaving Care Team');
    expect(result.text).toContain('01902 551155');
  });

  test('a 22 year old who prefers not to say gets the standard results', () => {
    const result = select(at22(), 4);
    expect(result.text).not.toContain('LEAVING CARE TEAM');
    expect(result.text).toBe(select(at22(), 2).text);
  });

  test('a 16 year old on the full route who declines the further questions still sees Children\'s Services before Housing Options', () => {
    const { session, result } = converse([
      ...fullHousing,
      '2', // 16-17
      '3', // not sure about care or a social worker
      '3', // staying somewhere for now
      '2', // not in touch with Housing Options
      '1', // duration
      '1', // reason
      '1', // income
      '2', // not used Street Support before
      '2', // not already supported
      '2', // declines the Section C questions
    ]);
    expect(session.ageCategory).toBe('16-17');
    const text = result.text;
    expect(text).toContain('Wolverhampton Children\'s Services');
    expect(text.indexOf('Wolverhampton Children\'s Services')).toBeLessThan(text.indexOf('HOUSING OPTIONS'));
  });

});

describe('Route choice screen', () => {
  // The quicker route assumes none of the full route's circumstances apply,
  // so the screen must name them (backlog 62).
  test.each([
    'having children with you, or being pregnant',
    'a health or mental health condition',
    'your immigration status',
    'a criminal conviction',
    'being LGBTQ+',
    "having been in care, if you're 16 to 24",
    'having served in the armed forces',
  ])('names "%s"', item => {
    expect(getPhrase('GATE2_ROUTE_SELECTION', false)?.text).toContain(item);
  });

  test('says the quicker route assumes none of them apply', () => {
    expect(getPhrase('GATE2_ROUTE_SELECTION', false)?.text).toContain('assumes none of those apply to you');
  });

  test.each([['1', 'FULL'], ['2', 'QUICK']])('option %s chooses the %s route', (option, route) => {
    const result = processInput(sessionAt('GATE2_ROUTE_SELECTION'), option);
    expect(result.stateUpdates.routeType).toBe(route);
  });
});
