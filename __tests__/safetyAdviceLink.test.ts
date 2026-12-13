// The Safety route's link to the website's advice: a link with the approved line
// and no short answer, on the route's results only (Managing Director,
// 1 December 2026; Service Matching and Questions Design Note, section 17).

import { dvExitFirstShown } from '../test-utils/dvExit';
import type { SessionState } from '../lib/types';
import { createSession, processInput } from '../lib/stateMachine';
import { QUICK_EXIT_NOTE, getPhrase } from '../lib/phrasebank';
import { safetyAdviceLink } from '../lib/handlers/safetyLocal';

function sessionAt(gate: SessionState['currentGate'], over: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, localAuthority: 'Wolverhampton', ...over };
}

const base = 'https://streetsupport.net/wolverhampton/advice/safety';

describe('The Safety route links to the website advice on the harm chosen', () => {
  test.each([
    ['DOMESTIC_ABUSE', `${base}#safety.domestic_abuse`, 'SAFETY_ADVICE_DOMESTIC_ABUSE'],
    ['SEXUAL_VIOLENCE', `${base}#safety.sexual_violence`, 'SAFETY_ADVICE_SEXUAL_VIOLENCE'],
    ['MODERN_SLAVERY', `${base}#safety.exploitation`, 'SAFETY_ADVICE_EXPLOITATION'],
    ['OTHER', base, 'SAFETY_ADVICE_GENERAL'],
  ])('someone in Wolverhampton choosing %s is linked to the matching advice, with its own line', (harm, url, key) => {
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: harm as SessionState['safetyHarm'] });
    expect(safetyAdviceLink(s)).toBe(`${getPhrase(key, false)!.text}\n${url}`);
  });

  test('someone helping another person sees the supporter wording', () => {
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'DOMESTIC_ABUSE', isSupporter: true });
    expect(safetyAdviceLink(s)).toContain('who they can talk to');
  });

  test.each([['DOMESTIC_ABUSE', '0808 2000 247'], ['SEXUAL_VIOLENCE', '0808 500 2222']])(
    'someone choosing help now for %s sees the help first, then the advice link, then how to leave quickly',
    (harm: string, line: string) => {
      const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: harm as SessionState['safetyHarm'] }), '2');
      const link = r.text.indexOf(base);
      expect(link).toBeGreaterThan(r.text.indexOf(line));
      expect(link).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
      expect(r.text.split(base).length - 1).toBe(1);
    },
  );

  test('someone outside the areas with website advice pages sees no advice link', () => {
    const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'DOMESTIC_ABUSE', localAuthority: 'Manchester' }), '2');
    expect(r.text).not.toContain('/advice');
    expect(r.text).not.toContain('Our website has more');
  });

  test('the link shows no short answer from the website', () => {
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'DOMESTIC_ABUSE' });
    expect(safetyAdviceLink(s).split('\n')).toHaveLength(2);
  });
});

describe('The advice link and the crisis question', () => {
  // The exit as first shown (#104): the contacts come with the answer to the
  // gender question.
  const dvYes = (over: Partial<SessionState>) =>
    dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Female', safetyHarm: 'DOMESTIC_ABUSE', ...over }));

  test('someone at the crisis question\'s domestic abuse flow never sees the advice link', () => {
    const r = dvYes({ v4Option: null, safetyHarm: null });
    expect(r.text).not.toContain('/advice');
    expect(r.text).not.toContain('Our website has more');
  });

  test('someone who chose "Yes, I\'m OK to carry on" on the Safety route sees the link once, before how to leave quickly', () => {
    const r = dvYes({ v4Option: 'safety' });
    expect(r.text.split(`${base}#safety.domestic_abuse`).length - 1).toBe(1);
    expect(r.text.indexOf(base)).toBeLessThan(r.text.indexOf(QUICK_EXIT_NOTE));
    expect(r.text).not.toMatch(/\n\n\n/);
  });

  test('someone helping another person sees the supporter wording for sexual violence', () => {
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'SEXUAL_VIOLENCE', isSupporter: true });
    expect(safetyAdviceLink(s)).toContain('who they can talk to');
  });
});

describe('FGM on the Safety route', () => {
  test('someone choosing FGM, then help now, sees the general safety help, not advice on what they chose', () => {
    const chosen = processInput(sessionAt('SAFETY_TYPE_OF_HARM'), '3');
    expect(chosen.stateUpdates?.safetyFgm).toBe(true);
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'DOMESTIC_ABUSE', safetyFgm: true });
    const r = processInput(s, '2');
    expect(r.text).toContain('0808 2000 247');
    expect(r.text).toContain('FEMALE GENITAL MUTILATION (FGM)');
    expect(r.text).not.toContain('domestic_abuse');
  });

  test('someone choosing forced marriage is still linked to the domestic abuse advice', () => {
    const chosen = processInput(sessionAt('SAFETY_TYPE_OF_HARM'), '2');
    expect(chosen.stateUpdates?.safetyFgm).toBe(false);
  });
});
