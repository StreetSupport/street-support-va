/**
 * Street Support VA - problem reporter
 *
 * Design: Managing Director, 6 December 2026 (option Y), after review.
 * - "Something felt unsafe or upsetting" goes to a person only: no Claude call,
 *   no GitHub issue, no answers attached.
 * - A report with no description creates an issue with structured fields only.
 * - A report with a description never creates an issue automatically.
 * - The person's email address never goes into an issue or a link.
 * - Answers are attached only from the allow-list, and never if the
 *   conversation touched the Safety route or a crisis exit.
 * - If Claude fails, the email still goes.
 *
 * All inputs below are made up for the tests.
 */

import { attachableAnswers, canAttachAnswers, decodeSessionBlob, touchedSafety } from '../lib/report/attachableAnswers';
import { scrub } from '../lib/report/scrub';
import { handleReport, parseReport, type ReportDeps, type ReportInput } from '../lib/report/handleReport';
import { buildIssue, createIssue, newIssueUrl, type IssueContent } from '../lib/report/github';
import { sendReportEmail } from '../lib/report/email';
import { draftReport } from '../lib/report/draft';
import { setClaudeClientForTests, type ClaudeClient } from '../lib/claudeClassifiers';
import type { ReportEmail } from '../lib/report/email';
import { phrasebank } from '../lib/phrasebank';
import { REPORT_TYPES } from '../lib/report/types';

const EMAIL = 'someone@example.org';

function blob(session: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(session)).toString('base64');
}

const ordinarySession = {
  routeType: 'FULL',
  intentType: 'SERVICES',
  v4Option: 'housing',
  v4Choice: null,
  supportNeed: 'Emergency Housing',
  currentGate: 'TERMINAL_ADDITIONAL_NEEDS',
  terminalOutcome: null,
  jurisdiction: 'ENGLAND',
  localAuthority: 'Walsall',
  preferredName: 'Sam',
  accessLocation: 'WS1 1AA',
  latitude: 52.58,
  ethnicity: 'some answer',
  mentalHealth: 'some answer',
  immigrationStatus: 'some answer',
  safeguardingTriggered: false,
};

function fakeDeps(overrides: Partial<ReportDeps> = {}) {
  const issues: IssueContent[] = [];
  const emails: ReportEmail[] = [];
  const draft = jest.fn(() => Promise.resolve({ type: 'BROKEN' as const, title: 'Results did not load', summary: 'The results screen stayed blank after choosing housing.' }));
  const deps: ReportDeps = {
    draft,
    create: jest.fn((c: IssueContent) => { issues.push(c); return Promise.resolve('https://github.com/org/va-reports/issues/1'); }),
    send: jest.fn((e: ReportEmail) => { emails.push(e); return Promise.resolve(true); }),
    meta: () => ({ version: 'abc1234', date: '2026-12-06' }),
    ...overrides,
  };
  return { deps, issues, emails, draft };
}

function input(over: Partial<ReportInput>): ReportInput {
  return { type: 'BROKEN', description: '', email: null, attach: false, session: undefined, ...over };
}

beforeEach(() => {
  process.env.REPORT_GITHUB_REPO = 'org/va-reports';
});

describe('safety reports', () => {
  test('go to a person only: no Claude, no issue, no answers', async () => {
    const { deps, issues, emails, draft } = fakeDeps();
    const out = await handleReport(input({ type: 'UNSAFE', description: 'Made-up text', email: EMAIL, attach: true, session: blob(ordinarySession) }), deps);
    expect(out).toEqual({ sent: true, route: 'safety' });
    expect(draft).not.toHaveBeenCalled();
    expect(deps.create).not.toHaveBeenCalled();
    expect(issues).toHaveLength(0);
    expect(emails).toHaveLength(1);
    expect(emails[0].subject).toBe('VA problem report (safety)');
    expect(emails[0].text).toContain('Made-up text');
    expect(emails[0].text).not.toContain('Walsall');
    expect(emails[0].text).not.toContain('localAuthority');
    expect(emails[0].text).not.toMatch(/https:\/\/github\.com/);
  });

  test('report as not sent if the email fails', async () => {
    const { deps } = fakeDeps({ send: jest.fn(() => Promise.resolve(false)) });
    const out = await handleReport(input({ type: 'UNSAFE' }), deps);
    expect(out.sent).toBe(false);
  });
});

describe('reports with no description', () => {
  test('create an issue with structured fields only, and email its link', async () => {
    const { deps, issues, emails, draft } = fakeDeps();
    await handleReport(input({ type: 'LISTING', email: EMAIL, attach: true, session: blob(ordinarySession) }), deps);
    expect(draft).not.toHaveBeenCalled();
    expect(issues).toHaveLength(1);
    expect(issues[0].labels).toEqual(['va-report', 'va-report:listing']);
    expect(issues[0].body).toContain('| localAuthority | Walsall |');
    expect(issues[0].body).not.toContain(EMAIL);
    expect(issues[0].body).not.toContain('Sam');
    expect(issues[0].body).not.toContain('WS1');
    expect(issues[0].body).not.toContain('ethnicity');
    expect(emails[0].text).toContain('https://github.com/org/va-reports/issues/1');
    expect(emails[0].replyTo).toBe(EMAIL);
  });

  test('still email the report if the issue cannot be created', async () => {
    const { deps, emails } = fakeDeps({ create: jest.fn(() => Promise.resolve(null)) });
    const out = await handleReport(input({ type: 'BROKEN' }), deps);
    expect(out.sent).toBe(true);
    expect(emails[0].text).toContain('could not be created');
  });
});

describe('reports with a description', () => {
  test('never create an issue automatically; the reviewer gets a Create issue link', async () => {
    const { deps, emails, draft } = fakeDeps();
    await handleReport(input({ type: 'BROKEN', description: 'Made-up: it broke. Email me at ' + EMAIL, email: EMAIL }), deps);
    expect(deps.create).not.toHaveBeenCalled();
    expect(draft).toHaveBeenCalledTimes(1);
    expect(emails).toHaveLength(1);
    const text = emails[0].text;
    expect(text).toContain('Made-up: it broke.');
    const link = text.split('\n').find(l => l.startsWith('https://github.com/org/va-reports/issues/new?'));
    expect(link).toBeDefined();
    const params = new URL(link!).searchParams;
    expect(params.get('title')).toBe('Results did not load');
    expect(params.get('labels')).toBe('va-report,va-report:broken');
    expect(link).not.toContain(encodeURIComponent(EMAIL));
    expect(params.get('body')).not.toContain(EMAIL);
    expect(params.get('body')).not.toContain('it broke');
  });

  test('if Claude fails, the email still goes, without a draft', async () => {
    const { deps, emails } = fakeDeps({ draft: jest.fn(() => Promise.resolve(null)) });
    const out = await handleReport(input({ type: 'OTHER', description: 'Made-up words' }), deps);
    expect(out).toEqual({ sent: true, route: 'review' });
    expect(emails[0].text).toContain('No draft');
    expect(emails[0].text).toContain('Made-up words');
  });

  test("Claude's draft is scrubbed before it goes into the link", async () => {
    const { deps, emails } = fakeDeps({
      draft: jest.fn(() => Promise.resolve({ type: 'BROKEN' as const, title: 'T', summary: 'Call 07700 900123 or ' + EMAIL })),
    });
    await handleReport(input({ type: 'BROKEN', description: 'x' }), deps);
    const link = emails[0].text.split('\n').find(l => l.startsWith('https://github.com/'))!;
    const body = new URL(link).searchParams.get('body')!;
    expect(body).not.toContain('07700');
    expect(body).not.toContain(EMAIL);
  });
});

describe('draftReport', () => {
  afterEach(() => setClaudeClientForTests(null));

  test('sends Claude the scrubbed description, never the email or phone', async () => {
    const create = jest.fn((_args: { messages: Array<{ content: string }> }) => Promise.resolve({
      content: [{ type: 'text', text: '{"type":"FIT","title":"Wrong area","summary":"Results were for the wrong council."}' }],
    }));
    setClaudeClientForTests({ messages: { create } } as unknown as ClaudeClient);
    const d = await draftReport(`Made-up. Reach me on ${EMAIL} or 07700 900123, postcode WS1 1AA`, 'BROKEN');
    expect(d).toEqual({ type: 'FIT', title: 'Wrong area', summary: 'Results were for the wrong council.' });
    const sent = create.mock.calls[0][0].messages[0].content;
    expect(sent).not.toContain(EMAIL);
    expect(sent).not.toContain('07700');
    expect(sent).not.toContain('WS1 1AA');
  });

  test('returns null when the call fails, and logs nothing typed', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    setClaudeClientForTests({ messages: { create: jest.fn(() => Promise.reject(new Error('down'))) } } as unknown as ClaudeClient);
    expect(await draftReport('Made-up private words', 'OTHER')).toBeNull();
    expect(spy.mock.calls.flat().join(' ')).not.toContain('private words');
    spy.mockRestore();
  });

  test('never suggests UNSAFE, even if asked to', async () => {
    setClaudeClientForTests({ messages: { create: jest.fn(() => Promise.resolve({ content: [{ type: 'text', text: '{"type":"UNSAFE","title":"t","summary":"s"}' }] })) } } as unknown as ClaudeClient);
    const d = await draftReport('x', 'OTHER');
    expect(d?.type).toBe('OTHER');
  });
});

describe('attached answers', () => {
  test('only allow-listed fields', () => {
    expect(attachableAnswers(ordinarySession as never)).toEqual({
      routeType: 'FULL',
      intentType: 'SERVICES',
      v4Option: 'housing',
      jurisdiction: 'ENGLAND',
      localAuthority: 'Walsall',
    });
  });

  test.each(['health', 'immigration'])('never attaches v4Option %s, the second-screen choice or supportNeed', (opt) => {
    const s = { ...ordinarySession, v4Option: opt, v4Choice: 'Mental health', supportNeed: `V4:${opt}:Mental health` };
    const a = attachableAnswers(s as never)!;
    expect(a.v4Option).toBeUndefined();
    expect(JSON.stringify(a)).not.toContain('Mental health');
  });

  test.each([
    ['v4Option safety', { v4Option: 'safety' }],
    ['supportNeed V4:safety', { supportNeed: 'V4:safety' }],
    ['safeguardingTriggered', { safeguardingTriggered: true }],
    ['safetyHarm set', { safetyHarm: 'OTHER' }],
    ['SAFETY_ gate', { currentGate: 'SAFETY_TYPE_OF_HARM' }],
    ['CRISIS_ gate', { currentGate: 'CRISIS_FIRE_FLOOD_LOCATION' }],
    ['GATE0_CRISIS gate', { currentGate: 'GATE0_CRISIS_DANGER' }],
    ['domestic abuse question', { currentGate: 'DV_GENDER_ASK' }],
    ['sexual violence question', { currentGate: 'SA_GENDER_ASK' }],
    ['escalation', { currentGate: 'ESCALATION_LEVEL_1' }],
    ['a domestic abuse answer', { dvChildren: true, currentGate: 'TERMINAL_ADDITIONAL_NEEDS' }],
    ['safeguardingType set', { safeguardingType: 'HEALTH_CRISIS' }],
  ])('nothing attached when %s', (_name, extra) => {
    const s = { ...ordinarySession, ...extra };
    expect(touchedSafety(s as never)).toBe(true);
    expect(canAttachAnswers(s as never)).toBe(false);
    expect(attachableAnswers(s as never)).toBeNull();
  });

  test('the server ignores attach when the session touched Safety', async () => {
    const { deps, issues } = fakeDeps();
    await handleReport(input({ type: 'BROKEN', attach: true, session: blob({ ...ordinarySession, v4Option: 'safety' }) }), deps);
    expect(issues[0].body).toContain('No answers attached');
  });

  test('nothing attached unless the person ticked', async () => {
    const { deps, issues } = fakeDeps();
    await handleReport(input({ type: 'BROKEN', attach: false, session: blob(ordinarySession) }), deps);
    expect(issues[0].body).toContain('No answers attached');
  });

  test('never attaches the question name, whatever it is', () => {
    for (const gate of ['C3Q8_MENTAL_HEALTH', 'C3Q1_IMMIGRATION_STATUS', 'C3Q9_CRIMINAL_CONVICTIONS', 'B7D_4A_PREVENTION_SAFEGUARDING_FOLLOW_UP']) {
      const a = attachableAnswers({ ...ordinarySession, currentGate: gate } as never);
      expect(JSON.stringify(a)).not.toContain(gate);
    }
  });

  test.each(['Advice:Immigration', 'Advice:Health'])('never attaches %s', (sub) => {
    const a = attachableAnswers({ ...ordinarySession, adviceSubcategory: sub } as never)!;
    expect(a.adviceSubcategory).toBeUndefined();
  });

  test('checks values, not just field names: a tampered session attaches nothing typed', async () => {
    const tampered = {
      routeType: 'FULL\n## injected',
      intentType: 'see https://example.org',
      jurisdiction: 'ENGLAND',
      localAuthority: 'Walsall\n| x | [link](https://example.org) |',
      v4Option: 'housing <b>',
      terminalOutcome: 'anything at all',
    };
    expect(attachableAnswers(tampered as never)).toEqual({ jurisdiction: 'ENGLAND' });
    const { deps, issues } = fakeDeps();
    await handleReport(input({ type: 'BROKEN', attach: true, session: blob(tampered) }), deps);
    expect(issues[0].body).not.toContain('injected');
    expect(issues[0].body).not.toContain('example.org');
  });

  test('a broken session blob attaches nothing', () => {
    expect(decodeSessionBlob('not base64 json')).toBeNull();
    expect(attachableAnswers(decodeSessionBlob(42))).toBeNull();
  });
});

describe('parseReport', () => {
  test('a filled hidden field is treated as spam', () => {
    expect(parseReport({ type: 'BROKEN', website: 'x' })).toEqual({ ok: false, spam: true, error: 'spam' });
  });
  test('rejects an unknown type, a long description and a bad email', () => {
    expect(parseReport({ type: 'NOPE' }).ok).toBe(false);
    expect(parseReport({ type: 'BROKEN', description: 'a'.repeat(2001) }).ok).toBe(false);
    expect(parseReport({ type: 'BROKEN', email: 'not an email' }).ok).toBe(false);
    for (const bad of ['me@example.org,', '<me@example.org>', '"me"@example.org', 'me@example.org other@example.org']) {
      expect(parseReport({ type: 'BROKEN', email: bad }).ok).toBe(false);
    }
    expect(parseReport({ type: 'BROKEN', email: 'first.last+va@example.co.uk' }).ok).toBe(true);
  });
  test('attach is only true when sent as true', () => {
    const r = parseReport({ type: 'BROKEN', attach: 'yes' });
    expect(r.ok && r.input.attach).toBe(false);
  });
});

describe('scrub', () => {
  test.each([
    ['an email', `write to ${EMAIL} please`, '[email removed]'],
    ['a mobile', 'call 07700 900123', '[phone removed]'],
    ['an international number', 'call +44 7700 900123', '[phone removed]'],
    ['a landline', 'ring 0121 496 0000', '[phone removed]'],
    ['a postcode', 'near B1 1AA today', '[postcode removed]'],
    ['a postcode without a space', 'near WS11AA today', '[postcode removed]'],
  ])('removes %s', (_name, text, marker) => {
    expect(scrub(text)).toContain(marker);
  });
  test('leaves ordinary words alone', () => {
    expect(scrub('The results page was blank after step 3')).toBe('The results page was blank after step 3');
  });
});

describe('issue content and wording', () => {
  test('the Create issue link needs the repo setting', () => {
    delete process.env.REPORT_GITHUB_REPO;
    expect(newIssueUrl(buildIssue({ type: 'OTHER', answers: null, meta: { version: 'v', date: 'd' } }))).toBeNull();
  });
  test('the phrasebank has one type option per report type', () => {
    expect(phrasebank.REPORT_TYPE_QUESTION.options).toHaveLength(REPORT_TYPES.length);
    expect(phrasebank.REPORT_TYPE_QUESTION.options![REPORT_TYPES.indexOf('UNSAFE')]).toBe('Something felt unsafe or upsetting');
  });
  test('the safety confirmation gives only the 999 line from the Safety route', () => {
    expect(phrasebank.REPORT_SENT_SAFETY.text).toContain('If you are in danger right now, call 999.');
    expect(phrasebank.SAFETY_TYPE_OF_HARM.text).toContain('If you are in danger right now, call 999.');
  });
});

describe('GitHub and SendGrid calls', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });

  test('createIssue sends only the issue content, to the reports repo', async () => {
    process.env.REPORT_GITHUB_TOKEN = 'test-token';
    const fetchMock = jest.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response(JSON.stringify({ html_url: 'https://github.com/org/va-reports/issues/9' }), { status: 201 })));
    const content = buildIssue({ type: 'FIT', answers: { jurisdiction: 'ENGLAND' }, meta: { version: 'v', date: 'd' } });
    const url = await createIssue(content, fetchMock as unknown as typeof fetch);
    expect(url).toBe('https://github.com/org/va-reports/issues/9');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.github.com/repos/org/va-reports/issues');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual(content);
  });

  test('createIssue returns null without a token, and on an error', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    delete process.env.REPORT_GITHUB_TOKEN;
    expect(await createIssue(buildIssue({ type: 'FIT', answers: null, meta: { version: 'v', date: 'd' } }))).toBeNull();
    process.env.REPORT_GITHUB_TOKEN = 't';
    const failing = jest.fn(() => Promise.resolve(new Response('', { status: 403 })));
    expect(await createIssue(buildIssue({ type: 'FIT', answers: null, meta: { version: 'v', date: 'd' } }), failing as unknown as typeof fetch)).toBeNull();
    spy.mockRestore();
  });

  test('sendReportEmail puts the reply address only in reply_to, with tracking off', async () => {
    Object.assign(process.env, { SENDGRID_API_KEY: 'k', REPORT_EMAIL_TO: 'reviewer@example.org', REPORT_EMAIL_FROM: 'va@example.org' });
    const fetchMock = jest.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response('', { status: 202 })));
    expect(await sendReportEmail({ subject: 'VA problem report', text: 'body', replyTo: EMAIL }, fetchMock as unknown as typeof fetch)).toBe(true);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sent.reply_to).toEqual({ email: EMAIL });
    expect(sent.personalizations).toEqual([{ to: [{ email: 'reviewer@example.org' }] }]);
    expect(sent.subject).toBe('VA problem report');
    expect(sent.tracking_settings.click_tracking.enable).toBe(false);
  });
});

describe('the endpoint', () => {
  const { POST } = jest.requireActual<typeof import('../app/api/report/route')>('../app/api/report/route');
  const { NextRequest } = jest.requireActual<typeof import('next/server')>('next/server');
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; jest.restoreAllMocks(); });

  function req(body: unknown) {
    return new NextRequest('http://localhost/api/report', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  }

  test('a bot filling the hidden field gets ok and nothing is sent', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    const res = await POST(req({ type: 'UNSAFE', website: 'spam' }));
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('a bad request gets 400', async () => {
    const res = await POST(req({ type: 'NOPE' }));
    expect(res.status).toBe(400);
  });

  test('a safety report that cannot be emailed gets 502, so the person can try again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    delete process.env.SENDGRID_API_KEY;
    const res = await POST(req({ type: 'UNSAFE', description: 'Made-up' }));
    expect(res.status).toBe(502);
  });
});
