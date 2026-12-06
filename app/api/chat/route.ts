// Street Support VA v7 API Route
// Handles session state and Claude interpretation fallback

import { NextRequest, NextResponse } from 'next/server';
import { SAFETY_DISCLOSURE_GATE, handleSafetyDisclosureAnswer, interceptSafetyDisclosure } from '@/lib/handlers/safetyDisclosureCheck';
import { checkScope, detectAdviceQuestion, interpretWithClaude } from '@/lib/claudeClassifiers';
import type { SessionState, RoutingResult } from '@/lib/types';
import { crisisQuestionFallback, isStrictCrisisGate, parseStrictChoice } from '@/lib/handlers/crisis';
import {
  createSession,
  processInput,
  getFirstMessage,
  parseUserInput,
  parseHousingSituationInput,
  parseGenderInput,
  GENDER_GATES,
  heldTransAnswer,
  processLocationInput,
  interceptUnder16Age,
  secondScreenPhraseKey
} from '@/lib/stateMachine';
import { getPhrase } from '@/lib/phrasebank';
import { generalSafetyExit, isSafetyGate, parseSafetyChoice } from '@/lib/handlers/safety';
import { isLiveReadEnabled, runWithServicePool, type ServicePool } from '@/lib/data/servicePool';
import { loadServicesNear } from '@/lib/data/platformServices';
import { poolForTurn } from '@/lib/data/liveReadGates';

// Which turns read live, and why, is in lib/data/liveReadGates.ts. `input` is
// what the state machine is given for this turn.
async function servicePoolFor(session: SessionState, input: string): Promise<ServicePool | null> {
  if (!isLiveReadEnabled()) return null;
  return poolForTurn(session, input, loadServicesNear);
}

// Encode/decode state as base64 for reliable transport
function encodeState(s: SessionState): string {
  return Buffer.from(JSON.stringify(s)).toString('base64');
}

function decodeState(str: string): SessionState | null {
  try {
    return JSON.parse(Buffer.from(str, 'base64').toString('utf8'));
  } catch { 
    return null; 
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = body.message || '';
    const encodedState = body.s || '';
    const locationData = body.locationData; // Location result from widget
    
    // Decode or create session
    let session: SessionState = decodeState(encodedState) || createSession(crypto.randomUUID());
    
    console.log(`[VA] Gate: ${session.currentGate}`);
    
    // INIT -> return first message (crisis gate)
    if (session.currentGate === 'INIT') {
      const result = getFirstMessage(session);
      session = { ...session, ...result.stateUpdates };
      
      return NextResponse.json({
        s: encodeState(session),
        m: result.text,
        o: result.options,
        e: false
      });
    }
    
    // Handle location result from widget
    if (message === '__LOCATION_RESULT__' && locationData) {
      // Log the local authority only. Coordinates are never logged: the
      // Analytics Contract limits geographic analysis to local authority level.
      console.log('[VA] Location result:', JSON.stringify({
        success: !!locationData.success,
        localAuthority: locationData.localAuthority ?? null,
        inWMCA: locationData.isWMCA ?? null,
      }));
      
      const result = processLocationInput(session, locationData);
      session = { ...session, ...result.stateUpdates };
      
      return NextResponse.json({
        s: encodeState(session),
        m: result.text,
        o: result.options,
        e: result.sessionEnded,
        responseType: result.responseType
      });
    }
    
    // At the escalation steps, anything other than one of their three choices
    // is a fresh answer to the question they interrupted, as at "Is that
    // right?" (#124): so the under-16 check and the safety check read it as
    // they would there, and a typed "under 16" or "my partner hits me" is not
    // lost (technical lead's review of #123, 6 December 2026).
    if ((session.currentGate === 'ESCALATION_LEVEL_1' || session.currentGate === 'ESCALATION_LEVEL_2') && session.escalationReturnGate) {
      const stepPhrase = getPhrase(session.currentGate === 'ESCALATION_LEVEL_1' ? 'ESCALATION_LEVEL_1_BRIDGE' : 'ESCALATION_LEVEL_2_INTERVENTION', session.isSupporter);
      if (parseStrictChoice(message, stepPhrase?.options) === null) {
        session = { ...session, currentGate: session.escalationReturnGate };
      }
    }

    // Mid-conversation under-16 safeguarding intercept.
    // Runs at every gate, not just early gates. Must fire BEFORE any Claude
    // classifier (checkScope, detectAdviceQuestion) to ensure safeguarding
    // is never gated behind an async API call.
    const under16Exit = interceptUnder16Age(session, message);
    if (under16Exit) {
      session = { ...session, ...under16Exit.stateUpdates };
      return NextResponse.json({
        s: encodeState(session),
        m: under16Exit.text,
        o: under16Exit.options,
        e: under16Exit.sessionEnded,
      });
    }

    // Safety disclosure check (Safety Disclosure Check Design Note v1.0):
    // directly after the under-16 check, before any Claude classifier and any
    // step's own handling. Its own question is read strictly, by code only, and
    // never reaches the AI or the unclear-answer escalation. The check itself is
    // not logged; a Yes that ends at a Safety exit records the session end below.
    const safetyCheck = session.currentGate === SAFETY_DISCLOSURE_GATE
      ? handleSafetyDisclosureAnswer(session, message)
      : interceptSafetyDisclosure(session, message);
    if (safetyCheck) {
      session = { ...session, ...safetyCheck.stateUpdates };
      // The check itself is not logged. Where a Yes ends the conversation at a
      // Safety exit, the session end is recorded as at every other Safety exit
      // (Managing Director, 29 November 2026).
      if (safetyCheck.sessionEnded) {
        console.log('[VA] SESSION END:', JSON.stringify({
          id: session.sessionId,
          la: session.localAuthority,
          userType: session.safetyCheckCameAs ?? session.userType,
          age: session.ageCategory,
          need: session.supportNeed,
          homeless: session.homeless,
          safeguarding: session.safeguardingType,
          escalation: session.escalationLevel,
          duration: session.duration,
          routeType: session.routeType
        }));
      }
      return NextResponse.json({
        s: encodeState(session),
        m: safetyCheck.text,
        o: safetyCheck.options,
        e: safetyCheck.sessionEnded ?? false,
        responseType: safetyCheck.responseType,
        ms: safetyCheck.multiSelect,
      });
    }

    // Get current phrase for option parsing
    const currentPhrase = getPhrase(
      session.currentGate === 'B5_SECOND_SCREEN' ? secondScreenPhraseKey(session.v4Option) : session.currentGate,
      session.isSupporter,
    );

    const isCrisisGate = session.currentGate === 'GATE0_CRISIS_DANGER';
    // The crisis question and the questions it leads to read only a chosen
    // option: no keywords, no Claude, and never the general escalation (#93).
    const strictGate = isStrictCrisisGate(session.currentGate);

    // Check for out-of-scope requests at early gates. Never at the crisis
    // question: typed text there is not sent to Claude or matched to advice.
    const earlyGates = ['GATE1_INTENT', 'B4_ADVICE_TOPIC_SELECTION', 'ADVICE_BRIDGE'];
    if (earlyGates.includes(session.currentGate) && message.length > 5 && !/^\d+$/.test(message.trim())) {
      const scope = await checkScope(message);
      if (scope === 'out_of_scope') {
        const outOfScope = getPhrase('OUT_OF_SCOPE_GENERAL', session.isSupporter);
        return NextResponse.json({
          s: encodeState(session),
          m: outOfScope?.text || 'I\'m here to help with housing and homelessness support. Is there something related to that I can help you with?',
          o: currentPhrase?.options,
          e: false
        });
      }

      // Check for advice questions (tangent handling)
      const advicePhraseKey = await detectAdviceQuestion(message);
      if (advicePhraseKey) {
        console.log(`[VA] Advice tangent detected: ${advicePhraseKey}`);
        const adviceContent = getPhrase(advicePhraseKey, session.isSupporter);
        const adviceBridge = getPhrase('ADVICE_BRIDGE', session.isSupporter);

        if (adviceContent) {
          // Set gate to ADVICE_BRIDGE so next response is handled correctly
          session.currentGate = 'ADVICE_BRIDGE';

          // Return advice content with bridge options
          return NextResponse.json({
            s: encodeState(session),
            m: `${adviceContent.text}\n\n---\n\n${adviceBridge?.text || 'Is there anything else I can help with?'}`,
            o: adviceBridge?.options || ['Connect me to support services', 'I have another question', 'That\'s all I needed, thanks'],
            e: false
          });
        }
      }
    }

    // The name question takes free text. It is passed to the state machine as
    // typed and never sent to Claude for interpretation. The under-16 check
    // above has already run on it.
    const isNameGate = session.currentGate === 'PREFERRED_NAME_ASK';
    // The noticing step reads several numbers or exact words itself, and never
    // asks the AI: it rests only on what the person states (design note 3.5).
    // A trans answer typed at B4 or B5 gender is passed as typed and never sent
    // to the AI, so it is never read as Male or Female (stateMachine.ts).
    const isRawGate = isNameGate || session.currentGate === 'B5_NOTICING' || session.currentGate === 'B5_NOT_SURE' || session.currentGate === 'B5_HOUSING_OFFER'
      || heldTransAnswer(session.currentGate, message);

    // The Safety from harm route bypasses the AI (Safeguarding Contract 3.3).
    // Only a chosen option counts: no keyword matching, no Claude, and never the
    // general escalation, which leads to the matcher.
    const safetyGate = isSafetyGate(session.currentGate);
    // The first question and its second screens: a number or the option's own
    // words only. The loose first-word match would read "a" on "A hot meal",
    // or "staying" on the Safety option, into unrelated text.
    // The care questions likewise: the loose match would read a typed "no" as
    // "No, but I have a social worker".
    const menuGate = session.currentGate === 'B5_MAIN_SUPPORT_NEED' || session.currentGate === 'B5_SECOND_SCREEN'
      || session.currentGate === 'C3Q11_EVER_IN_CARE_16_17' || session.currentGate === 'C3Q11_EVER_IN_CARE'
      || session.currentGate === 'C3Q11A_CARE_COUNCIL';

    // Try to parse user input
    // "Carry on" after the crisis help: only "Carry on" or 1 carries on.
    // Anything else brings the crisis question back, so someone who types "4"
    // or "domestic abuse" is not taken on to location (technical lead's review
    // of #93, 29 November 2026).
    const isCarryOn = session.currentGate === 'CRISIS_UNCLEAR_HELP';
    if (isCarryOn && parseStrictChoice(message, ['Carry on']) !== 1) {
      const again = getPhrase('GATE0_CRISIS_DANGER', session.isSupporter);
      session = { ...session, currentGate: 'GATE0_CRISIS_DANGER', unclearCount: 0 };
      return NextResponse.json({ s: encodeState(session), m: `I didn't quite catch that. Please choose one of the options.\n\n${again?.text ?? ''}`, o: again?.options, e: false });
    }
    let parsed = isRawGate
      ? 0
      : isCarryOn
        ? 1
      : strictGate
        ? parseStrictChoice(message, currentPhrase?.options)
      : safetyGate
        ? parseSafetyChoice(message, currentPhrase?.options)
        : menuGate
          ? parseSafetyChoice(message, currentPhrase?.options)
          : session.currentGate === 'B6_HOMELESSNESS_STATUS'
            ? parseHousingSituationInput(message, currentPhrase?.options)
            : GENDER_GATES.has(session.currentGate)
              ? parseGenderInput(message, currentPhrase?.options, session.currentGate)
              : parseUserInput(message, currentPhrase?.options);
    
    // If parsing failed and we have options, try Claude interpretation, except
    // on the Safety route, at the crisis question and the questions it leads
    // to, where only buttons, numbers and close matches count, and at the
    // gender questions, where an unclear answer is asked again so only a
    // clearly stated Male can hide women-only services (Managing Director,
    // 29 November 2026, on James Cross's review of #81)
    const genderGate = GENDER_GATES.has(session.currentGate);
    if (parsed === null && currentPhrase?.options && !safetyGate && !isCrisisGate && !strictGate && !genderGate) {
      parsed = await interpretWithClaude(message, currentPhrase.options);
    }
    
    // If still unclear, handle escalation
    if (parsed === null) {
      session.unclearCount++;

      // On the Safety route: ask once more; after that, show every line on the
      // route, 999 first, so no one is left without help.
      if (safetyGate) {
        if (session.unclearCount >= 2) {
          const help = generalSafetyExit(session);
          session = { ...session, ...help.stateUpdates, unclearCount: 0 };
          console.log('[VA] SESSION END:', JSON.stringify({
            id: session.sessionId,
            la: session.localAuthority,
            userType: session.safetyCheckCameAs ?? session.userType,
            age: session.ageCategory,
            need: session.supportNeed,
            homeless: session.homeless,
            safeguarding: session.safeguardingType,
            escalation: session.escalationLevel,
            duration: session.duration,
            routeType: session.routeType
          }));
          return NextResponse.json({
            s: encodeState(session),
            m: help.text,
            o: help.options,
            e: help.sessionEnded,
          });
        }
        return NextResponse.json({
          s: encodeState(session),
          m: `I didn't quite catch that. Please choose one of the options.\n\n${currentPhrase?.text || ''}`,
          o: currentPhrase?.options,
          e: false
        });
      }
      
      // At the strict crisis questions: ask once more; after that, show help
      // at once (#93).
      if (strictGate && session.unclearCount >= 2) {
        session.unclearCount = 0;
        return respond(session, crisisQuestionFallback(session));
      }
      if (strictGate) {
        return NextResponse.json({
          s: encodeState(session),
          m: `I didn't quite catch that. Please choose one of the options.\n\n${currentPhrase?.text || ''}`,
          o: currentPhrase?.options,
          e: false
        });
      }

      // The under-16 and fire or flood area questions stay out of the
      // escalation, like the crisis question: ask once more, then treat it as
      // "Somewhere else", so the national lines (Childline, Shelter) show
      // rather than general results (technical lead's review of #123,
      // 6 December 2026).
      if (session.currentGate === 'CRISIS_UNDER16_LOCATION' || session.currentGate === 'CRISIS_FIRE_FLOOD_LOCATION') {
        if (session.unclearCount >= 2) {
          session.unclearCount = 0;
          const somewhereElse = String(currentPhrase?.options?.length ?? 8);
          return respond(session, processInput(session, somewhereElse));
        }
        return NextResponse.json({
          s: encodeState(session),
          m: `I didn't quite catch that. Please choose one of the options.\n\n${currentPhrase?.text || ''}`,
          o: currentPhrase?.options,
          e: false
        });
      }

      // Level 1 escalation at 2 unclear
      if (session.unclearCount === 2) {
        const level1 = getPhrase('ESCALATION_LEVEL_1_BRIDGE', session.isSupporter);
        // The next answer is read against these three choices, not the
        // question underneath: before this, "1" at the age question took the
        // under-16 exit (technical lead, 4 December 2026).
        session.escalationReturnGate = session.currentGate;
        session.currentGate = 'ESCALATION_LEVEL_1';
        session.escalationLevel = 1;
        return NextResponse.json({
          s: encodeState(session),
          m: level1?.text || 'I\'m having trouble understanding. Could you try again?',
          o: level1?.options,
          e: false
        });
      }
      
      // Level 2 escalation at 3+ unclear
      if (session.unclearCount >= 3) {
        const level2 = getPhrase('ESCALATION_LEVEL_2_INTERVENTION', session.isSupporter);
        session.escalationLevel = 2;
        // The question they were on, so "Carry on with the questions" goes back
        // to it (technical lead, 6 December 2026; was #130).
        if (session.currentGate !== 'ESCALATION_LEVEL_1') session.escalationReturnGate = session.currentGate;
        session.currentGate = 'ESCALATION_LEVEL_2';
        
        return NextResponse.json({
          s: encodeState(session),
          m: level2?.text || 'This doesn\'t seem to be working. Let me help another way.',
          o: level2?.options,
          e: false
        });
      }
      
      // Simple retry
      return NextResponse.json({
        s: encodeState(session),
        m: `I didn't quite catch that. Please reply with a number from the options.\n\n${currentPhrase?.text || ''}`,
        o: currentPhrase?.options,
        e: false
      });
    }
    
    // Reset unclear count on successful parse. The noticing step reads its own
    // answer and keeps its own count, so a second unclear answer reaches results.
    // Choosing at the level 1 step keeps the count, so a further unclear answer
    // reaches level 2 and its phone number (technical lead, 6 December 2026).
    if (session.currentGate !== 'B5_NOTICING' && session.currentGate !== 'B5_NOT_SURE' && session.currentGate !== 'B5_HOUSING_OFFER' && session.currentGate !== 'ESCALATION_LEVEL_1') session.unclearCount = 0;
    
    // Process the input through state machine
    const input = isRawGate ? message : String(parsed);
    const pool = await servicePoolFor(session, input);
    const result = runWithServicePool(pool, () => processInput(session, input));
    return respond(session, result);
    
  } catch (error) {
    return errorResponse(error);
  }
}

function respond(before: SessionState, result: RoutingResult) {
    const session: SessionState = { ...before, ...result.stateUpdates };
    
    console.log(`[VA] -> Next gate: ${session.currentGate}, Ended: ${result.sessionEnded}`);
    
    // Log session end for analytics
    if (result.sessionEnded) {
      console.log('[VA] SESSION END:', JSON.stringify({
        id: session.sessionId,
        la: session.localAuthority,
        userType: session.safetyCheckCameAs ?? session.userType,
        age: session.ageCategory,
        need: session.supportNeed,
        homeless: session.homeless,
        safeguarding: session.safeguardingType,
        escalation: session.escalationLevel,
        duration: session.duration,
        routeType: session.routeType
      }));
    }
    
    return NextResponse.json({
      s: encodeState(session),
      m: result.text,
      o: result.options,
      e: result.sessionEnded,
      responseType: result.responseType,
      ms: result.multiSelect,
    });
}

function errorResponse(error: unknown) {
    console.error('[VA] Error:', error);
    
    // Graceful fallback
    return NextResponse.json({ 
      m: `Something went wrong. Please contact Shelter directly:

Shelter Emergency Helpline
0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)
https://england.shelter.org.uk`, 
      e: true 
    }, { status: 500 });
}
