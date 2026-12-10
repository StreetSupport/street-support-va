import { processInput } from '../lib/stateMachine';
import type { SessionState } from '../lib/types';

const GENDERS = ['Female', 'Male', 'Non-binary or other', 'Prefer not to say'];

/**
 * The domestic abuse exit as it is first shown: the answer to the gender
 * question gives the contacts straight away, with the offer to add
 * Children's Services (technical lead's review of #105; Managing Director,
 * 2 December 2026). Takes a session at the children step, as the tests built
 * it, and answers the gender question that led there.
 */
export function dvExitFirstShown(s: SessionState) {
  return processInput({ ...s, currentGate: 'DV_GENDER_ASK' }, String(GENDERS.indexOf(s.dvGender ?? '') + 1));
}
