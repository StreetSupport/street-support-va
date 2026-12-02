// The shared national lines as the chat shows them: one card per line
// (technical lead's review of #93, 1 December 2026). A line with a link or a
// phone number in it stays on the card above and never starts a new card.

import { parseServiceContent } from '../components/ChatWidget';
import { createSession } from '../lib/stateMachine';
import { buildGeneralSAExit, buildGeneralDVExit, RAPE_CRISIS, SURVIVORS_UK, GALOP } from '../lib/handlers/crisis';

const names = (text: string) =>
  parseServiceContent(text).services
    .filter(s => s.category.startsWith('NATIONAL'))
    .map(s => s.name);

describe('national lines as cards', () => {
  it('sexual violence lines: Rape Crisis, SurvivorsUK and Galop, each with its own details', () => {
    const text = `Here is who can help.\n\nNATIONAL SEXUAL VIOLENCE LINES\n${RAPE_CRISIS}\n\n${SURVIVORS_UK}\n\n${GALOP}`;
    const cards = parseServiceContent(text).services;
    expect(cards.map(c => c.name)).toEqual(['Rape Crisis England & Wales', 'SurvivorsUK', 'Galop']);
    const survivors = cards[1];
    expect(survivors.phone).toContain('0808 801 0332');
    expect(survivors.description).toContain('Webchat every day');
    expect(survivors.description).toContain('0786 003 1252');
    const galop = cards[2];
    expect(galop.phone).toContain('0800 999 5428');
    expect(galop.website).toBe('https://galop.org.uk');
  });

  it("the crisis question's general sexual violence exit gives the same three cards", () => {
    const session = { ...createSession('t'), jurisdictionKnown: true };
    const { text } = buildGeneralSAExit(session);
    expect(names(text)).toEqual(['Rape Crisis England & Wales', 'SurvivorsUK', 'Galop']);
  });

  it('the general domestic abuse exit keeps one card per line', () => {
    const session = { ...createSession('t'), jurisdictionKnown: true };
    const { text } = buildGeneralDVExit(session);
    expect(names(text)).toEqual(['National Domestic Abuse Helpline', 'ManKind Initiative', "Men's Advice Line", 'Galop']);
  });
});
