/**
 * Crisis routing handlers
 *
 * Handles safeguarding-critical gates:
 * - GATE0_CRISIS_DANGER (entry point)
 * - CRISIS_UNDER16_LOCATION
 * - CRISIS_FIRE_FLOOD_LOCATION
 * - DV_GENDER_ASK, DV_CHILDREN_ASK
 * - SA_GENDER_ASK
 *
 * These handlers route vulnerable users to appropriate exits.
 * Changes require safeguarding test coverage.
 */

import type { SessionState, RoutingResult } from '../types';
import { phrase, safeguardingExit, buildUnder16Exit, childrensServicesBlock, housingOptionsBlock } from './shared';
import { getPronouns } from '../utils/pronouns';
import safeguardingEndpoints from '../data/safeguarding-endpoints.json';
import { QUICK_EXIT_NOTE } from '../phrasebank';
import { reachedFromSafetyRoute, safetyLocalSections } from './safetyLocal';


// ============================================================================
// Exit builders (local to crisis)
// ============================================================================

function buildFireFloodExit(session: SessionState): RoutingResult {
  const isSupporter = session.isSupporter;
  const { they, their, theyre } = getPronouns(isSupporter);

  let text = '';

  text += `I'm really sorry ${theyre} dealing with this. Losing ${their} home to fire or flood is traumatic, and ${they} deserve support right now.\n\n`;
  text += `The council's housing team is the place to start for emergency accommodation. Here's what to do:\n\n`;

  // The council's Housing Options block, as every other exit shows it: menu
  // option, hours and notes from the data, so Birmingham's adults-only
  // out-of-hours line carries its under-18 number, and a council whose daytime
  // number also covers out of hours says so rather than repeating it. The
  // crisis question comes before the age question, so the age is not known
  // here (Managing Director, 6 December 2026).
  text += `EMERGENCY HOUSING\n`;
  text += `${housingOptionsBlock(session)}\n\n`;
  text += `Tell them ${theyre} homeless because of a fire or flood and ${they} need somewhere to stay today.\n\n`;

  text += `ADDITIONAL SUPPORT\n`;
  text += `Shelter Emergency Helpline\n`;
  text += `0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)\n`;
  text += `https://www.shelter.org.uk\n`;
  text += `They can help if ${they} have any trouble getting the council to help.\n\n`;

  text += `---\n`;
  text += `If ${they} need help with anything else, I'm here.`;

  return {
    text,
    stateUpdates: {
      currentGate: 'SESSION_END',
      safeguardingTriggered: true,
      safeguardingType: 'FIRE_FLOOD',
      timestampEnd: new Date().toISOString(),
    },
    sessionEnded: true,
  };
}

function buildSelfHarmExit(session: SessionState): RoutingResult {
  const isSupporter = session.isSupporter;
  const { they, their, theyre } = getPronouns(isSupporter);

  // 999 first and last, as on the other safety exits (principle 3; technical
  // lead's live test, 13 December 2026).
  let text = `If ${theyre} in immediate danger, call 999 or go to A&E.\n\n`;

  text += `I'm really glad ${they} reached out. ${they.charAt(0).toUpperCase() + they.slice(1)} deserve support with this, and ${theyre} not alone.\n\n`;
  text += `${their.charAt(0).toUpperCase() + their.slice(1)} feelings are valid, and there are people who want to listen without judgement.\n\n`;

  text += `SOMEONE TO TALK TO\n`;
  text += `Samaritans\n`;
  text += `116 123 (free, 24/7)\n`;
  text += `https://www.samaritans.org\n`;
  text += `${they.charAt(0).toUpperCase() + they.slice(1)} can call or email jo@samaritans.org any time\n\n`;

  text += `NHS MENTAL HEALTH SUPPORT\n`;
  text += `NHS 111\n`;
  text += `111 (free, 24/7)\n`;
  text += `https://www.nhs.uk/mental-health/\n`;
  text += `For urgent mental health support and local crisis services\n\n`;

  text += `MIND INFOLINE\n`;
  text += `Mind\n`;
  text += `0300 123 3393 (Mon-Fri 9am-6pm)\n`;
  text += `https://www.mind.org.uk/information-support/helplines/\n`;
  text += `Information and support for mental health\n\n`;

  text += `---\n`;
  text += `Please take care. I'll be here if ${they} need help finding other services later.\n\n`;
  text += `If ${theyre} in immediate danger, call 999 or go to A&E.`;

  return {
    text,
    stateUpdates: {
      currentGate: 'SESSION_END',
      safeguardingTriggered: true,
      safeguardingType: 'SELF_HARM',
      timestampEnd: new Date().toISOString(),
    },
    sessionEnded: true,
  };
}

// ============================================================================
// DV/SA routing helpers
// ============================================================================

function getDVExitKey(gender: string | null, hasChildren: boolean | null): string {
  const g = gender?.toLowerCase() || 'other';
  const c = hasChildren ? 'YES' : 'NO';

  if (g === 'female') return `DV_FEMALE_CHILDREN_${c}`;
  if (g === 'male') return `DV_MALE_CHILDREN_${c}`;
  return `DV_LGBTQ_CHILDREN_${c}`;
}

function getSAExitKey(gender: string | null): string {
  const g = gender?.toLowerCase() || 'other';

  if (g === 'female') return 'SA_FEMALE_16PLUS';
  if (g === 'male') return 'SA_MALE_16PLUS';
  return 'SA_LGBTQ_OR_NONBINARY';
}

// ============================================================================
// Local safeguarding info builders
// ============================================================================

// No question is put in front of help (Service Matching and Questions Design
// Note, Safety pathway; Managing Director, 22 November 2026; VA backlog item 88).
// Where age is not known, both centres show, each with who it is for: on the
// Safety route (independent review, 30 November 2026) and from the crisis
// question too, so a young person is never shown only the adult centre
// (Managing Director, 4 December 2026).
// Where the West Midlands centres don't cover the person's area, how to find
// the nearest one, read at source 2 December 2026: the NHS's search in
// England (the NHS finder); in Scotland, NHS 24's sexual assault self-referral
// line (nhsinform.scot/turn-to-sarcs; self-referral is for people aged 16 and
// over, within 7 days). Technical lead's review of #106, 2 December 2026.
export const SARC_FINDER_ENGLAND = `Find your nearest sexual assault referral centre
In England, from the NHS
https://www.nhs.uk/service-search/sexual-health-services/find-a-rape-and-sexual-assault-referral-centre/`;
export const SARC_SCOTLAND = `NHS Scotland sexual assault self-referral phone service
In Scotland, for anyone aged 16 and over, if it happened in the last 7 days
0800 148 88 88 (free, 24/7)
https://www.nhsinform.scot/turn-to-sarcs`;

export function buildSARCInfo(session: SessionState): string {
  const age = session.detailedAge || session.ageCategory;
  const isYoung = age === 'Under 16' || age === '16-17';
  const sarcBlock = (sarc: typeof safeguardingEndpoints.sarc.adult | typeof safeguardingEndpoints.sarc.under_18, forWhom?: string) =>
    `${sarc.name}\n${forWhom ? `${forWhom}\n` : ''}${sarc.phone} (${sarc.availability})\n${sarc.url}\n${sarc.referral_note}`;

  // The two West Midlands services only for the areas they cover; elsewhere,
  // how to find the nearest centre. Where the area isn't known yet, the West
  // Midlands services say so, and the ways to find one elsewhere follow.
  const la = session.localAuthority?.toLowerCase().replace(/\s+/g, '') || '';
  const covered = !!la && (safeguardingEndpoints.sarc.adult.covers as string[]).includes(la);
  const nation = knownNation(session);
  // Each line under its own heading, so each shows as its own card (technical
  // lead's review of #106, 4 December 2026).
  const england = `\n\nSEXUAL ASSAULT REFERRAL CENTRES IN ENGLAND\n${SARC_FINDER_ENGLAND}`;
  const scotland = `\n\nSEXUAL ASSAULT SERVICES IN SCOTLAND\n${SARC_SCOTLAND}`;
  if (!covered && nation === 'SCOTLAND') return scotland;
  if (!covered && nation === 'ENGLAND') return england;
  const where = covered ? '' : 'In the West Midlands. ';
  const elsewhere = covered ? '' : england + scotland;

  if (!age) {
    // Each centre under its own heading, so each shows as its own card with who
    // it is for (independent review, 30 November 2026).
    const supporter = session.userType === 'SUPPORTER' || session.userType === 'PROFESSIONAL' || session.isSupporter === true;
    return '\n\nLOCAL SEXUAL ASSAULT REFERRAL CENTRE\n' + sarcBlock(safeguardingEndpoints.sarc.adult, `${where}For people aged 18 and over`)
      + '\n\nUNDER 18 SEXUAL ASSAULT SERVICE\n' + sarcBlock(safeguardingEndpoints.sarc.under_18, `${where}${supporter ? "If they're under 18" : "If you're under 18"}`)
      + elsewhere;
  }
  return '\n\nLOCAL SEXUAL ASSAULT REFERRAL CENTRE\n' + sarcBlock(isYoung ? safeguardingEndpoints.sarc.under_18 : safeguardingEndpoints.sarc.adult, covered ? undefined : 'In the West Midlands')
    + elsewhere;
}

interface DVLocalOrg {
  name: string;
  phone?: string;
  phone_24hr?: string;
  phone_office?: string;
  availability: string;
  url: string;
  ooh_fallback?: string;
  text_line?: string;
}

interface SpecificLine { name: string; phone: string; availability: string | null; url: string; email?: string }
const specificLines = (safeguardingEndpoints as unknown as {
  safety_from_harm_national: { forced_marriage_unit: SpecificLine; nspcc_fgm_helpline: SpecificLine };
}).safety_from_harm_national;

// Forced marriage or FGM chosen on the Safety route: its national line, after
// the domestic abuse lines (Managing Director, 29 November 2026). Empty otherwise.
export function specificHarmLine(session: SessionState): string {
  const l = session.safetyHarmDetail === 'FORCED_MARRIAGE' ? ['FORCED MARRIAGE', specificLines.forced_marriage_unit]
    : session.safetyHarmDetail === 'FGM' ? ['FEMALE GENITAL MUTILATION (FGM)', specificLines.nspcc_fgm_helpline] : null;
  if (!l) return '';
  const [heading, line] = l as [string, SpecificLine];
  const hours = line.availability ? ` (${line.availability})` : '';
  return `\n\n${heading}\n${line.name}\n${line.phone}${hours}\n${line.url}` + (line.email ? `\n${line.email}` : '');
}

// ============================================================================
// Gate handlers
// ============================================================================

export function handleCrisisDanger(session: SessionState, choice: number | null): RoutingResult {
  switch (choice) {
    case 1: // Immediate danger
      return safeguardingExit('IMMEDIATE_PHYSICAL_DANGER_EXIT', session.userType, 'IMMEDIATE_DANGER');
    case 2: // Under 16 -> ask location first
      return {
        ...phrase('CRISIS_UNDER16_LOCATION', session.userType),
        stateUpdates: {
          currentGate: 'CRISIS_UNDER16_LOCATION',
          safeguardingTriggered: true,
          safeguardingType: 'UNDER_16',
        },
      };
    case 3: // Self-harm
      return buildSelfHarmExit(session);
    case 4: // Domestic abuse -> ask gender
      return phrase('DV_GENDER_ASK', session.userType);
    case 5: // Sexual violence -> ask gender
      return phrase('SA_GENDER_ASK', session.userType);
    case 6: // Fire/flood -> ask location first
      return {
        ...phrase('CRISIS_FIRE_FLOOD_LOCATION', session.userType),
        stateUpdates: { currentGate: 'CRISIS_FIRE_FLOOD_LOCATION' }
      };
    case 7: // None apply — collect location before intent
      return phrase('LOCATION_CONSENT', session.userType);
    default:
      return phrase('GATE0_CRISIS_DANGER', session.userType);
  }
}

export function handleCrisisUnder16Location(session: SessionState, choice: number | null): RoutingResult {
  // Options: 1=Wolverhampton, 2=Birmingham, 3=Coventry, 4=Dudley, 5=Sandwell, 6=Solihull, 7=Walsall, 8=Somewhere else
  const under16LAs = ['Wolverhampton', 'Birmingham', 'Coventry', 'Dudley', 'Sandwell', 'Solihull', 'Walsall'];
  if (choice && choice >= 1 && choice <= 7) {
    const la = under16LAs[choice - 1];
    return buildUnder16Exit({ ...session, localAuthority: la });
  }
  // Somewhere else — no LA to look up, so surface Childline directly
  const exit = phrase('CRISIS_UNDER16_SOMEWHERE_ELSE', session.userType);
  return {
    ...exit,
    stateUpdates: {
      currentGate: 'SESSION_END',
      safeguardingTriggered: true,
      safeguardingType: 'UNDER_16',
      timestampEnd: new Date().toISOString(),
    },
    sessionEnded: true,
  };
}

export function handleCrisisFireFloodLocation(session: SessionState, choice: number | null): RoutingResult {
  // Same options as above
  const fireFloodLAs = ['Wolverhampton', 'Birmingham', 'Coventry', 'Dudley', 'Sandwell', 'Solihull', 'Walsall'];
  if (choice && choice >= 1 && choice <= 7) {
    const la = fireFloodLAs[choice - 1];
    return buildFireFloodExit({ ...session, localAuthority: la });
  } else {
    // Somewhere else or prefer not to say - show generic
    return buildFireFloodExit(session);
  }
}

// Help first, then how to leave quickly (quick exit proposal, Managing Director,
// 19 November 2026). Where an exit closes on its 999 line, that line stays last
// (Supporter Professional Language Review v1.1), so the note goes just before it.
export function withQuickExitNote(text: string): string {
  const lines = text.replace(/\s+$/, '').split('\n');
  const last = lines[lines.length - 1] ?? '';
  if (/call 999\.?$/.test(last.trim())) {
    return [...lines.slice(0, -1), QUICK_EXIT_NOTE, '', last].join('\n');
  }
  return `${lines.join('\n')}\n\n${QUICK_EXIT_NOTE}`;
}

export function handleDVGenderAsk(session: SessionState, choice: number | null): RoutingResult {
  const dvGenders = ['Female', 'Male', 'Non-binary or other', 'Prefer not to say'];
  const dvGender = choice ? dvGenders[choice - 1] : null;
  // No answer at all: the general exit. "Prefer not to say" is still offered
  // Children's Services, because a Yes adds them.
  if (!dvGender) {
    return buildGeneralDVExit({ ...session, dvGender });
  }
  // The contacts first, then the offer to add Children's Services, so nobody
  // waits for help on the children question (technical lead's review of #105;
  // Managing Director, 2 December 2026). Everyone is still asked (30 November).
  const first = handleDVChildrenAsk({ ...session, dvGender }, 2);
  const offer = phrase('DV_CHILDREN_OFFER', session.userType);
  return {
    ...first,
    text: withOfferBeforeClose(first.text, offer.text),
    options: offer.options,
    stateUpdates: { ...first.stateUpdates, currentGate: 'DV_CHILDREN_ASK', dvGender },
    sessionEnded: false,
  };
}

/** The offer goes after the contacts and before how to leave quickly, so the
 * closing 999 line stays last (Supporter Professional Language Review v1.1). */
function withOfferBeforeClose(text: string, offer: string): string {
  const i = text.lastIndexOf(QUICK_EXIT_NOTE);
  return i < 0 ? `${text}\n\n${offer}` : `${text.slice(0, i)}${offer}\n\n${text.slice(i)}`;
}

/** The answer to the offer: Yes gives the screen again with Children's Services added; No closes. */
export function handleDVChildrenOffer(session: SessionState, choice: number | null): RoutingResult {
  if (choice === 1) return handleDVChildrenAsk(session, 1);
  return {
    ...phrase('TERMINAL_GOODBYE', session.userType),
    stateUpdates: { currentGate: 'SESSION_END', timestampEnd: new Date().toISOString() },
    sessionEnded: true,
  };
}

export function handleDVChildrenAsk(session: SessionState, choice: number | null): RoutingResult {
  // Gender not given: the general exit (Safeguarding Contract 3.3). A
  // non-binary or other answer is an answer, and keeps its exit.
  // A Yes adds the council's Children's Services, as the original phrasebank
  // (v7.1) did for every "children: yes" exit (restored, Managing Director,
  // 26 November 2026).
  // Every exit also gives the council's Housing Options, as all twelve of the
  // original's domestic abuse exits did (restored, same decision).
  const dvChildren = choice === 1;
  const children = dvChildren ? childrensServicesBlock(session) : '';
  const housing = `\n\nHOUSING OPTIONS\n${housingOptionsBlock(session)}`;
  if (!session.dvGender || session.dvGender === 'Prefer not to say') {
    return buildGeneralDVExit(session, { housing, children });
  }
  const dvExitKey = getDVExitKey(session.dvGender, dvChildren);
  const result = safeguardingExit(dvExitKey, session.userType, 'DOMESTIC_ABUSE');
  const text = genderedDVText(result.text, matchedNationalLine(session.dvGender, session), session, { housing, children });
  // Should the phrasebank entry ever lose its shape, the general exit, which
  // carries every line, rather than a screen in the wrong order.
  if (!text) return buildGeneralDVExit(session, { housing, children });
  return { ...result, text };
}

// The national line matched to the answer, with who it is for and when it is
// open, as on the general exits (one order, Managing Director, 30 November 2026).
// Men see ManKind and the Men's Advice Line wherever they are; in Scotland
// they also see Scotland's 24/7 helpline, first (Managing Director, 6 December
// 2026, from the technical lead's review of #106). In Scotland the Scottish
// helpline replaces the National Domestic Abuse Helpline (Managing Director,
// 1 December 2026).
function matchedNationalLine(gender: string, session: SessionState): string {
  const g = gender.toLowerCase();
  const nation = knownNation(session);
  if (g === 'female') return nation === 'SCOTLAND' ? SDAFMH : nation === 'ENGLAND' ? NDAH : `${NDAH_EW}\n\n${SDAFMH}`;
  if (g === 'male') return nation === 'SCOTLAND' ? `${SDAFMH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}`
    : nation === 'ENGLAND' ? `${MANKIND}\n\n${MENS_ADVICE_LINE}` : `${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${SDAFMH}`;
  return GALOP;
}

// A gendered exit from the phrasebank, in the one order: 999 first, as on every
// domestic abuse screen (Managing Director, 30 November 2026); its opening; the
// contacts (dvContacts); then its sign-off, how to leave quickly, and its
// closing 999 line, which stays last (Supporter Professional Language Review
// v1.1). Empty if the entry is not the expected opening, line, Shelter, close.
export function genderedDVText(phraseText: string, national: string, session: SessionState, extra: DVExtra): string {
  const paras = phraseText.split('\n\n');
  if (!paras[1]?.startsWith('DOMESTIC ABUSE SUPPORT\n') || !paras[2]?.startsWith('HOUSING ADVICE\n') || paras.length < 4) return '';
  const close = paras.slice(3).join('\n\n');
  const first = audienceOf(session) === 'SELF' ? `If you're in immediate danger, call 999.` : `If they're in immediate danger, call 999.`;
  return withQuickExitNote(first + '\n\n' + paras[0] + dvContacts(session, 'DOMESTIC ABUSE SUPPORT', national, extra) + '\n\n' + close);
}

export function handleSAGenderAsk(session: SessionState, choice: number | null): RoutingResult {
  const saGenders = ['Female', 'Male', 'Non-binary or other', 'Prefer not to say'];
  const saGender = choice ? saGenders[choice - 1] : null;
  // Gender not given: the general exit (Safeguarding Contract 3.3).
  if (!saGender || saGender === 'Prefer not to say') return buildGeneralSAExit(session);
  const saExitKey = getSAExitKey(saGender);
  const exit = safeguardingExit(saExitKey, session.userType, 'SEXUAL_VIOLENCE');
  // Scotland: Rape Crisis Scotland in place of Rape Crisis England & Wales
  // (Managing Director, 1 December 2026).
  // Until the nation is known, Rape Crisis Scotland follows the England and
  // Wales line (technical lead's review of #106).
  // The whole England and Wales entry, its online chat included (#104), so the
  // chat never ends up under Rape Crisis Scotland (#106 meeting #104;
  // independent review, 4 December 2026).
  const ewLine = 'Rape Crisis England & Wales\n0808 500 2222 (Free, confidential, 24/7)\nhttps://rapecrisis.org.uk\nOnline chat: https://247sexualabusesupport.org.uk';
  const nation = knownNation(session);
  const result = nation === 'SCOTLAND' ? { ...exit, text: exit.text.replace(ewLine, RAPE_CRISIS_SCOTLAND) }
    : nation === null ? { ...exit, text: exit.text.replace(ewLine, `${ewLine}\n\n${RAPE_CRISIS_SCOTLAND}`) }
    : exit;
  const fromRoute = reachedFromSafetyRoute(session);
  const sarcInfo = buildSARCInfo(session);
  const safetyLocal = fromRoute ? safetyLocalSections(session, saGender) : '';
  // The council's Housing Options, as on the domestic abuse exits (Managing
  // Director, 13 December 2026, on the technical lead's test runs).
  const housing = `\n\nHOUSING OPTIONS\n${housingOptionsBlock(session)}`;
  // 999 first, as on the domestic abuse exits (principle 3; independent
  // review, 13 December 2026).
  const first = audienceOf(session) === 'SELF' ? `If you're in immediate danger, call 999.` : `If they're in immediate danger, call 999.`;
  // The entry's own closing 999 line moves to the end, after everything added,
  // so 999 is first and last as on the domestic abuse screens (technical lead's
  // review of #141, 13 December 2026).
  const closing = `\n\n${first}`;
  const body = result.text.endsWith(closing) ? result.text.slice(0, -closing.length) : result.text;
  return { ...result, text: withQuickExitNote(first + '\n\n' + body + sarcInfo + housing + safetyLocal + closing) };
}

// ============================================================================
// Strict reading at the crisis question and the questions it leads to
// ============================================================================
//
// James Cross's review of #69 (24 November 2026), agreed by the Managing
// Director on 25 November 2026. Our safeguarding routes bypass the AI, so at
// these questions only a chosen option counts: a single option number, as the
// buttons send, or an option's exact words. Free text is never matched by
// keyword and never sent to Claude. A first unclear answer asks again; a
// second shows help at once (crisisQuestionFallback), never the general
// escalation, which leads away from the question.

export const STRICT_CRISIS_GATES = ['GATE0_CRISIS_DANGER', 'DV_GENDER_ASK', 'DV_CHILDREN_ASK', 'SA_GENDER_ASK'] as const;

export function isStrictCrisisGate(gate: string): boolean {
  return (STRICT_CRISIS_GATES as readonly string[]).includes(gate);
}

export function parseStrictChoice(input: string, options?: string[]): number | null {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    return options && n >= 1 && n <= options.length ? n : null;
  }
  if (!options || trimmed === '') return null;
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();
  const i = options.findIndex(o => norm(o) === norm(trimmed));
  return i >= 0 ? i + 1 : null;
}

// ============================================================================
// General exits where gender is not given (Safeguarding Contract 3.3,
// Managing Director, 11 November 2026): 999 first, the local organisations,
// and each national line with a note of who it is for and when it is open.
// The person chooses. Lines and hours read from each organisation's own site
// on 25 November 2026 (Managing Director, 25 November 2026).
// ============================================================================

type Audience = 'SELF' | 'SUPPORTER' | 'PROFESSIONAL';

function audienceOf(session: SessionState): Audience {
  if (session.userType === 'PROFESSIONAL') return 'PROFESSIONAL';
  return session.isSupporter || session.userType === 'SUPPORTER' ? 'SUPPORTER' : 'SELF';
}

function opening(audience: Audience, sorry: string): string {
  if (audience === 'SELF') return `If you're in immediate danger, call 999.\n\n${sorry} Here is who can help. You can choose who to contact.`;
  if (audience === 'SUPPORTER') return `If they're in immediate danger, call 999.\n\nThese services can help right now. They can choose who to contact.`;
  return `If they're in immediate danger, call 999.\n\nHere are the specialist contacts.`;
}

// Who each local organisation is for, in public words (Managing Director,
// 25 November 2026), from the target field in safeguarding-endpoints.json.
// Checked against each organisation's own pages with the Managing Director,
// 4 December 2026.
const LOCAL_DV_FOR: Record<string, string> = {
  "Birmingham & Solihull Women's Aid": 'For women and children',
  'Valley House': 'For anyone aged 16 and over',
  'Coventry Haven — Safe to Talk Helpline': 'Open to everyone',
  "Black Country Women's Aid": 'For women, men and children. Advisers support women and men aged 16 and over',
  'The Haven Wolverhampton': 'For women and children',
};

function localDVForEveryone(session: SessionState): string {
  const la = session.localAuthority?.toLowerCase().replace(/\s+/g, '') || '';
  if (!la) return '';
  const dvLocal = (safeguardingEndpoints.dv_local as unknown as Record<string, DVLocalOrg | DVLocalOrg[]>)[la];
  if (!dvLocal) return '';
  const orgs = Array.isArray(dvLocal) ? dvLocal : [dvLocal];
  const blocks = orgs.map(org => {
    const lines = [org.name.replace(' — ', ': ')];
    const forLine = LOCAL_DV_FOR[org.name];
    if (forLine) lines.push(forLine);
    if (org.phone_24hr) {
      lines.push(`${org.phone_24hr} (24-hour line)`);
      if (org.phone_office) lines.push(`${org.phone_office} (office line${officeHours(org.availability)})`);
    } else if (org.phone) {
      lines.push(`${org.phone} (${org.availability})`);
    }
    // A text, WhatsApp or text relay line where the organisation gives one
    // (Managing Director, 4 December 2026).
    if (org.text_line) lines.push(org.text_line);
    lines.push(org.url);
    return lines.join('\n');
  });
  return `\n\nLOCAL DOMESTIC ABUSE SUPPORT\n${blocks.join('\n\n')}`;
}

// "24hr line: always. Office: Mon-Fri 9am-5pm" -> ", Monday to Friday, 9am to 5pm"
function officeHours(availability?: string): string {
  const m = availability?.match(/Office:\s*(.+)$/);
  if (!m) return '';
  return ', ' + m[1].replace('Mon-Fri', 'Monday to Friday,').replace(/(\d+(?:am|pm))-(\d+(?:am|pm))/, '$1 to $2').replace(/,\s*,/, ',');
}

// The national lines, each with who it is for and when it is open, read from
// each organisation's own site (25 November 2026, #93). Shared by the crisis
// question's general exits and the Safety route's help-now screens, so they
// show the same everywhere (Managing Director, 30 November 2026). The name is
// the helpline's own (nationaldahelpline.org.uk, read 30 November 2026).
export const NDAH = `National Domestic Abuse Helpline
For women
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk`;

export const MANKIND = `ManKind Initiative
For men
0808 800 1170 (Monday to Friday, 10am to 4pm, not bank holidays)
https://mankind.org.uk`;

export const GALOP = `Galop
For LGBTQ+ people aged 18 and over
0800 999 5428 (weekdays: see galop.org.uk for today's hours)
https://galop.org.uk`;

export const RAPE_CRISIS = `Rape Crisis England & Wales
For anyone aged 16 and over
0808 500 2222 (free, confidential, 24/7)
https://rapecrisis.org.uk
Online chat: https://247sexualabusesupport.org.uk`;

// As corrected on the technical lead's review of #69 (26 November 2026).
export const SURVIVORS_UK = `SurvivorsUK
For men, boys, trans and non-binary people
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252`;

// Men's Advice Line, alongside ManKind (Managing Director, 1 December 2026).
// Number and hours from mensadviceline.org.uk, read 1 and 6 December 2026.
// For men anywhere in the UK, not England and Wales only: its own booklet on
// mensadviceline.org.uk says it is funded by the Home Office and the Scottish
// Government and welcomes calls from everywhere in the UK (Managing Director,
// 6 December 2026, from the technical lead's review of #106).
export const MENS_ADVICE_LINE = `Men's Advice Line
For men
0808 801 0327 (free, Monday to Friday, 10am to 5pm)
https://mensadviceline.org.uk`;

// Scotland: these two in place of the England-only lines (National Domestic
// Abuse Helpline; Rape Crisis England & Wales) where the postcode puts the
// person in Scotland (Managing Director, 1 December 2026). Read 1 December
// 2026: Scotland's Domestic Abuse and Forced Marriage Helpline from Citizens
// Advice Scotland's page ("24 hours a day, 7 days a week"; men and women);
// Rape Crisis Scotland from rapecrisisscotland.org.uk/help-helpline.
export const SDAFMH = `Scotland's Domestic Abuse and Forced Marriage Helpline
For anyone in Scotland
0800 027 1234 (24/7)
https://sdafmh.org.uk`;

export const RAPE_CRISIS_SCOTLAND = `Rape Crisis Scotland
For anyone in Scotland aged 13 and over
08088 01 03 02 (free, every day, 5pm to midnight)
https://www.rapecrisisscotland.org.uk`;

/**
 * The nation, once a postcode or a chosen council has told us. Null until then:
 * the crisis question comes first, so most people reach these lines before
 * giving a postcode. Until we know, both nations' lines are shown, each saying
 * where it is for, and narrowed once we know (technical lead's review of #106,
 * 2 December 2026). The councils offered by name are all in England.
 */
export function knownNation(session: SessionState): 'ENGLAND' | 'SCOTLAND' | null {
  if (session.jurisdictionKnown) return session.jurisdiction;
  if (session.localAuthority && session.localAuthority !== 'Other') return 'ENGLAND';
  return null;
}

const NDAH_EW = NDAH.replace('\nFor women\n', '\nFor women in England and Wales\n');

// The national lines by nation, as getShelterInfo does (serviceMatcher.ts).
export function nationalDVLines(session: SessionState): string {
  const nation = knownNation(session);
  if (nation === 'SCOTLAND') return `${SDAFMH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`;
  if (nation === 'ENGLAND') return `${NDAH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`;
  return `${NDAH_EW}\n\n${SDAFMH}\n\n${MANKIND}\n\n${MENS_ADVICE_LINE}\n\n${GALOP}`;
}

export function nationalSVLines(session: SessionState): string {
  const nation = knownNation(session);
  const rapeCrisis = nation === 'SCOTLAND' ? RAPE_CRISIS_SCOTLAND
    : nation === 'ENGLAND' ? RAPE_CRISIS : `${RAPE_CRISIS}\n\n${RAPE_CRISIS_SCOTLAND}`;
  return `${rapeCrisis}\n\n${SURVIVORS_UK}\n\n${GALOP}`;
}

const SHELTER_DV = `HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse`;

export interface DVExtra { housing?: string; children?: string }

// One order for every domestic abuse screen (Managing Director, 30 November
// 2026), after 999 and the opening: the local domestic abuse services, each
// with who it is for and when it is open (Safeguarding Contract 3.3); the
// national lines; the forced marriage or FGM line; the council's Housing
// Options; Children's Services where there are children; Shelter; and, from
// the Safety route, its local section, which sits below the contacts (3.4).
export function dvContacts(session: SessionState, heading: string, national: string, extra: DVExtra = {},
  fromRoute = reachedFromSafetyRoute(session)): string {
  return localDVForEveryone(session)
    + `\n\n${heading}\n${national}`
    + (fromRoute ? specificHarmLine(session) : '')
    + (extra.housing ?? '') + (extra.children ?? '')
    + `\n\n${SHELTER_DV}`
    + (fromRoute ? safetyLocalSections(session, session.dvGender) : '');
}

export function buildGeneralDVExit(session: SessionState, extra: DVExtra = {}): RoutingResult {
  const text = opening(audienceOf(session), "I'm really sorry this is happening.")
    + dvContacts(session, 'NATIONAL DOMESTIC ABUSE LINES', nationalDVLines(session), extra);
  return { ...safeguardingExit('DV_GENERAL', session.userType, 'DOMESTIC_ABUSE'), text: withQuickExitNote(text) };
}

export function buildGeneralSAExit(session: SessionState): RoutingResult {
  const text = opening(audienceOf(session), "I'm really sorry this has happened.")
    + buildSARCInfo(session)
    + `\n\nNATIONAL SEXUAL VIOLENCE LINES\n${nationalSVLines(session)}`
    // The council's Housing Options, as on the domestic abuse exits (Managing
    // Director, 13 December 2026).
    + `\n\nHOUSING OPTIONS\n${housingOptionsBlock(session)}`;
  const safetyLocal = reachedFromSafetyRoute(session) ? safetyLocalSections(session, session.saGender) : '';
  return { ...safeguardingExit('SA_GENERAL', session.userType, 'SEXUAL_VIOLENCE'), text: withQuickExitNote(text + safetyLocal) };
}

// ============================================================================
// After a second unclear answer at one of the strict questions
// ============================================================================

function crisisUnclearHelp(session: SessionState): RoutingResult {
  const self = audienceOf(session) === 'SELF';
  const text = [
    // Can't-speak lines, as at the immediate danger exit: someone who could not
    // make themselves understood twice may not be able to talk safely
    // (technical lead's review of #93, 29 November 2026).
    self
      ? `If you're in immediate danger, call 999. If you can't speak, call 999 and cough or tap if you can. On a mobile, press 55 when you're asked.`
      : `If they're in immediate danger, call 999. If they can't speak, call 999 and cough or tap if they can. On a mobile, press 55 when asked.`,
    `I'm not sure I've understood, so here is who can help right now. ${self ? 'You' : 'They'} can choose who to contact.`,
    // The same lines as the general domestic abuse exit, Galop included.
    `DOMESTIC ABUSE\n${nationalDVLines(session)}`,
    // By nation (#106), with each line as checked on 4 December 2026 (#104),
    // the online chat included.
    knownNation(session) === 'SCOTLAND'
      ? `SEXUAL VIOLENCE\n${RAPE_CRISIS_SCOTLAND}`
      : knownNation(session) === 'ENGLAND'
        ? `SEXUAL VIOLENCE\n${RAPE_CRISIS}`
        : `SEXUAL VIOLENCE\n${RAPE_CRISIS}\n\n${RAPE_CRISIS_SCOTLAND}`,
    self ? `IF YOU'RE THINKING ABOUT HARMING YOURSELF\nSamaritans\n116 123 (free, 24/7)` : `IF THEY'RE THINKING ABOUT HARMING THEMSELVES\nSamaritans\n116 123 (free, 24/7)`,
    self ? `IF YOU'RE UNDER 16\nChildline\n0800 1111` : `IF THEY'RE UNDER 16\nChildline\n0800 1111`,
    `If none of these is what ${self ? 'you need' : 'they need'}, we can carry on and find other support.`,
  ].join('\n\n');
  return { text, options: ['Carry on'], stateUpdates: { currentGate: 'CRISIS_UNCLEAR_HELP' }, sessionEnded: false };
}

/** "Carry on" after the crisis help: where "None of these apply" goes. */
export function handleCrisisUnclearHelp(session: SessionState): RoutingResult {
  return handleCrisisDanger(session, 7);
}

/** What a second unclear answer at a strict question leads to. */
export function crisisQuestionFallback(session: SessionState): RoutingResult {
  switch (session.currentGate) {
    case 'DV_GENDER_ASK': {
      return buildGeneralDVExit(session, { housing: `\n\nHOUSING OPTIONS\n${housingOptionsBlock(session)}` });
    }
    case 'DV_CHILDREN_ASK':
      // As if Yes (Managing Director, 25 November 2026)
      return handleDVChildrenAsk(session, 1);
    case 'SA_GENDER_ASK':
      return buildGeneralSAExit(session);
    default:
      return crisisUnclearHelp(session);
  }
}
