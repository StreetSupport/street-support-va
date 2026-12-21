// What a person is shown when a place to start is offered (design paper 3.5).
//
// When: on the "not sure where to start" route, after the age question, where
// they asked for someone in person, could not name what is wrong, or named
// something with no topic to send them to. Never in crisis, at a safeguarding
// exit, on the housing route or for anyone under 16: none of those reach this
// route (the under-16 answer takes the under-16 exit first).
//
// 16 and 17 year olds: youth provision in their borough first, instead of a
// place to start, for safeguarding reasons. A place to start only where the
// borough has none (Managing Director, 30 November 2026).
//
// At most five, counted as results (3.5). Where none is near, the caller
// shows the honest line and the first question again.

import type { SessionState } from './types';
import endpointsData from './data/housing-pathway-endpoints.json';
import youthData from './data/youth-provision-16-17.json';
import { normalizeLA } from './serviceMatcher';
import { distanceKm, placeToStartPage, type PlaceToStart } from './data/placesToStart';
import { placeToStartLead, youthProvisionLead, type PlaceToStartReason } from './noticing';

export const MAX_SHOWN = 5;

export interface YouthEntry {
  name: string;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  hours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

interface Navigator extends YouthEntry {
  ageMin?: number | null;
  ageMax?: number | null;
}

/**
 * Youth provision for 16 and 17 year olds in the borough: the youth navigators
 * in the endpoints file whose ages cover 16 and 17, then the youth provision
 * file. Matched by borough, not by distance (Managing Director, 30 November 2026).
 */
export function youthProvisionFor(localAuthority: string | null): YouthEntry[] {
  const la = normalizeLA(localAuthority);
  if (!la) return [];
  const endpoint = (endpointsData as unknown as Record<string, { navigatorOrgs?: Navigator[] }>)[la];
  const navigators = (endpoint?.navigatorOrgs ?? []).filter(
    n => n.ageMin != null && n.ageMax != null && n.ageMin <= 16 && n.ageMax >= 17,
  );
  const extra = ((youthData as unknown as Record<string, YouthEntry[]>)[la] ?? []);
  return [...navigators, ...extra].map(({ name, description, phone, email, website, address, hours, latitude, longitude }) => ({
    name, description, phone, email, website, address, hours, latitude, longitude,
  }));
}

function km(value: number): string {
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} km away`;
}

/** One youth provision card. The distance shows only where both points are known. */
export function youthCard(entry: YouthEntry, session: Pick<SessionState, 'latitude' | 'longitude'>): string {
  let s = `${entry.name}\n`;
  if (entry.phone) s += `${entry.phone}\n`;
  if (entry.email) s += `${entry.email}\n`;
  if (entry.website) s += `${entry.website}\n`;
  if (entry.address) s += `${entry.address}\n`;
  if (entry.hours) s += `${entry.hours}\n`;
  if (entry.latitude != null && entry.longitude != null && session.latitude != null && session.longitude != null) {
    s += `${km(distanceKm(session.latitude, session.longitude, entry.latitude, entry.longitude))}\n`;
  }
  if (entry.description) s += `${entry.description}\n`;
  return s + '\n';
}

/** One place to start card: heading, who it is only for, text, address, distance, its page. */
export function placeCard(place: PlaceToStart): string {
  let s = `${place.title}\n`;
  if (place.title !== place.orgName) s += `${place.orgName}\n`;
  if (place.restriction) s += `${place.restriction}\n`;
  // One block: a blank line inside the text would start a new card in the chat
  // (technical lead's review of #146).
  if (place.text) s += `${place.text.replace(/\n\s*\n/g, '\n')}\n`;
  if (place.address) s += `${place.address}\n`;
  s += `${km(place.distanceKm)}\n`;
  // The lead says "walk in or ring", so the number and hours go on the card
  // where the address has them (technical lead's review of #102).
  if (place.phone) s += `${place.phone}\n`;
  if (place.hours) s += `${place.hours}\n`;
  s += `${placeToStartPage()}${place.id}\n`;
  return s + '\n';
}

export function youthProvisionText(entries: YouthEntry[], session: SessionState): string {
  const shown = entries.slice(0, MAX_SHOWN);
  return `${youthProvisionLead(session.isSupporter)}\n\n${shown.map(e => youthCard(e, session)).join('')}`;
}

/** What the person has told us that a place to start's group depends on. */
export type PersonForPlaces = Partial<Pick<SessionState, 'gender' | 'detailedGender' | 'hasChildren' | 'pregnant'>>;

/** Whether the person has told us they're in this group. Only a plain answer counts. */
export function knownToBeIn(group: string | null | undefined, person: PersonForPlaces): boolean {
  const gender = (person.detailedGender || person.gender || '').trim().toLowerCase();
  if (group === 'women') return gender === 'female';
  if (group === 'men') return gender === 'male';
  if (group === 'families') return person.hasChildren === true || person.pregnant === true;
  return false;
}

/**
 * Open-to-everyone places first, then places for particular groups, each nearest
 * first, as the read orders them. A place for a group the person has told us
 * they're in counts as open to them, so it keeps its place by distance
 * (Managing Director, 21 December 2026, on the technical lead's question in
 * the review of #146: a woman's nearest women-only place shouldn't come last).
 */
export function orderForPerson(places: PlaceToStart[], person: PersonForPlaces): PlaceToStart[] {
  const later = (p: PlaceToStart) => Number(!!p.restriction && !knownToBeIn(p.restrictionGroup, person));
  return [...places].sort((a, b) => later(a) - later(b) || a.distanceKm - b.distanceKm);
}

export function placesText(places: PlaceToStart[], reason: PlaceToStartReason, supporter: boolean, person: PersonForPlaces = {}): string {
  const shown = orderForPerson(places, person).slice(0, MAX_SHOWN);
  // Under a heading, so the chat shows each place as a card (Managing
  // Director, 14 December 2026: they showed as one block of plain text).
  return `${placeToStartLead(reason, supporter)}\n\nPLACES TO START\n${shown.map(placeCard).join('')}`;
}
