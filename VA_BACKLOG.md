# Street Support VA: Implementation Backlog

**Purpose:** Track what we should be considering working on next.
**Last updated:** 2 December 2026

---

## Current

### PR #16: Merged — 15 April 2026
**Status:** Merged to main 15 Apr 2026. 96/96 tests passing.
**URL:** https://github.com/StreetSupport/street-support-va/pull/16

### PR #17: Merged — 22 April 2026
**Status:** Merged to main. 97/97 tests passing.
**URL:** https://github.com/StreetSupport/street-support-va/pull/17

### PR #18: Merged — 29 April 2026
**Status:** Merged to main. 96/96 tests passing.
**URL:** https://github.com/StreetSupport/street-support-va/pull/18

### PR #19: Merged — 14 May 2026
**Status:** Merged to main 14 May 2026. 96/96 tests passing.
**URL:** https://github.com/StreetSupport/street-support-va/pull/19
**Scope:**
- GATE0 case 2 (`Under 16`) missing `safeguardingTriggered: true` and `safeguardingType: 'UNDER_16'` — fixed in `crisis.ts`
- Phrasebank selector (`getPhrase` / `phrase`) widened to accept `userType` — enables `__PROFESSIONAL` phrasebank variants
- `VA_BACKLOG.md` included in commit
- `__PROFESSIONAL` entries deferred to PR #20

### PR #20: Merged — 2 June 2026
**Status:** Merged to main 2 June 2026 (mergedAt 2026-06-02T09:20:22Z; base `main`). Raised against main 14 May 2026; review responded 19 May 2026; approved and merged 2 June 2026. 102/102 tests passing on staging at dd40a7f.
**URL:** https://github.com/StreetSupport/street-support-va/pull/20
**Delivered:** Item 57 (under-16 exit — supporter and professional pathway). Cross-referenced against the merged commit list; Item 57 is the only backlog item the commits close. See Item 57 for the full chain.
**Scope:**
- userType propagation through phrasebank selector (13 sites)
- buildUnder16Exit refactor: inline → phrasebank
- Under-16 v1.1 supporter and 6 __PROFESSIONAL phrasebank entries
- DV/SA v1.1 supporter and 9 __PROFESSIONAL entries; SA 999 line
- Self-harm v1.1 entries added but not wired (deferred to Item 72)
- Orphan cleanup: unsuffixed SELF_HARM_EXIT and UNDER_16_EXIT removed (UNDER_16_EXIT__SUPPORTER orphan retained for separate handling — Item 73)
- Post-review tidy-ups: Item 72 backlog note added (bfed14c); cases 6 and 7 in crisis.ts threaded to session.userType for visual consistency with cases 1 to 5 (dd40a7f); DV __SUPPORTER 999 line locked by test (6b61ebf)
**Deferred to follow-ups (surfaced by PR #20 / its review, NOT closed by it):** Item 71 (B2_WHO_FOR duplication), Item 72 (self-harm wiring), Item 73 (UNDER_16_EXIT__SUPPORTER orphan delete), Item 74 (CHILD_AT_RISK_EXIT v1.1 wiring), Item 75 (SELF DV/SA 999 parity), Item 76 (PROFESSIONAL under-16 abrupt ending), Item 77 (PROFESSIONAL Male/LGBTQ+ DV/SA regression tests), Item 78 (under-16 NSPCC SELF guard hardening).

### PR #21: Merged — 26 June 2026
**Status:** Merged to main 26 June 2026 (mergedAt 2026-06-26T08:55:19Z; base `main`). Raised against main 16 June 2026; approved by James. 110/110 tests passing; tsc clean.
**URL:** https://github.com/StreetSupport/street-support-va/pull/21
**Scope:**
- Item 75 — 999 line added to the nine SELF DV and SA base exits for parity (behavioural change — flagged for James in the PR description)
- Item 74 — `session.userType` threaded through the `CHILD_AT_RISK_EXIT` call site (no behaviour change; completes safeguarding-pathway selector coverage)
- Item 77 — four Male and LGBTQ+ professional regression tests for DV and SA exits
**Test count:** 102 → 110, all green. `tsc --noEmit` clean.
**Commits:** f274f2a, be11c58, bb73d03, plus this backlog refresh.
**Behavioural change flagged for James:** Item 75 adds a 999 emergency line to the SELF (direct-experience) DV and SA exits, so a person disclosing for themselves now sees the same emergency line their supporter does. Called out explicitly in the PR description.

---

## Governance Decisions Log

This log records Tier 2 and Tier 3 governance decisions for trustee visibility. Tier 2 decisions are implementation improvements approved by the technical lead (James) — trustees are notified at the next meeting. Tier 3 decisions are changes to governing principles requiring board approval. Both are recorded here so trustees have a complete picture at each meeting.

**Note:** This log was established 15 April 2026. Changes prior to this date have been reconstructed from PR history and conversation records. Historical recording was incomplete — this log formalises the process going forward.

### Tier 3 — Board decisions

| Date | Change | Approval record | PR |
|------|--------|----------------|----|
| Mar 2026 | Mid-conversation age detection: new safeguarding capability using deterministic pattern matching to detect under-16 disclosures at any gate and route to Children's Services exit. AI influences safeguarding pathway — Tier 3 by nature. | Trustee-Accessible Safeguarding Boundary Summary (Mar 2026) produced and sent to trustees. Design Note v1.1 governs implementation. | PR #16 (implementation, Apr 2026) |
| 11 Dec 2026 | Going live on Sunday evening, 13 December 2026, for both the West Midlands and the national builds. A full copy of the live site allows a roll-back until the editing pause is lifted. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | Pipeline #267, #264 |
| 11 Dec 2026 | Paper 1 approved, with the technical lead's name removed so it refers only to the role. Stands for about six months, or until a significant change, then reviewed. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | Pipeline #263 |
| 11 Dec 2026 | The 33 principles approved, with principles 2 and 25 as corrected in the addendum. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | Pipeline #263 |
| 11 Dec 2026 | Safeguarding Policy v2.3 approved with Option B for section 7.2: no interim power to suspend a listing; any action on a listing is for trustees. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | Pipeline #263 |
| 11 Dec 2026 | AI Policy v4, Data Protection Policy v4, Privacy Policy v4 and Terms and Conditions v3 approved. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | VA #88; pipeline #253, #252 |
| 11 Dec 2026 | Principle of widening the under-16 check agreed (principle 7). The forms are the Tier 2 entry of 13 December below. | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | VA #126 |
| 11 Dec 2026 | Being listed on Street Support page approved (paper 9). | Board meeting, 11 December 2026 (draft minutes, for the Chair to confirm) | Website #457 |

### Tier 2 — Technical lead decisions (trustees notified at next meeting)

| Date | Change | Approved by | PR |
|------|--------|-------------|----|
| Mar 2026 | Crisis gate reordered: immediate danger moved to option 1, under-16 moved to option 2. Reordering within existing system function — Tier 2 per boundary rule (no option delayed or harder to reach). | James Cross | PR #6 |
| Mar 2026 | Special category consent gate removed. Data minimisation by design (quick route architecture) replaces consent gate as the GDPR compliance mechanism. Governed by GDPR Implementation Map v1.0, Data Minimisation and Lawful Basis Note v1.1, Appropriate Policy Document v1.0. | James Cross | PR #9 |
| Apr 2026 | Location gate moved immediately after GATE0 — LA known before profiling begins. Restores original WatsonX design. Tier 2 touching Tier 3 (affects crisis safeguarding path). | James Cross | PR #16 |
| Apr 2026 | "Prefer not to say" removed from CRISIS_UNDER16_LOCATION. Location is routing-critical in a child safeguarding exit — PNTS not appropriate. Framed as a correction rather than a principle change. Note: removing an option from a safeguarding gate is Tier 3 by default under boundary rules — recorded here for Catherine's awareness. | James Cross | PR #16 |
| 13 Dec 2026 | Under-16 check widened (Age Detection Note v1.4, section 4): a word before the age (only, just, aged, like, literally, about, around); nearly or almost an age up to 16; the age in words; 14yo, 14 y/o and no space; "I'm a 14 year old"; "my age is 14"; "I'm under 16". Not someone else's age, a past age, "nearly 17", or a number followed by a listed measure. Within the principle the board agreed on 11 December; flagged for trustees under principle 7. Independent review's fixes applied; 1,912 tests pass. | Managing Director, 13 December 2026; technical lead's matcher (VA #140) adopted with these forms, plus "still", "turning", "just turned", start-of-message forms (not at the questions about children) and ages 1 to 9 only with "years old"; signed off by the technical lead (trigger list in section 4 of v1.4 at `4877a91`, #126 approval, 13 December 2026) | `feat/under16-widen-2026-12-13` and VA #140, merged into #126 on 13 December 2026 |
| 13 Dec 2026 | Safety exits: Housing Options on the modern slavery and sexual violence exits, and the quick exit note on modern slavery. Flagged for trustees, like 3.4's Housing Options. | Managing Director, 13 December 2026, on the technical lead's test runs | VA #141 |
| 13 Dec 2026 | 999 first on every safety exit and question (sexual violence, self-harm, "OK to carry on", retries). The under-16 exit opens with 999 too, flagged for trustees under principle 7. | Managing Director, 13 December 2026 | VA #141 |

---

## Safeguarding Enhancements

### 3. Mid-conversation age detection
**Priority:** High
**Status:** Complete. PR #16 merged 15 Apr 2026. Post-merge governance docs updated 15 Apr 2026.
**Post-merge governance completed:** Design Note v1.2 produced (Section 14 implementation record added). Safeguarding Contract v3.2 produced (test count updated, mid-conversation age detection moved from pending to implemented). Safeguarding Governance Note v3.3 produced (test count updated, mid-conversation age detection row added to test table). Trustee-Accessible Safeguarding Boundary Summary remains a standalone approval paper.

### 88. Safety route: local listings, and Children's Services for 16 and 17 year olds
**Update, 30 November 2026:** the 22 November additions are built. Where age is not known: both sexual assault centres, each under its own heading with who it is for, and Children's Services "if you're under 18" on the domestic abuse and sexual violence results, on #104 (into #93). The council housing team on the domestic abuse results comes with the children restoration, now #105 (into #104). Both independently reviewed or checked through the widget's parser, for James with the safety batch.
**Status:** Built on the care leaver branch `feat/care-leavers-safety-local-2026-11-20`, with C1, and goes to James in #82. Safeguarding-adjacent, so for James.
**Scope:** The Safety screen shows local Safety listings live, beside the contacts. 16 and 17 year olds on the Safety route get Children's Services.
**Source:** Session close-out, 20 November 2026.
**Update, 22 November 2026 (review on VA #50; design note VA #83):** the council's housing team is a fixed contact on the domestic abuse results, from housing-pathway-endpoints.json, and does not depend on the live read of local Safety listings. Where age is not known, the domestic abuse and sexual violence results show both the under-18 sexual assault centre and Children's Services ("if you're under 18") with the adult routes, and age may be asked after "OK to carry on". Not built.

---

## LGBTQ+ Pathway

**Scope note:** LGBTQ+ identity modifies routing only where the nature of the need is materially affected. It does not modify Food, Personal Items, Personal Services, Drop In, Activities, Communications, Financial Help, Advice, Work, or Training.

### 22. LGBTQ+ dynamic matching — local specialist layer for housing
**Priority:** Medium
**Issue:** AKT and Stonewall Housing are correctly hardcoded for LGBTQ+ housing. But local LGBTQ+ specialist orgs in the SSN catalogue (Micro Rainbow, Birmingham LGBT — 26 services total across 3 orgs per pipeline run 28 Feb 2026) are not surfaced dynamically.
**Required:**
- Wire `lgbtq_specialism = yes` (AUTO_VERIFY only) into housing service matching for LGBTQ+ users
- These results surface alongside AKT and Stonewall, not instead of them
- LA-filtered: Micro Rainbow appears for Birmingham users; results are LA-appropriate
**Depends on:** Enriched data with lgbtq_specialism classifications (available — pipeline run 28 Feb 2026)
**Tests needed:** LGBTQ+ housing user sees local specialist org where one exists; non-LGBTQ+ user does not; AKT and Stonewall still shown for all LGBTQ+ housing users

---

## Housing Pathway Gaps

**Source:** Housing pathway mapping audit (Feb 2026) cross-checked against TypeScript codebase via Claude Code. Reference document: Housing Pathway Endpoints Contract v1.0.

### Phase C: New profile fields and routing design required

#### C1. Care leavers (18–20): previously_looked_after field missing
**Priority:** High
**Status:** Built for 16 to 24 on the care leaver branch `feat/care-leavers-safety-local-2026-11-20` (head `f5e2647`). Goes to James in #82, stacked on #81. It carries VA #46 (one age question in four bands; care questions for everyone 16 to 24; no 18 to 20 split), which can close. Scoped Feb 2026. Launch blocker.
**Update, 20 November 2026:** the scope is now 16 to 24 under Pathway Review 5.2: the care question, the council question and endpoints E1 to E7. That supersedes the Required list, the 18 to 20 framing and the Note below. The Future item "Care leavers: extend pathway from 20 to 24" is folded into this one (Pathway Review 5.2, Documents affected). Prefer not to say counts as not stated (Managing Director, 11 November 2026). The seven councils' leaving care contacts are in the data (C1a). The two "not sure" answers keep the local leaving care team, each with a caveat line (Managing Director, 20 November 2026); the caveat lines are in #82 (a93f7d3). Children's Services for 16 and 17 year olds who have left care is for James's safeguarding review on #82. Open: C1b. Gap: C1c.
**Issue:** `previously_looked_after` field does not exist in the codebase. WatsonX had this as a routing variable. Codebase only has generic "contact Leaving Care team" text (stateMachine.ts:942) with no LA-specific lookup.
**Required:**
- Add `previously_looked_after` to UserProfile (types.ts)
- Ask the question when user age is 18–20 (age bracket already collected — question only fires within the relevant age window)
- `socialServices` question asked when age is 16–20 (covers both the 16-17 social services pathway and the 18-20 care leaver pathway)
- When `previously_looked_after = yes` + age 18–20: surface Children's Services (LA-specific), housing navigator (St Basil's), Housing Options, Shelter helpline
- Language reflects 18-20 entitlement (stronger) — see Housing Pathway Endpoints Contract for age-differentiated framing
**Files:** types.ts, sectionC.ts, stateMachine.ts / relevant handler, housing-pathway-endpoints.json
**Note:** Care leavers 21–24 is a separate future item (see Future section). This item covers 18–20 only.
**Tests needed:** 18-20 + previously looked after reaches Children's Services + navigator; 18-20 + not previously looked after does not

#### C1a. Leaving care contacts for the seven councils
**Status:** Done, 20 November 2026. The Managing Director confirmed all seven from the councils' and trusts' own pages. They are in `lib/data/housing-pathway-endpoints.json` on the care leaver branch (`4a0860c`), each with its source and verified date. An entry without both is never shown.
**Source:** care leaver branch, `4a0860c`.

#### C1b. Out-of-area care leavers aged 18 to 24: optional local leaving care support
**Status:** Closed, 26 November 2026 (Managing Director; design paper H6, on #94). Was: open, for the Managing Director. The build shows no local leaving care team to someone looked after outside the area, and shows local Housing Options instead (Decided by the Managing Director, 20 November 2026. `e84a66d`). The open point is whether to show the local leaving care team as optional extra support. The reasoning is recorded in the paper "Care leavers living in a different area" (https://claude.ai/artifact/2TEeYnWDCYHF8HQTsf56B2).

#### C1c. 16 and 17, left care, council named, living outside the seven councils
**Status:** Done, 26 November 2026. Where no Children's Services number is held for the council, the screen gives the find-your-council route, so no unverified number is shown (Managing Director, 26 November 2026; design paper D.7). On #82 at `4ef799d`, carried to #95, #93 and #57. Was: found in review. On the "left care, council named" screen, Children's Services where they are now is shown only where it is held for that council. A 16 or 17 year old living outside the seven councils gets no Children's Services there.
**Source:** `lib/handlers/careLeavers.ts` on the care leaver branch, `f5e2647`.

#### C2. Conviction routing: full redesign
**Priority:** Medium
**Status:** Not started. Fully scoped 15 Apr 2026 following WatsonX audit and research into available provision.
**Issue:** The current conviction question is Yes/No/PNTS and produces no conviction-specific routing. WatsonX collected conviction type but produced no differentiated output. Neither approach is adequate. This item replaces C2 and C3 entirely.

**Governance check required before building:** Service Matching Contract (routing logic change), Housing Pathway Endpoints Contract (new hardcoded orgs), Non-Housing Pathway Endpoints Contract (national advice floor addition).

**Question flow:**

Step 1: "Do you have any unspent convictions that might affect your housing options?" Yes / No. No PNTS — required for routing.

Step 2 (if Yes): "Which of these applies?" Arson / Sexual offences / Violent offences / Other. No PNTS — required for routing.

Step 3: "Do you know whether your conviction is spent?" Yes it is spent / Yes it is unspent / I'm not sure.
- Spent: surface guidance that spent convictions do not need to be disclosed (Shelter housing and criminal records page + Nacro CRSS guidance). Standard housing route.
- Not sure: surface link to Unlock Disclosure Calculator (opens in new window). User returns with answer and proceeds accordingly.
- Unspent: proceed to conviction-specific terminal.

**Conviction-specific terminals:**

**Arson (unspent):**
Honest framing — this creates particular barriers with most housing providers. Do not mention insurance. Warm, practical, does not make the person feel blamed.
Output: Housing Options (LA-specific), housing navigator (LA-specific), Langley Trust (Murray Lodge, Coventry — specialist provision for people with convictions including complex cases; self-referral accepted: 02476 587360 / referrals@langleytrust.org), Unlock housing guide (langleytrust.org), Nacro Criminal Record Support Service (0300 123 1999).
No dynamic service matcher results — honest acknowledgement that mainstream provision cannot accept arson convictions.
LGBTQ+ modifier: if lgbtq = true + age under 25: add AKT (akt.org.uk). If lgbtq = true + age 25 or over: add Stonewall Housing (stonewallhousing.org).

**Sexual offences or violent offences (unspent):**
Honest framing — options are more limited than for other convictions, but some providers assess on a case-by-case basis. You may need to disclose your conviction when approaching providers.
Output order: Housing Options (LA-specific), housing navigator (LA-specific), Langley Trust (as above), dynamic service matcher results with disclosure caveat, Unlock + Nacro CRSS as national advice floor.
Disclosure caveat on dynamic results: "These local services may be able to help, but you are likely to need to disclose your conviction. Your housing navigator or Housing Options team can help you work out the best approach."
LGBTQ+ modifier: same as arson — AKT under 25, Stonewall Housing 25 and over.

**Other conviction (unspent):**
Framing: this type of conviction may have little or no impact on your housing options, but it is worth understanding your position.
Surface Unlock Disclosure Calculator link and Shelter/Nacro disclosure guidance.
Standard housing route — no specialist framing, no Langley Trust.

**Contact data to verify before phrasebank entry:**
- Langley Trust referrals: 02476 587360, referrals@langleytrust.org (confirmed from 2022-23 brochure — verify current)
- Murray Lodge, Coventry: murraylodge@langleytrust.org, 02476 505 759 (confirmed from brochure — verify current)
- Nacro CRSS: 0300 123 1999 (confirmed from nacro.org.uk — verify current)
- Unlock Disclosure Calculator: unlock.org.uk/disclosure-calculator (verify URL live)
- Shelter housing and criminal records page: verify current URL

**Files:** types.ts, profiling.ts or relevant handler, housing-pathway-endpoints.json, phrasebank.ts, stateMachine.ts
**Tests needed:** Arson user reaches Langley Trust + no dynamic results; sexual/violent offences user reaches Langley Trust + dynamic results with caveat; other conviction user reaches standard route; spent conviction user reaches disclosure guidance only; LGBTQ+ + any unspent conviction + under 25 adds AKT; LGBTQ+ + any unspent conviction + 25 or over adds Stonewall Housing.

---

## Pipeline Pre-Rollout Validation (new, 12 Mar 2026)

**Context:** The enrichment pipeline, scraper, and classifier were built and tuned against WMCA data. When SSN expands to a new geographic area, the pipeline must be validated against that area's data before any enriched output is used. This section defines the validation procedure and the code required to support it.

**Depends on:** Git repo for pipeline (needs James's help). Current WMCA governance review completed (produces the baseline snapshot).

### 34. Baseline snapshot from current WMCA governance review
**Priority:** High (prerequisite for everything below)
**Status:** Inputs cleared May 2026. Baseline can now be locked. Specifically: the May 2026 review pass produced 21 decisions which were written back via `wmca_review_writeback_v1_2.py`; cross-boundary findings approved under Data Enrichment Contract v2.1 amendment (April 2026); safeguarding classifier v2.4 with precedent inheritance applied. The May 3 enriched output (`wmca_enriched_services_2026-05-03.json`) is the candidate baseline. Locking it requires the version-controlled pipeline repo (which itself is not yet in place) and a brief governance moment to mark "this is the approved state."
**Required:** When Matt completes the governance review (REVIEW items decided, AUTO_VERIFY/AUTO_REJECT spot-checked, rules confirmed), the approved enriched output file is saved as the baseline snapshot: `wmca_baseline_YYYY-MM-DD.json`. This is the anchoring artefact for all future regression checks. Must be version-controlled in the pipeline repo once it exists.
**Governance:** The baseline is a governance artefact, not just a data file. It represents "this is the approved state of enrichment for this area." Any future run that produces different verdicts for unchanged services must be explained.

### 35. Pipeline validation workflow
**Priority:** High (pipeline workstream)
**Status:** Not started. Blocked by items 34 (baseline) and git repo.
**Required:** A guided workflow script (`validate_pipeline_run.py`) that runs after every pipeline run. This is not a black-box pass/fail check. It is a structured human review process where automation prepares findings and the operator makes decisions at each step. Follows the Prepared Judgment pattern: automation surfaces, human decides, decisions are recorded.

The script must be usable by anyone with pipeline access without prior knowledge of the system. Each step presents findings, explains what they mean, prompts for a decision, and records the decision in the output report.

**Design principles:**
- Every automated finding is presented with enough context for the operator to make a judgment. No "3 items flagged" without showing what they are and why they were flagged.
- Every decision point states what the operator is being asked to decide and what the consequences are.
- The operator can record notes against any decision (e.g. "accepted because X", "needs follow-up with Y").
- The output is a complete record of what was checked, what was found, and what was decided. It is a governance artefact, not just a log.

**Workflow structure:**

**Phase 1 — Automated analysis (no human input needed):**
The script runs all checks and prepares a structured findings report. This phase is silent (or progress-only output). The operator does not need to interact until Phase 2.

Checks performed:
- Verdict stability: compare every service present in both the new run and the baseline. Identify any service where the verdict changed but the description, org name, and category did not. Expected cause: rule changes. Unexpected cause: bug or data corruption.
- Known org coverage: check every entry in KNOWN_MH_ORGS and KNOWN_DV_ORGS against the dataset. Report entries matching zero orgs (stale) and entries matching more than one org (potentially too generic), showing which orgs matched each entry.
- Proportion comparison: AUTO_VERIFY, AUTO_REJECT, and REVIEW proportions compared to baseline. Per-LA service counts compared to baseline.
- If new area data is present: unmapped client group tags, unmapped category keys, location restriction pattern gaps, radius coverage, new area review queue proportion vs baseline.

**Phase 2 — Guided review (operator works through findings):**
The script presents findings one section at a time and prompts the operator through decision points.

*Section 2a — Verdict changes:*
- For each service with a changed verdict: show service name, org, old verdict, new verdict, whether the description/category changed.
- Decision prompt: "Accept this change? (y/n/note)" for each item.
- If description changed: probably fine (data updated on SSN). If description unchanged but verdict changed: likely a rule change — operator confirms this was intentional.

*Section 2b — Known org health:*
- Show each known org entry with its match count and matched org names.
- Decision prompts for entries matching zero orgs: "This entry matched no orgs. Remove from list? (y/remove/keep with note)"
- Decision prompts for entries matching multiple orgs: "This entry matched N orgs: [list]. Are all matches genuine specialists? (y/n/note)"

*Section 2c — Proportion shifts:*
- Show current vs baseline proportions. Flag any shift > 5 percentage points.
- If flagged: "AUTO_VERIFY proportion shifted from X% to Y%. This may indicate [possible causes]. Investigate before proceeding? (y/accept/note)"

*Section 2d — New area checks (only when expanding):*
- Unmapped client group tags: show each unmapped tag with example services. Decision prompt: "Add to CLIENT_GROUP_MAP? (y/skip/note)" for each.
- Unmapped categories: show each unmapped category key with example services. Decision prompt: "Add to classifier category lists? (y/skip/note)" for each.
- Location restriction gaps: show any new LA names found in descriptions but missing from LOCATION_RESTRICTION_PATTERNS. Decision prompt: "Add to patterns? (y/skip/note)".
- Radius coverage: show services fetched vs total for each new LA. Flag where total exceeds fetched by >10%. Decision prompt: "Increase radius or add secondary search point? (y/accept/note)".
- Review queue proportion: show new area REVIEW rate vs baseline. If significantly higher: "New area REVIEW rate is X% vs baseline Y%. This suggests current rules may not fit the new area's data well. Investigate before proceeding? (y/accept/note)".

*Section 2e — VA endpoint checklist (only when expanding):*
- For each new LA: show which VA data slots are filled and which are empty (Housing Options, Children's Services, OOH, SARC, DV crisis line, navigator orgs, DV orgs, immigration orgs).
- Decision prompt for each empty slot: "This data requires manual verification against primary sources. Mark as: (todo/not-applicable/note)".

**Phase 3 — Report generation:**
The script compiles all findings and decisions into a validation report (markdown file). The report includes: run metadata (date, input file, baseline file, rules version), all automated findings, all operator decisions with notes, a summary of open items (anything marked for follow-up), and a final status (clear / has open items / blocked).

The report is saved alongside the pipeline output: `validation_report_YYYY-MM-DD.md`. It is a governance artefact and should be version-controlled alongside the pipeline output.

**Implementation note:** The interactive prompts should work in a terminal but the script should also support a `--non-interactive` mode that generates the findings report without prompts (for CI or batch processing). In non-interactive mode, any finding that would normally require a decision is flagged as "REQUIRES REVIEW" in the report.

### 36. New location onboarding procedure
**Priority:** Medium (governance, not code)
**Status:** Not started. Draft after validation script is built.
**Required:** A step-by-step procedure document for onboarding a new geographic area to the enrichment pipeline and VA. Written so that anyone with pipeline access can follow it without prior knowledge of the system. Each step specifies what to do, what the expected output is, and what decisions need to be made before proceeding.

This document is the operational companion to the validation script (item 35). The validation script implements the automated checks; this document provides the full context, rationale, and manual steps that sit around them.

**Step 1 — Scraper configuration:**
- Add new LA centre coordinates to `LA_CENTRES` in the scraper
- Assess whether `SEARCH_RADIUS_KM` is appropriate for the new area's geography (compact urban vs spread rural). For irregularly shaped or large LAs, consider multiple search points per LA.
- Add new LA names to `LOCATION_RESTRICTION_PATTERNS` in the pipeline
- **Decision:** Confirm radius strategy before running (single point vs multi-point per LA)

**Step 2 — Fresh scraper run:**
- Run scraper with new configuration
- Check per-LA service counts and radius coverage warnings
- Verify new area orgs are matching to service-providers (no orphaned services)
- **Decision:** Are service counts plausible for each new LA? Any warnings to investigate?

**Step 3 — Pipeline run with validation workflow:**
- Run enrichment pipeline on combined data (existing areas + new area)
- Run validation script (item 35)
- Work through the guided review: regression checks confirm existing area verdicts are stable; expansion checks surface unmapped tags, categories, and gaps
- **Decision points:** All handled within the validation workflow (item 35). Operator works through each finding and records decisions.

**Step 4 — Known org and rule updates:**
- Research specialist orgs for the new area: DV directories, MH provider lists, LA commissioning records, local specialist directories
- Add confirmed specialists to KNOWN_MH_ORGS and KNOWN_DV_ORGS. Each entry must be specific enough to avoid false positives (see comment in classifier code). Document rationale for every addition.
- Address any generic entries that false-positived against new data (from collision report in step 3)
- Add any new category mappings needed
- **Decision:** Are the known org lists complete for the new area? Any classifier rules that need adjustment?

**Step 5 — Re-run pipeline with validation:**
- Re-run pipeline with updated rules
- Re-run validation workflow
- Confirm regression check passes and expansion checks are clean
- **Decision:** Are all findings resolved, or do steps 4-5 need another iteration?

**Step 6 — VA endpoint population (manual, not automatable):**
- Populate `housing-pathway-endpoints.json` for each new LA: Housing Options (phone, URL), Children's Services (phone, OOH phone), navigator orgs, DV orgs, immigration orgs
- Populate `safeguarding-endpoints.json` for each new LA: SARC contact, DV crisis line
- Verify all contact data against primary sources (council websites, org websites). Do not trust any data that has not been checked against the primary source — the standing pattern from the Feb 2026 contact data audit applies.
- Run VA endpoint checklist from validation script to confirm all slots filled
- **Decision:** All slots filled and verified? Any slots marked not-applicable with documented rationale?

**Step 7 — Governance review:**
- Matt reviews REVIEW queue for new area (decide yes/no for each item)
- Matt spot-checks AUTO_VERIFY and AUTO_REJECT for new area
- If satisfactory, approved output becomes the new baseline snapshot (replaces previous)
- Update Data Enrichment Contract if any new rules or known orgs were added
- Update Safeguarding Contract if new safeguarding-adjacent orgs were added
- **Decision:** Approve new baseline? Document any exceptions or follow-up items.

**Note:** Steps 4-5 may iterate. The first run reveals what needs updating, the second confirms the updates work. This is expected and not a sign of problems.

**Governance home:** This procedure sits under the Data Enrichment Contract as a pre-rollout requirement. The contract should reference it once the procedure is finalised.

### 37. Audience check on specialism flags (watch brief)
**Priority:** Low (watch brief, not a gate)
**Status:** Noted 12 Mar 2026. Review after first live pipeline run.
**Context:** Specialism flags currently answer "is this service in domain X?" The VA needs "is this service appropriate to show to population Y?" In principle these can differ (e.g. a DV perpetrator programme is DV specialist but should not be shown to a survivor). In practice, SSN lists services for people seeking support — perpetrator programmes, employer MH services, and research studies are not in the dataset because they don't serve SSN's user population.
**What to check on first live run:** Scan all services classified as `dv_specialism = yes` and `mental_health_specialism = yes`. Confirm none are aimed at a different audience (perpetrators, employers, researchers, professionals). If any are found, scope audience sub-classification at that point.
**Edge case noted:** ISVA services (Independent Sexual Violence Advisers) may appear under DV orgs. A DV survivor being shown an ISVA service at an org that also does DV work is not a wrong match — the org can redirect internally. Only a concern if a standalone ISVA service with no DV provision gets flagged as DV specialist. Check for this on first run.
**Not a gate:** Does not block service matcher integration. The risk is theoretical given SSN's dataset. If the first run reveals genuine audience mismatches, upgrade to a blocking item at that point.

### 38. Feedback loop: human review decisions as classifier training data
**Priority:** Medium (pipeline workstream)
**Status:** Implemented May 2026. Goes beyond original scope.
**Implementation summary:**

The feedback loop is now built and operational. Three components landed (writeback v1.2, candidate generator v1.1, precedent inheritance in safeguarding classifier v2.4), governed by Reclassification Protocol v1.1. Tested end-to-end on the May 3 pipeline re-run: 21 review decisions from the May 2026 review pass now auto-resolve from precedent on every future run; the four v2.4 rule changes (MH-R6 structural fix, KIKIT pattern) handle ~4 additional cases from rules. May 3 review bucket: 0 items.

**Components built:**
- `wmca_review_writeback_v1_2.py` — applies decisions from annotated CSV to enriched dataset, parses structured tags from reviewer notes, writes precedent log entries.
- `wmca_candidate_generator_v1_1.py` — reads precedent log, surfaces three streams of candidates (rule changes, listings curation, investigations) with min-support thresholds.
- Precedent inheritance in `safeguarding_classifier_v2_4.py` — classifier consults precedent log before falling through to rules; verdicts from precedent carry rule_id 'PRECEDENT'.

**Beyond original spec:**
- Original spec described feedback as a comparison/analysis loop with the reviewer choosing when to analyse. Built version inherits decisions automatically at classification time, so review work compounds across runs without any manual analysis step.
- Original spec covered classifier rule refinement only. Built version also surfaces listings curation candidates (three categories: ambiguity, insufficient information, category mismatch) and investigations.
- Original spec did not anticipate listings as a parallel output of the loop; that emerged from Eliz's observation that much of her review time was about listing quality, not classifier quality.

**References:**
- Reclassification_Protocol_v1_1.docx (the operating procedure)
- Safeguarding_Classifier_v2_4_Release_Note.docx (the classifier change with precedent inheritance)
- SSN_Data_Pipeline_Architecture.docx Part 2 (May 2026 entries)

**Original specification preserved below for reference:**

**Issue:** Every time a human reviews an item and decides "yes, this is a specialism" or "no, it isn't", that decision is signal. Currently these decisions are not stored in a way that feeds back into the classifier. The system stays the same quality rather than improving over time.

**Two uses for accumulated human decisions:**

**Rule refinement.** After enough human reviews, patterns emerge. If every service with phrase X in the description hits REVIEW and the human always says yes, that phrase is a candidate for a new AUTO_VERIFY signal word. If every service from org Y hits REVIEW and the human always says no, that org is a candidate for AUTO_REJECT. The review queue shrinks over time because the classifier learns from decisions. New rules still require documented rationale before addition (per classifier governance), but the feedback data tells you *which* rules to consider.

**Confidence validation.** The AUTO_VERIFY and AUTO_REJECT verdicts can be checked against accumulated human spot-check decisions. If the classifier auto-verified 50 MH services and 48 of the spot-checks agreed, that's 96% accuracy. If only 40 agreed, the rules need revisiting. This is the error rate signal the governance note says should trigger review (>5% threshold). Without the feedback loop, you can only measure this during a full review cycle. With it, accuracy accumulates passively.

**Mechanism:**
- Each human decision is stored as a record: service key, field, classifier verdict, human verdict, optional note, date, reviewer.
- Storage format: JSON file alongside pipeline output, one record per decision. Appended over time, not overwritten.
- A comparison script surfaces disagreements and patterns: "the classifier said AUTO_VERIFY on 12 items you reviewed — you agreed with 11 and disagreed on 1. Here's the disagreement: [details]." Also: "these 5 REVIEW items all have phrase X in the description and you said yes to all of them — consider adding X as an AUTO_VERIFY signal."
- The comparison script runs as an optional phase in the validation workflow (item 35), after the operator has completed their review. It does not run automatically — the operator chooses when to analyse accumulated feedback.

**What this is not:**
- Not automated rule changes. Human decisions inform rule *candidates*. Adding a rule still requires documented rationale and governance review.
- Not real-time. Feedback accumulates over review cycles and is analysed periodically. No live learning loop.
- Not dependent on volume. Even a single review cycle produces useful signal. The value compounds over time but the mechanism works from day one.

**Depends on:** Item 34 (baseline snapshot — the first review cycle produces the first feedback data). Git repo for pipeline (feedback files need version control).
**Files:** New: `review_decisions.json` (append-only feedback store), `analyse_feedback.py` (comparison script). Integration point: validation workflow (item 35) Phase 2 gains an optional "analyse accumulated feedback" step.

---

## Enrichment Code Fixes

### 9. Under-18 safeguarding flag not populating
**Priority:** High (safeguarding compliance)
**Issue:** No pre-computed `accepts_under_18s` boolean exists. `matchesAge()` only checks youth/elderly keywords, not "18+ only" or "Under 18s only". A service tagged "18+ only" in client_groups would still show to a 16-17 year old.
**Source:** Edge cases audit (Feb 2026). Confirmed by Claude Code (Feb 10).
**Status:** Scoped, not yet implemented.

**Adjacent finding (May 2026):** The May 2026 review pass surfaced a related but separate issue at the extractor level — Growbaby cots was misclassified as accepting under-18s because the description mentions "items for children aged 0-2". The age refers to product recipients, not service users. Items-category services need an explicit accept_under_18s statement, not just an age range mentioned in description. Carried by precedent log for now (Growbaby auto-resolves on every future run via the May 2 decision); structural fix is in the enrichment pipeline's age extractor when this item is implemented.

### 10. Contradictory gender data not detected
**Priority:** High
**Issue:** `matchesGender()` uses two independent signals OR'd together with no conflict check. Examples: client_groups ["Men"] but description "women's refuge"; client_groups ["Women", "Men"] treated as both women-only AND men-only.
**Source:** Edge cases audit (Feb 2026). Confirmed by Claude Code (Feb 10).
**Status:** Scoped, not yet implemented.

### 10b. Gender substring matching lacks word-boundary awareness
**Priority:** High
**Issue:** `womenOnlyTerms` includes "mothers", "pregnancy" etc. Substring matching means "help for fathers and mothers" flags as women-only because "mothers" matches.
**Source:** Claude Code analysis (Feb 10).
**Status:** Not yet scoped.

**Adjacent evidence (May 2026):** The May 2026 review pass confirmed this as a real failure mode in production data. Non Violentiam CIC was misclassified on a weak signal alone ("pregnant women" as gender restriction). The website confirms Non Violentiam is genuinely women-only DV refuge so the verdict ended up correct, but the reasoning was wrong — the classifier saw "pregnant women" as a population mention in the description rather than as an explicit gender restriction. Need-statement vs population-mention distinction is the deeper fix. Carried by precedent log for Non Violentiam; structural fix is at the gender extractor level when this item is implemented.

### 87. Typed gender answers read on whole words
**Status:** Built on VA #81 (`cb6677b`), open, for James.
**Scope:** Typed gender answers at B4, B5, C3Q4 and the DV and SA questions are read on whole words, with trans read first, so a trans answer never meets hard gate B. A negation such as "not male" names nothing. Buttons and numbers are unchanged. Known and unchanged: "woman to man" goes to the AI reading, and single-letter fragments use the old fallback.
**Related:** items 10 and 10b concern the enrichment data, not typed answers. Whether VA #81 affects either is not established.
**Source:** VA #81 description.

---

## Refactoring: Ready to Implement (Low Risk)

### 46. 'Prefer not to say' responses should store `null`, not `false`
**Priority:** Low
**Status:** Complete — PR #17 merged 22 Apr 2026.
**Issue:** 'Prefer not to say' selections mapped to `false`, collapsing two distinct states: user said "no" vs user declined to answer. Broke the type integrity rule (boolean fields hold `true`, `false`, or `null` only).
**Audit findings (11 Apr 2026):** Two fields needed fixing: `lgbtq` (stateMachine.ts:1204) and `hasChildren` (stateMachine.ts:1276). `housingOptionsInvolvement` already correct. Fix exposed a routing bug: `routeToNextProfileQuestion` used `=== null` to decide whether to ask a question — PNTS `null` was indistinguishable from "never asked" `null`, causing hasChildren to re-ask on PNTS selection.
**James's direction (13 Apr 2026):** Pass `after: '<field>'` from the caller into `routeToNextProfileQuestion` so the router knows what was just handled rather than inferring from null state. Avoids need for a separate `askedGates` Set.
**Implementation:** 9 call sites audited. Call sites 3–9 pass `after: '<field>'` for the field just handled. Call sites 1–2 (initial routing) stay parameter-free. Both PNTS fields now store `null`. Regression test added: PNTS through B5_PROFILE_CHILDREN does not re-trigger the gate. `after` param subsequently typed as union (`'age' | 'gender' | 'lgbtq' | 'convictions' | 'nrpf' | 'children'`) in PR #18 — compile-time protection against typos.
**Issue:** 'Prefer not to say' selections currently map to `false`, collapsing two distinct states: user said "no" vs user declined to answer. No routing is affected today, but it breaks the type integrity rule (boolean fields hold `true`, `false`, or `null` only) and obscures the distinction if routing ever needs to differentiate.
**Audit findings (11 Apr 2026):** Two fields need fixing: `lgbtq` (stateMachine.ts:1204) and `hasChildren` (stateMachine.ts:1276). `housingOptionsInvolvement` already correct. String fields all correct.
**James's direction (13 Apr 2026):** Pass `after: '<field>'` from the caller into `routeToNextProfileQuestion`. Implemented: 9 call sites audited, call sites 3–9 pass `after`, call sites 1–2 stay parameter-free. Both PNTS fields now store `null`. Regression test added.

### Phase 1: Cleanup

#### 1.1 Delete duplicate route file
**Risk:** Low | **Lines saved:** 87
**File:** `app/location/route.ts`
ChatWidget calls `/api/location`, so this file is unreachable dead code. Confirmed by Claude Code.
**Tests needed:** No routing tests break after deletion.

#### 1.2 Consolidate duplicate phrasebank content
**Risk:** Low-Medium | **Lines saved:** ~200
**Issue:** Section C profiling questions and terminal building functions contain identical or near-identical text blocks. Some are duplicated across multiple handlers.
**Required:** Consolidate to shared phrasebank references. Reduces risk of content drift.
**Files:** phrasebank.ts and all handler files

### Phase 2: Handler simplification

#### 2.1 Extract B5 terminal builder
**Risk:** Medium | **Blocks:** Phase 3
**Issue:** `buildNonHousingTerminal` in stateMachine.ts is the remaining blocker for B5, B7, B7A handler extraction.
**Required:** Extract to shared.ts or terminal.ts, wire cleanly, all tests pass.
**Depends on:** shared.ts stable (PR #3 merged — completed).

#### 2.2 Extract B7 and B7A handlers
**Risk:** Medium | **Depends on:** 2.1
**Files:** stateMachine.ts → prevention.ts / homeless.ts as appropriate

### Phase 3: Data consolidation

#### 3.1 Move all LA contact data to housing-pathway-endpoints.json
**Risk:** High (safeguarding-adjacent) | **Depends on:** la-contacts.json consolidation ✅ complete (PR #6)
**Required:** Review stateMachine.ts for any remaining hardcoded LA numbers. National helplines correctly remain inline.
**Note:** la-contacts.json has been removed. housing-pathway-endpoints.json is now the single source. Safeguarding Contract reference updated in v3.1 (25 Mar 2026).

### Phase 4: Codebase audit cleanup (new, 12 Mar 2026)

**Priority:** Low (housekeeping, no user-facing impact)
**Status:** Audit complete 12 Mar 2026. Cleanup not started. Unblocked — PRs #7-#10 all merged.
**Risk:** Low. All items are dead code removal. No routing, safeguarding, or user-facing behaviour changes.

**Findings from comprehensive codebase audit:**

**Dead SessionState fields (20 written but never read):** `intentType`, `locationMethod`, `userType`, `housedSituation`, `duration`, `income`, `priorUse`, `alreadySupported`, `currentSupportingOrg`, `preventionEmployment`, `preventionPriorSupport`, `preventionSafeguardingSignals`, `consentGiven`, `eussStatus`, `ethnicity`, `inCare`, `youthServicesFlag`, `safeguardingTriggered`, `escalationLevel`, `terminalOutcome`. Plus 2 initialised but never written: `additionalNeeds`, `unclearCount`.
**Action:** Before removing, verify each against planned features. Keep fields needed for: analytics (`terminalOutcome`, `safeguardingTriggered`, `escalationLevel`), care leavers pathway (`inCare`, item C1), Article 9 (`ethnicity`, PR #7). Fields collected on FULL route (`housedSituation`, `duration`, `income`, `priorUse`, `alreadySupported`, `currentSupportingOrg`, prevention fields) may feed `buildTerminalServices` or `toUserProfile` indirectly — verify before removing. Genuinely dead candidates: `intentType`, `locationMethod`, `userType`, `consentGiven`, `eussStatus`, `unclearCount`, `additionalNeeds`, `youthServicesFlag`.

**Dead handler functions in profiling.ts (6 exported, never imported):** `handleB1LocalAuthority`, `handleB2WhoFor`, `handleB3AgeCategory`, `handleB4Gender`, `handleB6HomelessnessStatus`, `handleB7HousedSituation`. Same logic exists inline in stateMachine.ts processInput switch. Left over from incomplete handler extraction (PR #3).
**Action:** Remove all 6. The inline versions in stateMachine.ts are the active ones.

**Orphaned phrasebank entries (~21 defined, never referenced by any handler):** Full list to be confirmed during cleanup. Includes `B5_PROFILE_NRPF` (replaced by `IMMIGRATION_STATUS_ASK` in PR #7).
**Action:** Remove all confirmed orphans. Verify each is genuinely unreferenced before removal.

**Unused gate types:** `TERMINAL_SERVICES` defined but never used. `ESCALATION_LEVEL_3` has no handler.
**Action:** Remove if confirmed dead. `ESCALATION_LEVEL_3` may be planned future work — check backlog before removing.

**WatsonX patterns:** Clean. No legacy patterns found.

**Implementation:** Single cleanup PR. One commit per category (dead fields, dead handlers, dead phrasebank, dead gates). Easy review for James.

---

## Ethical AI Review (from IBM Five Pillars review, Feb 2026)

### 12. Service matching: deterministic algorithm design
**Priority:** High (design work)
**Issue:** Current matching uses hard gates with no scoring or ranking. When multiple services pass, there is no principled ordering — services appear in catalogue order, which is arbitrary.
**Required:** Develop a match scoring algorithm that produces a match percentage for each service based on explicit criteria alignment. Score is deterministic, not AI-interpreted at match time. Results ordered by score.
**Design principle:** Scoring is mechanical and auditable. Frontend stays simple. Backend enrichment makes inputs cleaner.
**Depends on:** Items 9/10/10b (enrichment fixes for clean criteria).
**Governance note:** Score must be derived from algorithm, not AI. Keeps it within Service Matching Contract.

### 13. Explainability: session-level transparency logging
**Priority:** Medium
**Issue:** No structured log exists of what routing decisions were made during a session and why. Makes audit and accountability harder.
**Required:** Session-level decision log (not user-facing) recording: which gates fired, which profile variables triggered which outcomes, which services were matched and why.
**Governance note:** Must stay within Analytics Contract scope — enumerated values only, no free text, no personal data.

### 14. Match scoring algorithm
**Priority:** High (design work)
**Issue:** No principled ordering of matching results.
**Proposed design:**
- Algorithm produces a match score (percentage) for each service based on how service criteria align with user profile
- Score derived from the same explicit criteria used for hard-gate checks (deterministic, not AI-interpreted at match time)
- Results ordered by match percentage
- Score not surfaced to user by default, but present in the system so it can be asked about, audited, and explained during the session
**Depends on:** Item 12 (matchServices), items 9/10/10b (enrichment fixes for clean criteria).
**Governance note:** Score must be derived from algorithm, not AI.

### 15. Fairness: enrichment normalisation layer
**Priority:** High (design work)
**Issue:** Service descriptions use varied language for the same eligibility criteria. Language quality becomes a bias factor if not normalised.
**Required:** Define a standardised vocabulary for each eligibility field. Enrichment instructions include explicit normalisation rules. This sits in the AI interpretation step (enrichment pipeline), not the matching algorithm.

### 86. Population tags lift services
**Status:** Built on VA #81 (`cb6677b`), open, for James.
**Scope:** Tags come from the platform's V4 population keys. A tag lifts a service and never hides one, and hard gate B is unchanged. The answers that lift, and the tag each lifts, are tabled in the VA #81 description. Ethnicity: any answer except White British lifts services for ethnic minority communities (Managing Director, 9 November 2026). The answer stays in the session and is not logged. The trans answers, Non-binary or other and Prefer not to say lift nothing.
**Governance:** the design note's section 6 ethnicity row contradicts the build and is to be aligned; the lawful basis is recorded in the Data Minimisation and Lawful Basis Note.
**Update, 22 November 2026:** the design note's ethnicity row now agrees with the build, and the question takes the VA #63 wording with both purposes stated (VA #83). Declined answers: the Service Matching Contract's 11 November rule stands (VA #84). It applies to "only for" and "designed for" services, which a tag alone cannot identify, so #81 applies it once the WMCA record of restrictions exists (pipeline backlog item 23; comment on #81). Whether an "Ethnic minority communities" lift can work at all is to be explored with James (Managing Director, 22 November 2026). **Update, 29 November 2026:** the question no longer says it "helps us check we're reaching every community", as nothing counts the answer yet, and the question and lift are switched off (item 99).
**Update, 23 November 2026:** the declined-answer rule is built on VA #92 from the record of restrictions (item 91), switched off until December.
**Source:** VA #81 description; `lib/serviceMatcher.ts` on VA #81.

### 90. Ethnicity question: census-group options
**Status:** Built, 6 December 2026, on `feat/ethnicity-census-groups-2026-12-06` (into #127): White British; White, other; Asian or Asian British; Black or Black British; Mixed or multiple; Other ethnic group (including Arab); Prefer not to say. White British is kept apart for the lift rule. Was: decided 9 November 2026, not built.
**Scope:** The answers use the five census high-level groups, with a short list beneath each (Service Matching and Questions Design Note, section 3.1).
**Related:** item 86.

### 91. The record of restrictions in the matcher
**Status:** Built on VA #92 (`387600f`), switched off (`VA_RESTRICTIONS=on` switches it on), open, for James. 808/808 tests; an independent reader checked it and its three bugs are fixed.
**Scope:** `lib/restrictions.ts` reads the reviewed WMCA record (pipeline item 23, #255). Only gates A and B exclude, and only on a stated answer; services designed for a group, or shown only where a condition applies, are recommended only where the person has said it applies, and stay under See all; either-or groups count if either applies; either-or and per-location ages are held as branches. On the Safety route only gate B applies (20 November). Group mappings: Managing Director, 23 November 2026 (pipeline decisions log 69): a child under 5 counts as Parents and families; benefits from the income or work answer; refugees, asylum seekers and migrants kept apart; leaving prison from the housing route.
**Open:** how a live platform service is linked to its listing, so the record governs anything (James, VA #92); whether "Indefinite leave to remain" counts as Migrants (pipeline item 24); the 19 "ranks higher" entries are not yet used; the record's `exclusion_effect` text for branched ages still says "never split".
**Source:** VA #92 description; pipeline #255.
**Update, 1 December 2026:** the assistant's copy of the record was out of date (853 entries, the 23 November state). Refreshed from pipeline #267 to 854 entries: the 25 November rebuild (15 duplicate "how to get it" rows out, 4 Bills and energy rows in) and 12 place to start rows (#267). VA #118 (into #92, `d484095`), for James. The record is not applied to places to start: they carry a label only (item 95).

### 92. Sex work listings on the sexual violence route
**Status:** Built, 30 November 2026, on #104 (into #93): Safety from harm listings with no subcategory and the `sex-workers` tag are candidates on the sexual violence route. Nothing is asked and nothing labels the person. To check on staging: the cap of five shared with the sexual violence listings. Was: not built.
**Scope:** The design note (Safety pathway, sex work) says the sexual violence route also includes the sex work listings as candidates. The build reads only the Sexual violence subcategory there. The sex work option itself stays after launch (design note work item 12).
**Source:** Service Matching and Questions Design Note, Safety pathway; found 23 November 2026.

### 93. Safety disclosure check
**Status:** Built on VA #95 (`f3e0365`), on #82, for James. Independently reviewed; the fixes and the Managing Director's decisions of 26 November are in. Live once merged: it is not behind the Safety route's switch, and Yes goes to the crisis question while that is off.
**Scope:** Fixed patterns, no AI, on every typed message after the under-16 check (Safety Disclosure Check Design Note v1.0, on #72, amended 26 November at `d4f3ba3`).
**Open:** James's review of Appendix A and six readings listed in #95. Known false alarms and the comma limit (rule 3) wait for the first review of the list after the trial (item 94).
**Update, 1 December 2026:** James approved #95 at `a8e57448`; the approval was dismissed by the lint fix pushed at 22:06 (`f9032ac`). Re-review requested.

### 94. A visible safety route and a bounded trigger list
**Status:** Decided and built, 30 November 2026 (Managing Director): both parts taken, built before the switch. The link "Help with staying safe"; a confirming question that states what it shows (option 2), with supporter wording; shown with the Safety route at the steps where the check runs, not at the end of a conversation. Built on #100 (into #95), independently reviewed, for James with #95. The bounded list: changes gathered and decided by the Managing Director at set review points, the first after the trial. Was: proposed (design paper H13; proposal in `governance/` on #94, `e5bc3ce`).
**Scope:** A "Help with staying safe" link wherever the Safety route is available, asking first; the trigger list bounded after James's review and changed only at set review points.
**Open:** the Managing Director's five decisions in the proposal; James's three questions at the top of #94.

### 95. "I'm not sure where to start"
**Status:** Built on VA #73 (`a2b2a64`), carried to #95, #93 and #57, for James. Replaces the "Not built yet" placeholder (Managing Director's decisions, 26 November 2026).
**Scope:** The noticing question with its own opener; Feeling unsafe to the Safety route or crisis question; housing to the housing route; otherwise the first pressure ticked that has a topic, with the awareness line where several were ticked; family or relationships alone, in person or not sure to the in-person route.
**Built (30 November 2026, VA #102):** the assistant reads places to start (work item 20). The in-person route asks age first, then offers youth provision for 16 and 17 year olds or places to start within 5 km; where none is near, the honest line and the first question again.
**Update, 1 December 2026:** #102's who-it's-for labels now match the website after James's review of the place to start pages (fork `b95481c`): every family hub network "For parents and families", Aspiring Futures "For women and young people", "designed for" without "only". `ee4e580`, carried into #114. Still a label only: it filters nothing.

### 96. The noticing question: Feeling unsafe first, and choosing more than one
**Status:** Built on VA #73 (`53b8e64`, `e537928`), carried up to #95, #93 and #57, for James. Wording: Managing Director, 26 November 2026 (design paper A.4, item 8).
**Open:** the tick buttons have not been tried in a browser; James asked to click through on the preview (#73).

### 97. Crisis question: strict reading and general exits, with the children restoration
**Status:** VA #93 built, for James; on 26 November moved onto #95 (`f2c7b72`), the build line merged in and its clashes resolved, so it merges cleanly after #95. The children restoration (D.1, D.6) is on its own branch, `feat/children-restore-2026-11-26` (`332aa57`), with #93's new head merged in and no pull request. It asks everyone on the domestic abuse route about children, so #93's shortcut for women is not taken there.
**Open:** James's review. **Update, 30 November 2026:** the restoration now has its pull request, #105 (into #104, which sits on #93), with #93's latest work and #104 merged in. It asks everyone on the domestic abuse route about children. Decided, 30 November 2026 (Managing Director): everyone is asked, because a Yes now adds Children's Services, so the reason for #93's skip for women and "Prefer not to say" (their exits were the same with or without children) no longer holds. #93's skip is superseded; #105 carries the change, so #93 and #105 merge together.
**Update, 30 November 2026 (evening):** one order on every domestic abuse screen (Managing Director, 30 November 2026): 999 first on every one; local domestic abuse services, each with who it is for and when it is open; the national lines; on the Safety route, the forced marriage or FGM line; Housing Options; Children's Services where there are children; Shelter; the route's local section; how to leave quickly; and the gendered exits' closing 999 line last. "Show me help now" gains Housing Options. In #105 (`064e0e5`), with Safeguarding Contract 3.4 (#97, `5168d37`) and the design paper (#103, `0396d3e`) aligned. Widget display fixes in #105 (`214dd7f`): closing lines below the cards, and web addresses without https:// as the card's link.
**Update, 1 December 2026:** James's review of #93 (changes requested): on the sexual violence screens, SurvivorsUK's webchat line started a new card holding Galop's details. A line with a link or a phone number now stays on the card above (`8700ad0`), with a test that runs the national lines through the card parsing. Carried up into #104, #105 and #106. Replied; re-review requested.

### 98. Confirming what AI reads
**Status:** Built and changed on the technical lead's review, 6 December 2026 (VA #124, `b22b6e4`): a typed age is read by code with no confirmation; an AI reading of Under 16 goes straight to the exit; other readings are confirmed; more yes and no words; the privacy link on the opening line. In #126. Was: Built, 4 December 2026, for review (Managing Director, 27 November 2026; design paper A.4, item 9).
**Scope:** Wherever AI reads typed text, the assistant reflects its reading back for the person to confirm, and acts only on the confirmation: reading a typed answer as an option (`interpretWithClaude`), the housing or support check (`checkScope`) and the advice topic (`detectAdviceQuestion`). If the person says no, the question comes back with its buttons. The "Did you mean..." wording is drafted from both phrasebanks.
**Open:** James to confirm there is nowhere else AI reads typed text.
**Update, 29 November 2026:** the gender questions no longer use the AI reading at all; an unclear answer there is asked again (Managing Director, on James's review of VA #81). This item does not apply to them.
**Update, 4 December 2026: built** on `feat/ai-reading-confirm-98-2026-12-04`, on top of #114. Every AI reading of a typed answer is confirmed, at every question where AI reads one, including the age questions, so age is never guessed (principle 7). The housing-or-support check is confirmed before the out-of-scope reply (`AI_SCOPE_CONFIRM`). The advice-question check was already confirmed in #114. Search of the code: AI reads typed text only in `lib/claudeClassifiers.ts` (`checkScope`, `detectAdviceQuestion`, `interpretWithClaude`), all three covered; the preferred name is never sent. Decided alongside option (a): at the opening question and the advice topic screens, typed text goes to AI before the plain matching, because reading a whole sentence places people more accurately; the documents now say so (Managing Director, 4 December 2026).

### 99. Ethnicity: switch back on
**Status:** To go on at the switch with counting (Managing Director, 6 December 2026). Ethnicity is now asked in two steps under option A, the first stating both purposes ("Yes, and I agree to you using it for both"), on VA #133 (into #128); that first step carries the reach line, so nothing else goes back in. At the switch: set `VA_ETHNICITY=on`. Was: Built on VA #81 (`d8c1564`), switched off (Managing Director, 29 November 2026, on James's review of VA #81). `VA_ETHNICITY=on` switches it on. While it is off, the ethnicity question (`C3Q6_ETHNICITY`) is not asked and nothing is lifted by ethnicity, so a sensitive question is not asked when nothing uses the answer.
**To switch on:** once the Data Minimisation Note (v2.0) covers ethnicity, with its Article 9 basis for both uses (lifting services, and counting reach), and at the same time as the analytics starts counting it.
**Also at switch-on:** put back the reach line in the question, "and it helps us check we're reaching every community", so the question states both purposes as the Note's appendix wording does. It was taken out on 29 November because nothing counts reach yet.
**Update, 6 December 2026:** the question now uses the census groups (item 90).
**Related:** items 86 and 90; session analytics.

### 100. Safety exits and the matcher: contract before the route goes on
**Status:** Decided, 30 November 2026 (Managing Director): Option A, the contract describes what the exits now do. Safeguarding Contract 3.4 in #97 (into #61); code comments in #98 (into staging). Both independently reviewed against the code on staging. The Safety route is to be switched on and tested on staging before 7 December. Was: open. Raised in James's review of VA #82 (29 November 2026). Not blocking while the Safety route is off for the trial.
**Issue:** The Safety exits now include matched local listings and wait for the database read. The Safeguarding Contract says these exits bypass the matcher, and the comment at `stateMachine.ts` (around line 1957) says the same. The national lines still come first.
**Required before `VA_SAFETY_ROUTE` is switched on:** update the Safeguarding Contract and that comment to describe what the exits now do, or change the exits to match the contract. A governance change: the Managing Director decides which.

### 101. Housing Pathway Endpoints Contract: the single 18 to 24 care leaver route
**Status:** Done, 30 November 2026: version 1.5 aligned to staging, with C1b and C1c, in #99 (into #76). Independently reviewed against `careLeavers.ts`. Was: open. Raised in James's review of VA #82 (29 November 2026). Needed before release.
**Required:** update the Housing Pathway Endpoints Contract for the single 18 to 24 care leaver route built on VA #82, which replaced the separate 18 to 20 and 21 to 24 layouts.

### 102. Advice: checking back on typed advice questions later in a conversation
**Status:** Decided, later phase (Managing Director, 1 December 2026; VA and website advice design note, decision 5). Not for the first release of the website advice.
**Scope:** Today a typed question is matched to advice only on the early screens (`GATE1_INTENT`, `B4_ADVICE_TOPIC_SELECTION`, `ADVICE_BRIDGE`; `detectAdviceQuestion`). Later in a conversation, a typed question that looks like advice gets a check-back first: "Are you looking for information about [question title]?" The assistant acts only on a yes (item 98). Never at the crisis question, the name question or the noticing step, and never on the Safety route.
**When:** once the early advice path reads the website's advice and is working.
**Related:** item 98; the website advice integration (design note decisions 1 to 4).

### 103. Quick exit: no referrer, and Shift counted as GOV.UK's
**Status:** Built, 1 December 2026, on VA #119 (into staging), for James. From James's review of website #445, so the VA and the website stay identical.
**Scope:** `exitNow`'s cover step adds `<meta name="referrer" content="no-referrer">` before anything navigates. Shift counted on release; Shift held with another key, or with a click, doesn't count; each counted press announced in a live region. `lib/quickExit.ts` identical below its header to the website's. The VA keeps its reload on pageshow (it has a conversation to keep off screen).
**Open:** the open and close signal (#101) waits on how the VA sits on the website: James's call (he offered to put the VA on the site, 24 November 2026). The website side is on fork branch `feat/quick-exit-va-signal-2026-12-01`, not opened as a PR.

### 104. Website advice: other areas' old FAQs, and their local items
**Status:** Parked (Managing Director, 2 December 2026). After the switch.
**Scope:** The new website advice section replaces each area's old CMS FAQs (674 entries in the copy; the editor is removed from admin at the switch). For the more engaged areas outside the West Midlands, starting with Nottingham, read the old FAQs alongside the national questions and see whether city admins added anything specific that should be kept, as the West Midlands local items were. Talk it through with each area's admin personally; there are few now.
**Related:** website PR #447; the admin branch feat/remove-faq-editor-2026-12-02.

### 105. Website advice: council numbers outside the West Midlands
**Status:** To do, 2 December 2026.
**Scope:** Check each council route number in areaRoutes.json outside the West Midlands (24 areas) against the council's own current page. Correct only where the page clearly shows something different; flag anything that cannot be confirmed rather than filling it. Luton's listing (01582 510370) needs correcting to the council's own 01582 510371.
**Widened (Managing Director, 2 December 2026).** The rest of the country is the main review, not the West Midlands. Outside the seven West Midlands councils the assistant holds no council contacts: every council route falls back to GOV.UK's find your local council. Three sources to bring into line, checked at source: the website's areaRoutes.json; the council Housing Options listings in the national handover (pipeline #264), which are not for use until re-verified; then national council endpoints for the assistant, built from the checked list, where needed.
**The assistant's council endpoints** for each area outside the West Midlands are built and checked as item 36 step 6, before the assistant goes live in that area. Not part of this item.

### 106. West Midlands council and partner contacts checked at source
**Status:** Done, 2 December 2026. VA #120 and #121, into staging, for James.
**What:** Every council and partner contact in `housing-pathway-endpoints.json` and `safeguarding-endpoints.json` checked against the organisation's own page, with a source and date on each entry (#120): Dudley and Walsall out-of-hours housing numbers corrected (Dudley's held number was the repairs line); Refugee and Migrant Centre numbers and website corrected; Glebe Centre removed as Walsall's navigator (closed, no replacement, supersedes item 44b); P3 Wolverhampton leads with the council's Navigator number; CYPSAS 0808 196 2340 (Managing Director); Sandwell's out-of-hours number 01323 690856 confirmed by the Managing Director. The results now show each council's out-of-hours number beside its Housing Options line (#121). Blue Sky unchanged until confirmed from a primary source. Sandwell's daytime Housing Options number set to 0121 569 7474 from the council's own website (technical lead's suggestion, Managing Director, 2 December 2026); the West Midlands Coordinator is to confirm it with the council, then the platform listing (still 0121 368 1166) is updated in the CMS.
**Checks:** 1,378 tests passing across the two, lint and type check clean.

### 107. Analytics and reporting from the assistant (WMCA schedule review)
**Status:** Store built on VA #131, switched off. 6 December 2026 (evening): the feedback answers log on their own `[VA] FEEDBACK` line and are counted on their own (`recordFeedback`, `5824331`), as #127 now writes the session record on reaching "Was this helpful?"; the route wiring is done where #127 and #131 meet, in #126. Was: Store built, 6 December 2026, on VA #131 (into staging), for James. Switched off. Decisions of the Managing Director, 2 and 6 December 2026, made in reviewing the WMCA grant schedule.
**Build, before the switch:** the store for totals (#131). Counted when a conversation ends, at the same moment as the session record line, not drawn off the hosting logs afterwards, so no copy of the logs is made (Managing Director, 6 December 2026). Monthly totals by council area, in a database of their own; no session id, nothing typed, no time finer than the month. Sensitive answers are kept out of the logs and held only as counts, each on its own. Counting waits for the switch (`VA_ANALYTICS`) and for the opening line that says answers are counted (#124).
**Not built:** services opened and contacted (browser events, not in the session record); pathway position (no field holds it); conversations closed before an end is recorded.
**Known limitations:** a conversation deliberately sent again can be counted twice (accepted, option (a), Managing Director, 6 December 2026). The under-16 check partway through a conversation, with the area already known, ends without a session record, as on staging before #131. The store's write history and backups could rebuild one conversation's answers for someone with administrative access: a remaining risk recorded in the DPIA, kept low by restricted access and the separation between Street Support, WMCA and frontline providers (Managing Director, 6 December 2026).
**Before collection is switched on:** the Note and the Analytics Contract v2.1 (with the store, on #89) ratified; the store's hosting, access, backups and write history recorded; its write-only database user created.
**What is reported:** totals by local authority area each month from launch, on the WMCA tracker (Managing Director, 6 December 2026; totals kept 14 months, matching Google Analytics): conversations, who was using it (person, supporter alongside, professional), age band, need, housing situation, routes and pathway position (by fixed rules, not AI), services opened and contacted, where no suitable local option was found, safety exits, and the optional used-before, helpful and returning-user contact answers. Raw numbers are meaningful because questions follow relevance; percentages carry a note. No usage volumes are promised; reviewed with WMCA after two quarters.
**Small numbers:** no blanket threshold. The separation of knowledge (Street Support staff hold counts and know no individuals in the boroughs; local workers know who used it but never see records; WMCA sees totals) makes linking impractical. Two sensitive answers are never combined within one area. To be written up in the Data Minimisation Note.
**For the trustee papers, 8 December (principles 23 and 30):**
- Add counts of immigration status, recourse to public funds and gender to the Note's section 9.
- Change the opening sentence ("Anything you tell me is used only to find help for you…") to tell people answers are counted anonymously to help improve local services. Counting starts only once the wording is live, never for earlier answers.
**Align staging with the design (James signs off, principle 31):** remove the old extra-questions consent screen (C2_CONSENT_GATE, "Your answers are only used to match you…"), which the Note says was removed; the ethnicity question states both purposes, as the Note's appendix does.
**Not reported:** LGBTQ+ is asked as whether specialist services are relevant, not identity, and its question says the answer is used only to find services.
**Related:** the WMCA progress report of 2 December 2026 (Connecting Local Support: West Midlands project); WMCA Reporting and Review Workflow, items 23, 28 and 40.

### 108. Website advice for areas outside the West Midlands, when the assistant goes national
**Status:** Later, after the switch (technical lead's comment on #114, 6 December 2026).
**Scope:** The website has advice for 22 more areas, Edinburgh and Glasgow with the Scotland text. The assistant's `AREA_SLUGS` (`lib/data/websiteAdvice.ts`) maps only the seven West Midlands councils, so anyone elsewhere gets the website's advice home page. When the assistant goes live in another area, map that area's council names in `AREA_SLUGS` so people get the same answers as on the website.
**Related:** VA #114; item 104; item 36 step 6 (each area's endpoints checked before the assistant goes live there).

### 109. Population questions on the other pathways: the Note's table built
**Status:** Built, 6 December 2026, on VA #133 (`3745c72`, into #128): armed forces on Finance and Employment (lift only; Op FORTITUDE stays housing, Managing Director, option a); ethnicity on every pathway except Food, two steps, behind its switch. The Note's Safety route rows corrected (#86, `e26b9f5`). Was: To build before the switch where possible (Managing Director, 6 December 2026). Found by release condition 6: the Data Minimisation Note's question table (#86) describes questions the build does not yet ask. The table stays as the target; it is not edited down.
**Work:**
1. **Armed forces on Finance and Employment.** Add `armedForces` to `v4ParentRequirements` for `finance` and `employment` (`lib/stateMachine.ts`), with a B5 profile gate in the existing pattern (`B5_PROFILE_*`): the housing wording ("Have you ever served in the armed forces?", Yes, No, Prefer not to say), not asked of 16 and 17 year olds. The lift is already in `serviceMatcher.ts` (`veterans` tag). Decide whether Op FORTITUDE shows on these needs: today it is a housing endpoint (Housing Pathway Endpoints Contract 1.4), so on Finance and Employment the answer would lift only.
2. **Ethnicity on every pathway with population questions except Food.** Add `ethnicity` to each parent in `v4ParentRequirements` except `food`, with a B5 gate reusing the census-group question (#128). Behind the same switch (`VA_ETHNICITY`), so it stays off until counting is built (item 99). When it goes on, the reach line goes back in (item 99). Under option A (Managing Director, 6 December 2026, explicit consent as a statement), ask it in two steps: whether the person agrees to say, with both purposes stated ("Yes, and I agree to you using this to find services and to count it anonymously"), then the census group. This applies on housing too (#128).
3. **Tests** for each: asked on the right needs, not on Food or the quick route, the stored answer, the lift, Prefer not to say stores nothing.
4. **Safety route: correct the Note, do not build.** The table lists age (modern slavery) and immigration status (safe accommodation, modern slavery) on the Safety route. No question goes in front of help there (Managing Director, 22 November 2026; item 88), so the rows are corrected to what is built rather than the questions added.
**Depends on:** the consent decision for release condition 8 (option A would reword these questions), #127, #128.
**Related:** items 88, 90, 99; the Note's question table and section 13 (conditions 6 and 8).

### 16. ~~Robustness: Data Protection Policy platform update~~ RESOLVED
**Resolved:** Data Protection Policy v3 (March 2026) no longer references WatsonX.

### 17. Transparency: user-facing matching explanation (future consideration)
**Priority:** Low (watch brief)
**Issue:** Users see results but not the logic behind them. Currently defensible (logic is simple), but if matching becomes more sophisticated, a plain-language explanation could strengthen transparency.
**Note:** Not urgent. Parked as a future consideration. Revisit when ranking (item 14) is implemented.

---

## WMCA Reporting and Review Workflow

### 23/28/40. Reporting format and workflow for Eliz
**Priority:** Medium
**Status:** On Matt's to-do list (Apr 2026). Team meeting (31 Mar 2026) has passed — not yet progressed. To be explored as a priority conversation with Eliz.
**Scope:** Three things that converge into one conversation:
1. **Gap reporting** (was item 23): How NO_SUITABLE_PATHWAY signals (zero-match data by category and LA) reach Eliz. Format, frequency, delivery mechanism.
2. **Human review queue** (was item 28): Excel format built and ready (three-tab: Instructions, Review Queue, Summary). Confirming Eliz is the right reviewer, format works for her, delivery frequency.
3. **Gap intelligence reporting** (was item 40): Periodic analysis of accumulated zero-match and click tracking data producing a gap report by category and LA. Depends on session analytics being live.
**Upstream dependencies:** NO_SUITABLE_PATHWAY signal implemented (PR #6). Human review queue Excel built (Mar 2026). Session analytics (items in Future) needed for item 40.
**Note:** Eliz currently maintains a spreadsheet manually. The goal is to understand her current workflow and design SSN's outputs to fit or replace it.

---

## Prevention Pathway

### 24. Prevention pathway — conversational architecture
**Priority:** High (user-facing gap)
**Status:** Design note produced (Prevention Pathway Design Note v1.0, 28 April 2026). Awaiting James review before build begins. Original scoping (profiling-shaped terminal) superseded.
**Design document:** Prevention Pathway Design Note v1.0 — replaces the original `buildPreventionTerminal` scoping. Architecture is a single conversational gate (`PREVENTION_CONVERSATION`) with four routing modes, three governing questions, and a buttons-and-text input pattern at every turn.

**Architecture summary:**
Three governing questions form the routing spine — pathway position (pre-risk, risk-emerging, imminent, post-housing), protective factors (financial, mental health, physical health, housing, safety, access, social), and housing imminency (imminent/not imminent/not sure). These are a technical state model; user-facing wording uses grounded situational language. Questions are asked only when needed — the system asks the minimum to route.

Four routing modes:
- Prevention upstream — no housing in view, factor-specific service cards surfaced
- Prevention at-risk — housing in view but not imminent, factor cards plus universal floor (council, Citizens Advice, Shelter)
- Crisis — imminent housing loss, hands off to existing crisis routing unchanged
- Post-housing — hands off to existing housing pathway unchanged

AI layer is reduced to clarity assessment of free text and phrasebank selection only. All routing follows explicit user input (button or confirmed free text). AI never routes from inference.

Endpoint surfacing: cards alongside the conversation (not a terminal page), collapsible, persistent within the session.

**Implementation phasing (three PRs):**
- Phase 1: Architecture skeleton, button-only. Gate, four-mode state model, three questions, session state extensions, phrasebank library structure, entry/exit/mode transitions wired. No free text, no AI in this phase.
- Phase 2: Free text input with AI clarity check. Clear text routes as equivalent button; unclear text triggers clarification with buttons.
- Phase 3: Conversation polish. Acknowledgement/next-step/clarification libraries, card persistence, step-back if scoped, UI polish, accessibility re-audit.

**Two open questions for James:**
1. Phrasebank library structure — each entry needs user-facing label, technical mapping, and context. Does this live in the existing phrasebank file or alongside it?
2. Mid-conversation step-back — does the append-only `preventionFactorsDisclosed` pattern support revisiting an earlier turn? May defer if loop-back comes naturally from conversation cycling.

**Session state extensions needed:** `preventionPathwayPosition`, `preventionFactorsDisclosed`, `preventionHousingImminency`, `preventionMode`, `preventionFactorsEngaged`, `preventionFactorsDeclined`, `preventionTurnCount`, `preventionExitMode`. Existing prevention fields deprecated.

**Governance documents needed after Phase 1:**
- Prevention Pathway Endpoints Contract (revised — original draft is profiling-shaped, needs rewriting)
- AI Usage Boundaries Contract amendment (real-time clarity assessment and phrasebank selection — Tier 2 with trustee sight)
- Phrasebank library governance note
- VA Analytics Contract amendment (prevention-specific events)
- Safeguarding Contract review (confirm existing mid-conversation triggers cover prevention mode)

**Compatibility:** Crisis gate unchanged. No-typing-required preserved (buttons at every turn). Act-on-stated preserved (AI never routes from inference). Quick route compatible. Mid-conversation safeguarding triggers hold. ChatWidget requires material UI change (conversation foreground, cards alongside). WCAG re-audit needed.

---

## Advice Services Design (new, 10 Mar 2026)

### 30. Advice Services — routing review
**Priority:** Low (watch brief)
**Status:** Parked. Basic subcategory routing implemented in PR #6.
**Issue:** Advice Services was routing to the housing terminal in the original build (and in WatsonX, where it showed financial content under the "Advice Services" label). PR #6 rerouted it to non-housing terminal with a 7-option subcategory selector (benefit, debt, employment, immigration, health, legal, general). Some subcategories overlap with existing specialist pathways (DV, SA, immigration) but those should be caught at crisis gate before reaching Advice Services.
**Future consideration:** Whether any subcategory selections should redirect into existing specialist pathways rather than running a generic service matcher query. Not urgent — current implementation is functional and honest.

---

## Positive Pathway Mapping

**Moved out of VA backlog.** This is a separate exercise, not part of the VA build. Co-design meeting with WMCA scheduled 31 March 2026. Working documents: pathway_mapping_framework.docx, Data_Integrity_and_Prevention_Pathway_Methodology.docx.

---

## Governance Documentation Updates

### 29. ~~Governance Overview v3~~ RESOLVED
**Resolved:** Governance Overview v3.0 produced March 2026.

### 31. ~~Safeguarding Contract — update la-contacts.json reference~~ RESOLVED
**Resolved:** Safeguarding Contract v3.1 (25 Mar 2026). la-contacts.json section replaced with housing-pathway-endpoints.json (safeguarding-relevant scope). Test table rebuilt to 73 tests / 20 paths. Crisis gate implementation status updated. Matt Lee corrected to Matt Lambert. Safeguarding Governance Note v3.2 updated to match.

### 41. WCAG 2.1 AA and accessibility fixes — remaining
**Priority:** Medium
**Status:** 3 critical fixes merged (PR #13, 28 Mar 2026). Remaining fixes to be addressed before launch — on the list.
**Audit scope:** ChatWidget.tsx reviewed against WCAG 2.1 AA, WCAG 2.2 cognitive criteria, W3C COGA, Mencap Easy Read Guidelines, BS 8878:2010.
**Completed (PR #13):** aria-live on message container, dialog role + focus trap + Escape + focus return, send button aria-label.
**Remaining implementation:** Next PR: colour contrast (darker teal), focus states (keyboard visibility), structural (touch targets, headings, ARIA roles). Include item 43 (geolocation fallback) in same PR.
**Additional items for WCAG PR:** Plain English system prompt instruction for conversational LLM output (W3C COGA).
**Governance document:** Accessibility Alignment Note v1.0 (Mar 2026).

### 47. Restart and close buttons: missing `aria-label` and `aria-hidden` on SVG icons
**Priority:** Medium (accessibility follow-up)
**Status:** Completed (PR #15). aria-label="Start new conversation" added to restart button; aria-label="Close assistant" added to close button. All 73 tests pass.
**Issue:** Restart and close buttons have `title` attributes but no `aria-label`. `title` is not reliably announced by screen readers. SVG icons inside those buttons lack `aria-hidden="true"`, so assistive technology may announce icon content. The send button already uses the correct pattern.
**Required:** Add `aria-label` to restart and close buttons. Add `aria-hidden="true"` to their SVG icons. Mirror the send button pattern exactly.
**File:** `components/ChatWidget.tsx`
**Tests needed:** None — straightforward attribute fix. Visual QA against send button pattern is sufficient.
**Note:** Include in the remaining WCAG PR (item 41).

### 48. `governance/selfHarm.test.ts` imports from a non-existent path
**Priority:** Medium (test integrity)
**Status:** Closed — no fix needed. Audit (9 Apr 2026) confirmed the phrasebank import in `__tests__/safeguarding.test.ts` already resolves correctly. The filename in this backlog entry was incorrect; no file named `selfHarm.test.ts` exists in the codebase.
**Issue:** `governance/selfHarm.test.ts` fails because it imports from a path that does not exist. The file cannot run and its coverage is not active.
**Required:** Confirm whether the import path is wrong (source file exists elsewhere) or the source file was never created. Fix the import or create the missing file. Confirm tests pass once resolved.
**Note:** The 73 tests in `tests/safeguarding.test.ts` are unaffected. Test hygiene issue, not an immediate safety gap — but should not be left failing indefinitely.

### 42. Progress acknowledgement after B5
**Priority:** Low
**Status:** Not started. Scoped 12 Mar 2026.
**Issue:** Users go through crisis gate, location, age, gender, and support need before seeing any results. There is no indication of progress or acknowledgement that the end is approaching. For someone in a difficult situation, this can feel like an open-ended interrogation.
**Required:** A single phrasebank line inserted into the flow after B5 (support need selection). At that point the branch is known and the remaining question count is bounded. Something like: "Thanks. Just a couple more questions so I can show you what\u2019s available in your area." One line, no calculation, no dynamic progress bar.
**Implementation:** Phrasebank entry + insertion point in the relevant handler after B5. Copy change, not a feature.
**Note:** The quick route work (item 33) may reduce the number of remaining questions for some users, making this acknowledgement even more accurate. Not dependent on item 33 but complementary.

### 43. Geolocation failure fallback: scalable button-friendly pattern
**Priority:** Medium (include in WCAG PR, item 41)
**Status:** Scoped 12 Mar 2026.
**Issue:** When a user chooses "Share my location" and geolocation fails (denied, unsupported, timeout), ChatWidget.tsx (lines 589-596) handles the failure locally by setting `awaitingPostcode = true`. The user is silently switched from button mode to typing mode. They never chose to type. For someone with motor impairment, low literacy, or situational difficulty, this is a barrier they did not opt into. There is no button option visible to escape.
**Current state (7 LAs):** The state machine has B1_LOCAL_AUTHORITY with 7 LA buttons plus "Other / not sure". Falling back to this would work now.
**At scale (50+ LAs):** A flat list of 50 LA buttons does not work. The fallback needs to scale.

**Required: scalable two-option fallback.** On geolocation failure, present two buttons: "Enter my postcode" and "Select my region." Postcode path is short typing, auto-resolves to LA. Region path is two-step button selection: region first (5-8 buttons: West Midlands, Greater Manchester, etc.), then LA within that region (5-10 buttons). No typing required on the region path.

**Location resolution priority at scale:**
1. Geolocation: one tap, auto-resolves, works at any scale
2. Postcode: short typing, auto-resolves, works at any scale
3. Regional grouping: two button taps, no typing, works at any scale
4. Full LA list: only as a final fallback or browse option

**Implementation:** Move geolocation failure handling from ChatWidget.tsx to the state machine. On failure, state machine routes to a new LOCATION_FALLBACK gate offering the two-option choice. Regional grouping data structure (regions containing LAs) needed as a new data source. Build the scalable version now rather than fixing it twice.
**Note:** The flow audit confirmed two points require typing: LOCATION_POSTCODE (avoidable via other options) and B12A_WHICH_ORG (free-text org name on FULL route only, unavoidable but acceptable). With this fix, no user is ever forced into typing without having chosen it.

---

## Pre-Launch Data Audit (new, 25 Mar 2026)

### 44. Systematic gap audit of enriched services data
**Priority:** High (pre-launch)
**Status:** Complete — coverage review produced 27 March 2026. WMCA Service Coverage Review document circulated. Key findings: 44 services invisible due to category mapping (item 44a below), Walsall navigator phone number fixed (28 Mar), 22 governance review items with Eliz, Sandwell navigator gap confirmed, Solihull thin coverage addressed by cross-boundary work (item 49).
**Output:** WMCA_Service_Coverage_Review_2026-03-27.docx — category x LA heat map and detailed findings per pathway.

### 44a. serviceMatcher.ts category mapping fix
**Priority:** High (pre-launch)
**Status:** In PR #14. Awaiting James review.
**Issue:** `serviceMatcher.ts` category mappings did not align with API category keys for Health and Work. Caused 44 services to be invisible to users selecting those categories at B5.
**Changes (PR #14):** Health now matches `medical` parent plus `support>mental-health` subcategory. Work now matches `employment` parent plus `support>employment` subcategory. New `needSubcategoryConstraints` map prevents pulling unrelated support services. Duplicate `needToCategoryMap` removed from stateMachine.ts.
**Files:** `lib/serviceMatcher.ts`, `lib/stateMachine.ts`
**All 73 tests pass. No routing changes. No safeguarding impact.**

### 44b. Walsall navigator phone number
**Priority:** High (pre-launch, safeguarding-adjacent)
**Status:** Complete (PR #14, commit 1da6fad). Phone number 01922 625687 (Mon-Fri 10am-4pm), Glebe Centre / YMCA Black Country. Verified against primary sources. `phoneHours` renamed to `availabilityNote`; field now wired through to terminal output.

### 44c. Classifier decisions write-back to enriched data file
**Priority:** Medium (pipeline workstream)
**Status:** Complete — May 2026. Closed by item 38 (feedback loop) implementation. The May 2026 review pass produced 21 decisions which were written back to the enriched dataset via `wmca_review_writeback_v1_2.py`. The corrected enriched file (`wmca_enriched_services_2026-04-24_corrected.json`) reflects every human decision in the safeguarding flags and in `service.human_review[]` audit trail. Subsequent runs (May 3 onward) inherit the same decisions automatically via precedent inheritance in `safeguarding_classifier_v2_4.py`, so the write-back step now compounds across runs rather than being a manual step each time.
**Original issue (preserved):** The safeguarding classifier produced AUTO_VERIFY, AUTO_REJECT and REVIEW verdicts. The 22 REVIEW items required human decisions before classifications could be finalised and written back to the enriched data file.
**See also:** Item 38 (the feedback loop that delivered this), Reclassification_Protocol_v1_1.docx (operating procedure).

### 45. Solihull cross-boundary coverage: proof of concept scrape
**Status:** Complete — 28 Mar 2026. 201 candidates checked, 23 findings, 10 HIGH confidence. Approach validated. Full WMCA run completed same day. See item 49.

### 85. Housing results on the live read
**Status:** Built on VA #81 (`cb6677b`), open, for James. Safeguarding-adjacent.
**Scope:** Housing results read the platform's service data live, on turns that show housing results only. One 3s cap covers connecting and both queries. On a timeout, error or empty result, housing uses the fixed file, and later turns skip the read for 60s. No safeguarding, crisis or under-16 turn starts the read. Crisis contacts stay hardcoded. The fallback was decided by the Managing Director on 20 November 2026.
**Source:** VA #81 description.

### Coverage review: pre-launch actions outstanding
**Source:** WMCA Service Coverage Review, 27 March 2026.

**Eliz conversations needed (Monday 31 Mar):**
- Cross-boundary findings review: 88 strong matches across 7 LAs require a decision before anything changes. Eliz Coverage Note v1.0 sent 28 Mar.
- 22-item safeguarding governance review: still outstanding.
- Solihull libraries: all offer free wifi and computer access with no library card needed — not listed on Street Support under Communications. Worth approaching Solihull Council.
- BeeHIVe Project, Dudley: LGBTQ+ support at The What? Centre. Check current listings.
- Gap reporting mechanism, human review queue format, gap intelligence reporting (items 23/28/40 consolidated).
- Veterans and prison/custody listings review.
- Positive Pathway co-design meeting 31 March.

**Future items (from coverage review):**
- Substance misuse pathway: 19 services on Street Support with no VA route to them. Design conversation needed before scoping.
- Ask Marc (Sandwell): DV support for men and forced marriage. Could be added to Sandwell DV entry in a future housing-pathway-endpoints.json update.

---

## Cross-Boundary Coverage (new workstream, 28 Mar 2026)

**Context:** The standard pipeline pulls services within a set distance of each LA's centre point. Services listed under a neighbouring LA that explicitly cover a given area are invisible to users in that area. The cross-boundary checker identifies and surfaces these. Developed outside the repo as a pipeline workstream — same pattern as the enrichment pipeline. Script: `wmca_cross_boundary_checker.py`.

### 49. Cross-boundary checker: integrate as standard pipeline step
**Priority:** High (pipeline workstream)
**Status:** Governance approved April 2026 (Data Enrichment Contract v2.1 amendment, Tier 3 trustee sign-off). Cross-boundary checker now permitted as a bounded exception under the contract. Operationally available; integration as standard pipeline step still pending — currently runs on a separate cadence from the data pipeline, driven by outreach planning. See SSN_Data_Pipeline_Architecture.docx for current operational treatment.
**Background:** Script built and full WMCA run completed 28 Mar 2026. Coverage Methodology Note v1.0 sent to James. James confirmed (28 Mar) that website reading (BeautifulSoup scraping of org websites) crosses the agreed data source boundary in the Data Enrichment Contract, which restricts enrichment to SSN API endpoints only. Subsequently approved as a bounded exception via the v2.1 amendment.
**What exists:** `wmca_cross_boundary_checker_v2.py` — paginated fetch, 5km baseline vs 20km expanded radius, SSN description and website text checked for coverage signals, HIGH/MEDIUM/LOW confidence classification, structured review queue output. Run results: 374 findings, 88 strong matches across 7 LAs.
**Original governance path (now resolved):**
1. ~~Data Enrichment Contract amended to include website reading as a defined, bounded exception for coverage checking~~ — done (v2.1 amendment)
2. ~~Amendment reviewed and approved at Tier 3 (trustees) per Governance Decision Framework~~ — done
3. ~~AI Governance Plan checked for whether a new data source requires flagging under that document~~ — done
4. Once approved: checker documented as a required pre-rollout step in item 54 — still outstanding (item 54 update)
**The findings (88 strong matches)** remain with Eliz for review.
**See also:** Item 50 (resolved by the same amendment), item 54 (item 36 update still pending).

### 50. Data Enrichment Contract: amendment for website reading
**Priority:** High (governance — blocks item 49)
**Status:** Complete — April 2026. Data Enrichment Contract v2.1 amendment approved at Tier 3 (trustees). Website reading permitted as a bounded exception for cross-boundary coverage checking. Constraints documented: permitted use (coverage checking only, not general enrichment), technical constraints (rate-limited, self-identifying User-Agent, read-only, no storage of website content), confidence classification (website-only findings flagged as such), human review requirement (nothing from website signals enters the VA without a recorded human decision), review cadence.
**Original requirement (preserved):** Draft an amendment to the Data Enrichment Contract v2 covering website reading as a defined, bounded exception for coverage checking. Amendment must specify: permitted use, technical constraints, confidence classification requirement, human review requirement, review cadence.
**Then:** Data Integrity Methodology document updated from v2.2 to v3.0 to reflect the cross-boundary checker as an approved pipeline step. ← **This step still outstanding** — Data Integrity Methodology is a known gap in project knowledge per the project instructions document.
**Decision tier:** Tier 3 (trustees) per Governance Decision Framework. Change to a governing principle — the data source boundary defined in the Data Enrichment Contract.
**See also:** Item 49 (operational use of the cross-boundary checker, now unblocked).

### 51. Pipeline orchestration: sequenced workflow for multi-area operation
**Priority:** Medium (future workstream)
**Status:** Scoped 28 Mar 2026. Not a near-term item.
**Context:** The pipeline now has four steps that follow the same pattern: automation does the analytical work, findings go to a human reviewer, decisions are recorded. Scraper, cross-boundary checker, enrichment pipeline and validation workflow all work this way, but currently require manual handoffs between each step. At seven LAs running weekly this is manageable manually. At thirty or more LAs it is not.
**Required:** An orchestrated workflow that runs all four steps in sequence, pauses at each decision point, and resumes once decisions are recorded. Follows the same governing pattern throughout: automation surfaces, humans decide, decisions are recorded.
**Trigger for scoping:** When SSN expands to a second geography, or when the manual process becomes a bottleneck. Not a near-term item for WMCA alone.
**Note:** The scraper already paginates the service-providers endpoint. Pagination of the expanded radius pull (now built into the cross-boundary checker) is the same pattern. An orchestration layer handles this cleanly at scale.

### 52. "Judgment stays with people" — governing principle for trustee consideration
**Priority:** Medium (governance)
**Status:** Drafted 28 Mar 2026. Raise with James as aside in covering email. Then Catherine for trustee consideration as a proposed addition to the governing principles.
**Draft text:** Tasks can be delegated. Judgment cannot. The responsibility to weigh a situation, hold uncertainty and decide with full awareness of the consequences stays with the people accountable for it. This applies to consultants, to management recommendations and to AI. AI can prepare the ground for a decision: surfacing what needs thinking about, making assumptions visible, presenting what the evidence does and does not show. What it cannot do is make the judgment itself. AI should not tell boards what to think. It should help them see what needs thinking about before they decide.
**Context:** This is a governance principle that predates AI — applies to consultants and management as much as to AI. The AI application is one instance. Already implemented in practice throughout the pipeline and classifier workflow. Not yet surfaced to the board as a named principle. Would sit after "AI supports, people decide" in the governing principles framework.
**Sequence:** James (aside in email) → Catherine (informal) → board consideration alongside the principles not yet formally adopted.

### 53. Slug consistency investigation
**Priority:** Low (pipeline workstream)
**Status:** Noted 28 Mar 2026. Not started.
**Issue:** Org slugs from `/api/services` do not consistently match those from `/api/service-providers`. The published-org filter in the cross-boundary checker was removed because of this mismatch — unpublished orgs may appear in candidate sets, requiring manual filtering at review. Eliz's review will catch most of these in practice (she will know whether an org is active and listed), but the underlying inconsistency needs investigating before the checker becomes a standard pipeline step.
**Next step:** Sample a handful of mismatches, check against SSN platform admin, determine whether it is a data quality issue, a different identifier, or expected API behaviour.

### 54. Item 36 update: add cross-boundary check as required onboarding step
**Priority:** Medium (governance, follows from item 49)
**Status:** Not started. Update item 36 (new location onboarding procedure) once James approves item 49. Cross-boundary check sits between Step 2 (scraper run) and Step 3 (enrichment pipeline run) in the procedure.

### 70. Listings curation queue (new workstream, May 2026)
**Priority:** Medium (post-launch quality work, not launch-blocking)
**Status:** New workstream emerged from May 2026 review pass. Output mechanism built (`wmca_candidate_generator_v1_1.py` produces `listings_curation_log_*.json` per review cycle). First populated log: `listings_curation_log_2026-05-02.json` with 11 entries.
**Three categories:**
1. **Ambiguity** — listing is clear but the service sits in a genuine grey zone (e.g. Kapella perpetrator programme: clear what it is, but in-scope question is the ambiguity). Listing fix is to clarify scope or reposition, not to add detail.
2. **Insufficient information** — listing doesn't say enough; reviewer needed external information (website, prior knowledge) to make the call (e.g. Non Violentiam, St George's House). Listing fix is to expand the listing through outreach.
3. **Category mismatch** — auto-detected when human verdict contradicts the platform category (e.g. St Giles Trust listed under support/domestic-abuse but rejected as DV specialism). Listing fix is to recategorise.
**How findings reach the queue:** Reviewer drops `LISTING_AMBIGUITY` or `LISTING_INSUFFICIENT` tag in reviewer_notes during the standard review cycle. Category mismatch is auto-detected without reviewer action. The candidate generator surfaces all three streams as part of every review cycle output.
**Cadence:** Tied to outreach planning, not to the pipeline. The current upfront audit round will substantially rework many listings; after that, listings work shifts to ongoing maintenance based on candidate output.
**Why this is in the VA backlog rather than the architecture document:** The architecture document covers the pipeline (how the queue is produced). This item covers the platform work (what happens with the queue once it exists). The two intersect but operate on different cadences.
**Reference:** Reclassification_Protocol_v1_1.docx for the loop, SSN_Data_Pipeline_Architecture.docx for the technical implementation, Working_Note_May03_Findings.docx for the headline observation that makes listings curation the right next workstream.
**Depends on:** Eliz's outreach planning, item 23/28/40 (the broader workflow conversation with Eliz).

### 71. B2_WHO_FOR handler duplication
**Priority:** Low (cleanup)
**Status:** Open. Pre-existing duplication surfaced 14 May 2026 by PR #20 codebase audit.
**Issue:** The B2_WHO_FOR handler logic is duplicated between `lib/stateMachine.ts:1194` and `lib/handlers/profiling.ts:43`. Both implementations exist and presumably do the same thing. Pre-existing; not introduced by recent work.
**Required:** Identify the canonical implementation, remove the duplicate, ensure all call sites use the remaining implementation. Low risk if behaviour genuinely identical, but verify before removal.
**Files:** `lib/stateMachine.ts`, `lib/handlers/profiling.ts`
**Not in PR #20 scope.** Capture here for a future tidy-up PR.

### 72. Self-harm exit wiring
**Priority:** Medium (governance)
**Status:** Open. Surfaced 14 May 2026 during PR #20 commit 5 (4185c9e) build.

**Context:** PR #20 added `SELF_HARM_EXIT__SUPPORTER` (v1.1 wording) and `SELF_HARM_EXIT__PROFESSIONAL` (new) to `lib/phrasebank.ts`. Both are governance-approved content but are NOT currently wired into `buildSelfHarmExit` (`lib/handlers/crisis.ts:85-126`), which still composes from inline strings. The entries are reachable via direct `getPhrase()` calls (regression test in commit 5 confirms selector resolution) but the live self-harm exit pathway does not use them.

**Discrepancy:** Audit during commit 5 build revealed `buildSelfHarmExit` currently includes Mind Infoline and a warm sign-off that v1.1 §4.1 did not represent in its "current text" column. Wiring the v1.1 entries live would silently remove that content. James's 8 May sign-off on v1.1 §4.1 was therefore against an incomplete representation of current code.

**Decision required from James before wiring:**
- Retain Mind Infoline and warm sign-off in any refactor (would require expanding the v1.1 entries)
- Drop them per v1.1's reading
- Some middle position

**Sequence:**
1. Surface to James with current text + v1.1 text side-by-side
2. James decides on content
3. Update entries if needed
4. Refactor `buildSelfHarmExit` to source from phrasebank, parallel to commit 2's `buildUnder16Exit` refactor pattern
5. Test and ship

**Files:** `lib/phrasebank.ts`, `lib/handlers/crisis.ts`, `tests/safeguarding.test.ts`

**Code comment already added** (commit 4185c9e) adjacent to the phrasebank entries documenting the not-wired state and the reason.

**Note (from PR review, May 2026):** `SELF_HARM_EXIT__SUPPORTER` and `SELF_HARM_EXIT__PROFESSIONAL` ship dormant in the phrasebank ahead of this item via PR 20. `buildSelfHarmExit` in `lib/handlers/crisis.ts` remains inline and continues to read `session.isSupporter`. This item picks up the wiring to align runtime with the phrasebank.

### 73. UNDER_16_EXIT__SUPPORTER orphan
**Priority:** Low (cleanup)
**Status:** Open. Surfaced 14 May 2026 during PR #20 commit 6 (a1526ec) audit.

**Issue:** `UNDER_16_EXIT__SUPPORTER` (with `__SUPPORTER` suffix; different naming from the new `UNDER16_EXIT_*__SUPPORTER` entries added in PR #20 — note the underscore in the number, monolithic rather than fragment-based) was identified during the orphan-cleanup audit as also orphaned. PR #20 commit 6 was scoped to unsuffixed orphans only, so this suffixed-but-orphaned entry was intentionally retained for separate handling.

**Required:** Audit-first to confirm zero direct references, then delete.

**Files:** `lib/phrasebank.ts`

**Not blocking anything.** Small follow-up commit when convenient.

### 74. CHILD_AT_RISK_EXIT: supporter and professional pathway wiring
**Priority:** Medium (safeguarding-adjacent)
**Status:** Complete — PR #21, 16 June 2026. Surfaced 19 May 2026 in PR #20 review.
**Issue:** `safeguardingExit('CHILD_AT_RISK_EXIT', ...)` in `lib/handlers/prevention.ts` still passes `session.isSupporter` as a boolean and is not in the "13 selector calls wired" count delivered by PR #20. Behaviour is unchanged today because there is no `__PROFESSIONAL` variant for this key, so `phrase()` produces the same output. Wiring needs picking up to complete the safeguarding-pathway selector coverage.
**Required:** Thread `session.userType` through the `safeguardingExit('CHILD_AT_RISK_EXIT', ...)` call. If a `CHILD_AT_RISK_EXIT__PROFESSIONAL` variant is wanted, write it in phrasebank as part of this item. Run tests.
**Files:** `lib/handlers/prevention.ts`, possibly `lib/phrasebank.ts`
**Note:** Out of scope for PR #20 to keep v1.1 wiring tight. Confirmed with James in 19 May PR review response.

### 75. SELF DV and SA exits: 999 line parity
**Priority:** Medium (safeguarding)
**Status:** Complete — PR #21, 16 June 2026. Surfaced 19 May 2026 in PR #20 review.
**Issue:** PR #20 added the 999 line to DV and SA `__SUPPORTER` exits. SELF (direct-experience) DV and SA exits still have no 999 line, so a person directly experiencing DV or SA gets less emergency information than their supporter does.
**Required:** Add 999 line to SELF DV and SA exits mirroring the `__SUPPORTER` pattern, with regression tests.
**Files:** `lib/phrasebank.ts`, `__tests__/safeguarding.test.ts`

### 76. PROFESSIONAL under-16 exit: abrupt ending on 999 line
**Priority:** Low (design clarity)
**Status:** Surfaced 19 May 2026 in PR #20 review. Design confirmation needed.
**Issue:** The PROFESSIONAL under-16 exit ends abruptly on the 999 line without warm sign-off or onward guidance. May be deliberate (professionals have statutory escalation routes). Worth being explicit either way.
**Required:** Confirm with James whether the abrupt ending is deliberate; if yes, add a comment documenting the design choice.
**Files:** `lib/phrasebank.ts`

### 77. `__PROFESSIONAL` Male and LGBTQ+ DV/SA variants: regression tests
**Priority:** Medium (test coverage)
**Status:** Complete — PR #21, 16 June 2026. Surfaced 19 May 2026 in PR #20 review.
**Issue:** PR #20 added `__PROFESSIONAL` Male and LGBTQ+ variants for DV and SA exits. Female `__PROFESSIONAL` variants have regression tests; Male and LGBTQ+ don't. Asymmetric coverage on safeguarding-adjacent entries.
**Required:** Add regression tests for Male and LGBTQ+ `__PROFESSIONAL` variants on both DV and SA exits.
**Files:** `__tests__/safeguarding.test.ts`

### 78. Under-16 NSPCC adult-helpline guard for SELF: harden against fallback-by-omission
**Priority:** Medium (safeguarding-adjacent)
**Status:** Open. Follow-up from James's PR #20 approval (2 June 2026). Not started.
**Issue:** The under-16 exit suppresses the adult NSPCC helpline line for SELF (direct-experience) users by fallback-by-omission. In `buildUnder16Exit` (`lib/handlers/shared.ts:97`) the guard is `if (session.userType !== 'PROFESSIONAL')`, so SELF users enter the block; the line is then dropped only because `UNDER16_EXIT_NSPCC_FOR_ADULT` has no base/SELF entry (only `UNDER16_EXIT_NSPCC_FOR_ADULT__SUPPORTER`, `phrasebank.ts:2105`), so `getPhrase(...)` returns null and `?.text || ''` yields an empty string. Output is correct today, but the guard is implicit and fragile — adding a base entry or changing the selector could silently reintroduce the adult helpline line into a child's exit. No SELF test asserts its absence.
**Required (codebase audit first, tests after — safeguarding adjacency):**
- (a) Tighten the guard to an explicit condition — `if (session.userType === 'SUPPORTER')` — so only SUPPORTER receives the NSPCC adult line, matching Under-16 Design Note v1.1 §1.4. (Confirm this preserves the PROFESSIONAL exclusion already in place.)
- (b) Add a SELF regression assertion that the under-16 exit does NOT contain the adult NSPCC helpline line.
**Files:** `lib/handlers/shared.ts`, `lib/phrasebank.ts`, `__tests__/safeguarding.test.ts`
**Source:** James Cross, PR #20 approval follow-up (2 June 2026).

### 79. SA supporter 999 test asymmetry: extend to Male and LGBTQ+
**Priority:** Low (test-only)
**Status:** Open. Surfaced 16 June 2026 codebase audit. Not started.
**Issue:** The SA `__SUPPORTER` 999 test checks the Female variant only, while the DV `__SUPPORTER` 999 test loops all six variants. Asymmetric coverage on the SA supporter 999 line.
**Required:** Extend the SA supporter 999 test to Male and LGBTQ+ for symmetric coverage with the DV supporter test.
**Files:** `__tests__/safeguarding.test.ts`
**Note:** Originally raised as "Item 78" in the 16 June 2026 instruction; renumbered to 79 because 78 was already taken by the under-16 NSPCC SELF guard item (collision-renumbering convention, cf. items 60/61 → 67/68).

---

### 55. Financial category: constrain unconstrained `support` mapping
**Priority:** Low (follow-up to PR #14)
**Status:** Complete — PR #18 merged 29 Apr 2026.

### 56. Missing `CRISIS_FIRE_FLOOD_LOCATION` phrasebank entry
**Priority:** Medium (safeguarding-adjacent)
**Status:** Complete — PR #18 merged 29 Apr 2026. `CRISIS_FIRE_FLOOD_LOCATION` and `CRISIS_FIRE_FLOOD_LOCATION__SUPPORTER` added to `lib/phrasebank.ts`.

### 57. Under-16 exit: supporter and professional pathway review
**Priority:** High (safeguarding)
**Status:** Delivered — PR #20 merged to main 2 June 2026 (mergedAt 2026-06-02T09:20:22Z). Code complete 14 May 2026; approved and merged 2 June 2026. Follow-ups split out as Items 72–78.

**PR #20 commits on staging (chain from b1f4ee4):**
- b1f4ee4 — userType propagation through phrasebank selector (13 safeguarding-pathway call sites)
- b5e5d49 — buildUnder16Exit refactor: inline → phrasebank composition (9 new entries, byte-identical output)
- fe0fef6 — under-16 v1.1 supporter wording + 6 new __PROFESSIONAL entries, NSPCC + sign-off excluded for PROFESSIONAL users
- a567860 — DV/SA v1.1 supporter wording + 9 new __PROFESSIONAL entries, alignment comment in phrasebank.ts; DV and SA 999 line added (behavioural change — all 6 DV __SUPPORTER and all 3 SA __SUPPORTER exits, pre-PR they ended at the Shelter URL; line also present in the new __PROFESSIONAL variants)
- 4185c9e — self-harm v1.1 entries added but NOT wired (see Item 72)
- a1526ec — orphan cleanup: unsuffixed SELF_HARM_EXIT and UNDER_16_EXIT removed
- 5b32a4c — chore: update backlog with PR #20 completion and follow-up items
- bfed14c — docs: note phrasebank dormant entries on Item 72 (19 May 2026)
- dd40a7f — refactor(crisis): pass session.userType for cases 6 and 7 (19 May 2026)

**Also merged in PR #20** (post-19-May staging work that rode the same merge, confirmed against the GitHub PR commit list): c5ada99 (backlog refresh, ahead of b1f4ee4), ce37922 (backlog: PR #19 merged, Item 74 added), fc5b28b (merge main into staging), 6b61ebf (test: lock DV __SUPPORTER 999 line), 773197a (backlog: Items 75–77, Item 57 DV 999 annotation). Merge tip on main: 75186c1.

**Test count:** 96 → 102 across the chain, all green.

**Behaviours now implemented:**
- PROFESSIONAL users see professional register on under-16, DV, and SA exits
- PROFESSIONAL users on under-16 exits no longer see NSPCC adult helpline or warm sign-off (not appropriate for professional context per v1.1 §1.4)
- SUPPORTER users see v1.1 updated wording across under-16, DV, SA
- DV and SA exits now include a 999 line on SUPPORTER and PROFESSIONAL variants. Behavioural change: pre-PR the DV and SA __SUPPORTER exits ended at the Shelter URL with no 999 line; PR #20 adds "If they're in immediate danger, call 999." to all of them. The new __PROFESSIONAL variants carry the line as part of their initial content.
- SELF users unchanged (out of v1.1 scope; see Deferred below)

**Deferred (recorded in PR description for trustee sight):**
- Self-harm exit wiring: see Item 72
- SELF DV/SA base entries: not updated in PR #20; possible future SELF wording refresh
- SELF SA 999 line: not added; possible future SELF refresh under same principle
- CRISIS_UNDER16_SOMEWHERE_ELSE SELF base entry uses old "SPECIALIST HELPLINE" style; diverges from v1.1 supporter/professional variants. Deliberate per v1.1 scope but worth noting.
- UNDER_16_EXIT__SUPPORTER orphan: see Item 73
- B2_WHO_FOR handler duplication: see Item 71

### 58. Location gate fires too late in the flow
**Priority:** Medium
**Status:** Resolved in PR #16 (15 Apr 2026). Location gate moved immediately after GATE0_CRISIS_DANGER — LA is now known before profiling begins. Restores original WatsonX design. GATE2 and GATE1_INTENT choice 3 updated to skip redundant location routing.

### 59. stateUpdates propagation bug in B5 profiling handlers
**Priority:** Low
**Status:** Known. Flagged in PR #17 build (15 Apr 2026), visible to James via backlog in PR #18. Not yet built.
**Issue:** Four B5 profiling handlers return `routeToNextProfileQuestion()` directly without wrapping `stateUpdates`. The field just collected is not propagated back to the actual session via `stateUpdates`.
**Affected handlers:** `ageCategory`, `gender`, `criminalConvictions`, `hasChildren`.
**Working correctly:** `lgbtq`, `lgbtqServicePreference`, `immigrationStatus`, `publicFunds`.
**Required:** Wrap the four affected handlers to include the just-collected field in `stateUpdates`, mirroring the `lgbtq` handler pattern. Low risk, isolated change.

### 67. GATE0 end-to-end phrasebank regression test
**Priority:** Low
**Status:** Not started. Flagged by James in PR #18 review (29 Apr 2026).
**Issue:** The missing `CRISIS_FIRE_FLOOD_LOCATION` phrasebank entry (item 56) slipped past CI because existing fire/flood tests all start sessions at `CRISIS_FIRE_FLOOD_LOCATION` directly, bypassing the GATE0 → option 6 path. The same class of bug could recur for any safeguarding-adjacent phrase added to phrasebank without a full-path test.
**Required:** Add a regression test that starts at GATE0, selects option 6 (fire/flood), and asserts the rendered response does not contain `[Missing phrase:`. Low effort, high protective value for this class of bug. Candidate for next tidy-up PR.
**Files:** `__tests__/safeguarding.test.ts`

### 68. Lift profile field union to shared type alias
**Priority:** Low
**Status:** Not started. Flagged by James in PR #18 review (29 Apr 2026).
**Issue:** `needProfileRequirements` is typed as `Record<string, string[]>`, so a typo in any requirements array (e.g. `'agee'`) would silently produce a never-matching branch in `routeToNextProfileQuestion`. The `after` param union (`'age' | 'gender' | 'lgbtq' | 'convictions' | 'nrpf' | 'children'`) is defined inline on the function signature. Lifting this to a shared type alias and reusing it on both `needProfileRequirements` and the `after` param would give compile-time protection on both.
**Required:** Extract the union to a named type (e.g. `ProfileField`), apply it to both the `after` param and the `needProfileRequirements` value type. Small ergonomics change — same protective benefit as PR #18's union typing, extended to the requirements array.
**Files:** `lib/stateMachine.ts`

### 69. Supporter and professional language review — full VA audit
**Priority:** Medium
**Status:** Not started. Identified 29 Apr 2026 during item 57 (under-16 supporter pathway) work.
**Issue:** `isSupporter` collapses informal supporters and professionals into a single boolean, and phrasebank has only one `__SUPPORTER` variant per key. The distinction between an informal supporter (friend, family member) and a professional (social worker, housing worker, teacher) is meaningful — particularly in safeguarding exits where professionals have statutory reporting obligations that the VA should acknowledge. The under-16 path is being addressed in PR #19, but the same gap exists across DV, self-harm, and the wider conversation flow.
**Scope of full review:**
- DV exits: supporter/professional variants
- Self-harm exits: supporter/professional variants (highest risk — professional has duty of care obligations)
- Profiling gates: B5 questions asked on behalf of someone else read oddly ("Are you pregnant?")
- Terminal outputs: "here are services for you" framing wrong in supporter/professional mode
- General conversational framing throughout: PREFERRED_NAME_ASK, GATE2_ROUTE_SELECTION, B2_WHO_FOR follow-up
**Prerequisite:** Item 60 (B2_WHO_FOR follow-up gates for org type and relationship) should be built first so professional/supporter distinction is available downstream.
**Approach:** Design note recommended before build — scope is wide enough that a systematic approach is better than piecemeal fixes.
**Files:** `lib/phrasebank.ts`, `lib/handlers/`, `lib/stateMachine.ts`

### 60. B2_WHO_FOR: capture professional organisation type, supporter relationship, and person's name
**Priority:** Medium
**Status:** Not started. Identified during WatsonX audit 15 Apr 2026.
**Issue:** WatsonX asked professionals who they work for (Council, Street Outreach, Police, Local third sector), asked supporters their relationship to the person (family member, friend, member of public), and collected both the helper's name and the name of the person being helped. The new system records SUPPORTER or PROFESSIONAL but captures none of this. Relationship type will become load-bearing when the supporter route connects to prevention pathways.
**Required:**
- After B2_WHO_FOR selects PROFESSIONAL: add follow-up gate asking organisation type. Options: Council, Street outreach, Police, Local third sector organisation, Other.
- After B2_WHO_FOR selects SUPPORTER: add follow-up gate asking relationship. Options: Family member, Friend, Member of the public (concerned citizen).
- In supporter mode: after PREFERRED_NAME_ASK (helper's name), add a second name ask for the person being helped. WatsonX phrasing: "Hi [name], can I also ask what they want to be known as?"
- All answers stored on session state and available for downstream routing decisions.
- Professional and relationship gates not shown for SELF selection.
**Files:** stateMachine.ts, types.ts, phrasebank.ts
**Note:** Relationship type will become load-bearing when prevention pathway routing is extended to supporters. Do not defer this past prevention pathway build.
**Source:** WatsonX audit 15 Apr 2026 — restoration of functionality present in Self-Service action.
**Tests needed:** Professional selection followed by org type gate; supporter selection followed by relationship gate and second name ask; self selection skips all three.

### 61. Crisis gate option 7: soften label
**Priority:** Low
**Status:** Not started. Identified during WatsonX audit 15 Apr 2026.
**Issue:** Option 7 on GATE0_CRISIS_DANGER currently reads "None of these." This is functional but cold. Someone in difficulty who does not fit options 1-6 may feel their situation is being dismissed. WatsonX used "No, I am not in immediate danger."
**Required:** Change label to "I'm not in immediate danger" or equivalent. No routing change — phrasebank edit only. Tier 2.
**Files:** lib/phrasebank.ts
**Source:** WatsonX audit 15 Apr 2026.
**Tests needed:** Crisis gate option 7 position unchanged; routing unchanged.

### 62. GATE2_ROUTE_SELECTION phrasebank: incomplete assumptions list
**Priority:** Medium
**Status:** Covered by VA #47 (`e3c199a`), open, for James. The route choice screen names the six circumstances the full route asks about and says the quicker route assumes none of them apply. Identified during WatsonX audit 15 Apr 2026 — confirmed via Claude Code phrasebank check.
**Issue:** The quick route assumes a set of factors do not apply to the user. The current phrasebank entry lists: health conditions, immigration status, criminal convictions, and "other circumstances." Three factors present in the WatsonX assumption list are absent: pregnant or has children/dependents, LGBTQ+ identity, care leaver (young person previously looked after). A user choosing the quick route would not know they are opting out of LGBTQ+ specialist services, priority need framing for pregnancy and children, or care leaver pathways. The "things like" softening does not cover this — these are material omissions.
**Required:** Add the three missing items to the phrasebank text so the assumptions list is complete. User must have informed consent before choosing the quick route.
**Files:** lib/phrasebank.ts (GATE2_ROUTE_SELECTION entry)
**Source:** WatsonX audit 15 Apr 2026. WatsonX explicitly listed: health concerns, immigration not straightforward, pregnant or has children, LGBTQ+, previous convictions, young person 16-20 previously looked after.
**Tests needed:** No routing change — phrasebank edit only. No new tests required.

### 63. GATE2_ROUTE_SELECTION: missing supporter variant
**Priority:** Low
**Status:** Not started. Identified during WatsonX audit 15 Apr 2026 — confirmed via Claude Code phrasebank check.
**Issue:** `GATE2_ROUTE_SELECTION__SUPPORTER` does not exist in phrasebank.ts. The gate falls back to the non-supporter version, which uses "you" throughout. In supporter mode this is incorrect — the language should reflect that the route choice applies to the person being helped, not the supporter.
**Required:** Add `GATE2_ROUTE_SELECTION__SUPPORTER` to phrasebank.ts with supporter-appropriate language.
**Files:** lib/phrasebank.ts
**Source:** WatsonX audit 15 Apr 2026.
**Tests needed:** Supporter mode GATE2 uses supporter variant.

### 64. B9_REASON: add Section 21 as a named option
**Priority:** Medium
**Status:** Not started. Identified during WatsonX audit 15 Apr 2026 — confirmed via Claude Code handler check.
**Issue:** WatsonX had "Section 21 notice (eviction)" as an explicit reason option. The new system has "End of tenancy" which is broader and loses legal specificity. A Section 21 is a no-fault eviction with specific legal protections and prevention advice — a tenant in that situation has different rights and different advice available than someone whose tenancy ended through other means. The prevention advice pathway has Section 21-specific content that should be reachable from B9.
**Required:** Add "Section 21 notice" as a named option alongside "End of tenancy" (or replace it). Ensure the Section 21 option routes to Section 21-specific prevention advice. Verify against the prevention terminal design to confirm the downstream advice content exists.
**Files:** lib/handlers/homeless.ts (handleB9Reason), lib/phrasebank.ts
**Source:** WatsonX audit 15 Apr 2026 — restoration of WatsonX option.
**Tests needed:** Section 21 selection reaches Section 21-specific advice; other end-of-tenancy reasons do not.

### 65. Hospital/Prison/Rehab: sleeping situation pathway
**Priority:** Medium (pre-launch)
**Status:** Hospital and prison built on VA #80 (`cb91593`), open, for James. Rehab stays open. Identified during WatsonX audit 15 Apr 2026.
**Update:** Hospital and prison designed 20 November 2026 (Endpoints Contract): two answers, each its own pathway. Rehab is not part of this decision and stays open.
**Issue:** WatsonX had "Hospital/Prison/Rehab" as a named sleeping situation option. The new system has no equivalent — these users would currently select "Other temp" and receive generic output. Each sub-population has specific needs and specific provision: prison leavers have through-the-gate services and a housing duty under the Homelessness Reduction Act 2017; hospital discharge has specific local provision (P3 hospital discharge service); rehab has specific recovery housing needs. These warrant dedicated routing and terminal content.
**Update, 20 November 2026:** the housing duty is background, not VA wording (MD, 2 November 2026).
**Required:** Design decision needed on whether this is one option or three. Add as named sleeping situation option(s). Design routing and terminal content for each pathway. P3 is a confirmed local provider for hospital discharge — verify current referral details before adding to endpoints file. Prison leavers and rehab need equivalent endpoint research.
**Files:** stateMachine.ts, lib/phrasebank.ts, housing-pathway-endpoints.json
**Source:** WatsonX audit 15 Apr 2026 — restoration and extension of WatsonX option.
**Governance check required:** New pathway endpoints require Housing Pathway Endpoints Contract review before build.
**Tests needed:** Hospital/prison/rehab selection reaches appropriate pathway; does not reach generic rough sleeping output.

### 66. B9_REASON: sleeping options — vehicle and tent/campsite
**Priority:** Low
**Status:** Not started. Identified during WatsonX audit 15 Apr 2026.
**Issue:** WatsonX had "In a vehicle" and "Tent or campsite" as distinct sleeping situation options. The new system collapses these under "Rough sleeping." For routing purposes this is acceptable — both trigger StreetLink and route to the rough sleeping output. The issue is phrasebank: "Rough sleeping" as a label does not make clear to a user in a van or tent that it applies to them. They may not select it.
**Required:** Phrasebank edit only — update the "Rough sleeping" option label or description to make clear it includes vehicle, tent, and outdoor/improvised accommodation. No routing change needed.
**Files:** lib/phrasebank.ts
**Source:** WatsonX audit 15 Apr 2026.
**Tests needed:** No routing change — phrasebank edit only.

### 89. Dogs question and the Dogs Trust card
**Status:** Built, 6 December 2026, on `feat/dogs-question-2026-12-06` (into #127). Asked on the full housing route, after gender or pregnancy, only where the person has nowhere to stay tonight or is staying somewhere temporarily: not leaving prison or hospital, not Essentials (Managing Director, 6 December 2026). Dogs Trust's phone and email checked at dogstrust.org.uk on 6 December 2026. The vet towns question is closed: Dogs Trust's own pages say registered dogs get free vet care anywhere in the UK, at a partner or local practice, so no local vet is named. Was: decided 9 November 2026, not built.
**Scope:** "Do you have a dog with you?", with Yes, No and Prefer not to say, asked where the result is accommodation. It lifts services that take dogs and hides nothing. On a yes, the assistant shows Dogs Trust's Together Through Homelessness scheme. The wording, contact details and placement are in the Service Matching and Questions Design Note, section 3.3.
**Open:** which West Midlands towns the vet scheme covers (design note, section 12, work item 11).
**Update, 23 November 2026:** the Managing Director confirmed the question is asked on the housing route. The record of restrictions is already wired to it (`hasDog`, VA #92), so "People with dogs" services surface once the question is built.
**Source:** Service Matching and Questions Design Note, sections 3.3 and 12.

---

### Session analytics, click tracking, and CSV storage (pre-launch)
**Priority:** High (pre-launch)
Implement analytics event logging per Analytics Contract. CSV storage for aggregate reporting.

**Card expand tracking on terminal outputs (12 Mar 2026 design):**

The current `ServiceCardComponent` in `ChatWidget.tsx` (lines 356-447) shows all card content inline: badges, org name, phone, website, description all visible immediately. This means there is no user action to track — everything is passively displayed.

The revised design: cards show badges, org name, and a one-line description only. Phone number, website, and full description are hidden until the user taps the card to expand it. That expand action is the primary trackable event, works identically on mobile and desktop, and is a stronger signal than passive display.

**Why this is better than tracking link clicks alone:** On desktop, users read phone numbers off the screen and dial on their mobile — no click event fires. The expand pattern captures engagement regardless of how the user then contacts the service. If they expanded the card, they engaged with that service.

**Event structure:** `{ event: 'SERVICE_EXPAND', category, la, org_name, service_name, section_header, position }`. Position is the card's index within its section. Section header tracks which group the service was in (e.g. "Your First Step", "Local Support", "Specialist Support").

**Secondary events (phone/website clicks within expanded cards):** `{ event: 'SERVICE_CLICK', category, la, org_name, service_name, link_type: 'phone' | 'website', position }`. These fire when the user taps a `tel:` link or outbound website link. Partial signal (desktop phone reads are invisible) but still useful alongside expand data.

**Card design considerations:**
- All cards same size in collapsed state — reinforces neutral infrastructure principle (no service visually privileged over another)
- User's choice of which card to expand is their prioritisation, not ours
- If only one service matched: still use expand pattern (consistency, and the expand is still a meaningful "yes I want this" signal)
- National floor (e.g. Shelter helpline): visually distinct card style or position (always last, slightly different appearance) but same expand pattern — trackable, tells you whether users are falling through to the floor because local matches aren't right

**What the data gives you:**
- Which services people choose to explore (card expanded) vs ignore (never expanded)
- Whether people explore one option and stop, or scan several
- National floor expand rate vs matched services
- Per-LA, per-category engagement patterns
- Combined with zero-match data: where do results exist but nobody engages with them?

**Implementation:** Change to `ServiceCardComponent` in `ChatWidget.tsx`. Collapse phone, website, full description behind an expand toggle. Add state tracking per card. Fire analytics event on expand. No changes to routing, terminal building, phrasebank, or `parseServiceContent` — the data flowing into cards stays the same, only presentation changes.

**Governance note:** Including org/service name in events is a deliberate design decision (12 Mar 2026). It does not identify individuals (no PII, no session linkage) but does give per-service engagement data. The Analytics Contract should be updated to explicitly permit service-level engagement tracking when this is built.

### Feedback mechanism — user outcome data
**Approach (25 Mar 2026):** Lowest effort on user's behalf. Card expand tracking (above) is the primary feedback signal — fully automated, no user action beyond what they'd already do. Direct user feedback is sparse in crisis contexts and should not be depended on as the primary quality signal. Partner feedback (asking receiving organisations whether referrals are appropriate) is the longer-term reliable channel but requires organisational relationships.
Governed by Analytics Contract scope.

### 39. Weekly pipeline run cadence
**Priority:** Medium (operational)
**Status:** Not started. Scoped 12 Mar 2026.
**Required:** The scraper and enrichment pipeline run weekly on an automated schedule. The validation workflow (item 35) runs on the output. If nothing in the SSN data has changed, the regression check passes clean and no human action is needed. If services have been added, removed, or changed, the validation report flags what's different and the operator reviews.

**Rationale:** The cost of running is near-zero. The cost of stale data reaching a vulnerable person is not. Weekly cadence ensures data freshness is measured in days not months.

**Implementation:** Cron job or scheduled GitHub Action (once the pipeline has a repo). Runs scraper, then pipeline, then validation script. Emails the validation report summary to Matt. Full report saved alongside pipeline output for audit.

**Contact data verification (separate cadence):** `housing-pathway-endpoints.json` and `safeguarding-endpoints.json` contain council phone numbers and crisis line numbers verified against primary sources. These do not come from the pipeline — they are manually curated. A six-monthly verification check against council websites catches reorganisations and number changes. Add to the Data Enrichment Contract as an operational requirement.

**Governance home:** Data Enrichment Contract, operational requirements section.

### Extract shared dependencies
`buildTerminalServices` and `routeToNextProfileQuestion` need extracting to shared modules to unblock B5, B7, B7A handler extraction from stateMachine.ts.

### Internal SSN links and opening times for matched services
When the service matcher returns results from enriched data, terminal outputs should link to the org's SSN page (using org slug to construct URL) and surface opening times where available. The scraper currently does not capture `access` or `opening_times` from the API; these fields need adding to `parse_service()` before opening times can flow through to the VA.
**Parked until:** Service matcher and enrichment pipeline are active and wired into the VA.
**Depends on:** Pipeline integration, service matcher wiring.

### Veterans / ex-forces housing pathway
**Priority:** Medium
**Status:** Built on VA #80 (`cb91593`), open, for James: the armed forces question on the full route, Op FORTITUDE always shown and local services for veterans where there are any. Local services are found only with VA #81 (item 85). Org research complete 25 Mar 2026. Platform listings review sent to Eliz.
**Update, 20 November 2026:** Question decided 2 November 2026: "Have you ever served in the armed forces?" (the March wording, which included family, is superseded). Op FORTITUDE is the national route, always shown (MD, 20 November 2026; Endpoints Contract). No longer blocked on platform listings.
**Profiling question:** "Have you, or a close family member, served in the UK Armed Forces?" Family included because Armed Forces Covenant covers families and services (SSAFA, Haig Housing) accept family referrals. Asked only on housing pathway where the answer changes services shown.

**Platform audit (25 Mar 2026):** Searched all 936 enriched services. Only one dedicated veteran org on SSN: Royal British Legion covering Solihull and Wolverhampton. No SSAFA, no Op FORTITUDE, no Stoll, no Haig Housing.

**National landscape changes since 2020 WMCA report:**
- Veterans Gateway website retired September 2025; users redirected to GOV.UK
- VALOUR network announced November 2025: £50m for regional veteran support centres (housing, employment, health, welfare)
- Op FORTITUDE is now the government's single referral pathway for veteran homelessness (0800 952 0774, 24 hours, run by Riverside). Nearly 200 veterans housed and 400 into emergency accommodation in first nine months.
- Local connection exemption now statutory (November 2024) — veterans exempt from local connection rules for social housing

**Orgs for platform listing (pending Eliz review):** Op FORTITUDE, SSAFA (0800 260 6767), Stoll (supported housing + Veterans' Nomination Scheme), Haig Housing (1,500+ properties). RBL to expand from 2 LAs to all 7.

**VA pathway routing (when listings confirmed):** Op FORTITUDE as primary referral, SSAFA, council Housing Options with veteran-specific framing (local connection exemption, priority need factors), local veteran orgs from service matcher, Shelter as floor.
**Update, 20 November 2026:** the veteran-specific framing (local connection exemption, priority need factors) is superseded for the VA by the no duty, must or entitlement rule (MD, 2 November 2026). The advice content below is kept as possible website advice page content, not VA wording (MD, 20 November 2026).

**Advice content:** One advice listing covering veteran housing rights — Armed Forces Covenant, priority need, local connection exemption, Defence Transition Service, Veterans' Nomination Scheme. Enough for someone in crisis to know their rights and reach the right channels.

**Research foundation (1 Mar 2026):** WMCA "Designing Out Veterans' Homelessness" report (2020). 21,661 working age veterans across seven WMCA LAs. North Warwickshire case study: 3 to 36 veteran housing cases in 4 months when dedicated worker introduced (suppressed demand).

### Prison / custody release housing pathway
**Priority:** Medium
**Status:** Built on VA #80 (`cb91593`) as the leaving prison answer at the housing question (item 65), open, for James. Local services are found only with VA #81 (item 85). Org research complete 25 Mar 2026. Platform listings review sent to Eliz. Some orgs may be affected by exempt accommodation regulatory concerns.
**Update:** Designed 20 November 2026 (Endpoints Contract). The March profiling question is superseded by the housing situation trigger (MD, 3 November 2026; Endpoints Contract 1.2) and the question order in Design Note 3.3, which has no probation question. No longer blocked on platform listings.
**Profiling question:** "Are you currently on probation, or have you recently been released from prison or custody?" Asked only on housing pathway where the answer changes services shown.

**Platform audit (25 Mar 2026):** Searched all 936 enriched services. Found 7 dedicated ex-offender services: Anawim (Birmingham, women), Birmingham Mind (Birmingham, all), WAITS (Birmingham, women), St Giles Trust Reflections (Coventry, women), Black Country Women's Aid New Chance (Dudley/Sandwell, women), Dudley Youth Justice (Dudley, young people), Coventry City Council (Coventry, all). Coverage gaps: 5 of 7 services are women-only; no dedicated provision for men in Walsall, Wolverhampton or Solihull.

**Orgs for platform listing (pending Eliz review):** Yellow Ribbon (mentoring + accommodation, Staffs/WM/Shrops), NACRO Accommodation Advice (WM, MOJ Dynamic Framework), Aspire Supported Living CIC (Birmingham, mixed quality feedback — raise verbally), CAS-3 / The Housing Network (84-night temp accommodation, government-commissioned — signpost or listing?), Langley Trust (national, specialist accommodation for people with convictions — needs verifying as general referral).

**VA pathway routing (when listings confirmed):** Dedicated ex-offender services from service matcher (category support > ex-offender), council Housing Options, Shelter as floor. Key complicating factor to surface (not assess): licence conditions may restrict where someone can live.

**Advice content:** One advice listing covering prison release housing rights — duty to refer, council obligations, maintaining tenancy during sentence, CAS-3 temporary accommodation. Enough for someone to know what to do and who to contact.
**Update, 20 November 2026:** kept as possible website advice page content, not VA wording; the VA does not use duty, must or entitlement language (MD, 2 and 20 November 2026).

### Care leavers: extend pathway from 20 to 24
**Status:** Folded into C1, 20 November 2026 (Pathway Review 5.2: C1 and the 21 to 24 item become one).
**Background:** Legal check (Feb 2026) confirmed care leaver housing entitlements continue beyond 20 but weaken:
- 18–20: Automatic priority need. Children's Services duty to accommodate (s.23C Children Act 1989). Current routing correct.
- 21–24: Right to advice, support, and a Personal Adviser on request (s.23CZB Children and Social Work Act 2017). Duty to accommodate only if in full-time education/training (s.23CA) or assessed as vulnerable. No automatic accommodation right.
- 25+: Leaving care housing duties end.

**Required:** Extend `previously_looked_after` pathway to age 24. Age-differentiated messaging: 18–20 message implies stronger entitlement; 21–24 message should frame as "you may be entitled to support and a Personal Adviser from Children's Services — contact them to explore your options." VA does not assess vulnerability or education status.

**Legislation update (25 Mar 2026):** Children's Wellbeing and Schools Bill completed Lords third reading 10 March 2026. Returned to Commons for consideration of Lords amendments (25 March 2026 event). Royal Assent likely within weeks. Key provision: care leavers aged 25 and under cannot be classed as intentionally homeless. Also introduces Staying Close duty and expands local offers to include financial support. Pathway messaging will need updating when enacted.
**Governance trigger:** Bill receiving Royal Assent → review pathway messaging, update platform advice content, update Safeguarding Contract if routing changes.
**Advice content:** One advice listing covering care leaver housing rights at each age bracket. Update when legislation takes effect.

### Enrichment-aware safeguarding
When enriched eligibility data is in use, confidence levels must influence language. Parked in Safeguarding Contract pending enrichment going live.

### Governance enhancements (from Jannaways audit)
1. Contestability position statement (Principle 9)
2. External feedback routes (Principles 9, 15)
3. Active fairness review of gender/age exclusions (Principle 13)

---

### 81. Claude use and VA issue reporting
**Priority:** Medium
**Status:** The reporter built on VA #132 (6 December 2026), for James, with fixed choices only: no free text, no email address and no AI. The person chooses what went wrong and can tick to attach a value-checked set of their answers; nothing is attached if the conversation touched the safety questions, and no session ID is sent. "Something felt unsafe or upsetting" goes by email to the Managing Director only. Still to do before reports go live: the reports repository (a GitHub organisation owner); the token permissions and delete workflow (James); the six-month inbox delete rule at `REPORT_EMAIL_TO`; the wording against the original phrasebank; spam controls. The same reporter is item 82 on VA #60's branch.
**Governance document:** Claude Use and Issue Reporting Note v1.0. Claude Code instructions in `CLAUDE.md`.
**Scope:** Records the three uses of Claude (Anthropic API for the new assistant, in development and not live; the live assistant runs on IBM WatsonX; Claude Team for staff, Claude Code for development) and their data protection position. Sets the rule that no service user data or VA conversation content goes into Claude. Defines VA issue reporting as describe-only, with synthetic reproduction and Safeguarding Contract change control for crisis gate fixes.
**Related:** AI Policy v3.0 (draft for trustee approval, 17 November 2026) added as `governance/AI_Policy_v3_0.md`.
**Open items:** AI Policy updated when the new assistant goes live; Anthropic and hosting provider named in the Data Protection Policy and DPIA before launch (neither held in this repository); confirm where website form tickets are stored, since this repository is public; urgent notification route; closed ticket retention; second Claude Team workspace owner.
**Website form change:** "Virtual assistant" content type with four fields, built in the admin site, not this repository.
**Decided, 6 December 2026 (Managing Director), replacing the earlier option a the same evening:** the reporter takes fixed choices only, with no free text, email address or AI (option A). Removing personal details from a description (the earlier option a) is no longer needed, because there is no description. Reasons: the VA Analytics Contract allows no free text outside the feedback exception and no contact details; Safeguarding Policy section 4 says the VA keeps no disclosures; and the reporter is for problems with the assistant, not individual situations, which is proportionate to our role. A partner reporter behind the CMS login is scoped and parked until after launch (VA #135). Tier 2 (Managing Director, 6 December 2026): a row goes in the Governance Decisions Log once James approves #132.
**Note:** Item number 80 is referenced in the V4 Redesign Design Note but not yet entered here, so this item takes 81.

---

## Pipeline Phase Field (new, 30 July 2026)

### Phase is a set, not a string
**Status:** Not started. For Phase C routing.
**Issue:** When phase routing lands (Phase C), split the phase field on `|` and test membership. Never compare with `== "respond"`. Pipeline phase values are combined: DV and SV rows carry `respond|rebuild`, 45 rows carry `strengthen|rebuild`, 8 carry `strengthen|respond|rebuild`. An exact-match test on a crisis row written `respond|rebuild` fails, and a DV user routes as prevention.
**Safeguarding:** Relevant.
**Source:** James Cross, pipeline PR #17, 30 July 2026.

---

## Completed

| Item | Date |
|------|------|
| PR #1: Jest test infrastructure and safeguarding test suite | Feb 6 |
| PR #2: CI workflow (GitHub Actions, runs on PRs to main and staging) | Feb 6 |
| Safeguarding Contract updated (77 to 29 tests, accurate table) | Feb 6 |
| Governance consistency audit | Feb 6 |
| Handler extraction to domain modules with shared.ts | Feb 9 (PR #3 merged) |
| Edge cases audit on enrichment pipeline (263 orgs / 294 services) | Feb 9 |
| Profiling.ts docstring correction | Feb 10 |
| Watsonx contact data audit (verified all 7 LAs against council websites) | Feb 10 |
| Watsonx file contact data fixes (Sandwell DV, Walsall OOH, labels, typos) | Feb 10 |
| BYOCAI v3 audit and deployment files finalised | Feb 2026 |
| LGBTQ+ classifier fix (allowlist approach, 233 → 0 false positives) | Feb 28 |
| Safeguarding field classifier built (review queue 117 → 14 items) | Feb 28 |
| Enrichment pipeline v3.1 run: 936 services, 69 AUTO_VERIFY, 9 AUTO_REJECT, 22 review | Feb 28 |
| DV completeness check: 25 DV specialists identified across 7 LAs | Feb 28 |
| ADR-001 v1.1: Guaranteed Floor + Dynamic Matching Pattern | Feb 28 |
| Non-Housing Pathway Endpoints Contract v1.0 | Feb 28 |
| housing-pathway-endpoints.json built and audited (7 LAs, all slots filled, 2 fixes applied) | Feb 28 (afternoon) |
| la-contacts.json built and audited (7 LAs, Walsall Children's OOH added from primary source) | Feb 28 (afternoon) |
| safeguarding-endpoints.json audited against original file — confirmed complete, richer than rebuild | Feb 28 (afternoon) |
| Full cross-file audit: 14/14 shared numbers consistent across all three files | Feb 28 (afternoon) |
| PR #4: Comprehensive feedback resolution | Feb 2026 |
| JSON wiring: housing-pathway-endpoints.json into serviceMatcher (navigator, DV, immigration orgs) | Mar 2 (PR #5) |
| JSON wiring: safeguarding-endpoints.json into crisis.ts (SARC, DV crisis lines, CYPSAS) | Mar 2 (PR #5) |
| profile.dv wired from session safeguarding state (dvDisclosed removed, simplified) | Mar 2 (PR #5) |
| B1 (local immigration org by LA) complete via standalone getImmigrationOrgs() | Mar 2 (PR #5) |
| Crisis gate reordering: James sign-off received | Mar 2 |
| Mid-conversation age detection: direction of travel approved by James | Mar 2 |
| PR #5 review feedback resolved: isDropIn from JSON, P3 Coventry verified, Blue Sky Centre null, TypeScript interfaces | Mar 5 |
| Governance document audit (5 Mar 2026): version conflicts identified and resolved | Mar 5 |
| Safeguarding Contract v3.0 | Mar 5 |
| Safeguarding Governance Note v3.0 | Mar 5 |
| Service Matching Contract v2.0 (incorporates ADR-001 content) | Mar 5 |
| Service Matching Note v2.0 (ADR-001 retired) | Mar 5 |
| Data Enrichment Contract v2.0 confirmed as current version | Mar 5 |
| PR #5 merged | Mar 10 |
| Item 4: Crisis gate reordered (danger first, under-16 second) — test assertions updated | Mar 10 (PR #6) |
| Item 1c: la-contacts.json consolidated into housing-pathway-endpoints.json — single source of truth | Mar 10 (PR #6) |
| Item B2: Shelter DV housing advice link added to all 12 DV exits (was female-only) | Mar 10 (PR #6) |
| Item B3: 16-17 in care — Children's Services re-surfaced as escalation path with duty team framing, navigator orgs as secondary support, Childline fallback for LAs without navigator | Mar 10 (PR #6) |
| Navigator orgs age-filtered — 16-17 no longer sees adult-only orgs (SIFA Fireside, P3 Coventry) | Mar 10 (PR #6) |
| isDropIn sourced from JSON for navigator orgs — Lighthouse Dudley set false per restricted hours | Mar 10 (PR #6) |
| Advice Services rerouted from housing terminal to non-housing with 7-option subcategory selector | Mar 10 (PR #6) |
| nationalFallbacks aligned to contract typology: Trussell Trust removed from Food (Type A), Turn2Us split with specific page links for Financial, NCS removed from Work, Citizens Advice confirmed for Advice | Mar 10 (PR #6) |
| Item 5: buildZeroMatchTerminal with honest acknowledgement (Type A), national floors (Type B/C), SSN browse link | Mar 10 (PR #6) |
| Item 6: Need-aware fallback phrasebank content for all category types | Mar 10 (PR #6) |
| Item 7: NO_SUITABLE_PATHWAY analytics signal emitted on zero-match | Mar 10 (PR #6) |
| Items 18/19/20: National floors wired for Type B (NHS 111, Turn2Us, Citizens Advice) and Type C (Jobcentre Plus, NCS). Type A honest acknowledgement implemented. | Mar 10 (PR #6) |
| Item 21: LGBTQ+ Health modifier — LGBT Foundation surfaced alongside NHS 111 for LGBTQ+ users | Mar 10 (PR #6) |
| Item A1: Pregnancy wired as equivalent to hasChildren for routing (DV exits, prevention escalation, service matching) | Mar 10 (PR #6) |
| Item A2: NRPF + children — Children's Services with Section 17 framing, Project 17, Migrant Help | Mar 10 (PR #6) |
| Item 8: Housing navigation pivot — effectively complete, all 7 WMCA LAs have specific Housing Options data. Generic fallback is defensive code for non-WMCA users only. | Mar 10 |
| PR #6 merged: 12 commits, 48 tests. Crisis gate reorder, la-contacts consolidation, DV exits, navigator age filtering, advice subcategories, zero-match handling, pregnancy routing, NRPF+children, LGBTQ+ Health modifier. | Mar 11 |
| PR #7 merged then reverted (PR #8): gate bug fixes, Article 9 consent, immigration status, LGBTQ+ specialist preference. Content resubmitted in PR #9 with fixes. | Mar 12 |
| PR #9 merged: gate bug fix, Article 9 consent, immigration status flow, LGBTQ+ specialist preference, early flow gates, housing options involvement. 63 tests. | Mar 2026 |
| PR #10 merged: lint fixes | Mar 2026 |
| PRs #11 and #12 cancelled by James — work already on main via PRs #9 and #10 | Mar 2026 |
| Item 32+33: Gate bug investigation — null/undefined checks were already correct (== null throughout). hasChildren infinite loop found and fixed (PR #13). Quick route already built and functional. | Mar 25 |
| Item 16: Data Protection Policy v3 — no longer references WatsonX | Mar 25 |
| Item 29: Governance Overview v3.0 produced | Mar 2026 |
| Item 31: Safeguarding Contract v3.1 — la-contacts.json reference replaced with housing-pathway-endpoints.json, test table rebuilt (73/20), crisis gate status updated, Matt Lee corrected to Matt Lambert | Mar 25 |
| Safeguarding Governance Note v3.2 — test table rebuilt (73/20), contract reference updated to v3.1 | Mar 25 |
| WCAG critical fixes: aria-live, dialog role + focus trap, send button label (PR #13, merged 28 Mar 2026) | Mar 28 |
| AI Governance Plan v2 produced | Mar 2026 |
| AI Policy v3 produced | Mar 2026 |
| Data Protection Policy v3 produced | Mar 2026 |
| Safeguarding Policy v1 produced (draft for board) | Mar 2026 |
| Terms and Conditions v2 produced | Mar 2026 |
| Board paper on AI use and human judgement governance prepared for 26 Mar trustee meeting | Mar 25 |
| Veterans pathway org research: Op FORTITUDE, SSAFA, Stoll, Haig Housing identified. Platform audit: RBL only org (2 LAs). National landscape update (VALOUR, local connection exemption, Veterans Gateway retired). | Mar 25 |
| Prison/custody pathway org research: Yellow Ribbon, NACRO, Aspire, CAS-3, Langley Trust identified. Platform audit: 7 existing services (5 women-only), gaps in Walsall, Wolverhampton, Solihull for men. | Mar 25 |
| Care leavers legislation update: Children's Wellbeing Bill in final stages, Royal Assent imminent. | Mar 25 |
| Platform Listings Review for Eliz produced (veterans + prison/custody + care leavers note) | Mar 25 |
| Accumulated risk escalation removed from backlog (inference, not safeguarding, superseded by prevention terminal) | Mar 25 |
| Item 44: Systematic gap audit complete — WMCA Service Coverage Review produced 27 Mar 2026 | Mar 27 |
| fix(data): Walsall navigator phone number (01922 625687, verified against YMCA Black Country website and Walsall council listing) and Sandwell P3 annotation added to housing-pathway-endpoints.json | Mar 28 |
| Item 45: Solihull cross-boundary proof of concept — 201 candidates, 23 findings, 10 HIGH confidence. Approach validated. | Mar 28 |
| Full WMCA cross-boundary run — 374 findings, 88 strong matches across 7 LAs. Review queue produced for Eliz. | Mar 28 |
| API pagination implemented in wmca_cross_boundary_checker.py — no cap, full dataset. | Mar 28 |
| Layer 3 gap research (web): Dudley financial help, Solihull phone/internet, Dudley LGBTQ+. Findings incorporated into Coverage Methodology Note v1.0. | Mar 28 |
| Coverage Methodology Note v1.0 produced and sent to James. | Mar 28 |
| Eliz Coverage Note v1.0 produced — cross-boundary findings, what still needs resolving, three specific asks. | Mar 28 |
| "Judgment stays with people" governing principle drafted (item 52). | Mar 28 |
| Project instructions rebuilt — mandatory governance check section added, document inventory added, exploratory work exemption closed. | Mar 28 |

---

## Session 1 December 2026 (late)

**What changed.** James's reviews worked through: VA #93 card parsing fixed (item 97); #102 labels aligned with the website (item 95); the assistant's copy of the restriction record refreshed (#118, item 91); quick exit matched to website #445 (#119, item 103). The staging lint error (`careLeavers.test.ts`, no-shadow, on staging since #82) fixed on every open PR into staging: #102, #113, #101, #98, #119 and #114 (#95 already had it).

**Committed and where.** VA: #93 `8700ad0`; #104 `3451360`; #105 `75d7013`; #106 `58d9561`; #118 `d484095`; #102 `227be1a`; #114; #113 `adda727`; #101 `7900b29`; #98 `3ded0a8`; #119; this backlog. Nothing uncommitted. None of it is on staging.

**Next session picks up first**
1. James's re-review of #93 and #95, then the merge order: #57 and #93 into #95's branch, then #95 into staging.
2. Reviews of #102, #114, #118, #119, #113, #101 and #98.

## Session 2 December 2026

**What changed.** West Midlands council and partner contacts checked at source and corrected (item 106, #120). Council out-of-hours number shown on the results (#121). #98 and #113 merged to staging. Item 105 widened to the rest of the country.

**Committed and where.** VA: #120 `ea85115`; #121 `7018582`; this backlog. Both into staging, awaiting James.

**Next session picks up first**
1. Item 105: the national council check, starting with areaRoutes.json, then the handover listings.
2. The Managing Director's answer on when the assistant goes live outside the West Midlands.

## Session 2 December 2026 (evening)

**What changed.** Sandwell's daytime Housing Options number set to 0121 569 7474 from the council's website, as the technical lead suggested; the West Midlands Coordinator is to confirm it with the council, and the platform listing (0121 368 1166) is updated once she has (#120). Domestic abuse exits: contacts first, then the offer of Children's Services; no-area council cards name the council (#104). Crisis and Safety lines for both nations, each labelled, until a postcode or council says which; sexual assault referral centres by area; StreetLink not shown in Scotland and the app line removed; Shelter's and Shelter Scotland's own hours (#106, from the technical lead's review). #119 (quick exit) approved and merged into staging.

**Committed and where.** VA: #120 `1969e81`; #104 `3d3955b`; #106 `9e4ed41`; #119 merged as `5a8c1c2`. Website (fork): advice section and quick exit rebased onto v4-copy after #444 and #438 (`fc4bc3b`, `1714826`); W5 landed as #438. Pipeline: principles paper on #263 `e328de49`; timetable to the switch in the delivery plan progress `34a99cb2`.

**Left uncommitted, and why.** The accommodation handover rehearsal (`scratchpad/acc_rehearsal/handover_new.py`): direction changed to per-record placements, parked as task 87.

**On a branch, not on main.** All of the above except #119.

**Next session picks up first**
1. #104: the rest of the technical lead's review (Safety route intro line, SARC links to NHS pages, Coventry to Blue Sky in #120, age lines to the phrasebank, duplicate parser checks, the childrensServices16To17 name).
2. The dry-run holds, by Wednesday 9 December (items 2 to 7).
3. Item 105: the national council check.

## Session 6 December 2026 (evening)

**What changed.** James's reviews of the afternoon and evening answered. New: the extra-questions screen as a choice, health no longer asked, "Was this helpful?" and the get-in-touch question (#127); the census groups (#128, item 90); the dogs question (#129, item 89); population questions on the other pathways (#133, item 109); the postcode lookup by POST (#134); the level 2 escalation fix folded into #123 (#130 closed). Explicit consent as a Yes statement (option A) on pregnancy and LGBTQ+ (#127). Choosing a need or a pressure is not a disclosure (Note, #86). Analytics: the feedback answers on their own line (#131, item 107). The problem reporter (#132) built with fixed choices only: no free text, email address or AI (option A, Managing Director); the policies (pipeline #253), the Note (#86) and item 82 (#60; item 82 is not on this branch) aligned; the partner reporter scoped and parked until after launch (#135).

**Committed and where.** VA: #127 `5e7a5ef`; #128 `57814e7`; #129 `aa3a01b`; #133 `3745c72`; #134 `86a3c7a`; #124 `b22b6e4`; #123 `e7b1d9a`; #125 `7170ed4`; #100 `eb71bce`; #101 `ee91eaf`; #104 `b1c88d5`; #120 `6555a0a`; #97 `ed6ed0a`; #86 `e26b9f5`; #131 `5824331`; #126 `66cbc70` (held for James; #127, #128, #129 and #86's Note taken out for now, `62f6c3b`). Website (fork): #452 `0970b32`; the Pioneer and Walsall labels and the upright quick exit, PRs opened by the Managing Director. Pipeline: #254 batch `62e644ff`; #253 `015fe6b`; #252 `b97a940`; #251 `6794338`; #263 register `4e7e810`; #196 description. Nothing uncommitted. Reporter: #132 `b8f04a6`; #86 `7905ef5`; #60 `daab94f`; #135 `339d036`; pipeline #253 `d3951db`.

**On a branch, not on staging.** All of the above.

**Next session picks up first**
1. James's reviews of #123, #124, #100, #127 (typed text at feedback now fixed, `5e7a5ef`), #133 and #134; then #127, #128, #129 and #133 into #126, and the route wiring for #131's `recordFeedback` where #127 and #131 meet.
2. The Safety route on staging: `VA_SAFETY_ROUTE=on`, redeploy, test (the Managing Director, once redeploy access is in place).
3. The rehearsal findings (James, 6 December): 18 held West Midlands organisations to account for in the handover; freezing live edits after the copy; the Alcoholics Anonymous duplicate; 137 search rows still published; 20 old services on shared keys; about 1,100 services on old categories; 102 organisations with no published service; 98 text, phone and hours edits made on live after the capture.
4. The reporter (#132): James's review and the token permissions; the reports repository, set up by a GitHub organisation owner (`ops/va-reports/README.md`); the six-month inbox delete rule; the wording against the original phrasebank; spam controls; the panel checked by hand.
5. At the switch: `VA_ETHNICITY=on` with counting.

## Session 8 December 2026 (evening)

**What changed.** James's evening reviews answered. #124: a bare "16" reads as 16 to 17 (typed age before options; a button number stays a button). Safety agreement: the set-aside moves into `generalSafetyExit`, and the general help carries Housing Options for everyone and Children's Services where age isn't known, including after "Something else" (Managing Director, widening the 22 November rule). Eliz's confirmations: Birmingham's source names her confirmation; the Walsall card says 16 and 17. #127 and #134 applied on top of #126 (not by reverting `62f6c3b`). Non-blocking points: #134 sends only a postcode-shaped value and returns no postcode; #127 counts a typed yes, partly or no; #123 resets the count on Skip and Start again, and level 2 falls back to the first question. The assistant's key is now a workspace key in the Street Support Network organisation (James), so release condition 1 is met. The problem reporter (item 81) and counting (item 107) stay off at the switch and come in January: they need a store, a reports repository, an account and a SendGrid sender that can't be set up this week (James). The policies say "isn't yet".

**Committed and where.** VA: #124 `ae4a703`; safety agreement `d7945bb` (PR #137); Eliz's confirmations `208ce0b` (PR #138); #134 `79e80b7`; #127 `f3840cd`; #123 `dee071f`; #88 `5bc57dd`; #126 `6d476ce` (1,833 tests pass, description updated). Pipeline and trustee papers are in the pipeline backlog's entry for this evening. Nothing uncommitted.

**On a branch, not on staging.** All of the above.

**Next session picks up first**
1. James's last check of #126, and his approvals on #124, #137 and #138; #126 merges on Sunday.
2. Eliz: whether Walsall's Young Person's Team goes past 17 (the council's page says 16 to 29).
3. January: the reporter (item 81) and counting (item 107), then the papers' "isn't yet" lines come out.

## Document History

| Date | Change |
|------|--------|
| 2026-02-06 | Initial backlog created |
| 2026-02-10 | Updated: removed completed CI/CD, added zero-match handling (items 5-7), enrichment fixes (9-10), contact data integrity (1-2), housing navigation pivot (8), Jannaways audit items. Added completed items log. |
| 2026-02-10 | Recreated from conversation history (file lost between sessions). |
| 2026-02-10 | Watsonx fixes moved to completed. Enrichment fixes flagged for verification. Zero-match handling marked as scoping in progress. |
| 2026-02-13 | Added Ethical AI Review section (items 13-17) from IBM Five Pillars review. Match scoring design, enrichment normalisation layer, Data Protection Policy update, explainability watch brief, user-facing matching explanation (parked). |
| 2026-02-25 | Added veterans and prison/custody release housing pathways to Future section following housing pathway mapping audit. |
| 2026-02-25 | Added care leavers age extension (18–20 → 21–24) with legal position and pending legislation trigger following legal check. |
| 2026-02-25 | Added Housing Pathway Gaps section (A1–A3, B1–B3, C1–C3) from WatsonX audit and Claude Code pathway check. |
| 2026-03-01 | Added Positive Pathway Mapping workstream (items 26-27): governance design principles, OSTD requirement, classification build. Added human review queue Excel format item (item 28). Updated veterans pathway entry with WMCA research findings from "Designing Out Veterans' Homelessness" report (2020). |
| 2026-03-02 | PR #5 raised: JSON wiring complete (items 1, 1b, B1 complete; B2 partially complete). Crisis gate reordering (item 4) signed off by James. Mid-conversation age detection (item 3) direction approved, design doc required before build. Phase B items unblocked. Item 8 unblocked. |
| 2026-03-05 | PR #5 review feedback resolved (commit 7). dvDisclosed removed, profile.dv simplified. isDropIn sourced from JSON. P3 Coventry phone verified and annotated. Blue Sky Centre phone set to null. any types replaced with proper interfaces. Added item 1c: la-contacts.json consolidation (follow-on, requires James sign-off). |
| 2026-03-05 | Item 3 updated: design documentation now complete (Design Note v1.1 and Trustee-Accessible Safeguarding Boundary Summary produced Mar 2026). Status changed to ready to build pending James implementation-level review. Post-implementation governance steps documented: Safeguarding Contract and note to be updated only after implementation is complete, tested, and James has signed off. |
| 2026-03-05 | Governance document audit session: ADR-001 retired and content absorbed into Service Matching Contract v2.0 and Note v2.0. All ADR-001 references in backlog updated. Item 25 closed (Safeguarding Contract v3.0 covers it). Item 29 added: Governance Overview v3 required. Completed log updated with all governance documents produced this session. |
| 2026-03-10 | PR #5 merged. PR #6 raised with 12 commits, 48 tests. Completed: items 4, 1c, B2, B3, 5, 6, 7, 8, 18, 19, 20, 21, A1, A2. Navigator age filtering added. Advice Services rerouted with subcategory selection. nationalFallbacks aligned to contract. Item 24 (prevention) parked pending WMCA conversation. Item 30 added (Advice Services routing review). Item 31 added (Safeguarding Contract la-contacts reference update). Removed completed items from active sections. |
| 2026-03-12 | Added internal SSN links and opening times item to Future (parked until pipeline wired in). Enrichment pipeline review session: scraper v2.2 fixes (version metadata, unmatched org name bug), classifier known org specificity fixes (mind, crisis centre, the haven), IAPT and talking therapies added to MH delivery signals. Added Pipeline Pre-Rollout Validation section (items 34-36): baseline snapshot, validation workflow, new location onboarding procedure. Item 37: audience check on specialism flags (watch brief, not a gate). Item 38: feedback loop for human review decisions as classifier training data. Classifier rules review completed: MH-R2 and dropin>general confirmed AUTO_REJECT. Item 39: weekly pipeline run cadence. Item 40: gap intelligence reporting. Session analytics and feedback mechanism items rescoped with card expand tracking design (org name included, governance decision recorded), measurement stack, and partner feedback framing. Item 41: WCAG 2.1 AA audit complete (47 issues), expanded to full accessibility scope (WCAG 2.1 AA, WCAG 2.2, W3C COGA, Mencap, BS 8878). Accessibility Alignment Note v1.0 produced. Item 42: progress acknowledgement after B5. Item 43: geolocation failure fallback scoped for scale (regional grouping pattern). Flow audit confirmed VA completable without typing. Profiling gate skip/PNTS audit confirmed: routing-critical questions correctly mandatory, all sensitive questions have PNTS. User-centred design principle drafted for governing principles consideration. |
| 2026-03-13 | PR #6 merged (11 Mar). PR #7 merged then reverted via PR #8. PR #9 raised (gate bug fix, Article 9 consent, immigration status, LGBTQ+ specialist, early flow gates — 63 tests). Blocker updated from PR #6 to PR #9. Item 31 unblocked. Phase 4 cleanup unblocked. Completed log updated. |
| 2026-03-25 | PRs #9 and #10 merged. PRs #11 and #12 cancelled (work already on main). Blocker section replaced with Current section (PR #13). Items 32+33 investigated: gate bug did not exist as described, hasChildren infinite loop found and fixed (PR #13), quick route already built. Items 16, 29, 31 resolved. Item 41 partially resolved (3 critical WCAG fixes in PR #13). Phase 4 confirmed unblocked. Item 3 (mid-conversation age detection) unblocked — James reviews via PR, not a pre-build gate. Item 24 (prevention terminal) fully scoped, Eliz/WMCA dependency removed. Items 23/28/40 consolidated into single Eliz reporting item (Monday team meeting). Positive Pathway Mapping (items 26/27) moved out of VA backlog — separate exercise, co-design meeting 31 March. Governance docs updated: Safeguarding Contract v3.1, Safeguarding Governance Note v3.2, plus five new policy documents. Completed log updated. |
| 2026-03-25 | Enriched services data audit: veteran and prison/custody pathways researched against 936 services. Veterans: only RBL (2 LAs) on platform; Op FORTITUDE, SSAFA, Stoll, Haig Housing identified for listing. Prison: 7 existing services (5 women-only); Yellow Ribbon, NACRO, Aspire, CAS-3, Langley Trust identified. Platform listings review document produced for Eliz. Accumulated risk escalation removed (inference, not safeguarding, superseded by prevention terminal design). Veterans and prison/custody backlog items updated with research findings and org details. Care leavers updated with legislation status (Royal Assent imminent). Session analytics moved to pre-launch. Feedback mechanism confirmed as card expand tracking (lowest effort). Item 44 added: pre-launch gap audit of enriched data. |
| 2026-03-28 | PR #13 merged. PR #14 raised: serviceMatcher category mapping fix (recovers 44 services for Health/Work), Walsall navigator phone number, Sandwell P3 annotation. Items 44a and 44b now in PR #14. Added Cross-Boundary Coverage section: items 49 (checker integration — now blocked on Data Enrichment Contract amendment and Tier 3 trustee approval following James's response), 50 (contract amendment — reframed from methodology update to governance task), 51 (pipeline orchestration — future), 52 ("Judgment stays with people" principle), 53 (slug consistency investigation), 54 (item 36 update). James confirmed website reading crosses agreed API-only data source boundary — Tier 3 decision required before checker becomes standard pipeline. The 88 strong matches remain valid and can proceed to Eliz review. Project instructions rebuilt with mandatory governance check section and document inventory. Missing documents identified: Safeguarding Contract v3.1, Governance Decision Framework v1.0, AI Governance Plan v2, and others. |
| 2026-04-09 | PR #14 merged. PR #15 raised: aria-label added to restart and close buttons (item 47), .gitignore updated to exclude local data dumps and Claude settings. Item 48 closed — no fix needed, backlog filename was incorrect. Items 47 and 48 marked complete/closed. |
| 2026-04-11 | PR #15 merged. Items 47 and 48 closed. Next: PR #16 (item 46, PNTS null/false refactor). |
| 2026-04-11 | Item 46 audit complete. PNTS null fix blocked — `routeToNextProfileQuestion` cannot distinguish PNTS `null` from "never asked" `null`. All changes reverted. Item 46 updated to blocked, needs James input and design note. |
| 2026-04-11 | PR #16 raised (https://github.com/StreetSupport/street-support-va/pull/16): mid-conversation age detection (item 3) + CRISIS_UNDER16_LOCATION phrasebank fix. 94/94 tests passing. CRISIS_FIRE_FLOOD_LOCATION missing phrase identified as side observation — added as item 56. |
| 2026-04-11 | Item 46 audit complete. Fix is mechanical but exposes routing bug: `routeToNextProfileQuestion` uses `=== null` to decide whether to ask a gate — PNTS `null` is indistinguishable from "never asked" `null`, causing hasChildren to re-ask on PNTS selection. Principled fix requires tracking asked state separately from answer value. All changes reverted. Item 46 status updated to blocked. Needs James input before proceeding. |
| 2026-04-13 | Item 46 unblocked. James provided design direction: pass `after: '<field>'` from caller into `routeToNextProfileQuestion` rather than inferring from null state. No `askedGates` Set required. Two pre-conditions: call-site audit and regression test. Item 46 updated. PR #17 scope confirmed as this change. |
| 2026-04-13 | PR #16 James review complete. Seven changes required before merge: intercept ordering (rule #25 violation), LA-aware routing on intercept (generic fallback is systematic, not an edge case), remove PNTS from CRISIS_UNDER16_LOCATION, remove generic fallback from buildUnder16Exit, move explanation strings to phrasebank, fix route.ts:207 log, drop logUnder16Trigger export. Item 3 status updated. Item 57 added: supporter pathway under-16 exit review (separate PR). |
| 2026-04-15 | PR #16 fixes in progress. Steps 1–4 complete (94/94 passing): route.ts:207 log fixed, logUnder16Trigger unexported, explanation strings moved to phrasebank, PNTS removed from CRISIS_UNDER16_LOCATION. Item 58 added: location gate fires too late in the flow — architectural question for James. |
| 2026-04-15 | PR #16 all changes complete. 96/96 passing. 6 commits pushed to staging. Item 3 complete pending merge. Item 58 resolved in PR #16 — location gate moved immediately after GATE0, restores WatsonX design. PR #16 awaiting James re-review. |
| 2026-04-15 | PR #16 merged. Item 3 marked complete. Governance decisions log added — records Tier 2 and Tier 3 decisions for trustee visibility. Four Tier 2 entries and one Tier 3 entry added, reconstructed from PR history. Log to be maintained going forward. Post-merge governance outstanding: Safeguarding Contract, Governance Note, Design Note updates. |
| 2026-04-15 | PR #17 build started (item 46). 97/97 tests passing. routeToNextProfileQuestion gains optional `after` param; lgbtq and hasChildren PNTS selections now store null; 9 call sites audited and updated; regression test added. Pre-existing stateUpdates propagation bug identified in 4 handlers — not in scope, logged as item 59. Awaiting commit and James review. |
| 2026-04-15 | Governance docs updated post PR #16 merge: Design Note v1.2 (Section 14 implementation record), Safeguarding Contract v3.2 (test count updated, mid-conversation age detection moved to implemented), Safeguarding Governance Note v3.3 (test count updated, mid-conversation age detection row added). |
| 2026-04-22 | PR #17 merged. PR #18 raised: after param typed as union, duplicate PNTS test removed, items 55 and 56 complete, backlog committed to repo. 96/96 tests. Awaiting James review. |
| 2026-04-29 | Item 24 architecture superseded. Prevention Pathway Design Note v1.0 produced (28 April 2026). Original profiling-shaped terminal scoping replaced by conversational architecture: single PREVENTION_CONVERSATION gate, four routing modes, three governing questions, buttons-and-text input pattern, reduced AI layer (clarity assessment only, no routing inference). Three-phase implementation. Two open questions for James. Five governance documents needed post-Phase 1. Item 24 updated in full. |
| 2026-04-29 | PR #18 merged. Items 55, 56 complete. Item 59 now visible to James via backlog. Items 67 and 68 added from James PR #18 review comments: GATE0 end-to-end phrasebank regression test (67), ProfileField shared type alias (68). Item 69 added: full VA supporter/professional language audit — wider scope identified during item 57 work. Items originally numbered 60/61 from PR #18 session corrected to 67/68 to avoid collision with WatsonX audit items. |
| 2026-04-30 | Item 57 in progress. B2_WHO_FOR audit: userType stored as SUPPORTER/PROFESSIONAL but collapsed to isSupporter boolean downstream — distinction unused. GATE0 case 2 safeguardingTriggered fix built. Phrasebank selector widened to support __PROFESSIONAL variant. Supporter and Professional Language Review v1.0 produced — with James for sign-off. PR #19 ready to commit (mechanical changes). PR #20 will follow once language approved. Items 46, 55, 56, 3 (governance docs) all marked complete. Backlog fully audited and updated. |
| 2026-05-14 | Supporter and Professional Language Review v1.1 signed off by James 8 May 2026. PR #20 codebase audit complete, three structural pieces confirmed: (1) add v1.1 phrasebank entries, (2) refactor buildUnder16Exit from inline strings to phrasebank composition, (3) wire userType through to phrasebank selector at call sites — critical structural piece without which new __PROFESSIONAL entries would be dead code. Adjacent findings: orphaned SELF_HARM_EXIT and UNDER_16_EXIT phrasebank entries to delete in PR #20 (audit-first confirmation), SA exits gain 999 line (behavioural change to flag in PR description). Item 57 status updated; Item 71 added (B2_WHO_FOR handler duplication, not in PR #20 scope). PR #20 ready to build. Pipeline repo work today is on a separate workstream — see PIPELINE_BACKLOG.md in ssn-enrichment-pipeline. |
| 2026-05-14 (afternoon) | PR #20 (under-16 + DV + SA + self-harm supporter/professional language) work complete on staging, awaiting James review. Six commits: b1f4ee4 (userType propagation through selector), b5e5d49 (buildUnder16Exit refactor to phrasebank composition), fe0fef6 (under-16 v1.1 wording + professional variants, PROFESSIONAL excludes NSPCC/sign-off), a567860 (DV/SA v1.1 wording + professional variants, SA 999 behavioural change), 4185c9e (self-harm entries placed but not wired pending Item 72 decision), a1526ec (orphan cleanup of unsuffixed SELF_HARM_EXIT and UNDER_16_EXIT). Plus 7th commit refreshing this backlog. Test count 96 → 102, all green throughout. Item 57 status updated. Item 72 added (self-harm wiring follow-up — governance decision needed on Mind Infoline and warm sign-off). Item 73 added (UNDER_16_EXIT__SUPPORTER orphan cleanup, low priority). |
| 2026-06-16 | Recorded PR #20 merge to main (2 June 2026) in changelog. PR #21 raised against main (items 75, 74, 77): 999 line added to the nine SELF DV/SA base exits (behavioural change flagged for James), `session.userType` threaded through the CHILD_AT_RISK_EXIT call site (no behaviour change), four Male/LGBTQ+ professional regression tests for DV and SA. Commits f274f2a, be11c58, bb73d03 plus this backlog refresh. Test count 102 → 110, all green, tsc clean. Items 75, 74, 77 marked Complete (PR #21). Item 79 added (SA supporter 999 test asymmetry, low priority test-only; requested as "Item 78" but renumbered — 78 already taken). |
| 2026-07-02 | PR #21 merged to main (items 75, 74, 77 confirmed landed, 110 tests). Backlog reconciled to GitHub. Next: Item C1 care leavers. |
| 2026-11-12 | Item 81 added: Claude use and VA issue reporting. Claude Use and Issue Reporting Note v1.0 drafted and `CLAUDE.md` added, for James review. |
| 2026-11-12 | AI Policy v3.0 added to governance as source (replaces v2.1a, draft for trustee approval). Governance Overview updated with document index entries and a note for the 17 November trustee meeting. |
| 2026-11-20 | Status lines corrected: 62, 65, C1, veterans and prison. C1a to C1c and items 85 to 90 added. Session 20 November 2026 entry added. |
| 2026-11-26 | C1b closed; C1c done. Items 93 to 97 added. Session 26 November 2026 entry added. |
| 2026-11-26 (evening) | #85 merged to staging. James's reviews of #69 and #73 dealt with; #73 carried up the build line. Session 26 November 2026 (evening) entry added. |
| 2026-12-02 | Item 105 widened to the rest of the country. Item 106 added: West Midlands contacts checked at source (#120, #121). Session 2 December 2026 entry added. |
| 2026-12-02 | Evening session: #104 and #106 review fixes, #119 merged, Sandwell's daytime number in item 106. |

---

## Session 20 November 2026

**What changed**
- Built: 65 and the veterans and prison items (VA #80); 85, 86 and 87 (VA #81); 62 (VA #47).
- Designed: Endpoints Contract 1.4 (VA #76); design note (VA #77); this backlog's first 20 November lines (VA #78).
- Also today: VA #69, #73, #74, #75 and #79.
- Built on the care leaver branch, in #82: C1 and 88. C1a done; C1b open, for the Managing Director; C1c a gap.
- Decided, not built: 89 and 90.
- The paper "Care leavers living in a different area" (https://claude.ai/artifact/2TEeYnWDCYHF8HQTsf56B2) is the record of the reasoning for the out-of-area decision and C1b.

**Decided (Managing Director, 20 November 2026)**
- Decisions that live in the build (code, tests, PR bodies) need no separate governance write-up. A governance document is aligned only where its existing text now contradicts the build.
- The backlogs are updated as part of close-out.
- The "Back on track" Doc is retired. Progress goes into the backlogs and the national plan only.
- Ethnicity (86, 90): the lawful basis is recorded in the Data Minimisation and Lawful Basis Note, and the design note is aligned to the 9 November rule.

**Committed and where.** All pushed, nothing on main. The PRs stack: #82 on #81 on #80 on #79 on #73 on #69, against staging. This backlog's newest copy is on #78's branch.

**Uncommitted, and why.** Nothing in the VA: C1 and 88 are pushed on `feat/care-leavers-safety-local-2026-11-20` (head `f5e2647`), in #82. Mara's comments on the website pages draft are in the scratchpad (`mara/`), in no repository.

**Next session picks up first**
1. C1 and 88: #82, for James. Close VA #46 as carried. The 16 and 17 routing is for James's safeguarding review on #82. C1b is open, for the Managing Director; C1c is a gap.
2. Governance alignment where the text contradicts the build: the design note's ethnicity row (86); the Endpoints Contract's care leaver sections (C1).
3. James's Sunday review: VA #47 and #79 to #82, with the pipeline PRs in `PIPELINE_BACKLOG.md`.

## Session 22 November 2026

**What changed**
- James's review of the design note on VA #50 answered: a reply, and an inline reply on each of its five threads. VA #83 carries it into the note, on #77: council housing team as a fixed contact (88); both age routes where age is not known (88); the #63 ethnicity wording (86); trans and non-binary answers exclude nothing; declined answers and where restrictions come from follow the contract. Section 16 records the review.
- VA #84: Service Matching Contract 3.2, on #61. Questions by parent nationally, ordering by fit, and the organisation already supporting left out silently, as in the note (8 November). For trustees with the ratification.
- VA #81: commented that the declined-answer rule waits for the WMCA record of restrictions (86).

**Decided (Managing Director, 22 November 2026)**
- For the note against the contract, the dated sources decide: the note stands on ordering, when a question is asked and the organisation already supporting; the contract on declined answers and where restrictions come from.
- The WMCA record of restrictions is written properly, not worked around, with the Managing Director as the named person (pipeline backlog item 23).
- The named-community ethnicity rule was dropped (9 November) because recording each community was too much work; the lift itself is to be explored with James.
- James puts the new VA on the site at the switch.

**Committed and where.** All pushed, nothing on main: VA #83 (`50ef7d3`), VA #84 (`961b1b9`). This entry is on #78's branch.

**Uncommitted, and why.** Nothing in the VA.

**Next session picks up first**
1. The record of restrictions (pipeline item 23), then #81's declined-answer rule from it.
2. Build 88's two 22 November additions with James's safeguarding review.
3. James's reviews: VA #83 and #84.

## Session 23 November 2026

**What changed**
- VA #89, on #84's branch: Service Matching Contract gates A and B. "Adults" means 18 and over; a women's or men's service is for that gender only, whether or not it says "only". For trustees with the contract amendments.
- VA #90, on #83's branch: the design note names "adults" (18 and over) among restrictions stated in terms.
- VA #91, on #82's branch: the Glebe Centre removed as Walsall's housing navigator (it closes at the end of November); 783/783 tests.
- VA #92, on #82's branch: the record of restrictions in the matcher (91), switched off. Item 92 added; items 86 and 89 updated.

**Decided (Managing Director, 23 November 2026).** In the pipeline decisions log on #255 (60 to 73), each in his words: adults are 18 and over; a women's group is women only; the Glebe Centre out of the endpoints; the group mappings in item 91; ages held as branches; the listing link left to James with no recommendation.

**Committed and where.** All pushed, nothing on main: VA #89 (`bb7ca16`), VA #90 (`cd0dae3`), VA #91 (`158e44a`), VA #92 (`387600f`). This entry is on #78's branch.

**Uncommitted, and why.** Nothing in the VA.

**Not yet done.** The governance decisions log does not yet record VA #89 (a Tier 3 contract change).

**Next session picks up first**
1. James's reviews of VA #89 to #92, and the listing link on VA #92.
2. The dogs question (89).
3. Sex work listings on the sexual violence route (92).

---

## Session 26 November 2026

**What changed**
- Design paper v2.0 (VA #94): consolidated design record, with A.4 (the decisions of 26 November), D.2 and H13. A review guide for James posted on #94.
- Safety disclosure check built (item 93), VA #95; its design note on #72 records the 26 November decisions.
- The noticing question: Feeling unsafe first and multi-select (item 96); "I'm not sure where to start" built (item 95). All on #73, carried up the build line.
- C1c built on #82; C1b closed.
- #93 and #57 moved onto #95, their clashes with the build line resolved; #69 and #73 marked ready; `blocks-30-nov` and `safeguarding` labels on everything Monday needs.

**Decided (Managing Director, 26 November 2026).** Recorded in the design paper (A.4, D.2, D.6, D.7, H1 to H13), the safety disclosure check note on #72, and the commit messages. Design decisions, so not added to the pipeline decisions log on #255, which records the WMCA rebuild's data decisions.

**Committed and where.** All pushed, nothing on main or staging. Heads: #73 `a2b2a64`, #79 `5a91e46`, #80 `3848981`, #81 `ecf5945`, #82 `da0d73d`, #95 `f3e0365`, #93 `f2c7b72`, #57 `702500e`, #94 `9f7e19c`, #72 `d4f3ba3`. This entry is on #78's branch.

**Uncommitted, and why.** Nothing. The children restoration (item 97) is pushed for safekeeping to `feat/children-restore-2026-11-26` (`332aa57`), with #93's new head merged in and no pull request; it goes to James with #93.

**Not yet done.** #91 and #92 do not carry today's changes (they pick them up when rebased after #82 merges).

**Next session picks up first**
1. James's answer to the review guide on #94: which deployment the trial uses, and the live service data setting.
2. Leave the build branches alone until James replies, unless he asks for a change or something is unsafe.
3. The H13 decisions (item 94), and H10, the local contact line, in the week of 30 November.

## Session 26 November 2026 (evening)

**What changed**
- #85 (Claude model configuration) merged to staging, `c5b8661`.
- #69: James's two amends. The BBC Weather prefetch sends no referrer; SurvivorsUK is "for men, boys, trans and non-binary people", with no age, and its text and WhatsApp line, 0786 003 1252, every day 12pm to 8pm. Both threads answered. The push cleared his approval, so #69 waits for him to approve again.
- #73: James's review. "Feeling unsafe" answers on its own at the noticing question and at "not sure where to start". The in-person line is James's wording: "I can't show you drop-ins yet. Choosing what's closest from these will help me find the right support." After the in-person route the first question leaves out "not sure where to start", so no one goes round in a circle. Both threads answered.

**Decided (Managing Director, 26 November 2026).** The three #73 changes above; of James's two ways out of the loop, leaving the option off the second time, for now. Ending the route on the council's housing team or the national lines is for after the trial.

**Committed and where.** #69 `1286491`. #73 `b04e557`, carried up: #79 `fc1eb7b`, #80 `63f1a4b`, #81 `536a134`, #82 `f90cc3a`, #95 `f0f9232` (with #95's count test updated to four answers on their own), #93 `8ebcbbb`, #57 `6c7a2d9`. Every branch type-checks and its tests pass.

**Not yet done.** #91 and #92 as before. The children restoration branch (`feat/children-restore-2026-11-26`) now has #93's head `8ebcbbb` merged in, at `fdcc3a2`, all tests passing.

**Next session picks up first**
1. James's approval of #69, then its merge; #73 then points at staging.
2. James's approval of #73.
3. Ending the in-person route on something concrete, after the trial.

## Session 30 November 2026

**What changed**
- Safety route, worked as a to-do list. H13 "Help with staying safe" link built (#100, into #95). Disclosure check stack retargeted to staging. Quick exits aligned between the VA and the website, with the VA's open and close signal (#101; website fork #1). National lines shared between the Safety route and the crisis question's general exits, under the helpline's own name (#93). Items 88 and 92 built (#104). Children restoration given its pull request (#105).
- Safeguarding Contract 3.4 (#97), Housing Pathway Endpoints 1.5 (#99) and the code comments (#98) aligned and independently reviewed. Register rows on pipeline #263 updated.
- One order on every domestic abuse screen, and two widget display fixes, on #105 (item 97).

**Decided (Managing Director, 30 November 2026).** Option A for item 100 (the contract describes what the exits do). Everyone on the domestic abuse route is asked about children; #93's skip is superseded. One order on every domestic abuse screen, 999 first on every one, with the gendered exits' closing 999 line kept last. Housing Options on "show me help now".

**Committed and where.** VA: #105 `214dd7f`; #97 `5168d37`; #103 `0396d3e` (another session's alignment PR, design paper); #104 `aa89b64`; #100 `40264a7`; #101 `55c2d5a`; #98 `951286f`; #99 `7129e48`; #93 `ea1c9f4`; this backlog `fd1e0fc` and this entry. Website fork #1 `6548f49`. Pipeline: progress record #192 `3576d9e`; register #263 `00cdafe`. Nothing uncommitted. None of it is on staging or main.

**Not yet done.**
- The sexual violence exits have not had the order work the domestic abuse exits had.
- #57's VoiceOver check on a device, as answered on James's thread.

**Next session picks up first**
1. James's review and merge of the Safety batch: #95, #93, #100, #104, #105, #57. #57 and #105 both change `ChatWidget.tsx`; they merge without conflict.
2. Switch the Safety route on and test it on staging before 7 December: the four domestic abuse screens in the one order, helpline cards, the cap of five shared by sex work and sexual violence results, the VA open and close signal, and the link's position on a phone.
3. James's placement of the assistant on the website (fork #1).
