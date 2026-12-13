/**
 * "Was this helpful?" at the end of a conversation (Analytics Contract v2.0,
 * structured feedback; the rating only, no free text: Managing Director,
 * 6 December 2026).
 */
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import type { SessionState } from '../lib/types';

const at = (gate: SessionState['currentGate'], extra: Partial<SessionState> = {}): SessionState =>
  ({ ...createSession('t'), currentGate: gate, localAuthority: 'Birmingham', needCount: 1, ...extra });

describe('was this helpful?', () => {
  test('after "That\'s all I needed", the question comes before the goodbye', () => {
    const r = processInput(at('TERMINAL_ADDITIONAL_NEEDS'), '2');
    expect(r.stateUpdates.currentGate).toBe('FEEDBACK_HELPFUL');
    expect(r.text).toContain('Before you go, was this helpful?');
    expect(r.sessionEnded).toBeFalsy();
  });

  test.each([['1', 'Yes'], ['2', 'Partly']])('answer %s is kept as %s, then the get-in-touch question', (input, value) => {
    const r = processInput(at('FEEDBACK_HELPFUL'), input);
    expect(r.stateUpdates.helpful).toBe(value);
    expect(r.stateUpdates.currentGate).toBe('FEEDBACK_CONTACT');
    expect(r.text).toContain("get in touch with any of the support I've suggested");
    expect(r.sessionEnded).toBeFalsy();
  });

  // Technical lead's review of #127, 8 December 2026.
  test.each([['yes', 'Yes'], ['Partly', 'Partly'], ['no.', 'No']])('a typed "%s" counts as %s', (input, value) => {
    expect(processInput(at('FEEDBACK_HELPFUL'), input).stateUpdates.helpful).toBe(value);
  });

  test('"not sure" is still not read as an answer', () => {
    expect(processInput(at('FEEDBACK_HELPFUL'), 'not sure').stateUpdates.helpful).toBeUndefined();
  });

  test('answer 3 is kept as No, then straight to the goodbye', () => {
    const r = processInput(at('FEEDBACK_HELPFUL'), '3');
    expect(r.stateUpdates.helpful).toBe('No');
    expect(r.stateUpdates.currentGate).toBe('SESSION_END');
    expect(r.sessionEnded).toBe(true);
    expect(r.text).toContain('Take care of yourself');
  });

  test.each([['1', 'Yes'], ['2', 'Maybe'], ['3', 'No']])('get in touch: %s is kept as %s, then the goodbye', (input, value) => {
    const r = processInput(at('FEEDBACK_CONTACT', { helpful: 'Yes' }), input);
    expect(r.stateUpdates.contactIntent).toBe(value);
    expect(r.stateUpdates.currentGate).toBe('SESSION_END');
    expect(r.sessionEnded).toBe(true);
    expect(r.text).toContain('Take care of yourself');
  });

  test.each(["I don't know", 'not sure', 'no idea yet'])('get in touch: typed "%s" is not read as No, and the question comes again with help', (typed) => {
    const r = processInput(at('FEEDBACK_CONTACT', { helpful: 'Partly' }), typed);
    expect(r.stateUpdates.contactIntent ?? null).toBeNull();
    expect(r.sessionEnded).toBeFalsy();
    expect(r.stateUpdates.currentGate).toBe('FEEDBACK_CONTACT');
    expect(r.text).toContain('116 123');
  });

  test('the option\'s own words are read', () => {
    expect(processInput(at('FEEDBACK_CONTACT', { helpful: 'Yes' }), 'Maybe').stateUpdates.contactIntent).toBe('Maybe');
    expect(processInput(at('FEEDBACK_HELPFUL'), 'Partly, I got some useful information').stateUpdates.helpful).toBe('Partly');
  });


  test.each(['my landlord is called Dave', 'I want to kill myself'])('typed "%s": nothing recorded, the conversation does not end, help first, then the question again', (typed) => {
    const r = processInput(at('FEEDBACK_HELPFUL'), typed);
    expect(r.stateUpdates.helpful ?? null).toBeNull();
    expect(r.sessionEnded).toBeFalsy();
    expect(r.stateUpdates.currentGate).toBe('FEEDBACK_HELPFUL');
    expect(r.text).toContain('116 123');
    expect(r.text).toContain('999');
    expect(r.text).toContain('Before you go, was this helpful?');
    expect(r.text).not.toContain('Take care of yourself');
  });


  test.each([false, true])('supporter=%s: three fixed answers, no free text', (supporter) => {
    expect(getPhrase('FEEDBACK_HELPFUL', supporter)!.options).toHaveLength(3);
    expect(getPhrase('FEEDBACK_CONTACT', supporter)!.options).toHaveLength(3);
  });
});
