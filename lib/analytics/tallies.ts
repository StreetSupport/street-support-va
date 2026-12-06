// The totals counted when a conversation ends (VA backlog item 107; Data
// Minimisation and Lawful Basis Note v2.2, section 9; VA Analytics Contract).
//
// Counts only. Nothing here keeps a record of the conversation: no session id,
// nothing typed, no time finer than the month (added when the totals are
// written, lib/analytics/store.ts).
//
// Every value is checked against a fixed list. Anything not on the list is
// counted as "not stated" (or, for a sensitive answer, not counted at all), so
// typed text can never become a value. __tests__/analyticsTallies.test.ts
// drives each question's handler and checks every value it can store is on
// its list, so a changed question fails the tests rather than counting wrongly.
//
// Every total is for one council area, and holds at most one sensitive answer:
// two sensitive answers are never combined within one area (Note, section 9).
// Small numbers are kept as they are here; leaving them out is a reporting
// step, not a storage one (Note, section 9; item 107).

import type { SessionState } from '../types';
import { FIRST_OPTIONS } from '../data/v4Categories';

// The two end-of-conversation answers come with VA #127. Optional here, so this
// works on staging before #127 and needs no change to SessionState.
export type CountableSession = SessionState & {
  helpful?: string | null;
  contactIntent?: string | null;
};

export const NOT_STATED = 'not_stated';

// Council areas. The assistant goes live in the West Midlands only at the
// switch, so every other place is "Elsewhere": no other place name is stored.
// The area can come from the browser (the location result), so it is matched
// to this list, never stored as given.
export const AREAS = ['Birmingham', 'Coventry', 'Dudley', 'Sandwell', 'Solihull', 'Walsall', 'Wolverhampton'] as const;
export const ELSEWHERE = 'Elsewhere';
export const AREA_NOT_KNOWN = 'Not known';

export function areaOf(localAuthority: string | null | undefined): string {
  if (!localAuthority) return AREA_NOT_KNOWN;
  const given = localAuthority.replace(/^City of /i, '').trim().toLowerCase();
  return AREAS.find(a => a.toLowerCase() === given) ?? ELSEWHERE;
}

// The fixed lists, as each question stores its answer.
export const ALLOWED = {
  userType: ['SELF', 'SUPPORTER', 'PROFESSIONAL'],
  age: ['Under 16', '16-17', '18-24', '25+'],
  housing: ['KEEP_STEADY', 'LOSING_HOME', 'STAYING_SOMEWHERE', 'LEAVING_PRISON', 'LEAVING_HOSPITAL', 'NOWHERE_TONIGHT', 'NOT_SURE', 'HOMELESS', 'HOUSED'],
  route: ['FULL', 'QUICK'],
  escalation: ['0', '1', '2'],
  helpful: ['Yes', 'Partly', 'No'],
  contactIntent: ['Yes', 'Maybe', 'No'],
  usedBefore: ['used_before', 'first_time'],
  returnOutcome: ['Yes, it helped', 'Some of it', "No, it didn't work out", 'Prefer not to say'],
  accessLocation: ['Library', 'Community centre', 'Council office', 'At home', 'On my phone', 'Other'],
  need: ['Emergency Housing', ...FIRST_OPTIONS.map(o => `V4:${o.id}`)],
  outcome: ['results', 'no_suitable_local_option', 'local_results_unavailable', 'outside_area', 'safety_or_crisis_exit'],
  // Sensitive: each counted on its own, by area only.
  safetyExit: ['UNDER_16', 'SELF_HARM', 'HEALTH_CRISIS', 'FIRE_FLOOD', 'CHILD_AT_RISK', 'DOMESTIC_ABUSE', 'IMMEDIATE_DANGER', 'SEXUAL_VIOLENCE', 'MODERN_SLAVERY', 'SAFETY_GENERAL'],
  // The census groups as VA #128 stores them (Managing Director, 6 December
  // 2026), with the two values staging stores before #128 is in.
  ethnicity: ['White British', 'White Other', 'Asian', 'Black', 'Mixed', 'Other', 'Black African', 'Black Caribbean'],
  immigrationStatus: ['British', 'EUSS', 'Refugee', 'Leave to remain', 'Asylum seeker', 'No status', 'Prefer not to say'],
  publicFunds: ['Yes', 'No', 'Not sure'],
  gender: ['Male', 'Female', 'Non-binary or other', 'Trans', 'Trans Female', 'Trans Male', 'Prefer not to say'],
} as const satisfies Record<string, readonly string[]>;

export type Dimension = keyof typeof ALLOWED;

// The answers that are sensitive for the rule that two are never combined.
// A safety or crisis exit reveals what was disclosed. Choosing a need is an
// area of help, not a disclosure, so need is not among them (Managing
// Director, 6 December 2026; Note, section 6).
export const SENSITIVE: ReadonlySet<Dimension> = new Set<Dimension>([
  'safetyExit', 'ethnicity', 'immigrationStatus', 'publicFunds', 'gender',
]);

export interface Tally {
  tally: string;
  values: Partial<Record<Dimension, string>>;
}

function pick(dim: Dimension, value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return NOT_STATED;
  const s = String(value);
  return (ALLOWED[dim] as readonly string[]).includes(s) ? s : NOT_STATED;
}

function housingOf(s: CountableSession): string {
  if (s.housingSituation) return pick('housing', s.housingSituation);
  if (s.homeless === true) return 'HOMELESS';
  if (s.homeless === false) return 'HOUSED';
  return NOT_STATED;
}

// How the conversation ended, by fixed rules from what the session holds.
// talliesFor leaves safety and crisis exits out of the outcome total.
export function outcomeOf(s: CountableSession): string {
  if (s.safeguardingType) return 'safety_or_crisis_exit';
  if (areaOf(s.localAuthority) === ELSEWHERE) return 'outside_area';
  if (s.terminalOutcome === 'NO_SUITABLE_PATHWAY') return 'no_suitable_local_option';
  if (s.terminalOutcome === 'LOCAL_RESULTS_UNAVAILABLE') return 'local_results_unavailable';
  return 'results';
}

/**
 * The totals one ended conversation adds 1 to. Each is counted within the
 * conversation's area (areaOf), added by the store.
 */
export function talliesFor(s: CountableSession): Tally[] {
  const t: Tally[] = [
    { tally: 'conversations', values: {} },
    { tally: 'userType', values: { userType: pick('userType', s.safetyCheckCameAs ?? s.userType) } },
    { tally: 'age', values: { age: pick('age', s.detailedAge ?? s.ageCategory) } },
    { tally: 'housing', values: { housing: housingOf(s) } },
    { tally: 'escalation', values: { escalation: pick('escalation', s.escalationLevel) } },
    { tally: 'usedBefore', values: { usedBefore: s.returnUser === true ? 'used_before' : s.returnUser === false ? 'first_time' : NOT_STATED } },
    { tally: 'returnOutcome', values: { returnOutcome: pick('returnOutcome', s.returnOutcome) } },
    { tally: 'accessLocation', values: { accessLocation: pick('accessLocation', s.accessLocation) } },
  ];
  // Outcomes by need and route (Note, section 9). Not for a safety or crisis
  // exit: that would put the need beside the fact of the exit, two sensitive
  // answers in one total. Exits are counted on their own, below.
  if (!s.safeguardingType) {
    t.push({ tally: 'outcome', values: { need: pick('need', s.supportNeed), route: pick('route', s.routeType), outcome: outcomeOf(s) } });
  }

  // Sensitive answers: each on its own, and only when stated from the list.
  const sensitive: [Dimension, string | null | undefined][] = [
    ['safetyExit', s.safeguardingType],
    ['ethnicity', s.ethnicity],
    ['immigrationStatus', s.immigrationStatus],
    ['publicFunds', s.publicFunds],
    ['gender', s.detailedGender ?? s.gender],
  ];
  for (const [dim, value] of sensitive) {
    const v = pick(dim, value);
    if (v !== NOT_STATED) t.push({ tally: dim, values: { [dim]: v } });
  }
  return t;
}

/**
 * The two end-of-conversation answers (VA #127), counted when the feedback
 * ends, not with the rest: the session record is written on reaching "Was this
 * helpful?", and the answers follow on their own line under the same id
 * (technical lead's review of #127, 6 December 2026).
 */
export function feedbackTallies(s: CountableSession): Tally[] {
  return [
    { tally: 'helpful', values: { helpful: pick('helpful', s.helpful) } },
    { tally: 'contactIntent', values: { contactIntent: pick('contactIntent', s.contactIntent) } },
  ];
}
