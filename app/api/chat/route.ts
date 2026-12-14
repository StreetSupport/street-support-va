// Street Support VA v7 API Route
// Handles session state and Claude interpretation fallback

import { NextRequest, NextResponse } from 'next/server';
import { SAFETY_DISCLOSURE_GATE, SAFETY_LINK_GATE, SAFETY_LINK_MESSAGE, handleSafetyDisclosureAnswer, handleSafetyLinkAnswer, interceptSafetyDisclosure, openSafetyLink, safetyLinkAvailable } from '@/lib/handlers/safetyDisclosureCheck';
import { checkScope, detectAdviceQuestion, interpretWithClaude } from '@/lib/claudeClassifiers';
import { searchOrganisations, searchTerm } from '@/lib/data/organisationSearch';
import type { SessionState, RoutingResult } from '@/lib/types';
import { crisisQuestionFallback, isStrictCrisisGate, parseStrictChoice } from '@/lib/handlers/crisis';
import {
  createSession,
  processInput,
  applyStarterIntent,
  organisationSearchResult,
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
// The Safety option's own words on the first menu (lib/safetyRouteSwitch.ts).
const SAFETY_OPTION_LABEL = 'Staying safe from abuse, exploitation or harm';

// A yes or no to "Is that right?", read by fixed words only, never by AI:
// the option's number or words, or a plain yes or no. Anything else is null,
// and is taken as a fresh answer to the question (backlog item 98).
const YES_WORDS = new Set(['yes', 'y', 'yeah', 'yep', 'yup', 'yes please', 'correct', 'thats right', 'that is right', 'right', 'ok', 'okay', 'sure',
  // Common short forms and typos (technical lead's review of #124, 6 December 2026).
  'yea', 'yeh', 'yh', 'ye', 'ya', 'yess', 'yesss', 'yas', 'yeah thats right', 'yes thats right', 'thats it']);
const NO_WORDS = new Set(['no', 'n', 'nope', 'nah', 'no thanks', 'not quite', 'wrong', 'thats wrong', 'not right', 'noo', 'na', 'no its not', 'no thats wrong']);

// A typed age at the age questions is read by code, never by AI and with no
// confirmation, so a typed "15" or "fifteen" goes straight to the under-16
// exit as before (technical lead's review of #124, 6 December 2026; the same
// reason the age note gives for not confirming the trigger).
const AGE_GATES = new Set(['B5_PROFILE_AGE', 'C3Q3_AGE']);
const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function readTypedAge(message: string): number | null {
  const plain = message.toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(im|i am|age|aged|my age is)\s+/, '').replace(/\s+(years? old|yrs? old|years?|yrs?|yo)$/, '').trim();
  if (/^\d{1,3}$/.test(plain)) { const n = Number(plain); return n <= 120 ? n : null; }
  const unit = UNITS.indexOf(plain);
  if (unit >= 0) return unit;
  const m = plain.match(/^([a-z]+)(?:[ -]([a-z]+))?$/);
  if (m) {
    const t = TENS.indexOf(m[1]);
    if (t >= 2) {
      if (!m[2]) return t * 10;
      const u = UNITS.indexOf(m[2]);
      if (u >= 1 && u <= 9) return t * 10 + u;
    }
  }
  return null;
}
/** True if the message is just one of the question's button numbers. */
function isButtonNumber(message: string, options?: string[]): boolean {
  const m = message.trim().match(/^(\d{1,2})\.?$/);
  return !!m && !!options && Number(m[1]) >= 1 && Number(m[1]) <= options.length;
}
/** The age band's option number: Under 16, 16-17, 18-24, 25 or over. */
function ageBandChoice(age: number): number {
  return age < 16 ? 1 : age < 18 ? 2 : age < 25 ? 3 : 4;
}
function readConfirmation(message: string, options?: string[]): 'yes' | 'no' | null {
  const choice = parseSafetyChoice(message, options);
  if (choice === 1) return 'yes';
  if (choice === 2) return 'no';
  const plain = message.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  if (YES_WORDS.has(plain)) return 'yes';
  if (NO_WORDS.has(plain)) return 'no';
  return null;
}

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

// Asking again after an unclear answer: where the question opens with 999, it
// stays first and the "didn't catch that" line follows it, as the safety
// disclosure check already does, so a first unclear
// answer never pushes 999 down the screen (principle 3; technical lead's test
// runs, 13 December 2026).
function retryKeeping999First(text: string): string {
  const retry = "I didn't quite catch that. Please choose one of the options.";
  const [first, ...rest] = text.split('\n\n');
  if (first && first.includes('999') && rest.length) return `${first} ${retry}\n\n${rest.join('\n\n')}`;
  return `${retry}\n\n${text}`;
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
      // The welcome screen's choice, carried to after the crisis question
      // (Managing Director, 14 December 2026). Only these three values count.
      const starter = body.starter === 'ADVICE' || body.starter === 'SERVICES' || body.starter === 'ORGANISATION' ? body.starter : null;
      session = { ...session, ...result.stateUpdates, starterIntent: starter };
      
      return reply({
        s: encodeState(session),
        m: result.text,
        o: result.options,
        e: false
      });
    }
    
    // Handle location result from widget
    if (message === '__LOCATION_RESULT__' && locationData) {
      // Text typed in the postcode box that isn't shaped like a postcode never
      // goes to the postcode lookup, so it is read here as it would be anywhere
      // else: the under-16 check and the safety check first, then "not valid"
      // if neither applies. It is not logged (technical lead's review of #134,
      // 9 December 2026).
      const typed = typeof body.typed === 'string' ? body.typed.trim().slice(0, 500) : '';
      if (typed && !locationData.success) {
        const under16 = interceptUnder16Age(session, typed);
        if (under16) {
          session = { ...session, ...under16.stateUpdates };
          return reply({ s: encodeState(session), m: under16.text, o: under16.options, e: under16.sessionEnded });
        }
        const check = interceptSafetyDisclosure(session, typed);
        if (check) {
          session = { ...session, ...check.stateUpdates, aiReading: null, aiScopeReading: null };
          return reply({ s: encodeState(session), m: check.text, o: check.options, e: check.sessionEnded ?? false, responseType: check.responseType, ms: check.multiSelect });
        }
      }

      // Log the local authority only. Coordinates are never logged: the
      // Analytics Contract limits geographic analysis to local authority level.
      console.log('[VA] Location result:', JSON.stringify({
        success: !!locationData.success,
        localAuthority: locationData.localAuthority ?? null,
        inWMCA: locationData.isWMCA ?? null,
      }));
      
      const result = applyStarterIntent(session, processLocationInput(session, locationData));
      // A reading waiting to be confirmed belongs to the question before, so
      // it is cleared once the conversation moves on (independent review).
      session = { ...session, ...result.stateUpdates, aiReading: null, aiScopeReading: null };
      
      return reply({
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
      // A reading waiting to be confirmed belongs to the question before the
      // link, so it is cleared once the link changes the step: after "Go back",
      // a typed "1" answers the question shown, not "yes" to the old reading
      // (#100 meeting item 98; independent review, 4 December 2026).
      const moved = Object.keys(safetyLink.stateUpdates ?? {}).length > 0;
      session = { ...session, ...safetyLink.stateUpdates, ...(moved ? { aiReading: null, aiScopeReading: null } : {}) };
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
      // A reading waiting to be confirmed belongs to the question before the
      // check, so it is cleared: after the check, "1" answers the question shown,
      // not the old reading (staging's safety check meeting item 98).
      session = { ...session, ...safetyCheck.stateUpdates, aiReading: null, aiScopeReading: null };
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

    // An AI reading of a typed answer waiting for the person to confirm it. A
    // yes acts on the option read; a no shows the question again with its
    // buttons; anything else is taken as a fresh answer to the question, so
    // nothing the person types is thrown away (independent review, 4 December
    // 2026). The yes or no is read by fixed words, never sent to AI (Managing
    // Director, 27 November 2026; backlog item 98).
    let confirmedReading: number | null = null;
    // AI's reading that a message isn't about housing or support, waiting for
    // the person to confirm it. A yes gives the out-of-scope reply; anything
    // else shows the question again (backlog item 98).
    if (session.aiScopeReading) {
      const reading = session.aiScopeReading;
      session = { ...session, aiScopeReading: null };
      const confirm = getPhrase('AI_SCOPE_CONFIRM', session.isSupporter);
      const answer = reading.gate === session.currentGate ? readConfirmation(message, confirm?.options) : null;
      if (answer !== null) {
        const outOfScope = getPhrase('OUT_OF_SCOPE_GENERAL', session.isSupporter);
        return reply({
          s: encodeState(session),
          m: answer === 'yes' ? (outOfScope?.text || '') : (currentPhrase?.text || ''),
          o: currentPhrase?.options,
          e: false
        });
      }
    }
    if (session.aiReading) {
      const reading = session.aiReading;
      session = { ...session, aiReading: null };
      const confirm = getPhrase('AI_READING_CONFIRM', session.isSupporter);
      const answer = reading.gate === session.currentGate ? readConfirmation(message, confirm?.options) : null;
      if (answer === 'yes') {
        confirmedReading = reading.choice;
      } else if (answer === 'no') {
        return reply({
          s: encodeState(session),
          m: currentPhrase?.text || '',
          o: currentPhrase?.options,
          e: false
        });
      }
    }

    // Search for an organisation by name (Managing Director, 14 December 2026).
    // The typed name is used only for the search: never sent to the AI, never
    // logged and not kept. The under-16 and safety checks above have read it.
    // At the results, the three choices are read by code alone; anything else
    // typed there is taken as a new name to search for, so it never reaches the
    // AI either (independent review, 14 December 2026).
    if (session.currentGate === 'ORG_SEARCH_RESULTS') {
      const next = getPhrase('ORG_SEARCH_NEXT', session.isSupporter);
      const choice = parseStrictChoice(message, next?.options);
      if (choice !== null) return respond(session, processInput(session, String(choice)));
    }
    if (session.currentGate === 'ORG_SEARCH_NAME' || session.currentGate === 'ORG_SEARCH_RESULTS') {
      const term = searchTerm(message);
      if (!term) {
        const atResults = session.currentGate === 'ORG_SEARCH_RESULTS';
        const ask = getPhrase(atResults ? 'ORG_SEARCH_NEXT' : 'ORG_SEARCH_RETRY', session.isSupporter);
        const m = atResults ? `I didn't quite catch that. Please choose one of the options.\n\n${ask?.text ?? ''}` : ask?.text ?? '';
        return reply({ s: encodeState(session), m, o: ask?.options, e: false });
      }
      const result = organisationSearchResult(session, await searchOrganisations(term, areaSlug(session.localAuthority)));
      session = { ...session, ...result.stateUpdates, aiReading: null, aiScopeReading: null };
      return reply({ s: encodeState(session), m: result.text, o: result.options, e: false });
    }

    // Check for out-of-scope requests at early gates. Never at the crisis
    // question: typed text there is not sent to Claude or matched to advice.
    const earlyGates = ['GATE1_INTENT', 'ADVICE_TOPIC', 'ADVICE_BRIDGE'];
    if (confirmedReading === null && earlyGates.includes(session.currentGate) && message.length > 5 && !/^\d+$/.test(message.trim())) {
      const scope = await checkScope(message);
      // AI's reading is reflected back, and the out-of-scope reply is given
      // only on the person's yes (backlog item 98).
      if (scope === 'out_of_scope') {
        const confirm = getPhrase('AI_SCOPE_CONFIRM', session.isSupporter);
        session = { ...session, aiScopeReading: { gate: session.currentGate } };
        return reply({
          s: encodeState(session),
          m: confirm?.text || '',
          o: confirm?.options,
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
    // "Was this helpful?" is read by option only, never by the AI: anything
    // else ends the conversation with nothing recorded.
    const isRawGate = isNameGate || session.currentGate === 'FEEDBACK_HELPFUL' || session.currentGate === 'FEEDBACK_CONTACT' || session.currentGate === 'B5_NOTICING' || session.currentGate === 'B5_NOT_SURE' || session.currentGate === 'B5_HOUSING_OFFER'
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
    // At the age questions a typed age is read before the options are matched,
    // so a bare "16" reads as 16-17 rather than finding "16" inside "Under 16".
    // A button number stays a button (technical lead's review of #124,
    // 8 December 2026).
    if (confirmedReading === null && AGE_GATES.has(session.currentGate) && !isButtonNumber(message, currentPhrase?.options)) {
      const age = readTypedAge(message);
      if (age !== null) parsed = ageBandChoice(age);
    }
    
    // If parsing failed and we have options, try Claude interpretation, except
    // on the Safety route, at the crisis question and the questions it leads
    // to, where only buttons, numbers and close matches count, and at the
    // gender questions, where an unclear answer is asked again so only a
    // clearly stated Male can hide women-only services (Managing Director,
    // 29 November 2026, on James Cross's review of #81)
    const genderGate = GENDER_GATES.has(session.currentGate);
    if (parsed === null && AGE_GATES.has(session.currentGate)) {
      const age = readTypedAge(message);
      if (age !== null) parsed = ageBandChoice(age);
    }
    // The advice screens' own yes-or-no questions are never answered by AI's
    // reading: an unclear answer is asked again, as at the gender questions.
    const adviceYesNoGate = session.currentGate === 'ADVICE_TYPED_CONFIRM' || session.currentGate === 'ADVICE_SITUATION_CONFIRM';
    if (parsed === null && currentPhrase?.options && !safetyGate && !isCrisisGate && !strictGate && !genderGate && !adviceYesNoGate) {
      parsed = await interpretWithClaude(message, currentPhrase.options);
      // Wherever AI reads typed text as one of the options, its reading is
      // reflected back and acted on only once the person confirms it,
      // including at the age questions, so age is never guessed (AI Usage
      // Boundaries Contract 1.1; Managing Director, 27 November and
      // 4 December 2026; backlog item 98).
      if (parsed !== null) {
        const label = currentPhrase.options[parsed - 1];
        // An AI reading of Under 16 at an age question goes straight to the
        // exit, unconfirmed, as the under-16 check does (technical lead's
        // review of #124, 6 December 2026).
        const under16Reading = AGE_GATES.has(session.currentGate) && parsed === 1;
        if (label && !under16Reading) {
          const confirm = getPhrase('AI_READING_CONFIRM', session.isSupporter);
          session = { ...session, aiReading: { gate: session.currentGate, choice: parsed, label } };
          // Where AI has read the Safety option, 999 comes first, as on the
          // safety disclosure check (Managing Director, 4 December 2026).
          const danger = label === SAFETY_OPTION_LABEL ? "If you're in immediate danger, call 999.\n\n" : '';
          return reply({
            s: encodeState(session),
            m: danger + (confirm?.text ?? '').replace('{option}', label),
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
          m: retryKeeping999First(currentPhrase?.text || ''),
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
          m: retryKeeping999First(currentPhrase?.text || ''),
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
          m: retryKeeping999First(currentPhrase?.text || ''),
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
        // The question they were on, so "Carry on with the questions" goes back
        // to it (technical lead, 6 December 2026; was #130).
        if (session.currentGate !== 'ESCALATION_LEVEL_1') session.escalationReturnGate = session.currentGate;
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
    // Choosing at the level 1 step keeps the count, so a further unclear answer
    // reaches level 2 and its phone number (technical lead, 6 December 2026).
    if (session.currentGate !== 'B5_NOTICING' && session.currentGate !== 'B5_NOT_SURE' && session.currentGate !== 'B5_HOUSING_OFFER' && session.currentGate !== 'ESCALATION_LEVEL_1') session.unclearCount = 0;
    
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

function respond(before: SessionState, given: RoutingResult) {
    const result = applyStarterIntent(before, given);
    const session: SessionState = { ...before, ...result.stateUpdates };
    
    console.log(`[VA] -> Next gate: ${session.currentGate}, Ended: ${result.sessionEnded}`);
    
    // Log session end for analytics. The record is written when the
    // conversation reaches "Was this helpful?", so someone who closes the chat
    // there still leaves one; the two feedback answers follow on their own
    // line under the same id (technical lead's review of #127, 6 December 2026).
    const feedbackEnded = result.sessionEnded && (before.currentGate === 'FEEDBACK_HELPFUL' || before.currentGate === 'FEEDBACK_CONTACT');
    if (feedbackEnded) {
      console.log('[VA] FEEDBACK:', JSON.stringify({ id: session.sessionId, helpful: session.helpful ?? null, contactIntent: session.contactIntent ?? null }));
    }
    const reachedFeedback = session.currentGate === 'FEEDBACK_HELPFUL' && before.currentGate !== 'FEEDBACK_HELPFUL';
    if ((result.sessionEnded && !feedbackEnded) || reachedFeedback) {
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
