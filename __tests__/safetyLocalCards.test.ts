// The Safety route's local listings and the two sexual assault centres as the
// chat shows them (technical lead's review of #104, 2 December 2026).
// The line introducing the local listings is not a card, so it can never take
// a listing's phone number; and each centre's link opens a working page.

import { parseServiceContent } from '../components/ChatWidget';
import { createSession } from '../lib/stateMachine';
import { buildSARCInfo } from '../lib/handlers/crisis';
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
    const cards = parseServiceContent('Here is who can help.' + buildSARCInfo(session, true)).services;
    const adult = cards.find(c => c.category === 'LOCAL SEXUAL ASSAULT REFERRAL CENTRE');
    const young = cards.find(c => c.category === 'UNDER 18 SEXUAL ASSAULT SERVICE');
    expect(adult?.website).toBe(safeguardingEndpoints.sarc.adult.url);
    expect(young?.website).toBe(safeguardingEndpoints.sarc.under_18.url);
  });
});
