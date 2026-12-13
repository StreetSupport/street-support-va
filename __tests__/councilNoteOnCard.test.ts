/**
 * A note under the council's number stays on the council's card, with the
 * council's link (James Cross, review of #104, 6 December 2026). A note
 * without a full stop read as the name of a new card, which took the link.
 */
import { createSession, processInput } from '../lib/stateMachine';
import { parseServiceContent } from '../components/ChatWidget';
import type { SessionState } from '../lib/types';

const fireFlood = (option: string): string => {
  const s: SessionState = { ...createSession('t'), currentGate: 'CRISIS_FIRE_FLOOD_LOCATION' };
  return processInput(s, option).text;
};

describe('the council card keeps its note and its link', () => {
  test('Solihull: no card is named after the note, and the council card has the link', () => {
    const cards = parseServiceContent(fireFlood('6')).services;
    expect(cards.some(c => /transfers to out-of-hours/i.test(c.name))).toBe(false);
    const council = cards.find(c => /solihull/i.test(c.name));
    expect(council?.website).toBeTruthy();
  });
});
