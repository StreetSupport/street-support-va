// The website's advice, read live: one copy of the advice (Managing Director,
// 1 December 2026; Service Matching and Questions Design Note, section 17).
//
// The website publishes its reviewed advice answers at /api/advice. The
// assistant reads them on its server, the same way it reads services: the
// chat route loads them before the state machine runs, and the state machine
// reads them from here. The assistant keeps no advice texts of its own.
//
// - A read waits at most 2.5 seconds.
// - A good read is used for 10 minutes, the same as the website's own cache.
// - If the website can't be reached, the last good read from the past 24
//   hours is used. It is the same reviewed copy, held in memory.
// - Otherwise the advice is unavailable: the assistant says so, gives the link
//   for later and offers to connect the person to support.
// - A successful read always replaces the held copy, and a restart drops it.
//
// Links to the website never depend on a read: a question's address is built
// from its id.

import { AsyncLocalStorage } from 'node:async_hooks';
import { FailureMemory, withTimeout } from './platformMapping';

export const ADVICE_TIMEOUT_MS = 2_500;
export const ADVICE_FRESH_MS = 10 * 60_000;
export const ADVICE_HELD_MS = 24 * 60 * 60_000;

/** The public website, for links shown to the person. */
export const WEBSITE_URL = 'https://streetsupport.net';

/**
 * The website the assistant reads advice from and links to. VA_WEBSITE_URL is
 * set on staging only, to the website's v4-copy preview, so that before the
 * switch staging reads the new advice and its links open pages that exist
 * there. Unset, as on the live assistant, it is streetsupport.net (Managing
 * Director, 6 December 2026, from the technical lead's review of #109).
 */
export function websiteUrl(): string {
  return (process.env.VA_WEBSITE_URL || WEBSITE_URL).replace(/\/+$/, '');
}

/** Where the assistant reads the advice from. */
export function adviceSourceUrl(): string {
  return websiteUrl();
}

/** The fields of a website advice question the assistant uses. */
export interface WebsiteAdviceQuestion {
  id: string;
  order: number;
  topic: string;
  title: string;
  shortAnswer: string;
  shortAnswerSupporter: string;
  findHelp: { cat: string | null; subcat: string | null; linkText: string };
  // The website shows the council's housing contacts with this question.
  councilBox: boolean;
}

export interface AdviceFeed {
  questions: WebsiteAdviceQuestion[];
  localQuestions: WebsiteAdviceQuestion[];
}

export type AdviceRead =
  | { status: 'ready'; source: 'website' | 'held'; feed: AdviceFeed }
  | { status: 'unavailable' };

// The seven West Midlands councils the assistant serves, as the website names
// their areas.
const AREA_SLUGS: Record<string, string> = {
  Birmingham: 'birmingham',
  Coventry: 'coventry',
  Dudley: 'dudley',
  Sandwell: 'sandwell',
  Solihull: 'solihull',
  Walsall: 'walsall',
  Wolverhampton: 'wolverhampton',
};

/** The website's area for a council the assistant serves, or null. */
export function areaSlug(localAuthority: string | null | undefined): string | null {
  return localAuthority ? AREA_SLUGS[localAuthority] ?? null : null;
}

/** The link to one question on the area's advice pages. */
export function questionUrl(slug: string, questionId: string): string {
  if (questionId.startsWith('local.')) return `${websiteUrl()}/${slug}/advice#${questionId}`;
  const topic = questionId.split('.')[0];
  return `${websiteUrl()}/${slug}/advice/${topic}#${questionId}`;
}

/** The link to the area's advice pages. */
export function adviceHomeUrl(slug: string): string {
  return `${websiteUrl()}/${slug}/advice`;
}

function pick(raw: unknown): WebsiteAdviceQuestion | null {
  const q = raw as Partial<WebsiteAdviceQuestion> | null;
  if (!q || typeof q.id !== 'string' || typeof q.title !== 'string' || typeof q.shortAnswer !== 'string') return null;
  return {
    id: q.id,
    order: typeof q.order === 'number' ? q.order : 0,
    topic: typeof q.topic === 'string' ? q.topic : q.id.split('.')[0],
    title: q.title,
    shortAnswer: q.shortAnswer,
    shortAnswerSupporter: typeof q.shortAnswerSupporter === 'string' ? q.shortAnswerSupporter : q.shortAnswer,
    findHelp: {
      cat: q.findHelp?.cat ?? null,
      subcat: q.findHelp?.subcat ?? null,
      linkText: q.findHelp?.linkText ?? '',
    },
    councilBox: q.councilBox === true,
  };
}

/** Reads the website's answer into the fields used here. Null if it isn't the advice. */
export function parseAdviceFeed(body: unknown): AdviceFeed | null {
  const b = body as { questions?: unknown[]; localQuestions?: unknown[] } | null;
  if (!b || !Array.isArray(b.questions)) return null;
  const questions = b.questions.map(pick).filter((q): q is WebsiteAdviceQuestion => !!q);
  if (questions.length === 0) return null;
  const localQuestions = Array.isArray(b.localQuestions)
    ? b.localQuestions.map(pick).filter((q): q is WebsiteAdviceQuestion => !!q)
    : [];
  return { questions, localQuestions };
}

type Fetcher = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

const held = new Map<string, { at: number; feed: AdviceFeed }>();
const failures = new Map<string, FailureMemory>();

function failureMemory(slug: string): FailureMemory {
  let m = failures.get(slug);
  if (!m) failures.set(slug, (m = new FailureMemory()));
  return m;
}

/** Drops every held read. For tests, and the same as a restart. */
export function clearHeldAdvice(): void {
  held.clear();
  failures.clear();
}

/**
 * The advice for an area. Never throws: a failed or slow read gives the held
 * copy if there is one from the past 24 hours, and otherwise 'unavailable'.
 */
export async function loadAdvice(slug: string, fetcher: Fetcher = fetch, now: number = Date.now()): Promise<AdviceRead> {
  const last = held.get(slug);
  if (last && now - last.at < ADVICE_FRESH_MS) return { status: 'ready', source: 'website', feed: last.feed };

  const fallback = (): AdviceRead =>
    last && now - last.at < ADVICE_HELD_MS ? { status: 'ready', source: 'held', feed: last.feed } : { status: 'unavailable' };

  // After a failure, later turns for that area don't wait on the website again
  // for a minute, as for live service reads.
  const memory = failureMemory(slug);
  if (memory.recentlyFailed(now)) return fallback();

  try {
    // One 2.5 second limit for the whole read: the answer and its body.
    const body = await withTimeout((async () => {
      const res = await fetcher(`${adviceSourceUrl()}/api/advice?location=${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error('Advice read failed');
      return res.json();
    })(), ADVICE_TIMEOUT_MS);
    const feed = parseAdviceFeed(body);
    if (!feed) throw new Error('Advice read was not the advice');
    held.set(slug, { at: now, feed });
    memory.clear();
    return { status: 'ready', source: 'website', feed };
  } catch {
    memory.recordFailure(now);
    console.log('[VA] Advice read failed:', JSON.stringify({ area: slug, held: !!last && now - last.at < ADVICE_HELD_MS }));
    return fallback();
  }
}

// ----------------------------------------------------------------------------
// One request's advice, for the state machine (as servicePool.ts)
// ----------------------------------------------------------------------------

const storage = new AsyncLocalStorage<AdviceRead | null>();

export function runWithAdvice<T>(read: AdviceRead | null, fn: () => T): T {
  return storage.run(read, fn);
}

export function getAdvice(): AdviceRead | null {
  return storage.getStore() ?? null;
}

/** One question from this request's read, national or the area's own. */
export function adviceQuestion(id: string): WebsiteAdviceQuestion | null {
  const read = getAdvice();
  if (!read || read.status !== 'ready') return null;
  return read.feed.questions.find(q => q.id === id) ?? read.feed.localQuestions.find(q => q.id === id) ?? null;
}
