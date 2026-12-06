// Street Support VA: problem reporter, emails to the team through SendGrid.
//
// Every report is emailed to the person who reviews reports (REPORT_EMAIL_TO),
// so a person reads every one. This is the only place the reporter's email
// address goes: it is set as the reply-to and shown in the body, so the reviewer
// can reply. Subjects stay generic, so SendGrid's delivery logs hold nothing
// from the report. Click and open tracking are turned off, so links are not
// rewritten through SendGrid.
//
// Copies in the inbox are deleted after six months by a mailbox rule (release
// checks): the reporter cannot do that itself.

export interface ReportEmail {
  subject: string;
  text: string;
  replyTo?: string;
}

export async function sendReportEmail(email: ReportEmail, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const key = process.env.SENDGRID_API_KEY?.trim();
  const to = process.env.REPORT_EMAIL_TO?.trim();
  const from = process.env.REPORT_EMAIL_FROM?.trim();
  if (!key || !to || !from) {
    console.error('[VA] Report email not sent: SENDGRID_API_KEY, REPORT_EMAIL_TO or REPORT_EMAIL_FROM is not set.');
    return false;
  }
  try {
    const res = await fetchImpl('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: from },
        ...(email.replyTo ? { reply_to: { email: email.replyTo } } : {}),
        subject: email.subject,
        content: [{ type: 'text/plain', value: email.text }],
        tracking_settings: {
          click_tracking: { enable: false, enable_text: false },
          open_tracking: { enable: false },
        },
      }),
    });
    if (!res.ok) {
      console.error(`[VA] Report email not sent: SendGrid returned ${res.status}.`);
      return false;
    }
    return true;
  } catch {
    console.error('[VA] Report email not sent: request failed.');
    return false;
  }
}
