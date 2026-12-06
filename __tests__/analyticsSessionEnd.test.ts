// When a conversation ends: the session record line and the totals (VA backlog
// item 107). The opening line setting is held true here so the counting path
// can be tested; lib/analytics/notice.ts is false until VA #124's wording is in.

let mockOpeningCounts = true;
jest.mock('../lib/analytics/notice', () => ({
  get OPENING_LINE_COUNTS_ANSWERS() { return mockOpeningCounts; },
}));

import { createSession } from '../lib/stateMachine';
import { recordFeedback, recordSessionEnd, sessionRecord, shouldCount } from '../lib/analytics/sessionEnd';
import { operationsFor, periodOf, isAnalyticsEnabled } from '../lib/analytics/store';
import type { CountableSession } from '../lib/analytics/tallies';

const ended = (p: Partial<CountableSession> = {}): CountableSession => ({
  ...createSession('sid-123'),
  currentGate: 'SESSION_END',
  countingNotice: true,
  localAuthority: 'Dudley',
  userType: 'SUPPORTER',
  ethnicity: 'Mixed',
  immigrationStatus: 'Asylum seeker',
  publicFunds: 'Not sure',
  gender: 'Male',
  ...p,
});

let logs: string[];
let errors: string[];
beforeEach(() => {
  mockOpeningCounts = true;
  process.env.VA_ANALYTICS = 'on';
  process.env.VA_ANALYTICS_MONGODB_URI = 'mongodb://example.invalid';
  logs = [];
  errors = [];
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { logs.push(a.join(' ')); });
  jest.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { errors.push(a.join(' ')); });
});
afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.VA_ANALYTICS;
  delete process.env.VA_ANALYTICS_MONGODB_URI;
});

// Runs the scheduled write at once and collects what was written.
function run(session: CountableSession, arrivedEnded = false, write = jest.fn((): Promise<void> => Promise.resolve())) {
  const tasks: (() => Promise<void>)[] = [];
  recordSessionEnd(session, arrivedEnded, { schedule: t => { tasks.push(t); }, write, now: () => new Date('2027-01-15T12:00:00Z') });
  return { write, tasks };
}

describe('the session record line', () => {
  test('is logged once, with the same fields as before', () => {
    run(ended());
    const lines = logs.filter(l => l.startsWith('[VA] SESSION END:'));
    expect(lines).toHaveLength(1);
    const rec = JSON.parse(lines[0].replace("[VA] SESSION END: ", "")) as Record<string, unknown>;
    // JSON drops nulls' absence only for undefined: the ten fields staging logged.
    expect(Object.keys(rec).sort()).toEqual(
      ['id', 'la', 'userType', 'age', 'need', 'homeless', 'safeguarding', 'escalation', 'duration', 'routeType'].sort());
    expect(rec).toMatchObject({ id: 'sid-123', la: 'Dudley', userType: 'SUPPORTER' });
  });

  test('never holds a sensitive answer', () => {
    const line = JSON.stringify(sessionRecord(ended()));
    for (const never of ['ethnicity', 'Mixed', 'immigration', 'Asylum', 'publicFunds', 'gender', 'Male']) {
      expect(line).not.toContain(never);
    }
  });

  test('never carries the feedback answers: they have their own line (review of #127)', () => {
    expect(Object.keys(sessionRecord(ended({ helpful: 'Yes', contactIntent: 'Maybe' })))).not.toContain('helpful');
  });

  test('the feedback line: both answers under the same id, and only those two counted', async () => {
    const tasks: (() => Promise<void>)[] = [];
    const write = jest.fn((): Promise<void> => Promise.resolve());
    recordFeedback(ended({ helpful: 'Yes', contactIntent: 'Maybe' }), false, { schedule: t => { tasks.push(t); }, write, now: () => new Date('2027-01-15T12:00:00Z') });
    expect(logs).toContain('[VA] FEEDBACK: {"id":"sid-123","helpful":"Yes","contactIntent":"Maybe"}');
    for (const t of tasks) await t();
    expect(write).toHaveBeenCalledTimes(1);
    const tallies = (write.mock.calls[0] as unknown[])[2] as { tally: string }[];
    expect(tallies.map(t => t.tally)).toEqual(['helpful', 'contactIntent']);
  });

  test('is logged even when nothing is counted', () => {
    delete process.env.VA_ANALYTICS;
    run(ended());
    expect(logs.some(l => l.startsWith('[VA] SESSION END:'))).toBe(true);
  });
});

describe('when a conversation is counted', () => {
  test('counted when switched on, the opening line says so and this conversation was shown it', async () => {
    const { write, tasks } = run(ended());
    expect(tasks).toHaveLength(1);
    await tasks[0]();
    expect(write).toHaveBeenCalledTimes(1);
    const [period, area, tallies] = (write.mock.calls[0] as unknown) as [string, string, { tally: string }[]];
    expect(period).toBe('2027-01');
    expect(area).toBe('Dudley');
    expect(tallies.map(t => t.tally)).toContain('conversations');
  });

  test.each([
    ['the switch is off', () => { delete process.env.VA_ANALYTICS; }],
    ['the switch is on but there is no store', () => { delete process.env.VA_ANALYTICS_MONGODB_URI; }],
    ['the opening line does not say answers are counted', () => { mockOpeningCounts = false; }],
  ])('not counted when %s', (_why, setUp) => {
    setUp();
    expect(run(ended()).tasks).toHaveLength(0);
  });

  test('not counted when this conversation was not shown the wording', () => {
    expect(run(ended({ countingNotice: undefined })).tasks).toHaveLength(0);
    expect(run(ended({ countingNotice: false })).tasks).toHaveLength(0);
  });

  test('not counted again when the request arrives already ended', () => {
    expect(run(ended(), true).tasks).toHaveLength(0);
    expect(shouldCount(ended(), true)).toBe(false);
  });

  test('a failed write never throws, and logs the error type only', async () => {
    const write = jest.fn(() => Promise.reject(new TypeError('connection to mongodb://user:secret@host failed')));
    const { tasks } = run(ended(), false, write);
    await expect(tasks[0]()).resolves.toBeUndefined();
    expect(errors).toEqual(['[VA] Analytics write failed: TypeError']);
    expect(errors.join()).not.toContain('secret');
  });

  test('isAnalyticsEnabled needs both the switch and the store', () => {
    expect(isAnalyticsEnabled()).toBe(true);
    process.env.VA_ANALYTICS = 'yes';
    expect(isAnalyticsEnabled()).toBe(false);
  });
});

describe('the store', () => {
  test('one total per tally, adding 1, keyed by month, area, tally and values only', () => {
    const ops = operationsFor('2027-01', 'Dudley', [
      { tally: 'conversations', values: {} },
      { tally: 'outcome', values: { route: 'FULL', need: 'V4:food', outcome: 'results' } },
    ]);
    expect(ops).toEqual([
      { updateOne: { filter: { _id: '2027-01|Dudley|conversations|' }, update: { $inc: { n: 1 }, $setOnInsert: { period: '2027-01', area: 'Dudley', tally: 'conversations', values: {} } }, upsert: true } },
      { updateOne: { filter: { _id: '2027-01|Dudley|outcome|need=V4:food;outcome=results;route=FULL' }, update: { $inc: { n: 1 }, $setOnInsert: { period: '2027-01', area: 'Dudley', tally: 'outcome', values: { route: 'FULL', need: 'V4:food', outcome: 'results' } } }, upsert: true } },
    ]);
  });

  test('the month is the only time kept', () => {
    expect(periodOf(new Date('2026-12-31T23:59:59Z'))).toBe('2026-12');
  });
});
