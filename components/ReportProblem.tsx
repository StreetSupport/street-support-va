'use client';

// Street Support VA: the "Report a problem" panel. What happens to a report is
// in lib/report/handleReport.ts. Fixed choices only: no free text and no email
// address (Managing Director, 6 December 2026, option A). The tick box to
// attach answers is only offered when lib/report/attachableAnswers.ts allows
// it, and never for "Something felt unsafe or upsetting". Only the allowed
// answers are sent; the server checks them again.

import { useEffect, useRef, useState } from 'react';
import { phrasebank } from '@/lib/phrasebank';
import { canAttachAnswers, decodeSessionBlob, sessionForReport } from '@/lib/report/attachableAnswers';
import { REPORT_TYPES, type ReportType } from '@/lib/report/types';

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ss-primary';
const PRIMARY = '#236c58';
const TEXT = '#333333';
const INPUT_BORDER = '#767676';

function t(key: string): string {
  return phrasebank[key]?.text ?? '';
}

interface ReportProblemProps {
  sessionState: string | null;
  onClose: () => void;
}

type Status = 'editing' | 'sending' | 'sent' | 'sent_safety' | 'failed';

export default function ReportProblem({ sessionState, onClose }: ReportProblemProps) {
  const [type, setType] = useState<ReportType | null>(null);
  const [attach, setAttach] = useState(false);
  const [website, setWebsite] = useState(''); // hidden from people
  const [status, setStatus] = useState<Status>('editing');
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  // Quick exit or closing the chat unmounts the panel: a report still sending is cancelled.
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const options = phrasebank.REPORT_TYPE_QUESTION?.options ?? [];
  const attachAllowed = type !== null && type !== 'UNSAFE' && canAttachAnswers(decodeSessionBlob(sessionState));

  useEffect(() => { headingRef.current?.focus(); }, []);
  useEffect(() => {
    if (status === 'sent' || status === 'sent_safety') resultRef.current?.focus();
  }, [status]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!type) { setError(t('REPORT_CHOOSE_TYPE')); return; }
    setError(null);
    setStatus('sending');
    try {
      abortRef.current = new AbortController();
      const res = await fetch('/api/report', {
        method: 'POST',
        signal: abortRef.current.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          attach: attachAllowed && attach,
          s: attachAllowed && attach ? sessionForReport(sessionState) : undefined,
          website,
        }),
      });
      const data = await res.json().catch(() => ({})) as { ok?: boolean; safety?: boolean };
      if (!res.ok || !data.ok) { setStatus('failed'); return; }
      setStatus(data.safety ? 'sent_safety' : 'sent');
    } catch {
      setStatus('failed');
    }
  }

  if (status === 'sent' || status === 'sent_safety') {
    return (
      <section aria-labelledby="ssn-va-report-heading" className="p-4 bg-white">
        <h2 id="ssn-va-report-heading" className="text-base font-bold mb-2" style={{ color: TEXT }}>{t('REPORT_LINK')}</h2>
        <p ref={resultRef} tabIndex={-1} role="status" className="text-sm whitespace-pre-line mb-4" style={{ color: TEXT }}>
          {t(status === 'sent_safety' ? 'REPORT_SENT_SAFETY' : 'REPORT_SENT')}
        </p>
        <button type="button" onClick={onClose} className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg text-white ${FOCUS_RING}`} style={{ backgroundColor: PRIMARY }}>
          {t('REPORT_BACK')}
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="ssn-va-report-heading" className="p-4 bg-white overflow-y-auto">
      <h2 id="ssn-va-report-heading" ref={headingRef} tabIndex={-1} className="text-base font-bold mb-2" style={{ color: TEXT }}>
        {t('REPORT_LINK')}
      </h2>
      <p className="text-sm whitespace-pre-line mb-4" style={{ color: TEXT }}>{t('REPORT_INTRO')}</p>

      <form onSubmit={e => { void submit(e); }} noValidate>
        <fieldset className="mb-4">
          <legend className="text-sm font-bold mb-2" style={{ color: TEXT }}>{t('REPORT_TYPE_QUESTION')}</legend>
          {REPORT_TYPES.map((id, i) => (
            <label key={id} className="flex items-start gap-2 min-h-[44px] py-1 text-sm cursor-pointer" style={{ color: TEXT }}>
              <input
                type="radio"
                name="ssn-va-report-type"
                value={id}
                checked={type === id}
                onChange={() => { setType(id); if (id === 'UNSAFE') setAttach(false); }}
                className={`mt-1 ${FOCUS_RING}`}
              />
              <span>{options[i]}</span>
            </label>
          ))}
        </fieldset>

        {attachAllowed && (
          <div className="mb-4">
            <label className="flex items-start gap-2 min-h-[44px] text-sm cursor-pointer" style={{ color: TEXT }}>
              <input
                type="checkbox"
                checked={attach}
                onChange={e => setAttach(e.target.checked)}
                aria-describedby="ssn-va-report-attach-hint"
                className={`mt-1 ${FOCUS_RING}`}
              />
              <span>{t('REPORT_ATTACH_LABEL')}</span>
            </label>
            <p id="ssn-va-report-attach-hint" className="text-sm" style={{ color: '#555555' }}>{t('REPORT_ATTACH_HINT')}</p>
          </div>
        )}

        {/* Hidden from people and from screen readers: only bots fill it in. */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
          <label htmlFor="ssn-va-report-website">Website</label>
          <input id="ssn-va-report-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
        </div>

        {(error || status === 'failed') && (
          <p role="alert" className="text-sm font-semibold mb-3" style={{ color: '#b10e1e' }}>
            {error ?? t('REPORT_FAILED')}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={status === 'sending'}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg text-white disabled:opacity-50 ${FOCUS_RING}`}
            style={{ backgroundColor: PRIMARY }}
          >
            {t('REPORT_SEND')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-white ${FOCUS_RING}`}
            style={{ color: TEXT, border: `1px solid ${INPUT_BORDER}` }}
          >
            {t('REPORT_CANCEL')}
          </button>
        </div>
      </form>
    </section>
  );
}
