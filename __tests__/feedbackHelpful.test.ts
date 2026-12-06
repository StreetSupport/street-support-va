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

  test('get in touch: anything else records nothing and still ends', () => {
    const r = processInput(at('FEEDBACK_CONTACT', { helpful: 'Partly' }), 'I will ring them tomorrow');
    expect(r.stateUpdates.contactIntent).toBeNull();
    expect(r.sessionEnded).toBe(true);
  });

  test('anything else records nothing and still ends with the goodbye', () => {
    const r = processInput(at('FEEDBACK_HELPFUL'), 'my landlord is called Dave');
    expect(r.stateUpdates.helpful).toBeNull();
    expect(r.sessionEnded).toBe(true);
  });

  test.each([false, true])('supporter=%s: three fixed answers, no free text', (supporter) => {
    expect(getPhrase('FEEDBACK_HELPFUL', supporter)!.options).toHaveLength(3);
    expect(getPhrase('FEEDBACK_CONTACT', supporter)!.options).toHaveLength(3);
  });
});
