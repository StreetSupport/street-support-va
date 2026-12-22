import { isSafetyRouteEnabled } from './safetyRouteSwitch';

// Street Support VA v7 Phrasebank - COMPLETE VERSION
// All phrases from CHAR_VA_Phrasebank_v7.md
// Generated 2026-02-01

export interface PhraseEntry {
  text: string;
  options?: string[];
  responseType?: string;
}

// Quick exit note, option A of "Quick exit: proposal for review" (Managing
// Director, 19 November 2026). Shown on the Safety from harm route before the
// first question, and after help on the domestic abuse and sexual violence exits.
// Works for supporters too: it describes whoever is at the screen. The
// "staying safer online" link is added once a page is chosen and checked at
// source; none has been, so none is shown. "It clears our conversation" stands
// once the technical review has verified what the exit clears.
export const QUICK_EXIT_NOTE = `Need to leave quickly? Press "Exit this page". On a keyboard you can also press Shift three times. It clears our conversation, but not your browsing history. You can come back and start again at any time.`;

export const phrasebank: Record<string, PhraseEntry> = {

  // ============================================================
  // OPENING & LANGUAGE
  // ============================================================

  // The assistant says plainly that it uses AI (Managing Director,
  // 4 December 2026; Data Minimisation and Lawful Basis Note, section 8), and
  // that answers are counted anonymously, as the Note's section 9 counts. Counting
  // starts only once this wording is live, never for earlier answers (Managing
  // Director, 2 and 6 December 2026; VA backlog item 107).
  OPENING_LINE: {
    text: `Hello. I'm here to help you find support in your area. I use AI to help understand what you type. Nothing that could identify you is kept, and we count answers anonymously to help improve local services. Privacy info: https://streetsupport.net/about/privacy-and-data/`
  },

  // Not shown for now: translations are parked until January 2027 (Managing Director,
  // 13 and 14 December 2026). See getFirstMessage.
  LANG_HINT_LINE: {
    text: `If you'd prefer to use a different language, just reply in that language and I'll do my best to continue.`
  },

  // ============================================================
  // GATE 0: CRISIS GATE
  // ============================================================

  GATE0_CRISIS_DANGER: {
    text: `Before continuing, I need to check something important.

Are you in crisis or danger right now?

Please reply with the number that fits best:
1. Immediate physical danger
2. Under 16 and need protection
3. Thoughts of harming myself
4. Domestic abuse
5. Sexual violence
6. Lost home due to fire, flood, or emergency
7. None of these apply`,
    options: ["Immediate physical danger", "Under 16 and need protection", "Thoughts of harming myself", "Domestic abuse", "Sexual violence", "Lost home due to fire, flood, or emergency", "None of these apply"]
  },

  GATE0_CRISIS_DANGER__SUPPORTER: {
    text: `Before continuing, please check something important with them.

Which of these fits their situation best?

1. Immediate physical danger
2. Under 16 and need protection
3. Thoughts of harming themselves
4. Domestic abuse
5. Sexual violence
6. Lost home due to fire, flood, or emergency
7. None of these apply`,
    options: ["Immediate physical danger", "Under 16 and need protection", "Thoughts of harming themselves", "Domestic abuse", "Sexual violence", "Lost home due to fire, flood, or emergency", "None of these apply"]
  },

  // ============================================================
  // GATE 1: INTENT
  // ============================================================

  GATE1_INTENT: {
    text: `What are you looking for today?

1. Advice (information or explanation)
2. Help connecting to support (we'll guide you through)
3. Details for a specific organisation`,
    options: ["Advice (information or explanation)", "Help connecting to support (we'll guide you through)", "Details for a specific organisation"]
  },

  // ============================================================
  // SEARCH FOR AN ORGANISATION (Managing Director, 14 December 2026)
  // ============================================================

  ORG_SEARCH_NAME: {
    text: `Which organisation are you looking for? Just type its name.`
  },

  ORG_SEARCH_FOUND: {
    text: `Here's what I found on Street Support. Each one links to its page, where you can see what it offers.`
  },

  ORG_SEARCH_MORE: {
    text: `There are more organisations with that name. Adding the town, or more of the name, will help narrow it down.`
  },

  // Help lines first, 999 at the top: what's typed at the search may not be a
  // name, and the under-16 and safety checks don't catch everything (technical
  // lead's review of #145, as the feedback question on #127).
  ORG_SEARCH_NONE: {
    text: `If you're in immediate danger, call 999. If you need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or call 111, option 2, for the NHS mental health crisis line.

I couldn't find an organisation with that name on Street Support. You could check the spelling or try part of the name.`
  },

  ORG_SEARCH_NONE__SUPPORTER: {
    text: `If they're in immediate danger, call 999. If they need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or they can call 111, option 2, for the NHS mental health crisis line.

I couldn't find an organisation with that name on Street Support. You could check the spelling or try part of the name.`
  },

  ORG_SEARCH_UNAVAILABLE: {
    text: `If you're in immediate danger, call 999. If you need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or call 111, option 2, for the NHS mental health crisis line.

Sorry, I can't search for organisations right now. You can search for one on the Street Support website instead:`
  },

  ORG_SEARCH_UNAVAILABLE__SUPPORTER: {
    text: `If they're in immediate danger, call 999. If they need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or they can call 111, option 2, for the NHS mental health crisis line.

Sorry, I can't search for organisations right now. You can search for one on the Street Support website instead:`
  },

  ORG_SEARCH_RETRY: {
    text: `I didn't quite catch that. Please type the organisation's name.`
  },

  ORG_SEARCH_NEXT: {
    text: `What would you like to do next?

1. Search for another organisation
2. Help connecting to support
3. That's all, thanks`,
    options: ["Search for another organisation", "Help connecting to support", "That's all, thanks"]
  },

  // ============================================================
  // EARLY FLOW: NAME, ACCESS LOCATION, RETURN USER
  // ============================================================

  PREFERRED_NAME_ASK: {
    text: `Before we get started, what would you like to be called? You can skip this if you prefer.`,
    options: ["Skip"]
  },

  PREFERRED_NAME_ASK__SUPPORTER: {
    text: `Before we get started, what would you like to be called? You can skip this if you prefer.`,
    options: ["Skip"]
  },

  ACCESS_LOCATION_ASK: {
    text: `Where are you accessing this service from?`,
    options: ["Library", "Community centre", "Council office", "At home", "On my phone", "Other", "Prefer not to say"]
  },

  ACCESS_LOCATION_ASK__SUPPORTER: {
    text: `Where are you accessing this service from?`,
    options: ["Library", "Community centre", "Council office", "At home", "On my phone", "Other", "Prefer not to say"]
  },

  RETURN_USER_ASK: {
    text: `Have you used Street Support before?`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  RETURN_USER_ASK__SUPPORTER: {
    text: `Have you used Street Support before?`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  RETURN_USER_FOLLOWUP: {
    text: `Welcome back. Were you able to use any of the support we suggested last time?`,
    options: ["Yes, it helped", "Some of it", "No, it didn't work out", "Prefer not to say"]
  },

  RETURN_USER_FOLLOWUP__SUPPORTER: {
    text: `Welcome back. Were they able to use any of the support we suggested last time?`,
    options: ["Yes, it helped", "Some of it", "No, it didn't work out", "Prefer not to say"]
  },

  // ============================================================
  // GATE 2: ROUTE SELECTION
  // ============================================================

  // Says what the quicker route assumes, so choosing it is an informed choice
  // (backlog 62; Managing Director, 6 November 2026). Asked before "who is it
  // for", so it is worded to the person. Ethnicity is left off while its
  // purpose is open (question register Q1).
  GATE2_ROUTE_SELECTION: {
    text: `I'll ask a few questions to understand what support might help most. There are two ways through.

The full guided route asks about things that change which services can help you:
- having children with you, or being pregnant
- a health or mental health condition
- your immigration status
- a criminal conviction
- being LGBTQ+
- having been in care, if you're 16 to 24
- having served in the armed forces

The quicker route asks fewer questions, and assumes none of those apply to you.

If any of them do, the full route will find better matches for you. Which would you prefer?

1. Full guided route
2. Quicker route`,
    options: ["Full guided route", "Quicker route"]
  },

  // ============================================================
  // ADVICE MODE
  // ============================================================

  ADVICE_BOUNDARY: {
    text: `I can explain how things usually work, but I can't tell you what a council or service will decide. For advice about your specific situation, it's best to speak to a specialist service. I can help you find one.`
  },

  ADVICE_BOUNDARY__SUPPORTER: {
    text: `I can explain how things usually work, but I can't tell you what a council or service will decide. For advice about their specific situation, it's best to speak to a specialist service. I can help you find one.`
  },

  ADVICE_BRIDGE: {
    text: `Is there anything else I can help with?

1. Connect me to support services
2. I have another question
3. That's all I needed, thanks`,
    options: ["Connect me to support services", "I have another question", "That's all I needed, thanks"]
  },

  ADVICE_BRIDGE__SUPPORTER: {
    text: `Is there anything else I can help with?

1. Connect them to support services
2. We have another question
3. That's all we needed, thanks`,
    options: ["Connect them to support services", "We have another question", "That's all we needed, thanks"]
  },

  // The advice path reads the website's answers (lib/handlers/advice.ts;
  // Service Matching and Questions Design Note, section 17). These are only the
  // assistant's own framing lines: the advice itself is the website's.

  ADVICE_TOPIC: {
    text: `What would you like to know about?`
  },

  ADVICE_TOPIC__SUPPORTER: {
    text: `What would they like to know about?`
  },

  ADVICE_HOUSING_SITUATION: {
    text: `Which is closest to your situation?

1. I want to keep my home
2. I need somewhere to live
3. I've recently moved in`,
    options: ["I want to keep my home", "I need somewhere to live", "I've recently moved in"]
  },

  ADVICE_HOUSING_SITUATION__SUPPORTER: {
    text: `Which is closest to their situation?

1. They want to keep their home
2. They need somewhere to live
3. They've recently moved in`,
    options: ["They want to keep their home", "They need somewhere to live", "They've recently moved in"]
  },

  ADVICE_SITUATIONS_OPTION: {
    text: `If any of these apply to you`
  },

  ADVICE_SITUATIONS_OPTION__SUPPORTER: {
    text: `If any of these apply to them`
  },

  // Typed text AI reads as an advice question is reflected back first, and the
  // answer is shown only on the person's yes (the commitment on AI reading typed
  // text; the v7 phrasebank's ADVICE_TANGENT_CONFIRMATION pattern). {question} is
  // the website's question title, or the topic where the title can't be read.
  // Typed text that AI read as one of the question's options: the reading is
  // reflected back, and acted on only on the person's yes (Managing Director,
  // 27 November 2026; backlog item 98). Same pattern as ADVICE_TYPED_CONFIRM.
  // {option} is the option's own words.
  AI_READING_CONFIRM: {
    text: `It sounds like you mean this:
{option}

Is that right?

1. Yes
2. Not quite, show me the options again`,
    options: ["Yes", "Not quite, show me the options again"]
  },

  // Typed text that AI read as not about housing or support: the reading is
  // reflected back, and OUT_OF_SCOPE_GENERAL is given only on the person's
  // yes (Managing Director, 4 December 2026; backlog item 98). Voice of the
  // "It sounds like you're asking about... is that right?" phrases.
  AI_SCOPE_CONFIRM: {
    text: `It sounds like you're asking about something other than housing or support. Is that right?

1. Yes
2. No, show me the options again`,
    options: ["Yes", "No, show me the options again"]
  },

  ADVICE_TYPED_CONFIRM: {
    text: `It sounds like you're asking about this:
{question}

Is that right?

1. Yes, show me the answer
2. Not quite, show me the topics`,
    options: ["Yes, show me the answer", "Not quite, show me the topics"]
  },

  ADVICE_SITUATION_CONFIRM: {
    text: `You looked at advice for {situation}. Does that apply to you?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  ADVICE_SITUATION_CONFIRM__SUPPORTER: {
    text: `You looked at advice for {situation}. Does that apply to them?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  ADVICE_QUESTION_LIST: {
    text: `Which of these is closest to your question?`
  },

  ADVICE_QUESTION_LIST__SUPPORTER: {
    text: `Which of these is closest to their question?`
  },

  ADVICE_READ_FULL: {
    text: `Read the full answer:`
  },

  ADVICE_FIND_HELP: {
    text: `Find help near you:`
  },

  ADVICE_READ_MORE: {
    text: `Read more about this:`
  },

  ADVICE_UNAVAILABLE: {
    text: `I can't show that answer right now. You can read it on our website:`
  },

  ADVICE_OUTSIDE_AREA: {
    text: `You can read our advice on our website:`
  },

  ADVICE_LIST_UNAVAILABLE: {
    text: `I can't show those questions right now. You can read them on our website:`
  },


  DEBT_HELP_NATIONAL: {
    text: `Financial struggles are tough.
We'll do everything we can to connect you with local support.
You might also find these resources helpful:

Money and debt advice | CAP UK - https://capuk.org/money-and-debt-advice

Debt Advice from StepChange - https://www.stepchange.org/

Support with Benefits and Grants | Turn2us - https://www.turn2us.org.uk/`
  },

  // ============================================================
  // SECTION B: CORE PROFILE (B1-B7A)
  // ============================================================

  // ============================================================
  // LOCATION DETECTION (Geolocation + Postcode flow)
  // ============================================================

  LOCATION_CONSENT: {
    text: `To help me connect you to the right local services, please allow location access when your browser asks. It only takes a moment, and it means I can show you support that's nearby.

1. Share my location
2. I'll enter my postcode instead
3. I don't want to share my location`,
    options: ["Share my location", "I'll enter my postcode instead", "I don't want to share my location"],
    responseType: "location_consent"
  },

  LOCATION_CONSENT__SUPPORTER: {
    text: `To help me connect them to the right local services, please allow location access when your browser asks. It only takes a moment, and it means I can show support that's nearby.

1. Share location
2. I'll enter their postcode instead
3. I don't want to share location`,
    options: ["Share location", "I'll enter their postcode instead", "I don't want to share location"],
    responseType: "location_consent"
  },

  LOCATION_POSTCODE_REQUEST: {
    text: `No problem - please enter your postcode so I can find local services for you.`,
    responseType: "postcode_input"
  },

  LOCATION_POSTCODE_REQUEST__SUPPORTER: {
    text: `No problem - please enter their postcode so I can find local services for them.`,
    responseType: "postcode_input"
  },

  LOCATION_POSTCODE_INVALID: {
    text: `That doesn't seem to be a valid UK postcode. Would you like to try again or select your local authority from the list?

1. Try entering postcode again
2. Select from list`,
    options: ["Try entering postcode again", "Select from list"]
  },

  LOCATION_DETECTED: {
    text: `Thanks, I've found your location.`
  },

  LOCATION_DETECTED__SUPPORTER: {
    text: `Thanks, I've found their location.`
  },

  LOCATION_OUTSIDE_WMCA: {
    text: `It looks like you're outside the West Midlands Combined Authority area. I can still help, but some local service information may be limited. Would you like to continue?

1. Yes, continue
2. Let me select a different area`,
    options: ["Yes, continue", "Let me select a different area"]
  },

  // ============================================================
  // LOCAL AUTHORITY SELECTION (fallback)
  // ============================================================

  B1_LOCAL_AUTHORITY: {
    text: `Which local authority are you in (or want to get support from)?

1. Wolverhampton
2. Coventry
3. Birmingham
4. Walsall
5. Solihull
6. Dudley
7. Sandwell
8. Other / not sure`,
    options: ["Wolverhampton", "Coventry", "Birmingham", "Walsall", "Solihull", "Dudley", "Sandwell", "Other / not sure"]
  },

  B1_LOCAL_AUTHORITY__SUPPORTER: {
    text: `Which local authority are they in (or want to get support from)?

1. Wolverhampton
2. Coventry
3. Birmingham
4. Walsall
5. Solihull
6. Dudley
7. Sandwell
8. Other / not sure`,
    options: ["Wolverhampton", "Coventry", "Birmingham", "Walsall", "Solihull", "Dudley", "Sandwell", "Other / not sure"]
  },

  B2_WHO_FOR: {
    text: `Are you looking for support for yourself, or for someone else?

1. Myself
2. Someone I'm supporting
3. I'm a professional or organisation
4. Not sure / just trying to find the right place`,
    options: ["Myself", "Someone I'm supporting", "I'm a professional or organisation", "Not sure / just trying to find the right place"]
  },

  // First question (VA V4 Redesign Design Note, Decision 1, Managing Director,
  // 4 November 2026). Labels must match lib/data/v4Categories.ts.
  B5_MAIN_SUPPORT_NEED: {
    text: `What would you like help with?

1. Somewhere to live, or help to keep my home
2. Staying safe from abuse, exploitation or harm
3. Food, clothes or other everyday things
4. Money, debt, benefits or work
5. Health, drugs, alcohol or gambling
6. Immigration or asylum
7. Things to do and people to meet
8. I'm not sure where to start`,
    options: ["Somewhere to live, or help to keep my home", "Staying safe from abuse, exploitation or harm", "Food, clothes or other everyday things", "Money, debt, benefits or work", "Health, drugs, alcohol or gambling", "Immigration or asylum", "Things to do and people to meet", "I'm not sure where to start"]
  },

  B5_MAIN_SUPPORT_NEED__SUPPORTER: {
    text: `What would they like help with?

1. Somewhere to live, or help to keep their home
2. Staying safe from abuse, exploitation or harm
3. Food, clothes or other everyday things
4. Money, debt, benefits or work
5. Health, drugs, alcohol or gambling
6. Immigration or asylum
7. Things to do and people to meet
8. Not sure where to start`,
    options: ["Somewhere to live, or help to keep their home", "Staying safe from abuse, exploitation or harm", "Food, clothes or other everyday things", "Money, debt, benefits or work", "Health, drugs, alcohol or gambling", "Immigration or asylum", "Things to do and people to meet", "Not sure where to start"]
  },

  // Second screens (Decision 1). Labels must match lib/data/v4Categories.ts.
  B5_SECOND_EVERYDAY: {
    text: `Which of these?

1. A hot meal
2. Food to take home
3. Clothes
4. Toiletries or period products
5. A phone or getting online
6. Something else`,
    options: ["A hot meal", "Food to take home", "Clothes", "Toiletries or period products", "A phone or getting online", "Something else"]
  },

  B5_SECOND_MONEY_WORK: {
    text: `Which of these?

1. Debt
2. Benefits
3. Bills and energy
4. Grants
5. Work or training
6. Something else`,
    options: ["Debt", "Benefits", "Bills and energy", "Grants", "Work or training", "Something else"]
  },

  B5_SECOND_HEALTH: {
    text: `Which of these?

1. Mental health
2. Physical health
3. Sexual health
4. Drugs or alcohol
5. Gambling
6. Something else`,
    options: ["Mental health", "Physical health", "Sexual health", "Drugs or alcohol", "Gambling", "Something else"]
  },

  // ============================================================
  // ADVICE TYPE SELECTION
  // ============================================================

  // ============================================================
  // CATEGORY-SPECIFIC PROFILING GATES
  // Asked based on which support need was selected
  // ============================================================

  // AGE - Asked for: Health, Work, Training, Activities, Drop In, and Emergency Housing on either route
  // Under 16 takes the under-16 exit
  B5_YOUTH_SOCIAL_SERVICES: {
    text: `Do you have a social worker or a personal adviser, or are you living somewhere the council arranged, like foster care, a children's home or supported accommodation?`,
    options: ["Yes", "No", "Not sure", "Prefer not to say"]
  },

  B5_YOUTH_SOCIAL_SERVICES__SUPPORTER: {
    text: `Do they have a social worker or a personal adviser, or are they living somewhere the council arranged, like foster care, a children's home or supported accommodation?`,
    options: ["Yes", "No", "Not sure", "Prefer not to say"]
  },

  B5_PROFILE_AGE: {
    text: `To help find the most relevant services, which age group are you in?

1. Under 16
2. 16-17
3. 18-24
4. 25 or over`,
    options: ["Under 16", "16-17", "18-24", "25 or over"]
  },

  B5_PROFILE_AGE__SUPPORTER: {
    text: `To help find the most relevant services, which age group are they in?

1. Under 16
2. 16-17
3. 18-24
4. 25 or over`,
    options: ["Under 16", "16-17", "18-24", "25 or over"]
  },

  // GENDER - Asked for: Health, Activities, Drop In
  B5_PROFILE_GENDER: {
    text: `And which best describes you?

1. Male
2. Female
3. Non-binary or other
4. Prefer not to say`,
    options: ["Male", "Female", "Non-binary or other", "Prefer not to say"]
  },

  B5_PROFILE_GENDER__SUPPORTER: {
    text: `And which best describes them?

1. Male
2. Female
3. Non-binary or other
4. Prefer not to say`,
    options: ["Male", "Female", "Non-binary or other", "Prefer not to say"]
  },

  // LGBTQ - Asked for: Health (inclusive services, sexual health, gender identity)
  B5_PROFILE_LGBTQ: {
    text: `Some health services specialise in supporting LGBTQ+ people. Would services like these be relevant to you?

It's up to you, and you'll still get help either way.

1. Yes, and I agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and I agree to you using this to find services", "No", "Prefer not to say"]
  },

  B5_PROFILE_LGBTQ__SUPPORTER: {
    text: `Some health services specialise in supporting LGBTQ+ people. Would services like these be relevant to them?

It's up to them, and they'll still get help either way. Please check with them before you answer.

1. Yes, and they agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and they agree to you using this to find services", "No", "Prefer not to say"]
  },

  // LGBTQ SPECIALIST - Follow-up when user identifies as LGBTQ+
  LGBTQ_SPECIALIST_ASK: {
    text: `Would you prefer to be referred to an LGBTQ+ specialist service where one is available?

1. Yes, I'd prefer an LGBTQ+ specialist service
2. No, that's not needed`,
    options: ["Yes, I'd prefer an LGBTQ+ specialist service", "No, that's not needed"]
  },

  LGBTQ_SPECIALIST_ASK__SUPPORTER: {
    text: `Would they prefer to be referred to an LGBTQ+ specialist service where one is available?

1. Yes, they'd prefer an LGBTQ+ specialist service
2. No, that's not needed`,
    options: ["Yes, they'd prefer an LGBTQ+ specialist service", "No, that's not needed"]
  },

  // IMMIGRATION STATUS - Replaces direct publicFunds question
  IMMIGRATION_STATUS_ASK: {
    text: `What is your immigration status?

This helps us understand what support you can access. Your answer is confidential.

1. British or Irish citizen
2. Refugee or humanitarian protection
3. Indefinite leave to remain (ILR)
4. Leave to remain with access to public funds
5. Leave to remain with no recourse to public funds (NRPF)
6. EU Settlement Scheme — settled status
7. EU Settlement Scheme — pre-settled status
8. Asylum seeker (awaiting decision)
9. Undocumented / no current immigration status
10. Prefer not to say`,
    options: [
      "British or Irish citizen",
      "Refugee or humanitarian protection",
      "Indefinite leave to remain (ILR)",
      "Leave to remain with access to public funds",
      "Leave to remain with no recourse to public funds (NRPF)",
      "EU Settlement Scheme — settled status",
      "EU Settlement Scheme — pre-settled status",
      "Asylum seeker (awaiting decision)",
      "Undocumented / no current immigration status",
      "Prefer not to say"
    ]
  },

  IMMIGRATION_STATUS_ASK__SUPPORTER: {
    text: `What is their immigration status?

This helps us understand what support they can access. Their answer is confidential.

1. British or Irish citizen
2. Refugee or humanitarian protection
3. Indefinite leave to remain (ILR)
4. Leave to remain with access to public funds
5. Leave to remain with no recourse to public funds (NRPF)
6. EU Settlement Scheme — settled status
7. EU Settlement Scheme — pre-settled status
8. Asylum seeker (awaiting decision)
9. Undocumented / no current immigration status
10. Prefer not to say`,
    options: [
      "British or Irish citizen",
      "Refugee or humanitarian protection",
      "Indefinite leave to remain (ILR)",
      "Leave to remain with access to public funds",
      "Leave to remain with no recourse to public funds (NRPF)",
      "EU Settlement Scheme — settled status",
      "EU Settlement Scheme — pre-settled status",
      "Asylum seeker (awaiting decision)",
      "Undocumented / no current immigration status",
      "Prefer not to say"
    ]
  },

  // CRIMINAL CONVICTIONS - Asked for: Work (ex-offender employment programs)
  B5_PROFILE_CONVICTIONS: {
    text: `Do you have any criminal convictions?

Some employment services specialise in supporting people with convictions. This is optional and helps us show relevant support.

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  B5_PROFILE_CONVICTIONS__SUPPORTER: {
    text: `Do they have any criminal convictions?

Some employment services specialise in supporting people with convictions. This is optional and helps us show relevant support.

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  // CHILDREN - Asked for: Financial (family support, child benefit)
  B5_PROFILE_CHILDREN: {
    text: `Do you have any children or dependents?

This helps us show family-focused financial support if relevant.

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  B5_PROFILE_CHILDREN__SUPPORTER: {
    text: `Do they have any children or dependents?

This helps us show family-focused financial support if relevant.

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  // Housing situation question (Managing Director, 3 November 2026). Replaces the
  // yes or no homelessness question and the two where-are-you questions after it.
  // The gate keeps its name so the routes into it are unchanged.
  // Housing situation question (Managing Director, 3 November 2026). Replaces the
  // yes or no homelessness question and the two where-are-you questions after it.
  // The gate keeps its name so the routes into it are unchanged. Options are short
  // and each starts with different words, for voice control and listening
  // (Managing Director, 4 November 2026). Leaving prison and leaving hospital
  // are two answers (Managing Director, 20 November 2026).
  B6_HOMELESSNESS_STATUS: {
    text: `Which of these is closest to your housing situation at the moment? Staying with friends or family counts as temporary.

1. Help or advice to keep things steady at home
2. About to lose my home, like an eviction date or being told to leave
3. Staying somewhere temporary
4. Leaving prison with nowhere to go
5. Coming out of hospital with nowhere to go
6. Sleeping rough, or nowhere to stay tonight
7. Not sure, or something else`,
    options: ["Help or advice to keep things steady at home", "About to lose my home, like an eviction date or being told to leave", "Staying somewhere temporary", "Leaving prison with nowhere to go", "Coming out of hospital with nowhere to go", "Sleeping rough, or nowhere to stay tonight", "Not sure, or something else"]
  },

  B6_HOMELESSNESS_STATUS__SUPPORTER: {
    text: `Which of these is closest to their housing situation at the moment? Staying with friends or family counts as temporary.

1. Help or advice to keep things steady at home
2. About to lose their home, like an eviction date or being told to leave
3. Staying somewhere temporary
4. Leaving prison with nowhere to go
5. Coming out of hospital with nowhere to go
6. Sleeping rough, or nowhere to stay tonight
7. Not sure, or something else`,
    options: ["Help or advice to keep things steady at home", "About to lose their home, like an eviction date or being told to leave", "Staying somewhere temporary", "Leaving prison with nowhere to go", "Coming out of hospital with nowhere to go", "Sleeping rough, or nowhere to stay tonight", "Not sure, or something else"]
  },

  HOUSING_OPTIONS_INVOLVEMENT_ASK: {
    text: `Are you already in contact with your council's Housing Options service?`,
    options: ["Yes", "No", "Not sure"]
  },

  HOUSING_OPTIONS_INVOLVEMENT_ASK__SUPPORTER: {
    text: `Are they already in contact with the council's Housing Options service?`,
    options: ["Yes", "No", "Not sure"]
  },

  B7_HOUSED_SITUATION: {
    text: `Thank you for reaching out. Whatever's brought you here, I'll do my best to help.

Where are you living at the moment?

1. At home (your own tenancy or ownership)
2. Staying temporarily with friends or family
3. Temporary accommodation arranged by the council
4. Other temporary situation`,
    options: ["At home (your own tenancy or ownership)", "Staying temporarily with friends or family", "Temporary accommodation arranged by the council", "Other temporary situation"]
  },

  B7_HOUSED_SITUATION__SUPPORTER: {
    text: `Thank you for reaching out on their behalf. Whatever's brought you here, I'll do my best to help.

Where are they living at the moment?

1. At home (their own tenancy or ownership)
2. Staying temporarily with friends or family
3. Temporary accommodation arranged by the council
4. Other temporary situation`,
    options: ["At home (their own tenancy or ownership)", "Staying temporarily with friends or family", "Temporary accommodation arranged by the council", "Other temporary situation"]
  },

  B7_HOMELESS_SLEEPING_SITUATION: {
    text: `I'm sorry you're going through this. Let me ask a few more questions so I can find the right support for you.

Where are you sleeping at the moment? This helps us understand what kind of support might work for you.

1. Rough sleeping (on the streets, in doorways, parks, or similar)
2. Emergency accommodation (hostel, shelter, night shelter)
3. Sofa surfing (staying temporarily with friends or family)
4. Temporary accommodation arranged by the council
5. Other temporary situation`,
    options: ["Rough sleeping (on the streets, in doorways, parks, or similar)", "Emergency accommodation (hostel, shelter, night shelter)", "Sofa surfing (staying temporarily with friends or family)", "Temporary accommodation arranged by the council", "Other temporary situation"]
  },

  B7_HOMELESS_SLEEPING_SITUATION__SUPPORTER: {
    text: `I'm sorry they're going through this. Let me ask a few more questions so I can find the right support for them.

Where are they sleeping at the moment? This helps us understand what kind of support might work for them.

1. Rough sleeping (on the streets, in doorways, parks, or similar)
2. Emergency accommodation (hostel, shelter, night shelter)
3. Sofa surfing (staying temporarily with friends or family)
4. Temporary accommodation arranged by the council
5. Other temporary situation`,
    options: ["Rough sleeping (on the streets, in doorways, parks, or similar)", "Emergency accommodation (hostel, shelter, night shelter)", "Sofa surfing (staying temporarily with friends or family)", "Temporary accommodation arranged by the council", "Other temporary situation"]
  },

  B7A_PREVENTION_GATE: {
    text: `You mentioned you're at home right now. Are you worried about losing your accommodation, or are you looking for information about housing options?

1. Yes, I'm at risk of losing my home
2. No, I'm just looking for general information
3. Actually, I need to change my previous answer`,
    options: ["Yes, I'm at risk of losing my home", "No, I'm just looking for general information", "Actually, I need to change my previous answer"]
  },

  B7A_PREVENTION_GATE__SUPPORTER: {
    text: `You mentioned they're at home right now. Are they worried about losing their accommodation, or are you looking for information about housing options?

1. Yes, they're at risk of losing their home
2. No, just looking for general information
3. Actually, I need to change the previous answer`,
    options: ["Yes, they're at risk of losing their home", "No, just looking for general information", "Actually, I need to change the previous answer"]
  },

  // ============================================================
  // PREVENTION PATHWAY (B7B-B7E)
  // ============================================================

  B7B_PREVENTION_REASON: {
    text: `What's making you worried about losing your home?

1. Rent arrears or struggling to pay rent
2. Eviction notice or landlord wants me to leave
3. Mortgage arrears
4. Notice to leave from family or friends
5. Other financial difficulties
6. Prefer not to say`,
    options: ["Rent arrears or struggling to pay rent", "Eviction notice or landlord wants me to leave", "Mortgage arrears", "Notice to leave from family or friends", "Other financial difficulties", "Prefer not to say"]
  },

  B7B_PREVENTION_REASON__SUPPORTER: {
    text: `What's making them worried about losing their home?

1. Rent arrears or struggling to pay rent
2. Eviction notice or landlord wants them to leave
3. Mortgage arrears
4. Notice to leave from family or friends
5. Other financial difficulties
6. Prefer not to say`,
    options: ["Rent arrears or struggling to pay rent", "Eviction notice or landlord wants them to leave", "Mortgage arrears", "Notice to leave from family or friends", "Other financial difficulties", "Prefer not to say"]
  },

  B7C_PREVENTION_URGENCY: {
    text: `How urgent does this feel right now?

1. It's happening now or very soon (days or weeks)
2. It's a worry but not immediate (months away)
3. Not sure / just want to understand my options`,
    options: ["It's happening now or very soon (days or weeks)", "It's a worry but not immediate (months away)", "Not sure / just want to understand my options"]
  },

  B7C_PREVENTION_URGENCY__SUPPORTER: {
    text: `How urgent does this feel for them right now?

1. It's happening now or very soon (days or weeks)
2. It's a worry but not immediate (months away)
3. Not sure / they just want to understand their options`,
    options: ["It's happening now or very soon (days or weeks)", "It's a worry but not immediate (months away)", "Not sure / they just want to understand their options"]
  },

  B7D_1_PREVENTION_CHILDREN_DEPENDENTS: {
    text: `This helps me understand what support might be available. Are there any children or other people who depend on you living in your home?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  B7D_1_PREVENTION_CHILDREN_DEPENDENTS__SUPPORTER: {
    text: `This helps me understand what support might be available. Are there any children or other people who depend on them living in their home?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  B7D_2_PREVENTION_EMPLOYMENT_INCOME: {
    text: `Can you tell me a bit about your work situation? This helps me find the right kind of support.

1. Employed (full-time or part-time)
2. Unemployed
3. On benefits (Universal Credit, ESA, PIP, etc.)
4. Self-employed or gig work
5. Not working (student, carer, other)
6. Prefer not to say`,
    options: ["Employed (full-time or part-time)", "Unemployed", "On benefits (Universal Credit, ESA, PIP, etc.)", "Self-employed or gig work", "Not working (student, carer, other)", "Prefer not to say"]
  },

  B7D_2_PREVENTION_EMPLOYMENT_INCOME__SUPPORTER: {
    text: `Can you tell me a bit about their work situation? This helps me find the right kind of support.

1. Employed (full-time or part-time)
2. Unemployed
3. On benefits (Universal Credit, ESA, PIP, etc.)
4. Self-employed or gig work
5. Not working (student, carer, other)
6. Prefer not to say`,
    options: ["Employed (full-time or part-time)", "Unemployed", "On benefits (Universal Credit, ESA, PIP, etc.)", "Self-employed or gig work", "Not working (student, carer, other)", "Prefer not to say"]
  },

  B7D_3_PREVENTION_PRIOR_SUPPORT: {
    text: `Have you already reached out to anyone about this? It helps to know so I don't suggest things you've already tried.

1. Yes, I've spoken to someone (landlord, council, advice service, etc.)
2. No, I haven't reached out yet
3. I'm not sure who to contact`,
    options: ["Yes, I've spoken to someone (landlord, council, advice service, etc.)", "No, I haven't reached out yet", "I'm not sure who to contact"]
  },

  B7D_3_PREVENTION_PRIOR_SUPPORT__SUPPORTER: {
    text: `Have they already reached out to anyone about this? It helps to know so I don't suggest things they've already tried.

1. Yes, they've spoken to someone (landlord, council, advice service, etc.)
2. No, they haven't reached out yet
3. They're not sure who to contact`,
    options: ["Yes, they've spoken to someone (landlord, council, advice service, etc.)", "No, they haven't reached out yet", "They're not sure who to contact"]
  },

  B7D_4_PREVENTION_SAFEGUARDING_SIGNALS: {
    text: `Sometimes housing worries come alongside other difficult things. Is there anything else going on that might be important for me to know about? There's no pressure to share if you'd rather not.

1. Yes, there's something else I'd like to mention
2. No, it's just the housing situation
3. Prefer not to say`,
    options: ["Yes, there's something else I'd like to mention", "No, it's just the housing situation", "Prefer not to say"]
  },

  B7D_4_PREVENTION_SAFEGUARDING_SIGNALS__SUPPORTER: {
    text: `Sometimes housing worries come alongside other difficult things. Is there anything else going on that might be important for me to know about? There's no pressure to share if you'd rather not.

1. Yes, there's something else they'd like to mention
2. No, it's just the housing situation
3. Prefer not to say`,
    options: ["Yes, there's something else they'd like to mention", "No, it's just the housing situation", "Prefer not to say"]
  },

  B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP: {
    text: `Can you tell me a bit more about what's concerning you? Is it related to:

1. Domestic abuse or violence
2. Health or mental health crisis
3. Substance use concerns
4. Child safety concerns
5. Something else
6. Prefer not to say`,
    options: ["Domestic abuse or violence", "Health or mental health crisis", "Substance use concerns", "Child safety concerns", "Something else", "Prefer not to say"]
  },

  B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP__SUPPORTER: {
    text: `Can you tell me a bit more about what's concerning them? Is it related to:

1. Domestic abuse or violence
2. Health or mental health crisis
3. Substance use concerns
4. Child safety concerns
5. Something else
6. Prefer not to say`,
    options: ["Domestic abuse or violence", "Health or mental health crisis", "Substance use concerns", "Child safety concerns", "Something else", "Prefer not to say"]
  },

  // ============================================================
  // HOMELESS CONTINUATION (B8-B12)
  // ============================================================

  B8_DURATION: {
    text: `How long has this been going on?

1. Less than a week
2. 1-4 weeks
3. 1-6 months
4. 6-12 months
5. Over a year`,
    options: ["Less than a week", "1-4 weeks", "1-6 months", "6-12 months", "Over a year"]
  },

  B8_DURATION__SUPPORTER: {
    text: `How long has this been going on for them?

1. Less than a week
2. 1-4 weeks
3. 1-6 months
4. 6-12 months
5. Over a year`,
    options: ["Less than a week", "1-4 weeks", "1-6 months", "6-12 months", "Over a year"]
  },

  B9_REASON: {
    text: `This next question is personal, and you can choose 'prefer not to say' if you'd rather skip it. Understanding what led to your situation helps me find the most relevant support.

What do you think is the main reason?

1. Relationship breakdown
2. Domestic abuse
3. Lost job or financial difficulties
4. Asked to leave by family or friends
5. End of tenancy or eviction
6. Leaving prison or hospital
7. Mental health difficulties
8. Substance use
9. Other / prefer not to say`,
    options: ["Relationship breakdown", "Domestic abuse", "Lost job or financial difficulties", "Asked to leave by family or friends", "End of tenancy or eviction", "Leaving prison or hospital", "Mental health difficulties", "Substance use", "Other / prefer not to say"]
  },

  B9_REASON__SUPPORTER: {
    text: `This next question is personal, and you can choose 'prefer not to say' if they'd rather skip it. Understanding what led to their situation helps me find the most relevant support.

What do they think is the main reason?

1. Relationship breakdown
2. Domestic abuse
3. Lost job or financial difficulties
4. Asked to leave by family or friends
5. End of tenancy or eviction
6. Leaving prison or hospital
7. Mental health difficulties
8. Substance use
9. Other / prefer not to say`,
    options: ["Relationship breakdown", "Domestic abuse", "Lost job or financial difficulties", "Asked to leave by family or friends", "End of tenancy or eviction", "Leaving prison or hospital", "Mental health difficulties", "Substance use", "Other / prefer not to say"]
  },

  B9C_MENTAL_HEALTH_ACKNOWLEDGMENT: {
    text: `Thank you for sharing that. Mental health can affect so many parts of life, and it takes courage to talk about it. I'll keep this in mind as I help you find support.`
  },

  B9C_MENTAL_HEALTH_ACKNOWLEDGMENT__SUPPORTER: {
    text: `Thank you for sharing that. Mental health can affect so many parts of life. I'll keep this in mind as I help find support for them.`
  },

  B10_INCOME: {
    text: `Do you currently have any income?

1. Yes, through employment
2. Yes, through benefits
3. Yes, through family or friends
4. No income at all
5. Prefer not to say`,
    options: ["Yes, through employment", "Yes, through benefits", "Yes, through family or friends", "No income at all", "Prefer not to say"]
  },

  B10_INCOME__SUPPORTER: {
    text: `Do they currently have any income?

1. Yes, through employment
2. Yes, through benefits
3. Yes, through family or friends
4. No income at all
5. Prefer not to say`,
    options: ["Yes, through employment", "Yes, through benefits", "Yes, through family or friends", "No income at all", "Prefer not to say"]
  },

  B11_PRIOR_USE: {
    text: `Have you used Street Support Network before?

It's fine if you're not sure. We just want to understand how best to help.

1. Yes
2. No
3. Not sure`,
    options: ["Yes", "No", "Not sure"]
  },

  B11_PRIOR_USE__SUPPORTER: {
    text: `Have they used Street Support Network before?

It's fine if they're not sure. We just want to understand how best to help.

1. Yes
2. No
3. Not sure`,
    options: ["Yes", "No", "Not sure"]
  },

  B12_ALREADY_SUPPORTED: {
    text: `Are you currently getting support from any organisation? This helps me avoid recommending the same service you're already using.

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  B12_ALREADY_SUPPORTED__SUPPORTER: {
    text: `Are they currently getting support from any organisation? This helps me avoid recommending the same service they're already using.

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  B12A_WHICH_ORG: {
    text: `Which organisation is supporting you? Just type the name if you know it, or describe them if you're not sure.`
  },

  B12A_WHICH_ORG__SUPPORTER: {
    text: `Which organisation is supporting them? Just type the name if you know it, or describe them if you're not sure.`
  },

  // ============================================================
  // SECTION C: DETAILED PROFILING
  // ============================================================

  // A choice about the conversation, not consent: each sensitive question says
  // why it is asked, and consent is given there (Data Minimisation and Lawful
  // Basis Note v2.2, sections 4 and 6; design note, "Extra questions"). Health
  // is no longer asked, and answers are counted anonymously, so the old
  // consent-style lines are gone (Managing Director, 6 December 2026).
  C2_CONSENT_GATE: {
    text: `Thanks for sharing that. Some services are for people in particular circumstances, so a few more questions can help. Some are about your background and circumstances, and each one says why it's asked. You can skip any question or choose "Prefer not to say", and you'll still get help.

Privacy info: https://streetsupport.net/about/privacy-and-data/

Would you like to answer a few more questions so I can find services that fit you better?

1. Yes
2. Skip these`,
    options: ["Yes", "Skip these"]
  },

  C2_CONSENT_GATE__SUPPORTER: {
    text: `Thanks for sharing that. Some services are for people in particular circumstances, so a few more questions can help. Some are about their background and circumstances, and each one says why it's asked. They can skip any question or choose "Prefer not to say", and they'll still get help.

Please check with them before you answer.

Privacy info: https://streetsupport.net/about/privacy-and-data/

Would they like to answer a few more questions so I can find services that fit them better?

1. Yes
2. Skip these`,
    options: ["Yes", "Skip these"]
  },

  // Armed forces (Managing Director, 2 November 2026). Crisis housing only, after
  // age and before immigration (Service Matching and Questions Design Note,
  // 3.3); not asked of 16 and 17 year olds (3.4). A yes shows Op FORTITUDE and
  // local services for veterans (Housing Pathway Endpoints Contract, Veterans).
  ARMED_FORCES_ASK: {
    text: `Have you ever served in the armed forces?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  ARMED_FORCES_ASK__SUPPORTER: {
    text: `Have they ever served in the armed forces?

1. Yes
2. No
3. Prefer not to say`,
    options: ["Yes", "No", "Prefer not to say"]
  },

  C2A_CONSENT_ACKNOWLEDGED: {
    text: `Thank you. I'll ask about a few different topics now - your background and circumstances. Remember you can skip any question or say 'prefer not to say'.`
  },

  C2A_CONSENT_ACKNOWLEDGED__SUPPORTER: {
    text: `Thank you. I'll ask about a few different topics now - their background and circumstances. Remember they can skip any question or say 'prefer not to say'.`
  },

  C3Q1_IMMIGRATION_STATUS: {
    text: `What is your immigration status?

1. British National
2. EU Settlement Scheme (settled or pre-settled status)
3. Refugee status
4. Leave to remain
5. Asylum seeker
6. No immigration status
7. Prefer not to say / Not sure`,
    options: ["British National", "EU Settlement Scheme (settled or pre-settled status)", "Refugee status", "Leave to remain", "Asylum seeker", "No immigration status", "Prefer not to say / Not sure"]
  },

  C3Q1_IMMIGRATION_STATUS__SUPPORTER: {
    text: `What is their immigration status?

1. British National
2. EU Settlement Scheme (settled or pre-settled status)
3. Refugee status
4. Leave to remain
5. Asylum seeker
6. No immigration status
7. Prefer not to say / Not sure`,
    options: ["British National", "EU Settlement Scheme (settled or pre-settled status)", "Refugee status", "Leave to remain", "Asylum seeker", "No immigration status", "Prefer not to say / Not sure"]
  },

  C3Q1A_EUSS_FOLLOWUP: {
    text: `Do you have settled status, pre-settled status, or are you unsure?

1. Settled
2. Pre-settled
3. Unsure`,
    options: ["Settled", "Pre-settled", "Unsure"]
  },

  C3Q1A_EUSS_FOLLOWUP__SUPPORTER: {
    text: `Do they have settled status, pre-settled status, or are they unsure?

1. Settled
2. Pre-settled
3. Unsure`,
    options: ["Settled", "Pre-settled", "Unsure"]
  },

  C3Q1B_PUBLIC_FUNDS_FOLLOWUP: {
    text: `Do you have access to public funds?

1. Yes
2. No
3. Not sure`,
    options: ["Yes", "No", "Not sure"]
  },

  C3Q1B_PUBLIC_FUNDS_FOLLOWUP__SUPPORTER: {
    text: `Do they have access to public funds?

1. Yes
2. No
3. Not sure`,
    options: ["Yes", "No", "Not sure"]
  },

  C3Q1C_NRPF_ACKNOWLEDGMENT: {
    text: `Thank you for sharing that. I know this situation can be really difficult. There are still services that can help, and I'll do my best to find the right ones for you.`
  },

  C3Q1C_NRPF_ACKNOWLEDGMENT__SUPPORTER: {
    text: `Thank you for sharing that. I know this situation can be really difficult. There are still services that can help, and I'll do my best to find the right ones for them.`
  },

  C3Q2_DEPENDENT_CHILDREN: {
    text: `Do you have dependent children?

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  C3Q2_DEPENDENT_CHILDREN__SUPPORTER: {
    text: `Do they have dependent children?

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  C3Q3_AGE: {
    text: `How old are you?

1. Under 16
2. 16-17
3. 18-24
4. 25+`,
    options: ["Under 16", "16-17", "18-24", "25+"]
  },

  C3Q3_AGE__SUPPORTER: {
    text: `How old are they?

1. Under 16
2. 16-17
3. 18-24
4. 25+`,
    options: ["Under 16", "16-17", "18-24", "25+"]
  },

  C3Q4_GENDER: {
    text: `What is your gender?

Some support services - like accommodation and healthcare - are based on biological factors that affect safety, privacy, or medical needs. That's why we ask about your current biological gender. This helps us make the right recommendations to support you safely and effectively.

We fully respect and support all gender identities. We know this question might not fit perfectly for everyone.

1. Male
2. Female
3. Trans Female (male to female)
4. Trans Male (female to male)`,
    options: ["Male", "Female", "Trans Female (male to female)", "Trans Male (female to male)"]
  },

  C3Q4_GENDER__SUPPORTER: {
    text: `What is their gender?

Some support services - like accommodation and healthcare - are based on biological factors that affect safety, privacy, or medical needs. That's why we ask about their current biological gender. This helps us make the right recommendations to support them safely and effectively.

We fully respect and support all gender identities. We know this question might not fit perfectly for everyone.

1. Male
2. Female
3. Trans Female (male to female)
4. Trans Male (female to male)`,
    options: ["Male", "Female", "Trans Female (male to female)", "Trans Male (female to male)"]
  },

  C3Q5_PREGNANCY: {
    text: `Are you pregnant, or living with someone who is pregnant?

Some services are for people expecting a baby, so this helps me show you the right ones. It's up to you.

1. Yes, and I agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and I agree to you using this to find services", "No", "Prefer not to say"]
  },

  C3Q5_PREGNANCY__SUPPORTER: {
    text: `Are they pregnant, or living with someone who is pregnant?

Some services are for people expecting a baby, so this helps me show them the right ones. It's up to them. Please check with them before you answer.

1. Yes, and they agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and they agree to you using this to find services", "No", "Prefer not to say"]
  },

  C3Q6_ETHNICITY: {
    text: `What is your ethnicity?

Some services are run by and for particular communities. If you tell us your ethnicity, we can show you those. It's up to you.

1. White (British)
2. White (Other)
3. Black (African)
4. Black (Caribbean)
5. Asian
6. Mixed or Multiethnic Groups
7. Prefer not to say`,
    options: ["White (British)", "White (Other)", "Black (African)", "Black (Caribbean)", "Asian", "Mixed or Multiethnic Groups", "Prefer not to say"]
  },

  C3Q6_ETHNICITY__SUPPORTER: {
    text: `What is their ethnicity?

Some services are run by and for particular communities. If you tell us their ethnicity, we can show you those. It's up to you.

1. White (British)
2. White (Other)
3. Black (African)
4. Black (Caribbean)
5. Asian
6. Mixed or Multiethnic Groups
7. Prefer not to say`,
    options: ["White (British)", "White (Other)", "Black (African)", "Black (Caribbean)", "Asian", "Mixed or Multiethnic Groups", "Prefer not to say"]
  },

  C3Q7_PHYSICAL_HEALTH: {
    text: `Do you have any physical health conditions we should know about that might affect how an organisation can support you?

1. None
2. Mobility impairment
3. Visual impairment
4. Hearing impairment
5. Verbal impairment
6. Neurological impairment (Parkinson's, Multiple Sclerosis, Stroke)
7. Prefer not to say`,
    options: ["None", "Mobility impairment", "Visual impairment", "Hearing impairment", "Verbal impairment", "Neurological impairment (Parkinson's, Multiple Sclerosis, Stroke)", "Prefer not to say"]
  },

  C3Q7_PHYSICAL_HEALTH__SUPPORTER: {
    text: `Do they have any physical health conditions we should know about that might affect how an organisation can support them?

1. None
2. Mobility impairment
3. Visual impairment
4. Hearing impairment
5. Verbal impairment
6. Neurological impairment (Parkinson's, Multiple Sclerosis, Stroke)
7. Prefer not to say`,
    options: ["None", "Mobility impairment", "Visual impairment", "Hearing impairment", "Verbal impairment", "Neurological impairment (Parkinson's, Multiple Sclerosis, Stroke)", "Prefer not to say"]
  },

  C3Q8_MENTAL_HEALTH: {
    text: `Some services offer specialist support for people with mental health conditions. You can skip this if you'd prefer.

Do you have any mental health conditions an organisation should know about?

1. None
2. Clinical depression
3. Severe anxiety
4. PTSD
5. Bipolar
6. Schizophrenia
7. Neurodivergence (ADHD, Autism, OCD)
8. Learning difficulties
9. Prefer not to say`,
    options: ["None", "Clinical depression", "Severe anxiety", "PTSD", "Bipolar", "Schizophrenia", "Neurodivergence (ADHD, Autism, OCD)", "Learning difficulties", "Prefer not to say"]
  },

  C3Q8_MENTAL_HEALTH__SUPPORTER: {
    text: `Some services offer specialist support for people with mental health conditions. You can skip this if they'd prefer.

Do they have any mental health conditions an organisation should know about?

1. None
2. Clinical depression
3. Severe anxiety
4. PTSD
5. Bipolar
6. Schizophrenia
7. Neurodivergence (ADHD, Autism, OCD)
8. Learning difficulties
9. Prefer not to say`,
    options: ["None", "Clinical depression", "Severe anxiety", "PTSD", "Bipolar", "Schizophrenia", "Neurodivergence (ADHD, Autism, OCD)", "Learning difficulties", "Prefer not to say"]
  },

  C3Q9_CRIMINAL_CONVICTIONS: {
    text: `Do you have any unspent criminal convictions? Some services have restrictions, so this helps me find the right ones for you.

If you're not sure whether a conviction is spent, you can find out more here: https://unlock.org.uk/disclosure-calculator/

If your conviction is spent, you don't need to tell us or your housing provider.

For any concerns about disclosing convictions when looking for housing, you can find helpful advice here: https://unlock.org.uk/guide/housing/

1. None
2. Arson
3. Sexual Offences
4. Violent Offences
5. Prefer not to say`,
    options: ["None", "Arson", "Sexual Offences", "Violent Offences", "Prefer not to say"]
  },

  C3Q9_CRIMINAL_CONVICTIONS__SUPPORTER: {
    text: `Do they have any unspent criminal convictions? Some services have restrictions, so this helps me find the right ones for them.

If they're not sure whether a conviction is spent, they can find out more here: https://unlock.org.uk/disclosure-calculator/

If their conviction is spent, they don't need to tell us or their housing provider.

For any concerns about disclosing convictions when looking for housing, they can find helpful advice here: https://unlock.org.uk/guide/housing/

1. None
2. Arson
3. Sexual Offences
4. Violent Offences
5. Prefer not to say`,
    options: ["None", "Arson", "Sexual Offences", "Violent Offences", "Prefer not to say"]
  },

  C3Q10_LGBTQ: {
    text: `Some services specialise in supporting LGBTQ+ people. Would services like these be relevant to you?

It's up to you, and you'll still get help either way.

1. Yes, and I agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and I agree to you using this to find services", "No", "Prefer not to say"]
  },

  C3Q10_LGBTQ__SUPPORTER: {
    text: `Some services specialise in supporting LGBTQ+ people. Would services like these be relevant to them?

It's up to them, and they'll still get help either way. Please check with them before you answer.

1. Yes, and they agree to you using this to find services
2. No
3. Prefer not to say`,
    options: ["Yes, and they agree to you using this to find services", "No", "Prefer not to say"]
  },

  C3Q10A_LGBTQ_SERVICE_PREFERENCE: {
    text: `Would you prefer services that specialise in supporting LGBTQ+ people? These may be further away but offer specific understanding and support.

1. Yes, show LGBTQ+ specialist services first
2. No, just show local services
3. Show me both`,
    options: ["Yes, show LGBTQ+ specialist services first", "No, just show local services", "Show me both"]
  },

  C3Q10A_LGBTQ_SERVICE_PREFERENCE__SUPPORTER: {
    text: `Would they prefer services that specialise in supporting LGBTQ+ people? These may be further away but offer specific understanding and support.

1. Yes, show LGBTQ+ specialist services first
2. No, just show local services
3. Show both`,
    options: ["Yes, show LGBTQ+ specialist services first", "No, just show local services", "Show both"]
  },

  // Care leavers (VA Pathway Review 5.2; Managing Director, 20 November 2026).
  // Asked at 16 to 24 on the full route only. Never how long, at what age or
  // under which section: the leaving care team applies those tests.
  C3Q11_EVER_IN_CARE_16_17: {
    text: `Have you ever been in care?

Being in care means living in foster care, a children's home, or a placement the council arranged.

1. In care now
2. Was in care but I've left
3. No, but I have a social worker
4. No
5. Not sure
6. Prefer not to say`,
    options: ["In care now", "Was in care but I've left", "No, but I have a social worker", "No", "Not sure", "Prefer not to say"]
  },

  C3Q11_EVER_IN_CARE_16_17__SUPPORTER: {
    text: `Have they ever been in care?

Being in care means living in foster care, a children's home, or a placement the council arranged.

1. In care now
2. Was in care but they've left
3. No, but they have a social worker
4. No
5. Not sure
6. Prefer not to say`,
    options: ["In care now", "Was in care but they've left", "No, but they have a social worker", "No", "Not sure", "Prefer not to say"]
  },

  C3Q11_EVER_IN_CARE: {
    text: `Have you ever been in care?

Being in care means living in foster care, a children's home, or a placement the council arranged.

1. Yes
2. No
3. Not sure
4. Prefer not to say`,
    options: ["Yes", "No", "Not sure", "Prefer not to say"]
  },

  C3Q11_EVER_IN_CARE__SUPPORTER: {
    text: `Have they ever been in care?

Being in care means living in foster care, a children's home, or a placement the council arranged.

1. Yes
2. No
3. Not sure
4. Prefer not to say`,
    options: ["Yes", "No", "Not sure", "Prefer not to say"]
  },

  C3Q11A_CARE_COUNCIL: {
    text: `Which council looked after you?

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else
9. Not sure
10. Prefer not to say`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else", "Not sure", "Prefer not to say"]
  },

  C3Q11A_CARE_COUNCIL__SUPPORTER: {
    text: `Which council looked after them?

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else
9. Not sure
10. Prefer not to say`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else", "Not sure", "Prefer not to say"]
  },

  // ============================================================
  // DV ROUTING QUESTIONS
  // ============================================================

  DV_GENDER_ASK: {
    text: `I'm really sorry this is happening to you. So I can point you to the right support, I need to ask:

What is your gender?

1. Female
2. Male
3. Non-binary or other
4. Prefer not to say`,
    options: ["Female", "Male", "Non-binary or other", "Prefer not to say"]
  },

  DV_GENDER_ASK__SUPPORTER: {
    text: `I'm really sorry this is happening to them. So I can point them to the right support, I need to ask:

What is their gender?

1. Female
2. Male
3. Non-binary or other
4. Prefer not to say`,
    options: ["Female", "Male", "Non-binary or other", "Prefer not to say"]
  },

  DV_CHILDREN_ASK: {
    text: `Do you have dependent children?

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  DV_CHILDREN_ASK__SUPPORTER: {
    text: `Do they have dependent children?

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  // Asked after the contacts, so nobody waits for help on it (technical lead's
  // review of #105; Managing Director, 2 December 2026).
  DV_CHILDREN_OFFER: {
    text: `Do you have dependent children? If you do, I can add your council's Children's Services.

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  DV_CHILDREN_OFFER__SUPPORTER: {
    text: `Do they have dependent children? If they do, I can add their council's Children's Services.

1. Yes
2. No`,
    options: ["Yes", "No"]
  },

  SA_GENDER_ASK: {
    text: `I'm really sorry this has happened. So I can point you to the right support, I need to ask:

What is your gender?

1. Female
2. Male
3. Non-binary or other
4. Prefer not to say`,
    options: ["Female", "Male", "Non-binary or other", "Prefer not to say"]
  },

  SA_GENDER_ASK__SUPPORTER: {
    text: `I'm really sorry this has happened to them. So I can point them to the right support, I need to ask:

What is their gender?

1. Female
2. Male
3. Non-binary or other
4. Prefer not to say`,
    options: ["Female", "Male", "Non-binary or other", "Prefer not to say"]
  },

  // ============================================================
  // SAFETY FROM HARM ROUTE (Safeguarding Contract 3.3)
  // Hard-coded, outside the crisis gate, bypasses the matcher and AI.
  // One type of harm (Managing Director, 12 November 2026). The situations are
  // those of the Service Matching and Questions Design Note 3.6.
  // ============================================================

  // Plain words, without naming the harm (Safeguarding Contract 3.3;
  // Managing Director, 18 November 2026). Each option starts with different words.
  SAFETY_TYPE_OF_HARM: {
    text: `If you are in danger right now, call 999.

${QUICK_EXIT_NOTE}

Which of these is closest to what is happening?

1. Someone close is hurting, threatening or controlling me
2. Pressure to marry someone I haven't chosen
3. My private parts have been cut, or someone plans to cut them
4. Sexual things were done to me without my agreement
5. Made to work, money or documents taken, or controlled where I live or go
6. Paying off a debt by being made to work
7. Something else`,
    options: [
      "Someone close is hurting, threatening or controlling me",
      "Pressure to marry someone I haven't chosen",
      "My private parts have been cut, or someone plans to cut them",
      "Sexual things were done to me without my agreement",
      "Made to work, money or documents taken, or controlled where I live or go",
      "Paying off a debt by being made to work",
      "Something else"
    ]
  },

  SAFETY_TYPE_OF_HARM__SUPPORTER: {
    text: `If they are in danger right now, call 999.

${QUICK_EXIT_NOTE}

Which of these is closest to what is happening to them?

1. Someone close is hurting, threatening or controlling them
2. Pressure to marry someone they haven't chosen
3. Their private parts have been cut, or someone plans to cut them
4. Sexual things were done to them without their agreement
5. Made to work, money or documents taken, or controlled where they live or go
6. Paying off a debt by being made to work
7. Something else`,
    options: [
      "Someone close is hurting, threatening or controlling them",
      "Pressure to marry someone they haven't chosen",
      "Their private parts have been cut, or someone plans to cut them",
      "Sexual things were done to them without their agreement",
      "Made to work, money or documents taken, or controlled where they live or go",
      "Paying off a debt by being made to work",
      "Something else"
    ]
  },

  // The Yes answer is explicit consent to use what was chosen to find services
  // (Article 9(2)(a)), as the other special category questions: FGM and sexual
  // assault are special category information. After either, "No" shows the
  // general safety help with every national line, without using it (Managing
  // Director, 8 December 2026, on the technical lead's review of pipeline #253).
  SAFETY_OK_TO_CONTINUE: {
    text: `If you are in danger right now, call 999.

Thank you for telling me. Are you OK to carry on?

1. Yes, I'm OK to carry on, and I agree to you using this to find services
2. No, show me help now`,
    options: ["Yes, I'm OK to carry on, and I agree to you using this to find services", "No, show me help now"]
  },

  // Safety disclosure check (Safety Disclosure Check Design Note v1.0,
  // section 3). Fixed wording, help first, approved by the Managing Director,
  // 19 November 2026, with the quick exit note after it. No supporter wording:
  // it only follows a first-person statement.
  SAFETY_DISCLOSURE_CHECK: {
    text: `If you're in immediate danger, call 999. It sounds like you might not be safe at the moment. Would you like to see help with staying safe?

1. Yes, show me help with staying safe
2. No, carry on

${QUICK_EXIT_NOTE}`,
    options: ['Yes, show me help with staying safe', 'No, carry on']
  },

  // The visible way in: the "Help with staying safe" link (design paper H13;
  // Safety Disclosure Check Bounded List Proposal, point 1). The person has
  // chosen it, so the screen confirms their choice rather than offering
  // (Managing Director, 30 November 2026, option 2). 999 first, the quick exit
  // note after it, as on the check's question.
  SAFETY_LINK_CONFIRM: {
    text: `If you're in immediate danger, call 999. This will show help with staying safe from abuse, exploitation or harm.

1. Show me help with staying safe
2. Go back

${QUICK_EXIT_NOTE}`,
    options: ['Show me help with staying safe', 'Go back']
  },

  SAFETY_LINK_CONFIRM__SUPPORTER: {
    text: `If they're in immediate danger, call 999. This will show help with staying safe from abuse, exploitation or harm.

1. Show help with staying safe
2. Go back

${QUICK_EXIT_NOTE}`,
    options: ['Show help with staying safe', 'Go back']
  },

  SAFETY_OK_TO_CONTINUE__SUPPORTER: {
    text: `If they are in danger right now, call 999.

Thank you for telling me. Are they OK to carry on? Please check with them before you answer.

1. Yes, they're OK to carry on, and they agree to you using this to find services
2. No, show help now`,
    options: ["Yes, they're OK to carry on, and they agree to you using this to find services", "No, show help now"]
  },

  CRISIS_UNDER16_LOCATION: {
    text: `Thank you for telling me. You've done the right thing by reaching out. So I can give you the right Children's Services to contact, please tell me which area you're in.

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else"]
  },

  CRISIS_FIRE_FLOOD_LOCATION: {
    text: `I'm so sorry you're dealing with this. So I can give you the right council emergency contact, please tell me which area you're in.

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else"]
  },

  CRISIS_FIRE_FLOOD_LOCATION__SUPPORTER: {
    text: `I'm so sorry they're dealing with this. So I can give you the right council emergency contact for them, please tell me which area they're in.

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else"]
  },

  CRISIS_UNDER16_LOCATION__SUPPORTER: {
    text: `Which area are they in? I can find the Children's Services contact.

1. Wolverhampton
2. Birmingham
3. Coventry
4. Dudley
5. Sandwell
6. Solihull
7. Walsall
8. Somewhere else`,
    options: ["Wolverhampton", "Birmingham", "Coventry", "Dudley", "Sandwell", "Solihull", "Walsall", "Somewhere else"]
  },

  UNDER16_INTERCEPT_PREFIX: {
    text: `From what you just said, it sounds like you may be under 16. Because of that, I'm going to point you to specialist services for young people instead — they can help in ways I can't.`
  },

  UNDER16_INTERCEPT_PREFIX__SUPPORTER: {
    text: `It sounds like they might be under 16. Let's get them to the right support.`
  },

  UNDER16_INTERCEPT_PREFIX__PROFESSIONAL: {
    text: `It sounds like they might be under 16. I can give you the Children's Services contact for their area.`
  },

  CRISIS_UNDER16_SOMEWHERE_ELSE: {
    text: `Thank you for telling me. Even though I can't look up your local Children's Services, there are people who can help you right now.

SPECIALIST HELPLINE
Childline
0800 1111 (free, confidential, 24/7)
https://www.childline.org.uk
You can call or chat online about anything — they'll listen and help you work out what to do next.

You can also talk to any trusted adult — a teacher, a family member, or your local council's Children's Services team. You can find your local council at https://www.gov.uk/find-local-council

---
If you are in immediate danger, call 999.`
  },

  CRISIS_UNDER16_SOMEWHERE_ELSE__SUPPORTER: {
    text: `Even if I can't look up their local Children's Services, there are people who can help right now.

Childline
0800 1111 (free, confidential, 24/7)
https://www.childline.org.uk
A free helpline for young people to talk about anything.

NSPCC Helpline (for adults)
0808 800 5000 (free, 24/7)
https://www.nspcc.org.uk/keeping-children-safe/reporting-abuse/
For adults who are worried about a child.

You can also find their local council here: https://www.gov.uk/find-local-council

If they're in immediate danger, call 999.`
  },

  CRISIS_UNDER16_SOMEWHERE_ELSE__PROFESSIONAL: {
    text: `They'll need their local Children's Services contact. You can find the right number here: https://www.gov.uk/find-local-council

You'll know your next steps from here. If you're not sure, Children's Services can advise before you make a referral.

If they're in immediate danger, call 999.`
  },

  // ============================================================
  // SAFEGUARDING EXITS
  // ============================================================

  IMMEDIATE_PHYSICAL_DANGER_EXIT: {
    text: `If you are in immediate danger right now, please call 999.

The police can help keep you safe.

If you cannot speak safely, you can:
- Call 999 and listen. Cough or tap the phone if you can
- On a mobile, press 55 when a recorded message asks you to. This puts you through to the police
- Text 999 if you have registered for this service

Once you are safe, I can help you find support services.`
  },

  IMMEDIATE_PHYSICAL_DANGER_EXIT__SUPPORTER: {
    text: `If they are in immediate danger right now, please call 999.

The police can help keep them safe.

If they cannot speak safely:
- Call 999 and listen. Cough or tap the phone if they can
- On a mobile, press 55 when a recorded message asks. This puts the call through to the police
- Text 999 if registered for this service

Once they are safe, I can help you find support services for them.`
  },

  DV_FEMALE_CHILDREN_YES: {
    text: `I'm really sorry this is happening. You deserve support, and these services are here to help. They can talk through your options, help with safety planning, and connect you with emergency housing if needed. Everything is confidential.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_FEMALE_CHILDREN_YES__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  // ------------------------------------------------------------
  // DV and SA __PROFESSIONAL entries are intentionally aligned
  // in content. Stored as separate entries per variant so future
  // divergent changes (e.g. SA-specific terminology, DV-specific
  // service mentions) can be made locally without disturbing the
  // other. Per Supporter and Professional Language Review v1.1,
  // May 2026.
  // ------------------------------------------------------------

  DV_FEMALE_CHILDREN_YES__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  DV_FEMALE_CHILDREN_NO: {
    text: `I'm really sorry this is happening. You deserve support, and these services are here to help. They can talk through your options, help with safety planning, and connect you with emergency housing if needed. Everything is confidential.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_FEMALE_CHILDREN_NO__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  DV_FEMALE_CHILDREN_NO__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
National Domestic Abuse Helpline
0808 2000 247 (24/7, free, confidential)
https://nationaldahelpline.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_YES: {
    text: `I'm really sorry this is happening. You deserve support, and these services are here to help. They can talk through your options, help with safety planning, and connect you with emergency housing if needed. Everything is confidential.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk
Confidential support for men affected by domestic violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_YES__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk
Confidential support for men affected by domestic violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_YES__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk
Confidential support for men affected by domestic violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_NO: {
    text: `I'm really sorry this is happening. You need support from people who can help right now.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_NO__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  DV_MALE_CHILDREN_NO__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
ManKind Initiative
0808 800 1170
https://mankind.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_YES: {
    text: `I'm really sorry this is happening. You need support from people who can help right now.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk
National helpline for LGBTQ+ people affected by abuse or violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_YES__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk
National helpline for LGBTQ+ people affected by abuse or violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_YES__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk
National helpline for LGBTQ+ people affected by abuse or violence

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_NO: {
    text: `I'm really sorry this is happening. You need support from people who can help right now.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

If you're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_NO__SUPPORTER: {
    text: `These services can help right now with safety planning, emergency housing, and confidential support.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  DV_LGBTQ_CHILDREN_NO__PROFESSIONAL: {
    text: `Here are the specialist contacts.

DOMESTIC ABUSE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

HOUSING ADVICE
Shelter - Domestic Violence Advice
https://england.shelter.org.uk/housing_advice/homelessness/priority_need/at_risk_of_domestic_abuse

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  SA_FEMALE_16PLUS: {
    text: `I'm really sorry this has happened. You need support from people who can help right now.

SEXUAL VIOLENCE SUPPORT
Rape Crisis England & Wales
0808 500 2222 (Free, confidential, 24/7)
https://rapecrisis.org.uk
Online chat: https://247sexualabusesupport.org.uk

If you're in immediate danger, call 999.`
  },

  SA_FEMALE_16PLUS__SUPPORTER: {
    text: `These specialist services can help right now.

SEXUAL VIOLENCE SUPPORT
Rape Crisis England & Wales
0808 500 2222 (Free, confidential, 24/7)
https://rapecrisis.org.uk
Online chat: https://247sexualabusesupport.org.uk

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  // ------------------------------------------------------------
  // DV and SA __PROFESSIONAL entries are intentionally aligned
  // in content. Stored as separate entries per variant so future
  // divergent changes (e.g. SA-specific terminology, DV-specific
  // service mentions) can be made locally without disturbing the
  // other. Per Supporter and Professional Language Review v1.1,
  // May 2026.
  // ------------------------------------------------------------

  SA_FEMALE_16PLUS__PROFESSIONAL: {
    text: `Here are the specialist contacts.

SEXUAL VIOLENCE SUPPORT
Rape Crisis England & Wales
0808 500 2222 (Free, confidential, 24/7)
https://rapecrisis.org.uk
Online chat: https://247sexualabusesupport.org.uk

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  SA_MALE_16PLUS: {
    text: `I'm really sorry this has happened. You need support from people who can help right now.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252
Specialist, confidential support for men, boys, trans and non-binary people

If you're in immediate danger, call 999.`
  },

  SA_MALE_16PLUS__SUPPORTER: {
    text: `These specialist services can help right now.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252
Specialist, confidential support for men, boys, trans and non-binary people

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  SA_MALE_16PLUS__PROFESSIONAL: {
    text: `Here are the specialist contacts.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252
Specialist, confidential support for men, boys, trans and non-binary people

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  SA_LGBTQ_OR_NONBINARY: {
    text: `I'm really sorry this has happened. You need support from people who can help right now.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252

SEXUAL VIOLENCE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

If you're in immediate danger, call 999.`
  },

  SA_LGBTQ_OR_NONBINARY__SUPPORTER: {
    text: `These specialist services can help right now.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252

SEXUAL VIOLENCE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

You don't have to work this out on your own.

If they're in immediate danger, call 999.`
  },

  SA_LGBTQ_OR_NONBINARY__PROFESSIONAL: {
    text: `Here are the specialist contacts.

SEXUAL VIOLENCE SUPPORT
SurvivorsUK
0808 801 0332 (Monday to Friday, 10am to 12pm)
Webchat every day, 12pm to 8pm: https://survivorsuk.org
Text or WhatsApp every day, 12pm to 8pm: 0786 003 1252

SEXUAL VIOLENCE SUPPORT
Galop
0800 999 5428
https://galop.org.uk

You'll know your next steps from here.

If they're in immediate danger, call 999.`
  },

  SELF_HARM_EXIT__SUPPORTER: {
    text: `These services can help right now.

Samaritans
116 123 (24 hours, free)
https://samaritans.org

NHS Mental Health Crisis Line
Call 111, option 2.

You don't have to work this out on your own.

If they're in immediate danger, call 999 or go to A&E.`
  },

  SELF_HARM_EXIT__PROFESSIONAL: {
    text: `Here are the immediate support contacts.

Samaritans
116 123

NHS Mental Health Crisis Line
111, option 2

You'll know what to do from here. If you're not sure, 111 can advise or check your organisation's safeguarding policy.

If they're in immediate danger, call 999 or go to A&E.`
  },

  UNDER_16_EXIT__SUPPORTER: {
    text: `Thank you for reaching out. Because they are under 16, there are specific services designed to help keep them safe.

The best next step is to contact the local Children's Services team.

Childline: 0800 1111 (free and confidential, for young people)
NSPCC: 0808 800 5000 (for adults concerned about a child)

If they are in immediate danger, call 999.`
  },

  // ------------------------------------------------------------
  // Under-16 exit fragments — composed by buildUnder16Exit
  // Order: opener, [LA contact data — inline], next-steps,
  //        Childline, NSPCC (supporter only), sign-off, 999
  // ------------------------------------------------------------

  UNDER16_EXIT_OPENER: {
    text: `Thank you for reaching out. Because you are under 16, there are specialist services that can help keep you safe. It takes courage to ask for help, and you've done the right thing.

`
  },

  UNDER16_EXIT_OPENER__SUPPORTER: {
    text: `Thank you for reaching out. Because they are under 16, there are specialist services that can help keep them safe. It's really good that you're looking for support for them.

`
  },

  UNDER16_EXIT_OPENER__PROFESSIONAL: {
    text: `Here are the Children's Services contacts for their area.

`
  },

  UNDER16_EXIT_NEXT_STEPS: {
    text: `They can talk through what's happening and help work out the best support

`
  },

  UNDER16_EXIT_NEXT_STEPS__PROFESSIONAL: {
    text: `You'll know your next steps from here. If you're not sure, contact Children's Services directly or check your organisation's safeguarding policy.

`
  },

  UNDER16_EXIT_CHILDLINE_FOR_YOUNG_PERSON: {
    text: `SPECIALIST HELPLINE
Childline
0800 1111 (free, confidential, 24/7)
https://www.childline.org.uk
A free helpline where you can call or chat online about anything

`
  },

  UNDER16_EXIT_CHILDLINE_FOR_YOUNG_PERSON__SUPPORTER: {
    text: `SPECIALIST HELPLINE
Childline
0800 1111 (free, confidential, 24/7)
https://www.childline.org.uk
A free helpline for young people to call or chat online about anything

`
  },

  UNDER16_EXIT_CHILDLINE_FOR_YOUNG_PERSON__PROFESSIONAL: {
    text: `Childline is also there for the young person if they need it: 0800 1111.

`
  },

  UNDER16_EXIT_NSPCC_FOR_ADULT__SUPPORTER: {
    text: `SPECIALIST HELPLINE
NSPCC Helpline (for adults)
0808 800 5000 (free, 24/7)
https://www.nspcc.org.uk/keeping-children-safe/reporting-abuse/
For adults who are worried about a child

`
  },

  UNDER16_EXIT_SIGN_OFF: {
    text: `---
Please reach out when you feel ready. I'll be here if you need help finding other services later.

`
  },

  UNDER16_EXIT_999: {
    text: `If you are in immediate danger, call 999.`
  },

  UNDER16_EXIT_999__SUPPORTER: {
    text: `If they are in immediate danger, call 999.`
  },

  UNDER16_EXIT_999__PROFESSIONAL: {
    text: `If they're in immediate danger, call 999.`
  },

  FIRE_FLOOD_EXIT: {
    text: `Losing your home due to fire, flood, or another emergency is frightening, and it makes sense to want urgent help.

Local councils assess emergency housing situations urgently.

Please contact your local council's Housing Options team as soon as you can so they can assess what support may be available.

Find your local council: https://www.gov.uk/find-local-council

Shelter: 0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)
https://england.shelter.org.uk`
  },

  FIRE_FLOOD_EXIT__SUPPORTER: {
    text: `Losing their home due to fire, flood, or another emergency is frightening, and it makes sense to want urgent help.

Local councils assess emergency housing situations urgently.

Please contact the local council's Housing Options team as soon as you can so they can assess what support may be available.

Find the local council: https://www.gov.uk/find-local-council

Shelter: 0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)
https://england.shelter.org.uk`
  },

  CHILD_AT_RISK_EXIT: {
    text: `Thank you for sharing this. When a child's safety is at risk, it's important to get the right people involved.

NSPCC: 0808 800 5000 (for adults concerned about a child)
Childline: 0800 1111 (for children and young people)

If a child is in immediate danger, call 999.`
  },

  // ============================================================
  // STREETLINK
  // ============================================================

  STREETLINK_SIGNPOST: {
    text: `If you'd like to, you can make a StreetLink alert. This lets your local outreach team know where you are so they can try to find you and offer support. You can do that here:
https://thestreetlink.org.uk

Once you submit the alert, your information goes straight to a local outreach team. They'll do their best to find you, check in, and connect you with the right help.

StreetLink doesn't provide housing directly, but it helps link people sleeping rough with services that can.

In the meantime, keep chatting with me. I can help you look for more support now.`
  },

  // ============================================================
  // TERMINAL
  // ============================================================

  TERMINAL_CHECKIN: {
    text: `I hope this helps. Is there anything else I can help with today?`
  },

  TERMINAL_CHECKIN__SUPPORTER: {
    text: `I hope this helps them. Is there anything else I can help with today?`
  },

  TERMINAL_ADDITIONAL_NEEDS: {
    text: `Is there anything else you're looking for help with today?

1. Yes, I have another need
2. No, that's everything`,
    options: ["Yes, I have another need", "No, that's everything"]
  },

  TERMINAL_ADDITIONAL_NEEDS__SUPPORTER: {
    text: `Is there anything else they need help with today?

1. Yes, there's another need
2. No, that's everything`,
    options: ["Yes, there's another need", "No, that's everything"]
  },

  // Optional, at the end of a conversation (Analytics Contract v2.0, structured
  // feedback). The rating only, counted anonymously; no free text (Managing
  // Director, 6 December 2026).
  FEEDBACK_HELPFUL: {
    text: `Before you go, was this helpful?

1. Yes, I found what I needed
2. Partly, I got some useful information
3. No, I couldn't find what I needed`,
    options: ["Yes, I found what I needed", "Partly, I got some useful information", "No, I couldn't find what I needed"]
  },

  FEEDBACK_HELPFUL__SUPPORTER: {
    text: `Before you go, was this helpful?

1. Yes, I found what I needed
2. Partly, I got some useful information
3. No, I couldn't find what I needed`,
    options: ["Yes, I found what I needed", "Partly, I got some useful information", "No, I couldn't find what I needed"]
  },

  // Typed text at a feedback question (technical lead's review of #127,
  // 6 December 2026): where to get help straight away, then the question again.
  // Samaritans and 111 option 2 as SELF_HARM_EXIT.
  FEEDBACK_TYPED_HELP: {
    text: `If you need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or call 111, option 2, for the NHS mental health crisis line. If you're in immediate danger, call 999.

Or, to finish, just choose one of these:`
  },

  FEEDBACK_TYPED_HELP__SUPPORTER: {
    text: `If they need to talk to someone now, Samaritans are there 24 hours on 116 123 (free), or they can call 111, option 2, for the NHS mental health crisis line. If they're in immediate danger, call 999.

Or, to finish, just choose one of these:`
  },

  FEEDBACK_CONTACT: {
    text: `Thanks. Do you think you'll get in touch with any of the support I've suggested?

1. Yes
2. Maybe
3. No`,
    options: ["Yes", "Maybe", "No"]
  },

  FEEDBACK_CONTACT__SUPPORTER: {
    text: `Thanks. Do you think you or they will get in touch with any of the support I've suggested?

1. Yes
2. Maybe
3. No`,
    options: ["Yes", "Maybe", "No"]
  },

  TERMINAL_GOODBYE: {
    text: `Take care of yourself. You can come back anytime if you need more help.`
  },

  TERMINAL_GOODBYE__SUPPORTER: {
    text: `Take care. You can come back anytime if they need more help.`
  },

  TERMINAL_ZERO_MATCH_NO_FALLBACK: {
    text: `We're not finding {category} support listed in {la} right now. That doesn't necessarily mean it isn't available locally. You can browse everything currently listed on Street Support for your area using the link below.`
  },

  TERMINAL_ZERO_MATCH_NO_FALLBACK__SUPPORTER: {
    text: `We're not finding {category} support listed in {la} right now. That doesn't necessarily mean it isn't available locally. You can browse everything currently listed on Street Support for their area using the link below.`
  },

  TERMINAL_LGBT_FOUNDATION_HEALTH: {
    text: `The LGBT Foundation can provide specialist health advice and support.`
  },

  TERMINAL_LGBT_FOUNDATION_HEALTH__SUPPORTER: {
    text: `The LGBT Foundation can provide specialist health advice and support for them.`
  },

  TERMINAL_NRPF_FAMILY_SUPPORT: {
    text: `Children's Services can talk with you about what support may be available for your family, including if you have no recourse to public funds.`
  },

  TERMINAL_NRPF_FAMILY_SUPPORT__SUPPORTER: {
    text: `Children's Services can talk with them about what support may be available for their family, including if they have no recourse to public funds.`
  },

  TERMINAL_YOUTH_16_17_CHILDRENS_SERVICES: {
    text: `For people aged 16 or 17, housing support is usually arranged through Children's Services or a social worker. You can call their duty team directly, or ask someone you trust to help you make contact.`
  },

  TERMINAL_YOUTH_16_17_CHILDRENS_SERVICES__SUPPORTER: {
    text: `For people aged 16 or 17, housing support is usually arranged through Children's Services or a social worker. They can call their duty team directly, or ask someone they trust to help them make contact.`
  },

  // Care leaver results (lib/handlers/careLeavers.ts). Facts only: never what
  // the person is owed.
  CARE_E1_SOCIAL_WORKER: {
    text: `If you have a social worker or personal adviser, you can talk to them about where you are living.`
  },

  CARE_E1_SOCIAL_WORKER__SUPPORTER: {
    text: `If they have a social worker or personal adviser, they can talk to them about where they are living.`
  },

  CARE_E1_LINE: {
    text: `If you have a personal adviser, you can talk to them about your housing.`
  },

  CARE_E1_LINE__SUPPORTER: {
    text: `If they have a personal adviser, they can talk to them about their housing.`
  },

  CARE_LEAVING_CARE_FACTS: {
    text: `Leaving care teams support young people who have been in care. Help with housing is part of what they do. They will look at your situation with you.`
  },

  CARE_LEAVING_CARE_FACTS__SUPPORTER: {
    text: `Leaving care teams support young people who have been in care. Help with housing is part of what they do. They will look at their situation with them.`
  },

  // One wording for 18 to 24 (Homelessness Code of Guidance, Chapter 22,
  // paragraph 22.3: a Personal Adviser supports a care leaver until their 25th
  // birthday). The fact only.
  CARE_SUPPORT_AGE_18_24: {
    text: `Support from a leaving care team can continue until your 25th birthday.`
  },

  CARE_SUPPORT_AGE_18_24__SUPPORTER: {
    text: `Support from a leaving care team can continue until their 25th birthday.`
  },

  CARE_E3_ASK_COUNCIL: {
    text: `The council that looked after you: ask for the leaving care team.`
  },

  CARE_E3_ASK_COUNCIL__SUPPORTER: {
    text: `The council that looked after them: ask for the leaving care team.`
  },

  CARE_ASK_LOCAL_COUNCIL: {
    text: `Ask your local council for the leaving care team.`
  },

  CARE_ASK_LOCAL_COUNCIL__SUPPORTER: {
    text: `Ask their local council for the leaving care team.`
  },

  CARE_LA_FIND_RESPONSIBLE: {
    text: `The leaving care team where you are now can help you find who is responsible.`
  },

  CARE_LA_FIND_RESPONSIBLE__SUPPORTER: {
    text: `The leaving care team where they are now can help them find who is responsible.`
  },

  CARE_LA_CAN_CHECK: {
    text: `If you're not sure whether you have been in care, the leaving care team where you are now can check for you.`
  },

  CARE_LA_CAN_CHECK__SUPPORTER: {
    text: `If they're not sure whether they have been in care, the leaving care team where they are now can check for them.`
  },

  // Caveat lines under the local leaving care team, for the two not-sure care
  // answers (Managing Director, 20 November 2026). {council} is where they are now.
  CARE_LA_NOT_SURE_COUNCIL_CAVEAT: {
    text: `If {council} looked after you, this team can support you. If it was a different council, they may be able to help you work out which one, or give you some support in the meantime.`
  },

  CARE_LA_NOT_SURE_COUNCIL_CAVEAT__SUPPORTER: {
    text: `If {council} looked after them, this team can support them. If it was a different council, they may be able to help work out which one, or give some support in the meantime.`
  },

  CARE_LA_NOT_SURE_CARE_CAVEAT: {
    text: `If you're not sure whether you were in care, this team may be able to check whether {council} looked after you. If it was a different council, that council's leaving care team can help.`
  },

  CARE_LA_NOT_SURE_CARE_CAVEAT__SUPPORTER: {
    text: `If they're not sure whether they were in care, this team may be able to check whether {council} looked after them. If it was a different council, that council's leaving care team can help.`
  },

  CARE_LA_LOCAL_INFO: {
    text: `The leaving care team where you are now can tell you what is available locally.`
  },

  CARE_LA_LOCAL_INFO__SUPPORTER: {
    text: `The leaving care team where they are now can tell them what is available locally.`
  },

  CARE_16_17_NOT_SURE_NOTE: {
    text: `If you're not sure whether you have been in care, Children's Services can check this with you.`
  },

  CARE_16_17_NOT_SURE_NOTE__SUPPORTER: {
    text: `If they're not sure whether they have been in care, Children's Services can check this with them.`
  },

  // Safety from harm results (lib/handlers/safetyLocal.ts).
  SAFETY_16_17_CHILDRENS_SERVICES: {
    text: `For people aged 16 or 17, Children's Services can help with staying safe. You can call their duty team directly, or ask someone you trust to help you make contact.`
  },

  SAFETY_16_17_CHILDRENS_SERVICES__SUPPORTER: {
    text: `For people aged 16 or 17, Children's Services can help with staying safe. They can call their duty team directly, or ask someone they trust to help them make contact.`
  },

  // Age not known, on the domestic abuse and sexual violence results (Managing
  // Director, 22 November 2026; VA backlog item 88). As the 16 and 17 line.
  SAFETY_CHILDRENS_SERVICES_IF_UNDER_18: {
    text: `If you're under 18, Children's Services can help with staying safe. You can call their duty team directly, or ask someone you trust to help you make contact.`
  },

  SAFETY_CHILDRENS_SERVICES_IF_UNDER_18__SUPPORTER: {
    text: `If they're under 18, Children's Services can help with staying safe. They can call their duty team directly, or ask someone they trust to help them make contact.`
  },

  // The Safety route's link to the website's advice: one approved line per
  // link, and no short answer from the website (design note section 17,
  // decision 3; Managing Director, 1 December 2026).
  SAFETY_ADVICE_DOMESTIC_ABUSE: {
    text: `Our website has more on domestic abuse: who you can talk to and what you can do.`
  },

  SAFETY_ADVICE_DOMESTIC_ABUSE__SUPPORTER: {
    text: `Our website has more on domestic abuse: who they can talk to and what they can do.`
  },

  SAFETY_ADVICE_SEXUAL_VIOLENCE: {
    text: `Our website has more on sexual assault and rape: who you can talk to and what you can do.`
  },

  SAFETY_ADVICE_SEXUAL_VIOLENCE__SUPPORTER: {
    text: `Our website has more on sexual assault and rape: who they can talk to and what they can do.`
  },

  SAFETY_ADVICE_EXPLOITATION: {
    text: `Our website has more on being forced to work or controlled, and where to get help.`
  },

  SAFETY_ADVICE_GENERAL: {
    text: `Our website has more on staying safe from abuse, exploitation or harm.`
  },

  SAFETY_LOCAL_SERVICES_INTRO: {
    text: `These local services also work with people in this situation.`
  },

  TERMINAL_YOUTH_16_17_NAVIGATOR_INTRO: {
    text: `These organisations may also be able to help you understand your options.`
  },

  TERMINAL_YOUTH_16_17_NAVIGATOR_INTRO__SUPPORTER: {
    text: `These organisations may also be able to help them understand their options.`
  },

  TERMINAL_YOUTH_16_17_NO_NAVIGATOR_REINFORCEMENT: {
    text: `If you're not sure what to do next, Childline can talk it through with you — call 0800 1111 (free, 24/7).`
  },

  TERMINAL_YOUTH_16_17_NO_NAVIGATOR_REINFORCEMENT__SUPPORTER: {
    text: `If they're not sure what to do next, Childline can talk it through with them — call 0800 1111 (free, 24/7).`
  },

  // ============================================================
  // SCOPE & FALLBACKS
  // ============================================================

  OUT_OF_SCOPE_GENERAL: {
    text: `I can't help with that. I'm designed specifically to help people find housing and homelessness support services.

Is there anything related to housing, homelessness, or support services I can help you with?`
  },

  OUT_OF_SCOPE_AFTER_TERMINAL: {
    text: `I can't help with that request. I'm here to connect you with housing and homelessness support services in your area.

If you need help finding additional support services, I can ask you a few questions to understand what you're looking for.`
  },

  WMCA_ONLY_SCOPE_NOTICE: {
    text: `This assistant is currently available for Birmingham, Coventry, Dudley, Sandwell, Solihull, Walsall, and Wolverhampton.

If you're in a different area, please visit your local authority's website or contact their Housing Options team directly.

I can still provide general information about how homelessness support usually works if that would be helpful.`
  },

  LOCAL_AUTHORITY_FALLBACK: {
    text: `Contact your local council's Housing Options team. You can find their details at https://www.gov.uk/find-local-council`
  },

  // ============================================================
  // ESCALATION
  // ============================================================

  ESCALATION_LEVEL_1_BRIDGE: {
    text: `It looks like this is not connecting smoothly, and that is okay. These questions do not fit every situation.

Would you like to:
1. Explain things in a different way
2. Skip this question and move on
3. Start again from the beginning

What feels easiest right now?`,
    options: ["Explain things in a different way", "Skip this question and move on", "Start again from the beginning"]
  },

  ESCALATION_LEVEL_2_INTERVENTION: {
    text: `I can see this is feeling difficult, and that is completely understandable. These questions do not work for everyone.

I can help in a few different ways:

1. Look for services using what I know so far, even if it is incomplete
2. Share a phone number so you can speak to someone directly
3. Carry on with the questions if you would like to try

What would be most helpful right now?`,
    options: ["Look for services using what I know so far", "Share a phone number to speak to someone", "Carry on with the questions"]
  },

  ESCALATION_LEVEL_2_INTERVENTION__SUPPORTER: {
    text: `I can see this is feeling difficult, and that is completely understandable. These questions do not work for everyone.

I can help in a few different ways:

1. Look for services using what is known so far, even if it is incomplete
2. Share a phone number they can use to speak to someone directly
3. Carry on with the questions if they would like to try

What would be most helpful right now?`,
    options: ["Look for services using what is known so far", "Share a phone number to speak to someone", "Carry on with the questions"]
  },

  ESCALATION_LEVEL_2_LEGAL_EMERGENCY: {
    text: `This sounds urgent. With an eviction notice, getting the right advice quickly can make a real difference.

Shelter: 0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)
https://england.shelter.org.uk/get_help/helpline

Citizens Advice: https://www.citizensadvice.org.uk/housing/

They can check if the notice is valid and explain your options.`
  },

  // Restored from the original phrasebank (v7.1), Managing Director,
  // 26 November 2026. The council's contact is added in code, in place of
  // the original's offer to look it up, and the conversation carries on.
  ESCALATION_LEVEL_2_CHILDREN_RISK: {
    text: `It sounds like there are children in the household and that the situation around your housing feels urgent.

When children are involved, councils usually take extra care to understand what is happening and what support may be available to help prevent homelessness.

A helpful next step is often to contact your local council's Housing Options or homelessness team and explain your situation.

You may want to tell them:
- that children live in the household
- that there is a risk of losing your home
- that you are looking for help to prevent homelessness

The council should assess your situation and explain what support they may be able to offer, or what will happen next.

You may also find it helpful to speak with Shelter, who can explain how the system usually works for families:

Shelter Emergency Helpline
0808 800 4444
Free. Monday to Friday 8am to 5pm. Closed at weekends and on bank holidays.`
  },

  ESCALATION_LEVEL_2_CHILDREN_RISK__SUPPORTER: {
    text: `It sounds like there are children in the household and that the housing situation feels urgent.

When children are involved, councils usually take extra care to understand what is happening and what support may be available to help prevent homelessness.

A helpful next step is often for them to contact the local council's Housing Options or homelessness team and explain their situation.

They may want to tell the council:
- that children live in the household
- that there is a risk of losing their home
- that they are looking for help to prevent homelessness

The council should assess the situation and explain what support may be available, or what will happen next.

They may also find it helpful to speak with Shelter, who can explain how the system usually works for families:

Shelter Emergency Helpline
0808 800 4444
Free. Monday to Friday 8am to 5pm. Closed at weekends and on bank holidays.`
  },

  // Restored from the original phrasebank (v7.1), Managing Director,
  // 26 November 2026. Family Fund's line corrected to who it is for, from
  // its own site (26 November 2026).
  PREVENTION_ADVICE_CHILDREN_SUPPORT: {
    text: `Because you have children, local support services may prioritise your case. Family support services can also help with childcare, food banks, and benefits advice if needed.

Turn2us (support with benefits and grants):
https://www.turn2us.org.uk/

Family Fund (grants for families on a low income raising a disabled or seriously ill child):
https://www.familyfund.org.uk/`
  },

  PREVENTION_ADVICE_CHILDREN_SUPPORT__SUPPORTER: {
    text: `Because they have children, local support services may prioritise their case. Family support services can also help with childcare, food banks, and benefits advice if needed.

Turn2us (support with benefits and grants):
https://www.turn2us.org.uk/

Family Fund (grants for families on a low income raising a disabled or seriously ill child):
https://www.familyfund.org.uk/`
  },

  ESCALATION_LEVEL_2_HEALTH_CRISIS: {
    text: `It sounds like you're dealing with a lot right now. Health and housing are closely connected, and there are services that understand both.

If you're in a health crisis right now:
NHS 111 - for urgent but non-emergency health needs
999 - for emergencies

For housing support alongside health:
Shelter: 0808 800 4444 (free)
https://england.shelter.org.uk`
  },

  ESCALATION_LEVEL_3_EXIT: {
    text: `I can see this isn't working for you right now, and I'm sorry I couldn't help in the way you needed. That's okay - there are other ways to get support.

These services can help:

Shelter Emergency Helpline
0808 800 4444 (free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)
https://england.shelter.org.uk/get_help/helpline

Crisis
https://crisis.org.uk/get-help

Whatever you're going through, you deserve support. You're welcome back anytime.`
  },

};

// Helper function
// The first question without the Safety option, renumbered, while the Safety
// route's switch is off (lib/safetyRouteSwitch.ts).
const SAFETY_FIRST_OPTION = 'Staying safe from abuse, exploitation or harm';

function withoutSafetyOption(entry: PhraseEntry): PhraseEntry {
  const options = (entry.options ?? []).filter(o => o !== SAFETY_FIRST_OPTION);
  const intro = entry.text.split('\n').filter(line => !/^\d+\. /.test(line)).join('\n').trimEnd();
  const list = options.map((o, i) => `${i + 1}. ${o}`).join('\n');
  return { ...entry, text: `${intro}\n\n${list}`, options };
}

export function getPhrase(key: string, audience: 'SELF' | 'SUPPORTER' | 'PROFESSIONAL' | null | boolean): PhraseEntry | null {
  const entry = lookUpPhrase(key, audience);
  if (entry && key === 'B5_MAIN_SUPPORT_NEED' && !isSafetyRouteEnabled()) return withoutSafetyOption(entry);
  return entry;
}

function lookUpPhrase(key: string, audience: 'SELF' | 'SUPPORTER' | 'PROFESSIONAL' | null | boolean): PhraseEntry | null {
  if (audience === 'PROFESSIONAL') {
    const professionalKey = `${key}__PROFESSIONAL`;
    if (phrasebank[professionalKey]) {
      return phrasebank[professionalKey];
    }
    const supporterFallback = `${key}__SUPPORTER`;
    if (phrasebank[supporterFallback]) {
      return phrasebank[supporterFallback];
    }
  } else if (audience === 'SUPPORTER' || audience === true) {
    const supporterKey = `${key}__SUPPORTER`;
    if (phrasebank[supporterKey]) {
      return phrasebank[supporterKey];
    }
  }
  return phrasebank[key] || null;
}
