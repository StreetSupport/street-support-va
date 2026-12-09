# VA problem reports: the private repository

The VA's problem reporter (`components/ReportProblem.tsx`, `lib/report`) puts
issues in a private repository that holds nothing but VA reports. This folder
holds what that repository needs. The VA repository itself is public, so
reports never go here.

## Setting up the repository (technical lead)

1. Create a private repository for VA reports only.
2. Create the labels `va-report`, `va-report:listing`, `va-report:fit`,
   `va-report:broken` and `va-report:other`. They are for sorting only: the
   delete job does not depend on them.
3. Add no workflows apart from `delete-old-reports.yml` from this folder, copied
   to `.github/workflows/`. In particular, no coding agent or "investigate bug"
   workflow: reports come from the public.
4. Create a GitHub account used only for reports, with access to this
   repository only. From it, create a fine-grained token for this repository
   only, with Issues: read and write. A token acts as whoever made it, so the
   issues show this account as author, and reports keep going in when staff
   change. Issues: read and write also lets it read, edit and close every issue
   here, so the account does nothing else. Set the token on the VA's Vercel
   project as `REPORT_GITHUB_TOKEN`, with `REPORT_GITHUB_REPO` set to
   `owner/name`. Note when the token expires, and renew it before then.
   (A GitHub App would avoid a person's account, but needs a code change.)
5. Create a token with the admin rights the delete job needs, and add it to this
   repository's Actions secrets as `REPORTS_ADMIN_TOKEN`.
6. Limit access to the people who review reports.
7. On the VA's Vercel project, add a Firewall rate-limit rule for
   `/api/report` (for example, a few requests a minute from one IP address).
   Anyone can post to it, and each report is an email and an issue. The route
   itself turns away anything over 4 KB before reading it.

## Checks before release

- Run the delete workflow by hand with `dry_run` on, then with `days` set to 0
  and `dry_run` off against a test issue, and confirm the issue is gone, not
  closed. (A test issue can't be six months old, so the default of 183 days
  would delete nothing.)
- Confirm the Vercel rate limit on `/api/report` is on.
- Confirm which permission the delete token needs, and that it has no more.
- Confirm nobody watching the repository gets issue emails they don't need:
  GitHub emails issue bodies to watchers, and deleting an issue does not recall
  those emails.

## What an issue holds

The type, any answers the person chose to attach (a value-checked allow-list
of predefined options, `lib/report/attachableAnswers.ts`), the VA version and
the date. The reporter takes no free text and no contact details. Never copy
anything from an issue into a public pull request.

## Retention

Six months, then deleted (Managing Director, 6 December 2026). The emails the
reporter sends to the reviewer are covered by a mailbox rule, set up
separately.
