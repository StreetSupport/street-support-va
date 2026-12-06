// Street Support VA v7.1.3 Service Matcher
// UPDATES:
// - Local service matching for ALL needs (not just housing)
// - Profile-based filtering for relevant categories
// - Location-only filtering for food/items/comms/services
// - Database-driven service lookup by category

import servicesData from './data/wmca_services_v7.json';
import { partsFor, V4_SUBCATEGORIES, type CategoryPart, type FirstOptionId } from './data/v4Categories';
import orgsData from './data/wmca_organizations_v7.json';
import endpointsData from './data/housing-pathway-endpoints.json';
import type { MatchedService, DefaultOrg, UserProfile } from './types';
import { getServicePool, runWithServicePool } from './data/servicePool';
import { isEthnicityEnabled } from './ethnicitySwitch';

// ============================================================
// TYPES
// ============================================================

interface Service {
  service_id: string;
  organization_id: string;
  local_authority: string;
  name: string;
  description: string;
  category: {
    parent: string;
    sub: string;
  };
  access: {
    appointment_only: boolean;
    telephone_service: boolean;
  };
  location: {
    latitude: number | null;
    longitude: number | null;
    has_location: boolean;
  };
  client_groups: string[];
}

interface Organization {
  organization_id: string;
  name: string;
  verified: boolean;
  contact: {
    email: string | null;
    phone: string | null;
    website: string | null;
    quality: string;
  };
  areas_served: string[];
}

interface NavigatorOrg {
  name: string;
  description: string;
  ageMin: number | null;
  ageMax: number | null;
  phone?: string;
  website?: string;
  email?: string;
  availabilityNote?: string;
  _canonicalNote?: string;
  isDropIn?: boolean;
}

interface DVOrg {
  name: string;
  description?: string;
  phone?: string;
  phone_24hr?: string;
  phone_office?: string;
  hours?: string;
  oohNote?: string;
  website?: string;
}

interface ImmigrationOrg {
  name: string;
  description: string;
  phone: string;
  hours?: string;
  email?: string;
  website: string;
}

interface HousingContact {
  name: string;
  phone: string;
  phoneOOH?: string;
  phoneOOHNote?: string;
  phoneHours?: string;
  phoneOption?: string;
  website: string;
}

interface LAEndpointData {
  name: string;
  housingOptions: HousingContact;
  childrenServices: HousingContact;
  navigatorOrgs: NavigatorOrg[];
  dvOrgs: Record<string, DVOrg>;
  immigrationOrgs: ImmigrationOrg[];
  _navigatorGap?: string;
  _immigrationGap?: string;
}

interface WMCAServicesData { services: Service[]; }
interface WMCAOrganizationsData { organizations: Organization[]; }

// ============================================================
// CATEGORY MAPPINGS
// ============================================================

// Map B5 support needs to database category.parent values
const needToCategoryMap: Record<string, string[]> = {
  'Emergency Housing': ['accom'],
  'Food': ['foodbank'],
  'Work': ['employment', 'support'],
  'Health': ['medical', 'support'],
  'Advice': ['support'],
  'Drop In': ['dropin'],
  'Financial': ['financial', 'support'],
  'Items': ['items'],
  'Services': ['services'],
  'Comms': ['communications'],
  'Training': ['training'],
  'Activities': ['activities']
};

// Map advice subcategories to database category.sub values
const adviceSubcategoryMap: Record<string, string[]> = {
  'Advice:Benefits': ['benefits'],
  'Advice:Debt': ['debt-financial-problems', 'money-management'],
  'Advice:Employment': ['employment'],
  'Advice:Immigration': ['immigration', 'asylum', 'refugees'],
  'Advice:Health': ['health', 'mental-health'],
  'Advice:Legal': ['legal'],
  'Advice:General': ['general'],
};

// Per-parent subcategory constraints for needs that span multiple parents.
// When a need maps to e.g. ['medical', 'support'], all 'medical' services pass
// but 'support' services are restricted to the listed subcategories.
const needSubcategoryConstraints: Record<string, Record<string, string[]>> = {
  'Health': { 'support': ['mental-health'] },
  'Work': { 'support': ['employment'] },
  'Financial': { 'support': ['debt-financial-problems', 'money-management'] },
};

// Needs where profile (gender, age, LGBTQ+, etc.) should affect filtering
const profileRelevantNeeds = ['Health', 'Work', 'Financial', 'Training', 'Activities', 'Drop In'];

// Needs where we just match on location (profile doesn't matter)
const locationOnlyNeeds = ['Food', 'Items', 'Services', 'Comms'];

// Client group keywords for matching
const clientGroupKeywords = {
  lgbtq: ['LGBT+', 'Gay', 'Lesbian', 'Bisexual', 'Transgender', 'LGBTQ'],
  youth: ['Young People', 'Youth', '16-25', 'Young Adults'],
  families: ['Families', 'Children', 'Parents'],
  elderly: ['Older people', 'Elderly', 'Over 50'],
  mentalHealth: ['Mental Health', 'Mental health'],
  roughSleepers: ['Rough sleepers', 'Homeless'],
  refugees: ['Refugees', 'Asylum seekers', 'Migrants'],
  exOffenders: ['Ex-Offenders', 'Ex-offenders', 'Offenders']
};

// ============================================================
// DEFAULT ORGANIZATIONS BY LOCAL AUTHORITY (from housing-pathway-endpoints.json)
// ============================================================

const defaultOrgsByLA: Record<string, DefaultOrg[]> = Object.fromEntries(
  Object.entries(endpointsData)
    .filter(([key]) => key !== '_metadata')
    .map(([la, data]) => {
      const entry = data as { housingOptions: { name: string; phone: string; phoneOOH?: string; website: string } };
      const orgs: DefaultOrg[] = [
        {
          name: entry.housingOptions.name,
          phone: entry.housingOptions.phone,
          phoneOOH: entry.housingOptions.phoneOOH || null,
          website: entry.housingOptions.website,
          description: "Council housing team, if homeless or at risk",
          isCouncil: true
        }
      ];
      return [la, orgs];
    })
);

// ============================================================
// SPECIALIST ORGANISATIONS
// ============================================================

const lgbtqOrgs: DefaultOrg[] = [
  {
    name: "akt (Albert Kennedy Trust)",
    phone: "0161 228 3308",
    website: "https://www.akt.org.uk",
    description: "Support for LGBTQ+ young people aged 16-25 facing homelessness"
  },
  {
    name: "Stonewall Housing",
    phone: "020 7359 5767",
    website: "https://stonewallhousing.org",
    description: "LGBTQ+ housing advice and support"
  }
];

const immigrationOrgs: DefaultOrg[] = [
  {
    name: "Migrant Help",
    phone: "0808 8010 503",
    website: "https://www.migranthelpuk.org",
    description: "Support for asylum seekers and refugees"
  },
  {
    name: "Project 17",
    phone: null,
    website: "https://www.project17.org.uk",
    description: "For families with children who have no recourse to public funds"
  }
];

const youthOrgs: DefaultOrg[] = [
  {
    name: "Centrepoint",
    phone: "0808 800 0661",
    website: "https://centrepoint.org.uk",
    description: "Support for young people aged 16-25 facing homelessness"
  }
  // Nightstop UK removed 22 October 2026 (Managing Director): in the WMCA it is reached through St Basils,
  // not directly, so it is not a national route a young person can use on their own.
];

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export function normalizeLA(la: string | null): string {
  if (!la) return '';
  return la.toLowerCase().replace(/\s+/g, '').replace('cityof', '');
}

function getEndpointData(localAuthority: string | null): LAEndpointData | null {
  if (!localAuthority) return null;
  const la = normalizeLA(localAuthority);
  return (endpointsData as unknown as Record<string, LAEndpointData>)[la] || null;
}

function ageCategoryToNumber(ageCategory: string | null): number | null {
  if (!ageCategory) return null;
  const match = ageCategory.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function getOrgContact(orgId: string): Organization['contact'] | null {
  const orgs = (orgsData as WMCAOrganizationsData).organizations;
  const org = orgs.find(o => o.organization_id === orgId);
  return org?.contact || null;
}

function getOrgName(orgId: string): string | null {
  const orgs = (orgsData as WMCAOrganizationsData).organizations;
  const org = orgs.find(o => o.organization_id === orgId);
  return org?.name || null;
}

// Whole words only. "women" does not contain the word "men", and "female"
// does not contain the word "male". Substring matching treated every woman as
// a man, and every "Female only" service as men-only as well as women-only.
// Wording counts only when the description opens with it, as in
// "Male only accommodation". A phrase later on ("plus a women only session",
// "we are not a women only service") does not restrict the whole service, and
// nor does an opening about part of a service ("Women only sessions on
// Tuesdays"). Whether description wording should count at all, or only the
// structured labels, is for the technical lead to confirm.
const PART_OF_A_SERVICE = String.raw`(?![\s-]+(sessions?|groups?|days?|evenings?|nights?|class(es)?|times?|slots?|hours?|drop[\s-]?ins?)\b)`;
const WOMEN_ONLY_OPENING = new RegExp(String.raw`^\W*(women|female)[\s-]+only\b` + PART_OF_A_SERVICE, 'i');
const MEN_ONLY_OPENING = new RegExp(String.raw`^\W*(men|male)[\s-]+only\b` + PART_OF_A_SERVICE, 'i');

/**
 * A listing carrying both the "Female only" and "Male only" labels contradicts
 * itself. The filter does not guess: it hides it from no one (interim, for the
 * technical lead to confirm). This function lets the contradiction be found
 * and corrected at source.
 */
export function hasConflictingGenderLabels(service: Service): boolean {
  const groups = (service.client_groups || []).map(g => g.trim().toLowerCase());
  return groups.includes('female only') && groups.includes('male only');
}

/**
 * Work out whether a service is restricted to women or to men.
 *
 * Restriction must be explicit, not implied (Service Matching Contract). A
 * service is restricted only when:
 * - its client groups carry the platform's "Female only" or "Male only" label; or
 * - its description opens with "women only", "female only", "men only" or
 *   "male only".
 * A name is not a restriction: a women's organisation may run services for
 * men. Nor is mentioning mothers, pregnancy, maternity, fathers or FGM.
 * Wrongly showing a service costs a person a click; wrongly hiding one can
 * cost them help.
 */
export function serviceGenderRestriction(service: Service): 'WOMEN' | 'MEN' | null {
  const groups = (service.client_groups || []).map(g => g.trim().toLowerCase());
  const description = service.description || '';

  const women = groups.includes('female only') || WOMEN_ONLY_OPENING.test(description);
  const men = groups.includes('male only') || MEN_ONLY_OPENING.test(description);

  if (women && !men) return 'WOMEN';
  if (men && !women) return 'MEN';
  return null;
}

/**
 * Check if service matches gender filter.
 * Only an exact "Male" or "Female" answer excludes anything. Every other
 * answer (non-binary or other, prefer not to say, trans female, trans male)
 * excludes nothing, so an uncertain or declined answer widens the results.
 * The handling of the trans answers is an interim placeholder, the least
 * exclusionary option, pending the service matching review. It is not a
 * policy decision.
 */
function matchesGender(service: Service, gender: string | null): boolean {
  if (!gender) return true;

  const answer = gender.trim().toLowerCase();
  const restriction = serviceGenderRestriction(service);

  if (restriction === 'WOMEN' && answer === 'male') return false;
  if (restriction === 'MEN' && answer === 'female') return false;

  return true;
}

/**
 * Check if service matches age filter
 */
function matchesAge(clientGroups: string[], ageCategory: string | null): boolean {
  if (!ageCategory) return true;
  
  const isYouthService = clientGroups.some(g => 
    clientGroupKeywords.youth.some(k => g.includes(k))
  );
  const isElderlyService = clientGroups.some(g => 
    clientGroupKeywords.elderly.some(k => g.includes(k))
  );
  
  // Youth services: only show to young people
  if (isYouthService) {
    return ['16-17', '18-24', '18-20', '21-24'].includes(ageCategory);
  }
  
  // Elderly services: only show to older people
  if (isElderlyService) {
    return ageCategory === '25+' || ageCategory === '50+';
  }
  
  return true;
}

// The C3Q6 answers, as stored, that lift services for ethnic minority communities.
// Any answer except White British lifts (Managing Director, 9 November 2026).
const ETHNIC_MINORITY_ANSWERS = ['White Other', 'Asian', 'Black', 'Mixed', 'Other'];

/**
 * Calculate match score for a service based on profile
 */
function calculateMatchScore(service: Service, profile: UserProfile): number {
  let score = 50; // Base score for category match
  
  const groups = service.client_groups || [];
  const desc = service.description.toLowerCase();
  // V4 population tags (plain keys, v4Categories.ts) lift as the old labels do.
  // The age and gender filters never read them, so a tag hides nothing.
  const tagged = (...keys: string[]): boolean => keys.some(k => groups.includes(k));
  
  // LGBTQ+ match - boost services targeting LGBTQ+ users
  if (profile.lgbtq && (groups.some(g => 
    clientGroupKeywords.lgbtq.some(k => g.includes(k))
  ) || tagged('lgbtq'))) {
    score += 20;
  }
  
  // Youth match - boost youth-focused services for young users
  if (['16-17', '18-24', '18-20', '21-24'].includes(profile.ageCategory || '') && 
      (groups.some(g => clientGroupKeywords.youth.some(k => g.includes(k))) || tagged('young-people'))) {
    score += 15;
  }
  
  // Family match - boost family services when user has children
  if (profile.hasChildren && (groups.some(g => 
    clientGroupKeywords.families.some(k => g.includes(k))
  ) || tagged('families'))) {
    score += 15;
  }
  
  // Ex-offender match - boost services that support people with convictions
  if (profile.criminalConvictions === 'Yes') {
    if (groups.some(g => clientGroupKeywords.exOffenders.some(k => g.toLowerCase().includes(k.toLowerCase()))) || tagged('people-with-criminal-records')) {
      score += 20;
    }
    // Also check description for relevant terms
    if (desc.includes('ex-offender') || desc.includes('criminal record') || desc.includes('conviction')) {
      score += 10;
    }
  }
  
  // NRPF match - boost services that support people with no recourse to public funds
  if (profile.publicFunds === 'No' || profile.publicFunds === 'No, I have no recourse to public funds') {
    if (groups.some(g => clientGroupKeywords.refugees.some(k => g.includes(k))) || tagged('refugees', 'asylum-seekers', 'migrants')) {
      score += 20;
    }
    // Also check description for relevant terms
    if (desc.includes('nrpf') || desc.includes('no recourse') || desc.includes('asylum') || desc.includes('refugee') || desc.includes('migrant')) {
      score += 15;
    }
  }
  
  // Mental health match
  if (profile.mentalHealth && profile.mentalHealth !== 'None' && profile.mentalHealth !== 'Prefer not to say') {
    if (groups.some(g => clientGroupKeywords.mentalHealth.some(k => g.includes(k)))) {
      score += 15;
    }
  }
  
  // Veterans match - boost services designed for veterans
  if (profile.servedInArmedForces === true && tagged('veterans')) {
    score += 20;
  }

  // Dogs (Managing Director, 8 November 2026): a yes lifts services that take
  // dogs. It hides nothing, because "no dogs" is not an established hard gate.
  if (profile.hasDog === true && tagged('people-with-dogs')) {
    score += 20;
  }

  // Care experience (Managing Director, 20 November 2026): Yes, in care now or
  // left care lifts services designed for care leavers. A lift hides nothing.
  if (profile.careExperienced === true && tagged('care-leavers')) {
    score += 20;
  }

  // Gender match (Managing Director, 20 November 2026): an explicit Male or
  // Female answer lifts services designed for men or for women. A lift hides
  // nothing; the women-only and men-only filter (matchesGender) is unchanged.
  // The trans answers lift nothing for now: the Managing Director is deciding
  // them separately. Non-binary or other, and Prefer not to say, lift nothing.
  const genderAnswer = (profile.gender || '').trim();
  if (genderAnswer === 'Male' && tagged('men')) {
    score += 20;
  }
  if (genderAnswer === 'Female' && tagged('women')) {
    score += 20;
  }

  // Ethnicity match (Managing Director, 9 November 2026): any answer except
  // White British lifts services for ethnic minority communities. Prefer not
  // to say is stored as no answer and lifts nothing. Read here only, never logged.
  // Off while the ethnicity switch is off (lib/ethnicitySwitch.ts).
  if (isEthnicityEnabled() && profile.ethnicity && ETHNIC_MINORITY_ANSWERS.includes(profile.ethnicity) && tagged('ethnic-minority-communities')) {
    score += 20;
  }

  // Drop-in bonus (more accessible)
  if (!service.access.appointment_only) {
    score += 10;
  }
  
  // Telephone service bonus
  if (service.access.telephone_service) {
    score += 5;
  }
  
  return score;
}

// ============================================================
// CORE SERVICE MATCHING FUNCTIONS
// ============================================================

/**
 * Get services by category and location
 */
export function getServicesByCategory(
  localAuthority: string | null,
  categories: string[],
  subcategories?: string[],
  parentSubConstraints?: Record<string, string[]>
): Service[] {
  if (categories.length === 0) return [];

  // Live read: services near the person, by distance, as on the website.
  // No council filter; the council still decides the statutory routes.
  const pool = getServicePool();
  const livePool = pool && pool.status === 'ready' ? pool : null;
  const live = livePool !== null;
  if (!live && !localAuthority) return [];

  const la = localAuthority ? normalizeLA(localAuthority) : '';
  const services: Service[] = livePool ? livePool.services : (servicesData as WMCAServicesData).services;

  return services.filter(s => {
    const matchesLA = live || normalizeLA(s.local_authority) === la;
    const matchesCategory = categories.includes(s.category.parent);

    // Per-parent subcategory constraints take priority when provided.
    // If a parent has an entry in the constraints map, the service's sub must be listed.
    // Parents without an entry pass all subcategories through.
    let matchesSub: boolean;
    if (parentSubConstraints) {
      const allowed = parentSubConstraints[s.category.parent];
      matchesSub = !allowed || allowed.includes(s.category.sub);
    } else {
      matchesSub = !subcategories || subcategories.length === 0 || subcategories.includes(s.category.sub);
    }

    return matchesLA && matchesCategory && matchesSub;
  });
}

/**
 * Filter services based on user profile (gender, age, etc.)
 */
export function filterByProfile(services: Service[], profile: UserProfile): Service[] {
  return services.filter(s => {
    const groups = s.client_groups || [];
    
    // Gender filter - pass full service for name/description checking
    if (!matchesGender(s, profile.gender)) {
      return false;
    }
    
    // Age filter
    if (!matchesAge(groups, profile.ageCategory)) {
      return false;
    }
    
    return true;
  });
}

/**
 * Score and sort services, return top matches
 */
export function rankServices(services: Service[], profile: UserProfile, limit: number = 5): MatchedService[] {
  // Score each service
  const scored = services.map(s => ({
    service: s,
    score: calculateMatchScore(s, profile)
  }));
  
  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);
  
  // Deduplicate by organization (keep highest scoring)
  const seenOrgs = new Set<string>();
  const deduplicated = scored.filter(item => {
    if (seenOrgs.has(item.service.organization_id)) {
      return false;
    }
    seenOrgs.add(item.service.organization_id);
    return true;
  });
  
  // Take top N
  const top = deduplicated.slice(0, limit);
  
  // Convert to MatchedService format
  return top.map(item => {
    const s = item.service;
    const pool = getServicePool();
    const live = pool?.status === 'ready' ? pool : null;
    const contact = live
      ? (live.contacts[s.organization_id] ?? null)
      : getOrgContact(s.organization_id);
    const orgName = live
      ? (live.contacts[s.organization_id]?.name ?? null)
      : getOrgName(s.organization_id);
    
    return {
      name: orgName || s.name,
      description: s.description.length > 150 
        ? s.description.substring(0, 150) + '...' 
        : s.description,
      phone: contact?.phone || null,
      website: contact?.website 
        ? (contact.website.startsWith('http') ? contact.website : `https://${contact.website}`)
        : null,
      category: s.category.parent,
      appointmentOnly: s.access.appointment_only,
      matchScore: item.score,
      organizationId: s.organization_id,
      isDropIn: !s.access.appointment_only
    };
  });
}

/**
 * Main function: Get matched services for a non-housing need
 */
export function getServicesForNeed(need: string, profile: UserProfile): MatchedService[] {
  // V4: the first question in V4 terms (Decision 1). Reads V4 keys only: at the
  // switch every area moves to V4 together. Safety from harm is never matched:
  // the Safety option goes to the Safety route, and partsFor returns nothing.
  if (profile.v4Option) {
    const parts = partsFor(profile.v4Option as FirstOptionId, profile.v4Choice ?? undefined);
    if (parts.length === 0) return [];
    return rankServices(v4ServicesForParts(parts, profile), profile, 5);
  }

  const categories = needToCategoryMap[need] || [];
  if (categories.length === 0) return [];

  // Build per-parent subcategory constraints
  let parentSubConstraints: Record<string, string[]> | undefined;

  // Advice subcategory filtering (e.g. Advice:Debt → support>debt-financial-problems)
  if (profile.adviceSubcategory) {
    const subs = adviceSubcategoryMap[profile.adviceSubcategory];
    if (subs) {
      parentSubConstraints = { 'support': subs };
    }
  }

  // Need-specific constraints (e.g. Health → support restricted to mental-health)
  const needConstraints = needSubcategoryConstraints[need];
  if (needConstraints) {
    parentSubConstraints = { ...parentSubConstraints, ...needConstraints };
  }

  let services = getServicesByCategory(profile.localAuthority, categories, undefined, parentSubConstraints);
  
  // Apply profile filtering if relevant for this need
  if (profileRelevantNeeds.includes(need)) {
    services = filterByProfile(services, profile);
  }
  // For location-only needs, skip profile filtering
  
  // Rank and return top matches
  return rankServices(services, profile, 5);
}

/**
 * Services in the person's area for V4 category parts, filtered by profile.
 * Reads V4 keys only, as every V4 lookup does: at the switch every area moves
 * to V4 together.
 */
function v4ServicesForParts(parts: CategoryPart[], profile: UserProfile): Service[] {
  const v4Categories = [...new Set(parts.map(p => p.parent))];
  const v4Constraints: Record<string, string[]> = {};
  for (const p of parts) {
    if (!p.subs) continue;
    v4Constraints[p.parent] = [...(v4Constraints[p.parent] ?? []), ...p.subs];
  }
  // A parent asked for whole by one part and by subcategory in another is whole.
  for (const p of parts) if (!p.subs) delete v4Constraints[p.parent];
  return filterByProfile(
    getServicesByCategory(profile.localAuthority, v4Categories, undefined, v4Constraints),
    profile,
  );
}

/**
 * Local housing advice for someone about to lose their home (Managing
 * Director, 3 November 2026; Housing Pathway Endpoints Contract, local housing
 * and legal advice). The V4 equivalent of the old support > housing and
 * support > legal: Housing, Advice.
 */
export function getHousingAdviceServices(profile: UserProfile): MatchedService[] {
  return liveThenFixed(() => housingAdviceServices(profile));
}

function housingAdviceServices(profile: UserProfile): MatchedService[] {
  const parts: CategoryPart[] = [{ parent: 'housing', subs: [V4_SUBCATEGORIES.housing.Advice!] }];
  const v4 = v4ServicesForParts(parts, profile);
  if (v4.length > 0) return rankServices(v4, profile, 5);
  // Temporary fallback, so the section keeps listing services wherever it did
  // before: the old support > housing and support > legal. Remove once housing
  // gets the live read with V4 keys (plan B1b/B3).
  const old = getServicesByCategory(
    profile.localAuthority, ['support'], undefined, { support: ['housing', 'legal'] }
  );
  return rankServices(filterByProfile(old, profile), profile, 5);
}

/**
 * Housing services in the person's area carrying a V4 population tag
 * (lib/data/v4Categories.ts, V4_POPULATION_TAGS), read from the service's
 * client groups as the plain key. Structured tag only: no keyword or
 * description matching. Used for the leaving prison and veterans pathways
 * (Housing Pathway Endpoints Contract 1.4).
 */
export function getHousingServicesForPopulation(
  tag: 'people-with-criminal-records' | 'veterans',
  profile: UserProfile,
): MatchedService[] {
  return liveThenFixed(() => {
    const tagged = v4ServicesForParts([{ parent: 'housing' }], profile)
      .filter(s => (s.client_groups || []).includes(tag));
    return rankServices(tagged, profile, 5);
  });
}

/**
 * Local Safety from harm listings for the Safety route's results screen
 * (Managing Director, 20 November 2026): the V4 subcategory for the harm
 * chosen, or the whole parent for "something else". Only hard gate B can hide
 * a listing (Service Matching Contract, hard gates): the age filter is not
 * applied. Ranked, one per organisation, five or fewer. Live read first, then
 * the fixed file, as housing. The fixed file carries no V4 keys, so where the
 * read fails or finds nothing, no listings are shown and the fixed contacts on
 * the screen are unchanged.
 */
const SAFETY_SUB_BY_HARM: Record<string, string | null> = {
  DOMESTIC_ABUSE: V4_SUBCATEGORIES['safety-from-harm']['Domestic abuse'],
  SEXUAL_VIOLENCE: V4_SUBCATEGORIES['safety-from-harm']['Sexual violence'],
  MODERN_SLAVERY: V4_SUBCATEGORIES['safety-from-harm']['Modern slavery and trafficking'],
  OTHER: null,
};

// Sex work services sit under Safety from harm with no subcategory, tagged for
// sex workers (Platform Scope v4). The sexual violence route includes them as
// candidates (Service Matching and Questions Design Note, Safety pathway;
// Managing Director, 8 November 2026; VA backlog item 92). The assistant never
// identifies anyone as a sex worker: they are listed, not asked about.
function isSexWorkListing(s: Service): boolean {
  return s.category.parent === 'safety-from-harm' && s.category.sub === '' && s.client_groups.includes('sex-workers');
}

export function getSafetyFromHarmServices(harm: string | null | undefined, profile: UserProfile): MatchedService[] {
  const sub = harm ? SAFETY_SUB_BY_HARM[harm] : null;
  const withSexWork = harm === 'SEXUAL_VIOLENCE';
  const constraints = sub && !withSexWork ? { 'safety-from-harm': [sub] } : undefined;
  return liveThenFixed(() => {
    const found = getServicesByCategory(profile.localAuthority, ['safety-from-harm'], undefined, constraints)
      .filter(s => !withSexWork || s.category.sub === sub || isSexWorkListing(s))
      .filter(s => matchesGender(s, profile.gender));
    return rankServices(found, profile, 5);
  });
}

/**
 * Housing on the live read (Managing Director, 20 November 2026): the live
 * results where the read answered with some, otherwise the fixed file. A slow,
 * failed or empty read falls back to the fixed file. Any live result, even a
 * smaller one (within the radius, with no council filter), replaces it.
 */
function liveThenFixed(find: () => MatchedService[]): MatchedService[] {
  if (getServicePool()?.status === 'ready') {
    const live = find();
    if (live.length > 0) return live;
  }
  return runWithServicePool(null, find);
}

/**
 * Return the primary SSN API category key for a need (first entry in the map).
 * Used for building SSN browse URLs.
 */
export function getPrimaryCategoryKey(need: string): string {
  const cats = needToCategoryMap[need];
  return cats ? cats[0] : '';
}

/**
 * Check if a need uses profile-based filtering
 */
export function isProfileRelevantNeed(need: string): boolean {
  return profileRelevantNeeds.includes(need);
}

/**
 * Check if a need is location-only
 */
export function isLocationOnlyNeed(need: string): boolean {
  return locationOnlyNeeds.includes(need);
}

// ============================================================
// EXISTING HOUSING-RELATED FUNCTIONS
// ============================================================

export function getDefaultOrgs(localAuthority: string | null): DefaultOrg[] {
  if (!localAuthority) return [];
  const la = normalizeLA(localAuthority);
  return defaultOrgsByLA[la] || [];
}

export function getCouncilOrg(localAuthority: string | null): DefaultOrg | null {
  const orgs = getDefaultOrgs(localAuthority);
  return orgs.find(o => o.isCouncil) || null;
}

export function getLocalSupportOrgs(localAuthority: string | null): DefaultOrg[] {
  const orgs = getDefaultOrgs(localAuthority);
  return orgs.filter(o => !o.isCouncil);
}

export function getSpecialistOrgs(profile: UserProfile): DefaultOrg[] {
  const orgs: DefaultOrg[] = [];

  if (profile.lgbtq) {
    const pref = profile.lgbtqServicePreference;
    if (pref !== 'Local only') {
      orgs.push(...lgbtqOrgs);
    }
  }

  if (profile.immigrationStatus === 'No status' ||
      profile.immigrationStatus === 'Asylum seeker' ||
      profile.publicFunds === 'No') {
    orgs.push(...immigrationOrgs);
  }

  return orgs;
}

export function getYouthOrgs(profile: UserProfile): DefaultOrg[] {
  const age = profile.ageCategory;
  const orgs: DefaultOrg[] = [];

  if (age === '16-17' || age === '18-24' || age === '18-20' || age === '21-24') {
    orgs.push(...youthOrgs);
  }

  const endpoint = getEndpointData(profile.localAuthority);
  const userAge = ageCategoryToNumber(age);
  if (endpoint?.navigatorOrgs && userAge !== null) {
    for (const nav of endpoint.navigatorOrgs) {
      if (nav.ageMax !== null && nav.ageMax !== undefined &&
          nav.ageMin != null && nav.ageMin <= userAge && nav.ageMax >= userAge) {
        orgs.push({
          name: nav.name,
          phone: nav.phone || null,
          website: nav.website || null,
          email: nav.email || null,
          description: nav.description,
        });
      }
    }
  }

  return orgs;
}

// Each helpline's own hours, read 2 December 2026: Shelter England, Monday to
// Friday 8am to 5pm (england.shelter.org.uk/get_help/helpline); Shelter
// Scotland, Monday to Friday 9am to 5pm, closed on bank holidays
// (scotland.shelter.org.uk/get_help/helpline). Technical lead's review of #106.
export function shelterHours(jurisdiction: 'ENGLAND' | 'SCOTLAND' = 'ENGLAND'): string {
  return jurisdiction === 'SCOTLAND'
    ? 'free, Monday to Friday 9am to 5pm; closed on bank holidays'
    : 'free, Monday to Friday 8am to 5pm; closed at weekends and on bank holidays';
}

export function getShelterInfo(jurisdiction: 'ENGLAND' | 'SCOTLAND' = 'ENGLAND'): DefaultOrg {
  if (jurisdiction === 'SCOTLAND') {
    return {
      name: "Shelter Scotland",
      phone: "0808 800 4444",
      website: "https://scotland.shelter.org.uk",
      description: "Free housing advice helpline (Monday to Friday 9am to 5pm; closed on bank holidays)"
    };
  }
  return {
    name: "Shelter",
    phone: "0808 800 4444",
    website: "https://england.shelter.org.uk",
    description: "Free housing advice helpline (Monday to Friday 8am to 5pm; closed at weekends and on bank holidays)"
  };
}

export function getStreetLinkInfo(): DefaultOrg {
  return {
    name: "StreetLink",
    // Web only: StreetLink has no phone line (original phrasebank v7;
    // Managing Director, 1 December 2026).
    phone: null,
    website: "https://thestreetlink.org.uk",
    description: "Alert local outreach teams to help someone sleeping rough"
  };
}

// Op FORTITUDE, national and hardcoded (Housing Pathway Endpoints Contract
// 1.4, Veterans, and hardcoded organisations table; Managing Director,
// 20 November 2026). Details as gov.uk/support-for-veterans/op-fortitude gives
// them, checked 20 November 2026. No hours are stated here.
export function getOpFortitudeInfo(isSupporter: boolean): DefaultOrg {
  return {
    name: "Op FORTITUDE",
    phone: "0800 9520 774",
    website: "https://www.gov.uk/support-for-veterans/op-fortitude",
    description: isSupporter
      ? "The government-backed referral route for veterans who are homeless or at risk of homelessness. They can contact Op FORTITUDE themselves."
      : "The government-backed referral route for veterans who are homeless or at risk of homelessness. You can contact them yourself."
  };
}

// Dogs Trust's Together Through Homelessness scheme, national and hardcoded
// (design note 3.3; Managing Director, 8 November 2026). Phone and email as
// dogstrust.org.uk/how-we-help/hope-project gives them, checked 6 December
// 2026. Its own pages say registered dogs can get free vet care anywhere in
// the UK, at a partner or local practice depending on availability, so no
// particular local vet is named. No hours are stated here.
export function getDogsTrustInfo(isSupporter: boolean): DefaultOrg {
  return {
    name: "Dogs Trust: Together Through Homelessness",
    phone: "020 7833 7611",
    website: "https://www.dogstrust.org.uk/how-we-help/hope-project",
    description: isSupporter
      ? "Free vet care for dogs whose owners are homeless or at risk of homelessness, and a guide to dog-friendly services. They can contact them directly, or ask a service supporting them to apply. Email: tth@dogstrust.org.uk"
      : "Free vet care for dogs whose owners are homeless or at risk of homelessness, and a guide to dog-friendly services. You can contact them directly, or ask a service supporting you to apply. Email: tth@dogstrust.org.uk"
  };
}

// ============================================================
// HOUSING PATHWAY ENDPOINT LOOKUPS
// ============================================================

export function getNavigatorOrgs(localAuthority: string | null, ageCategory?: string | null): DefaultOrg[] {
  const endpoint = getEndpointData(localAuthority);
  if (!endpoint?.navigatorOrgs) return [];
  const userAge = ageCategoryToNumber(ageCategory ?? null);
  return endpoint.navigatorOrgs
    .filter((nav: NavigatorOrg) => {
      if (userAge === null) return true;
      if (nav.ageMin !== null && nav.ageMin !== undefined && userAge < nav.ageMin) return false;
      if (nav.ageMax !== null && nav.ageMax !== undefined && userAge > nav.ageMax) return false;
      return true;
    })
    .map((nav: NavigatorOrg) => ({
      name: nav.name,
      phone: nav.phone || null,
      website: nav.website || null,
      email: nav.email || null,
      description: nav.description,
      isDropIn: nav.isDropIn,
      availabilityNote: nav.availabilityNote,
      // A navigator with an upper age limit is a young people's route
      isYouthRoute: nav.ageMax !== null && nav.ageMax !== undefined,
    }));
}

export function getDVOrgs(localAuthority: string | null): DefaultOrg[] {
  const endpoint = getEndpointData(localAuthority);
  if (!endpoint?.dvOrgs) return [];
  const orgs: DefaultOrg[] = [];
  for (const org of Object.values(endpoint.dvOrgs as Record<string, DVOrg>)) {
    if (org && typeof org === 'object' && org.name) {
      orgs.push({
        name: org.name,
        phone: org.phone || org.phone_24hr || null,
        website: org.website ? (org.website.startsWith('http') ? org.website : `https://${org.website}`) : null,
        description: org.description || `Local domestic abuse support${org.hours ? ` (${org.hours})` : ''}`,
      });
    }
  }
  return orgs;
}

export function getImmigrationOrgs(localAuthority: string | null): DefaultOrg[] {
  const endpoint = getEndpointData(localAuthority);
  if (!endpoint?.immigrationOrgs) return [];
  return endpoint.immigrationOrgs.map((org: ImmigrationOrg) => ({
    name: org.name,
    phone: org.phone || null,
    website: org.website ? (org.website.startsWith('http') ? org.website : `https://${org.website}`) : null,
    description: org.description,
  }));
}

