'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { EXIT_TAB_TITLE, EXIT_URL, NO_REFERRER_META, SHIFT_WINDOW_MS, TRANSPARENT_ICON, createShiftCounter, performExit, shiftPrompt, shouldReloadOnPageShow } from '@/lib/quickExit';
import type { ServiceCard } from '@/lib/types';
import { closeOnPageHide, notifyHost, sayOpenAgainOnLoad } from '@/lib/hostSignal';

// True when the VA is shown inside another page's iframe.
function inFrame(): boolean {
  try { return window.top !== window.self; } catch { return true; }
}

// ============================================================
// SSN BRAND COLORS (Official)
// ============================================================
const SSN_COLORS = {
  primary: '#236c58',      // Main brand green (6.25:1 with white, WCAG AA for text)
  primaryDark: '#2d8a70',  // Not for text: 4.25:1 on white fails AA. Use primary.
  mint: '#b0dccf',         // Light teal
  yellow: '#ffec83',       // Yellow (solid badges)
  purple: '#5f3f77',       // Purple (solid badges)
  text: '#333333',
  grayBorder: '#dedede',
  grayLight: '#f5f5f5',
  inputBorder: '#767676',  // 4.54:1 on white, meets 3:1 for control boundaries
};

// Stable id for the launcher button, so focus can return to it after close
// (ChatLauncher unmounts while the widget is open).
const LAUNCHER_ID = 'ssn-va-launcher';

// Visible keyboard focus ring (2px, 3:1). 'ss-primary' is #236c58 in tailwind.config.js.
const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ss-primary';
// White ring for controls sitting on the green header
const FOCUS_RING_ON_PRIMARY = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

// ============================================================
// TYPES
// ============================================================

interface QuickReply {
  label: string;
  value: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  quickReplies?: QuickReply[];
  // Several answers can be chosen; these option numbers answer on their own
  multiSelect?: { exclusive: number[] };
}

interface ChatWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  // On /embed the page is itself the website's frame, sized by the website, so
  // the widget fills it instead of placing itself as a fixed panel.
  embedded?: boolean;
}

// ============================================================
// LINKIFICATION
// ============================================================

function LinkifiedText({ text }: { text: string }) {
  if (!text) return null;
  
  const combinedRegex = /(https?:\/\/[^\s<>"')\]]+)|(\b(?:116\s?123|0\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4})\b)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  combinedRegex.lastIndex = 0;

  while ((match = combinedRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={`text-${lastIndex}`}>{text.slice(lastIndex, match.index)}</span>);
    }

    const matchedText = match[0];
    if (match[1]) {
      parts.push(
        <a key={`url-${match.index}`} href={matchedText} target="_blank" rel="noopener noreferrer" 
           className={`font-medium underline break-all rounded-sm ${FOCUS_RING}`} style={{ color: SSN_COLORS.primary }}>
          {matchedText}
          <span className="sr-only"> (opens in new tab)</span>
        </a>
      );
    } else {
      parts.push(
        <a key={`phone-${match.index}`} href={`tel:${matchedText.replace(/[\s-]/g, '')}`} 
           className={`font-semibold underline rounded-sm ${FOCUS_RING}`} style={{ color: SSN_COLORS.primary }}>
          {matchedText}
        </a>
      );
    }
    lastIndex = match.index + matchedText.length;
  }

  if (lastIndex < text.length) {
    parts.push(<span key={`text-end-${lastIndex}`}>{text.slice(lastIndex)}</span>);
  }

  return parts.length === 0 ? <>{text}</> : <>{parts}</>;
}

// The lines under the cards. Through LinkifiedText, as everywhere else, so
// their web addresses and phone numbers are links and wrap (issue #147).
export function ServiceOutro({ text }: { text: string }) {
  return (
    <p className="text-sm leading-relaxed mt-4 pt-3 whitespace-pre-line" style={{ color: '#555555', borderTop: `1px solid ${SSN_COLORS.grayBorder}` }}>
      <LinkifiedText text={text} />
    </p>
  );
}

// ============================================================
// TEXT PROCESSING
// ============================================================

function stripInstructionsAndOptions(text: string, optionLabels: string[] = []): string {
  if (!text) return '';
  
  const numberedLineRegex = /^\d+[.)]\s*(.+)$/;
  const optionSet = new Set(optionLabels.map(label => label.trim().toLowerCase()));
  const lines = text.split('\n');
  // If the message has exactly as many numbered lines as there are quick-reply
  // options, they are the option list and are all removed. Otherwise only lines
  // that repeat a quick-reply label are removed.
  const numberedCount = lines.filter(l => numberedLineRegex.test(l.trim())).length;
  const numberedAreOptionList = optionLabels.length > 0 && numberedCount === optionLabels.length;
  const cleanedLines: string[] = [];
  
  for (const line of lines) {
    const trimmed = line.trim().toLowerCase();
    
    if (trimmed.includes('reply with the number') ||
        trimmed.includes('reply with a number') ||
        trimmed.includes('please select') ||
        trimmed.includes('choose from the options') ||
        trimmed.includes('pick the option') ||
        trimmed.includes('which fits best') ||
        trimmed.includes('type the number')) {
      continue;
    }
    
    const numbered = numberedLineRegex.exec(line.trim());
    if (numbered && (numberedAreOptionList || optionSet.has(numbered[1].trim().toLowerCase()))) {
      continue;
    }
    
    cleanedLines.push(line);
  }
  
  return cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ============================================================
// SECTION HEADER CONFIG (single source of truth)
// ============================================================

const SECTION_HEADERS: Record<string, string> = {
  'YOUR FIRST STEP': 'Your First Step',
  'OUTREACH SUPPORT': 'Outreach Support',
  'LOCAL SUPPORT': 'Local Support',
  'SPECIALIST SUPPORT': 'Specialist Support',
  "YOUNG PEOPLE'S SUPPORT": "Young People's Support",
  'IMPORTANT FOR YOUNG PEOPLE': "Young People's Support",
  'IF YOU NEED MORE HELP': 'Additional Support',
  'LOCAL SERVICES': 'Local Services',
  'NATIONAL RESOURCES': 'National Resources',
  'FIND MORE SERVICES': 'More Services',
  // Crisis exit headers
  'CRISIS SUPPORT': 'Crisis Support',
  'SPECIALIST HELPLINE': 'Specialist Helpline',
  'LOCAL COUNCIL': 'Local Council',
  'HOUSING ADVICE': 'Housing Advice',
  'MENTAL HEALTH SUPPORT': 'Mental Health Support',
  "CHILDREN'S SERVICES": "Children's Services",
  'EMERGENCY HOUSING': 'Emergency Housing',
  'ADDITIONAL SUPPORT': 'Additional Support',
  'SOMEONE TO TALK TO': 'Someone To Talk To',
  'NHS MENTAL HEALTH SUPPORT': 'NHS Mental Health',
  'MIND INFOLINE': 'Mind Infoline',
  'DOMESTIC ABUSE SUPPORT': 'Domestic Abuse Support',
  'SEXUAL VIOLENCE SUPPORT': 'Sexual Violence Support',
  // The shared national lines (crisis.ts), one card per line.
  'NATIONAL DOMESTIC ABUSE LINES': 'National Domestic Abuse Lines',
  'NATIONAL SEXUAL VIOLENCE LINES': 'National Sexual Violence Lines',
  'LOCAL SEXUAL ASSAULT REFERRAL CENTRE': 'Local Sexual Assault Referral Centre',
  'LOCAL DOMESTIC ABUSE SUPPORT': 'Local Domestic Abuse Support',
  'HOUSING OPTIONS': 'Housing Options',
  'UNDER 18 SEXUAL ASSAULT SERVICE': 'Under 18 Sexual Assault Service',
  // Headings the care leavers, prison, veterans and housing screens use
  // (independent review of #104, 4 December 2026).
  'YOUR SOCIAL WORKER OR PERSONAL ADVISER': 'Your Social Worker or Personal Adviser',
  'LEAVING CARE TEAM': 'Leaving Care Team',
  'SERVICES FOR PEOPLE LEAVING PRISON': 'Services for People Leaving Prison',
  'SUPPORT FOR VETERANS': 'Support for Veterans',
  'LOCAL HOUSING ADVICE': 'Local Housing Advice',
  // Where the West Midlands centres don't cover the area (crisis.ts).
  'SEXUAL ASSAULT REFERRAL CENTRES IN ENGLAND': 'Sexual Assault Referral Centres in England',
  'SEXUAL ASSAULT SERVICES IN SCOTLAND': 'Sexual Assault Services in Scotland',
  // The Safety from harm exits (lib/handlers/safety.ts). Without these, the lines
  // above Housing Options ran together as one paragraph, with no cards and no
  // links (Managing Director, 14 December 2026, on the live modern slavery exit).
  'MODERN SLAVERY REFERRAL HELPLINE': 'Modern Slavery Referral Helpline',
  'MODERN SLAVERY AND EXPLOITATION': 'Modern Slavery and Exploitation',
  'FORCED MARRIAGE': 'Forced Marriage',
  'FEMALE GENITAL MUTILATION (FGM)': 'Female Genital Mutilation (FGM)',
  'DOMESTIC ABUSE': 'Domestic Abuse',
  'SEXUAL VIOLENCE': 'Sexual Violence',
  // Also on the crisis question's help after two unclear answers (crisis.ts),
  // so its last two lines are cards of their own (technical lead's review of #144).
  "IF YOU'RE THINKING ABOUT HARMING YOURSELF": "If you're thinking about harming yourself",
  "IF THEY'RE THINKING ABOUT HARMING THEMSELVES": "If they're thinking about harming themselves",
  "IF YOU'RE UNDER 16": "If you're under 16",
  "IF THEY'RE UNDER 16": "If they're under 16",
  // Search for an organisation by name (lib/data/organisationSearch.ts).
  'ORGANISATIONS': 'Organisations',
};

const sectionHeaderKeys = Object.keys(SECTION_HEADERS);

// ============================================================
// SERVICE CARD PARSER
// ============================================================

interface ParsedContent {
  intro: string;
  services: ServiceCard[];
  outro: string;
  isServiceResponse: boolean;
}

// The lines that close a set of contacts: how to leave quickly, an exit's
// sign-off and its closing 999 line. They are said to the person, not part of
// the last card, so they go below the cards.
const CLOSING_LINE = [
  /^need to leave quickly\?/i,
  // The offer of Children's Services on the first domestic abuse screen, said to
  // the person, below the cards (technical lead's review of #104, 6 December 2026).
  /^do (you|they) have dependent children\?/i,
  /^if (you're|you are|they're|they are) in immediate danger, call 999\.?$/i,
  /^you don't have to work this out on your own\.?$/i,
  /^you'll know your next steps from here\.?$/i,
  /^if you need help with anything else/i,
  // The crisis help's last line (technical lead's review of #144).
  /^if none of these is what/i,
  /^what would you like to do next\?/i,
  // The organisation search's note when there are more (technical lead's review of #144).
  /^there are more organisations/i,
];

// A line that introduces a section rather than naming a service. Read as a
// card's name, it took the first listing's phone number (technical lead's
// review of #104, 2 December 2026), so the cards skip it.
const SECTION_INTRO_LINE = [
  /^these local services also work with people in this situation\.?$/i,
];

// A web address written without https:// (as in safeguarding-endpoints.json),
// such as valleyhouse.org.uk: the card's link, not its description.
const BARE_WEB_ADDRESS = /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(org\.uk|co\.uk|gov\.uk|nhs\.uk|ac\.uk|uk|org|com|net)(\/\S*)?$/i;

export function parseServiceContent(text: string): ParsedContent {
  const isServiceResponse =
    text.includes('found some services') ||
    sectionHeaderKeys.some(h => text.includes(h));
    
  if (!isServiceResponse) {
    return { intro: text, services: [], outro: '', isServiceResponse: false };
  }

  const services: ServiceCard[] = [];
  const lines = text.split('\n');
  
  let currentCategory = '';
  let currentService: Partial<ServiceCard> | null = null;
  let intro = '';
  let outro = '';
  let reachedFirstSection = false;
  let collectingOutro = false;
  // Closing lines after the contacts; a new section header ends them.
  let closing = false;
  // A sentence straight after a heading leads in to the section. It goes on
  // the first card that follows, or, where no card follows, on a card named
  // for the section, so it never shows as a card of its own with no way to
  // reach anyone (independent review of #104, 4 December 2026).
  let leadIn = '';
  const flushLeadIn = () => {
    if (!leadIn) return;
    services.push({ name: SECTION_HEADERS[currentCategory] ?? currentCategory, category: currentCategory, description: leadIn } as ServiceCard);
    leadIn = '';
  };
  
  // Whether a phone number or a web address follows before the next gap or
  // heading. Straight after a card's lines, a line starts a new card only if
  // one does: otherwise it describes the card above. After a gap, a name-like
  // line is always a new card, so a listing without contact details is never
  // folded into another organisation's card (independent review of #104,
  // 4 December 2026).
  const contactFollows = (from: number): boolean => {
    for (let j = from + 1; j < lines.length; j++) {
      const t = lines[j].trim();
      if (!t || t in SECTION_HEADERS || t === '---') return false;
      if (/^0\d/.test(t) || t.includes('(free') || /https?:\/\//.test(t) || BARE_WEB_ADDRESS.test(t)) return true;
    }
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Check for outro separator FIRST (before skipping generic dash lines)
    if (trimmed === '---') {
      if (currentService?.name) {
        services.push(currentService as ServiceCard);
        currentService = null;
      }
      flushLeadIn();
      collectingOutro = true;
      continue;
    }

    // Skip other dash-only lines (visual separators)
    if (/^-+$/.test(trimmed)) continue;

    const isHeader = trimmed in SECTION_HEADERS;
    
    if (isHeader) {
      if (currentService?.name) {
        services.push(currentService as ServiceCard);
      }
      flushLeadIn();
      
      currentCategory = trimmed;
      currentService = null;
      reachedFirstSection = true;
      closing = false;
      
      // Special handling for "IF YOU NEED MORE HELP" - create Shelter Helpline card immediately
      if (trimmed === 'IF YOU NEED MORE HELP') {
        currentService = {
          name: 'Shelter Helpline',
          category: currentCategory,
          isVerified: false,
          isDropIn: false,
          website: 'https://england.shelter.org.uk/housing_advice/homelessness'
        };
      }
      continue;
    }
    
    if (!reachedFirstSection && trimmed) {
      intro += line + '\n';
      continue;
    }
    
    if (!trimmed) continue;
    
    if (collectingOutro) {
      outro += line + '\n';
      continue;
    }

    if (!currentService && SECTION_INTRO_LINE.some(re => re.test(trimmed))) continue;

    if (!currentService && /[.!?…]$/.test(trimmed) && !/^0\d|\b0\d{3}|https?:\/\//.test(trimmed)
        && !CLOSING_LINE.some(re => re.test(trimmed)) && !closing) {
      leadIn = leadIn ? `${leadIn} ${trimmed}` : trimmed;
      continue;
    }

    if (!closing && CLOSING_LINE.some(re => re.test(trimmed))) {
      if (currentService?.name) services.push(currentService as ServiceCard);
      currentService = null;
      flushLeadIn();
      closing = true;
    }
    if (closing) {
      outro += line + '\n';
      continue;
    }

    const bareWebsite = BARE_WEB_ADDRESS.test(trimmed) ? 'https://' + trimmed : null;
    
    // For "IF YOU NEED MORE HELP" section - all content goes to description
    if (currentCategory === 'IF YOU NEED MORE HELP' && currentService) {
      // Detect outro text - "You've taken..." starts the closing message
      if (trimmed.toLowerCase().startsWith("you've taken") || 
          trimmed.toLowerCase().startsWith("you have taken")) {
        // Save current service and switch to outro collection
        if (currentService?.name) {
          services.push(currentService as ServiceCard);
          currentService = null;
        }
        collectingOutro = true;
        outro += line + '\n';
        continue;
      }
      
      if (trimmed.startsWith('http')) {
        // Don't overwrite our pre-set homelessness advice URL
        if (!currentService.website) {
          currentService.website = trimmed;
        }
      } else if (/^0\d/.test(trimmed) || trimmed.includes('(free')) {
        currentService.phone = trimmed;
      } else if (trimmed.toLowerCase() === 'shelter') {
        // Skip standalone "Shelter" line - we already have the title
        continue;
      } else {
        // All other text is description
        if (currentService.description) {
          currentService.description += ' ' + trimmed;
        } else {
          currentService.description = trimmed;
        }
      }
      continue;
    }
    
    // Standard parsing for other sections
    const looksLikeOrgName = 
      !trimmed.startsWith('http') && 
      // A line with a web address in it, or a way to contact the line above,
      // is never an organisation's name (SurvivorsUK's webchat and text lines).
      !trimmed.includes('http') &&
      !trimmed.toLowerCase().startsWith('webchat') &&
      !trimmed.toLowerCase().startsWith('text or whatsapp') &&
      // An out-of-hours note about another line belongs to the card above.
      !trimmed.toLowerCase().includes('covers outside hours') &&
      // A line describing the card above (ManKind's "Confidential support for men...").
      !trimmed.toLowerCase().startsWith('confidential ') &&
      !trimmed.startsWith('0') && 
      // A line with a link or a phone number in it belongs to the card above
      // (SurvivorsUK's webchat and text lines), never starts a new one.
      !/https?:\/\//.test(trimmed) &&
      !/\b0\d{3}/.test(trimmed) &&
      !trimmed.includes('(free') &&
      // Exclude description-like patterns
      !trimmed.toLowerCase().startsWith('they ') &&
      !trimmed.toLowerCase().startsWith('this ') &&
      !trimmed.toLowerCase().startsWith('if ') &&
      !trimmed.toLowerCase().startsWith('contact ') &&
      !trimmed.toLowerCase().startsWith('explain ') &&
      !trimmed.toLowerCase().startsWith('let ') &&
      !trimmed.toLowerCase().startsWith('ask ') &&
      !trimmed.toLowerCase().startsWith('drop-in') &&
      !trimmed.toLowerCase().startsWith('specialist ') &&
      !trimmed.toLowerCase().startsWith('support for') &&
      !trimmed.toLowerCase().startsWith('for ') &&
      !trimmed.toLowerCase().startsWith('24/') &&
      !trimmed.toLowerCase().startsWith('24 hour') &&
      !trimmed.toLowerCase().startsWith('expert') &&
      !trimmed.toLowerCase().startsWith('free ') &&
      !trimmed.toLowerCase().startsWith('information') &&
      !trimmed.toLowerCase().startsWith('you can') &&
      !trimmed.toLowerCase().startsWith('young people') &&
      !trimmed.toLowerCase().startsWith('once you') &&
      !trimmed.toLowerCase().startsWith('out of hours') &&
      // A full sentence is a note on the card above, not a name: the centres'
      // booking notes became cards of their own (independent review of #104,
      // 4 December 2026).
      !/[.!?]$/.test(trimmed) &&
      trimmed.length < 80 &&
      (trimmed.includes('Council') || 
       trimmed.includes('Shelter') || 
       trimmed.includes('P3') || 
       trimmed.includes('Navigator') ||
       trimmed.includes('Streetlink') ||
       trimmed.includes('Outreach') ||
       trimmed.includes('Support') ||
       trimmed.includes('Service') ||
       trimmed.includes('Team') ||
       trimmed.includes('Helpline') ||
       trimmed.includes('Centre') ||
       trimmed.includes('Hub') ||
       /^[A-Z]/.test(trimmed));
    
    // A link or a number straight after a heading (or its lead-in) belongs to
    // a card named for the section, so it stays a working button
    // (independent review of #104, 4 December 2026).
    if (!currentService && (/^https?:\/\//.test(trimmed) || bareWebsite || /^0\d/.test(trimmed))) {
      currentService = {
        name: SECTION_HEADERS[currentCategory] ?? currentCategory,
        category: currentCategory,
        ...(leadIn ? { description: leadIn } : {}),
        ...(/^0\d/.test(trimmed) ? { phone: trimmed } : { website: bareWebsite ?? trimmed }),
      };
      leadIn = '';
      continue;
    }

    if (!currentService) {
      currentService = { 
        name: trimmed, 
        category: currentCategory,
        isDropIn: currentCategory === 'LOCAL SUPPORT',
        isVerified: currentCategory === 'YOUR FIRST STEP',
        ...(leadIn ? { description: leadIn } : {}),
      };
      leadIn = '';
    } else if (trimmed.startsWith('http')) {
      currentService.website = trimmed;
    } else if (bareWebsite && !currentService.website) {
      currentService.website = bareWebsite;
    } else if (/^0\d/.test(trimmed) || trimmed.includes('(free')) {
      // A second phone line stays as well as the first: Black Country Women's
      // Aid's office line was overwriting its 24-hour line (independent
      // review of #104, 4 December 2026).
      if (currentService.phone) {
        currentService.extraPhones = [...(currentService.extraPhones ?? []), trimmed];
      } else {
        currentService.phone = trimmed;
      }
    } else if (
      (looksLikeOrgName && ((currentService.phone && contactFollows(i)) || !lines[i - 1]?.trim())) ||
      // In the organisation search's results, every block after a blank line
      // is a new organisation, whatever its name (technical lead's review of #144).
      (currentCategory === 'ORGANISATIONS' && !lines[i - 1]?.trim())
    ) {
      services.push(currentService as ServiceCard);
      currentService = { 
        name: trimmed, 
        category: currentCategory,
        isDropIn: currentCategory === 'LOCAL SUPPORT',
        isVerified: currentCategory === 'YOUR FIRST STEP'
      };
    } else {
      if (currentService.description) {
        // Lines read as separate sentences on the card.
        currentService.description += (/[.!?:]$/.test(currentService.description) ? ' ' : '. ') + trimmed;
      } else {
        currentService.description = trimmed;
      }
    }
  }
  
  if (currentService?.name) {
    services.push(currentService as ServiceCard);
  }
  flushLeadIn();
  
  return { 
    intro: intro.trim(), 
    services, 
    outro: outro.trim(),
    isServiceResponse: true 
  };
}

// ============================================================
// SERVICE CARD - Clean white style matching website
// ============================================================

// The number a call link dials: the first phone number on the line, without
// the hours in brackets after it. "0330 223 0099 (24/7, 365 days)" was
// dialling 03302230099247365 (independent review of #104, 4 December 2026).
export function telHref(phoneLine: string): string {
  const m = phoneLine.match(/\+?\d[\d ]*\d/);
  return `tel:${(m ? m[0] : phoneLine.split('(')[0]).replace(/[^\d+]/g, '')}`;
}

function ServiceCardComponent({ service }: { service: ServiceCard }) {
  return (
    <div 
      className="rounded-lg p-4 mb-3 bg-white"
      style={{ border: `1px solid ${SSN_COLORS.grayBorder}` }}
    >
      {/* Top badges row */}
      <div className="flex flex-wrap gap-2 mb-3">
        {/* Verified badge - green outline style like website */}
        {service.isVerified && (
          <span 
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
            style={{ 
              backgroundColor: '#e8f5e9',
              color: '#256b29', // 5.81:1 on #e8f5e9 (was #2e7d32, 4.56:1)
              border: '1px solid #4caf50'
            }}
          >
            <svg aria-hidden="true" className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Start Here
          </span>
        )}
        
        {/* Drop-in badge - gray outline like website categories */}
        {service.isDropIn && (
          <span 
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
            style={{ 
              backgroundColor: 'white',
              color: SSN_COLORS.text,
              border: `1px solid ${SSN_COLORS.grayBorder}`
            }}
          >
            Drop-in
          </span>
        )}
        
        {/* Category badge - solid purple like website service tags */}
        <span 
          className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold text-white"
          style={{ backgroundColor: SSN_COLORS.purple }}
        >
          {SECTION_HEADERS[service.category] || service.category}
        </span>
      </div>
      
      {/* Org name - larger, bolder for readability */}
      <h3 className="font-bold text-base mb-3" style={{ color: SSN_COLORS.text }}>
        {service.name}
      </h3>
      
      {/* Contact details - clear tappable buttons */}
      <div className="space-y-2 mb-3">
        {[service.phone, ...(service.extraPhones ?? [])].filter((p): p is string => !!p).map((p, idx) => (
          <a 
            key={`${idx}-${p}`}
            href={telHref(p)} 
            className={`flex items-center min-h-[44px] font-semibold text-sm bg-white rounded-lg px-3 py-2.5 transition-colors hover:bg-gray-50 ${FOCUS_RING}`}
            style={{ color: SSN_COLORS.primary, border: `1px solid ${SSN_COLORS.grayBorder}` }}
          >
            <svg aria-hidden="true" className="w-5 h-5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            {p}
          </a>
        ))}
        {service.website && (
          <a 
            href={service.website} 
            target="_blank" 
            rel="noopener noreferrer"
            className={`flex items-center min-h-[44px] font-medium text-sm bg-white rounded-lg px-3 py-2.5 transition-colors hover:bg-gray-50 ${FOCUS_RING}`}
            style={{ color: SSN_COLORS.primary, border: `1px solid ${SSN_COLORS.grayBorder}` }}
          >
            <svg aria-hidden="true" className="w-5 h-5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            <span>{service.name} website</span>
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        )}
      </div>
      
      {/* Description - good line height for readability */}
      {service.description && (
        <p className="text-sm leading-relaxed" style={{ color: '#555555' }}>
          {service.description}
        </p>
      )}
    </div>
  );
}

// ============================================================
// CONVERSATION STARTERS
// ============================================================

// Each choice is carried to after the crisis question, so the person isn't
// asked again what they're looking for (Managing Director, 14 December 2026).
const conversationStarters = [
  { label: 'Advice and Guidance', starter: 'ADVICE' },
  { label: 'Help connecting to support', starter: 'SERVICES' },
  { label: 'Search for a specific organisation', starter: 'ORGANISATION' },
] as const;
type Starter = (typeof conversationStarters)[number]['starter'];

// ============================================================
// CHAT WIDGET
// ============================================================

export default function ChatWidget({ isOpen, onClose, embedded = false }: ChatWidgetProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionState, setSessionState] = useState<string | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);
  // The "Help with staying safe" link (design paper H13): shown where the
  // server says it is available (sl), never while the route is switched off.
  const [safetyLink, setSafetyLink] = useState(false);
  const [conversationStarted, setConversationStarted] = useState(false);
  const [, setLocationMode] = useState<'none' | 'geolocation' | 'postcode'>('none');
  const [awaitingPostcode, setAwaitingPostcode] = useState(false);
  // Options ticked so far at a question that takes several answers
  const [ticked, setTicked] = useState<number[]>([]);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const latestAssistantRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const wasLoadingRef = useRef(false);
  // Requests in progress can be cancelled, and a reply from before the
  // conversation was cleared is ignored, so it cannot bring it back.
  const abortRef = useRef<AbortController>(new AbortController());
  const epochRef = useRef(0);
  const closeRef = useRef<() => void>(() => onClose());

  useEffect(() => {
    if (lastMessageRef.current && messagesContainerRef.current) {
      setTimeout(() => {
        const reduceMotion = typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        lastMessageRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, 100);
    }
  }, [messages]);

  // Focus trap: keep Tab cycling within the dialog while open
  const handleFocusTrap = useCallback((e: KeyboardEvent) => {
    if (!dialogRef.current) return;

    // Escape closes, and so clears, the chat (decision 5), but not while an
    // input method is composing text: that Escape belongs to the input method.
    if (e.key === 'Escape' && !e.isComposing) {
      closeRef.current();
      return;
    }

    if (e.key !== 'Tab') return;

    // Only elements actually shown: the phone-only Exit bar is hidden on larger screens.
    const focusable: HTMLElement[] = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>).filter((el: HTMLElement) => el.getClientRects().length > 0);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    // Focus is on the dialog container itself, on <body>, or outside the dialog
    // (e.g. after a focused control was disabled or removed): wrap into the dialog.
    if (!active || active === dialogRef.current || !dialogRef.current.contains(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }

    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  // Tell the page holding the VA whether it is open, so the website can hide its
  // own phone exit bar while the VA's shows (lib/hostSignal.ts). Closed again
  // when the widget goes away.
  useEffect(() => {
    notifyHost(isOpen, window);
    // Also closed when the page goes away while open: a page that unloads, or
    // reloads and fails, never runs this cleanup.
    const stopWatching = closeOnPageHide(isOpen, window);
    // And open again once the page has loaded, so the website's frame load,
    // if it comes after, doesn't bring its button back over the VA's exit bar.
    const stopLoad = sayOpenAgainOnLoad(isOpen, window);
    return () => { stopWatching(); stopLoad(); if (isOpen) notifyHost(false, window); };
  }, [isOpen]);

  // Attach focus trap while open
  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isOpen, handleFocusTrap]);

  // Manage focus on the open and close transitions only
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const active = document.activeElement;
      triggerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
      // Focus the input if a conversation is in progress, otherwise the dialog itself
      setTimeout(() => {
        if (inputRef.current && !inputRef.current.disabled) {
          inputRef.current.focus();
        } else {
          dialogRef.current?.focus();
        }
      }, 0);
    } else if (!isOpen && wasOpenRef.current) {
      // Return focus to the opener. The launcher unmounts while the widget is
      // open, so fall back to its stable id once it has re-rendered.
      const trigger = triggerRef.current;
      triggerRef.current = null;
      setTimeout(() => {
        const target = trigger?.isConnected ? trigger : document.getElementById(LAUNCHER_ID);
        target?.focus();
      }, 0);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  // After a reply arrives, move focus to the newest assistant message so a screen
  // reader reads all of it (including any phone numbers) before Tab reaches the
  // options. Fall back to the input, then the panel.
  useEffect(() => {
    const finishedLoading = wasLoadingRef.current && !isLoading;
    wasLoadingRef.current = isLoading;
    if (!finishedLoading || !isOpen) return;
    setTimeout(() => {
      // Only where focus has been lost (the body, the dialog itself, or inside
      // the message log), so someone who tabbed to "Exit this page" while
      // waiting stays there (technical lead's review of #57, 29 November 2026).
      const active = document.activeElement;
      // A control disabled while the reply loaded (the message box, Send) also
      // counts as lost: some browsers leave focus on it (independent review).
      const lost = !active || active === document.body || active === dialogRef.current
        || (messagesContainerRef.current?.contains(active) ?? false)
        || (active as HTMLButtonElement | HTMLInputElement).disabled === true
        || active === inputRef.current;
      if (!lost) return;
      if (latestAssistantRef.current) {
        latestAssistantRef.current.focus();
      } else if (inputRef.current && !inputRef.current.disabled) {
        inputRef.current.focus();
      } else {
        // Session ended or input unavailable: keep focus inside the dialog
        dialogRef.current?.focus();
      }
    }, 0);
  }, [isLoading, isOpen]);

  // ============================================================
  // LOCATION HANDLING
  // ============================================================

  const callLocationApi = async (data: { postcode?: string; latitude?: number; longitude?: number }) => {
    try {
      const response = await fetch('/api/location', {
        method: 'POST',
        signal: abortRef.current.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Location API failed');
      return await response.json();
    } catch (error) {
      console.error('Location API error:', error);
      return { success: false, error: 'Failed to detect location' };
    }
  };

  const sendLocationResult = async (locationData: {
    success: boolean;
    localAuthority?: string;
    latitude?: number;
    longitude?: number;
    isWMCA?: boolean;
    isScotland?: boolean;
    error?: string;
  }, typed?: string) => {
    const epoch = epochRef.current;
    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        signal: abortRef.current.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          s: sessionState, 
          message: '__LOCATION_RESULT__',
          locationData,
          // Text that isn't a postcode goes to our own chat only, for the
          // under-16 and safety checks (technical lead's review of #134).
          ...(typed ? { typed } : {}),
        }),
      });
      if (!response.ok) throw new Error('Failed');
      const data = await response.json();
      if (epoch !== epochRef.current) return;
      
      if (data.s) setSessionState(data.s);
      setLocationMode('none');
      setAwaitingPostcode(false);
      addAssistantMessage(data);
    } catch (error) {
      if (epoch !== epochRef.current) return;
      console.error('Error sending location result:', error);
      addErrorMessage();
    }
    setIsLoading(false);
  };

  const requestGeolocation = async () => {
    if (!navigator.geolocation) {
      // Geolocation not supported - ask for postcode
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Your browser doesn't support location detection. Please enter your postcode instead.",
        timestamp: new Date().toISOString(),
      }]);
      setAwaitingPostcode(true);
      setLocationMode('postcode');
      return;
    }

    const epoch = epochRef.current;
    setIsLoading(true);
    setLocationMode('geolocation');

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        });
      });

      const { latitude, longitude } = position.coords;
      if (epoch !== epochRef.current) return;
      
      // Call location API to reverse geocode
      const locationData = await callLocationApi({ latitude, longitude });
      if (epoch !== epochRef.current) return;
      
      if (locationData.success) {
        setMessages(prev => [...prev, {
          role: 'user',
          content: 'Location shared',
          timestamp: new Date().toISOString(),
        }]);
      }
      
      await sendLocationResult(locationData);
      
    } catch (error) {
      if (epoch !== epochRef.current) return;
      console.error('Geolocation error:', error);
      setIsLoading(false);
      setLocationMode('none');
      
      // Geolocation failed - ask for postcode
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I couldn't get your location automatically. Could you please enter your postcode?",
        timestamp: new Date().toISOString(),
      }]);
      setAwaitingPostcode(true);
      setLocationMode('postcode');
    }
  };

  const handlePostcodeSubmit = async (postcode: string) => {
    setMessages(prev => [...prev, {
      role: 'user',
      content: postcode,
      timestamp: new Date().toISOString(),
    }]);
    
    setIsLoading(true);
    setInputValue('');
    
    const epoch = epochRef.current;
    const locationData = await callLocationApi({ postcode });
    if (epoch !== epochRef.current) return;
    await sendLocationResult(locationData, locationData.error === 'Invalid postcode' ? postcode : undefined);
  };

  // ============================================================
  // API CALLS
  // ============================================================

  const callApi = async (text: string, starter?: Starter) => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        signal: abortRef.current.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ s: sessionState, message: text, ...(starter ? { starter } : {}) }),
      });
      if (!response.ok) throw new Error('Failed');
      return await response.json();
    } catch (error) {
      console.error('Error:', error);
      return null;
    }
  };

  const addAssistantMessage = (data: { m?: string; o?: string[]; e?: boolean; responseType?: string; ms?: { exclusive: number[] }; sl?: boolean }) => {
    setTicked([]);
    setSafetyLink(!!data.sl && !data.e);
    const quickReplies: QuickReply[] = Array.isArray(data.o) 
      ? data.o.map((opt: string, idx: number) => ({ label: opt, value: String(idx + 1) }))
      : [];

    const messageText = quickReplies.length > 0 
      ? stripInstructionsAndOptions(data.m || '', quickReplies.map(reply => reply.label))
      : (data.m || '');

    // Only add message if there's content
    if (messageText) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: messageText,
        timestamp: new Date().toISOString(),
        quickReplies,
        multiSelect: data.ms,
      }]);
    }

    if (data.e) setSessionEnded(true);
    
    // Handle special response types
    if (data.responseType === 'request_geolocation') {
      // Automatically trigger geolocation request
      requestGeolocation();
    } else if (data.responseType === 'postcode_input') {
      setAwaitingPostcode(true);
      setLocationMode('postcode');
    }
  };

  const addErrorMessage = () => {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: 'I\'m sorry, something went wrong. Please try again or call Shelter on 0808 800 4444 for immediate help.',
      timestamp: new Date().toISOString(),
      quickReplies: [],
    }]);
  };

  const sendMessage = async (text: string, hideUserMessage: boolean = false, starter?: Starter) => {
    if (!text?.trim() || isLoading || sessionEnded) return;

    if (!conversationStarted) setConversationStarted(true);

    if (!hideUserMessage) {
      setMessages(prev => [...prev, { role: 'user', content: text, timestamp: new Date().toISOString() }]);
    }
    
    setInputValue('');
    setIsLoading(true);

    const epoch = epochRef.current;
    const data = await callApi(text, starter);
    if (epoch !== epochRef.current) return;
    
    if (data) {
      if (data.s) setSessionState(data.s);
      addAssistantMessage(data);
    } else {
      addErrorMessage();
    }

    setIsLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue?.trim()) return;
    
    // If awaiting postcode, handle specially
    if (awaitingPostcode) {
      handlePostcodeSubmit(inputValue.trim());
      return;
    }
    
    sendMessage(inputValue);
  };

  // The link: the label as the person's own message, then its question. A
  // postcode in progress is set aside, as for a quick reply; going back asks
  // for it again.
  const handleSafetyLink = () => {
    if (isLoading || sessionEnded) return;
    // A location request still waiting for the browser is set aside, so its
    // result cannot arrive later and move the person off the Safety route
    // (requestGeolocation checks this, as on restart).
    epochRef.current += 1;
    setAwaitingPostcode(false);
    setLocationMode('none');
    setMessages(prev => [...prev, { role: 'user', content: 'Help with staying safe', timestamp: new Date().toISOString() }]);
    // The link is removed at its own question, so focus moves to the message
    // box rather than being lost.
    void sendMessage('__SAFETY_LINK__', true).then(() => inputRef.current?.focus());
  };

  const handleQuickReply = async (reply: QuickReply) => {
    if (!reply?.value || isLoading || sessionEnded) return;
    
    // Reset postcode mode when selecting quick reply
    setAwaitingPostcode(false);
    setLocationMode('none');

    setMessages(prev => [...prev, { role: 'user', content: reply.label, timestamp: new Date().toISOString() }]);
    setIsLoading(true);

    const epoch = epochRef.current;
    const data = await callApi(reply.value);
    if (epoch !== epochRef.current) return;
    
    if (data) {
      if (data.s) setSessionState(data.s);
      addAssistantMessage(data);
    } else {
      addErrorMessage();
    }

    setIsLoading(false);
  };

  const handleStarterClick = (starter: Starter) => { void sendMessage('hi', true, starter); };

  // Several answers: tick or untick one, then send them together with
  // Continue as "1, 3", which the noticing step already reads.
  const toggleTicked = (n: number) => {
    setTicked(prev => (prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n]));
  };
  const sendTicked = (replies: QuickReply[]) => {
    const chosen = [...ticked].sort((a, b) => a - b);
    if (chosen.length === 0) return;
    void handleQuickReply({
      label: chosen.map(n => replies[n - 1]?.label).filter(Boolean).join(', '),
      value: chosen.join(', '),
    });
  };

  // Clears the conversation, any half-typed message and any request in
  // progress. Used when the chat is closed (decision 5, Managing Director,
  // 19 November 2026) and by the quick exit.
  const clearConversation = useCallback(() => {
    abortRef.current.abort();
    abortRef.current = new AbortController();
    epochRef.current += 1;
    setMessages([]);
    setInputValue('');
    setSessionState(null);
    setSessionEnded(false);
    setSafetyLink(false);
    setConversationStarted(false);
    setLocationMode('none');
    setAwaitingPostcode(false);
    setTicked([]);
    setIsLoading(false);
  }, []);

  // Starting a new conversation clears everything too, so a late reply from the
  // old one cannot bring it back.
  const handleRestart = () => clearConversation();

  // Closing the chat clears the conversation; reopening starts at the crisis gate.
  const handleClose = useCallback(() => {
    clearConversation();
    onClose();
  }, [clearConversation, onClose]);
  useEffect(() => { closeRef.current = handleClose; }, [handleClose]);

  // Exit this page: cover, clear, cancel, leave. See lib/quickExit.ts.
  const exitNow = useCallback(() => {
    performExit({
      cover: () => {
        const cover = document.createElement('div');
        cover.setAttribute('aria-hidden', 'true');
        cover.style.cssText = 'position:fixed;inset:0;background:#ffffff;z-index:2147483647';
        document.body.appendChild(cover);
        // The next page is told nothing about where the person came from.
        const meta = document.createElement('meta');
        meta.name = NO_REFERRER_META.name;
        meta.content = NO_REFERRER_META.content;
        document.head.appendChild(meta);
        // The tab itself: an ordinary title and no icon, at once.
        document.title = EXIT_TAB_TITLE;
        document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach(l => { l.href = TRANSPARENT_ICON; });
      },
      cancelRequests: () => abortRef.current.abort(),
      clear: clearConversation,
      // Not inside an iframe: there, opening a tab first can stop the browser
      // moving the top page, so the exit only replaces the top page.
      openTab: inFrame() ? undefined : (url) => { window.open(url, '_blank', 'noopener,noreferrer'); },
      navigate: (url, replaceHistory) => {
        // The whole page, not just this frame, where the VA sits in an iframe
        // (the website allows top navigation on it).
        if (replaceHistory) {
          try { (window.top ?? window).location.replace(url); return; } catch { /* fall through to a link */ }
        }
        // A link with rel="noreferrer", as GOV.UK's, so the destination is not told where the person came from.
        const a = document.createElement('a');
        a.href = url;
        a.rel = 'nofollow noreferrer';
        a.target = '_top';
        document.body.appendChild(a);
        a.click();
      },
    });
  }, [clearConversation]);

  // Shift pressed three times within five seconds, anywhere on the page, counted
  // as GOV.UK's (lib/quickExit.ts). Each counted press is announced.
  const [shiftAnnouncement, setShiftAnnouncement] = useState('');
  useEffect(() => {
    const counter = createShiftCounter();
    let clearTimer: ReturnType<typeof setTimeout> | undefined;
    const onKeyDown = (e: KeyboardEvent) => counter.onKeyDown(e.key, e.repeat);
    const onKeyUp = (e: KeyboardEvent) => {
      const remaining = counter.onKeyUp(e.key, Date.now());
      if (remaining === null) return;
      if (remaining === 0) { exitNow(); return; }
      setShiftAnnouncement(shiftPrompt(remaining));
      clearTimeout(clearTimer);
      clearTimer = setTimeout(() => setShiftAnnouncement(''), SHIFT_WINDOW_MS);
    };
    const onPointerDown = (e: PointerEvent) => counter.onPointerDown(e.shiftKey);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      clearTimeout(clearTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [exitNow]);

  // A page restored from the back-forward cache reloads empty.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (shouldReloadOnPageShow(e.persisted)) window.location.reload();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const renderMessageContent = (content: string) => {
    const parsed = parseServiceContent(content);
    
    if (parsed.isServiceResponse && parsed.services.length > 0) {
      return (
        <div className="space-y-3">
          {parsed.intro && (
            <p className="text-sm leading-relaxed mb-4" style={{ color: SSN_COLORS.text }}>
              {parsed.intro}
            </p>
          )}
          
          <ul role="list" className="space-y-3">
            {parsed.services.map((service, idx) => (
              <li key={idx}>
                <ServiceCardComponent service={service} />
              </li>
            ))}
          </ul>
          
          {parsed.outro && (
            // One line each: how to leave quickly, a sign-off, the closing 999 line.
            <ServiceOutro text={parsed.outro} />
          )}
        </div>
      );
    }
    
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed" style={{ color: SSN_COLORS.text }}>
        <LinkifiedText text={content || ''} />
      </p>
    );
  };

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Street Support assistant"
      tabIndex={-1}
      className={embedded
        ? 'relative w-full h-full bg-white flex flex-col overflow-hidden'
        : 'fixed inset-0 bg-white shadow-2xl flex flex-col overflow-hidden z-50 sm:inset-auto sm:bottom-4 sm:right-4 sm:w-full sm:max-w-[480px] sm:h-[640px] sm:max-h-[90vh] sm:rounded-xl'}
      style={{ border: `1px solid ${SSN_COLORS.grayBorder}` }}
    >
      {/* Exit this page: a hidden link first in the tab order, for screen reader and
          speech recognition users; it shows when it has focus (GOV.UK pattern). */}
      <a
        href={EXIT_URL}
        rel="nofollow noreferrer"
        target="_top"
        onClick={(e) => { e.preventDefault(); exitNow(); }}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-white focus:font-bold focus:rounded"
        style={{ color: '#b10e1e' }}
      >
        Exit this page
      </a>
      <div role="status" aria-live="polite" className="sr-only" data-quick-exit="shift-status">
        {shiftAnnouncement}
      </div>

      {/* Header - SSN teal */}
      <div 
        className={`text-white flex items-center justify-between flex-shrink-0 ${embedded ? 'pl-3 pr-1 py-1' : 'px-4 py-3'}`}
        style={{ backgroundColor: SSN_COLORS.primary }}
      >
        <h2 className={`font-bold ${embedded ? 'text-base' : 'text-lg'}`}>Street Support Assistant</h2>
        <div className={`flex items-center ${embedded ? 'gap-1' : 'gap-2'}`}>
          {/* In the website's panel, the exit is in the header on a desktop or laptop
              (the panel is narrow, but it isn't a phone), and in the bar below on a
              phone or tablet. Outside the panel, by screen width as before. */}
          <button
            type="button"
            onClick={exitNow}
            className={`${embedded ? 'hidden desk:inline-flex px-2.5' : 'hidden sm:inline-flex px-3'} items-center min-h-[44px] min-w-[44px] py-1.5 rounded-lg font-bold text-sm bg-white border-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-400`}
            style={{ color: '#b10e1e', borderColor: '#0b0c0c' }}
          >
            Exit this page
          </button>
          <button
            onClick={handleRestart}
            className={`${embedded ? 'p-2.5' : 'p-3'} hover:bg-white/20 rounded-lg transition-colors ${FOCUS_RING_ON_PRIMARY}`}
            title="Start new conversation"
            aria-label="Start new conversation"
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={handleClose}
            className={`${embedded ? 'p-2.5' : 'p-3'} hover:bg-white/20 rounded-lg transition-colors ${FOCUS_RING_ON_PRIMARY}`}
            title="Close"
            aria-label="Close assistant"
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content - light gray background for contrast */}
      <div
        ref={messagesContainerRef}
        role="log"
        aria-live="polite"
        className={`flex-1 overflow-y-auto ${embedded ? 'p-3' : 'p-4'}`}
        style={{ backgroundColor: SSN_COLORS.grayLight }}
      >
        {/* Welcome Screen */}
        {!conversationStarted && (
          // min-h-full, not h-full: centred content taller than a short panel would
          // otherwise be cut off at the top, out of reach of the scroll.
          <div className={`flex flex-col items-center justify-center min-h-full ${embedded ? 'px-1 py-2' : 'px-4'}`}>
            <p className={`font-bold text-center leading-relaxed ${embedded ? 'text-lg mb-4' : 'text-2xl mb-8'}`} style={{ color: SSN_COLORS.text }}>
              Hello, I'm Street Support Network's assistant! How can I help you today?
            </p>
            <div className={`flex flex-col w-full ${embedded ? 'gap-2' : 'gap-3 max-w-sm'}`}>
              {conversationStarters.map(({ label, starter }, index) => (
                <button
                  key={index}
                  onClick={() => handleStarterClick(starter)}
                  disabled={isLoading}
                  className={`${embedded ? 'px-4 py-3' : 'px-5 py-4'} text-base font-semibold rounded-lg bg-white text-left disabled:opacity-50 shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
                  style={{ 
                    color: SSN_COLORS.text, 
                    border: `1px solid ${SSN_COLORS.grayBorder}`,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {conversationStarted && (
          <div className={embedded ? 'space-y-3' : 'space-y-4'}>
            {messages.map((message, index) => {
              const isLastMessage = index === messages.length - 1;
              
              return (
                <div 
                  key={index} 
                  ref={isLastMessage ? lastMessageRef : null}
                >
                  <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div 
                      className={`rounded-xl ${embedded ? 'max-w-full px-3 py-2.5' : 'max-w-[95%] px-4 py-3'} ${
                        message.role === 'user' ? 'text-white' : ''
                      }`}
                      style={{
                        backgroundColor: message.role === 'user' ? SSN_COLORS.primary : 'white',
                        border: message.role === 'assistant' ? `1px solid ${SSN_COLORS.grayBorder}` : 'none',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
                      }}
                    >
                      <div
                        id={`ssn-va-msg-${index}`}
                        ref={isLastMessage && message.role === 'assistant' ? latestAssistantRef : null}
                        tabIndex={message.role === 'assistant' ? -1 : undefined}
                        className={`relative rounded-sm ${FOCUS_RING}`}
                      >
                        <span className="sr-only">{message.role === 'user' ? 'You said: ' : 'Assistant: '}</span>
                        {message.role === 'assistant'
                          ? renderMessageContent(message.content)
                          : <p className="text-sm font-medium">{message.content}</p>
                        }
                      </div>
                    </div>
                  </div>

                  {/* Quick Replies - clean pill style */}
                  {message.role === 'assistant' && 
                   message.quickReplies && 
                   message.quickReplies.length > 0 && 
                   isLastMessage && 
                   !sessionEnded && (
                    message.multiSelect ? (
                    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your options">
                      {message.quickReplies.map((reply, idx) => {
                        const n = idx + 1;
                        const alone = message.multiSelect!.exclusive.includes(n);
                        const on = ticked.includes(n);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => { if (alone) { void handleQuickReply(reply); } else { toggleTicked(n); } }}
                            disabled={isLoading}
                            aria-pressed={alone ? undefined : on}
                            className={`min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-full disabled:opacity-50 shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
                            style={{
                              color: SSN_COLORS.text,
                              background: on ? SSN_COLORS.mint : '#ffffff',
                              border: `1px solid ${on ? SSN_COLORS.primaryDark : SSN_COLORS.grayBorder}`,
                            }}
                          >
                            {on ? '\u2713 ' : ''}{reply.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => sendTicked(message.quickReplies!)}
                        disabled={isLoading || ticked.length === 0}
                        className={`min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-full disabled:opacity-50 shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
                        style={{ color: '#ffffff', background: SSN_COLORS.primary, border: `1px solid ${SSN_COLORS.primary}` }}
                      >
                        Continue
                      </button>
                    </div>
                    ) : (
                    <div
                      role="group"
                      aria-label="Your options"
                      className="mt-3 flex flex-wrap gap-2"
                    >
                      {message.quickReplies.map((reply, idx) => (
                        <button
                          key={idx}
                          onClick={() => { void handleQuickReply(reply); }}
                          disabled={isLoading}
                          className={`min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-full bg-white disabled:opacity-50 shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
                          style={{ 
                            color: SSN_COLORS.text, 
                            border: `1px solid ${SSN_COLORS.grayBorder}`,
                          }}
                        >
                          {reply.label}
                        </button>
                      ))}
                    </div>
                    )
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex justify-start">
                <div 
                  className="bg-white rounded-xl px-4 py-3"
                  style={{ border: `1px solid ${SSN_COLORS.grayBorder}`, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}
                >
                  <span className="sr-only">Assistant is typing</span>
                  <div className="flex gap-1.5" aria-hidden="true">
                    <div className="w-2.5 h-2.5 rounded-full motion-safe:animate-bounce" style={{ backgroundColor: SSN_COLORS.primary, animationDelay: '0ms' }}></div>
                    <div className="w-2.5 h-2.5 rounded-full motion-safe:animate-bounce" style={{ backgroundColor: SSN_COLORS.primary, animationDelay: '150ms' }}></div>
                    <div className="w-2.5 h-2.5 rounded-full motion-safe:animate-bounce" style={{ backgroundColor: SSN_COLORS.primary, animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Session Ended */}
      {sessionEnded && (
        <div role="status" className="px-4 py-3 bg-gray-100 border-t border-gray-200 text-center">
          <p className="text-sm font-medium" style={{ color: '#555555' }}>
            This conversation has ended.{' '}
            <button 
              onClick={handleRestart} 
              className={`font-bold underline rounded-sm ${FOCUS_RING}`}
              style={{ color: SSN_COLORS.primary }}
            >
              Start a new conversation
            </button>
          </p>
        </div>
      )}

      {/* Help with staying safe (design paper H13): above the message box, so it
          is kept apart from "Exit this page" (in the header on larger screens,
          the bar below the box on phones), and styled as a plain link, not as
          the exit. Not in the exit's tab position. */}
      {conversationStarted && safetyLink && !sessionEnded && (
        <div className="px-3 pt-2 bg-white border-t flex-shrink-0" style={{ borderColor: SSN_COLORS.grayBorder }}>
          <button
            type="button"
            onClick={handleSafetyLink}
            disabled={isLoading}
            className="text-sm font-bold underline py-2 min-h-[44px] focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-400 disabled:opacity-60"
            // The text colour, underlined: the brand teals are below 4.5:1 on
            // white at this size (independent review, 30 November 2026).
            style={{ color: SSN_COLORS.text }}
          >
            Help with staying safe
          </button>
        </div>
      )}

      {/* Input */}
      {conversationStarted && (
        <form onSubmit={handleSubmit} className={`${embedded ? 'px-2.5 py-2' : 'p-3'} bg-white border-t flex-shrink-0`} style={{ borderColor: SSN_COLORS.grayBorder }}>
          {awaitingPostcode && !sessionEnded && (
            <p id="ssn-va-postcode-hint" className="text-sm font-medium mb-2" style={{ color: '#555555' }}>
              Enter your postcode, for example WV1 1AA
            </p>
          )}
          <div className="flex items-center gap-2">
            <label htmlFor="ssn-va-input" className="sr-only">
              {awaitingPostcode ? 'Postcode' : 'Message'}
            </label>
            <input
              ref={inputRef}
              id="ssn-va-input"
              type="text"
              autoComplete={awaitingPostcode ? 'postal-code' : 'off'}
              aria-describedby={awaitingPostcode && !sessionEnded ? 'ssn-va-postcode-hint' : undefined}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={sessionEnded ? 'Conversation ended' : awaitingPostcode ? 'Postcode' : 'Type a message...'}
              disabled={isLoading || sessionEnded}
              className={`flex-1 ${embedded ? 'px-3 py-2' : 'px-4 py-2.5'} min-w-0 rounded-lg disabled:bg-gray-50 disabled:text-gray-400 font-medium ${FOCUS_RING}`}
              style={{ 
                color: SSN_COLORS.text, 
                border: `1px solid ${SSN_COLORS.inputBorder}`,
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = SSN_COLORS.primary}
              onBlur={(e) => e.currentTarget.style.borderColor = SSN_COLORS.inputBorder}
            />
            <button
              type="submit"
              disabled={!inputValue?.trim() || isLoading || sessionEnded}
              aria-label="Send message"
              className={`${embedded ? 'p-2.5' : 'p-3'} text-white rounded-lg disabled:bg-gray-300 transition-colors ${FOCUS_RING}`}
              style={{ backgroundColor: SSN_COLORS.primary }}
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </form>
      )}

      {/* Exit this page on phones: a bar along the bottom (GOV.UK found the top
          too prominent on small screens), kept clear of the message box. */}
      <div className={`${embedded ? 'desk:hidden' : 'sm:hidden'} px-3 pb-3 pt-2 bg-white flex-shrink-0 border-t`} style={{ borderColor: SSN_COLORS.grayBorder }}>
        <button
          type="button"
          onClick={exitNow}
          className="w-full py-2.5 rounded-lg font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-400"
          style={{ backgroundColor: '#b10e1e' }}
        >
          Exit this page
        </button>
      </div>
    </div>
  );
}
