/**
 * The postcode lookup sends the postcode and the device's location in the body
 * of a POST, never in the address, with caching off, so neither ends up in the
 * hosting's request logs or data cache (technical lead, 6 December 2026).
 * All postcodes and coordinates are made up for the tests.
 */
import { POST } from '../app/api/location/route';

type Call = { url: string; init: RequestInit; body: string };
let calls: Call[];
let replies: unknown[];
const realFetch = global.fetch;

beforeEach(() => {
  calls = [];
  replies = [];
  global.fetch = jest.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init: init ?? {}, body: typeof init?.body === 'string' ? init.body : '' });
    const body = replies.shift();
    return Promise.resolve(new Response(JSON.stringify(body ?? { status: 200, result: [] }), { status: 200 }));
  }) as unknown as typeof fetch;
});
afterEach(() => { global.fetch = realFetch; });

async function ask(body: unknown) {
  const req = new Request('http://localhost/api/location', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const res = await POST(req as unknown as Parameters<typeof POST>[0]);
  return res.json() as Promise<Record<string, unknown>>;
}

const RESULT = { postcode: 'WV1 1AA', latitude: 52.58, longitude: -2.12, admin_district: 'City of Wolverhampton' };

describe('the postcode lookup', () => {
  test('a postcode goes in the body of an uncached POST, never in the address', async () => {
    replies.push({ status: 200, result: [{ query: 'WV11AA', result: RESULT }] });
    const out = await ask({ postcode: 'wv1 1aa' });
    expect(out).toMatchObject({ success: true, localAuthority: 'Wolverhampton', isWMCA: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.postcodes.io/postcodes');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.cache).toBe('no-store');
    expect(JSON.parse(calls[0].body)).toEqual({ postcodes: ['WV11AA'] });
  });

  test('a postcode not found is "not found", with no lookup by address', async () => {
    replies.push({ status: 200, result: [{ query: 'ZZ99ZZ', result: null }] });
    const out = await ask({ postcode: 'ZZ9 9ZZ' });
    expect(out).toMatchObject({ success: false });
    expect(calls.every(c => !c.url.includes('ZZ9'))).toBe(true);
    expect(calls).toHaveLength(1);
  });

  test.each(['Jane Smith', 'my partner hit me', 'WV1', '12345'])('"%s" is not shaped like a postcode, so it never leaves us', async (typed) => {
    const out = await ask({ postcode: typed });
    expect(out).toMatchObject({ success: false, error: 'Invalid postcode' });
    expect(calls).toHaveLength(0);
  });

  test('the reply carries no postcode', async () => {
    replies.push({ status: 200, result: [{ query: 'WV11AA', result: RESULT }] });
    expect((await ask({ postcode: 'WV1 1AA' })).postcode).toBeUndefined();
  });

  test('the device location goes in the body too, and the address never holds coordinates', async () => {
    replies.push({ status: 200, result: [{ query: {}, result: [RESULT] }] });
    const out = await ask({ latitude: 52.5812, longitude: -2.1234 });
    expect(out).toMatchObject({ success: true, localAuthority: 'Wolverhampton' });
    for (const c of calls) {
      expect(c.url).toBe('https://api.postcodes.io/postcodes');
      expect(c.init.method).toBe('POST');
      expect(c.init.cache).toBe('no-store');
    }
    expect(JSON.parse(calls[0].body)).toEqual({ geolocations: [{ longitude: -2.1234, latitude: 52.5812, limit: 1 }] });
  });

  test('nothing within 100 metres: a wider search, still by POST, marked approximate', async () => {
    replies.push({ status: 200, result: [{ query: {}, result: null }] });
    replies.push({ status: 200, result: [{ query: {}, result: [RESULT] }] });
    const out = await ask({ latitude: 52.6, longitude: -2.2 });
    expect(out).toMatchObject({ success: true, approximate: true, localAuthority: 'Wolverhampton' });
    expect(out.postcode).toBeUndefined();
    expect(calls).toHaveLength(2);
    expect(JSON.parse(calls[1].body).geolocations[0]).toMatchObject({ radius: 2000, wideSearch: true });
    expect(calls.every(c => c.url === 'https://api.postcodes.io/postcodes' && c.init.method === 'POST')).toBe(true);
  });
});
