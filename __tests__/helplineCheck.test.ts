// The helpline numbers and hours, each checked against the organisation's own
// page with the Managing Director on 4 December 2026 (release condition 4 for
// the Safety route; governance/Helpline_Check_2026-12-04.md). Each test holds
// one change that check decided, read as the person sees it: the cards the
// chat builds, what is on each card, and the number each call link dials
// (independent review of #104, 4 December 2026).

import { parseServiceContent, telHref } from '../components/ChatWidget';
import { createSession, processInput } from '../lib/stateMachine';
import { buildSARCInfo, buildGeneralSAExit, crisisQuestionFallback, RAPE_CRISIS } from '../lib/handlers/crisis';
import { buildUnder16Exit } from '../lib/handlers/shared';
import { getDVOrgs } from '../lib/serviceMatcher';
import safeguardingEndpoints from '../lib/data/safeguarding-endpoints.json';
import type { GateType, ServiceCard, SessionState } from '../lib/types';

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

function sessionAt(gate: GateType, extra: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, ...extra };
}
const AREAS = ['Birmingham', 'Solihull', 'Coventry', 'Sandwell', 'Dudley', 'Walsall', 'Wolverhampton'];
const AUDIENCES: Partial<SessionState>[] = [
  {},
  { userType: 'SUPPORTER', isSupporter: true },
  { userType: 'PROFESSIONAL' },
];
const dvExit = (localAuthority: string) =>
  processInput(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Prefer not to say', localAuthority }), '1').text;
const cards = (text: string): ServiceCard[] => parseServiceContent(text).services;
const cardNamed = (text: string, name: string) => cards(text).find(c => c.name.startsWith(name));

/** Every card a person sees has a way to reach the service, and no sentence is shown as a name. */
function expectCardsSound(text: string): void {
  for (const c of cards(text)) {
    expect({ name: c.name, reachable: !!(c.phone || c.website) }).toEqual({ name: c.name, reachable: true });
    expect(c.name).not.toMatch(/[.!?]$/);
  }
}

describe('every card on the safety screens is a real service', () => {
  test.each(AREAS)('domestic abuse exit, %s', la => expectCardsSound(dvExit(la)));

  test.each([1, 2, 3, 4])('sexual violence from the crisis question, gender option %i, age not known', opt => {
    expectCardsSound(processInput(sessionAt('SA_GENDER_ASK', { localAuthority: 'Coventry' }), String(opt)).text);
  });

  test('the general sexual violence exit', () => {
    expectCardsSound(buildGeneralSAExit({ ...createSession('t'), localAuthority: 'Walsall' }).text);
  });

  test.each(AUDIENCES.map((a, i) => [i, a] as const))('the under-16 route, audience %i', (_i, a) => {
    expectCardsSound(buildUnder16Exit({ ...createSession('t'), ...a, localAuthority: 'Walsall' }).text);
  });
});

describe('national lines', () => {
  it('Rape Crisis gives its online chat, on its own card', () => {
    const text = `Here is who can help.\n\nNATIONAL SEXUAL VIOLENCE LINES\n${RAPE_CRISIS}`;
    expect(cards(text)).toHaveLength(1);
    expect(cards(text)[0].description).toContain('Online chat: https://247sexualabusesupport.org.uk');
  });

  test.each(AUDIENCES.map((a, i) => [i, a] as const))(
    "the women's sexual violence exit gives the online chat, audience %i", (_i, a) => {
      const r = processInput(sessionAt('SA_GENDER_ASK', { ...a, localAuthority: 'Coventry' }), '1');
      expect(cardNamed(r.text, 'Rape Crisis')?.description).toContain('Online chat: https://247sexualabusesupport.org.uk');
    });

  it("the \"not sure I've understood\" screen gives the online chat", () => {
    const r = crisisQuestionFallback(sessionAt('GATE0_CRISIS_DANGER'));
    expect(r.text).toContain("I'm not sure I've understood");
    expect(r.text).toContain('Online chat: https://247sexualabusesupport.org.uk');
  });
});

describe('local domestic abuse services', () => {
  test.each(['Birmingham', 'Solihull'])("Birmingham & Solihull Women's Aid in %s: hours and the text relay, on its card", la => {
    const c = cardNamed(dvExit(la), "Birmingham & Solihull Women's Aid");
    expect(c?.phone).toBe('0808 800 0028 (Monday to Friday, 9:30am to 5pm, excluding some bank holidays)');
    expect(c?.description).toContain('Text relay for Deaf people: 18001 0808 800 0028 (Monday to Friday, 9:30am to 5pm, excluding some bank holidays)');
  });

  it('Coventry Haven: a web address that opens, weekday hours only, open to everyone', () => {
    const c = cardNamed(dvExit('Coventry'), 'Coventry Haven');
    expect(c?.description).toBe('Open to everyone');
    expect(c?.phone).toBe('0800 111 4998 (Monday to Friday, 8:30am to 5:30pm)');
    expect(c?.website).toBe('https://www.coventryhaven.co.uk');
    expect(cardNamed(dvExit('Coventry'), 'Valley House')?.phone).toBe('0800 328 9084 (24/7)');
  });

  test.each(['Sandwell', 'Dudley', 'Walsall'])("Black Country Women's Aid in %s: both phone lines, who it is for, and the text line", la => {
    const c = cardNamed(dvExit(la), "Black Country Women's Aid");
    expect(c?.phone).toBe('0121 552 6448 (24-hour line)');
    expect(c?.extraPhones).toEqual(['0121 553 0090 (office line, Monday to Friday, 9am to 5pm)']);
    expect(c?.description).toBe('For women, men and children. Advisers support women and men aged 16 and over. Text or WhatsApp: 07384 466 181 (Monday to Friday, 9am to 9pm)');
  });

  it('The Haven Wolverhampton: women and children, and its WhatsApp line, on its card', () => {
    const c = cardNamed(dvExit('Wolverhampton'), 'The Haven Wolverhampton');
    expect(c?.phone).toBe('08000 194 400 (24/7, freephone)');
    expect(c?.description).toBe('For women and children. WhatsApp: 07719 558 183 (Monday to Friday, 10am to 3pm)');
  });

  it('every web address given for a local service opens over https', () => {
    const all = (Object.values(safeguardingEndpoints.dv_local) as unknown[]).flatMap(v => (Array.isArray(v) ? v : typeof v === 'object' ? [v] : []));
    for (const o of all as { url?: string }[]) expect(o.url).toMatch(/^https:\/\//);
  });

  it('the housing results show the same hours as the check', () => {
    const hours = (la: string) => getDVOrgs(la).map(o => o.description).join(' | ');
    expect(hours('Coventry')).toContain('(Monday to Friday, 8:30am to 5:30pm)');
    expect(hours('Coventry')).not.toMatch(/Sat|Sun/);
    expect(hours('Birmingham')).toContain('(Monday to Friday, 9:30am to 5pm, excluding some bank holidays)');
    expect(hours('Solihull')).toContain('(Monday to Friday, 9:30am to 5pm, excluding some bank holidays)');
  });
});

describe('sexual assault centres', () => {
  it('Horizon: the shorter note stays on its card', () => {
    const t = 'Here is who can help.' + buildSARCInfo({ ...createSession('t'), localAuthority: 'Birmingham', ageCategory: '25+' } as SessionState);
    expect(cards(t)).toHaveLength(1);
    expect(cards(t)[0].description).toBe('Appointments only: call to book before you go. You can call yourself.');
  });

  it("the children's service: the note stays on its card, without referral rules no working source states", () => {
    const t = 'Here is who can help.' + buildSARCInfo({ ...createSession('t'), localAuthority: 'Birmingham', ageCategory: '16-17' } as SessionState);
    expect(cards(t)).toHaveLength(1);
    expect(cards(t)[0].description).toBe('Call for advice or to make an appointment before you go.');
  });

  it('where age is not known, exactly two cards, each saying who it is for, each with its note', () => {
    // In a West Midlands area, so only the two West Midlands centres (#106).
    const t = 'Here is who can help.' + buildSARCInfo({ ...createSession('t'), localAuthority: 'Birmingham' } as SessionState);
    const [adult, young] = cards(t);
    expect(cards(t)).toHaveLength(2);
    expect(adult.description).toBe('For people aged 18 and over. Appointments only: call to book before you go. You can call yourself.');
    expect(young.description).toBe("If you're under 18. Call for advice or to make an appointment before you go.");
  });
});

describe('under-16 route', () => {
  test.each(AUDIENCES.map((a, i) => [i, a] as const))(
    "the children's sexual assault service after Childline, 999 last, audience %i", (_i, a) => {
      const { text } = buildUnder16Exit({ ...createSession('t'), ...a, localAuthority: 'Walsall' });
      expect(text).toContain('UNDER 18 SEXUAL ASSAULT SERVICE\nWest Midlands Regional Children and Young People Sexual Assault Service (CYPSAS)\n0330 223 0099');
      expect(text.indexOf('Childline')).toBeLessThan(text.indexOf('UNDER 18 SEXUAL ASSAULT SERVICE'));
      expect(text.trim()).toMatch(/call 999\.$/);
      const c = cards(text).find(s => s.category === 'UNDER 18 SEXUAL ASSAULT SERVICE');
      expect(c?.phone).toBe('0330 223 0099 (24/7, 365 days)');
      expect(c?.website).toBe(safeguardingEndpoints.sarc.under_18.url);
      expect(c?.description).toBe('Call for advice or to make an appointment before you go.');
    });
});

describe('call links dial the number only', () => {
  test.each([
    ['0330 223 0099 (24/7, 365 days)', 'tel:03302230099'],
    ['0808 800 0028 (Monday to Friday, 9:30am to 5pm, excluding some bank holidays)', 'tel:08088000028'],
    ['0121 552 6448 (24-hour line)', 'tel:01215526448'],
    ['0121 553 0090 (office line, Monday to Friday, 9am to 5pm)', 'tel:01215530090'],
    ['116 123 (free, 24/7)', 'tel:116123'],
    ['0800 1111', 'tel:08001111'],
    ['111 (free, 24/7)', 'tel:111'],
    ['999', 'tel:999'],
  ])('%s', (line, href) => expect(telHref(line)).toBe(href));

  test.each(AREAS)('every call link on the domestic abuse exit in %s is a whole UK number', la => {
    for (const c of cards(dvExit(la))) {
      for (const p of [c.phone, ...(c.extraPhones ?? [])].filter((x): x is string => !!x)) {
        expect(telHref(p)).toMatch(/^tel:(0\d{9,10}|111|116\d{3}|999)$/);
      }
    }
  });
});

describe('listings without contact details', () => {
  // After a gap, a name-like line is its own card, never folded into the card
  // above it (independent review of #104, 4 December 2026).
  it("keep their own card and never take another organisation's details", () => {
    const text = [
      'Here is what I found.', '',
      'LOCAL SUPPORT',
      'National Debtline', '0808 808 4000 (free)', 'https://nationaldebtline.org', 'Free debt advice.', '',
      'Money Ready Midlands Hub', 'Money skills sessions for young people.', '',
      'Citizens Advice Birmingham', '0808 278 7963', 'https://www.citizensadvice.org.uk',
    ].join('\n');
    const names = cards(text).map(c => c.name);
    expect(names).toEqual(['National Debtline', 'Money Ready Midlands Hub', 'Citizens Advice Birmingham']);
    const debt = cards(text)[0];
    expect(debt.description).toBe('Free debt advice.');
    const money = cards(text)[1];
    expect(money.phone).toBeUndefined();
    expect(money.website).toBeUndefined();
  });
});

describe('sentences and links straight after a heading', () => {
  // A lead-in sentence is never a card of its own; it opens the card below,
  // or a card named for the section (independent review of #104, 4 December 2026).
  it('a lead-in opens the next card, which keeps its own number and link', () => {
    const text = ['Here is who can help.', '', "CHILDREN'S SERVICES",
      "For people aged 16 or 17, housing support is usually arranged through Children's Services.",
      "Example Children's Services", '0100 000 0000', 'https://example.gov.uk'].join('\n');
    expect(cards(text)).toEqual([expect.objectContaining({
      name: "Example Children's Services",
      phone: '0100 000 0000',
      website: 'https://example.gov.uk',
      description: "For people aged 16 or 17, housing support is usually arranged through Children's Services.",
    })]);
  });

  it('a lead-in with nothing after it sits on a card named for the section', () => {
    const text = ['Here is who can help.', '', 'YOUR SOCIAL WORKER OR PERSONAL ADVISER',
      'If you have a personal adviser, you can talk to them about your housing.'].join('\n');
    expect(cards(text)).toEqual([expect.objectContaining({
      name: 'Your Social Worker or Personal Adviser',
      description: 'If you have a personal adviser, you can talk to them about your housing.',
    })]);
  });

  it('a link after a lead-in stays a working link on a card named for the section', () => {
    const text = ['Here is who can help.', '', 'LEAVING CARE TEAM',
      'Your council has a leaving care team.', 'https://www.gov.uk/find-local-council'].join('\n');
    expect(cards(text)).toEqual([expect.objectContaining({
      name: 'Leaving Care Team',
      website: 'https://www.gov.uk/find-local-council',
      description: 'Your council has a leaving care team.',
    })]);
  });
});
