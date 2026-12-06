// Where the West Midlands centres don't cover the area, each way of finding a
// centre shows as its own card, before and after a postcode (technical lead's
// review of #106, 4 December 2026).

import { parseServiceContent } from '../components/ChatWidget';
import { createSession } from '../lib/stateMachine';
import { buildSARCInfo } from '../lib/handlers/crisis';

const cards = (text: string) => parseServiceContent('Here is who can help.' + text).services;
const ENGLAND_FINDER = 'https://www.nhs.uk/service-search/sexual-health-services/find-a-rape-and-sexual-assault-referral-centre/';

describe('sexual assault centres outside the West Midlands, as cards', () => {
  it('before a postcode: the England finder and the Scotland line are separate cards', () => {
    const c = cards(buildSARCInfo(createSession('t'), true));
    const england = c.find(x => x.category === 'SEXUAL ASSAULT REFERRAL CENTRES IN ENGLAND');
    const scotland = c.find(x => x.category === 'SEXUAL ASSAULT SERVICES IN SCOTLAND');
    expect(england?.website).toBe(ENGLAND_FINDER);
    expect(england?.phone ?? null).toBeNull();
    expect(scotland?.phone).toContain('0800 148 88 88');
    expect(scotland?.website).toBe('https://www.nhsinform.scot/turn-to-sarcs');
  });

  it('after an English postcode outside the West Midlands: the England finder is a card, not plain text', () => {
    const s = { ...createSession('t'), localAuthority: 'Leeds', jurisdiction: 'ENGLAND' as const, jurisdictionKnown: true };
    const c = cards(buildSARCInfo(s));
    expect(c).toHaveLength(1);
    expect(c[0].website).toBe(ENGLAND_FINDER);
  });

  it('after a Scottish postcode: NHS 24 Scotland is a card with its number', () => {
    const s = { ...createSession('t'), localAuthority: 'Glasgow City', jurisdiction: 'SCOTLAND' as const, jurisdictionKnown: true };
    const c = cards(buildSARCInfo(s));
    expect(c).toHaveLength(1);
    expect(c[0].phone).toContain('0800 148 88 88');
  });
});
