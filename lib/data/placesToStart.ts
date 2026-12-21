// Places to start: the read from the platform, and the pool for one request.
//
// Mirrors the website's /api/places-to-start (camlambert2000/streetsupport-
// platform-web, feat/place-to-start-pages-2026-11-20, read 30 November 2026):
// - PlacesToStart with Publish exactly "show at the switch", where at least
//   one address is within the radius ($geoWithin with $centerSphere, which
//   needs no index);
// - the organisation from ServiceProviders by Key, published organisations
//   only.
// The card's heading is Title and the text underneath is Text; everything
// under Internal is never read (technical lead, 26 November 2026). A phone
// number and hours, where an address carries them (Addresses[].Telephone and
// Hours, which the website reads after #444), come from the address shown,
// the nearest (technical lead's review of #102, 6 December 2026); the card
// also links to the place to start's own page.
//
// Radius: 5 km, the same as services, and never widened (Managing Director,
// 13 and 30 November 2026). Same database, connection and read-only user as
// the services read (platformServices.ts). Where the read fails, times out or
// finds nothing, no place to start is offered and the honest line is shown.

import { AsyncLocalStorage } from 'node:async_hooks';
import { DB_NAME, getClient } from './platformServices';
import { DEFAULT_RADIUS_KM, FailureMemory, TtlCache, cacheKey, withTimeout } from './platformMapping';
import { placeToStartShown } from './v4Categories';
import { websiteUrl } from './websiteAdvice';

export const PLACE_TO_START_RADIUS_KM = DEFAULT_RADIUS_KM;
export const EARTH_RADIUS_KM = 6371;
// Where each place to start has its own page on the website. It follows
// VA_WEBSITE_URL, as the advice links do (#114), so on staging it opens the
// v4-copy preview, where these pages exist (technical lead's review of #102,
// 6 December 2026). Unset, it is streetsupport.net.
export function placeToStartPage(): string {
  return `${websiteUrl()}/find-help/place-to-start/`;
}

export interface PlaceToStart {
  id: string;
  title: string;
  text: string | null;
  orgName: string;
  // Who it is only for, where it is restricted ("For women only").
  restriction: string | null;
  // The group behind that label ("women", "men", "families"...), so the order
  // can tell when someone has told us they're in it. Null where open to everyone.
  restrictionGroup?: string | null;
  address: string;
  distanceKm: number;
  // From the address shown (the nearest within the radius), where it has one.
  phone: string | null;
  hours: string | null;
}

export type PlacesPool = { status: 'ready'; places: PlaceToStart[] } | { status: 'unavailable' };

// Who a place to start is for, keyed by PlacesToStart.ListingId. The same
// labels as the website (src/data/placeToStartRestrictions.ts, fork commit
// b95481c, 1 December 2026), so the assistant and the website say the same
// thing:
// - "only for" reads "For ... only"; "designed for" reads "For ...", with no
//   "only" (Managing Director, 1 December 2026).
// - Women's places to start are for women only (decision 59), except Walsall
//   Connected Women, designed for women: its text says it "supports residents"
//   (Managing Director, 6 December 2026). Aspiring Futures
//   is for women and young people (decision 62). Every family hub network
//   carries the families entry (one class, 20 November 2026). Pioneer Group's
//   Men's Wellbeing Group is for men only, as its row in the record (technical
//   lead's review of pipeline #267, 6 December 2026).
// A label only: it is shown on the card and filters nothing. Temporary until
// every document carries Restriction (the admin's place to start editor, and
// the one-off API script place-to-start-restrictions.ts): see restrictionFor.
const WOMEN_ONLY = 'For women only';
const MEN_ONLY = 'For men only';
const WOMEN = 'For women';
const VETERANS = 'For veterans';
const FAMILIES = 'For parents and families';

export const PLACE_TO_START_RESTRICTIONS: Record<string, string> = {
  'royal-british-legion#PTS-LD-royal-british-legion-04': VETERANS,
  'royal-british-legion#PTS-LD-royal-british-legion-05': VETERANS,
  'royal-british-legion#PTS-LD-royal-british-legion-06': VETERANS,
  'aspiring-futures-cic#PTS-LD-aspiring-futures-cic-04': 'For women and young people',
  'fwt-a-centre-for-women#PTS-organisation': WOMEN_ONLY,
  'the-women-and-families-resource-centre-wfrc#PTS-LD-the-women-and-families-resource-centre-wfrc-03': WOMEN_ONLY,
  'walsall-black-sisters-collective#PTS-LD-walsall-black-sisters-collective-04': WOMEN,
  'pioneergroup#PTS-LD-pioneergroup-11': MEN_ONLY,
  'family-hub-network-dudley#O1': FAMILIES,
  'birmingham-family-hubs#PTS-confirm-first': FAMILIES,
  'coventry-family-hubs#PTS-organisation': FAMILIES,
  'sandwell-family-hubs#PTS-organisation': FAMILIES,
  'sandwell-family-hubs#PTS-confirm-first': FAMILIES,
  'solihull-family-hubs#PTS-organisation': FAMILIES,
  'walsall-family-hubs#PTS-organisation': FAMILIES,
  'wolverhampton-best-start-family-hubs#PTS-organisation': FAMILIES,
  'wolverhampton-best-start-family-hubs#PTS-confirm-first': FAMILIES,
  'home-start-birmingham#L1': 'For families with at least one child under 5',
  'bardsley-youth-project#PTS-LD-bardsley-youth-project-02': 'For young people aged 16 to 25',
};

// The group behind each label in the list above, as the website's entries
// (src/data/placeToStartRestrictions.ts).
const GROUP_FOR_LABEL: Record<string, string> = {
  [WOMEN_ONLY]: 'women',
  [WOMEN]: 'women',
  'For women and young people': 'women',
  [MEN_ONLY]: 'men',
  [VETERANS]: 'veterans',
  [FAMILIES]: 'families',
  'For families with at least one child under 5': 'families',
  'For young people aged 16 to 25': 'young-people',
};

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface RawAddress {
  StreetLine1?: string;
  StreetLine2?: string;
  StreetLine3?: string;
  StreetLine4?: string;
  City?: string;
  Postcode?: string;
  Location?: { coordinates?: number[] };
  Telephone?: unknown;
  Hours?: unknown;
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

export interface RawPlaceToStart {
  _id: unknown;
  OrganisationKey?: string;
  ListingId?: string;
  Title?: string;
  Text?: string;
  Publish?: string;
  Addresses?: RawAddress[];
  // Written by the admin's place to start editor: who it is for (null where open to everyone), and who saved it.
  Restriction?: { group?: unknown; groupName?: unknown; label?: unknown } | null;
  ModifiedBy?: unknown;
}

/**
 * Who a place to start is for: the document's own Restriction label first. Once a place to start has been
 * saved in the admin (ModifiedBy is set), the document is the answer even where it is open to everyone.
 * Otherwise the list above, as before. The same rule as the website (restrictionForDocument).
 */
export function restrictionFor(doc: RawPlaceToStart): string | null {
  // Only a whole Restriction (group, groupName and label), as the website's
  // restrictionForDocument, so the two can't drift (technical lead's review of #142).
  const r = doc.Restriction;
  const label = r && typeof r === 'object' && typeof r.group === 'string' && typeof r.groupName === 'string' ? text(r.label) : null;
  if (label) return label;
  if (typeof doc.ModifiedBy === 'string' && doc.ModifiedBy !== '') return null;
  return PLACE_TO_START_RESTRICTIONS[doc.ListingId ?? ''] ?? null;
}

/** The group a place to start is for: the document's own Restriction first, then the list above. */
export function restrictionGroupFor(doc: RawPlaceToStart): string | null {
  const r = doc.Restriction;
  if (r && typeof r === 'object' && typeof r.group === 'string' && typeof r.groupName === 'string' && text(r.label)) {
    return r.group;
  }
  const label = restrictionFor(doc);
  return label ? GROUP_FOR_LABEL[label] ?? null : null;
}

function addressLine(a: RawAddress): string {
  const street = [a.StreetLine1, a.StreetLine2, a.StreetLine3, a.StreetLine4]
    .filter((l): l is string => typeof l === 'string' && l.trim() !== '')
    .map(l => l.trim());
  const end = [a.City, a.Postcode].filter((l): l is string => typeof l === 'string' && l.trim() !== '').join(' ');
  return [...street, end].filter(Boolean).join(', ');
}

/**
 * Turn the documents and their organisations into places, nearest first.
 * Pure, so it is tested without a database. Shown only where Publish is
 * "show at the switch", the organisation is published and an address is
 * within the radius.
 */
export function mapPlaces(
  docs: RawPlaceToStart[],
  orgNames: Map<string, string>,
  latitude: number,
  longitude: number,
  radiusKm: number = PLACE_TO_START_RADIUS_KM,
): PlaceToStart[] {
  const places: PlaceToStart[] = [];
  for (const doc of docs) {
    // Checked again here, so the rule holds whatever the query returns.
    if (!placeToStartShown(doc)) continue;
    const orgName = orgNames.get(doc.OrganisationKey ?? '');
    if (!orgName) continue;
    const near = (doc.Addresses ?? [])
      .map(a => {
        const c = a.Location?.coordinates;
        const km = Array.isArray(c) && c.length === 2 && typeof c[0] === 'number' && typeof c[1] === 'number'
          ? distanceKm(latitude, longitude, c[1], c[0])
          : Infinity;
        return { a, km };
      })
      .filter(x => x.km <= radiusKm)
      .sort((x, y) => x.km - y.km);
    if (near.length === 0) continue;
    places.push({
      id: String(doc._id),
      title: (doc.Title ?? '').trim() || orgName,
      text: doc.Text && doc.Text.trim() ? doc.Text.trim() : null,
      orgName,
      restriction: restrictionFor(doc),
      restrictionGroup: restrictionGroupFor(doc),
      address: addressLine(near[0].a),
      distanceKm: near[0].km,
      // From the address shown only, so the number and times always belong
      // to the place the card sends someone to (independent review).
      phone: text(near[0].a.Telephone),
      hours: text(near[0].a.Hours),
    });
  }
  // Places open to everyone first, then places for particular groups, each
  // nearest first: someone sees the places sure to fit them before those that
  // may not (Managing Director, 14 December 2026, after a family hub came first
  // for someone who hadn't mentioned children). Only the first five are shown,
  // so where more than five are nearby, places for particular groups are the
  // ones left off (technical lead's review of #146). placesText then lifts a
  // place whose group the person has told us they're in (orderForPerson).
  return places.sort((a, b) => Number(!!a.restriction) - Number(!!b.restriction) || a.distanceKm - b.distanceKm);
}

const cache = new TtlCache<PlacesPool>();
const failures = new FailureMemory();

export async function loadPlacesToStartNear(
  latitude: number,
  longitude: number,
  radiusKm: number = PLACE_TO_START_RADIUS_KM,
): Promise<PlacesPool> {
  const key = cacheKey(latitude, longitude, radiusKm);
  const cached = cache.get(key);
  if (cached) return cached;
  if (failures.recentlyFailed()) return { status: 'unavailable' };
  try {
    const pool = await withTimeout(readNear(latitude, longitude, radiusKm));
    failures.clear();
    cache.set(key, pool);
    return pool;
  } catch (err) {
    failures.recordFailure();
    // Categorical only: no coordinates, no connection details.
    console.error('[VA] Places to start read failed:', err instanceof Error ? err.name : 'unknown');
    return { status: 'unavailable' };
  }
}

async function readNear(latitude: number, longitude: number, radiusKm: number): Promise<PlacesPool> {
  const client = await getClient();
  const db = client.db(DB_NAME);
  const docs = (await db
    .collection('PlacesToStart')
    .find(
      {
        Publish: 'show at the switch',
        'Addresses.Location': { $geoWithin: { $centerSphere: [[longitude, latitude], radiusKm / EARTH_RADIUS_KM] } },
      },
      { projection: { _id: 1, OrganisationKey: 1, ListingId: 1, Title: 1, Text: 1, Publish: 1, Addresses: 1, Restriction: 1, ModifiedBy: 1 } },
    )
    .toArray()) as RawPlaceToStart[];
  const keys = Array.from(new Set(docs.map(d => d.OrganisationKey).filter((k): k is string => !!k)));
  const providers = keys.length
    ? await db
        .collection('ServiceProviders')
        .find({ Key: { $in: keys }, IsPublished: true }, { projection: { _id: 0, Key: 1, Name: 1 } })
        .toArray()
    : [];
  const orgNames = new Map<string, string>();
  for (const p of providers) orgNames.set(String(p.Key), String(p.Name ?? '').trim());
  return { status: 'ready', places: mapPlaces(docs, orgNames, latitude, longitude, radiusKm) };
}

// The pool for one request, kept apart from the services pool so a turn that
// reads only places to start never reads services, and the other way round.
const storage = new AsyncLocalStorage<PlacesPool | null>();

export function runWithPlacesPool<T>(pool: PlacesPool | null, fn: () => T): T {
  return storage.run(pool, fn);
}

export function getPlacesPool(): PlacesPool | null {
  return storage.getStore() ?? null;
}
