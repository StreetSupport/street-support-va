/**
 * Special category questions: Yes is an express statement of consent, the
 * question says why it is asked, and Prefer not to say stores nothing
 * (Managing Director, 6 December 2026, option A, on the ICO's guidance that
 * explicit consent is confirmed in a clear statement).
 */
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import type { SessionState } from '../lib/types';

const at = (gate: SessionState['currentGate'], isSupporter = false, extra: Partial<SessionState> = {}): SessionState => ({
  ...createSession('t'), currentGate: gate, localAuthority: 'Wolverhampton', isSupporter,
  supportNeed: 'Emergency Housing', housingSituation: 'STAYING_SOMEWHERE', homeless: true, routeType: 'FULL',
  ageCategory: '25 or over', ...extra,
});

describe.each(['C3Q5_PREGNANCY', 'C3Q10_LGBTQ', 'B5_PROFILE_LGBTQ'])('%s', (key) => {
  test.each([false, true])('supporter=%s: Yes is a statement of consent; says why; Prefer not to say offered', (supporter) => {
    const q = getPhrase(key, supporter)!;
    expect(q.options![0]).toBe(supporter
      ? 'Yes, and they agree to you using this to find services'
      : 'Yes, and I agree to you using this to find services');
    expect(q.options).toHaveLength(3);
    expect(q.options![2]).toBe('Prefer not to say');
    expect(q.text).toMatch(/so this helps me|you'll still get help|they'll still get help/);
  });
});

describe('Prefer not to say stores nothing (and LGBTQ+ records yes or nothing, never no)', () => {
  test('pregnancy', () => {
    expect(processInput(at('C3Q5_PREGNANCY'), '3').stateUpdates.pregnant).toBeNull();
    expect(processInput(at('C3Q5_PREGNANCY'), '1').stateUpdates.pregnant).toBe(true);
    expect(processInput(at('C3Q5_PREGNANCY'), '2').stateUpdates.pregnant).toBe(false);
  });
  test('LGBTQ+ on the housing route', () => {
    expect(processInput(at('C3Q10_LGBTQ'), '3').stateUpdates.lgbtq).toBeNull();
    expect(processInput(at('C3Q10_LGBTQ'), '2').stateUpdates.lgbtq).toBeNull();
    expect(processInput(at('C3Q10_LGBTQ'), '1').stateUpdates.currentGate).toBe('C3Q10A_LGBTQ_SERVICE_PREFERENCE');
  });
});

test('the housing LGBTQ+ question asks about specialist services, not identity', () => {
  expect(getPhrase('C3Q10_LGBTQ', false)!.text).not.toMatch(/identify/i);
  expect(getPhrase('B5_PROFILE_LGBTQ', false)!.text).not.toMatch(/identify/i);
});
