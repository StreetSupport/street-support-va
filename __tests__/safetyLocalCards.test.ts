// The Safety route's local listings and the two sexual assault centres as the
// chat shows them (technical lead's review of #104, 2 December 2026).
// The line introducing the local listings is not a card, so it can never take
// a listing's phone number; and each centre's link opens a working page.

import { parseServiceContent } from '../components/ChatWidget';
import { createSession } from '../lib/stateMachine';
import { buildSARCInfo } from '../lib/handlers/crisis';
import { generalSafetyExit } from '../lib/handlers/safety';
import safeguardingEndpoints from '../lib/data/safeguarding-endpoints.json';

describe('Safety route local listings as cards', () => {
  const text = [
    'Here is who can help.',
    '',
    'LOCAL SERVICES',
    'These local services also work with people in this situation.',
    '',
    'First Local Service',
    '0121 000 0001',
    'https://first.example.org.uk',
    'Support for people affected by abuse.',
    '',
    'Second Local Service',
    '0121 000 0002',
  ].join('\n');

  it('the introducing line is not a card', () => {
    const cards = parseServiceContent(text).services;
    expect(cards.map(c => c.name)).toEqual(['First Local Service', 'Second Local Service']);
  });

  it('each listing keeps its own phone number', () => {
    const cards = parseServiceContent(text).services;
    expect(cards[0].phone).toContain('0121 000 0001');
    expect(cards[1].phone).toContain('0121 000 0002');
  });
});

describe('sexual assault centres: working links', () => {
  it('both centres link to their NHS service directory pages over https', () => {
    expect(safeguardingEndpoints.sarc.adult.url).toBe('https://www.nhs.uk/services/service-directory/horizon-sarc/N10988693');
    expect(safeguardingEndpoints.sarc.under_18.url).toBe('https://www.nhs.uk/services/service-directory/west-midlands-regional-children-and-young-people-sexual-assault-service/N11027005');
  });

  it('where age is not known, each centre card carries its own link', () => {
    const session = createSession('t');
    const cards = parseServiceContent('Here is who can help.' + buildSARCInfo(session)).services;
    const adult = cards.find(c => c.category === 'LOCAL SEXUAL ASSAULT REFERRAL CENTRE');
    const young = cards.find(c => c.category === 'UNDER 18 SEXUAL ASSAULT SERVICE');
    expect(adult?.website).toBe(safeguardingEndpoints.sarc.adult.url);
    expect(young?.website).toBe(safeguardingEndpoints.sarc.under_18.url);
  });
});

describe('Safety from harm exits: every national line is its own card', () => {
  // On the live assistant the modern slavery lines ran together as one paragraph,
  // with no cards and no links (Managing Director, 14 December 2026).

  it('the general exit shows each heading as cards, with nothing run into the opening text', () => {
    const session = createSession('t');
    const parsed = parseServiceContent(generalSafetyExit(session).text);
    const categories = new Set(parsed.services.map(c => c.category));
    for (const heading of [
      'DOMESTIC ABUSE',
      'SEXUAL VIOLENCE',
      'MODERN SLAVERY REFERRAL HELPLINE',
      'MODERN SLAVERY AND EXPLOITATION',
      'FORCED MARRIAGE',
      'FEMALE GENITAL MUTILATION (FGM)',
      'HOUSING OPTIONS',
    ]) {
      expect(categories).toContain(heading);
    }
    expect(parsed.intro).not.toMatch(/MODERN SLAVERY|FORCED MARRIAGE|0800/);
    // 999 stays first, above the cards.
    expect(parsed.intro.trim().startsWith('If you are in immediate danger, call 999.')).toBe(true);
  });

  it('the modern slavery lines keep their own phone numbers and links', () => {
    const session = createSession('t');
    const cards = parseServiceContent(generalSafetyExit(session).text).services;
    const referral = cards.find(c => c.category === 'MODERN SLAVERY REFERRAL HELPLINE');
    const unseen = cards.find(c => c.category === 'MODERN SLAVERY AND EXPLOITATION');
    expect(referral?.phone).toMatch(/0800/);
    expect(referral?.website).toMatch(/^https:\/\//);
    expect(unseen?.phone).toMatch(/0800/);
    expect(unseen?.website).toMatch(/^https:\/\//);
  });
});
