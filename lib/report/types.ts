// Street Support VA: problem reporter, shared types.
//
// The person chooses the type of problem. Nothing in the reporter decides it
// for them, and nothing decides whether a report is about safety.
//
// The reporter takes no free text and no email address, for any type: it is a
// channel for problems with the assistant, not for anyone's own situation
// (Managing Director, 6 December 2026, option A). "Something felt unsafe or
// upsetting" goes to the reviewer only, with no GitHub issue.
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
  FIT: "The services shown didn't match the answers given",
  BROKEN: 'Something did not work',
  UNSAFE: 'Something felt unsafe or upsetting',
  OTHER: 'Something else',
};

/** Answers that may go with a report: predefined options only. */
export type AttachedAnswers = Record<string, string | number | boolean>;
