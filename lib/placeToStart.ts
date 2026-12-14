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
  if (place.text) s += `${place.text}\n`;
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

export function placesText(places: PlaceToStart[], reason: PlaceToStartReason, supporter: boolean): string {
  const shown = places.slice(0, MAX_SHOWN);
  // Under a heading, so the chat shows each place as a card (Managing
  // Director, 14 December 2026: they showed as one block of plain text).
  return `${placeToStartLead(reason, supporter)}\n\nPLACES TO START\n${shown.map(placeCard).join('')}`;
}
