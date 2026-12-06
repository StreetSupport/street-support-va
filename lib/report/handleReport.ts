// Street Support VA: problem reporter, what happens to a report.
//
// The reporter takes no free text and no email address: the person chooses
// what went wrong and, if they tick, attaches a fixed set of their answers.
// No AI is involved. This keeps it inside the VA Analytics Contract (no free
// text outside the feedback exception, no contact details) and the
// Safeguarding Policy (the VA keeps no disclosures), and it is for problems
// with the assistant, not anyone's own situation (Managing Director,
// 6 December 2026, option A).
//
// 1. "Something felt unsafe or upsetting": emailed to the reviewer only, so
//    the assistant's content can be looked at. No GitHub issue, no answers.
// 2. Every other type: a GitHub issue in the private reports repository with
//    the type, any allowed answers, the VA version and the date, and an email
//    to the reviewer with its link. If the issue cannot be created, the email
//    still carries the report.
//
// Organisations and partners report richer problems through the CMS or our
// usual contact routes, not here.

import { attachableAnswers, decodeSessionBlob } from './attachableAnswers';
import { sendReportEmail, type ReportEmail } from './email';
import { buildIssue, createIssue, type ReportMeta } from './github';
import { isReportType, REPORT_TYPE_TEAM_LABEL, type AttachedAnswers, type ReportType } from './types';

export interface ReportInput {
  type: ReportType;
  attach: boolean;
  session: unknown;
}

export type ParseResult = { ok: true; input: ReportInput } | { ok: false; spam?: boolean; error: string };

export function parseReport(body: unknown): ParseResult {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  const b = body as Record<string, unknown>;
  // Hidden field: people never see it, so anything in it came from a bot.
  if (typeof b.website === 'string' && b.website.trim() !== '') return { ok: false, spam: true, error: 'spam' };
  if (!isReportType(b.type)) return { ok: false, error: 'type' };
  // Anything else sent (a description, an email address) is ignored, never used.
  if (b.type === 'UNSAFE') return { ok: true, input: { type: b.type, attach: false, session: undefined } };
  return { ok: true, input: { type: b.type, attach: b.attach === true, session: b.s } };
}

export interface ReportDeps {
  create: typeof createIssue;
  send: typeof sendReportEmail;
  meta: () => ReportMeta;
}

export const defaultDeps: ReportDeps = {
  create: createIssue,
  send: sendReportEmail,
  meta: () => ({
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown',
    date: new Date().toISOString().slice(0, 10),
  }),
};

export type ReportOutcome = { sent: boolean; route: 'safety' | 'structured' };

function answersText(answers: AttachedAnswers | null): string {
  if (!answers) return 'None attached.';
  return Object.entries(answers).map(([k, v]) => `${k}: ${String(v)}`).join('\n');
}

const RETENTION_NOTE = 'This email holds a problem report. Delete it six months after it arrived.';

export async function handleReport(input: ReportInput, deps: ReportDeps = defaultDeps): Promise<ReportOutcome> {
  const meta = deps.meta();
  const typeLabel = REPORT_TYPE_TEAM_LABEL[input.type];

  if (input.type === 'UNSAFE') {
    const email: ReportEmail = {
      subject: 'VA problem report (unsafe or upsetting)',
      text: [
        'Someone chose "Something felt unsafe or upsetting" in the VA problem reporter.',
        'It tells us something in the assistant needs looking at. The reporter takes no description or contact details.',
        '',
        `VA version: ${meta.version}`,
        `Date: ${meta.date}`,
        '',
        RETENTION_NOTE,
      ].join('\n'),
    };
    return { sent: await deps.send(email), route: 'safety' };
  }

  const answers = input.attach ? attachableAnswers(decodeSessionBlob(input.session)) : null;
  const issueUrl = await deps.create(buildIssue({ type: input.type, answers, meta }));
  const email: ReportEmail = {
    subject: 'VA problem report',
    text: [
      `Type: ${typeLabel}`,
      issueUrl ? `Issue: ${issueUrl}` : 'The GitHub issue could not be created, so the report is only in this email.',
      '',
      'Attached answers:',
      answersText(answers),
      '',
      `VA version: ${meta.version}`,
      `Date: ${meta.date}`,
      '',
      RETENTION_NOTE,
    ].join('\n'),
  };
  const emailed = await deps.send(email);
  return { sent: emailed || !!issueUrl, route: 'structured' };
}
