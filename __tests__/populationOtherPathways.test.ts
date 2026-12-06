/**
 * Backlog item 109 (Managing Director, 6 December 2026): armed forces on
 * Finance and Employment (a yes lifts services for veterans; Op FORTITUDE stays
 * a housing contact), and ethnicity on every parent except Food, in two steps
 * under option A, only while its switch is on.
 */
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import type { SessionState } from '../lib/types';

const base = (extra: Partial<SessionState>): SessionState => ({
  ...createSession('t'), localAuthority: 'Wolverhampton', routeType: 'FULL', ...extra,
});
const step = (s: SessionState, input: string) => {
  const r = processInput(s, input);
  return { r, s: { ...s, ...r.stateUpdates } as SessionState };
};
const atAge = (choice: string, option = 'money-work', isSupporter = false) =>
  base({ currentGate: 'B5_PROFILE_AGE', v4Option: option, v4Choice: choice, supportNeed: `V4:${option}`, isSupporter });

const saved = process.env.VA_ETHNICITY;
afterEach(() => { if (saved === undefined) delete process.env.VA_ETHNICITY; else process.env.VA_ETHNICITY = saved; });

describe('armed forces on Finance and Employment', () => {
  test.each(['Debt', 'Work or training'])('%s: asked after age, for adults', (choice) => {
    const { s } = step(atAge(choice), '4'); // 25 or over
    expect(s.currentGate).toBe('B5_PROFILE_ARMED_FORCES');
  });

  test('not asked of 16 and 17 year olds', () => {
    const { s } = step(atAge('Debt'), '2'); // 16-17
    expect(s.currentGate).not.toBe('B5_PROFILE_ARMED_FORCES');
  });

  test.each([['1', true], ['2', false], ['3', null]] as const)('answer %s is kept as %s, and the questions carry on', (answer, value) => {
    const asked = step(atAge('Debt'), '4').s;
    const { s } = step(asked, answer);
    expect(s.servedInArmedForces).toBe(value);
    expect(s.currentGate).not.toBe('B5_PROFILE_ARMED_FORCES');
  });

  test('not asked on Food or Health', () => {
    const health = step(atAge('Mental health', 'health'), '4').s;
    expect(health.currentGate).not.toBe('B5_PROFILE_ARMED_FORCES');
  });
});

describe('ethnicity on the other pathways, in two steps', () => {
  // Answer every question on the Debt route, adult, until ethnicity or results.
  function toEnd(s: SessionState, answers: string[]) {
    let cur = s;
    for (const a of answers) cur = step(cur, a).s;
    return cur;
  }
  const DEBT_ANSWERS = ['4', '2', '1', '1', '2']; // 25+, not served, male, British, no children

  test('switch off: not asked', () => {
    delete process.env.VA_ETHNICITY;
    const s = toEnd(atAge('Debt'), DEBT_ANSWERS);
    expect(s.currentGate).not.toBe('B5_ETHNICITY_INTRO');
  });

  test('switch on: asked last, first whether they agree to say', () => {
    process.env.VA_ETHNICITY = 'on';
    const s = toEnd(atAge('Debt'), DEBT_ANSWERS);
    expect(s.currentGate).toBe('B5_ETHNICITY_INTRO');
  });

  test('switch on: Yes goes to the census groups, and the answer is kept', () => {
    process.env.VA_ETHNICITY = 'on';
    const intro = toEnd(atAge('Debt'), DEBT_ANSWERS);
    const groups = step(intro, '1').s;
    expect(groups.currentGate).toBe('B5_PROFILE_ETHNICITY');
    const after = step(groups, '3').s;
    expect(after.ethnicity).toBe('Asian');
    expect(after.currentGate).not.toBe('B5_PROFILE_ETHNICITY');
  });

  test('switch on: Prefer not to say stores nothing and moves on', () => {
    process.env.VA_ETHNICITY = 'on';
    const intro = toEnd(atAge('Debt'), DEBT_ANSWERS);
    const after = step(intro, '2').s;
    expect(after.ethnicity ?? null).toBeNull();
    expect(after.currentGate).not.toMatch(/ETHNICITY/);
  });

  test('housing: the same two steps before the census groups', () => {
    const intro = base({ currentGate: 'C3_ETHNICITY_INTRO' });
    expect(step(intro, '1').s.currentGate).toBe('C3Q6_ETHNICITY');
    const skipped = step(intro, '2').s;
    expect(skipped.currentGate).toBe('C3Q9_CRIMINAL_CONVICTIONS');
    expect(skipped.ethnicity ?? null).toBeNull();
  });

  test.each([false, true])('supporter=%s: the first step states both purposes, and Yes is a statement of agreement', (supporter) => {
    const p = getPhrase('ETHNICITY_INTRO', supporter)!;
    expect(p.text).toContain("check we're reaching every community");
    expect(p.options).toEqual([supporter ? 'Yes, and they agree to you using it for both' : 'Yes, and I agree to you using it for both', 'Prefer not to say']);
  });
});
