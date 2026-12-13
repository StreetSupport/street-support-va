/**
 * Local sections on the Safety from harm results screen (Managing Director,
 * 20 November 2026). One screen: these go below the contacts already shown,
 * which never change.
 *
 * - 16 and 17 year olds: the local Children's Services contact, with out of
 *   hours where held, from housing-pathway-endpoints.json. No new contact data.
 * - Everyone: matched local V4 Safety from harm listings, read live with the
 *   same cap and fixed-file fallback as housing (serviceMatcher.ts). Where the
 *   read fails, times out or finds nothing, the section is left out.
 * - In the seven West Midlands councils: a link to the website's advice on the
 *   harm chosen, with its approved line and no short answer (1 December 2026).
 *
 * The immediate danger exit and the under-16 exit never reach this: they are
 * built elsewhere and never start the read (liveReadGates.ts).
 *
 * Changes require safeguarding test coverage.
 */

import type { SessionState } from '../types';
import { toUserProfile } from '../types';
import { getPhrase } from '../phrasebank';
import { getSafetyFromHarmServices } from '../serviceMatcher';
import { childrenServicesData } from './shared';
import { areaSlug, questionUrl, adviceHomeUrl } from '../data/websiteAdvice';

function isSupporterAudience(session: SessionState): boolean {
  return session.userType === 'SUPPORTER' || session.isSupporter === true;
}

// 16 and 17 year olds; and, on the domestic abuse and sexual violence results,
// anyone whose age is not known, with "if you're under 18" (Managing Director,
// 22 November 2026; VA backlog item 88).
function childrensServices16To17(session: SessionState): string {
  const age = session.detailedAge || session.ageCategory;
  const unknownOnHarm = !age && (session.safetyHarm === 'DOMESTIC_ABUSE' || session.safetyHarm === 'SEXUAL_VIOLENCE');
  if (age !== '16-17' && !unknownOnHarm) return '';
  const la = session.localAuthority?.toLowerCase().replace(/\s+/g, '') || '';
  const cs = childrenServicesData[la];
  if (!cs) return '';
  const key = unknownOnHarm ? 'SAFETY_CHILDRENS_SERVICES_IF_UNDER_18' : 'SAFETY_16_17_CHILDRENS_SERVICES';
  const lead = getPhrase(key, isSupporterAudience(session))?.text ?? '';
  // The council's name first, so it is the card's title; the lead line is its
  // description (independent review, 30 November 2026).
  let text = `CHILDREN'S SERVICES\n${cs.name}\n${lead}\n${cs.phone}`;
  if (cs.phoneOOH) text += ` (out of hours: ${cs.phoneOOH})`;
  text += `\n${cs.website}`;
  return text;
}

// On the general safety help, Children's Services with "if you're under 18"
// wherever the person's age is not known, as the domestic abuse and sexual
// violence results show it, so choosing help now loses nothing (technical
// lead's review of #126, 8 December 2026). 16 and 17 year olds already get it
// from safetyLocalSections.
export function childrensServicesIfAgeUnknown(session: SessionState): string {
  if (session.detailedAge || session.ageCategory) return '';
  const la = session.localAuthority?.toLowerCase().replace(/\s+/g, '') || '';
  const cs = childrenServicesData[la];
  const supporter = isSupporterAudience(session);
  const lead = getPhrase('SAFETY_CHILDRENS_SERVICES_IF_UNDER_18', supporter)?.text ?? '';
  if (!cs) return `CHILDREN'S SERVICES\n${supporter ? 'Their' : 'Your'} local council's Children's Services\n${lead}\nhttps://www.gov.uk/find-local-council`;
  let text = `CHILDREN'S SERVICES\n${cs.name}\n${lead}\n${cs.phone}`;
  if (cs.phoneOOH) text += ` (out of hours: ${cs.phoneOOH})`;
  text += `\n${cs.website}`;
  return text;
}

function localListings(session: SessionState, gender: string | null): string {
  const profile = { ...toUserProfile(session), gender };
  const services = getSafetyFromHarmServices(session.safetyHarm, profile);
  if (services.length === 0) return '';
  const lead = getPhrase('SAFETY_LOCAL_SERVICES_INTRO', isSupporterAudience(session))?.text ?? '';
  const lines = services.map(svc => {
    let s = svc.name;
    if (svc.phone) s += `\n${svc.phone}`;
    if (svc.website) s += `\n${svc.website}`;
    if (svc.description) s += `\n${svc.description}`;
    return s;
  });
  return [`LOCAL SERVICES\n${lead}`, ...lines].join('\n\n');
}

// `gender` is the answer the person gave on this route, where one was asked;
// otherwise the one already given. Only an explicit Male or Female can hide a
// women-only or men-only listing (hard gate B).
export function safetyLocalSections(session: SessionState, gender?: string | null): string {
  const g = gender !== undefined ? gender : (session.detailedGender || session.gender);
  const parts = [childrensServices16To17(session), localListings(session, g ?? null), safetyAdviceLink(session)].filter(Boolean);
  return parts.length ? '\n\n' + parts.join('\n\n') : '';
}

// The website's advice on the harm the person chose, as a link with the approved
// line and no short answer from the website, after the help (Managing Director,
// 1 December 2026; Service Matching and Questions Design Note, section 17). Only
// on the Safety route's results, never at the crisis question, and only where the
// website has advice pages for the area. Nothing is read from the website here.
// "Something else" links to the website's safety page (Managing Director,
// 1 December 2026).
const SAFETY_ADVICE: Record<string, { id: string; line: string }> = {
  DOMESTIC_ABUSE: { id: 'safety.domestic_abuse', line: 'SAFETY_ADVICE_DOMESTIC_ABUSE' },
  SEXUAL_VIOLENCE: { id: 'safety.sexual_violence', line: 'SAFETY_ADVICE_SEXUAL_VIOLENCE' },
  MODERN_SLAVERY: { id: 'safety.exploitation', line: 'SAFETY_ADVICE_EXPLOITATION' },
};

export function safetyAdviceLink(session: SessionState): string {
  const slug = areaSlug(session.localAuthority);
  // FGM: the website has no page on it yet, so no link (Managing Director,
  // 1 December 2026). The help on the screen is unchanged.
  if (!slug || session.safetyFgm) return '';
  const match = session.safetyHarm ? SAFETY_ADVICE[session.safetyHarm] : undefined;
  const url = match ? questionUrl(slug, match.id) : `${adviceHomeUrl(slug)}/safety`;
  const lead = getPhrase(match ? match.line : 'SAFETY_ADVICE_GENERAL', isSupporterAudience(session))?.text;
  return lead ? `${lead}\n${url}` : url;
}

// The crisis gate's domestic abuse and sexual violence flows, when reached from
// the Safety route ("Yes, I'm OK to carry on"), end on the Safety results screen.
export function reachedFromSafetyRoute(session: SessionState): boolean {
  return session.v4Option === 'safety' && !!session.safetyHarm;
}
