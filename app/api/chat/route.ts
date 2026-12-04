// Street Support VA v7 API Route
// Handles session state and Claude interpretation fallback

import { NextRequest, NextResponse } from 'next/server';
import { SAFETY_DISCLOSURE_GATE, SAFETY_LINK_GATE, SAFETY_LINK_MESSAGE, handleSafetyDisclosureAnswer, handleSafetyLinkAnswer, interceptSafetyDisclosure, openSafetyLink, safetyLinkAvailable } from '@/lib/handlers/safetyDisclosureCheck';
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
import { placesPoolForTurn, poolForTurn } from '@/lib/data/liveReadGates';
import { loadPlacesToStartNear, runWithPlacesPool, type PlacesPool } from '@/lib/data/placesToStart';
import { areaSlug, loadAdvice, runWithAdvice, type AdviceRead } from '@/lib/data/websiteAdvice';
import { adviceTypedConfirm, adviceReadNeeded } from '@/lib/handlers/advice';

// Which turns read live, and why, is in lib/data/liveReadGates.ts. `input` is
// what the state machine is given for this turn.
async function servicePoolFor(session: SessionState, input: string): Promise<ServicePool | null> {
  if (!isLiveReadEnabled()) return null;
  return poolForTurn(session, input, loadServicesNear);
}

// Places to start, on the one turn that offers them (liveReadGates.ts). Behind
// the same switch as the services read.
async function placesPoolFor(session: SessionState, input: string): Promise<PlacesPool | null> {
  if (!isLiveReadEnabled()) return null;
  return placesPoolForTurn(session, input, loadPlacesToStartNear);
}

// The website's advice, only on a turn that shows it: a topic's questions, an
// answer, or a typed question matched to advice (lib/data/websiteAdvice.ts).
// Never at the crisis question or on the Safety route. The area is the only
// thing sent to the website.
async function adviceFor(session: SessionState): Promise<AdviceRead | null> {
  const slug = areaSlug(session.localAuthority);
  return slug ? loadAdvice(slug) : null;
}

// Encode/decode state as base64 for reliable transport
// The advice screens where AI may read typed text as one of the options. Its
// reading is confirmed before it is acted on.
const ADVICE_READING_GATES = new Set(['ADVICE_TOPIC', 'ADVICE_HOUSING_SITUATION', 'ADVICE_QUESTION', 'ADVICE_BRIDGE']);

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

    // Every reply says whether the "Help with staying safe" link shows at the
    // step it leaves the person on (sl), read from the session as it then is.
    // (Named reply, not respond: respond(before, result) below builds a reply
    // from the state machine's result, and adds sl the same way.)
    const reply = (out: Record<string, unknown>) =>
      NextResponse.json({ ...out, sl: safetyLinkAvailable(session) });
    
    console.log(`[VA] Gate: ${session.currentGate}`);
    
    // INIT -> return first message (crisis gate)
    if (session.currentGate === 'INIT') {
      const result = getFirstMessage(session);
      session = { ...session, ...result.stateUpdates };
      
      return reply({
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
      
      return reply({
        s: encodeState(session),
        m: result.text,
        o: result.options,
        e: result.sessionEnded,
        responseType: result.responseType
      });
    }
    
    // Mid-conversation under-16 safeguarding intercept.
    // Runs at every gate, not just early gates. Must fire BEFORE any Claude
    // classifier (checkScope, detectAdviceQuestion) to ensure safeguarding
    // is never gated behind an async API call.
    const under16Exit = interceptUnder16Age(session, message);
    if (under16Exit) {
      session = { ...session, ...under16Exit.stateUpdates };
      return reply({
        s: encodeState(session),
        m: under16Exit.text,
        o: under16Exit.options,
        e: under16Exit.sessionEnded,
      });
    }

    // The "Help with staying safe" link (design paper H13): its confirming
    // question, and the answer to it. Read strictly, by code only, before any
    // Claude classifier and any step's own handling. Nothing about it is logged.
    const safetyLink = message === SAFETY_LINK_MESSAGE
      ? openSafetyLink(session)
      : session.currentGate === SAFETY_LINK_GATE
        ? handleSafetyLinkAnswer(session, message)
        : null;
    if (safetyLink) {
      session = { ...session, ...safetyLink.stateUpdates };
      return reply({
        s: encodeState(session),
        m: safetyLink.text,
        o: safetyLink.options,
        e: safetyLink.sessionEnded ?? false,
        responseType: safetyLink.responseType,
        ms: safetyLink.multiSelect,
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
      return reply({
        s: encodeState(session),
        m: safetyCheck.text,
        o: safetyCheck.options,
        e: safetyCheck.sessionEnded ?? false,
        responseType: safetyCheck.responseType,
        ms: safetyCheck.multiSelect,
      });
    }

    // Get current phrase for option parsing. The advice topics and a topic's
    // questions are built on the fly, so they are read from what was shown.
    const builtScreen = (session.currentGate === 'ADVICE_TOPIC' || session.currentGate === 'ADVICE_QUESTION' || session.currentGate === 'ADVICE_TYPED_CONFIRM') ? session.adviceScreen ?? null : null;
    const currentPhrase = builtScreen ?? getPhrase(
      session.currentGate === 'B5_SECOND_SCREEN' ? secondScreenPhraseKey(session.v4Option) : session.currentGate,
      session.isSupporter,
    );

    const isCrisisGate = session.currentGate === 'GATE0_CRISIS_DANGER';
    // The crisis question and the questions it leads to read only a chosen
    // option: no keywords, no Claude, and never the general escalation (#93).
    const strictGate = isStrictCrisisGate(session.currentGate);

    // An AI reading waiting for the person to confirm it (advice screens). A
    // yes acts on the option read; anything else shows the question again with
    // its buttons. Handled before anything else reads the message, so the
    // answer is never itself sent to AI (Managing Director, 27 November 2026;
    // backlog item 98).
    let confirmedReading: number | null = null;
    if (session.aiReading) {
      const reading = session.aiReading;
      session = { ...session, aiReading: null };
      const confirm = getPhrase('AI_READING_CONFIRM', session.isSupporter);
      if (reading.gate === session.currentGate && parseSafetyChoice(message, confirm?.options) === 1) {
        confirmedReading = reading.choice;
      } else {
        return NextResponse.json({
          s: encodeState(session),
          m: currentPhrase?.text || '',
          o: currentPhrase?.options,
          e: false
        });
      }
    }

    // Check for out-of-scope requests at early gates. Never at the crisis
    // question: typed text there is not sent to Claude or matched to advice.
    const earlyGates = ['GATE1_INTENT', 'ADVICE_TOPIC', 'ADVICE_BRIDGE'];
    if (confirmedReading === null && earlyGates.includes(session.currentGate) && message.length > 5 && !/^\d+$/.test(message.trim())) {
      const scope = await checkScope(message);
      if (scope === 'out_of_scope') {
        const outOfScope = getPhrase('OUT_OF_SCOPE_GENERAL', session.isSupporter);
        return reply({
          s: encodeState(session),
          m: outOfScope?.text || 'I\'m here to help with housing and homelessness support. Is there something related to that I can help you with?',
          o: currentPhrase?.options,
          e: false
        });
      }

      // Check for advice questions (tangent handling). AI's reading is reflected
      // back first, and the website's answer is shown only on the person's yes:
      // the assistant never acts on AI's reading of typed text alone.
      const adviceQuestionId = await detectAdviceQuestion(message);
      if (adviceQuestionId) {
        console.log(`[VA] Advice tangent detected: ${adviceQuestionId}`);
        const advice = await adviceFor(session);
        const answer = runWithAdvice(advice, () => adviceTypedConfirm({ ...session, intentType: 'ADVICE' }, adviceQuestionId));
        session = { ...session, intentType: 'ADVICE', ...answer.stateUpdates };
        return reply({
          s: encodeState(session),
          m: answer.text,
          o: answer.options,
          e: false
        });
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
      return reply({ s: encodeState(session), m: `I didn't quite catch that. Please choose one of the options.\n\n${again?.text ?? ''}`, o: again?.options, e: false });
    }
    let parsed = confirmedReading !== null
      ? confirmedReading
      : isRawGate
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
    // The advice screens' own yes-or-no questions are never answered by AI's
    // reading: an unclear answer is asked again, as at the gender questions.
    const adviceYesNoGate = session.currentGate === 'ADVICE_TYPED_CONFIRM' || session.currentGate === 'ADVICE_SITUATION_CONFIRM';
    if (parsed === null && currentPhrase?.options && !safetyGate && !isCrisisGate && !strictGate && !genderGate && !adviceYesNoGate) {
      parsed = await interpretWithClaude(message, currentPhrase.options);
      // On the advice screens, AI's reading is reflected back and acted on only
      // once the person confirms it (AI Usage Boundaries Contract 1.1;
      // Managing Director, 27 November 2026; backlog item 98).
      if (parsed !== null && ADVICE_READING_GATES.has(session.currentGate)) {
        const label = currentPhrase.options[parsed - 1];
        if (label) {
          const confirm = getPhrase('AI_READING_CONFIRM', session.isSupporter);
          session = { ...session, aiReading: { gate: session.currentGate, choice: parsed, label } };
          return NextResponse.json({
            s: encodeState(session),
            m: (confirm?.text ?? '').replace('{option}', label),
            o: confirm?.options,
            e: false
          });
        }
      }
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
          return reply({
            s: encodeState(session),
            m: help.text,
            o: help.options,
            e: help.sessionEnded,
          });
        }
        return reply({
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
        return reply({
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
        return reply({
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
        session.currentGate = 'ESCALATION_LEVEL_2';
        
        return reply({
          s: encodeState(session),
          m: level2?.text || 'This doesn\'t seem to be working. Let me help another way.',
          o: level2?.options,
          e: false
        });
      }
      
      // Simple retry
      return reply({
        s: encodeState(session),
        m: `I didn't quite catch that. Please reply with a number from the options.\n\n${currentPhrase?.text || ''}`,
        o: currentPhrase?.options,
        e: false
      });
    }
    
    // Reset unclear count on successful parse. The noticing step reads its own
    // answer and keeps its own count, so a second unclear answer reaches results.
    if (session.currentGate !== 'B5_NOTICING' && session.currentGate !== 'B5_NOT_SURE' && session.currentGate !== 'B5_HOUSING_OFFER') session.unclearCount = 0;
    
    // Process the input through state machine
    const input = isRawGate ? message : String(parsed);
    const [pool, places, adviceRead] = await Promise.all([
      servicePoolFor(session, input),
      placesPoolFor(session, input),
      adviceReadNeeded(session, isRawGate ? null : parsed) ? adviceFor(session) : Promise.resolve(null),
    ]);
    const result = runWithAdvice(adviceRead, () => runWithPlacesPool(places, () => runWithServicePool(pool, () => processInput(session, input))));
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
      sl: safetyLinkAvailable(session),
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
