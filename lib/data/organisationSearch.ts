// Search for an organisation by name (Managing Director, 14 December 2026).
//
// Reads every published organisation's key, name, telephone and areas from
// ServiceProviders, with nothing typed in the query, keeps them for the cache
// time like the other live reads, and matches the name in code. So what the
// person types never leaves the assistant: it is not sent to the AI or the
// database, not logged, and not kept in the conversation's state (technical
// lead's review of #145, 14 December 2026).

import { DB_NAME, getClient } from './platformServices';
import { FailureMemory, LiveReadTimeout, TtlCache, withTimeout } from './platformMapping';
import { isLiveReadEnabled } from './servicePool';
import { websiteUrl } from './websiteAdvice';

export const ORGANISATION_SEARCH_LIMIT = 6;
const MAX_QUERY_LENGTH = 80;

export interface FoundOrganisation {
  key: string;
  name: string;
  telephone: string | null;
}

export type OrganisationSearch =
  | { status: 'ready'; found: FoundOrganisation[]; more?: boolean }
  | { status: 'unavailable' };

const STOP_WORDS = new Set(['the', 'and', 'of']);
const APOSTROPHES = /['\u2018\u2019]/g;

/**
 * The words searched for: apostrophes taken out, punctuation dropped, "the",
 * "and" and "of" left out, and single letters left out where there is a longer
 * word, so "Salvation Army - Oldbury" and "St Basil's" both search sensibly.
 */
export function searchWords(typed: string): string[] {
  const words = typed
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase()
    .replace(APOSTROPHES, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(w => w && !STOP_WORDS.has(w));
  const longer = words.filter(w => w.length > 1);
  return (longer.length ? longer : words).slice(0, 8);
}

/** The typed name, trimmed and capped, or null where there is nothing to search for. */
export function searchTerm(typed: string): string | null {
  const t = typed.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH);
  const words = searchWords(t);
  return t.length >= 2 && words.join('').length >= 2 ? t : null;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A pattern matching every word in any order, ignoring case and apostrophes,
 * so "womens aid" finds "Women's Aid" and "st basil's" finds "St Basils".
 */
export function namePattern(term: string): RegExp {
  const parts = searchWords(term).map(
    w => `(?=.*${Array.from(w).map(escapeRegex).join("['\u2018\u2019]?")})`,
  );
  return new RegExp(`^${parts.join('')}`, 'i');
}

/** The organisation's page on Street Support. */
export function organisationPageUrl(key: string): string {
  return `${websiteUrl()}/find-help/organisation/${encodeURIComponent(key)}`;
}

/** Where to search on the website, when the assistant can't or there are more. */
export function organisationsPageUrl(): string {
  return `${websiteUrl()}/find-help/organisations`;
}

interface PublishedOrganisation extends FoundOrganisation {
  areas: string[];
}

/**
 * The closest names first: an exact name, then those in the person's own area,
 * then the shortest. Up to six, and whether there were more (technical lead's
 * review of #145: in Sandwell, "salvation army" now finds Oldbury first).
 */
export function matchOrganisations(
  all: PublishedOrganisation[],
  term: string,
  areaSlug: string | null = null,
): { found: FoundOrganisation[]; more: boolean } {
  const pattern = namePattern(term);
  const exactName = term.replace(/\s+/g, ' ').trim().toLowerCase();
  const matched = all
    .filter(o => pattern.test(o.name))
    .map(o => ({
      o,
      exact: o.name.toLowerCase() === exactName ? 1 : 0,
      local: areaSlug && o.areas.includes(areaSlug) ? 1 : 0,
    }))
    .sort((a, b) => b.exact - a.exact || b.local - a.local || a.o.name.length - b.o.name.length || a.o.name.localeCompare(b.o.name));
  const found = matched.slice(0, ORGANISATION_SEARCH_LIMIT).map(({ o }) => ({ key: o.key, name: o.name, telephone: o.telephone }));
  return { found, more: matched.length > ORGANISATION_SEARCH_LIMIT };
}

const cache = new TtlCache<PublishedOrganisation[]>();
const failures = new FailureMemory();

async function readPublished(): Promise<PublishedOrganisation[]> {
  const client = await getClient();
  const docs = await client
    .db(DB_NAME)
    .collection('ServiceProviders')
    .find(
      { IsPublished: true, Name: { $type: 'string' } },
      { projection: { _id: 0, Key: 1, Name: 1, Telephone: 1, AssociatedLocationIds: 1 }, maxTimeMS: 3000 },
    )
    .toArray();
  return docs
    .map(d => ({
      key: String(d.Key ?? ''),
      name: String(d.Name ?? '').trim(),
      telephone: typeof d.Telephone === 'string' && d.Telephone.trim() ? d.Telephone.trim() : null,
      areas: Array.isArray(d.AssociatedLocationIds) ? d.AssociatedLocationIds.filter((a): a is string => typeof a === 'string') : [],
    }))
    .filter(o => o.key && o.name);
}

/** Behind the same switch as the assistant's other live reads. */
export async function searchOrganisations(term: string, areaSlug: string | null = null): Promise<OrganisationSearch> {
  if (!isLiveReadEnabled()) return { status: 'unavailable' };
  let all = cache.get('published');
  if (!all) {
    if (failures.recentlyFailed()) return { status: 'unavailable' };
    try {
      all = await withTimeout(readPublished());
      failures.clear();
      cache.set('published', all);
    } catch (error) {
      failures.recordFailure();
      console.error('[VA] Organisation search unavailable:', error instanceof LiveReadTimeout ? 'timeout' : 'error');
      return { status: 'unavailable' };
    }
  }
  return { status: 'ready', ...matchOrganisations(all, term, areaSlug) };
}
