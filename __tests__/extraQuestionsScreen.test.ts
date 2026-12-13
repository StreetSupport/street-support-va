/**
 * The extra-questions screen is a choice about the conversation, not consent
 * (Data Minimisation and Lawful Basis Note v2.2, section 4). It makes no
 * promise the assistant can't keep, and doesn't name health, which isn't asked
 * (Managing Director, 6 December 2026).
 */
import { getPhrase } from '../lib/phrasebank';

describe('the extra-questions screen', () => {
  test.each([false, true])('supporter=%s: a choice, with no consent-style promises', (supporter) => {
    const p = getPhrase('C2_CONSENT_GATE', supporter)!;
    expect(p.options).toEqual(['Yes', 'Skip these']);
    expect(p.text).not.toMatch(/only used to match|consent|health/i);
    expect(p.text).toContain('Prefer not to say');
    expect(p.text).toContain("each one says why it's asked");
  });

  test.each([false, true])('supporter=%s: the acknowledgement does not name health', (supporter) => {
    expect(getPhrase('C2A_CONSENT_ACKNOWLEDGED', supporter)!.text).not.toMatch(/health/i);
  });
});
