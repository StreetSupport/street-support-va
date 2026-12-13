/**
 * Both nations' lines until a postcode tells us which, the sexual assault
 * centres by area, and Shelter's and StreetLink's lines by nation (technical
 * lead's review of #106, 2 December 2026). All sessions are made up.
 */

import { createSession } from '../lib/stateMachine';
import {
  buildGeneralDVExit, buildGeneralSAExit, buildSARCInfo, knownNation,
  NDAH, SDAFMH, RAPE_CRISIS, RAPE_CRISIS_SCOTLAND, SARC_FINDER_ENGLAND, SARC_SCOTLAND,
} from '../lib/handlers/crisis';
import { shelterHours } from '../lib/serviceMatcher';
import { phrasebank } from '../lib/phrasebank';
import { parseServiceContent } from '../components/ChatWidget';
import type { SessionState } from '../lib/types';

const session = (extra: Partial<SessionState> = {}): SessionState => ({ ...createSession('t'), ...extra });

let logSpy: jest.SpyInstance;
beforeEach(() => { logSpy = jest.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => logSpy.mockRestore());

describe('the nation', () => {
  test('is not known from the starting value alone', () => {
    expect(knownNation(session())).toBeNull();
  });
  test('is known once a postcode has said so, or a council has been chosen', () => {
    expect(knownNation(session({ jurisdiction: 'SCOTLAND', jurisdictionKnown: true }))).toBe('SCOTLAND');
    expect(knownNation(session({ localAuthority: 'Walsall' }))).toBe('ENGLAND');
  });
});

describe('national lines before the nation is known', () => {
  test('domestic abuse: both helplines, each saying where it is for, as separate cards', () => {
    const { text } = buildGeneralDVExit(session());
    expect(text).toContain('National Domestic Abuse Helpline\nFor women in England and Wales\n0808 2000 247');
    expect(text).toContain(SDAFMH);
    const names = parseServiceContent(text).services.map(s => s.name);
    expect(names).toContain('National Domestic Abuse Helpline');
    expect(names).toContain("Scotland's Domestic Abuse and Forced Marriage Helpline");
  });

  test('sexual violence: Rape Crisis England & Wales and Rape Crisis Scotland', () => {
    const { text } = buildGeneralSAExit(session());
    expect(text).toContain(RAPE_CRISIS);
    expect(text).toContain(RAPE_CRISIS_SCOTLAND);
  });

  test('once known, only the one nation\'s lines', () => {
    const scot = buildGeneralDVExit(session({ jurisdiction: 'SCOTLAND', jurisdictionKnown: true })).text;
    expect(scot).toContain(SDAFMH);
    expect(scot).not.toContain('National Domestic Abuse Helpline');
    const eng = buildGeneralDVExit(session({ jurisdictionKnown: true })).text;
    expect(eng).toContain(NDAH);
    expect(eng).not.toContain(SDAFMH);
  });
});

describe('sexual assault referral centres by area', () => {
  test('a West Midlands area: its centre, and nothing for elsewhere', () => {
    const text = buildSARCInfo(session({ localAuthority: 'Walsall' }));
    expect(text).toContain('Horizon SARC');
    expect(text).not.toContain(SARC_FINDER_ENGLAND);
  });

  test('elsewhere in England: how to find the nearest centre, not a West Midlands one', () => {
    const text = buildSARCInfo(session({ localAuthority: 'Leeds', jurisdictionKnown: true }));
    expect(text).toContain(SARC_FINDER_ENGLAND);
    expect(text).not.toContain('Horizon SARC');
  });

  test('in Scotland: the NHS 24 self-referral line, not a West Midlands one', () => {
    const text = buildSARCInfo(session({ localAuthority: 'Edinburgh', jurisdiction: 'SCOTLAND', jurisdictionKnown: true }));
    expect(text).toContain(SARC_SCOTLAND);
    expect(text).not.toContain('Horizon SARC');
    expect(text).not.toContain('CYPSAS');
  });

  test('area not known yet: the West Midlands centre says so, and the ways to find one elsewhere follow', () => {
    const text = buildSARCInfo(session());
    // Age not known either, so both centres show (#104), each saying where it is (#106).
    expect(text).toContain('Horizon SARC\nIn the West Midlands. For people aged 18 and over\n');
    expect(text.indexOf(SARC_FINDER_ENGLAND)).toBeGreaterThan(text.indexOf('Horizon SARC'));
    expect(text).toContain(SARC_SCOTLAND);
  });
});

describe('Shelter and StreetLink by nation', () => {
  test("each Shelter helpline's own hours", () => {
    expect(shelterHours('ENGLAND')).toContain('8am to 5pm');
    expect(shelterHours('SCOTLAND')).toBe('free, Monday to Friday 9am to 5pm; closed on bank holidays');
  });

  test('no phrase points anyone to a StreetLink app', () => {
    const app = Object.entries(phrasebank).filter(([, p]) => /StreetLink app/.test(p.text)).map(([k]) => k);
    expect(app).toEqual([]);
  });

});

describe('a Scottish postcode, then a different area', () => {
  // Technical lead's review of #106, 6 December 2026: Scotland's lines stayed
  // beside Birmingham's own services.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { handleLocationConfirm, handleLocationOutsideWMCA } = require('../lib/handlers/location');
  const scot = { jurisdiction: 'SCOTLAND', jurisdictionKnown: true, localAuthority: 'Glasgow City' } as Partial<SessionState>;
  test.each([
    ['"Let me select a different area" after a detected area', handleLocationConfirm],
    ['choosing a different area after one outside the West Midlands', handleLocationOutsideWMCA],
  ])('%s: the nation is cleared with the area', (_label, handler) => {
    const r = handler(session(scot), 2);
    expect(r.stateUpdates.jurisdiction).toBe('ENGLAND');
    expect(r.stateUpdates.jurisdictionKnown).toBe(false);
    expect(r.stateUpdates.localAuthority).toBeNull();
  });
});
