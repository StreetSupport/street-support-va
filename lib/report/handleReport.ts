// Street Support VA: problem reporter, what happens to a report.
//
// 1. "Something felt unsafe or upsetting": emailed to the reviewer only. No
//    Claude call, no GitHub issue, no answers attached.
// 2. No description: a GitHub issue is created with the type, any allowed
//    answers, the VA version and the date, and the reviewer is emailed its link.
//    If the issue cannot be created, the email still carries the report.
// 3. A description: the reviewer is emailed the person's words, Claude's draft
//    if there is one, and a "Create issue" link filled in from the draft.
//    Nothing goes to GitHub until the reviewer submits it.
//
// The person's email address only ever goes in the email to the reviewer.
// Design: Managing Director, 6 December 2026 (option Y), after review.

import { attachableAnswers, decodeSessionBlob } from './attachableAnswers';
import { draftReport, type ReportDraft } from './draft';
import { sendReportEmail, type ReportEmail } from './email';
import { buildIssue, createIssue, newIssueUrl, type ReportMeta } from './github';
import { scrub } from './scrub';
import {
  EMAIL_SHAPE,
  isReportType,
  MAX_DESCRIPTION_LENGTH,
  MAX_EMAIL_LENGTH,
  REPORT_TYPE_TEAM_LABEL,
  type AttachedAnswers,
  type ReportType,
} from './types';

export interface ReportInput {
  type: ReportType;
  description: string;
  email: string | null;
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
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  if (description.length > MAX_DESCRIPTION_LENGTH) return { ok: false, error: 'description' };
  const rawEmail = typeof b.email === 'string' ? b.email.trim() : '';
  if (rawEmail && (rawEmail.length > MAX_EMAIL_LENGTH || !EMAIL_SHAPE.test(rawEmail))) return { ok: false, error: 'email' };
  return {
    ok: true,
    input: {
      type: b.type,
      description,
      email: rawEmail || null,
      attach: b.attach === true,
      session: b.s,
    },
  };
}

export interface ReportDeps {
  draft: typeof draftReport;
  create: typeof createIssue;
  send: typeof sendReportEmail;
  meta: () => ReportMeta;
}

export const defaultDeps: ReportDeps = {
  draft: draftReport,
  create: createIssue,
  send: sendReportEmail,
  meta: () => ({
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown',
    date: new Date().toISOString().slice(0, 10),
  }),
};

export type ReportOutcome = { sent: boolean; route: 'safety' | 'structured' | 'review' };

function answersText(answers: AttachedAnswers | null): string {
  if (!answers) return 'None attached.';
  return Object.entries(answers).map(([k, v]) => `${k}: ${String(v)}`).join('\n');
}

function replyLines(email: string | null): string {
  return email
    ? `Reply address (for a reply only, not to be copied into GitHub): ${email}`
    : 'No reply address given.';
}

const RETENTION_NOTE = 'This email holds a problem report. Delete it six months after it arrived.';

export async function handleReport(input: ReportInput, deps: ReportDeps = defaultDeps): Promise<ReportOutcome> {
  const meta = deps.meta();
  const typeLabel = REPORT_TYPE_TEAM_LABEL[input.type];
  const replyTo = input.email ?? undefined;

  // 1. Safety: straight to a person. Nothing else happens to it.
  if (input.type === 'UNSAFE') {
    const email: ReportEmail = {
      subject: 'VA problem report (safety)',
      replyTo,
      text: [
        'Someone chose "Something felt unsafe or upsetting" in the VA problem reporter.',
        'It has not been sent to Claude or GitHub.',
        '',
        'What they wrote:',
        input.description || '(nothing written)',
        '',
        replyLines(input.email),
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

  // 2. No description: structured fields only, so the issue is created now.
  if (!input.description) {
    const issueUrl = await deps.create(buildIssue({ type: input.type, answers, meta }));
    const email: ReportEmail = {
      subject: 'VA problem report',
      replyTo,
      text: [
        `Type: ${typeLabel}`,
        'No description was given.',
        issueUrl ? `Issue: ${issueUrl}` : 'The GitHub issue could not be created, so the report is only in this email.',
        '',
        'Attached answers:',
        answersText(answers),
        '',
        replyLines(input.email),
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

  // 3. A description: the reviewer decides what, if anything, goes to GitHub.
  const draft: ReportDraft | null = await deps.draft(input.description, input.type);
  const draftIssue = buildIssue({
    type: draft?.type ?? input.type,
    answers,
    meta,
    title: draft?.title,
    summary: draft ? scrub(draft.summary) : undefined,
  });
  const link = newIssueUrl(draftIssue);
  const email: ReportEmail = {
    subject: 'VA problem report',
    replyTo,
    text: [
      `Type chosen: ${typeLabel}`,
      '',
      'What they wrote (not in GitHub):',
      input.description,
      '',
      draft
        ? [
            "Claude's draft for an issue (check it before using it):",
            `Suggested type: ${REPORT_TYPE_TEAM_LABEL[draft.type]}`,
            `Title: ${draft.title}`,
            `Summary: ${draft.summary}`,
          ].join('\n')
        : 'No draft: Claude was not available. Write the issue yourself if one is needed.',
      '',
      link
        ? `Create issue (opens GitHub filled in; nothing is created until you submit it):\n${link}`
        : 'REPORT_GITHUB_REPO is not set, so there is no Create issue link.',
      '',
      'Attached answers:',
      answersText(answers),
      '',
      replyLines(input.email),
      '',
      `VA version: ${meta.version}`,
      `Date: ${meta.date}`,
      '',
      RETENTION_NOTE,
    ].join('\n'),
  };
  return { sent: await deps.send(email), route: 'review' };
}
