// Street Support VA: problem reporter endpoint. See lib/report/handleReport.ts
// for what happens to a report. Nothing the person sends is logged here.

import { NextRequest, NextResponse } from 'next/server';
import { handleReport, parseReport } from '@/lib/report/handleReport';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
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
