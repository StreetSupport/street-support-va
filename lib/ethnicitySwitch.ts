// The ethnicity question's switch (Managing Director, 29 November 2026, on James
// Cross's review of #81). Off unless VA_ETHNICITY is "on". While it is off, the
// ethnicity question (C3Q6) is not asked and nothing is lifted by ethnicity:
// a sensitive question is not asked when nothing uses the answer.
// Turn it on only once the Data Minimisation Note covers ethnicity (its Article 9
// basis, for lifting services and for counting reach), at the same time as the
// analytics starts counting it. VA_BACKLOG.md item 99.

export function isEthnicityEnabled(): boolean {
  return process.env.VA_ETHNICITY === 'on';
}
