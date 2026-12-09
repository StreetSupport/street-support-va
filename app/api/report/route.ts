// Street Support VA: problem reporter endpoint. See lib/report/handleReport.ts
// for what happens to a report. Nothing the person sends is logged here.

import { NextRequest, NextResponse } from 'next/server';
import { handleReport, parseReport } from '@/lib/report/handleReport';

// A real report is a few hundred bytes: anything bigger is turned away before
// it is parsed. The rate limit is a Vercel Firewall rule (ops/va-reports/README.md).
export const MAX_REPORT_BYTES = 4096;

export async function POST(request: NextRequest) {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_REPORT_BYTES) {
    return NextResponse.json({ ok: false, error: 'too_large' }, { status: 413 });
  }
  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_REPORT_BYTES) {
      return NextResponse.json({ ok: false, error: 'too_large' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }

  const parsed = parseReport(body);
  if (!parsed.ok) {
    // A bot filled the hidden field: answer as if sent, and send nothing.
    if (parsed.spam) return NextResponse.json({ ok: true });
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const outcome = await handleReport(parsed.input);
  if (!outcome.sent) {
    return NextResponse.json({ ok: false, error: 'not_sent' }, { status: 502 });
  }
  return NextResponse.json({ ok: true, safety: outcome.route === 'safety' });
}
