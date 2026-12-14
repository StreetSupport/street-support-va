/**
 * Safety disclosure check: the clarifying question and where it leads
 * (Safety Disclosure Check Design Note v1.0, sections 3 and 6). The patterns
 * are in lib/safetyDisclosure.ts.
 *
 * Runs on every typed message, in the chat route, directly after the under-16
 * check and before the scope and advice checks and any step's own handling.
 * Its own step is read strictly, by code only: never by interpretWithClaude,
 * checkScope, detectAdviceQuestion or the unclear-answer escalation (section 5).
 * Nothing about it is logged (section 7); a Yes that ends at a Safety exit
 * records the session end, as every Safety exit does (chat route).
 *
 * Changes require safeguarding test coverage.
 */

import type { GateType, RoutingResult, SessionState } from '../types';
import { getPhrase } from '../phrasebank';
import { phrase } from './shared';
import { generalSafetyExit, startSafetyRoute } from './safety';
import { crisisQuestionFallback } from './crisis';
import { isSafetyRouteEnabled } from '../safetyRouteSwitch';
import { firstQuestionWithoutNotSure, secondScreenPhraseKey } from '../stateMachine';
import { HOUSING_OFFER_OPTIONS, housingOfferText, noticingMultiSelect, noticingOptions, noticingText, notSureMultiSelect, notSureOptions, notSureText } from '../noticing';
import { detectDisclosure, readDisclosureAnswer } from '../safetyDisclosure';
import { adviceSituationConfirm } from './advice';

export const SAFETY_DISCLOSURE_GATE: GateType = 'SAFETY_DISCLOSURE_CHECK';

// Where the check does not run: the person is already on a safeguarding route,
// or the conversation has ended (section 6). The note also lists
// ESCALATION_LEVEL_3, which no step uses.
export const SAFETY_CHECK_EXCLUDED_GATES: readonly GateType[] = [
  'GATE0_CRISIS_DANGER',
  'CRISIS_UNDER16_LOCATION',
  'CRISIS_FIRE_FLOOD_LOCATION',
  'SAFETY_TYPE_OF_HARM',
  'SAFETY_OK_TO_CONTINUE',
  'DV_GENDER_ASK',
  'DV_CHILDREN_ASK',
  'SA_GENDER_ASK',
  'ESCALATION_LEVEL_1',
  'ESCALATION_LEVEL_2',
  'SESSION_END',
  'SAFETY_DISCLOSURE_CHECK',
  // The link's own question (proposal, point 1: it joins these steps).
  'SAFETY_LINK_CONFIRM',
];

/**
 * The clarifying question, when a typed message matches a family not yet used
 * up. Otherwise null, and the message is handled as it would be without the
 * check. The message itself is not applied as an answer (section 3).
 */
export function interceptSafetyDisclosure(session: SessionState, message: string): RoutingResult | null {
  if (SAFETY_CHECK_EXCLUDED_GATES.includes(session.currentGate)) return null;
  const declined = session.safetyCheckDeclined ?? [];
  const matched = detectDisclosure(message);
  if (!matched.some(f => !declined.includes(f))) return null;
  const question = phrase('SAFETY_DISCLOSURE_CHECK', false);
  return {
    ...question,
    stateUpdates: {
      currentGate: SAFETY_DISCLOSURE_GATE,
      safetyCheckPending: matched,
      safetyCheckReturnGate: session.currentGate,
      safetyCheckAskedAgain: false,
    },
  };
}

// The question they were at, shown again with the answers they had given kept
// (section 3, "Back to where they were").
export function questionAgain(session: SessionState, gate: GateType): RoutingResult {
  const s = session.isSupporter;
  switch (gate) {
    case 'B5_MAIN_SUPPORT_NEED':
      // After the in-person route, without "not sure where to start", so no
      // one goes round in a circle (technical lead's review of #73).
      if (session.notSureInPersonShown) return firstQuestionWithoutNotSure(session);
      return { ...phrase('B5_MAIN_SUPPORT_NEED', s), stateUpdates: { currentGate: 'B5_MAIN_SUPPORT_NEED' } };
    // The advice screens are built on the fly from the website's answers
    // (#114), so the screen shown is the one held in the session. Without it,
    // a topic's question list goes back to the topics (staging's safety check
    // meeting #114, 4 December 2026).
    case 'ADVICE_TOPIC':
    case 'ADVICE_QUESTION':
    case 'ADVICE_TYPED_CONFIRM':
      if (session.adviceScreen) {
        return { text: session.adviceScreen.text, options: session.adviceScreen.options, stateUpdates: { currentGate: gate } };
      }
      if (gate === 'ADVICE_QUESTION') return { ...phrase('ADVICE_TOPIC', s), stateUpdates: { currentGate: 'ADVICE_TOPIC' } };
      return phrase(gate, s);
    // The confirming question is built from the situation the person read
    // about, so it is built again rather than shown from the phrasebank
    // (technical lead's review of #114, 6 December 2026).
    case 'ADVICE_SITUATION_CONFIRM': {
      const r = adviceSituationConfirm(session);
      if (r) return { ...r, stateUpdates: { ...r.stateUpdates, currentGate: gate } };
      return phrase(gate, s);
    }
    // After a search for an organisation, the next-step question; the results
    // aren't kept, so they aren't shown again (Managing Director, 14 December 2026).
    case 'ORG_SEARCH_RESULTS':
      return { ...phrase('ORG_SEARCH_NEXT', s), stateUpdates: { currentGate: 'ORG_SEARCH_RESULTS' } };
    case 'B5_SECOND_SCREEN': {
      const r = phrase(secondScreenPhraseKey(session.v4Option), s);
      return { ...r, stateUpdates: { currentGate: 'B5_SECOND_SCREEN' } };
    }
    case 'B5_NOTICING':
      return { text: noticingText(session), options: noticingOptions(session), multiSelect: noticingMultiSelect(session), stateUpdates: { currentGate: 'B5_NOTICING' } };
    case 'B5_NOT_SURE':
      return { text: notSureText(), options: notSureOptions(), multiSelect: notSureMultiSelect(), stateUpdates: { currentGate: 'B5_NOT_SURE' } };
    case 'B5_HOUSING_OFFER':
      return {
        text: housingOfferText(session.noticingHousing === 'keep-home' ? 'keep-home' : 'no-settled-place'),
        options: HOUSING_OFFER_OPTIONS,
        stateUpdates: { currentGate: 'B5_HOUSING_OFFER' },
      };
    case 'LOCATION_POSTCODE':
      return { ...phrase('LOCATION_POSTCODE_REQUEST', s), stateUpdates: { currentGate: 'LOCATION_POSTCODE' }, responseType: 'postcode_input' };
    case 'CRISIS_UNCLEAR_HELP':
      // The help shown after a second unclear answer at the crisis question
      // (#93), with its "Carry on".
      return crisisQuestionFallback(session);
    case 'LOCATION_RESULT':
      // Waiting for the location widget: ask how they want to share it again.
      return phrase('LOCATION_CONSENT', s);
    case 'LOCATION_CONFIRM': {
      const p = getPhrase('LOCATION_CONFIRM', s);
      const la = session.localAuthority ?? '';
      return {
        text: p?.text?.replace('[LOCAL_AUTHORITY]', la) || `I've detected you're in ${la}. Is this correct?`,
        options: p?.options || ["Yes, that's correct", 'I need help in a different area'],
        stateUpdates: { currentGate: 'LOCATION_CONFIRM' },
      };
    }
    default: {
      const r = phrase(gate, s);
      return { ...r, stateUpdates: { currentGate: gate } };
    }
  }
}

/** The answer at the clarifying question (section 3). */
export function handleSafetyDisclosureAnswer(session: SessionState, message: string): RoutingResult {
  const options = getPhrase('SAFETY_DISCLOSURE_CHECK', false)?.options ?? [];
  const answer = readDisclosureAnswer(message, options);
  const done = { safetyCheckPending: [], safetyCheckReturnGate: null, safetyCheckAskedAgain: false };

  if (answer === 'yes') {
    // The person's own wording from here, also where they came in as a
    // supporter: the statement was about them (section 3).
    // The session-end record keeps who they came in as (safetyCheckCameAs).
    const cameAs = session.userType === 'SUPPORTER' || session.userType === 'PROFESSIONAL' ? session.userType : null;
    const own = { isSupporter: false, ...(cameAs ? { userType: 'SELF' as const, safetyCheckCameAs: cameAs } : {}) };
    // While the Safety route's switch is off, the crisis question, as for
    // "Feeling unsafe" at the noticing step (James Cross's review of #73).
    if (!isSafetyRouteEnabled()) {
      // Forced marriage, FGM and modern slavery have no option at the crisis
      // question: the general Safety exit, with every national line on the
      // route, 999 first (technical lead's review of #95, 29 November 2026).
      // The families of the first message and of an answer that is itself a statement.
      const families = [...(session.safetyCheckPending ?? []), ...detectDisclosure(message)];
      if (families.some(f => f === 'C' || f === 'D' || f === 'F')) {
        const exit = generalSafetyExit({ ...session, ...own });
        return { ...exit, stateUpdates: { ...exit.stateUpdates, ...own, ...done, unclearCount: 0 } };
      }
      const crisis = phrase('GATE0_CRISIS_DANGER', false);
      return { ...crisis, stateUpdates: { ...crisis.stateUpdates, ...own, ...done, unclearCount: 0 } };
    }
    const r = startSafetyRoute({ ...session, isSupporter: false });
    return {
      ...r,
      stateUpdates: { ...r.stateUpdates, ...own, ...done, v4Option: 'safety', v4Choice: null, supportNeed: 'V4:safety', unclearCount: 0 },
    };
  }

  // An unclear answer is asked once more before going back (technical lead's
  // review of #95, 29 November 2026).
  if (answer === 'unclear' && !session.safetyCheckAskedAgain) {
    const again = phrase('SAFETY_DISCLOSURE_CHECK', false);
    return {
      ...again,
      // 999 stays first; the "didn't catch that" line follows it.
      text: again.text.replace("If you're in immediate danger, call 999. ", "If you're in immediate danger, call 999. I didn't quite catch that. "),
      stateUpdates: { ...again.stateUpdates, currentGate: SAFETY_DISCLOSURE_GATE, safetyCheckAskedAgain: true },
    };
  }

  // No uses up every family the message matched; unclear uses up nothing.
  // Either way, back to where they were, the trigger not applied.
  const gate = session.safetyCheckReturnGate ?? 'GATE1_INTENT';
  const declined = answer === 'no'
    ? Array.from(new Set([...(session.safetyCheckDeclined ?? []), ...(session.safetyCheckPending ?? [])]))
    : session.safetyCheckDeclined ?? [];
  const back = questionAgain(session, gate);
  return { ...back, stateUpdates: { ...back.stateUpdates, ...done, safetyCheckDeclined: declined } };
}

// ============================================================
// The visible way in: the "Help with staying safe" link (design paper H13;
// Safety Disclosure Check Bounded List Proposal, point 1; Managing Director,
// 30 November 2026). It works as the check's question does, except for its
// wording: read strictly by code, never by the AI; Yes lands at the type of
// harm question with the same state as the other ways in; Go back returns the
// person to where they were; an unclear answer is asked once more, then goes
// back. It uses up no families of the check. Nothing about it is logged.
// ============================================================

export const SAFETY_LINK_GATE: GateType = 'SAFETY_LINK_CONFIRM';

// Where the link is not shown, beyond where the check does not run.
// FEEDBACK_HELPFUL and FEEDBACK_CONTACT come with #127.
const LINK_EXCLUDED_GATES: readonly string[] = ['CRISIS_UNCLEAR_HELP', 'FEEDBACK_HELPFUL', 'FEEDBACK_CONTACT'];

// What the chat window sends when the link is pressed, as the location widget
// sends __LOCATION_RESULT__.
export const SAFETY_LINK_MESSAGE = '__SAFETY_LINK__';

// Shown with the Safety route, at the steps where the check runs (proposal,
// point 1). Not at the end of a conversation (Managing Director, 30 November
// 2026). The link goes on with the route's switch.
export function safetyLinkAvailable(session: SessionState): boolean {
  if (!isSafetyRouteEnabled()) return false;
  if (session.currentGate === 'INIT') return false;
  // Not on the help shown after two unclear answers to the crisis question:
  // the crisis question has not been answered, "Under 16 and need protection"
  // included (technical lead's review of #100, 6 December 2026). Nor at the
  // closing feedback questions (#127), which are the end of the conversation.
  if (LINK_EXCLUDED_GATES.includes(session.currentGate)) return false;
  return !SAFETY_CHECK_EXCLUDED_GATES.includes(session.currentGate);
}

/** The link was pressed: its confirming question, or the current question again where the link is not available. */
export function openSafetyLink(session: SessionState): RoutingResult {
  if (!safetyLinkAvailable(session)) {
    // Not available here (the link was not shown): nothing changes and
    // nothing new is shown. An ended conversation stays ended.
    return { text: '', stateUpdates: {}, sessionEnded: session.currentGate === 'SESSION_END' };
  }
  const question = phrase('SAFETY_LINK_CONFIRM', session.isSupporter);
  return {
    ...question,
    stateUpdates: {
      currentGate: SAFETY_LINK_GATE,
      safetyCheckReturnGate: session.currentGate,
      safetyCheckAskedAgain: false,
    },
  };
}

/** The answer at the link's confirming question. */
export function handleSafetyLinkAnswer(session: SessionState, message: string): RoutingResult {
  const supporter = session.isSupporter;
  const options = getPhrase('SAFETY_LINK_CONFIRM', supporter)?.options ?? [];
  const answer = readDisclosureAnswer(message, options);
  const done = { safetyCheckReturnGate: null, safetyCheckAskedAgain: false };

  if (answer === 'yes') {
    // Supporters keep supporter wording: pressing the link is asking for the
    // person they help (proposal, Supporters; Managing Director, 30 November
    // 2026).
    const r = startSafetyRoute(session);
    return {
      ...r,
      stateUpdates: { ...r.stateUpdates, ...done, v4Option: 'safety', v4Choice: null, supportNeed: 'V4:safety', unclearCount: 0 },
    };
  }

  if (answer === 'unclear' && !session.safetyCheckAskedAgain) {
    const again = phrase('SAFETY_LINK_CONFIRM', supporter);
    const lead = supporter ? "If they're in immediate danger, call 999. " : "If you're in immediate danger, call 999. ";
    return {
      ...again,
      text: again.text.replace(lead, lead + "I didn't quite catch that. "),
      stateUpdates: { ...again.stateUpdates, currentGate: SAFETY_LINK_GATE, safetyCheckAskedAgain: true },
    };
  }

  const back = questionAgain(session, session.safetyCheckReturnGate ?? 'GATE1_INTENT');
  return { ...back, stateUpdates: { ...back.stateUpdates, ...done } };
}
