> **Version 2.2, 2 December 2026 (version 2.1 sent to trustees, 13 November 2026; version 2.0, 11 November 2026).** Version 2.1 was changed after it was sent, so this is version 2.2. This is the full text the trustees are asked to ratify. The pull request shows each change against v2.0 on VA #54. Built from v2.0 on VA #54 (not yet reviewed), with the alignments to the 11 November 2026 decisions listed in the document history. v2.0 is still a draft, so these are made in v2.0 itself rather than as a new version.

# Data Minimisation and Lawful Basis Note

| | |
|---|---|
| **Status** | For trustee ratification |
| **Date** | November 2026 |
| **Version** | 2.2 |
| **Author** | Matt Lambert |
| **Related documents** | Service Matching and Questions Design Note v1.1; Service Matching Contract v3.1; Safeguarding Contract v3.3; Data Protection Impact Assessment v1.1; Terms and Conditions v3; VA Analytics Contract v2.1; Privacy Policy; How We Work: Our Governing Principles |

## 1. Purpose

This note sets out what personal data the virtual assistant handles, why, on what legal basis, and how the design keeps it to the minimum. It is the reference for regulators, funders and partners who ask how the assistant handles personal data.

## 2. What the assistant handles

The assistant does not ask for anything that identifies a person: no address, date of birth or contact details. There is no account, no login and no link between one conversation and another.

Within one conversation, it asks questions that change which help a person is shown. The answers are held only while the conversation runs, in the page's memory and on the server. Nothing is saved in the browser; closing the chat, using Exit this page or closing the page clears it.

Three things leave the conversation, and a fourth if the person chooses:

- **Typed text** goes to its AI provider, Anthropic, to be understood: at the opening question and the advice topic screens, what the person types in their own words; after that, only what the assistant cannot match, and what the person types when asked if there is anything else it can help with (section 8). Button choices are never sent.
- **A postcode or the device's location**, if the person gives one, goes to a postcode lookup service (postcodes.io) to find the council area and the services near the person: the coordinates it returns also give the distances to places to start and, once the live read is on, the nearest services (section 7; technical lead's review of #253, 6 December 2026).
- **A session record** is kept (section 9), and the counts reported are drawn from it.
- **A problem report**, only if the person sends one, through the Virtual Assistant's own reporter (VA backlog 82; VA #132): what went wrong, chosen from a fixed list, and a fixed set of their answers only if they tick to attach them. No free text, no email address and no AI. Nothing is attached if the conversation touched the safety questions, and no session ID is sent. A report that something in the Virtual Assistant felt unsafe or upsetting goes by email to the Managing Director only; other reports are held as issues in a private GitHub repository and emailed to the Managing Director. Kept six months. The reporter is for problems with the assistant, not anyone's own situation (Managing Director, 6 December 2026, replacing the reply email decided on 23 November 2026).
- **A preferred name**, if the person gives one, is used only to address them during the conversation. It is never sent to the AI provider, never counted and never kept.

## 3. Minimisation by design

A question is asked only if its answer adds an endpoint or changes the local match (Service Matching and Questions Design Note, section 3.1). A need asks a population question only if its parent category holds services designed for that group, or the answer adds an endpoint. This note then decides, question by question and pathway by pathway, whether that question is asked: a question whose necessity on a pathway cannot be recorded here is not asked there.

The population questions are a choice: "Would you like to answer a few more questions so I can find services that fit you better?" A person who skips them still gets the statutory routes, fixed contacts and local services for their need. The quick route asks none of them.

**A skipped or declined answer is treated as not stated** (Service Matching Contract v3.1, section 6; Safeguarding Contract, Invariant 3). The assistant assumes nothing from it: nothing is excluded, and services that depend on it are not selected among the five, but stay available through "See all on Street Support". Not asking is therefore the minimisation default, not a loss of access.

Collecting data a pathway does not need would breach Article 5(1)(c) whatever the person agreed to. The question test is the minimisation mechanism.

## 4. Why a consent screen is not used

An earlier version asked people to consent on a screen before any profiling questions. It was removed because consent cannot make unnecessary collection lawful, consent bundled with access to help is not freely given, and the wording did not meet the regulator's requirements for explicit consent.

The extra-questions screen that replaced it is a choice about the conversation. It is not consent and is never relied on as a legal basis. Where consent is the basis for a sensitive question (section 6), it is given at that question.

## 5. Legal basis for all processing: Article 6

The basis is legitimate interests (Article 6(1)(f)), for every field on every pathway, and for a problem report, which holds no free text or contact details (Managing Director, 6 December 2026).

- **Legitimate interest:** connecting people to support that fits them, and understanding whether the service reaches the people who need it. This is Street Support Network's charitable purpose.
- **Necessity:** only answers that change the help shown are asked (section 3). A session record without identifiers is the least that shows whether the service is reaching people.
- **Balance:** nothing identifies the person; answers last only as long as the conversation; only a session record without identifiers is kept; every question can be skipped without losing access to help. A person who prefers to answer nothing can use the website's search and map.

## 6. Sensitive information: Articles 9 and 10

**The principle.** Every sensitive question says, in one natural line, why it is asked, and its Yes answer is an express statement of consent: "Yes, and I agree to you using this to find services" ("they agree" for a supporter, who is asked to check with them first). Choosing that answer is the person's explicit consent (Article 9(2)(a)). Prefer not to say is always offered and stores nothing. Declining loses nothing essential: the statutory routes, fixed contacts and helplines are always shown. This follows the ICO's guidance that explicit consent is confirmed in a clear statement, which the organisation may draft for the person to agree to, and is not inferred from an answer alone ("What is valid consent?", checked 6 December 2026; Managing Director, 6 December 2026, option A, for release condition 8).

The question takes one of two forms:

- **Where the answer only adds specialist services**, the question is an offer: "Some services specialise in supporting LGBTQ+ people. Would services like these be relevant to you? It's up to you, and you'll still get help either way." The choices are the Yes statement above, No and Prefer not to say. The assistant records yes or nothing, never no.
- **Where the answer routes**, the question is asked directly with its reason, with the Yes statement where the question has a yes, and prefer not to say is offered. Ethnicity, which has census groups rather than a yes, is asked in two steps when it is switched on: whether the person agrees to say, with both purposes stated, then the group (VA backlog items 99 and 109).

**Criminal offence data.** Convictions are asked directly with their reason. The condition is consent (DPA 2018, Schedule 1, Part 3, paragraph 29).

**Choosing help is not a disclosure.** Choosing Addiction or Health as the need, or naming "health, including how I'm feeling" or "drink, drugs or gambling" at the noticing step, chooses an area of help or says there may be pressure in an area. It does not say what is happening to the person, and the assistant draws no inference about a condition from it. So these choices are not treated as special category data: they rest on legitimate interests, as the other ordinary answers do (Managing Director, 6 December 2026; ICO special category data guidance, inferences: whether an inference is intentionally drawn or acted on, checked 6 December 2026). The type-of-harm question on the Safety route is different: FGM and sexual assault name what has happened, so those two options are special category information. They are chosen first, so that no question stands in front of help. The next question, "Are you OK to carry on?", carries the consent: its Yes answer reads "Yes, I'm OK to carry on, and I agree to you using this to find services" ("they agree" for a supporter, asked to check with them first). After FGM or sexual assault, "No, show me help now" shows the general safety help, with every national line and the sexual assault centres, and what was chosen is set aside and not used (Managing Director, 8 December 2026, option 1, on the technical lead's review of pipeline #253; VA `feat/safety-agreement-2026-12-08`). The opening of every conversation says, beside the privacy link: "Hello. I'm here to help you find support in your area. I use AI to help understand what you type. Nothing that could identify you is kept, and we count answers anonymously to help improve local services."

**Substantial public interest is not relied on.** Version 1.1 of this note relied on substantial public interest for LGBTQ+ on the domestic abuse and sexual assault pathways, citing Schedule 1 paragraph 12. Paragraph 12 concerns regulatory requirements relating to unlawful acts and dishonesty; safeguarding is paragraph 18. Paragraph 18 does not fit either: it applies only where consent cannot be given, cannot reasonably be sought or would prejudice protection, and an adult counts as at risk only if they have needs for care and support and cannot protect themselves as a result. Consent is available at "Are you OK to carry on?", so it is used.

**Health and disability are not asked.** V4 holds no health or disability population tag, and listings say too little for the answer to change the match (Managing Director, 2 November 2026).

## 7. Field and pathway table

Article 6 basis is legitimate interests throughout. "Consent" means explicit consent given at a question that states its purpose (section 6).

| Field | Pathways asked | Purpose | Category | Article 9 or 10 condition | Declined or skipped |
|---|---|---|---|---|---|
| Crisis gate | Every conversation | Safeguarding screening | Ordinary | None | Not skippable |
| Who it is for | Every conversation | Sets the framing of every question | Ordinary | None | Not sure: the conversation carries on in neutral wording, and the person can explore their need here or with someone in person at a place to start (Managing Director, 13 November 2026) |
| Preferred name | Every conversation, optional | Addressing the person during the conversation | Ordinary | None | Not used |
| Council area | Every conversation | Statutory routes and local services | Ordinary | None | Required for local results; the website's map needs nothing. The device's location is tried first, only with the person's permission, to find the council area and the services near the person. The location, or a postcode the person gives, is sent to a postcode lookup service (postcodes.io) for that alone, and the coordinates it returns give the distances to places to start and, once the live read is on, the nearest services; it is not kept (confirmed against the code with the table, section 13), and the person can choose the area instead (Mid-Conversation Age Detection Design Note, section 14.3) |
| Housing situation | Housing | Sets position and the subcategories matched | Ordinary | None | Housing Options, navigator and Shelter shown |
| Safety (unsafe at home, including exploitation) | Crisis housing | Moves the person to the Safety pathway | Ordinary | None | Housing continues |
| Age | Housing; Finance; Health; Addiction; Employment; Activities. Not on the Safety route: no question goes in front of help there, and where age is not known both centres and Children's Services are shown (Managing Director, 22 November and 6 December 2026) | Safeguarding for under 18s; services designed for young people; stated age limits | Ordinary | None | Not stated: age-limited and age-designed services not selected |
| Care: "Have you ever been in care?" (16 to 24) | Crisis housing, full route (VA #82); Finance; Health; Employment (not yet built) | Choosing the leaving care team and the route; services designed for care leavers. Held in the conversation only | Ordinary: care experience is not special category data | None | Prefer not to say counts as not stated (Managing Director, 11 November 2026): standard results, no care route, care leaver services not selected |
| Council that looked after them: "Which council looked after you?" | Asked only after In care now, Was in care but I've left, or Yes (VA #82) | Choosing the leaving care team and the route. Held in the conversation only | Ordinary: not special category data | None | Prefer not to say counts as not stated: no council is used, and the route for being in care with no council named is shown |
| In care or with a social worker (16 and 17) | Every housing route for 16 and 17 year olds; on the full route, the care question's 16 and 17 answers follow (VA #82) | Whether their worker or duty team comes first; on the full route, In care now or Was in care but I've left leads to the council question, and No, but I have a social worker or No sets the same answer. Held in the conversation only | Ordinary | None | Not sure and Prefer not to say store nothing: Children's Services first |
| Armed forces | Crisis housing; Finance; Employment | Services designed for veterans | Ordinary | None | Not stated: veterans' services not selected |
| Immigration status | Crisis housing; Finance; Health; Employment; Immigration. Not on the Safety route, for the same reason (Managing Director, 6 December 2026) | Public funds routes; regulated advice; designed-for services | Ordinary | None | Not stated: services for a status not selected |
| Household and gender | Crisis housing; Finance; Health; Addiction; Immigration; Employment; Essentials; Activities; sex work option | Stated restrictions; designed-for services | Ordinary | None | Not stated: nothing excluded; gender-restricted and designed-for services not selected. Trans and non-binary answers exclude nothing (parked, Managing Director, 11 November 2026) |
| Children | Crisis housing; Finance; Health; Employment; Essentials; Safety (safe accommodation) | Household routes; designed-for services | Ordinary | None | Not stated: family services not selected |
| Pregnancy, including a partner | Crisis housing | Changes which housing help is right | Health | Consent | Prefer not to say; standard results |
| Dogs | Crisis housing, where the person has nowhere to stay tonight or is staying somewhere temporarily (Managing Director, 6 December 2026) | Services that take dogs; Dogs Trust | Ordinary | None | No lift. "Accepts dogs" never holds a service back |
| LGBTQ+ (offer form) | Crisis housing; Health; Addiction; Immigration | Specialist services added | Sexual orientation | Consent | Recorded as nothing |
| LGBTQ+ or gender (direct, with reason) | Safety: domestic abuse and sexual violence | Changes the organisations and endpoints | Sexual orientation | Consent, after "OK to carry on" | Prefer not to say: the general exit, with every national line and who it is for (Safeguarding Contract v3.3); 999 always shown |
| Ethnicity | Every pathway that asks population questions, except Food | Services designed for ethnic minority communities: any answer except White British lifts them (Managing Director, 9 November 2026); reach and equity counts (section 9) | Racial or ethnic origin | Consent, both purposes stated, given at the question (section 6) | Prefer not to say at the question, or Skip these at the extra-questions screen: nothing lifted, nothing excluded; not counted |
| Convictions, and type if yes | Crisis housing (last; not 16 and 17); Health; Employment | Specialist endpoints, including the arson route; designed-for services | Criminal offence data | Consent, Schedule 1 Part 3 paragraph 29 | Prefer not to say: designed-for services not selected |
| Need chosen; noticing-step pressures | As chosen | The help asked for | Ordinary: an area of help, not a disclosure (Managing Director, 6 December 2026; section 6) | None | Not asked; the person chooses |
| Type of harm (FGM, sexual assault) | Safety route | The help and contacts shown | Health or sexual information | Consent, in the Yes answer at "Are you OK to carry on?" (section 6) | "No, show me help now": the general safety help, with every national line and the sexual assault centres; what was chosen is set aside |
| Food question | Food | The noticing step; the voucher route | Ordinary | None | "Just show me food near me" |
| Access location, used before, outcome | As in section 10 | Reach and accessibility | Ordinary | None | Optional |

The population questions on each need follow the Service Matching and Questions Design Note, section 3.7, and are built only once their row here is confirmed against the build.

**Proposed, for the Managing Director (20 November 2026): the Care, Council and 16 and 17 rows.** They record the two fields VA #82 stores, `careExperience` and `careCouncil`, held in the conversation state only. The 16 and 17 row is aligned to the same build. Neither is in the session record (section 9), and no log statement writes the council answer. The step log records each step's gate (section 9), so reaching the council question shows there. That logs the pathway, not the council pair, as the 31 October design required (Pathway Review 5.2, Failure modes), and care experience is not special category data. Sources: `lib/handlers/sectionC.ts`, `lib/handlers/careLeavers.ts`, `lib/types.ts` and `app/api/chat/route.ts` on VA #82 (`f5e2647`).

**Confirmed by the Managing Director, 23 November 2026 (proposed 20 November): the Ethnicity row.** It records the 9 November rule. The build (VA #81) does not currently log the answer; the section 9 counts apply when analytics is built. The condition follows this note's own pattern (sections 4 and 6): consent is given at the question, which states both purposes in the appendix wording, not at the extra-questions screen. Sources: VA #81 description; `lib/serviceMatcher.ts` and `lib/phrasebank.ts` on VA #81; VA Question Purpose Register Q1 and VA Design and Service Matching Proposal question 8 (`align/population-asking-proposal-2026-11-08`).

**No new field.** The West Midlands restriction record (Service Matching Contract v3.1) describes services, not people. It is applied using answers this table already lists, including the housing situation for services for people sleeping rough. It adds no question and keeps nothing about the person.

## 8. The AI provider

At the opening question ("What are you looking for today?") and the advice topic screens, a message the person types in their own words (more than five characters, not just a number) is sent to Anthropic's API to check whether it is about housing at all and whether it is an advice question. At every other question, only typed text the assistant cannot match to an option is sent, to find which option the person meant. Anything typed when the assistant asks if there is anything else it can help with is sent too. Only that one message is sent, with a short instruction. No conversation history, no identifier and no button choices are sent. The under-16 check runs on the server before any of these calls.

- **Role:** Anthropic is a processor acting for Street Support Network.
- **Terms:** the assistant's API account must be held by Street Support Network, under Anthropic's Commercial Terms, which incorporate its data processing addendum. A key in Street Support Network's own Anthropic organisation was created on 23 November 2026; the technical lead puts it in place, and the earlier key is turned off once the new one works (section 13, condition 1). The Commercial Terms, accepted when the organisation was set up, incorporate the data processing addendum, which includes the UK International Data Transfer Addendum (Anthropic, checked 23 November 2026).
- **Retention:** Anthropic deletes API inputs and outputs within 30 days, unless agreed otherwise, required by law, or needed to enforce its usage policy. Where a message is flagged under the usage policy, it may be kept for up to two years (Anthropic Privacy Center, checked 8 November 2026).
- **Location:** Anthropic processes the message wherever it has capacity (its default; the assistant sets no region) and stores API data in the US (Anthropic, checked 23 November 2026). The assistant's hosting runs in its provider's US East region (technical lead, 23 November 2026). None of this is in the UK or EU. The Managing Director reviewed this on 23 November 2026 against the impact assessment (section 12): the risk stays low, and what matters is that the Privacy Policy says accurately what happens (section 13, condition 7).
- **What is sent, and why:** at the opening question and the advice topic screens the message goes to the API before the server's own matching, because reading a whole sentence places people more accurately than matching words: plain matching misses text that doesn't use an option's words, and misreads text that uses one in passing (Managing Director, 4 December 2026). After that, the server matches typed text against the options first, so only text it cannot match goes. At the opening question and the advice topic screens, a number, a reply of five characters or fewer and obvious off-topic words are not sent for the housing and advice checks. Any typed text the assistant then can't match, including a short reply or a number out of range, is sent to find the option meant.
- **Confirmation:** the assistant reflects back every reading it would act on, and acts on it only once the person confirms. It never acts on AI's reading alone, with one exception: a reading that someone is under 16, at the age questions, goes straight to help for under-16s (VA #124) (VA backlog item 98; AI Usage Boundaries Contract 1.1).

Typed text can contain anything, including a name or an address. The assistant's opening line tells people plainly that it uses AI to help understand what they type (Managing Director, 4 December 2026).

## 9. What is kept

What is kept is a **session record**: one line for each conversation, written to the hosting's logs when it ends. It holds a random session id, council area, user type, age band, need, housing status, safeguarding type, escalation level, duration and route. It is written when the conversation reaches "Was this helpful?", so a conversation closed there still leaves one. The answer to that question (Yes, Partly or No) and, after Yes or Partly, whether they expect to get in touch with any of the support suggested (Yes, Maybe or No) follow on their own line under the same random id; both are chosen from fixed options, never typed, and typed text there is neither recorded nor sent to the AI (Managing Director, 6 December 2026; technical lead's review of #127). Nothing in it identifies the person, and it is not linked to any other conversation. It is kept for as long as the hosting keeps its logs: one day on the current plan (technical lead, 23 November 2026). While the conversation runs, the hosting also logs each step's gate, the council area found, any advice topic detected, an event when the under-16 check triggers (the session id, the step and the kind of trigger), and a line when a call to the AI provider fails (which check, the model and the error type); never what the person typed (technical lead, 8 November 2026; `lib/stateMachine.ts` on VA `staging` and `lib/claudeClassifiers.ts` on VA #85).

The answers added by this note, including ethnicity, and the operational intelligence fields in section 10 are kept only as counts: outcomes by council area, need and route; ethnicity by council area and census group; and immigration status, recourse to public funds and gender, by council area. Two sensitive answers are never combined within one area. Reports leave out any small number that could point to someone. The totals are monthly, by council area, reported on the WMCA tracker and kept for 14 months (Managing Director, 6 December 2026; Analytics Contract v2.1). Counting starts only once the opening sentence saying so is live, never for earlier answers (Managing Director, 2 and 6 December 2026; VA backlog item 107).

## 10. Operational intelligence fields

Access location, used before and outcome for returning users stay as in version 1.1: enumerated, optional, legitimate interests, not special category. They are kept only as counts.

## 11. Purpose limitation

Answers are used only to find help for the person in that conversation, and to produce the session record and the counts drawn from it. Nothing is used for any other purpose, shared at individual level, or linked across conversations.

## 12. Risk and proportionality

The data protection impact assessment (pipeline repo, `governance/Data_Protection_Impact_Assessment_VA_v1_1.md`) weighs each flow. The risk to people from the assistant's processing is low, and the benefit is help that fits their situation. The controls in this note are proportionate to that. On 23 November 2026 the Managing Director reviewed where the typed text goes and how long it is kept (section 8): Anthropic's standard retention of up to 30 days is accepted, and processing outside the UK, covered by the data processing addendum, is within this assessment. The risk stays low.

## 13. Release conditions

The assistant does not go live, including for the trial, until each of these is in place. Each is recorded with its date and a screenshot or written confirmation. They are implementation checks, and none changes the design or its risk assessment. If a check finds something different from this note, the note and the Privacy Policy are corrected before launch, or the setting is changed.

1. **An Street Support Network account with the AI provider.** The assistant's API key belongs to an Anthropic account held by Street Support Network, not by an individual. That puts the data processing addendum between Anthropic and Street Support Network. The account uses Street Support Network's billing, the Managing Director and the technical lead both have access, and any earlier key is revoked once the new one works (Managing Director; the technical lead swaps the key). **Status, 6 December 2026:** met for the switch. The production key sits in Street Support Network's Anthropic organisation and uses its credits (technical lead). It is a short-term key, expiring 26 December; the technical lead replaces it with a workspace key that depends on no one's account before 14 December, and any earlier key is revoked.
2. **The account's terms.** It is an API account under the Commercial Terms, which incorporate the data processing addendum, and API inputs are not used for training (Managing Director). Checked 23 November 2026: the Commercial Terms say Anthropic "may not train models on Customer Content from Services"; this holds once condition 1 is met.
3. **Where the hosting runs.** The region set for the assistant's functions is recorded, and the Privacy Policy names it accurately (technical lead).
4. **What the hosting keeps.** The logs hold only the session record and step logs in section 9, never what a person typed. How long logs are kept, and whether they are copied anywhere else, is recorded. The hosting provider's documentation (checked 11 November 2026) shows its logs can be matched by IP address. So whether the logs hold IP addresses is confirmed, and the Privacy Policy says the hosting provider processes them to run the service, though the assistant does not record them (technical lead). **Status, 6 December 2026 (technical lead, from the hosting provider's documentation, on pipeline #253):** the request logs keep each request's IP address and browser, for one day on the Pro plan; no drains copy them anywhere else; the assistant's logs hold the session record and step logs only. The Privacy Policy and Data Protection Policy say so (#253). **Postcodes, 8 December 2026 (technical lead):** today the postcode lookup puts the postcode in the address it calls, so the hosting keeps it in its request logs for a day and in its data cache. VA #134 sends it in the body of an uncached request instead, which stops both. **#134 is merged before the switch**, so at the switch no postcode is kept in the hosting's logs or cache.
5. **Processing outside the UK.** The safeguard the AI provider and the hosting each rely on for processing outside the UK is confirmed from their terms (Managing Director, with the technical lead). For the AI provider: assessed on 23 November 2026 in the impact assessment's transfer risk assessment, for the account in Street Support Network's own organisation (condition 1); the contracting entity is Anthropic Ireland, Limited (Commercial Terms, checked 23 November 2026). For the hosting: still to confirm (technical lead). **Status, 6 December 2026:** the hosting provider relies on its data processing agreement, with the standard contractual clauses and the UK International Data Transfer Addendum (technical lead, on pipeline #253). Met, subject to the Managing Director's confirmation.
6. This note's table checked against the built question map. **Status, 6 December 2026:** checked. The table matches the build once VA #133 is in (armed forces on Finance and Employment; ethnicity on every pathway except Food, behind its switch); the Safety route rows are corrected to what is built (Managing Director, 6 December 2026). To confirm against staging once #133 is merged.
7. The Privacy Policy, the Terms and Conditions (v3 drafted) and the other footer documents updated to match (go-live plan, workstream H).
8. **The consent wording** checked against the ICO's guidance on explicit consent, as in section 12, with the basis for the confirmation recorded (Managing Director). **Status, 6 December 2026 (Managing Director):** checked against the ICO's "What is valid consent?" (checked 6 December 2026): explicit consent is confirmed in a clear statement, which the organisation may draft for the person to agree to, and is not inferred from an answer alone. Basis for the confirmation: each special category question states why it is asked, its Yes answer is the statement "Yes, and I agree to you using this to find services", Prefer not to say is always offered and stores nothing, and help is the same either way (option A, section 6; built on VA #127). Ethnicity is asked in two steps, the first stating both purposes, when it goes on at the switch (VA backlog item 109). Choosing a need or a noticing-step pressure is not treated as special category data (section 6). Met once #127 and item 109 are in.

The Managing Director confirms and records each condition before authorising deployment, supported by the technical lead's assurance.

One check before launch, by the Managing Director against the ICO's published guidance: that the consent wording in section 6 and the appendix meets the standard for explicit consent. No separate legal advice is sought.

**No appropriate policy document is needed for the assistant.** Special category answers rest on explicit consent, which needs no Schedule 1 condition. Criminal offence data rests on consent under Schedule 1, paragraph 29, which the ICO lists as not needing an appropriate policy document (ICO, "What are the conditions for processing?", criminal offence data, checked 11 November 2026). This changes if the assistant ever relies on another condition, such as substantial public interest or safeguarding. The pipeline's own document (pipeline repo, `governance/Appropriate_Policy_Document_v1_1.md`) is separate and is not changed by this note.

## 14. Relationship to governing principles

- **We act on what is confirmed, not what we infer:** the assistant uses only what people choose to tell it.
- **Privacy and dignity are protected throughout:** nothing identifying is asked or kept; every sensitive question says why it is asked and can be declined.
- **Controls are proportionate to the potential for harm:** low-risk processing, controls to match.

## Appendix: question wording for the phrasebank

For the technical lead's review with the build.

| Question | Wording | Choices |
|---|---|---|
| Opening sentence, beside the privacy link | "Hello. I'm here to help you find support in your area. I use AI to help understand what you type. Nothing that could identify you is kept, and we count answers anonymously to help improve local services." | None |
| LGBTQ+, offer form | "Specialist services exist for people who identify as LGBTQ+. If that's relevant to you, would you like us to include them? It's up to you, and we only use your answer to find services." | Yes, include them / No thanks |
| LGBTQ+ in domestic abuse and sexual violence | "Some organisations specialise in supporting LGBTQ+ people affected by abuse. Is that relevant to you?" | Yes / No / Prefer not to say |
| Pregnancy | "Is anyone in your household pregnant, including you or a partner? This can change which housing help is right for you." | Yes / No / Prefer not to say |
| Ethnicity | "Some services are run by and for particular communities. If you tell us your ethnicity, we can show you those, and it helps us check we're reaching every community. It's up to you." | Census groups / Prefer not to say |
| Convictions | "Some services work with people who have a criminal record, and some convictions change which services are best placed to help. Do you have any criminal convictions? It's up to you." | Yes / No / Prefer not to say |

## Document history

| Version | Date | Change |
|---|---|---|
| 1.0 | March 2026 | Initial note |
| 1.1 | March 2026 | Operational intelligence fields added |
| 2.0 | November 2026 | 11 November alignments: declined or skipped answers treated as not stated, so dependent services are not selected (Service Matching Contract v3.0); the general domestic abuse and sexual assault exit (Safeguarding Contract v3.3); the quick route asks no population questions; the restriction record adds no field; hosting location noted; the AI provider account and hosting checks set as release conditions. Earlier in this version: brought into line with the Service Matching and Questions Design Note. Sensitive questions state their purpose and rest on explicit consent; substantial public interest no longer relied on, and the paragraph 12 citation corrected. Criminal offence data, pregnancy, ethnicity and information given by choosing help added. The AI provider recorded as a processor. Only aggregate counts kept. Field and pathway table rebuilt for the V4 question map |
| 2.1 | 13 November 2026 | "Not sure" who the help is for no longer leads straight to a place to start (Managing Director, 13 November 2026; Service Matching and Questions Design Note v1.1) |
| 2.2 | 19 November to 4 December 2026 | Alignment: decision 5 (19 November); the Ethnicity row to the 9 November rule and the care fields stored by VA #82 (20 November); retention and location as they are; the Ethnicity row confirmed; a problem report's reply email on consent; release conditions 2 and 5 updated from Anthropic's Commercial Terms (Managing Director, 23 November 2026). 4 December 2026: what is sent to Anthropic at the opening question and the advice topic screens, and why; every AI reading confirmed (backlog item 98); the postcode lookup service (Managing Director, on the technical lead's review). 6 December 2026: the problem reporter as built, with fixed choices only; the reply email removed (Managing Director) |

## Sources

- Data Minimisation and Lawful Basis Note v1.1 (VA repo, `docs/va-review-2026-10-31`); Appropriate Policy Document v1.0 and Data Protection Policy v3 (pipeline repo, main); VA Analytics Contract v2.0 (VA repo, `docs/va-review-2026-10-31`).
- Service Matching and Questions Design Note v1.1 (VA #56).
- `app/api/chat/route.ts` on VA `staging`: the three API calls and the session-end log.
- Data Protection Act 2018, Schedule 1, Parts 2 and 3 (legislation.gov.uk, enacted text).
- Anthropic Privacy Center, "How long do you store commercial API data", checked 8 November 2026.
- Managing Director decisions, 8 November 2026.
- Managing Director decision on retention and location, 23 November 2026.
- Technical lead, email of 23 November 2026: hosting region, log retention and what the logs hold.
- Anthropic, "Data residency" (platform.claude.com), "Data Processing Addendum" and "Commercial Terms" (anthropic.com/legal), checked 23 November 2026.
- Managing Director decisions, 23 November 2026: the Ethnicity row confirmed; a problem report's reply email on consent (replaced, 6 December 2026).
- Managing Director decision, 6 December 2026: the problem reporter takes fixed choices only, with no free text, email address or AI.
