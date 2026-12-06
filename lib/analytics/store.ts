// The store for totals (VA backlog item 107). Monthly totals by council area,
// in a database of their own, written by a user that can only add to them.
//
// Off unless VA_ANALYTICS is "on" and VA_ANALYTICS_MONGODB_URI is set. Keep it
// off until the Data Minimisation Note and the Analytics Contract amendment
// are ratified, and the store's hosting, access, backups and deletion are
// recorded (Managing Director, 6 December 2026).
//
// The connection string is never logged, and is not the VA's read-only
// MONGODB_URI: that user reads the platform and must not write.

import { MongoClient, type AnyBulkWriteOperation } from 'mongodb';
import type { Tally } from './tallies';

export const DB_NAME = 'va_analytics';
export const COLLECTION = 'monthly_totals';
const TIMEOUT_MS = 3000;

export function isAnalyticsEnabled(): boolean {
  return process.env.VA_ANALYTICS === 'on' && !!process.env.VA_ANALYTICS_MONGODB_URI;
}

// The month the conversation ended, UTC. The only time kept.
export function periodOf(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export interface TotalDoc {
  _id: string;
  period: string;
  area: string;
  tally: string;
  values: Record<string, string>;
  n: number;
}

/** One upsert per total: add 1, creating it at 0 if new. */
export function operationsFor(period: string, area: string, tallies: Tally[]): AnyBulkWriteOperation<TotalDoc>[] {
  return tallies.map(({ tally, values }) => {
    const v = values as Record<string, string>;
    const key = Object.keys(v).sort().map(k => `${k}=${v[k]}`).join(';');
    return {
      updateOne: {
        filter: { _id: `${period}|${area}|${tally}|${key}` },
        update: { $inc: { n: 1 }, $setOnInsert: { period, area, tally, values: v } },
        upsert: true,
      },
    };
  });
}

let clientPromise: Promise<MongoClient> | null = null;

function getClient(): Promise<MongoClient> {
  const uri = process.env.VA_ANALYTICS_MONGODB_URI;
  if (!uri) return Promise.reject(new Error('VA_ANALYTICS_MONGODB_URI is not set'));
  clientPromise ??= new MongoClient(uri, {
    connectTimeoutMS: TIMEOUT_MS,
    serverSelectionTimeoutMS: TIMEOUT_MS,
    socketTimeoutMS: TIMEOUT_MS,
    maxPoolSize: 1,
  })
    .connect()
    .catch((err: unknown) => {
      clientPromise = null; // a later conversation can try again
      throw err;
    });
  return clientPromise;
}

export type TotalsWriter = (period: string, area: string, tallies: Tally[]) => Promise<void>;

export const writeTotals: TotalsWriter = async (period, area, tallies) => {
  const client = await getClient();
  await client
    .db(DB_NAME)
    .collection<TotalDoc>(COLLECTION)
    .bulkWrite(operationsFor(period, area, tallies), { ordered: false });
};
