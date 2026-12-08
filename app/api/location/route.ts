import { NextRequest, NextResponse } from 'next/server';

/**
 * Postcode and Geolocation API
 * 
 * Uses postcodes.io (free, no API key required)
 * 
 * Endpoints:
 * - POST with { postcode } → lookup postcode, return lat/lon/Local Authority
 * - POST with { latitude, longitude } → reverse geocode, return Local Authority
 */

// WMCA Local Authority names (core names without "City of" prefix)
const WMCA_NAMES = ['wolverhampton', 'birmingham', 'coventry', 'dudley', 'sandwell', 'solihull', 'walsall'];

// Normalize LA name - remove "City of" prefix for cleaner display
function normalizeLocalAuthority(adminDistrict: string): string {
  if (!adminDistrict) return '';
  return adminDistrict.replace(/^City of /i, '').trim();
}

// Check if LA is in WMCA region - simple substring match
function isInWMCA(adminDistrict: string): boolean {
  if (!adminDistrict) return false;
  const normalized = adminDistrict.toLowerCase();
  return WMCA_NAMES.some(name => normalized.includes(name));
}

// The country postcodes.io returns with each result, so Scotland gets its own
// lines after a postcode (technical lead's review of #106, 4 December 2026).
function isScotlandCountry(country: unknown): boolean {
  return country === 'Scotland';
}

// The postcode and the device's location go in the body of a POST, never in
// the address, and nothing is cached: an address ends up in the hosting's
// request logs for a day and in its data cache (technical lead, 6 December
// 2026). postcodes.io's bulk lookups take a body; its terminated-postcode and
// outcode lookups take the value in the address only, so they are not used. A
// postcode that has gone is "not found", and the person can choose their area.
const POSTCODES_URL = 'https://api.postcodes.io/postcodes';
// The shape of a full UK postcode, spaces removed. Nothing reads the postcode
// back from this reply, so it isn't returned (technical lead's review of #134).
const POSTCODE_SHAPE = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/;

interface PostcodeResult { latitude: number; longitude: number; admin_district: string; country?: string }

async function lookUp(body: unknown): Promise<unknown[] | null> {
  const response = await fetch(POSTCODES_URL, {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const data = await response.json() as { result?: { result: unknown }[] };
  return Array.isArray(data.result) ? data.result.map(r => r.result) : null;
}

function found(result: PostcodeResult, extra: Record<string, unknown> = {}) {
  return NextResponse.json({
    success: true,
    latitude: result.latitude,
    longitude: result.longitude,
    localAuthority: normalizeLocalAuthority(result.admin_district),
    isWMCA: isInWMCA(result.admin_district),
    // Scotland gets its own lines after a postcode (technical lead's review of
    // #106); the bulk result carries the country too (review of #134).
    isScotland: isScotlandCountry(result.country),
    ...extra,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { postcode, latitude, longitude } = body;

    // Route 1: Postcode lookup
    if (postcode) {
      const cleanPostcode = String(postcode).replace(/\s+/g, '').toUpperCase();
      // Only something shaped like a UK postcode leaves us. If someone types
      // their name or what is happening to them into the postcode box, it stays
      // here and they get the same "not valid" reply (technical lead's review of
      // #134, 8 December 2026).
      if (!POSTCODE_SHAPE.test(cleanPostcode)) return NextResponse.json({ success: false, error: 'Invalid postcode' });
      const results = await lookUp({ postcodes: [cleanPostcode] });
      const result = results?.[0] as PostcodeResult | null | undefined;
      if (result) return found(result);
      return NextResponse.json({ success: false, error: results ? 'Postcode not found' : 'Invalid postcode' });
    }

    // Route 2: Reverse geocoding from coordinates. The nearest postcode within
    // 100 metres; if none, a wider search (up to 2,000 metres, then postcodes.io's
    // wide search), marked approximate.
    if (latitude !== undefined && longitude !== undefined) {
      const near = await lookUp({ geolocations: [{ longitude, latitude, limit: 1 }] });
      const nearest = (near?.[0] as PostcodeResult[] | null | undefined)?.[0];
      if (nearest) return found(nearest);
      if (near === null) return NextResponse.json({ success: false, error: 'Could not determine location' });

      const wide = await lookUp({ geolocations: [{ longitude, latitude, limit: 1, radius: 2000, wideSearch: true }] });
      const widest = (wide?.[0] as PostcodeResult[] | null | undefined)?.[0];
      if (widest) return found(widest, { approximate: true });

      return NextResponse.json({
        success: false,
        error: 'Location not in UK or could not be determined'
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Please provide either a postcode or coordinates'
    });

  } catch (error) {
    console.error('Postcode API error:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({
      success: false,
      error: 'Service temporarily unavailable'
    });
  }
}
