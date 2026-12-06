// Counting starts only once the opening line says answers are counted, never
// for earlier answers (Data Minimisation and Lawful Basis Note v2.2, section 9;
// VA backlog item 107).

import { phrasebank } from '../lib/phrasebank';
import { createSession, getFirstMessage } from '../lib/stateMachine';
import { OPENING_LINE_COUNTS_ANSWERS } from '../lib/analytics/notice';

test('the setting and the opening line agree, both ways', () => {
  // When VA #124's wording is merged, this fails until the setting is true.
  const says = /count answers anonymously/i.test(phrasebank.OPENING_LINE.text);
  expect(OPENING_LINE_COUNTS_ANSWERS).toBe(says);
});

test('each conversation is marked with what its opening line said', () => {
  const r = getFirstMessage(createSession('x'));
  expect(r.stateUpdates.countingNotice).toBe(OPENING_LINE_COUNTS_ANSWERS);
});

test('a conversation started before the mark existed carries none', () => {
  expect(createSession('x').countingNotice).toBeUndefined();
});
