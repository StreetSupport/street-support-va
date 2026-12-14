// Search for an organisation by name (Managing Director, 14 December 2026).
//
// Reads published organisations from ServiceProviders by name, and gives each a
// card with its telephone and a link to its page on Street Support. What the
// person types is used only for this lookup: it is never sent to the AI, never
// logged, and never kept in the conversation's state.

import { DB_NAME, getClient } from './platformServices';
import { FailureMemory, LiveReadTimeout, withTimeout } from './platformMapping';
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

const failures = new FailureMemory();

/**
 * Up to six organisations, an exact name first and then the shortest names, so
 * the closest matches are never lost among longer ones. "more" says there were
 * others. Behind the same switch as the assistant's other live reads.
 */
export async function searchOrganisations(term: string): Promise<OrganisationSearch> {
  if (!isLiveReadEnabled() || failures.recentlyFailed()) return { status: 'unavailable' };
  try {
    const client = await withTimeout(getClient());
    const docs = await withTimeout(
      client
        .db(DB_NAME)
        .collection('ServiceProviders')
        .aggregate(
          [
            { $match: { IsPublished: true, Name: { $type: 'string', $regex: namePattern(term) } } },
            {
              $addFields: {
                exact: { $eq: [{ $toLower: { $trim: { input: '$Name' } } }, term.toLowerCase()] },
                nameLength: { $strLenCP: '$Name' },
              },
            },
            { $sort: { exact: -1, nameLength: 1, Name: 1 } },
            { $limit: ORGANISATION_SEARCH_LIMIT + 1 },
            { $project: { _id: 0, Key: 1, Name: 1, Telephone: 1 } },
          ],
          { maxTimeMS: 3000 },
        )
        .toArray(),
    );
    failures.clear();
    const found: FoundOrganisation[] = docs
      .map(d => ({
        key: String(d.Key ?? ''),
        name: String(d.Name ?? '').trim(),
        telephone: typeof d.Telephone === 'string' && d.Telephone.trim() ? d.Telephone.trim() : null,
      }))
      .filter(o => o.key && o.name);
    return {
      status: 'ready',
      found: found.slice(0, ORGANISATION_SEARCH_LIMIT),
      more: found.length > ORGANISATION_SEARCH_LIMIT,
    };
  } catch (error) {
    failures.recordFailure();
    // Never the error's message: a database error can repeat the search
    // pattern, which is what the person typed.
    console.error('[VA] Organisation search unavailable:', error instanceof LiveReadTimeout ? 'timeout' : 'error');
    return { status: 'unavailable' };
  }
}
