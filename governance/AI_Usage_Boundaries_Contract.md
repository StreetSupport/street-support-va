> **Version 1.1, 27 November 2026 (version 1.0, for trustee ratification, 11 November 2026).** Version 1.1 changes two boundaries: the assistant acts on AI's reading of typed text only once the person confirms it, except a reading that someone is under 16, which goes straight to help for under-16s (Managing Director, 27 November 2026; principles 7, 9 and 10); and advice comes from the website's reviewed answers, with AI helping only to identify the question (Managing Director, 1 December 2026; for the board as principle 12). This is the full text the trustees are asked to ratify. Built from the February 2026 text, a Markdown copy of `governance/AI_Usage_Boundaries_Contract.pdf` in the pipeline repository (sha256 `33f7da254abad282…`). The pull request shows each change against that text, and they are listed under "Version history" at the end. Version 1.0 changed no boundaries.

# AI Usage Boundaries: Contract

Document type: Governance Contract

Status: For trustee ratification

Version: 1.1

Last updated: December 2026

## Purpose

This file defines where AI (Claude) is and is not permitted to operate within the Virtual Assistant.

It specifies:

- what AI may do
- what AI must not do
- how AI behaviour is constrained in sensitive contexts
- how failures are handled

This file exists to ensure AI usage remains bounded, transparent, and aligned with Street Support Network values.

## Design Principles

These principles govern all AI usage within the Virtual Assistant:

| Principle | Application |
|---|---|
| Transparency | Users understand what is happening; no hidden inference |
| Explainability | We can state why the system behaved as it did |
| Robustness | System behaves predictably; handles edge cases safely |
| Privacy | No data captured beyond stated scope; no profiling |
| Fairness | No assumptions; declined answers respected; no discrimination |

AI authority is designed out of the system by default, then allowed back in only where risk is low and value is clear.

## Scope

This contract applies to:

- All AI (Claude) usage within the Virtual Assistant
- Conversation handling, interpretation, and routing
- Data enrichment and eligibility extraction
- Language handling and translation
- Failure and fallback behaviour

This contract does not cover:

- Service matching logic (governed by Service Matching Contract)
- Analytics and logging (governed by Analytics Contract)
- Safeguarding exits (hard-coded; bypass AI entirely, except a reading that someone is under 16, which goes straight to help for under-16s; governed by the Safeguarding Contract)
- The data enrichment pipeline outside the VA (governed by the Data Enrichment Contract)

## Where AI Is Used

AI is permitted for the following functions:

### Conversation Handling

- Interpreting user inputs (typed and selected)
- Following prescribed routing logic
- Presenting phrasebank content appropriately

### Data Enrichment

- Interpreting scraped website text
- Extracting eligibility criteria from unstructured sources
- Supporting confidence scoring (data preparation only)

### Advice Questions

- Helping identify which of the website's advice questions a typed question matches

A typed question may be matched by keywords or with AI's help. However it is matched, the assistant reflects it back and acts only once the person confirms it. It then shows that question's reviewed answer as written. AI does not write, explain or add to advice (see Advice Mode).

## Where AI Is Constrained

### Free-Text Handling

Boundary: AI may interpret user inputs, but the assistant acts on an interpretation only once the person confirms it, except a reading that someone is under 16, which goes straight to help for under-16s. AI must not infer sensitive circumstances.

Rules:

- Free text may signal risk but does not constitute disclosure
- AI may reflect emotion but must not assign cause or diagnosis
- High-risk routing (DV, self-harm, crisis) only occurs after user confirmation. The one exception is at the age questions: an AI reading that someone is under 16 goes straight to help for under-16s (principle 7)
- For routine inputs (location, need type), AI may suggest what the person meant; the assistant reflects it back and acts only once the person confirms it (Managing Director, 27 November 2026)
- For safeguarding-adjacent language, clarification is mandatory

Rationale: Mapping free text directly to high-risk intent creates silent inference. Clarification preserves responsiveness and user agency.

### Advice Mode

Boundary: All advice content must come from approved sources. AI may help identify which question someone is asking; it must not write or add to advice.

Rules:

- Answers to advice questions are the reviewed short answers in the website's advice section (or their supporter versions), shown as written, with a link to the full answer. They are read live, or from the last good read within the past 24 hours, which is the same reviewed copy
- Everything else the assistant says, including signposting on results screens, comes from the approved phrasebank, the website's question titles (in the question lists and "It sounds like you're asking about this") or the contact records the assistant already holds (such as the council's Housing Options contact added to some answers)
- AI may help identify which question someone is asking; the assistant acts on that only once the person confirms it
- AI must not write, restate, reinterpret, summarise or synthesise advice, or add to it
- AI must not combine multiple advice sources into new content
- If the website's advice cannot be read, the assistant says so, gives the link and offers to connect the person to support; AI never fills the gap
- If no reviewed answer matches what someone has asked, the assistant gives no answer of its own: it offers the advice topics again. Outside the areas the assistant covers, it links to the website, where the advice can be read
- On the Safety from harm route, the assistant shows a link to the matching website question with its one approved line, and no short answer from the website, until the Safety route decisions are settled (Safeguarding Contract)

Rationale: Housing and eviction advice carries legal and safety implications. Generated advice is hard to audit and defend if challenged. One reviewed copy, on the website, means the assistant and the website never say different things.

### Language Translation

Boundary: Translation method is determined by content risk, not convenience.

Rules:

- Safeguarding, rights, crisis, and consent content must use human-approved translations
- AI translation is permitted for conversational glue and navigation
- If critical content is unavailable in a user's language, the system must say so plainly
- AI must not translate and present critical content as if it were approved

Content classification:

| Content Type | Translation Method |
|---|---|
| Safeguarding exits | Human-approved only |
| Crisis information | Human-approved only |
| Rights and legal information | Human-approved only |
| Consent language | Human-approved only |
| Conversational navigation | AI translation permitted |
| The assistant's own clarifying questions | AI translation permitted |
| Routing prompts | AI translation permitted |

Rationale: Full pre-translation does not scale, but critical content must be accurate. Risk-based differentiation is proportionate.

### Failure and Fallback

Boundary: AI must fail transparently and safely when unavailable.

Rules:

- When AI capability is unavailable, the system must not simulate understanding
- Fallback must acknowledge limitation clearly
- Fallback must provide actionable next steps (helpline numbers, council contact)
- A fallback outcome is treated as a valid system outcome, not an error
- Partial or cached continuation is not permitted. This is about AI being unavailable; it does not stop the assistant showing the website's reviewed advice from its last good read (see Advice Mode)

Fallback content must include:

- Acknowledgement that the service is temporarily limited
- Shelter helpline: 0808 800 4444, with its hours as Shelter publishes them
- Local council Housing Options contact, where the person's area is known
- The council's out-of-hours emergency line. Outside office hours, this is the best route for a housing emergency: councils run it for exactly that. Where the area is not yet known, the fallback says plainly to call the local council's out-of-hours line
- StreetLink, for someone sleeping rough or with nowhere to stay tonight. It alerts the local outreach team, and it is not an emergency service
- 999 for immediate danger
- Samaritans (if session involved self-harm pathway): 116 123, available 24/7

Every contact shows its hours where it is not open around the clock, so nobody is sent to a closed line. No national housing helpline is open at evenings or weekends, which is why the council's out-of-hours line carries the out-of-hours route.

Checked at source, 11 November 2026:

- [Shelter](https://england.shelter.org.uk/get_help/helpline): 0808 800 4444, "Open: Mon to Fri, 8am to 5pm"; "Closed: weekends and bank holidays"
- [StreetLink](https://www.mungos.org/contact-us/streetlink/): alerts are sent online and passed to the local outreach team; StreetLink "is not an emergency response service"
- Council out-of-hours lines are held in the Housing Pathway Endpoints data. Six of the seven West Midlands councils have one recorded; Solihull's is to be confirmed at source

Rationale: Pretending continuity undermines trust. A safe landing is better than a broken conversation.

## Conversational Behaviour

Within permitted boundaries, AI conversational behaviour is governed by the Street Support Network voice and rules files. These encode interaction standards, language preferences, tone, reassurance patterns, and dignity-preserving defaults.

Conversational standards govern tone and interaction style only; they do not permit the introduction of new content, advice, or decision logic.

These files are integrated once and remain stable. Changes to conversational standards constitute a governance review trigger.

## Where AI Is Not Permitted

AI must not:

| Prohibition | Rationale |
|---|---|
| Make final service matching decisions | Matching is algorithmic and auditable |
| Override safeguarding routing | Safeguarding exits are hard-coded |
| Override escalation thresholds | Escalation logic is prescribed |
| Infer characteristics not stated by user | Protects dignity and prevents discrimination |
| Generate advice content | Advice must be auditable and approved |
| Assign cause or diagnosis to user statements | Reflection permitted; interpretation prohibited |
| Translate critical content without approval | Safeguarding content requires human-approved language |
| Simulate capability during failure | Honest fallback required |

## Explicit Exclusions

The following must never occur:

- AI inferring DV, self-harm, or crisis without user confirmation
- AI writing, restating, summarising or adding to housing, legal or rights advice
- AI translating safeguarding or crisis content on the fly
- AI continuing conversation when API is unavailable
- AI overriding any hard-coded routing or escalation
- AI profiling users based on conversation patterns
- AI retaining or learning from individual session content

## Accountability

- All AI behaviour is traceable to explicit rules in this contract
- No human review exists in the live conversation loop; the system must stand on its own within these boundaries
- AI decisions that affect routing can be explained by reference to this contract
- If AI behaviour is questioned, the answer must be findable here

Future development (out of scope for this version):

- Automated monitoring and exception reporting
- Drift detection against these boundaries
- Periodic review triggers

## Governance

This contract:

- Must not be overridden by convenience or optimisation goals
- Takes precedence over "helpful" AI behaviour
- Must be reviewed if AI capabilities or usage are proposed to expand

Review triggers:

- Any proposal to allow AI to generate advice content
- Any proposal to allow AI translation of critical content
- Any proposal to allow AI to route without user confirmation in sensitive contexts
- Any proposal to allow AI to continue during API failure
- Any expansion of AI authority not covered by this contract

Material changes to AI boundaries require explicit trustee review.

## Summary

AI is a tool for interpretation, not decision-making, authority or advice.

The system is designed so that AI helps users navigate, but humans (through approved content and prescribed logic) determine what users see and are told.

## Version history

| Version | Date | Change |
|---|---|---|
| Draft (PDF) | February 2026 | Initial contract |
| 1.0 | November 2026 | Markdown copy. Scope now names the Safeguarding and Data Enrichment Contracts as governing their own areas. Fallback brought up to date: Shelter's published hours (weekdays only); the council's out-of-hours line as the best route outside office hours; StreetLink and 999 added; hours shown on every contact (checked at source, 11 November 2026). No change to any boundary |
| 1.1 | 27 November 2026 | Free-text handling: AI may suggest what a typed input means, and the assistant reflects it back and acts only once the person confirms it, except a reading that someone is under 16, which goes straight to help for under-16s. Replaces "gentle mapping" for routine inputs (Managing Director, 27 November 2026). 4 December 2026: advice comes from the website's reviewed answers, read live or from the last good read within 24 hours; AI helps only to identify the question, and the person confirms it; "Comprehension Support" is replaced by "Advice Questions" (Managing Director, 1 December 2026; for the board as principle 12). The under-16 exception written into scope, free-text handling and this history to match principles 7, 9 and 10 (technical lead's review, 9 December 2026) |

## Status

Status: For trustee ratification

Approved by: [Pending]

Date: [Pending]
