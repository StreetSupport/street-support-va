// Safety from harm route (Safeguarding Contract 3.3; Service Matching and
// Questions Design Note 3.6). Hard-coded, outside the crisis gate, bypasses the
// matcher and AI.

import type { GateType, SessionState } from '../lib/types';
import { createSession, processInput, interceptUnder16Age } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import { startSafetyRoute, parseSafetyChoice, isSafetyGate, generalSafetyExit } from '../lib/handlers/safety';
import { dvExitFirstShown } from '../test-utils/dvExit';
import { GALOP, MANKIND, MENS_ADVICE_LINE, NDAH, RAPE_CRISIS, RAPE_CRISIS_SCOTLAND, SDAFMH, SURVIVORS_UK, crisisQuestionFallback } from '../lib/handlers/crisis';

function sessionAt(gate: GateType, extra: Partial<SessionState> = {}): SessionState {
  return { ...createSession('test'), currentGate: gate, ...extra };
}

// Walk the route: type of harm, then OK to carry on.
function walk(harmOption: number, okOption: number, extra: Partial<SessionState> = {}) {
  let s = sessionAt('SAFETY_TYPE_OF_HARM', extra);
  const r1 = processInput(s, String(harmOption));
  s = { ...s, ...r1.stateUpdates };
  const r2 = processInput(s, String(okOption));
  return { first: r1, result: r2, session: { ...s, ...r2.stateUpdates } };
}

describe('Safety from harm route', () => {
  test('starts with the type of harm, with 999 shown first', () => {
    const r = startSafetyRoute(createSession('test'));
    expect(r.stateUpdates?.currentGate).toBe('SAFETY_TYPE_OF_HARM');
    expect(r.text.indexOf('999')).toBeGreaterThanOrEqual(0);
    expect(r.text.indexOf('999')).toBeLessThan(r.text.indexOf('Which of these'));
  });

  test('the person chooses one type of harm, then is asked if they are OK to carry on', () => {
    const { first } = walk(1, 1);
    expect(first.stateUpdates?.currentGate).toBe('SAFETY_OK_TO_CONTINUE');
  });

  test('the crisis gate gains no option', () => {
    expect(getPhrase('GATE0_CRISIS_DANGER', false)?.options).toEqual([
      'Immediate physical danger',
      'Under 16 and need protection',
      'Thoughts of harming myself',
      'Domestic abuse',
      'Sexual violence',
      'Lost home due to fire, flood, or emergency',
      'None of these apply',
    ]);
  });

  test.each([
    [1, 'someone close'],
    [2, 'pressure to marry'],
    [3, 'cutting'],
  ])('domestic abuse option %i (%s): OK to carry on goes into the crisis gate domestic abuse flow', (opt) => {
    expect(walk(opt, 1).result.stateUpdates?.currentGate).toBe('DV_GENDER_ASK');
  });

  test.each([1, 2])('domestic abuse option %i: show me help now shows help at once, with no questions', (opt) => {
    const { result, session } = walk(opt, 2);
    expect(result.sessionEnded).toBe(true);
    expect(result.options).toBeUndefined();
    expect(session.safeguardingType).toBe('DOMESTIC_ABUSE');
    expect(result.text.indexOf('999')).toBeLessThan(result.text.indexOf('National Domestic Abuse Helpline'));
    for (const l of ['National Domestic Abuse Helpline', 'ManKind Initiative', 'Galop']) expect(result.text).toContain(l);
    expect(result.text.indexOf('Galop')).toBeLessThan(result.text.indexOf('Shelter - Domestic Violence Advice'));
  });

  // FGM and sexual assault are special category information: the Yes answer is
  // the agreement to use them, so "No" shows the general safety help, every
  // national line, without using what was chosen (Managing Director, 8 December 2026).
  test('the Yes answer states agreement to use what was chosen', () => {
    expect(getPhrase('SAFETY_OK_TO_CONTINUE', false)?.options?.[0]).toBe("Yes, I'm OK to carry on, and I agree to you using this to find services");
    expect(getPhrase('SAFETY_OK_TO_CONTINUE', true)?.options?.[0]).toBe("Yes, they're OK to carry on, and they agree to you using this to find services");
  });

  test('FGM: show me help now shows the general safety help at once, with every line', () => {
    const { result, session } = walk(3, 2);
    expect(result.sessionEnded).toBe(true);
    expect(result.options).toBeUndefined();
    expect(session.safeguardingType).toBe('SAFETY_GENERAL');
    expect(session.safetyHarm).toBe('OTHER');
    expect(session.safetyFgm).toBe(false);
    for (const l of ['FEMALE GENITAL MUTILATION (FGM)', 'National Domestic Abuse Helpline', 'Rape Crisis', 'SurvivorsUK', 'FORCED MARRIAGE']) expect(result.text).toContain(l);
    expect(result.text.indexOf('999')).toBeLessThan(result.text.indexOf('National Domestic Abuse Helpline'));
  });

  // Technical lead's review of #126, 8 December 2026: declining the agreement
  // loses nothing that doesn't depend on what was chosen.
  test('FGM or sexual assault, show me help now: Housing Options and Children\'s Services where age isn\'t known', () => {
    for (const opt of [3, 4]) {
      const { result } = walk(opt, 2, { localAuthority: 'Wolverhampton' });
      expect(result.text).toContain('HOUSING OPTIONS');
      expect(result.text).toContain("CHILDREN'S SERVICES");
      expect(result.text).toContain("If you're under 18");
    }
    // A known adult isn't told "if you're under 18".
    expect(walk(4, 2, { localAuthority: 'Wolverhampton', ageCategory: '25+' }).result.text).not.toContain("CHILDREN'S SERVICES");
  });

  // Technical lead's review of #137, 9 December 2026.
  test('the general help after domestic abuse shows Children\'s Services once, not twice', () => {
    for (const la of ['Coventry', 'Wolverhampton']) {
      const t = generalSafetyExit(sessionAt('SAFETY_OK_TO_CONTINUE', { localAuthority: la, safetyHarm: 'DOMESTIC_ABUSE' })).text;
      expect(t.split("CHILDREN'S SERVICES").length - 1).toBe(1);
    }
  });

  test('the general help sets aside a sexual assault however it is reached, so nothing uses what was chosen', () => {
    const at = sessionAt('SAFETY_OK_TO_CONTINUE', { localAuthority: 'Birmingham', safetyHarm: 'SEXUAL_VIOLENCE' });
    const r = generalSafetyExit(at);
    expect(r.stateUpdates?.safetyHarm).toBe('OTHER');
    expect(r.text).not.toContain('/safety.sexual_violence');
    const fgm = generalSafetyExit(sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: 'DOMESTIC_ABUSE', safetyFgm: true, safetyHarmDetail: 'FGM' }));
    expect(fgm.stateUpdates?.safetyFgm).toBe(false);
    expect(fgm.stateUpdates?.safetyHarmDetail).toBeNull();
  });

  test('domestic abuse help now includes the local domestic abuse organisation where the area is known', () => {
    const { result } = walk(1, 2, { localAuthority: 'Wolverhampton' });
    expect(result.text).toContain('LOCAL DOMESTIC ABUSE SUPPORT');
  });

  test('a supporter sees third-person wording on the help-now exits', () => {
    for (const opt of [1, 4]) {
      const { result } = walk(opt, 2, { userType: 'SUPPORTER', isSupporter: true });
      expect(result.text).toContain('If they are in immediate danger');
      expect(result.text).toContain('They can choose who to contact');
    }
  });

  test('sexual violence: OK to carry on goes into the crisis gate sexual violence flow', () => {
    expect(walk(4, 1).result.stateUpdates?.currentGate).toBe('SA_GENDER_ASK');
  });

  test('sexual violence: show me help now shows the general safety help, with every line and the local SARC, with no questions', () => {
    const { result, session } = walk(4, 2);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('SAFETY_GENERAL');
    expect(session.safetyHarm).toBe('OTHER');
    expect(walk(4, 2, { localAuthority: 'Birmingham' }).result.text).not.toContain('/safety.sexual_violence');
    for (const l of ['Rape Crisis', 'SurvivorsUK', 'Galop', 'SEXUAL ASSAULT REFERRAL CENTRE']) expect(result.text).toContain(l);
    expect(result.text.indexOf('999')).toBeLessThan(result.text.indexOf('Rape Crisis'));
  });

  test('the options describe situations without naming the harm', () => {
    const opts = [false, true].flatMap(sup => getPhrase('SAFETY_TYPE_OF_HARM', sup)?.options ?? []);
    for (const o of opts) expect(/FGM|mutilation|forced marriage|sexual assault|rape|domestic abuse|slavery|trafficking/i.test(o)).toBe(false);
  });

  test('each option starts with different words, for voice control', () => {
    for (const sup of [false, true]) {
      const first = (getPhrase('SAFETY_TYPE_OF_HARM', sup)?.options ?? []).map(o => o.split(' ')[0]);
      expect(new Set(first).size).toBe(first.length);
    }
  });

  test.each([5, 6])('modern slavery option %i shows 999 first, then the 24/7 line before the line that closes overnight', (opt) => {
    const { result, session } = walk(opt, 2);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('MODERN_SLAVERY');
    expect(result.text.indexOf('999')).toBeLessThan(result.text.indexOf('Salvation Army'));
    expect(result.text.indexOf('Salvation Army')).toBeLessThan(result.text.indexOf('Modern Slavery & Exploitation Helpline'));
    expect(result.text).toContain('not overnight');
  });

  test('the new exits offer a way back', () => {
    expect(walk(5, 1).result.text).toContain("I'm here");
    expect(walk(7, 1).result.text).toContain("I'm here");
  });

  test('a supporter sees third-person wording on the modern slavery exit', () => {
    const { result } = walk(5, 1, { userType: 'SUPPORTER', isSupporter: true });
    expect(result.text).toContain('If they are in immediate danger');
  });

  test('if the chosen harm is somehow missing, the person still gets every line', () => {
    const s = sessionAt('SAFETY_OK_TO_CONTINUE', { safetyHarm: null });
    const r = processInput(s, '1');
    expect(r.sessionEnded).toBe(true);
    expect(r.text).toContain('National Domestic Abuse Helpline');
  });

  test('domestic abuse followed through: the exit marks the session as a domestic abuse safeguarding exit', () => {
    const { session } = walk(1, 1);
    // Female: the contacts come straight away, with the children offer after
    // them (technical lead's review of #105, 2 December 2026)
    const r = processInput(session, '1');
    expect(r.stateUpdates?.safeguardingTriggered).toBe(true);
    expect(r.stateUpdates?.safeguardingType).toBe('DOMESTIC_ABUSE');
    expect(r.text).toContain('999');
  });

  test('sexual assault followed through: the exit marks the session and shows the local SARC', () => {
    const { session } = walk(4, 1);
    // Prefer not to say: reaches the open gap (no general exit yet where gender
    // is not given); this test checks only that the exit is marked and shows the SARC.
    const r = processInput(session, '4');
    expect(r.sessionEnded).toBe(true);
    expect(r.stateUpdates?.safeguardingType).toBe('SEXUAL_VIOLENCE');
    expect(r.text).toContain('SEXUAL ASSAULT REFERRAL CENTRE');
  });

  test('something else shows every line on the route, 999 first, and the person chooses', () => {
    const { result, session } = walk(7, 1);
    expect(result.sessionEnded).toBe(true);
    expect(session.safeguardingType).toBe('SAFETY_GENERAL');
    for (const l of ['National Domestic Abuse Helpline', 'Rape Crisis', 'Modern Slavery & Exploitation Helpline', 'Salvation Army', 'Forced Marriage Unit', 'NSPCC FGM Helpline']) {
      expect(result.text).toContain(l);
    }
    expect(result.text.indexOf('999')).toBeLessThan(result.text.indexOf('National Domestic Abuse Helpline'));
  });

  // Forced marriage and FGM: the matching national line with the domestic abuse
  // lines (Managing Director, 29 November 2026).
  test.each([[2, 'Forced Marriage Unit', '020 7008 0151'], [3, 'NSPCC FGM Helpline', '0800 028 3550']])(
    'option %s, help now and through the tailored flow: the matching line is shown', (opt, name, phone) => {
      const extra = { v4Option: 'safety' as const, localAuthority: 'Wolverhampton' };
      const now = walk(opt, 2, extra).result;
      expect(now.text).toContain(name);
      expect(now.text).toContain(phone);
      expect(now.text.indexOf('National Domestic Abuse Helpline')).toBeLessThan(now.text.indexOf(name));
      // Every gender answer, through to its exit.
      for (const gender of ['1', '2', '3', '4']) {
        // The gender answer gives the exit straight away (#105 review)
        const { session } = walk(opt, 1, extra);
        const r = processInput(session, gender);
        expect([gender, r.stateUpdates?.safeguardingTriggered, r.text.includes(name), r.text.includes(phone)]).toEqual([gender, true, true, true]);
      }
    });

  test('option 1 (someone close hurting them): no forced marriage or FGM line', () => {
    const r = walk(1, 2, { v4Option: 'safety', localAuthority: 'Wolverhampton' }).result;
    expect(r.text).not.toContain('Forced Marriage Unit');
    expect(r.text).not.toContain('NSPCC FGM Helpline');
  });

  test('the Forced Marriage Unit shows its email', () => {
    expect(walk(2, 2, { v4Option: 'safety', localAuthority: 'Wolverhampton' }).result.text).toContain('fmu@fcdo.gov.uk');
    expect(walk(7, 1).result.text).toContain('fmu@fcdo.gov.uk');
  });

  test('an unclear answer asks again rather than guessing', () => {
    const s = sessionAt('SAFETY_TYPE_OF_HARM');
    expect(processInput(s, '99').stateUpdates?.currentGate).toBe('SAFETY_TYPE_OF_HARM');
  });

  test.each([
    ['I was made to have sex'],
    ['someone raped me'],
    ['he forced me to have sex'],
    ['1 and 4'],
    [''],
    ['   '],
  ])('free text "%s" is never read as a choice: the person is asked to choose', (text) => {
    const s = sessionAt('SAFETY_TYPE_OF_HARM');
    expect(parseSafetyChoice(text, getPhrase('SAFETY_TYPE_OF_HARM', false)?.options)).toBeNull();
    expect(processInput(s, text).stateUpdates?.currentGate).toBe('SAFETY_TYPE_OF_HARM');
  });

  test('a button number or the exact option text is a choice', () => {
    const opts = getPhrase('SAFETY_TYPE_OF_HARM', false)?.options;
    expect(parseSafetyChoice('4', opts)).toBe(4);
    expect(parseSafetyChoice(' sexual things were done to me without my agreement ', opts)).toBe(4);
  });

  test('both Safety gates are marked, so the chat route keeps the AI and the general escalation off them', () => {
    expect(isSafetyGate('SAFETY_TYPE_OF_HARM')).toBe(true);
    expect(isSafetyGate('SAFETY_OK_TO_CONTINUE')).toBe(true);
    expect(isSafetyGate('GATE1_INTENT')).toBe(false);
  });

  test('a supporter sees third-person wording', () => {
    const r = startSafetyRoute({ ...createSession('test'), isSupporter: true });
    expect(r.text).toContain('If they are in danger');
  });

  test('an explicit under-16 disclosure on the route goes to the under-16 exit', () => {
    const s = sessionAt('SAFETY_TYPE_OF_HARM');
    const r = interceptUnder16Age(s, "I'm 14");
    expect(r).not.toBeNull();
    expect(r!.stateUpdates?.safeguardingType).toBe('UNDER_16');
  });

  test('there is no reporting option', () => {
    for (const key of ['SAFETY_TYPE_OF_HARM', 'SAFETY_OK_TO_CONTINUE']) {
      const opts = getPhrase(key, false)?.options ?? [];
      expect(opts.some(o => /report/i.test(o))).toBe(false);
    }
  });
});

// The Safety route's help-now and general screens show the same national lines
// as the crisis question's general exits, with who each is for and when it is
// open (Managing Director, 30 November 2026).

describe('The shared national lines on the Safety route', () => {
  test('domestic abuse, help now: the four lines exactly as on the general exit', () => {
    const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { jurisdictionKnown: true, safetyHarm: 'DOMESTIC_ABUSE' }), '2');
    expect(r.text).toContain(`NATIONAL DOMESTIC ABUSE LINES\n${NDAH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`);
    expect(r.text).toContain('Monday to Friday, 10am to 4pm, not bank holidays');
    expect(r.text).toContain("see galop.org.uk for today's hours");
  });

  test('sexual violence, help now: the three lines exactly as on the general exit', () => {
    const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { jurisdictionKnown: true, safetyHarm: 'SEXUAL_VIOLENCE' }), '2');
    expect(r.text).toContain(`SEXUAL VIOLENCE\n${RAPE_CRISIS}\n\n${SURVIVORS_UK}\n\n${GALOP}`);
    expect(r.text).toContain('Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252');
  });

  test('the general Safety screen uses the same blocks, with all four domestic abuse lines', () => {
    const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { jurisdictionKnown: true, safetyHarm: 'OTHER' }), '1');
    expect(r.text).toContain(`DOMESTIC ABUSE\n${NDAH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`);
    expect(r.text).toContain(RAPE_CRISIS);
  });

  test('the helpline is called by its own name in the shared block and every phrase', () => {
    expect(NDAH.startsWith('National Domestic Abuse Helpline')).toBe(true);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { phrasebank } = require('../lib/phrasebank') as { phrasebank: Record<string, { text: string }> };
    const old = Object.entries(phrasebank).filter(([, p]) => /National Domestic Violence Helpline/.test(p.text)).map(([k]) => k);
    expect(old).toEqual([]);
  });
});

// Scotland: Scotland's Domestic Abuse and Forced Marriage Helpline in place of
// the National Domestic Abuse Helpline, Rape Crisis Scotland in place of Rape
// Crisis England & Wales (Managing Director, 1 December 2026). Men see the
// Men's Advice Line here too, which covers the UK, and on the male exit the
// Scottish helpline comes first (Managing Director, 6 December 2026).
// Jurisdiction is set from the postcode, so these sessions set it directly.

describe('Scotland: the national lines by jurisdiction', () => {
  const scot = { jurisdiction: 'SCOTLAND', jurisdictionKnown: true } as Partial<SessionState>;
  const SCOTLAND_DV = `${SDAFMH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`;

  test('the general domestic abuse exit shows the Scottish helpline, ManKind, the Men\'s Advice Line and Galop', () => {
    // The exit as first shown (#104): contacts straight away.
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { ...scot, dvGender: 'Prefer not to say' }));
    expect(r.text).toContain(`NATIONAL DOMESTIC ABUSE LINES\n${SCOTLAND_DV}`);
    expect(r.text).not.toContain('National Domestic Abuse Helpline');
    expect(r.text).not.toContain('in England and Wales');
  });

  test('the female gendered exit shows the Scottish helpline, not the England line', () => {
    // The exit as first shown (#104): contacts straight away.
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { ...scot, dvGender: 'Female' }));
    expect(r.text).toContain(`DOMESTIC ABUSE SUPPORT\n${SDAFMH}`);
    expect(r.text).not.toContain('National Domestic Abuse Helpline');
  });

  test('the male gendered exit shows the Scottish 24/7 helpline first, then ManKind and the Men\'s Advice Line', () => {
    // The exit as first shown (#104): contacts straight away.
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { ...scot, dvGender: 'Male' }));
    expect(r.text).toContain(`DOMESTIC ABUSE SUPPORT\n${SDAFMH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}`);
    expect(r.text).not.toContain('in England and Wales');
    expect(r.text).not.toContain('National Domestic Abuse Helpline');
  });

  test('the male gendered exit before the nation is known: ManKind, the Men\'s Advice Line for men anywhere, then the Scottish helpline', () => {
    // The exit as first shown (#104): contacts straight away.
    const r = dvExitFirstShown(sessionAt('DV_CHILDREN_ASK', { dvGender: 'Male' }));
    expect(r.text).toContain(`DOMESTIC ABUSE SUPPORT\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${SDAFMH}`);
    expect(r.text).not.toContain('For men in England and Wales');
  });

  test('the crisis fallback shows the Scottish helpline and Rape Crisis Scotland', () => {
    const r = crisisQuestionFallback(sessionAt('GATE0_CRISIS_DANGER', scot));
    expect(r.text).toContain(`DOMESTIC ABUSE\n${SCOTLAND_DV}`);
    expect(r.text).toContain(`SEXUAL VIOLENCE\n${RAPE_CRISIS_SCOTLAND}`);
    expect(r.text).not.toContain('National Domestic Abuse Helpline');
    expect(r.text).not.toContain('Rape Crisis England');
  });

  test('Safety route, help now: the Scottish domestic abuse and sexual violence lines', () => {
    const dv = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { ...scot, safetyHarm: 'DOMESTIC_ABUSE' }), '2');
    expect(dv.text).toContain(`NATIONAL DOMESTIC ABUSE LINES\n${SCOTLAND_DV}`);
    expect(dv.text).not.toContain('National Domestic Abuse Helpline');
    const sv = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { ...scot, safetyHarm: 'SEXUAL_VIOLENCE' }), '2');
    expect(sv.text).toContain(`SEXUAL VIOLENCE\n${RAPE_CRISIS_SCOTLAND}\n\n${SURVIVORS_UK}\n\n${GALOP}`);
    expect(sv.text).not.toContain('Rape Crisis England');
  });

  test('the general Safety screen: the Scottish domestic abuse and sexual violence lines', () => {
    const r = processInput(sessionAt('SAFETY_OK_TO_CONTINUE', { ...scot, safetyHarm: 'OTHER' }), '1');
    expect(r.text).toContain(`DOMESTIC ABUSE\n${SCOTLAND_DV}`);
    expect(r.text).toContain(`SEXUAL VIOLENCE\n${RAPE_CRISIS_SCOTLAND}`);
    expect(r.text).not.toContain('National Domestic Abuse Helpline');
    expect(r.text).not.toContain('Rape Crisis England');
  });

  // The swap is by exact text, so this catches a phrasebank change that would
  // otherwise leave the England line showing in Scotland.
  test.each([
    ['self', { userType: 'SELF' }],
    ['supporter', { userType: 'SUPPORTER', isSupporter: true }],
    ['professional', { userType: 'PROFESSIONAL', isSupporter: true }],
  ] as [string, Partial<SessionState>][])('the female sexual violence exit (%s) has Rape Crisis Scotland, not Rape Crisis England', (_who, extra) => {
    const r = processInput(sessionAt('SA_GENDER_ASK', { ...scot, ...extra }), '1');
    expect(r.text).toContain(RAPE_CRISIS_SCOTLAND);
    expect(r.text).not.toContain('Rape Crisis England');
  });
});

describe('Rape Crisis online chat stays with Rape Crisis England & Wales', () => {
  // #106 meeting #104 (independent review, 4 December 2026): the chat is for
  // people living in England or Wales (helpline check, 4 December 2026).
  const CHAT = 'Online chat: https://247sexualabusesupport.org.uk';
  test('Scotland known: the female sexual violence exit has no England and Wales chat', () => {
    const r = processInput(sessionAt('SA_GENDER_ASK', { jurisdiction: 'SCOTLAND', jurisdictionKnown: true }), '1');
    expect(r.text).toContain('Rape Crisis Scotland');
    expect(r.text).not.toContain('247sexualabusesupport');
  });

  test('nation not known: the chat line sits under England and Wales, before Rape Crisis Scotland', () => {
    const r = processInput(sessionAt('SA_GENDER_ASK'), '1');
    expect(r.text).toContain(`https://rapecrisis.org.uk\n${CHAT}`);
    expect(r.text.indexOf(CHAT)).toBeLessThan(r.text.indexOf('Rape Crisis Scotland'));
  });
});
