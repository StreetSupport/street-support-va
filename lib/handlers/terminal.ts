/**
 * Terminal and escalation handlers
 *
 * Handles terminal and escalation gates:
 * - TERMINAL_ADDITIONAL_NEEDS
 * - ESCALATION_LEVEL_1
 * - ESCALATION_LEVEL_2
 *
 * These handlers manage the end of conversation flow,
 * additional needs selection, and escalation pathways.
 */

import { getPhrase } from '../phrasebank';
import type { SessionState, RoutingResult, TerminalResult } from '../types';
import { phrase } from './shared';
import { withNameBeforeFullStop } from '../utils/preferredName';

// ============================================================================
// Gate handlers
// ============================================================================

export function handleTerminalAdditionalNeeds(session: SessionState, choice: number | null): RoutingResult {
  if (choice === 1 && session.needCount < 3) {
    // Another need
    return {
      ...phrase('B5_MAIN_SUPPORT_NEED', session.isSupporter),
      stateUpdates: { currentGate: 'B5_MAIN_SUPPORT_NEED' }
    };
  } else {
    // Done: one optional question, "Was this helpful?", before the goodbye
    // (Analytics Contract v2.0, structured feedback; the rating only, no free
    // text: Managing Director, 6 December 2026).
    return { ...phrase('FEEDBACK_HELPFUL', session.isSupporter), stateUpdates: { currentGate: 'FEEDBACK_HELPFUL' } };
  }
}

export const HELPFUL_ANSWERS = ['Yes', 'Partly', 'No'] as const;

/**
 * The answer to "Was this helpful?", then the goodbye. Anything other than one
 * of the three answers is not stated: it is never sent to the AI, and the
 * conversation still ends with the goodbye.
 */
export function handleFeedbackHelpful(session: SessionState, choice: number | null): RoutingResult {
  if (choice === null) return feedbackAgain(session, 'FEEDBACK_HELPFUL');
  const helpful = choice >= 1 && choice <= HELPFUL_ANSWERS.length ? HELPFUL_ANSWERS[choice - 1] : null;
  // After Yes or Partly, one more question: whether they expect to get in
  // touch (Managing Director, 6 December 2026). After No or anything else,
  // straight to the goodbye.
  if (helpful === 'Yes' || helpful === 'Partly') {
    return { ...phrase('FEEDBACK_CONTACT', session.isSupporter), stateUpdates: { currentGate: 'FEEDBACK_CONTACT', helpful } };
  }
  return goodbye(session, { helpful });
}

export const CONTACT_ANSWERS = ['Yes', 'Maybe', 'No'] as const;

/**
 * Whether they expect to get in touch with any of the support suggested.
 * Read by option only, like the rating: anything else is not stated.
 */
export function handleFeedbackContact(session: SessionState, choice: number | null): RoutingResult {
  if (choice === null) return feedbackAgain(session, 'FEEDBACK_CONTACT');
  const contactIntent = choice >= 1 && choice <= CONTACT_ANSWERS.length ? CONTACT_ANSWERS[choice - 1] : null;
  return goodbye(session, { contactIntent });
}

/**
 * Typed text at a feedback question is not an answer: it is never sent to the
 * AI and nothing is recorded, and the conversation does not end on it. Where
 * to get help straight away comes first, then the question again (technical
 * lead's review of #127, 6 December 2026: "I want to kill myself" here had
 * ended the conversation with the goodbye).
 */
function feedbackAgain(session: SessionState, gate: 'FEEDBACK_HELPFUL' | 'FEEDBACK_CONTACT'): RoutingResult {
  const help = getPhrase('FEEDBACK_TYPED_HELP', session.isSupporter)?.text ?? '';
  const q = phrase(gate, session.isSupporter);
  return { ...q, text: `${help}\n\n${q.text}`, stateUpdates: { currentGate: gate }, sessionEnded: false };
}

function goodbye(session: SessionState, updates: Partial<SessionState>): RoutingResult {
  const bye = getPhrase('TERMINAL_GOODBYE', session.isSupporter);
  return {
    text: withNameBeforeFullStop(bye?.text || 'Take care.', session.preferredName),
    stateUpdates: { ...updates, currentGate: 'SESSION_END', timestampEnd: new Date().toISOString() },
    sessionEnded: true
  };
}

export function handleEscalationLevel1(
  session: SessionState,
  choice: number | null,
  buildTerminalServices: (session: SessionState) => TerminalResult,
  restartSession: () => RoutingResult
): RoutingResult {
  switch (choice) {
    case 1: // Explain differently -> retry current
      return phrase(session.currentGate, session.isSupporter);
    case 2: // Skip
      // Would need to track "next gate" - for now go to terminal
      const result = buildTerminalServices(session);
      const additionalNeeds = getPhrase('TERMINAL_ADDITIONAL_NEEDS', session.isSupporter);
      return {
        text: result.text + '\n' + additionalNeeds?.text,
        options: additionalNeeds?.options,
        stateUpdates: { currentGate: 'TERMINAL_ADDITIONAL_NEEDS', skipCount: session.skipCount + 1, ...(result.terminalOutcome ? { terminalOutcome: result.terminalOutcome } : {}) },
        sessionEnded: false
      };
    case 3: // Restart
      return restartSession();
    default:
      return phrase('ESCALATION_LEVEL_1', session.isSupporter);
  }
}

export function handleEscalationLevel2(
  session: SessionState,
  choice: number | null,
  buildTerminalServices: (session: SessionState) => TerminalResult
): RoutingResult {
  switch (choice) {
    case 1: // Services with what we have
      const result2 = buildTerminalServices(session);
      const additionalNeeds = getPhrase('TERMINAL_ADDITIONAL_NEEDS', session.isSupporter);
      return {
        text: result2.text + '\n' + additionalNeeds?.text,
        options: additionalNeeds?.options,
        stateUpdates: { currentGate: 'TERMINAL_ADDITIONAL_NEEDS', ...(result2.terminalOutcome ? { terminalOutcome: result2.terminalOutcome } : {}) },
        sessionEnded: false
      };
    case 2: // Phone number
      const exit = getPhrase('ESCALATION_LEVEL_3_EXIT', session.isSupporter);
      return {
        text: exit?.text || '',
        stateUpdates: { currentGate: 'SESSION_END', escalationLevel: 3, timestampEnd: new Date().toISOString() },
        sessionEnded: true
      };
    case 3: // Continue
      return phrase(session.currentGate, session.isSupporter);
    default:
      return phrase('ESCALATION_LEVEL_2', session.isSupporter);
  }
}
