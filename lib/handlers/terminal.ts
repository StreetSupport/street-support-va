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

import { questionAgain } from './safetyDisclosureCheck';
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
    // Done
    const goodbye = getPhrase('TERMINAL_GOODBYE', session.isSupporter);
    return {
      text: withNameBeforeFullStop(goodbye?.text || 'Take care.', session.preferredName),
      stateUpdates: { currentGate: 'SESSION_END', timestampEnd: new Date().toISOString() },
      sessionEnded: true
    };
  }
}

export function handleEscalationLevel1(
  session: SessionState,
  choice: number | null,
  buildTerminalServices: (session: SessionState) => TerminalResult,
  restartSession: () => RoutingResult
): RoutingResult {
  switch (choice) {
    case 1: { // Explain differently -> back to the question it interrupted,
      // shown as it was, including the screens built from the conversation
      // (questionAgain: the second screens, the area check). The count is kept.
      const back = session.escalationReturnGate ?? 'GATE0_CRISIS_DANGER';
      const again = questionAgain(session, back);
      return { ...again, stateUpdates: { ...again.stateUpdates, currentGate: back, escalationReturnGate: null } };
    }
    case 2: // Skip
      // Would need to track "next gate" - for now go to terminal
      const result = buildTerminalServices(session);
      const additionalNeeds = getPhrase('TERMINAL_ADDITIONAL_NEEDS', session.isSupporter);
      return {
        text: result.text + '\n' + additionalNeeds?.text,
        options: additionalNeeds?.options,
        stateUpdates: { currentGate: 'TERMINAL_ADDITIONAL_NEEDS', skipCount: session.skipCount + 1, unclearCount: 0, ...(result.terminalOutcome ? { terminalOutcome: result.terminalOutcome } : {}) },
        sessionEnded: false
      };
    case 3: { // Restart, with the unclear count back to 0, as Skip (technical
      // lead's review of #123, 8 December 2026).
      const r = restartSession();
      return { ...r, stateUpdates: { ...r.stateUpdates, unclearCount: 0 } };
    }
    default: {
      // The three choices again, still on this step.
      const again = phrase('ESCALATION_LEVEL_1_BRIDGE', session.isSupporter);
      return { ...again, stateUpdates: { currentGate: 'ESCALATION_LEVEL_1' } };
    }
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
    case 3: { // Continue: back to the question they were on, with a fresh count
      // (technical lead, 6 December 2026: this showed the missing
      // ESCALATION_LEVEL_2 phrase and the conversation could not move on).
      // With no return step saved, back to the first question, as level 1 does
      // (technical lead's review of #123, 8 December 2026).
      const back = session.escalationReturnGate ?? 'GATE0_CRISIS_DANGER';
      const again = questionAgain(session, back);
      return { ...again, stateUpdates: { ...again.stateUpdates, currentGate: back, unclearCount: 0, escalationReturnGate: null } };
    }
    default:
      return phrase('ESCALATION_LEVEL_2_INTERVENTION', session.isSupporter);
  }
}
