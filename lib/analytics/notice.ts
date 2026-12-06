// Whether the opening line tells people their answers are counted (Data
// Minimisation and Lawful Basis Note v2.2, sections 6 and 9; VA backlog item
// 107). Counting starts only once that wording is live, never for earlier
// answers.
//
// This is a setting in server code, not a match on the wording at run time, so
// a copy edit cannot silently start or stop counting. A test ties it to the
// wording both ways (__tests__/analyticsNotice.test.ts): when the opening line
// that says answers are counted (VA #124) is merged, the test fails until this
// is set to true, and it fails if this is true while the wording does not say
// so.
//
// Each conversation is marked when the opening line is shown
// (getFirstMessage). A conversation already open when this changes started
// under the old wording, carries no mark, and is never counted.

export const OPENING_LINE_COUNTS_ANSWERS = false;
