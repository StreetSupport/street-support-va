/**
 * Street Support VA - problem reporter
 *
 * Option A (Managing Director, 6 December 2026): fixed choices only. No free
 * text, no email address, no AI. The reporter is for problems with the
 * assistant, not anyone's own situation.
 * - "Something felt unsafe or upsetting" is emailed to the reviewer only: no
 *   GitHub issue, no answers.
 * - Every other type creates an issue with the type and allowed answers.
 * - Anything typed or any email address sent to the endpoint is ignored.
 * - Answers: a value-checked allow-list, nothing if the conversation touched
 *   Safety, a crisis exit or a domestic abuse or sexual violence question.
 *   The browser sends only the allowed answers, never the session ID.
 *
 * All inputs below are made up for the tests.
 */

import { attachableAnswers, canAttachAnswers, decodeSessionBlob, sessionForReport, touchedSafety } from '../lib/report/attachableAnswers';
import { handleReport, parseReport, type ReportDeps, type ReportInput } from '../lib/report/handleReport';
import { buildIssue, createIssue, type IssueContent } from '../lib/report/github';
import { sendReportEmail, type ReportEmail } from '../lib/report/email';
import { phrasebank } from '../lib/phrasebank';
import { REPORT_TYPES } from '../lib/report/types';

const EMAIL = 'someone@example.org';

function blob(session: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(session)).toString('base64');
}

const ordinarySession = {
  sessionId: 'session-abc-123',
  timestampStart: '2026-12-06T10:00:00Z',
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
  safeguardingTriggered: false,
};

function fakeDeps(overrides: Partial<ReportDeps> = {}) {
  const issues: IssueContent[] = [];
  const emails: ReportEmail[] = [];
  const deps: ReportDeps = {
    create: jest.fn((c: IssueContent) => { issues.push(c); return Promise.resolve('https://github.com/org/va-reports/issues/1'); }),
    send: jest.fn((e: ReportEmail) => { emails.push(e); return Promise.resolve(true); }),
    meta: () => ({ version: 'abc1234', date: '2026-12-06' }),
    ...overrides,
  };
  return { deps, issues, emails };
}

function parsed(body: Record<string, unknown>): ReportInput {
  const r = parseReport(body);
  if (!r.ok) throw new Error(`not ok: ${r.error}`);
  return r.input;
}

beforeEach(() => {
  process.env.REPORT_GITHUB_REPO = 'org/va-reports';
});

describe('no free text, no email address', () => {
  test('anything typed or any email address sent is dropped, for every type', async () => {
    for (const type of REPORT_TYPES) {
      const { deps, issues, emails } = fakeDeps();
      const input = parsed({ type, description: 'Made-up private words', email: EMAIL, attach: true, s: sessionForReport(blob(ordinarySession)) });
      expect(Object.keys(input).sort()).toEqual(['attach', 'session', 'type']);
      await handleReport(input, deps);
      const everything = JSON.stringify({ issues, emails });
      expect(everything).not.toContain('Made-up private words');
      expect(everything).not.toContain(EMAIL);
    }
  });

  test('the panel wording invites no description of anyone\'s own situation and promises no reply', () => {
    for (const key of ['REPORT_DESCRIPTION_LABEL', 'REPORT_EMAIL_LABEL', 'REPORT_EMAIL_HINT']) {
      expect(phrasebank[key]).toBeUndefined();
    }
    expect(phrasebank.REPORT_INTRO.text).toContain("We can't help with your own situation here.");
    expect(phrasebank.REPORT_SENT.text).toContain("we can't reply to them");
    expect(phrasebank.REPORT_SENT_SAFETY.text).toContain("we can't reply to them");
    expect(phrasebank.REPORT_SENT_SAFETY.text).toContain('If you are in danger right now, call 999.');
    expect(phrasebank.SAFETY_TYPE_OF_HARM.text).toContain('If you are in danger right now, call 999.');
  });
});

describe('unsafe or upsetting', () => {
  test('emailed to the reviewer only: no issue, no answers', async () => {
    const { deps, issues, emails } = fakeDeps();
    const out = await handleReport(parsed({ type: 'UNSAFE', attach: true, s: sessionForReport(blob(ordinarySession)) }), deps);
    expect(out).toEqual({ sent: true, route: 'safety' });
    expect(deps.create).not.toHaveBeenCalled();
    expect(issues).toHaveLength(0);
    expect(emails).toHaveLength(1);
    expect(emails[0].subject).toBe('VA problem report (unsafe or upsetting)');
    expect(emails[0].text).not.toContain('Walsall');
  });

  test('a crafted unsafe report with junk fields is still accepted and still carries nothing', () => {
    const r = parseReport({ type: 'UNSAFE', email: 'not an email', description: 'x'.repeat(5000) });
    expect(r).toEqual({ ok: true, input: { type: 'UNSAFE', attach: false, session: undefined } });
  });

  test('reports as not sent if the email fails, so the person can try again', async () => {
    const { deps } = fakeDeps({ send: jest.fn(() => Promise.resolve(false)) });
    expect((await handleReport(parsed({ type: 'UNSAFE' }), deps)).sent).toBe(false);
  });
});

describe('other types', () => {
  test('create an issue with the type and allowed answers, and email its link', async () => {
    const { deps, issues, emails } = fakeDeps();
    await handleReport(parsed({ type: 'LISTING', attach: true, s: sessionForReport(blob(ordinarySession)) }), deps);
    expect(issues).toHaveLength(1);
    expect(issues[0].labels).toEqual(['va-report', 'va-report:listing']);
    expect(issues[0].body).toContain('| routeType | FULL |');
    for (const leak of ['session-abc-123', 'Sam', 'WS1', '52.58', 'Walsall', 'ethnicity', 'mentalHealth', 'Emergency Housing']) {
      expect(issues[0].body).not.toContain(leak);
      expect(emails[0].text).not.toContain(leak);
    }
    expect(emails[0].text).toContain('https://github.com/org/va-reports/issues/1');
  });

  test('still email the report if the issue cannot be created', async () => {
    const { deps, emails } = fakeDeps({ create: jest.fn(() => Promise.resolve(null)) });
    const out = await handleReport(parsed({ type: 'BROKEN' }), deps);
    expect(out.sent).toBe(true);
    expect(emails[0].text).toContain('could not be created');
  });

  test('nothing attached unless the person ticked', async () => {
    const { deps, issues } = fakeDeps();
    await handleReport(parsed({ type: 'BROKEN', attach: false, s: sessionForReport(blob(ordinarySession)) }), deps);
    expect(issues[0].body).toContain('No answers attached');
  });
});

describe('what the browser sends', () => {
  test('only the allowed answers: no session ID, name, location or other answers', () => {
    const sent = decodeSessionBlob(sessionForReport(blob(ordinarySession)))!;
    expect(sent).toEqual({ routeType: 'FULL', intentType: 'SERVICES', v4Option: 'housing' });
  });

  test('nothing at all if the session touched Safety', () => {
    expect(sessionForReport(blob({ ...ordinarySession, v4Option: 'safety' }))).toBeUndefined();
  });

  test('if a raw session is sent anyway, the server still keeps only allowed answers', async () => {
    const { deps, issues } = fakeDeps();
    await handleReport(parsed({ type: 'BROKEN', attach: true, s: blob(ordinarySession) }), deps);
    expect(issues[0].body).not.toContain('session-abc-123');
    expect(issues[0].body).not.toContain('Sam');
    expect(issues[0].body).toContain('| routeType | FULL |');
    expect(issues[0].body).not.toContain('jurisdiction');
  });
});

describe('attached answers', () => {
  test.each([
    ['v4Option safety', { v4Option: 'safety' }],
    ['supportNeed V4:safety', { supportNeed: 'V4:safety' }],
    ['safeguardingTriggered', { safeguardingTriggered: true }],
    ['safeguardingType set', { safeguardingType: 'HEALTH_CRISIS' }],
    ['safetyHarm set', { safetyHarm: 'OTHER' }],
    ['a domestic abuse answer', { dvChildren: true }],
    ['SAFETY_ gate', { currentGate: 'SAFETY_TYPE_OF_HARM' }],
    ['CRISIS_ gate', { currentGate: 'CRISIS_FIRE_FLOOD_LOCATION' }],
    ['GATE0_CRISIS gate', { currentGate: 'GATE0_CRISIS_DANGER' }],
    ['domestic abuse question', { currentGate: 'DV_GENDER_ASK' }],
    ['sexual violence question', { currentGate: 'SA_GENDER_ASK' }],
    ['escalation', { currentGate: 'ESCALATION_LEVEL_1' }],
    ['the disclosure check, declined', { safetyCheckDeclined: ['abuse'] }],
    ['the disclosure check, pending', { safetyCheckPending: ['abuse'] }],
    ['the disclosure check switched who they came as', { safetyCheckCameAs: 'SUPPORTER' }],
  ])('nothing attached when %s', (_name, extra) => {
    const s = { ...ordinarySession, ...extra };
    expect(touchedSafety(s as never)).toBe(true);
    expect(canAttachAnswers(s as never)).toBe(false);
    expect(attachableAnswers(s as never)).toBeNull();
  });

  test.each(['health', 'immigration'])('never attaches v4Option %s or the second-screen choice', (opt) => {
    const a = attachableAnswers({ ...ordinarySession, v4Option: opt, v4Choice: 'Mental health', supportNeed: `V4:${opt}:Mental health` } as never)!;
    expect(a.v4Option).toBeUndefined();
    expect(JSON.stringify(a)).not.toContain('Mental health');
  });

  test.each(['Advice:Immigration', 'Advice:Health'])('never attaches %s', (sub) => {
    expect(attachableAnswers({ ...ordinarySession, adviceSubcategory: sub } as never)!.adviceSubcategory).toBeUndefined();
  });

  test('never attaches the question name', () => {
    for (const gate of ['C3Q8_MENTAL_HEALTH', 'C3Q1_IMMIGRATION_STATUS', 'C3Q9_CRIMINAL_CONVICTIONS']) {
      expect(JSON.stringify(attachableAnswers({ ...ordinarySession, currentGate: gate } as never))).not.toContain(gate);
    }
  });

  test('never attaches the jurisdiction, as Scotland says roughly where someone is', () => {
    expect(attachableAnswers({ ...ordinarySession, jurisdiction: 'SCOTLAND' } as never)!.jurisdiction).toBeUndefined();
  });

  test('never attaches the council area, so no free text can ride in it', () => {
    expect(attachableAnswers({ ...ordinarySession, localAuthority: 'Made-up free text in the council field' } as never)!.localAuthority).toBeUndefined();
  });

  test('checks values, not just names: tampered values are dropped', () => {
    const tampered = {
      routeType: 'FULL\n## injected',
      intentType: 'see https://example.org',
      adviceSubcategory: 'Advice:Debt',
      localAuthority: 'My made-up words about someone',
      v4Option: 'housing <b>',
      terminalOutcome: 'anything at all',
    };
    expect(attachableAnswers(tampered as never)).toEqual({ adviceSubcategory: 'Advice:Debt' });
  });

  test('a broken blob attaches nothing', () => {
    expect(decodeSessionBlob('not base64 json')).toBeNull();
    expect(attachableAnswers(decodeSessionBlob(42))).toBeNull();
  });
});

describe('parseReport', () => {
  test('a filled hidden field is treated as spam', () => {
    expect(parseReport({ type: 'BROKEN', website: 'x' })).toEqual({ ok: false, spam: true, error: 'spam' });
  });
  test('an unknown type is refused', () => {
    expect(parseReport({ type: 'NOPE' }).ok).toBe(false);
  });
  test('attach is only true when sent as true', () => {
    expect(parsed({ type: 'BROKEN', attach: 'yes' }).attach).toBe(false);
  });
});

describe('wording', () => {
  test('one type option per report type, in order', () => {
    expect(phrasebank.REPORT_TYPE_QUESTION.options).toHaveLength(REPORT_TYPES.length);
    expect(phrasebank.REPORT_TYPE_QUESTION.options![REPORT_TYPES.indexOf('UNSAFE')]).toBe('Something felt unsafe or upsetting');
    expect(phrasebank.REPORT_TYPE_QUESTION.options![REPORT_TYPES.indexOf('FIT')]).toBe("The services shown didn't match my answers");
  });
});

describe('GitHub and SendGrid calls', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });

  test('createIssue sends only the issue content, to the reports repo', async () => {
    process.env.REPORT_GITHUB_TOKEN = 'test-token';
    const fetchMock = jest.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response(JSON.stringify({ html_url: 'https://github.com/org/va-reports/issues/9' }), { status: 201 })));
    const content = buildIssue({ type: 'FIT', answers: { routeType: 'FULL' }, meta: { version: 'v', date: 'd' } });
    expect(await createIssue(content, fetchMock as unknown as typeof fetch)).toBe('https://github.com/org/va-reports/issues/9');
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

  test('sendReportEmail: no reply-to, tracking off, generic subject', async () => {
    Object.assign(process.env, { SENDGRID_API_KEY: 'k', REPORT_EMAIL_TO: 'reviewer@example.org', REPORT_EMAIL_FROM: 'va@example.org' });
    const fetchMock = jest.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response('', { status: 202 })));
    expect(await sendReportEmail({ subject: 'VA problem report', text: 'body' }, fetchMock as unknown as typeof fetch)).toBe(true);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sent.reply_to).toBeUndefined();
    expect(sent.personalizations).toEqual([{ to: [{ email: 'reviewer@example.org' }] }]);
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
    expect((await POST(req({ type: 'UNSAFE', website: 'spam' }))).status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('turns away a report over 4 KB before reading it, and sends nothing', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    expect((await POST(req({ type: 'BROKEN', s: 'x'.repeat(5000) }))).status).toBe(413);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('a bad request gets 400', async () => {
    expect((await POST(req({ type: 'NOPE' }))).status).toBe(400);
  });

  test('a report that cannot be emailed gets 502, so the person can try again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    delete process.env.SENDGRID_API_KEY;
    expect((await POST(req({ type: 'UNSAFE' }))).status).toBe(502);
  });
});
