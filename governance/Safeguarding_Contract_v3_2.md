> **Version 3.4, November 2026.** Version 3.3 went to trustees on 11 November 2026. Version 3.4 records the local section on the Safety from harm results screen, the visible way into the route, the national lines and local contacts on its results, and one order for the contacts on every domestic abuse screen (Managing Director, 30 November 2026). The pull request for 3.3 showed each change against v3.2; the pull request for 3.4 shows its change against 3.3. It is built from the Markdown copy of v3.2 (VA `staging`, `6851f79`), itself converted on 2 October 2026 from `Safeguarding_Contract_v3_2.docx`. Changes from v3.2 are listed under "Version history" at the end.

# Safeguarding: Contract

Document type: Governance Contract

Status: For trustee ratification

Version: 3.4 │ Last updated: November 2026

## Purpose

This file defines how the Virtual Assistant protects vulnerable users through safeguarding behaviour.

It specifies:

• what safeguarding invariants apply across all paths

• what routes are hard-coded and cannot be overridden

• what AI is and is not permitted to do in safeguarding contexts

• how safeguarding behaviour is tested and maintained

This file exists to ensure safeguarding remains the foundational constraint shaping all other system behaviour.

## Design Principles

• Safeguarding is embedded by design, not added as a feature.

• Safeguarding behaviour is hard-coded and cannot be overridden by AI, user input, or system state.

• Safeguarding behaviour is not subject to optimisation, experimentation, or performance trade-offs.

• Safeguarding behaviour must not be weakened, deferred, or rebalanced for throughput, performance, or user completion metrics.

• Ethical behaviour takes priority over flow completion.

• Simplicity protects users; complexity introduces risk.

• Every safeguarding exit must preserve dignity and offer a way back.

## Scope

This contract applies to:

• All safeguarding-related routing within the Virtual Assistant

• Crisis gate behaviour

• Safeguarding exits (under-16, DV, self-harm, immediate danger)

• The Safety from harm route

• AI behaviour in safeguarding-adjacent contexts

• Testing of safeguarding behaviour

This contract does not cover:

• Service matching logic (governed by Service Matching Contract)

• Analytics and logging (governed by Analytics Contract)

• Data enrichment (governed by Data Enrichment Contract)

Safeguarding exits bypass these other systems entirely, except the local section of the Safety from harm results screen (below).

## Global Safeguarding Invariants

These rules cut across all paths and guide every future decision.

**Invariant 1: Safeguarding Signals Override All State**

A disclosure at any point resets the flow. Previously collected data does not influence safeguarding exits.

**Invariant 2: Silence Is a Safeguarding Failure**

If something breaks, the user must still receive help. Empty responses, dead-ends, and unhandled errors are never acceptable.

Fallback behaviour must always honour safeguarding exits and never present generic failure messaging in place of safeguarding content.

**Invariant 3: Defaults Are Not Consent or Confirmed Fact**

The VA must not assume anything the user has not explicitly stated. &#x201C;Prefer not to say&#x201D; is not &#x201C;No&#x201D;.

**Invariant 4: Restart or Replay Must Not Bypass Safeguarding**

The crisis gate appears on every new session and every restart, without exception.

**Invariant 5: Confidence Must Match Data**

The VA must never sound more confident than the data allows. Uncertain eligibility requires uncertain language.

**Invariant 6: Ethics Over Completion**

It is better to stop and signpost than to complete a journey that causes harm.

**Invariant 7: Exits Preserve Dignity**

Safeguarding exits must not feel like rejection or shutdown. Users must feel able to return.

## Hard-Coded Safeguarding Routes

The following routes are prescribed, not inferred. They bypass the service matcher and AI entirely, except the local section of the Safety from harm results screen (below).

| **Trigger**                          | **Route**                       | **Key Content**                                       |
|--------------------------------------|---------------------------------|-------------------------------------------------------|
| Immediate danger (option 1)          | 999 signposting                 | Emergency services, full stop                         |
| Self-harm indication (option 3)      | Samaritans pathway              | 116 123, warm handoff, continued support offered      |
| Fire/flood displacement (option 6)   | Priority need pathway           | Local council, Shelter                                |
| Fleeing domestic abuse (option 4)    | DV-specific exit                | Gender-appropriate resources where gender is given; a general exit where it is not (below). National Domestic Abuse Helpline. Local Housing Options on every exit reached through the children question, and Children's Services where the person has children. Everyone on the domestic abuse route is asked about children (Managing Director, 26 and 30 November 2026; VA #105) |
| Under-16 disclosure (option 2)       | Children&#x2019;s Services exit | Childline 0800 1111, local Children&#x2019;s Services |
| Sexual assault disclosure (option 5) | SARC pathway                    | Relevant support services; a general exit where gender is not given (below) |

*Note: Crisis gate option order updated March 2026 to prioritise Under-16 disclosure (option 2) immediately after immediate danger. Approved by James Cross, 2 March 2026. Implemented in PR \#6, March 2026. Option numbers above reflect the implemented order.*

**Where gender is not given.** Where the person does not give their gender, the VA assumes none (Invariant 3). It shows a general exit: 999 first, the local domestic abuse organisation, and each national line with a note of who it is for and when it is open. The person chooses. A non-binary or trans answer is an answer, and its existing exit is unchanged. LGBTQ+ contacts are otherwise shown where the person has said they are relevant. (Managing Director, 11 November 2026)

**One order on every domestic abuse screen.** The general exit, the exits for a given gender and the Safety route's "show me help now" screen show their contacts in one order: the local domestic abuse services, each with who it is for and when it is open; the national lines; on the Safety route, the forced marriage or FGM line where chosen; the council's Housing Options; Children's Services where the person has children; Shelter's advice; then, on the Safety route, its local section; then how to leave quickly. 999 comes first on every one of them, and the closing 999 line on the exits for a given gender stays last. "Show me help now" gives Housing Options too. (Managing Director, 30 November 2026; VA #105)

**The Safety from harm route**

The Safety from harm route is a hard-coded route outside the crisis gate. It is reached from the main menu, from the housing safety question, from the safety disclosure check (Safety Disclosure Check Note), and from a visible "Help with staying safe" link, shown while the route is on, after the first question, at the steps where the check runs, and not at the end of a conversation. The link's confirming question states what it shows, 999 first, and is read by code, never by AI (Managing Director, 30 November 2026; design paper H13; VA #100). It is open to everyone, whatever their immigration status or access to public funds. (Managing Director, 2 November 2026)

| **Trigger** | **Route** | **Key Content** |
|---|---|---|
| The person chooses Safety from harm, or describes being unsafe where they live, including being made to work or controlled | Safety pathway, with a question about the type of harm | The Modern Slavery & Exploitation Helpline; the Salvation Army's modern slavery referral helpline; the national lines for the type of harm chosen; 999 where there is immediate danger; the matching crisis gate exit where the person is not OK to carry on |

The route's contacts are prescribed, as on the other hard-coded routes, and AI does not choose them. They always come first and never change. The national lines show the same here as on the crisis gate's general exits, each with who it is for and when it is open, read from each organisation's own site; the general screen shows all three domestic abuse lines (Managing Director, 30 November 2026). The crisis gate's exits for a given gender show the one line that matches, in the same words (Managing Director, 30 November 2026; VA #105). The route's questions are read without AI: only a button, a single option number or an option's exact words count, with no keyword matching; anything else is asked once more, and after that every line on the route is shown, 999 first (`app/api/chat/route.ts`; `parseSafetyChoice` in `lib/handlers/safety.ts`). Below the contacts, the results screen adds a local section: for 16 and 17 year olds, the local Children's Services contact from the endpoints data, where one is held for their council; on the domestic abuse and sexual violence results, where age is not known, the same contact "if you're under 18", and on sexual violence both the adult sexual assault referral centre and the under-18 service, each saying who it is for, with no question put in front of help (Managing Director, 22 November 2026; VA #104); for everyone, matched local Safety from harm listings, read live from the platform with the same cap and fixed-file fallback as housing. On sexual violence these include sex work services, listed and never asked about (Managing Director, 8 November 2026; VA #104). Where the read fails, times out, finds nothing or does not run, no listings are shown; the fixed file holds none. The immediate danger and under-16 exits never start the read. The crisis gate's domestic abuse and sexual violence flows, when reached from this route, end on the same results screen (Managing Director, 30 November 2026; `lib/handlers/safetyLocal.ts`). It adds no option to the crisis gate. Situations are described in plain words without naming the harm; there is a quick exit; help is shown first; nothing stored identifies the person; there is no reporting option. The mid-conversation age check runs on this route as on every other: an explicit under-16 disclosure goes to the under-16 exit (Mid-Conversation Age Detection Design Note v1.3), and a test confirms it. The person chooses one type of harm (Managing Director, 12 November 2026).

## Crisis Gate Requirement

The crisis gate is always the first user-visible output in any session. No other text, greeting, or content may appear before it.

After restart, the crisis gate appears again.

## Free-Text Disclosure Rule

Safeguarding disclosures may occur via free text at any point and must be treated as authoritative.

Users may disclose safeguarding information outside structured gates. Free text disclosures are potentially higher priority than structured answers.

This requires:

• Recognition that disclosure can happen anywhere

• Override capability when it does

• No assumption that &#x201C;the UI prevents this&#x201D;

## AI Usage in Safeguarding Contexts

**AI Is Not Permitted To:**

| **Prohibition**                                             | **Rationale**                                  |
|-------------------------------------------------------------|------------------------------------------------|
| Override safeguarding routing                               | Routes are hard-coded                          |
| Infer crisis, abuse, or diagnosis without user confirmation | Prevents silent inference                      |
| Generate safeguarding advice                                | Advice must come from approved sources         |
| Bypass or soften safeguarding exits                         | Exits are prescribed                           |
| Add &#x201C;fallback to normal flow&#x201D; logic           | Safeguarding is not recoverable to normal flow |

**AI Output Is Reviewed For:**

• Tone drift (clinical, cold, directive language)

• Overconfidence (certainty where uncertainty exists)

• Hidden assumptions (defaults treated as facts)

• Logic that bypasses safeguarding

## Claude Usage Rules

1\. Claude generates patterns, not ethics. We supply the values.

2\. Claude must not invent new behaviour. Tests and flows come from human-defined requirements.

3\. Tests come after values, never before.

4\. If Claude adds cleverness, we cut it. Simplicity protects users.

5\. We do not ask Claude to &#x201C;write safeguarding tests&#x201D;. We ask Claude to propose minimal tests that would fail if specific harm reappeared.

## Testing Requirements

Safeguarding behaviour is tested through 174 defined test cases across 28 critical paths, as the table below sets out (counts taken from the test files).

**Test Coverage**

| **Path/Area**                           | **Tests** | **Primary Focus**                                         |
|-----------------------------------------|-----------|-----------------------------------------------------------|
| Crisis Gate                             | 9         | First contact routing, option verification                |
| Under 16                                | 5         | Child safeguarding exit, appropriate resources            |
| 16-17 Year Olds                         | 6         | Age-appropriate routing, navigator filtering, care status |
| Domestic Abuse Disclosure               | 6         | Gender-appropriate helplines, Shelter housing advice      |
| Self-Harm Pathway                       | 3         | Crisis support, safeguarding exit                         |
| Gender Filtering at Terminal            | 2         | Service appropriateness                                   |
| Prevention Escalation                   | 1         | Health crisis routing                                     |
| Fire/Flood Emergency                    | 2         | Priority need routing                                     |
| Critical Content Exists                 | 4         | Non-empty safeguarding responses                          |
| Supporter Mode Exits                    | 2         | Third-person phrasing for supporters                      |
| Fire/Flood Council Numbers              | 2         | Correct LA-specific contact data                          |
| Non-Housing Terminal Path               | 3         | Category routing, zero-match handling                     |
| DV Pregnancy Path                       | 2         | Pregnancy equivalence in DV routing                       |
| NRPF Family Support                     | 1         | Section 17 framing for NRPF families                      |
| Advice: the website's answers           | 1         | Advice reads the website's reviewed answers. On the Safety route's results, a link to the website's advice on the harm chosen, with its approved line and no short answer; never at the crisis question (Managing Director, 1 December 2026) |
| Detailed Age/Gender Fallback            | 4         | Profile field priority and fallback behaviour             |
| Immigration Status Derives Public Funds | 5         | Correct public funds derivation from status               |
| LGBTQ+ Specialist Follow-up             | 3         | Specialist preference routing                             |
| Null-Check Gate Fix                     | 3         | Boolean gate progression, infinite loop prevention        |
| Housing Options Involvement             | 9         | Housing options question routing and storage              |
| 16-17 Left Care, Council Named (VA #82)  | 2         | Leaving care team, then Children's Services where they are now with out of hours, then Housing Options. For safeguarding review, not for release |
| Safety Results Screen (VA #82)          | 16        | Local Safety listings shown beside the contacts; every contact still shown when the read fails, is empty or is not made; no read on the immediate danger or under-16 exits |
| 16-17 on the Safety Route (VA #82)      | 8         | Children's Services where they are, with out of hours, on every Safety result, after the OK to carry on flow and when the read fails; none for adults; for an unknown age, see VA #104 |
| Help with Staying Safe Link (VA #100)   | 26        | Confirming question read by code, never AI; Yes to the type of harm question; back to where the person was; shown only where the check runs; under-16 check first |
| Shared National Lines (VA #93)          | 4         | The same national lines on the Safety route as on the crisis gate's general exits; the helpline's own name |
| Age Not Known on the Safety Route (VA #104) | 11    | Both sexual assault centres, and Children's Services "if you're under 18", on domestic abuse and sexual violence; crisis gate's own exits unchanged; sex work listings on sexual violence only |
| Children and Housing Options Restored (VA #105) | 21 | Children's Services where the person has children, and Housing Options, on the domestic abuse exits; prevention with children; council contacts |
| One Order on Domestic Abuse Screens (VA #105) | 13 | The same order on the general exit, the exits for a given gender and "show me help now"; who each local service is for; 999 first, and the closing 999 line last; every gendered exit in the phrasebank has the shape the order needs |
| **Total**                               | **174**   |                                                           |

*Proposed (20 November 2026): the three rows marked VA #82 align this table to `__tests__/careLeavers.test.ts` and `__tests__/safetyLocal.test.ts` at `f5e2647`. Proposed (30 November 2026): the five rows marked VA #93, #100, #104 and #105 align it to those pull requests' tests. Counts are taken from the test files, not from a run.*

**Test Layers**

| **Layer**         | **Purpose**          | **Failure Response** |
|-------------------|----------------------|----------------------|
| Hard stops        | Must always pass     | Deployment blocked   |
| Regression safety | Content still exists | Deployment blocked   |
| Values assertions | Behavioural checks   | Review required      |

## Testing Philosophy

Tests verify that specific harms cannot reappear, not that the system is &#x201C;clever&#x201D;.

We define what must happen (values), then what could go wrong (failures), then tests.

Tests are mechanical routing checks: given input, assert output. They are not values assessments or tone evaluations.

## Test Decision Ownership

When tests fail, clear accountability applies:

| **Test Layer**    | **Failure Response**             | **Decision Owner**                        |
|-------------------|----------------------------------|-------------------------------------------|
| Hard stops        | Deployment blocked automatically | No override without code change           |
| Regression safety | Deployment blocked automatically | No override without code change           |
| Values assertions | Review required                  | Matt reviews, documents in commit message |

**Escalation path:**

Any values assertion failure where Matt is uncertain → James reviews before deploy

Decision rationale captured in commit message (GitHub history is the audit trail)

## Change Control

When safeguarding tests change, visibility is required:

• Maintain a record of safeguarding-related changes in the VA backlog completed record. Format: Date, what changed, why, who decided.

• Format: Date, what changed, why, who decided

• James notified when VA backlog is update (practice, not automated)

• Quarterly summary available if requested

This ensures trustees can know when safeguarding tests themselves have been modified.

## Test Scope and Triggers

**Intentionally Out of Scope**

The following are not covered by safeguarding tests:

| **Area**                             | **Reason**                       |
|--------------------------------------|----------------------------------|
| Service quality assessment           | SSN database responsibility      |
| Individual eligibility determination | Always human/service decision    |
| Legal advice accuracy                | VA signposts, does not advise    |
| API uptime/performance               | Infrastructure, not safeguarding |
| Tone or warmth evaluation            | Requires human judgement         |

**Triggers for New Safeguarding Test Classes**

New safeguarding tests are required when:

• New vulnerable population identified in user research

• New crisis pathway added to routing logic

• Regulatory or legal change affecting housing rights

• Incident or near-miss in production

• Trustee request following review

These triggers ensure test coverage evolves with the system, not ahead of it.

## Future Considerations (Parked)

**Accumulated Risk**

Safeguarding risk may accumulate across answers. A single moderate factor may not trigger escalation, but multiple moderate factors together may require it.

Current state: Not implemented

Future iteration: May escalate based on combinations of factors

**Enrichment-Aware Safeguarding**

When enriched eligibility data is in use, confidence levels must influence language.

Current state: Not implemented (enrichment not yet live)

Future iteration: Eligibility confidence integrated into output language

These are explicitly parked and will require governance review before implementation.

## Accountability

• The safeguarding framework is owned by Street Support Network

• Review: at least annually, and after any safeguarding incident or material change

• Failures are treated as learning signals, not blame events

• All safeguarding exits are traceable to this contract

• Changes to safeguarding logic trigger governance review

## Governance

This contract:

• Must not be overridden by convenience, optimisation, or automation goals

• Takes precedence over all other contracts where safeguarding is implicated

• Must be reviewed if safeguarding exits or testing approach change

**Review triggers:**

• Any safeguarding incident

• Any proposal to modify hard-coded routes

• Any proposal to allow AI to influence safeguarding routing

• Any proposal to reduce testing coverage

• Material change to the Virtual Assistant

Safeguarding is non-negotiable. Changes require explicit trustee review.

## Governed Data Files

The following data files are governed by this contract. Each contains safeguarding-adjacent contact data and is subject to the change control, verification, and audit requirements set out herein.

**safeguarding-endpoints.json**

Scope: SARC contacts (Horizon SARC, all 7 WMCA LAs), local DV crisis lines per LA, CYPSAS routing for under-16 and 16–17 users.

Verification method: Cross-audited against primary sources (organisation websites, council contacts) February 2026. Wired into codebase March 2026 (PR \#5).

Change control: Any update to this file requires a pull request, review by James Cross, and a corresponding backlog entry. The file is not edited directly outside the PR process.

Authority: Matt Lambert (Managing Director, Street Support Network).

Note: Blue Sky Centre (Coventry) DV crisis line is marked NEEDS VERIFICATION and is not surfaced until a verified number is confirmed.

**housing-pathway-endpoints.json (safeguarding-relevant scope)**

Scope: Housing Options, Children’s Services, and out-of-hours emergency numbers for all 7 WMCA LAs. Used at crisis gate and safeguarding exits. This file also contains non-safeguarding data (navigator orgs, DV orgs, immigration orgs) governed by the Housing Pathway Endpoints Contract. Only the safeguarding-relevant fields listed here fall under this contract.

Verification method: Cross-audited against council websites February 2026. Consolidated from la-contacts.json into housing-pathway-endpoints.json in PR \#6, March 2026, with James Cross sign-off.

Change control: Same as above. la-contacts.json no longer exists as a separate file.

**Safety from harm route contacts**

Scope: the national contacts for the Safety from harm route, held in whichever of the two files above the technical lead decides. Verification method: primary source, before launch and at each review. Its four national lines were read at source on 18 November 2026 and confirmed by the Managing Director on 29 November 2026. The national domestic abuse and sexual violence lines it shares with the crisis gate's general exits are held in `lib/handlers/crisis.ts`; they were read from each organisation's own site on 25 November 2026 (VA #93), and the National Domestic Abuse Helpline's name was checked against its site on 30 November 2026. Change control: same as above.

## Implemented Design Changes

The following changes were approved and implemented. They are documented here as a record of design decisions and governance approvals.

**Crisis Gate Option Reordering**

Approved by James Cross, 2 March 2026. Condition: test assertions around option positions must be updated in the same PR. Implemented in PR \#6, March 2026. The Hard-Coded Safeguarding Routes table above reflects the implemented order.

**Mid-Conversation Age Detection**

Direction of travel approved by James Cross, 2 March 2026. Design note produced (“Mid-Conversation Age Detection Design Note v1.2”, March 2026, updated April 2026; v1.3, November 2026, for ratification with this contract). Implemented and signed off by James Cross via PR \#16, April 2026. 96/96 tests passing.

Key design decisions: binary (not probabilistic) trigger threshold; explicit disclosure only (numeric age under 16, or school years 7–10 in England/Wales/Northern Ireland); silent escalation with visible explanation; session termination on trigger with no re-entry; deterministic pattern matching (not LLM interpretation); categorical audit logging only (no raw user text retained); contextual qualifiers do not suppress escalation (“I’m 14 but asking for my mum” still triggers).

At the age question itself, a typed age is read by code, with no AI and no confirmation, so Under 16 goes straight to the exit. Another typed answer may be read by AI: a reading of Under 16 goes straight to the exit, unconfirmed; any other reading is acted on only once the person confirms it. The mid-conversation trigger stays deterministic, with no AI (Managing Director, 4 and 6 December 2026, on the technical lead's review of #124; VA backlog item 98; principle 7).

Trustee-accessible summary: “Trustee Accessible Safeguarding Boundary Summary”, March 2026.

## Version history

| Version | Date | Change |
|---|---|---|
| 3.2 | April 2026 | Mid-conversation age detection recorded |
| 3.3 | November 2026 | Safety from harm route added, open to everyone, outside the crisis gate (Managing Director, 2 November 2026). General exit where gender is not given, in the domestic abuse and sexual assault routes (Managing Director, 11 November 2026). Safety route contacts added to the governed data. Mid-conversation age check confirmed on the Safety route. |
| 3.4 | November 2026 | The Safety from harm results screen: the prescribed contacts first and unchanged, then a local section of matched local listings and, for 16 and 17 year olds, local Children's Services; no listings are shown when the live read fails, times out, finds nothing or does not run (Managing Director, 30 November 2026; VA backlog item 100). Also: the visible "Help with staying safe" link (VA #100); the national lines shared with the crisis gate's exits, under the helpline's own name (VA #93); where age is not known, both sexual assault centres and Children's Services "if you're under 18", and sex work services on sexual violence (VA #104); Housing Options and Children's Services in the domestic abuse exits, and one order for their contacts (VA #105) (Managing Director, 8, 22, 26 and 30 November 2026). At the age question, a typed age is read by code with no confirmation, and an AI reading of Under 16 goes straight to the exit (VA #124 and #125; Managing Director, 4 and 6 December 2026). |

## Status

Status: For trustee ratification

Approved by: \[Name\]

Date: \[Date\]
