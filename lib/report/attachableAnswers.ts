// Street Support VA: problem reporter, the answers a person may attach.
//
// Only these session fields can go with a report, and only when the person
// ticks to attach them. Each holds a predefined option, never anything typed.
// The council area (localAuthority) is not attached: it is worked out from a
// postcode or location, not chosen, and a pattern check cannot stop free text
// being put in it (option A review, 6 December 2026).
//
// v4Choice and supportNeed are never attached: the second screen's choices
// include "Mental health", "Sexual health", "Drugs or alcohol" and "Gambling",
// and supportNeed carries the same label (V4:health:Mental health). v4Option is
// attached only for the first-question options that say nothing sensitive, so
// never "health" or "immigration" (field values checked, 6 December 2026).
//
// Nothing is attached, and the tick box is not offered, if the conversation
// touched the Safety from harm route or a crisis exit, because even an option
// name would show that. Nothing is attached to a report the person marked
// "Something felt unsafe or upsetting" either (route.ts).
//
// The Safety check works in the browser: the panel sends only the allowed
// answers (sessionForReport), so by the time a report reaches the server there
// is nothing left for the Safety check to find. The server applies the value
// checks again when a report arrives (app/api/report), so only these options
// can get in, whatever is sent.
//
// jurisdiction is not attached: SCOTLAND only comes from a Scottish postcode
// or location, so it says roughly where someone is (technical lead's review,
// 9 December 2026).
//
// The technical lead checks these fields' actual values against the approved
// data handling before release (release checks, PR description).

import type { SessionState } from '../types';
import type { AttachedAnswers } from './types';

// Each field is checked by value, not just by name: the session comes from the
// browser, so anything not on a field's list of options is dropped. currentGate
// is not attached, because question names such as C3Q8_MENTAL_HEALTH or
// DV_GENDER_ASK show what was being asked (fresh review, 6 December 2026).
// adviceSubcategory drops Advice:Immigration and Advice:Health, for the same
// reason as v4Option.
const OPTIONS: Record<string, readonly string[]> = {
  routeType: ['FULL', 'QUICK'],
  intentType: ['ADVICE', 'SERVICES', 'ORGANISATION'],
  v4Option: ['housing', 'everyday', 'money-work', 'activities', 'not-sure'],
  adviceSubcategory: ['Advice:Benefits', 'Advice:Debt', 'Advice:Employment', 'Advice:Legal', 'Advice:General'],
  terminalOutcome: ['NO_SUITABLE_PATHWAY', 'LOCAL_RESULTS_UNAVAILABLE'],
};

export const ATTACHABLE_FIELDS = Object.keys(OPTIONS);

const BLOCKED_GATE_PREFIXES = ['SAFETY_', 'CRISIS_', 'GATE0_CRISIS', 'DV_', 'SA_', 'ESCALATION_'];

/** True if the session touched the Safety route, a crisis exit or a domestic abuse or sexual violence answer. */
export function touchedSafety(session: Partial<SessionState>): boolean {
  if (session.v4Option === 'safety') return true;
  if (session.supportNeed === 'V4:safety') return true;
  if (session.safeguardingTriggered === true) return true;
  if (session.safeguardingType) return true;
  if (session.safetyHarm) return true;
  if (session.dvGender != null || session.dvChildren != null || session.saGender != null) return true;
  // The safety disclosure check fired, whatever the answer.
  if ((session.safetyCheckDeclined?.length ?? 0) > 0 || (session.safetyCheckPending?.length ?? 0) > 0) return true;
  if (session.safetyCheckCameAs) return true;
  const gate = typeof session.currentGate === 'string' ? session.currentGate : '';
  return BLOCKED_GATE_PREFIXES.some(p => gate.startsWith(p));
}

/** Whether the tick box may be offered for this session. */
export function canAttachAnswers(session: Partial<SessionState> | null): boolean {
  return !!session && !touchedSafety(session);
}

/** The allowed answers, or null if none may be attached. */
export function attachableAnswers(session: Partial<SessionState> | null): AttachedAnswers | null {
  if (!session || !canAttachAnswers(session)) return null;
  const s = session as Record<string, unknown>;
  const out: AttachedAnswers = {};
  for (const [field, allowed] of Object.entries(OPTIONS)) {
    const value = s[field];
    if (typeof value === 'string' && allowed.includes(value)) out[field] = value;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * What the panel sends when the person ticks: only the allowed answers, worked
 * out in the browser, never the rest of the session. So no session ID, name,
 * location or other answer leaves the browser (VA Analytics Contract v2.0, no
 * linking a report to a session). The server applies the value checks again.
 */
export function sessionForReport(blob: string | null): string | undefined {
  const answers = attachableAnswers(decodeSessionBlob(blob));
  if (!answers) return undefined;
  const json = JSON.stringify(answers);
  return typeof Buffer !== 'undefined'
    ? Buffer.from(json).toString('base64')
    : btoa(unescape(encodeURIComponent(json)));
}

/** Read the chat's session blob (base64 JSON, as app/api/chat sends it). */
export function decodeSessionBlob(blob: unknown): Partial<SessionState> | null {
  if (typeof blob !== 'string' || blob.length === 0 || blob.length > 100_000) return null;
  try {
    const json = typeof Buffer !== 'undefined'
      ? Buffer.from(blob, 'base64').toString('utf8')
      : decodeURIComponent(escape(atob(blob)));
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed as Partial<SessionState> : null;
  } catch {
    return null;
  }
}
