// Shared types for the Street Support VA
// Single source of truth — no imports from other project files

// ============================================================
// GATE TYPE
// ============================================================

// The seven answers to the housing situation question.
// KEEP_STEADY goes to prevention. LOSING_HOME, STAYING_SOMEWHERE, LEAVING_PRISON,
// LEAVING_HOSPITAL and NOWHERE_TONIGHT are crisis: the housing loss has
// materialised, whether or not the person has left their home yet. Leaving
// prison and leaving hospital are separate answers, each its own pathway
// (Managing Director, 20 November 2026; Housing Pathway Endpoints Contract).
export type HousingSituation =
  | 'KEEP_STEADY'
  | 'LOSING_HOME'
  | 'STAYING_SOMEWHERE'
  | 'LEAVING_PRISON'
  | 'LEAVING_HOSPITAL'
  | 'NOWHERE_TONIGHT'
  | 'NOT_SURE';

export type GateType =
  // Init & Gates
  | 'INIT'
  | 'GATE0_CRISIS_DANGER'
  | 'CRISIS_UNCLEAR_HELP'
  | 'GATE1_INTENT'
  | 'GATE2_ROUTE_SELECTION'
  // Location Detection
  | 'LOCATION_CONSENT'
  | 'LOCATION_POSTCODE'
  | 'LOCATION_RESULT'
  | 'LOCATION_CONFIRM'
  | 'LOCATION_OUTSIDE_WMCA'
  // Early Flow
  | 'PREFERRED_NAME_ASK'
  | 'ACCESS_LOCATION_ASK'
  | 'RETURN_USER_ASK'
  | 'RETURN_USER_FOLLOWUP'
  // Profiling
  | 'IMMIGRATION_STATUS_ASK'
  | 'LGBTQ_SPECIALIST_ASK'
  // Advice: the website's answers (design note section 17)
  | 'ADVICE_TOPIC'
  | 'ADVICE_HOUSING_SITUATION'
  | 'ADVICE_QUESTION'
  | 'ADVICE_SITUATION_CONFIRM'
  | 'ADVICE_TYPED_CONFIRM'
  | 'ADVICE_BRIDGE'
  // Core Profiling
  | 'B1_LOCAL_AUTHORITY'
  | 'B2_WHO_FOR'
  | 'B5_MAIN_SUPPORT_NEED'
  | 'B5_SECOND_SCREEN'
  | 'B5_NOTICING'
  // "I'm not sure where to start" (design paper, Part C, section 2)
  | 'B5_NOT_SURE'
  | 'B5_HOUSING_OFFER'
  | 'B5_PROFILE_AGE'
  | 'B5_YOUTH_SOCIAL_SERVICES'
  | 'B5_PROFILE_GENDER'
  | 'B5_PROFILE_LGBTQ'
  | 'B5_PROFILE_CONVICTIONS'
  | 'B5_PROFILE_CHILDREN'
  | 'B6_HOMELESSNESS_STATUS'
  | 'HOUSING_OPTIONS_INVOLVEMENT_ASK'
  | 'B7_HOUSED_SITUATION'
  | 'B7_HOMELESS_SLEEPING_SITUATION'
  | 'B7A_PREVENTION_GATE'
  // Prevention Pathway
  | 'B7B_PREVENTION_REASON'
  | 'B7C_PREVENTION_URGENCY'
  | 'B7D_1_PREVENTION_CHILDREN_DEPENDENTS'
  | 'B7D_2_PREVENTION_EMPLOYMENT_INCOME'
  | 'B7D_3_PREVENTION_PRIOR_SUPPORT'
  | 'B7D_4_PREVENTION_SAFEGUARDING_SIGNALS'
  | 'B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP'
  // Homeless Continuation
  | 'B8_DURATION'
  | 'B9_REASON'
  | 'B10_INCOME'
  | 'B11_PRIOR_USE'
  | 'B12_ALREADY_SUPPORTED'
  | 'B12A_WHICH_ORG'
  // Section C Profiling
  | 'C2_CONSENT_GATE'
  | 'ARMED_FORCES_ASK'
  | 'C3Q1_IMMIGRATION_STATUS'
  | 'C3Q1A_EUSS_FOLLOWUP'
  | 'C3Q1B_PUBLIC_FUNDS_FOLLOWUP'
  | 'C3Q2_DEPENDENT_CHILDREN'
  | 'C3Q3_AGE'
  | 'C3Q4_GENDER'
  | 'C3Q5_PREGNANCY'
  | 'C3_DOG'
  | 'C3Q6_ETHNICITY'
  | 'C3Q7_PHYSICAL_HEALTH'
  | 'C3Q8_MENTAL_HEALTH'
  | 'C3Q9_CRIMINAL_CONVICTIONS'
  | 'C3Q10_LGBTQ'
  | 'C3Q10A_LGBTQ_SERVICE_PREFERENCE'
  | 'C3Q11_EVER_IN_CARE_16_17'
  | 'C3Q11_EVER_IN_CARE'
  | 'C3Q11A_CARE_COUNCIL'
  // Safeguarding Routing
  | 'DV_GENDER_ASK'
  | 'DV_CHILDREN_ASK'
  | 'SA_GENDER_ASK'
  // Safety from harm route (Safeguarding Contract 3.3)
  | 'SAFETY_TYPE_OF_HARM'
  | 'SAFETY_OK_TO_CONTINUE'
  // Safety disclosure check (Safety Disclosure Check Design Note v1.0)
  | 'SAFETY_DISCLOSURE_CHECK'
  | 'SAFETY_LINK_CONFIRM'
  // Crisis Location Gates
  | 'CRISIS_UNDER16_LOCATION'
  | 'CRISIS_FIRE_FLOOD_LOCATION'
  // Terminal
  | 'TERMINAL_SERVICES'
  | 'TERMINAL_ADDITIONAL_NEEDS'
  | 'FEEDBACK_HELPFUL'
  | 'FEEDBACK_CONTACT'
  | 'SESSION_END'
  // Escalation
  | 'ESCALATION_LEVEL_1'
  | 'ESCALATION_LEVEL_2';

// ============================================================
// SESSION STATE
// ============================================================

export interface SessionState {
  sessionId: string;
  currentGate: GateType;

  // Route tracking
  routeType: 'FULL' | 'QUICK' | null;
  intentType: 'ADVICE' | 'SERVICES' | 'ORGANISATION' | null;

  // Early flow
  preferredName: string | null;
  accessLocation: string | null;
  returnUser: boolean | null;
  returnOutcome: string | null;
  // "Was this helpful?" at the end (Analytics Contract v2.0, structured feedback). Null if not answered.
  helpful: string | null;
  // After Yes or Partly: whether they expect to get in touch (Yes, Maybe, No). Null if not asked or not answered.
  contactIntent: string | null;
  housingOptionsInvolvement: boolean | null;
  // Answer to the housing situation question (Managing Director, 3 November 2026)
  housingSituation: HousingSituation | null;

  // Core profile
  localAuthority: string | null;
  latitude: number | null;
  longitude: number | null;
  locationMethod: 'GEOLOCATION' | 'POSTCODE' | 'MANUAL' | null;
  jurisdiction: 'ENGLAND' | 'SCOTLAND';
  // Set once a postcode or location has told us the nation; until then
  // 'jurisdiction' is only its starting value (technical lead's review of #106).
  jurisdictionKnown?: boolean;
  userType: 'SELF' | 'SUPPORTER' | 'PROFESSIONAL' | null;
  ageCategory: string | null;
  gender: string | null;
  supportNeed: string | null;
  adviceSubcategory: string | null;
  // First question in V4 terms (lib/data/v4Categories.ts): the option chosen,
  // and the second-screen choice where the option has one.
  v4Option?: string | null;
  v4Choice?: string | null;
  // Profile questions already asked this session, answered or not, so a
  // "prefer not to say" (stored as null) is not asked again.
  profileAsked?: string[];
  // The noticing step (design note 3.5) is offered once a session.
  noticingAsked?: boolean;
  // "Not sure where to start": more than one pressure ticked, so the results
  // carry the awareness line (Managing Director, 26 November 2026).
  notSureAware?: boolean;
  // The in-person route has shown the first question again, so "not sure
  // where to start" is left off it until another option is chosen (#73
  // review; Managing Director, 26 November 2026).
  notSureInPersonShown?: boolean;
  // A place to start is to be offered once the age question is answered, and
  // why: they asked for someone in person, they could not name what is wrong,
  // or they named something with no topic to send them to (design paper 3.5;
  // Managing Director, 30 November 2026).
  placeToStartReason?: 'asked' | 'not-sure' | 'no-topic' | null;
  // Which housing answer was given there, for the offer after the results.
  noticingHousing?: 'no-settled-place' | 'keep-home' | null;
  additionalNeeds: string[];
  needCount: number;

  // Advice (lib/handlers/advice.ts): the topic chosen, which also says where
  // "Connect me to support services" goes; the questions listed on screen; and
  // whether the boundary line has been shown this conversation.
  adviceTopic?: string | null;
  adviceList?: string[] | null;
  adviceBoundaryShown?: boolean;
  // The advice screen built on the fly (topics, or a topic's questions), so a
  // typed answer can be read against what was shown.
  adviceScreen?: { text: string; options: string[] } | null;
  // The question AI read from typed text, shown only once the person confirms it.
  adviceTyped?: string | null;
  // The option AI read from typed text, waiting for the person to confirm it:
  // the question it was read on, the option's number and its words (Managing
  // Director, 27 November 2026; backlog item 98).
  aiReading?: { gate: string; choice: number; label: string } | null;
  // AI's reading that a message isn't about housing or support, waiting for
  // the person to confirm it: the question it was read on (backlog item 98).
  aiScopeReading?: { gate: string } | null;
  // A situation question the person read before "Connect me to support
  // services" (for example situations.armed_forces). It counts only once they
  // confirm it applies (Managing Director, 1 December 2026).
  adviceSituation?: string | null;

  // Homelessness
  homeless: boolean | null;
  sleepingSituation: string | null;
  housedSituation: string | null;

  // Homeless continuation (B8-B12)
  duration: string | null;
  reason: string | null;
  income: string | null;
  priorUse: string | null;
  alreadySupported: boolean | null;
  currentSupportingOrg: string | null;

  // Prevention pathway
  preventionNeed: boolean | null;
  preventionReason: string | null;
  preventionUrgency: string | null;
  preventionChildren: string | null;
  preventionEmployment: string | null;
  preventionPriorSupport: string | null;
  preventionSafeguardingSignals: string | null;

  // Section C profiling
  consentGiven: boolean | null;
  immigrationStatus: string | null;
  eussStatus: string | null;
  publicFunds: string | null;
  hasChildren: boolean | null;
  detailedAge: string | null;
  detailedGender: string | null;
  pregnant: boolean | null;
  ethnicity: string | null;
  physicalHealth: string | null;
  mentalHealth: string | null;
  criminalConvictions: string | null;
  lgbtq: boolean | null;
  lgbtqServicePreference: string | null;
  inCare: boolean | null;
  socialServices: string | null;
  youthSocialServicesAsked: boolean;
  // "Have you ever been in care?" and "Which council looked after you?" (VA
  // Pathway Review 5.2; Managing Director, 20 November 2026). Full route, 16 to
  // 24 only. Never how long, at what age or under which section. Kept in the
  // session only; not logged.
  careExperience?: CareExperience | null;
  // A council key (as in housing-pathway-endpoints.json), or ELSEWHERE,
  // NOT_SURE, PREFER_NOT.
  careCouncil?: string | null;
  // "Have you ever served in the armed forces?" Crisis housing only, not asked
  // of 16 and 17 year olds (Managing Director, 2 and 20 November 2026).
  // Yes true, No false, Prefer not to say or not asked null.
  servedInArmedForces: boolean | null;
  // "Do you have a dog with you?" Housing route, nowhere tonight or staying
  // somewhere, after household and gender (Managing Director, 8 and 23 November
  // and 6 December 2026; design note 3.3).
  // Yes true, No false, Prefer not to say or not asked null.
  hasDog: boolean | null;

  // Flags
  isSupporter: boolean;
  youthServicesFlag: boolean;

  // Safeguarding
  safeguardingTriggered: boolean;
  safeguardingType: string | null;
  // Safety from harm route: the one type of harm the person chose. Not shown
  // back, not logged; it only selects the exit.
  safetyHarm?: 'DOMESTIC_ABUSE' | 'SEXUAL_VIOLENCE' | 'MODERN_SLAVERY' | 'OTHER' | null;
  // FGM was chosen: no website advice link, which has no FGM page (1 December 2026).
  safetyFgm?: boolean;
  // Forced marriage or FGM chosen on the Safety route: the matching national
  // line is added to the domestic abuse exits (29 November 2026).
  safetyHarmDetail?: 'FORCED_MARRIAGE' | 'FGM' | null;
  // Safety disclosure check (design note v1.0, sections 3 and 7). Held in the
  // conversation's own state only, never logged: the families a clear No has
  // used up, the families the message being asked about matched, and the
  // question to go back to.
  safetyCheckDeclined?: string[];
  safetyCheckPending?: string[];
  safetyCheckReturnGate?: GateType | null;
  // Who someone came in as, where a Yes at the check switched them to their
  // own wording: the session-end record keeps this, so the check changes
  // nothing recorded (Managing Director, 26 November 2026).
  safetyCheckCameAs?: 'SUPPORTER' | 'PROFESSIONAL' | null;
  // The check has been asked once more after an unclear answer (#95 review).
  safetyCheckAskedAgain?: boolean;
  dvGender: string | null;
  dvChildren: boolean | null;
  saGender: string | null;

  // Escalation
  unclearCount: number;
  skipCount: number;
  escalationLevel: number;
  // The question the level 1 escalation interrupted, so "Explain things in a
  // different way" goes back to it (technical lead, 4 December 2026).
  escalationReturnGate?: GateType | null;

  // Terminal outcome
  terminalOutcome: string | null;

  // Timestamps
  timestampStart: string;
  timestampEnd: string | null;
}

// ============================================================
// ROUTING RESULT
// ============================================================

export interface RoutingResult {
  text: string;
  options?: string[];
  stateUpdates: Partial<SessionState>;
  sessionEnded?: boolean;
  responseType?: string;
  // A question that takes several answers: the option numbers that answer
  // on their own (lib/noticing.ts, noticingMultiSelect).
  multiSelect?: { exclusive: number[] };
}

export interface TerminalResult {
  text: string;
  terminalOutcome?: string;
  // True where local services are listed in the text.
  hasLocal?: boolean;
}

// ============================================================
// SERVICE TYPES
// ============================================================

export interface MatchedService {
  name: string;
  description: string;
  phone: string | null;
  website: string | null;
  category: string;
  appointmentOnly: boolean;
  matchScore: number;
  organizationId: string;
  isDropIn?: boolean;
}

export interface DefaultOrg {
  name: string;
  phone: string | null;
  // The council's out-of-hours number, shown beside the main line on the results.
  phoneOOH?: string | null;
  website: string | null;
  email?: string | null;
  description: string;
  isCouncil?: boolean;
  isDropIn?: boolean;
  availabilityNote?: string;
  isYouthRoute?: boolean;
}

// 16-17: IN_CARE_NOW, LEFT_CARE, SOCIAL_WORKER, NO, NOT_SURE, PREFER_NOT.
// 18-24: YES, NO, NOT_SURE, PREFER_NOT.
export type CareExperience =
  | 'IN_CARE_NOW' | 'LEFT_CARE' | 'SOCIAL_WORKER' | 'YES' | 'NO' | 'NOT_SURE' | 'PREFER_NOT';

export interface UserProfile {
  localAuthority: string | null;
  supportNeed: string | null;
  gender: string | null;
  ageCategory: string | null;
  lgbtq: boolean | null;
  criminalConvictions: string | null;
  hasChildren: boolean | null;
  sleepingSituation: string | null;
  mentalHealth: string | null;
  physicalHealth: string | null;
  immigrationStatus?: string | null;
  publicFunds?: string | null;
  lgbtqServicePreference?: string | null;
  dv?: boolean;
  adviceSubcategory?: string | null;
  v4Option?: string | null;
  v4Choice?: string | null;
  servedInArmedForces?: boolean | null;
  // Yes to the dogs question: lifts services tagged people-with-dogs.
  hasDog?: boolean | null;
  ethnicity?: string | null;
  // Yes, in care now or left care: lifts services tagged care-leavers.
  careExperienced?: boolean;
}

export interface ServiceCard {
  name: string;
  phone?: string;
  // A second or third phone line on the same card, such as an office line
  // after a 24-hour line (independent review of #104, 4 December 2026).
  extraPhones?: string[];
  website?: string;
  description?: string;
  category: string;
  isVerified?: boolean;
  isDropIn?: boolean;
}

// ============================================================
// HELPER
// ============================================================

/**
 * Build a UserProfile from a SessionState.
 * Uses detailedGender/detailedAge when available (Section C path),
 * falls back to gender/ageCategory (non-housing path where detailed* are null).
 */
export function toUserProfile(session: SessionState): UserProfile {
  return {
    localAuthority: session.localAuthority,
    supportNeed: session.supportNeed,
    gender: session.detailedGender || session.gender,
    ageCategory: session.detailedAge || session.ageCategory,
    lgbtq: session.lgbtq,
    criminalConvictions: session.criminalConvictions,
    hasChildren: (session.hasChildren === true || session.pregnant === true) ? true : session.hasChildren,
    sleepingSituation: session.sleepingSituation,
    mentalHealth: session.mentalHealth,
    physicalHealth: session.physicalHealth,
    immigrationStatus: session.immigrationStatus,
    publicFunds: session.publicFunds,
    lgbtqServicePreference: session.lgbtqServicePreference,
    dv: session.safeguardingType === 'DOMESTIC_ABUSE',
    adviceSubcategory: session.adviceSubcategory,
    v4Option: session.v4Option ?? null,
    v4Choice: session.v4Choice ?? null,
    servedInArmedForces: session.servedInArmedForces ?? null,
    hasDog: session.hasDog ?? null,
    ethnicity: session.ethnicity ?? null,
    careExperienced: ['YES', 'IN_CARE_NOW', 'LEFT_CARE'].includes(session.careExperience ?? ''),
  };
}
