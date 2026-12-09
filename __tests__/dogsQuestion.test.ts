/**
 * The dogs question and the Dogs Trust card (Service Matching and Questions
 * Design Note, section 3.3; Managing Director, 8 and 23 November 2026;
 * backlog item 89).
 */
import type { SessionState } from '../lib/types';
import { createSession, processInput } from '../lib/stateMachine';
import { getPhrase } from '../lib/phrasebank';
import { getDogsTrustInfo } from '../lib/serviceMatcher';
import { runWithServicePool, type ServicePool } from '../lib/data/servicePool';
import { mapProviderRows, mapServiceRow } from '../lib/data/platformMapping';

function pool(): ServicePool {
  const svc = (id: string, name: string, tags: string[]) => ({
    ...mapServiceRow({
      _id: id, ServiceProviderKey: `org-${id}`, ServiceProviderName: name, Info: `${name} service`,
      ParentCategoryKey: 'housing', SubCategoryKey: 'emergency-accommodation',
      Address: { Location: { type: 'Point', coordinates: [-2.12, 52.58] } }, distance: 100,
    })!,
    client_groups: tags,
  });
  const services = [svc('plain', 'Example Night Shelter', []), svc('dogs', 'Example Dog Friendly Hostel', ['people-with-dogs'])];
  return { status: 'ready', radiusKm: 5, services,
    contacts: mapProviderRows(services.map(s => ({ Key: s.organization_id, Name: s.name, Telephone: '01902 000200', Website: null }))) };
}

const atGender = (situation: SessionState['housingSituation'], isSupporter = false): SessionState => ({
  ...createSession('t'), currentGate: 'C3Q4_GENDER', localAuthority: 'Wolverhampton', supportNeed: 'Emergency Housing',
  ageCategory: '25 or over', routeType: 'FULL', housingSituation: situation, homeless: true, isSupporter,
});

function converse(start: SessionState, inputs: string[]) {
  let s = start;
  let r = { text: '', stateUpdates: {} } as ReturnType<typeof processInput>;
  for (const input of inputs) {
    r = runWithServicePool(pool(), () => processInput(s, input));
    s = { ...s, ...r.stateUpdates } as SessionState;
  }
  return { r, s };
}

describe('the dogs question', () => {
  test.each(['NOWHERE_TONIGHT', 'STAYING_SOMEWHERE'] as const)(
    'nowhere tonight or staying somewhere (%s): asked after gender', (situation) => {
      expect(converse(atGender(situation), ['1']).s.currentGate).toBe('C3_DOG');
    });

  test('also asked after the pregnancy question', () => {
    expect(converse(atGender('NOWHERE_TONIGHT'), ['2', '2']).s.currentGate).toBe('C3_DOG');
  });

  test.each(['LEAVING_PRISON', 'LEAVING_HOSPITAL', 'LOSING_HOME', 'KEEP_STEADY', 'NOT_SURE', null] as const)('not asked (%s)', (situation) => {
    expect(converse(atGender(situation), ['1']).s.currentGate).not.toBe('C3_DOG');
  });

  test.each([['1', true], ['2', false], ['3', null]] as const)('answer %s is kept as %s, then convictions', (answer, value) => {
    const { s } = converse(atGender('NOWHERE_TONIGHT'), ['1', answer]);
    expect(s.hasDog).toBe(value);
    expect(s.currentGate).toBe('C3Q9_CRIMINAL_CONVICTIONS');
  });

  test.each([false, true])('supporter=%s: says why it is asked, with three answers', (supporter) => {
    const q = getPhrase('C3_DOG', supporter)!;
    expect(q.text).toContain("Some places to stay can take dogs and some can't");
    expect(q.options).toEqual(['Yes', 'No', 'Prefer not to say']);
  });
});

describe('the results after a dogs answer', () => {
  const results = (dog: string) => converse(atGender('NOWHERE_TONIGHT'), ['1', dog, '1', '2']).r.text;

  test('yes: Dogs Trust under its own heading, with the line about checking', () => {
    const text = results('1');
    expect(text).toContain('IF YOU HAVE A DOG');
    expect(text).toContain('Dogs Trust: Together Through Homelessness');
    expect(text).toContain('020 7833 7611');
    expect(text).toContain("Many places to stay can't take dogs, so it's worth checking with each one before you go.");
  });

  test.each(['2', '3'])('answer %s: no Dogs Trust card', (dog) => {
    expect(results(dog)).not.toContain('Dogs Trust');
  });

  test.each([false, true])('supporter=%s: the card names no local vet and promises nothing', (supporter) => {
    const d = getDogsTrustInfo(supporter).description!;
    expect(d).not.toMatch(/\bwill\b|guarantee|entitled/i);
    expect(d).toContain('tth@dogstrust.org.uk');
  });
});
