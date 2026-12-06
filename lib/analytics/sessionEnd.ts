// What happens when a conversation ends: the session record line in the
// hosting's logs, and the totals (Data Minimisation and Lawful Basis Note v2.2,
// section 9; VA backlog item 107). One place, used by every way a conversation
// ends in app/api/chat/route.ts.
//
// The log line holds the session record only. Sensitive answers go to the
// totals, never to the log.
//
// A conversation is counted only if:
// - the store is switched on (lib/analytics/store.ts);
// - the opening line says answers are counted (lib/analytics/notice.ts), and
//   this conversation was shown that line;
// - the request did not arrive already ended, so sending the final state again
//   adds nothing. A deliberately resent earlier state can still count twice:
//   accepted, as the totals promise no volumes and reveal nothing either way
//   (Managing Director, 6 December 2026, option (a)).
//
// The totals are written after the reply has gone, so writing them can never
// slow down or break a conversation. A failure logs its error type only.

import { after } from 'next/server';
import { talliesFor, feedbackTallies, areaOf, type CountableSession, type Tally } from './tallies';
import { isAnalyticsEnabled, periodOf, writeTotals, type TotalsWriter } from './store';
import { OPENING_LINE_COUNTS_ANSWERS } from './notice';

export function sessionRecord(session: CountableSession) {
  return {
    id: session.sessionId,
    la: session.localAuthority,
    userType: session.safetyCheckCameAs ?? session.userType,
    age: session.ageCategory,
    need: session.supportNeed,
    homeless: session.homeless,
    safeguarding: session.safeguardingType,
    escalation: session.escalationLevel,
    duration: session.duration,
    routeType: session.routeType,
  };
}

export function shouldCount(session: CountableSession, arrivedEnded: boolean): boolean {
  return isAnalyticsEnabled()
    && OPENING_LINE_COUNTS_ANSWERS
    && session.countingNotice === true
    && !arrivedEnded;
}

type Schedule = (task: () => Promise<void>) => void;

// After the response, where Next can; otherwise (tests, scripts) without
// waiting for it.
const afterResponse: Schedule = task => {
  try {
    after(task);
  } catch {
    void task();
  }
};

export function recordSessionEnd(
  session: CountableSession,
  arrivedEnded: boolean,
  deps: Deps = {},
): void {
  console.log('[VA] SESSION END:', JSON.stringify(sessionRecord(session)));
  count(session, arrivedEnded, talliesFor, deps);
}

/**
 * The two feedback answers (VA #127), on their own line under the same id as
 * the session record, which was written on reaching "Was this helpful?"
 * (technical lead's review of #127, 6 December 2026). Counted on their own.
 */
export function recordFeedback(
  session: CountableSession,
  arrivedEnded: boolean,
  deps: Deps = {},
): void {
  console.log('[VA] FEEDBACK:', JSON.stringify({ id: session.sessionId, helpful: session.helpful ?? null, contactIntent: session.contactIntent ?? null }));
  count(session, arrivedEnded, feedbackTallies, deps);
}

type Deps = { schedule?: Schedule; write?: TotalsWriter; now?: () => Date };

function count(session: CountableSession, arrivedEnded: boolean, which: (s: CountableSession) => Tally[], deps: Deps): void {
  if (!shouldCount(session, arrivedEnded)) return;
  const tallies = which(session);
  const area = areaOf(session.localAuthority);
  const period = periodOf((deps.now ?? (() => new Date()))());
  const write = deps.write ?? writeTotals;
  (deps.schedule ?? afterResponse)(async () => {
    try {
      await write(period, area, tallies);
    } catch (err) {
      console.error('[VA] Analytics write failed:', err instanceof Error ? err.name : 'unknown');
    }
  });
}
