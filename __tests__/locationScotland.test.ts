// /api/location says whether the place is in Scotland, from the country
// postcodes.io returns (technical lead's review of #106, 4 December 2026), in
// the bulk lookups' reply shape (technical lead's review of #134, 8 December 2026).

import { POST } from '../app/api/location/route';

const respond = (body: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);
const call = async (body: unknown) => (await POST(new Request('http://x/api/location', { method: 'POST', body: JSON.stringify(body) }) as never)).json();

afterEach(() => jest.restoreAllMocks());

describe('location lookup: Scotland', () => {
  it('a Scottish postcode sets isScotland', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => respond({ status: 200, result: [{ query: 'G11AA', result: { latitude: 55.8, longitude: -4.2, admin_district: 'Glasgow City', postcode: 'G1 1AA', country: 'Scotland' } }] }));
    const r = await call({ postcode: 'G1 1AA' });
    expect(r.isScotland).toBe(true);
  });

  it('an English postcode does not', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => respond({ status: 200, result: [{ query: 'B11AA', result: { latitude: 52.5, longitude: -1.9, admin_district: 'Birmingham', postcode: 'B1 1AA', country: 'England' } }] }));
    const r = await call({ postcode: 'B1 1AA' });
    expect(r.isScotland).toBe(false);
  });

  it('a location shared from the device sets it too', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => respond({ status: 200, result: [{ query: {}, result: [{ latitude: 55.9, longitude: -3.2, admin_district: 'City of Edinburgh', postcode: 'EH1 1AA', country: 'Scotland' }] }] }));
    const r = await call({ latitude: 55.9, longitude: -3.2 });
    expect(r.isScotland).toBe(true);
  });
});
