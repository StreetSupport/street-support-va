/**
 * Advice in the conversation (Service Matching and Questions Design Note,
 * section 17; Managing Director, 1 December 2026).
 *
 * The assistant shows the website's own short answer for a question, links to
 * the full answer and to Find Help, and always offers a way on. It keeps no
 * advice texts of its own: everything shown as advice comes from the website's
 * reviewed answers (lib/data/websiteAdvice.ts).
 *
 * - Advice stays early, as in the original design: "Advice" at the first
 *   question shows the topics people already know from the first screen.
 * - A topic lists its questions; housing asks one short question first.
 * - Safety from harm goes to the Safety route, which has its own controls; no
 *   website advice is shown there (decision 3, to be confirmed with the
 *   technical lead).
 * - Every results screen links back to the matching question ("Read more
 *   about this"), so advice and services lead to each other.
 */

import { getPhrase } from '../phrasebank';
import endpointsData from '../data/housing-pathway-endpoints.json';
import type { SessionState, RoutingResult } from '../types';
import { visibleFirstOptions, type FirstOptionId } from '../data/v4Categories';
import {
  websiteUrl,
  adviceHomeUrl,
  adviceQuestion,
  areaSlug,
  questionUrl,
} from '../data/websiteAdvice';

// ----------------------------------------------------------------------------
// Topics and their questions
// ----------------------------------------------------------------------------

export type AdviceTopicId =
  | 'housing' | 'safety' | 'everyday' | 'money-work' | 'health' | 'immigration' | 'situations' | 'not-sure';

interface AdviceTopic {
  id: AdviceTopicId;
  /** The website topic the questions sit under, for its page link. */
  websiteTopic: string;
  /** The first-screen option "Connect me to support services" goes straight to. */
  firstOption: FirstOptionId | null;
  /** The questions, in the website's order. One question goes straight to its answer. */
  questions: string[];
}

const HOUSING_KEEP = ['housing.worried_losing_home', 'housing.rent_arrears', 'housing.asked_to_leave', 'housing.notice', 'housing.ask_council'];
const HOUSING_NEED = ['urgent.sleep_tonight', 'housing.ask_council', 'housing.council_no_place', 'housing.social_housing', 'housing.advocacy'];
const HOUSING_MOVED = ['housing.settling_in'];

const TOPICS: AdviceTopic[] = [
  { id: 'housing', websiteTopic: 'housing', firstOption: 'housing', questions: [] },
  { id: 'safety', websiteTopic: 'safety', firstOption: 'safety', questions: [] },
  { id: 'everyday', websiteTopic: 'everyday', firstOption: 'everyday', questions: ['everyday.food', 'everyday.clothes_toiletries'] },
  { id: 'money-work', websiteTopic: 'money', firstOption: 'money-work', questions: ['money.benefits', 'money.bills_debt', 'money.emergency'] },
  {
    id: 'health', websiteTopic: 'health', firstOption: 'health',
    questions: ['health.doctor', 'health.prescriptions', 'health.mental_health', 'health.drink_drugs_gambling', 'health.needles', 'health.sex_work'],
  },
  { id: 'immigration', websiteTopic: 'immigration', firstOption: 'immigration', questions: ['immigration.not_british'] },
  {
    id: 'situations', websiteTopic: 'situations', firstOption: null,
    questions: ['situations.care_leaver', 'situations.leaving_prison', 'situations.armed_forces', 'situations.lgbtq', 'situations.parents'],
  },
  { id: 'not-sure', websiteTopic: 'start', firstOption: 'not-sure', questions: ['start.not_sure'] },
];

/** Every question id the assistant links to, for the test that checks them against the website. */
export const ADVICE_QUESTION_IDS: string[] = Array.from(new Set([
  ...HOUSING_KEEP, ...HOUSING_NEED, ...HOUSING_MOVED, ...TOPICS.flatMap(t => t.questions),
]));


/** The advice topics as offered: the first screen's options without "Things to do", with the situations added. */
function offeredTopics(): Array<{ topic: AdviceTopic; label: string; labelSupporter: string }> {
  const first = visibleFirstOptions();
  const supporterLabels = getPhrase('B5_MAIN_SUPPORT_NEED', true)?.options ?? [];
  const selfLabels = getPhrase('B5_MAIN_SUPPORT_NEED', false)?.options ?? [];
  const supporterFor = (label: string) => {
    const i = selfLabels.indexOf(label);
    return i >= 0 && supporterLabels[i] ? supporterLabels[i] : label;
  };
  const out: Array<{ topic: AdviceTopic; label: string; labelSupporter: string }> = [];
  for (const t of TOPICS) {
    if (t.id === 'situations') {
      out.push({
        topic: t,
        label: getPhrase('ADVICE_SITUATIONS_OPTION', false)?.text ?? '',
        labelSupporter: getPhrase('ADVICE_SITUATIONS_OPTION', true)?.text ?? '',
      });
      continue;
    }
    const option = first.find(o => o.id === t.id);
    if (!option) continue; // Safety is left out while its switch is off
    out.push({ topic: t, label: option.label, labelSupporter: supporterFor(option.label) });
  }
  // "Not sure" stays last, as on the first screen.
  const notSure = out.findIndex(o => o.topic.id === 'not-sure');
  if (notSure >= 0 && notSure !== out.length - 1) out.push(out.splice(notSure, 1)[0]);
  return out;
}

function numbered(lead: string, labels: string[]): string {
  return `${lead}\n\n${labels.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
}

/** The first advice question: what would you like to know about? */
export function adviceTopicMenu(session: SessionState): RoutingResult {
  const topics = offeredTopics();
  const lead = getPhrase('ADVICE_TOPIC', session.isSupporter)?.text ?? 'What would you like to know about?';
  const labels = topics.map(t => (session.isSupporter ? t.labelSupporter : t.label));
  const text = numbered(lead, labels);
  return {
    text,
    options: labels,
    // A new topic starts afresh, so "Connect me to support services" never goes to an earlier one.
    stateUpdates: { currentGate: 'ADVICE_TOPIC', intentType: 'ADVICE', adviceList: null, adviceTopic: null, adviceSituation: null, adviceScreen: { text, options: labels } },
    sessionEnded: false,
  };
}

/** Which topic was chosen, or null. Safety is handled by the caller (the Safety route). */
export function adviceTopicChosen(choice: number | null): AdviceTopicId | null {
  const topics = offeredTopics();
  return choice && choice >= 1 && choice <= topics.length ? topics[choice - 1].topic.id : null;
}

/** After a topic is chosen (not Safety): housing's short question, a list of questions, or an answer. */
export function adviceAfterTopic(session: SessionState, topicId: AdviceTopicId): RoutingResult {
  const topic = TOPICS.find(t => t.id === topicId)!;
  const base = { adviceTopic: topicId };
  if (topicId === 'housing') {
    const p = getPhrase('ADVICE_HOUSING_SITUATION', session.isSupporter);
    return { text: p?.text ?? '', options: p?.options, stateUpdates: { currentGate: 'ADVICE_HOUSING_SITUATION', ...base }, sessionEnded: false };
  }
  return questionsOrAnswer(session, topic.questions, topic.websiteTopic, base);
}

/**
 * Whether this answer, at this screen, shows advice from the website, so the
 * read happens only then: a topic's questions or an answer. Never for Safety,
 * "Help connecting", the bridge's choices or any other screen.
 */
export function adviceReadNeeded(session: SessionState, choice: number | null): boolean {
  switch (session.currentGate) {
    case 'ADVICE_TOPIC': {
      const topic = adviceTopicChosen(choice);
      return !!topic && topic !== 'safety' && topic !== 'housing';
    }
    case 'ADVICE_HOUSING_SITUATION':
      return !!choice && choice >= 1 && choice <= 3;
    case 'ADVICE_QUESTION':
      return !!choice && choice >= 1 && choice <= (session.adviceList?.length ?? 0);
    case 'ADVICE_TYPED_CONFIRM':
      return choice === 1 && !!session.adviceTyped;
    default:
      return false;
  }
}

/** Housing's short question: keeping my home, somewhere to live, or recently moved in. */
export function adviceAfterHousingSituation(session: SessionState, choice: number | null): RoutingResult {
  const lists = [HOUSING_KEEP, HOUSING_NEED, HOUSING_MOVED];
  const list = choice && choice >= 1 && choice <= lists.length ? lists[choice - 1] : null;
  if (!list) {
    const p = getPhrase('ADVICE_HOUSING_SITUATION', session.isSupporter);
    return { text: p?.text ?? '', options: p?.options, stateUpdates: { currentGate: 'ADVICE_HOUSING_SITUATION' }, sessionEnded: false };
  }
  return questionsOrAnswer(session, list, 'housing', {});
}

function questionsOrAnswer(session: SessionState, ids: string[], websiteTopic: string, base: Partial<SessionState>): RoutingResult {
  if (ids.length === 1) {
    const r = adviceAnswer({ ...session, ...base } as SessionState, ids[0]);
    return { ...r, stateUpdates: { ...base, ...r.stateUpdates } };
  }
  const slug = areaSlug(session.localAuthority);
  const titled = ids.map(id => adviceQuestion(id)).filter((q): q is NonNullable<typeof q> => !!q);
  if (titled.length !== ids.length || !slug) {
    // Without the website's titles there is no list to show: the topic's page instead.
    const lead = getPhrase('ADVICE_LIST_UNAVAILABLE', session.isSupporter)?.text ?? '';
    const link = slug ? `${adviceHomeUrl(slug)}/${websiteTopic}` : websiteUrl();
    return withBridge(session, `${lead}\n${link}`, { ...base, adviceList: null });
  }
  const lead = getPhrase('ADVICE_QUESTION_LIST', session.isSupporter)?.text ?? 'Which of these is closest to your question?';
  const labels = titled.map(q => q.title);
  const text = numbered(lead, labels);
  return {
    text,
    options: labels,
    stateUpdates: { currentGate: 'ADVICE_QUESTION', adviceList: ids, adviceScreen: { text, options: labels }, ...base },
    sessionEnded: false,
  };
}

/**
 * Typed text AI read as an advice question: reflect the reading back, and show
 * the answer only on the person's yes. AI's reading alone is never acted on.
 */
export function adviceTypedConfirm(session: SessionState, id: string): RoutingResult {
  const title = adviceQuestion(id)?.title;
  const topic = offeredTopics().find(o =>
    o.topic.questions.includes(id) || (o.topic.id === 'housing' && [...HOUSING_KEEP, ...HOUSING_NEED, ...HOUSING_MOVED].includes(id)));
  const about = title ?? (topic ? (session.isSupporter ? topic.labelSupporter : topic.label) : null);
  if (!about) return adviceTopicMenu(session);
  const p = getPhrase('ADVICE_TYPED_CONFIRM', session.isSupporter);
  const text = (p?.text ?? '').replace('{question}', about);
  const options = p?.options ?? [];
  return {
    text,
    options,
    stateUpdates: { currentGate: 'ADVICE_TYPED_CONFIRM', intentType: 'ADVICE', adviceTyped: id, adviceScreen: { text, options } },
    sessionEnded: false,
  };
}

/** The answer to the reflect-back: yes shows the answer, not quite goes to the topics. */
export function adviceAfterTypedConfirm(session: SessionState, choice: number | null): RoutingResult {
  const id = session.adviceTyped;
  if (choice === 1 && id) {
    const r = adviceAnswer(session, id);
    return { ...r, stateUpdates: { ...r.stateUpdates, adviceTyped: null } };
  }
  if (choice === 2 || !id) {
    const r = adviceTopicMenu(session);
    return { ...r, stateUpdates: { ...r.stateUpdates, adviceTyped: null } };
  }
  return adviceTypedConfirm(session, id);
}

/** A question chosen from the list. */
export function adviceAfterQuestion(session: SessionState, choice: number | null): RoutingResult {
  const ids = session.adviceList ?? [];
  const id = choice && choice >= 1 && choice <= ids.length ? ids[choice - 1] : null;
  if (!id) return questionsOrAnswer(session, ids, session.adviceTopic === 'housing' ? 'housing' : websiteTopicFor(session.adviceTopic), {});
  return adviceAnswer(session, id);
}

function websiteTopicFor(topicId: string | null | undefined): string {
  return TOPICS.find(t => t.id === topicId)?.websiteTopic ?? '';
}

/** The topic a question belongs to, for "Connect me to support services". */
function topicForQuestion(id: string): AdviceTopicId | null {
  const prefix = id.split('.')[0];
  switch (prefix) {
    case 'housing': case 'urgent': return 'housing';
    case 'everyday': return 'everyday';
    case 'money': return 'money-work';
    case 'health': return 'health';
    case 'immigration': return 'immigration';
    case 'situations': return 'situations';
    case 'start': return 'not-sure';
    default: return null;
  }
}

// Each area's centre, as the website places it (streetsupport-platform-web,
// src/data/locations.json, 1 December 2026). Find Help opens there, as the
// website's own advice pages do; the person's own location is never put in a link.
const AREA_CENTRES: Record<string, [number, number]> = {
  birmingham: [52.479537, -1.903691],
  coventry: [52.40709, -1.507613],
  dudley: [52.511492, -2.08553],
  sandwell: [52.503992, -2.009061],
  solihull: [52.411104, -1.778005],
  walsall: [52.585106, -1.980593],
  wolverhampton: [52.587041, -2.129579],
};

/** Find Help on the question's category, in the same form as the website's advice pages. */
export function findHelpUrl(slug: string, cat: string, subcat: string | null): string {
  const params = new URLSearchParams();
  const centre = AREA_CENTRES[slug];
  if (centre) {
    params.set('lat', String(centre[0]));
    params.set('lng', String(centre[1]));
  }
  params.set('locationSlug', slug);
  params.set('cat', cat);
  if (subcat) params.set('subcat', subcat);
  return `${websiteUrl()}/find-help?${params.toString()}`;
}

function withBridge(session: SessionState, body: string, updates: Partial<SessionState>): RoutingResult {
  const bridge = getPhrase('ADVICE_BRIDGE', session.isSupporter);
  return {
    text: `${body}\n\n${bridge?.text ?? ''}`.trim(),
    options: bridge?.options,
    stateUpdates: { currentGate: 'ADVICE_BRIDGE', ...updates },
    sessionEnded: false,
  };
}

/**
 * One question's answer: the website's short answer, the link to the full
 * answer, Find Help on its category, the boundary line once per conversation,
 * then the bridge. If the website's advice can't be read, the link for later
 * and the bridge, whose first option still connects the person to support.
 */
export function adviceAnswer(session: SessionState, questionId: string): RoutingResult {
  const slug = areaSlug(session.localAuthority);
  // A question with no first-screen need (helping someone else) clears the
  // topic, so "Connect me to support services" never goes to an earlier one.
  const topic = topicForQuestion(questionId);
  const updates: Partial<SessionState> = {
    adviceTopic: topic,
    adviceList: null,
    adviceSituation: SITUATIONS[questionId] ? questionId : null,
  };
  const q = adviceQuestion(questionId);
  if (!slug) {
    // Outside the seven councils the website's area pages don't apply: its home page instead.
    const lead = getPhrase('ADVICE_OUTSIDE_AREA', session.isSupporter)?.text ?? '';
    return withBridge(session, `${lead}\n${websiteUrl()}`, updates);
  }
  const full = questionUrl(slug, questionId);

  if (!q) {
    const lead = getPhrase('ADVICE_UNAVAILABLE', session.isSupporter)?.text ?? '';
    return withBridge(session, `${lead}\n${full}`, updates);
  }

  const short = session.isSupporter ? q.shortAnswerSupporter : q.shortAnswer;
  let body = `${short}\n\n${getPhrase('ADVICE_READ_FULL', session.isSupporter)?.text ?? ''}\n${full}`;
  if (q.findHelp.cat) {
    body += `\n\n${getPhrase('ADVICE_FIND_HELP', session.isSupporter)?.text ?? ''}\n${findHelpUrl(slug, q.findHelp.cat, q.findHelp.subcat)}`;
  }
  if (q.councilBox) body += councilContacts(session);
  if (!session.adviceBoundaryShown) {
    body += `\n\n${getPhrase('ADVICE_BOUNDARY', session.isSupporter)?.text ?? ''}`;
    updates.adviceBoundaryShown = true;
  }
  return withBridge(session, body, updates);
}

type CouncilContact = {
  name: string; phone: string; website: string;
  phoneOption?: string; phoneHours?: string; phoneOOH?: string; phoneOOHNote?: string; phoneNote?: string;
};

/**
 * The area's Housing Options contact, as the housing route shows it, for the
 * questions the website shows its council box with ("Is there anywhere I can
 * sleep tonight?" among them), so someone told to ring the council has the
 * number in front of them (technical lead's review of #114, 6 December 2026).
 */
function councilContacts(session: SessionState): string {
  const la = session.localAuthority?.toLowerCase().replace(/\s+/g, '') || '';
  const c = (endpointsData as unknown as Record<string, { housingOptions?: CouncilContact }>)[la]?.housingOptions;
  if (!c) return '';
  const main = [c.phone, c.phoneOption].filter(Boolean).join(', ');
  const lines = [c.name, c.phoneHours ? `${main} (${c.phoneHours})` : main];
  if (c.phoneNote) lines.push(c.phoneNote);
  if (c.phoneOOH) lines.push(`Out of hours: ${c.phoneOOH}${c.phoneOOHNote ? ` (${c.phoneOOHNote})` : ''}`);
  lines.push(c.website);
  const heading = session.isSupporter ? "THE COUNCIL'S HOUSING OPTIONS TEAM" : "YOUR COUNCIL'S HOUSING OPTIONS TEAM";
  return `\n\n${heading}\n${lines.join('\n')}`;
}

// ----------------------------------------------------------------------------
// A situation question carried into the services route, once confirmed
// ----------------------------------------------------------------------------

/**
 * Each situation question, how it is named when the person is asked, and the
 * profile answer a "yes" gives. Reading a question is not saying it applies, so
 * the assistant asks once and uses only a "yes" (Managing Director, 1 December
 * 2026; the VA acts only on what the person confirms, 27 November 2026).
 */
// LGBTQ+ is not asked here either: this question comes before the need is
// chosen, so it can't follow the data protection notes pathway by pathway; each
// pathway's own question asks it where those notes allow (technical lead's
// review of #114, 6 December 2026).
// Leaving prison is not asked here: leaving prison is not the same as a
// conviction (people on remand leave without one), and leaving-prison services
// match on the assistant's own leaving-prison answer, never on a criminal-records
// declaration (decisions log, 62). The housing question still offers "Leaving
// prison with nowhere to go", and the conviction question is asked where its
// pathway asks it, as for anyone else (Managing Director, 6 December 2026, from
// the technical lead's review of #109).
const SITUATIONS: Record<string, { named: string; answer: Partial<SessionState>; asked?: string }> = {
  'situations.care_leaver': { named: 'people who have been in care', answer: { careExperience: 'YES' } },
  'situations.armed_forces': { named: 'people who have served in the armed forces', answer: { servedInArmedForces: true } },
  'situations.parents': { named: 'parents', answer: { hasChildren: true }, asked: 'children' },
};

/** After "who is this for?", the confirming question, if the person came from a situation question. */
export function adviceSituationConfirm(session: SessionState): RoutingResult | null {
  const situation = session.adviceSituation ? SITUATIONS[session.adviceSituation] : null;
  if (!situation) return null;
  const p = getPhrase('ADVICE_SITUATION_CONFIRM', session.isSupporter);
  return {
    text: (p?.text ?? '').replace('{situation}', situation.named),
    options: p?.options,
    stateUpdates: { currentGate: 'ADVICE_SITUATION_CONFIRM' },
    sessionEnded: false,
  };
}

/** The answer to the confirming question: a "yes" becomes their profile answer; anything else assumes nothing. */
export function adviceSituationAnswer(session: SessionState, choice: number | null): Partial<SessionState> | null {
  const situation = session.adviceSituation ? SITUATIONS[session.adviceSituation] : null;
  if (!situation || !choice || choice < 1 || choice > 3) return null;
  const updates: Partial<SessionState> = { adviceSituation: null };
  if (choice === 1) {
    Object.assign(updates, situation.answer);
    if (situation.asked) updates.profileAsked = [...new Set([...(session.profileAsked ?? []), situation.asked])];
  }
  return updates;
}

/** "Connect me to support services": the first-screen option to go straight to, if any. */
export function pendingFirstOption(session: SessionState): FirstOptionId | null {
  const topic = TOPICS.find(t => t.id === session.adviceTopic);
  return topic?.firstOption && topic.firstOption !== 'safety' ? topic.firstOption : null;
}

// ----------------------------------------------------------------------------
// Results screens link back to advice
// ----------------------------------------------------------------------------

const BY_CHOICE: Record<string, Record<string, string>> = {
  everyday: {
    'A hot meal': 'everyday.food',
    'Food to take home': 'everyday.food',
    'Clothes': 'everyday.clothes_toiletries',
    'Toiletries or period products': 'everyday.clothes_toiletries',
  },
  'money-work': {
    'Debt': 'money.bills_debt',
    'Benefits': 'money.benefits',
    'Bills and energy': 'money.bills_debt',
    'Grants': 'money.emergency',
  },
  health: {
    'Mental health': 'health.mental_health',
    'Physical health': 'health.doctor',
    'Drugs or alcohol': 'health.drink_drugs_gambling',
    'Gambling': 'health.drink_drugs_gambling',
  },
};

function housingQuestionFor(session: SessionState): string {
  switch (session.preventionReason) {
    case 'Rent arrears':
    case 'Mortgage arrears':
      return 'housing.rent_arrears';
    case 'Eviction notice':
      return 'housing.notice';
    case 'Family/friends notice':
      return 'housing.asked_to_leave';
  }
  switch (session.housingSituation) {
    case 'KEEP_STEADY': return 'housing.worried_losing_home';
    case 'LEAVING_PRISON': return 'situations.leaving_prison';
    case 'NOWHERE_TONIGHT': return 'urgent.sleep_tonight';
    default: return 'housing.ask_council';
  }
}

/**
 * The questions a results screen links to: the one matching the need, then, on
 * the full route only, any situation an answer already marks (care, armed
 * forces, LGBTQ+, children). The quicker route assumes "no" to those questions,
 * so it adds nothing. Never a Safety question (decision 3).
 */
export function adviceLinkIds(session: SessionState): string[] {
  if (session.v4Option === 'safety' || session.safeguardingTriggered) return [];
  const ids: string[] = [];
  const option = session.v4Option;
  if (option === 'housing' || session.supportNeed === 'Emergency Housing') {
    ids.push(housingQuestionFor(session));
  } else if (option === 'immigration') {
    ids.push('immigration.not_british');
  } else if (option === 'not-sure') {
    ids.push('start.not_sure');
  } else if (option && session.v4Choice && BY_CHOICE[option]?.[session.v4Choice]) {
    ids.push(BY_CHOICE[option][session.v4Choice]);
  }

  if (session.routeType === 'FULL') {
    const care = session.inCare === true
      || session.careExperience === 'IN_CARE_NOW' || session.careExperience === 'LEFT_CARE' || session.careExperience === 'YES';
    if (care) ids.push('situations.care_leaver');
    if (session.servedInArmedForces === true) ids.push('situations.armed_forces');
    if (session.lgbtq === true) ids.push('situations.lgbtq');
    if (session.hasChildren === true) ids.push('situations.parents');
  }
  return Array.from(new Set(ids)).filter(id => !id.startsWith('safety.'));
}

/** The "Read more about this" lines for a results screen, or an empty string. */
export function readMoreBlock(session: SessionState): string {
  const slug = areaSlug(session.localAuthority);
  const ids = adviceLinkIds(session);
  if (!slug || ids.length === 0) return '';
  const lead = getPhrase('ADVICE_READ_MORE', session.isSupporter)?.text ?? 'Read more about this:';
  return `${lead}\n${ids.map(id => questionUrl(slug, id)).join('\n')}`;
}
