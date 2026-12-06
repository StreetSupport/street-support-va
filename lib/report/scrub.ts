// Street Support VA: problem reporter, the pattern scrub.
//
// Takes out obvious email addresses, UK phone numbers and UK postcodes. It runs
// twice: on a description before it goes to Claude, and on Claude's draft
// before it goes into the "Create issue" link. Patterns only catch obvious
// formats, so this is a backstop, not a promise: a person reads every report
// and decides what goes into GitHub.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// +44 or 0, then 9 or 10 more digits, allowing spaces, dots, dashes and brackets.
const PHONE = /(?:\+44\s?\(?0?\)?|\b0)(?:[\s.\-()]*\d){9,10}\b/g;
// UK postcode, full or outward part followed by an inward part.
const POSTCODE = /\b(?:GIR\s?0AA|[A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?\s?\d[ABD-HJLNP-UW-Z]{2})\b/gi;

export function scrub(text: string): string {
  return text
    .replace(EMAIL, '[email removed]')
    .replace(PHONE, '[phone removed]')
    .replace(POSTCODE, '[postcode removed]');
}
