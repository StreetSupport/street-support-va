// Street Support VA: problem reporter, GitHub issues.
//
// Issues go to a private repository that holds nothing but VA reports
// (REPORT_GITHUB_REPO), never to this repository, which is public. The token
// (REPORT_GITHUB_TOKEN) is a fine-grained token for that repository only, made
// from an account used only for reports. Issues: read and write also lets it
// read, edit and close every issue there, so keep the account to this one job. No coding
// agent or other workflow should run on that repository apart from the
// six-month delete (ops/va-reports), which deletes every issue older than six
// months, labelled or not.
//
// An issue holds the type, any allowed answers, the VA version and the date.
// Reports hold no free text or contact details.

import type { AttachedAnswers, ReportType } from './types';
import { REPORT_TYPE_TEAM_LABEL } from './types';

export interface IssueContent {
  title: string;
  body: string;
  labels: string[];
}

export interface ReportMeta {
  version: string;
  date: string; // YYYY-MM-DD
}

export function reportLabels(type: ReportType): string[] {
  return ['va-report', `va-report:${type.toLowerCase()}`];
}

function answersSection(answers: AttachedAnswers | null): string {
  if (!answers) return '_No answers attached._';
  const rows = Object.entries(answers).map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, '/')} |`);
  return ['| Field | Value |', '|---|---|', ...rows].join('\n');
}

const FOOTER = [
  '---',
  'Reported through the VA problem reporter. Do not copy anything from this issue into a public pull request or the VA repository.',
  'Deleted automatically six months after it was opened.',
].join('\n');

export function buildIssue(input: {
  type: ReportType;
  answers: AttachedAnswers | null;
  meta: ReportMeta;
}): IssueContent {
  const typeLabel = REPORT_TYPE_TEAM_LABEL[input.type];
  const body = [
    `**Type:** ${typeLabel}`,
    '',
    '**Attached answers**',
    answersSection(input.answers),
    '',
    `**VA version:** ${input.meta.version}`,
    `**Date:** ${input.meta.date}`,
    '',
    FOOTER,
  ].join('\n');
  return {
    title: `VA report: ${typeLabel}`,
    body,
    labels: reportLabels(input.type),
  };
}

function repo(): string | null {
  const r = process.env.REPORT_GITHUB_REPO?.trim();
  return r && /^[\w.-]+\/[\w.-]+$/.test(r) ? r : null;
}

/** Create an issue. Returns its web address, or null if it could not be created. */
export async function createIssue(content: IssueContent, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const r = repo();
  const token = process.env.REPORT_GITHUB_TOKEN?.trim();
  if (!r || !token) {
    console.error('[VA] Report issue not created: REPORT_GITHUB_REPO or REPORT_GITHUB_TOKEN is not set.');
    return null;
  }
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${r}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'street-support-va-reporter',
      },
      body: JSON.stringify(content),
    });
    if (!res.ok) {
      console.error(`[VA] Report issue not created: GitHub returned ${res.status}.`);
      return null;
    }
    const data = await res.json() as { html_url?: string };
    return typeof data.html_url === 'string' ? data.html_url : null;
  } catch {
    console.error('[VA] Report issue not created: request failed.');
    return null;
  }
}
