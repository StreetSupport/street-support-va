// The helpline numbers and hours, each checked against the organisation's own
// page with the Managing Director on 4 December 2026 (release condition 4 for
// the Safety route). Each test holds one change that check decided.

import { parseServiceContent } from '../components/ChatWidget';
import { createSession, processInput } from '../lib/stateMachine';
import { buildSARCInfo, RAPE_CRISIS } from '../lib/handlers/crisis';
import { buildUnder16Exit } from '../lib/handlers/shared';
import safeguardingEndpoints from '../lib/data/safeguarding-endpoints.json';
import type { GateType, SessionState } from '../lib/types';

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

function sessionAt(gate: GateType, extra: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, ...extra };
}
const dvExit = (localAuthority: string) =>
  processInput(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Prefer not to say', localAuthority }), '1').text;
const card = (text: string, name: string) =>
  parseServiceContent(text).services.find(s => s.name.startsWith(name));

describe('national lines', () => {
  it('Rape Crisis gives its online chat, on the same card', () => {
    expect(RAPE_CRISIS).toContain('Online chat: https://247sexualabusesupport.org.uk');
    const c = card(`Here is who can help.\n\nNATIONAL SEXUAL VIOLENCE LINES\n${RAPE_CRISIS}`, 'Rape Crisis');
    expect(c?.phone).toContain('0808 500 2222');
    expect(parseServiceContent(`Here is who can help.\n\nNATIONAL SEXUAL VIOLENCE LINES\n${RAPE_CRISIS}`).services).toHaveLength(1);
  });
});

describe('local domestic abuse services', () => {
  it("Birmingham & Solihull Women's Aid: hours with bank holidays, and the text relay line", () => {
    for (const la of ['Birmingham', 'Solihull']) {
      const t = dvExit(la);
      expect(t).toContain('0808 800 0028 (Monday to Friday, 9:30am to 5pm, excluding some bank holidays)');
      expect(t).toContain('Text relay for Deaf people: 18001 0808 800 0028 (Monday to Friday, 9:30am to 5pm, excluding bank holidays)');
    }
  });

  it('Coventry Haven: a web address that opens, weekday hours only, open to everyone', () => {
    const t = dvExit('Coventry');
    expect(t).toContain('Coventry Haven: Safe to Talk Helpline\nOpen to everyone\n0800 111 4998 (Monday to Friday, 8:30am to 5:30pm)\nhttps://www.coventryhaven.co.uk');
    expect(t).not.toMatch(/Sat|Sun|10am to 1pm/);
  });

  it("Black Country Women's Aid: men supported directly, and the text or WhatsApp line, in each borough", () => {
    for (const la of ['Sandwell', 'Dudley', 'Walsall']) {
      const t = dvExit(la);
      expect(t).toContain("For women, men and children. Advisers support women and men aged 16 and over");
      expect(t).toContain('Text or WhatsApp: 07384 466 181 (Monday to Friday, 9am to 9pm)');
      expect(t).not.toContain('office line to be referred');
    }
  });

  it('The Haven Wolverhampton: women and children, and its WhatsApp line', () => {
    const t = dvExit('Wolverhampton');
    expect(t).toContain('The Haven Wolverhampton\nFor women and children\n08000 194 400 (24/7, freephone)\nWhatsApp: 07719 558 183 (Monday to Friday, 10am to 3pm)');
    expect(t).not.toContain('including LGBTQ+ people');
  });

  it('a text, WhatsApp or relay line stays on its own service card', () => {
    const c = card(dvExit('Wolverhampton'), 'The Haven Wolverhampton');
    expect(c?.phone).toContain('08000 194 400');
    expect(parseServiceContent(dvExit('Wolverhampton')).services.filter(s => /WhatsApp/.test(s.name))).toHaveLength(0);
  });

  it('every web address given for a local service opens over https', () => {
    const all = (Object.values(safeguardingEndpoints.dv_local) as unknown[]).flatMap(v => (Array.isArray(v) ? v : typeof v === 'object' ? [v] : []));
    for (const o of all as { url?: string }[]) expect(o.url).toMatch(/^https:\/\//);
  });
});

describe('sexual assault centres', () => {
  it('Horizon: the shorter note', () => {
    const t = buildSARCInfo({ ...createSession('t'), ageCategory: '25+' } as SessionState);
    expect(t).toContain('Appointments only: call to book before you go. You can call yourself.');
    expect(t).not.toContain('without police involvement');
  });

  it("the children's service: the note no longer gives referral rules no working source states", () => {
    const t = buildSARCInfo({ ...createSession('t'), ageCategory: '16-17' } as SessionState);
    expect(t).toContain('Call for advice or to make an appointment before you go.');
    expect(t).not.toContain('Under 13 must be referred');
  });

  it('Blue Sky stays off every screen', () => {
    const t = buildSARCInfo(createSession('t'));
    expect(t).not.toContain('Blue Sky');
  });
});

describe('under-16 route', () => {
  it("shows the children's sexual assault service in a West Midlands area", () => {
    const { text } = buildUnder16Exit({ ...createSession('t'), localAuthority: 'Walsall' });
    expect(text).toContain('UNDER 18 SEXUAL ASSAULT SERVICE\nWest Midlands Regional Children and Young People Sexual Assault Service (CYPSAS)\n0330 223 0099');
    expect(text.indexOf('Childline')).toBeLessThan(text.indexOf('UNDER 18 SEXUAL ASSAULT SERVICE'));
    expect(text.trim()).toMatch(/999/);
  });

  it('the service shows as its own card', () => {
    const { text } = buildUnder16Exit({ ...createSession('t'), localAuthority: 'Coventry' });
    const c = parseServiceContent(text).services.find(s => s.category === 'UNDER 18 SEXUAL ASSAULT SERVICE');
    expect(c?.phone).toContain('0330 223 0099');
    expect(c?.website).toBe(safeguardingEndpoints.sarc.under_18.url);
  });
});
