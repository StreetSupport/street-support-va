# Partner problem reporter for the Virtual Assistant: proposal

**Draft, 6 December 2026. Parked until after launch.** Managing Director, worked through with Claude on 6 December 2026, with two outside reviews of the design and two code reviews. Not built. This records the thinking, so the work can start from here.

## 1. The idea

The Virtual Assistant gets two ways to report a problem, for two different groups.

| | Public reporter | Partner reporter (this proposal) |
|---|---|---|
| Who | Anyone using the VA | Organisations and partners with a Street Support Admin login |
| Status | Built, VA #132 (option A), for launch | Proposed, after launch |
| What they can say | Choose what went wrong from a fixed list; tick to attach a fixed set of answers | Describe the problem, name the listing, attach technical detail, get a reply |
| Free text, contact details | None | Yes: a description, and their account email for the reply |
| AI | None | Claude helps sort reports and drafts issues |
| Governing context | VA Analytics Contract, Safeguarding Policy | A partner tool that lives in the VA's code. Not VA conversation data. |

The partner reporter is specific to the VA. It is not the admin's existing "Report a bug" reporter, which stays as it is and is only open to super admins, city admins and volunteer admins (`src/lib/bugReporterAccess.ts` in the admin).

## 2. Why two routes

The public reporter is deliberately narrow (Managing Director, 6 December 2026):

- **VA Analytics Contract v2.0.** Its exclusions cover the whole VA: no free text outside the post-session feedback exception, and no contact details. A public reporter with a description box or an email field would break both.
- **Safeguarding Policy v2.2.** Section 4 says the VA keeps no safeguarding disclosures. A description box in the VA could carry one, which would then sit in an inbox for six months.
- **Our role.** We make support visible and do not provide support ourselves. The public reporter is for problems with the assistant, not anyone's own situation, and says so. This is proportionate under the Charity Commission's guidance, which ties a charity's safeguarding duties to what it does and who it works with. Concerns that still reach us are handled under Safeguarding Policy section 5, as they would be by email.

That leaves partners, who need to explain problems properly (a wrong listing, a confusing route, a result that doesn't fit), without a good way to do it. Their relationship with us is already an administrative one through the CMS, so a signed-in route can carry more.

## 3. How it would work

It reuses the sign-in handoff the admin already uses for its own reporter (admin PR #180, `src/app/api/bug-report/handoff/route.ts`, `BUG_REPORTER_URL`).

1. **The link.** A "Report a problem with the assistant" link, shown in the admin to signed-in users, and possibly on a partner page. It points to a new admin endpoint, for example `/api/va-report/handoff`.
2. **Sign-in.** If the person isn't signed in, the admin's normal login appears first (NextAuth with Auth0).
3. **Handoff.** The admin checks the person's role, then signs a short-lived token (HS256, 10 minutes, as #180 does) carrying their user id, name, email and organisation. It redirects to the VA's partner page, for example `/report/partner?t=...`.
4. **The VA.** The VA checks the token's signature, issuer, audience and expiry, then sets a short session cookie. It never trusts anything in the link without checking it.
5. **The form.** Type of problem, the listing or organisation affected, a description, and optionally a page link. The reply goes to their account email, so there is no email field.
6. **Handling.** Claude sorts the report and drafts an issue. The reviewer gets an email with the description, Claude's draft and a pre-filled "Create issue" link. Nothing goes into GitHub until a person submits it. This is option Y from the public reporter's design, which was built and then set aside for the public route (commit `dd375f9` in VA #132's history). Whether partner reports could go straight to an issue is decided when this is picked up (open question 3).
7. **Storage.** The same private reports repository as the public reporter, with its own label. The same six-month deletion.

The partner route never receives VA conversation answers. It is a separate form, not a different view of a conversation.

## 4. Who builds what

| Piece | Size | Where | Notes |
|---|---|---|---|
| Admin handoff endpoint and link | About 60 lines, copied from #180 | Admin repo | Needs a session with the admin repo attached. The fork (`camlambert2000/streetsupport-platform-admin`) and the upstream share a name, so they can't be attached to the same session. |
| Roles | One line | Admin repo | Let organisation admins in. The existing reporter shuts them out. |
| Token check, partner page, form, endpoint | A few hours | VA repo | Most of the handling already exists in commit `dd375f9`: Claude's draft, the scrub, the email, the "Create issue" link and their tests. |
| Shared secret | Setting only | Both Vercel projects | Whoever holds Vercel access |
| Test on staging | An hour | Both | Sign in through the CMS and land in the VA |
| Policy lines | A few lines | Data Protection Policy, Privacy Policy | Section 6 below |

The code is small. The cost is coordination: two repos, a shared secret and James's review of both sides. That is why it waits until after launch.

## 5. Safeguarding and data protection

- **Not for concerns about individuals.** The form says it is for problems with the assistant and listings, and points to the usual route for concerns about a person. Partners can still write about an individual. Section 5 of the Safeguarding Policy covers that, as it covers email. Login is a control, not an exemption.
- **Claude's role.** Claude sorts reports and drafts issues. It never decides whether a report is about safety, holds one back or sends one elsewhere. A person reads every report (the AI boundaries, as in the public reporter's design reviews).
- **Personal data.** A partner's name, email and organisation come from their CMS account. The description may hold more than it should, so it is scrubbed (contact details, postcodes) before it goes to Claude. The reviewer decides what goes into GitHub.
- **Retention.** Six months, in the repository and the inbox, as for the public reporter.

## 6. Governance

- **VA Analytics Contract.** The partner route is outside it, provided it takes no conversation data. State this in the proposal's build PR and in Data Protection Policy 3.6. If the board ratifies the contract with wording that covers every form in the VA's code, revisit this.
- **Data Protection Policy and Privacy Policy.** Add a line on the partner reporter: who can use it, what it holds, Claude's role, retention, and that it is separate from the public VA.
- **Who decides.** Building it is the Managing Director's call, with James's technical review of both repos. Check against the tiers whether anything here needs the board. Free text from signed-in partners shouldn't, if it fits the CMS's existing purpose.

## 7. Failure modes and edge cases

| Risk | What happens | Control |
|---|---|---|
| Token stolen or replayed | Someone files reports as a partner | 10-minute expiry; checked issuer and audience; short session cookie; the token is only used once to set the cookie |
| Shared secret leaks | Anyone can mint tokens | Kept only in Vercel settings, never in code; rotate if exposed |
| A partner writes about a person | Personal data, or a concern, in a report | Form wording; scrub before Claude; a person reads every report; section 5 for concerns |
| Claude misreads or is told to misbehave by the text | A wrong or odd draft | The draft is only a suggestion; nothing reaches GitHub without the reviewer |
| Claude is down | No draft | The email still goes, without one |
| Partner has no CMS login | Can't use the route | admin@streetsupport.net, as now |
| Report text copied into the public VA repo | Partner data made public | Issue template warning; reports stay in the private repository |
| Reviewer's workload grows | Reports pile up | Review the cost after a month, as agreed for the public reporter |
| Partner page linked to the public | The public reach a signed-in route | Without a valid token the page shows only a sign-in link |

## 8. Open questions for when it is picked up

1. Which roles: organisation admins only, or also city admins, volunteer admins and others?
2. Where the link sits: the admin only, or also a partner page on the website?
3. Option Y (the reviewer submits every issue) or straight to an issue for partner reports?
4. Whether to attach a screenshot, and if so how it is stored and deleted.
5. Whether partners get a reference number or a status update.

## 9. Related

- VA #132: the public reporter (option A), its PR description and release checks.
- VA backlog item 82: the public reporter.
- Pipeline #253: Data Protection Policy and Privacy Policy v4 drafts.
- Admin PR #180: the sign-in handoff this reuses.
- Claude Use and Issue Reporting Note v1.0 (VA #68): describes an earlier version of this route, VA issue reports through the website form with a "Virtual assistant" content type. Whether the Note is still needed is open (Managing Director, 6 December 2026). If it stays, this proposal and the Note need reconciling before the build.
- `ops/va-reports/README.md` in the VA repo: the reports repository and six-month deletion.
