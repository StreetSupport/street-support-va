// Street Support VA: problem reporter, shared types.
//
// The person chooses the type of problem. Nothing in the reporter decides it
// for them, and nothing decides whether a report is about safety: choosing
// "Something felt unsafe or upsetting" sends the report straight to a person,
// with no Claude call and no GitHub issue (Managing Director, 6 December 2026).
//
// The types are backlog item 82's five choices. Their wording is in the
// phrasebank (REPORT_TYPE_QUESTION), in the same order.

export const REPORT_TYPES = ['LISTING', 'FIT', 'BROKEN', 'UNSAFE', 'OTHER'] as const;
export type ReportType = typeof REPORT_TYPES[number];

export function isReportType(value: unknown): value is ReportType {
  return typeof value === 'string' && (REPORT_TYPES as readonly string[]).includes(value);
}

/** Labels for GitHub issues and emails to the team. Not shown to the person. */
export const REPORT_TYPE_TEAM_LABEL: Record<ReportType, string> = {
  LISTING: "A service's details are wrong or out of date",
  FIT: 'A service did not fit',
  BROKEN: 'Something did not work',
  UNSAFE: 'Something felt unsafe or upsetting',
  OTHER: 'Something else',
};

export const MAX_DESCRIPTION_LENGTH = 2000;
export const MAX_EMAIL_LENGTH = 254;

// Plain addresses only: no commas, angle brackets or quotes, which SendGrid
// could refuse as a reply-to, so a report would never send.
export const EMAIL_SHAPE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/** Answers that may go with a report: predefined options only. */
export type AttachedAnswers = Record<string, string | number | boolean>;
