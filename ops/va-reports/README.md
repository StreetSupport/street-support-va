# VA problem reports: the private repository

The VA's problem reporter (`components/ReportProblem.tsx`, `lib/report`) puts
issues in a private repository that holds nothing but VA reports. This folder
holds what that repository needs. The VA repository itself is public, so
reports never go here.

## Setting up the repository (technical lead)

1. Create a private repository for VA reports only.
2. Create the labels `va-report`, `va-report:listing`, `va-report:fit`,
   `va-report:broken` and `va-report:other`. They are for sorting only: the
   delete job does not depend on them. Labels from a "Create issue" link only
   apply if the reviewer has triage access or above.
3. Add no workflows apart from `delete-old-reports.yml` from this folder, copied
   to `.github/workflows/`. In particular, no coding agent or "investigate bug"
   workflow: reports come from the public.
4. Create a token that can only create issues in this repository (fine-grained,
   Issues: read and write, this repository only). Set it on the VA's Vercel
   project as `REPORT_GITHUB_TOKEN`, with `REPORT_GITHUB_REPO` set to
   `owner/name`.
5. Create a token with the admin rights the delete job needs, and add it to this
   repository's Actions secrets as `REPORTS_ADMIN_TOKEN`.
6. Limit access to the people who review reports, with triage access or above
   so the labels in "Create issue" links apply.

## Checks before release

- Run the delete workflow by hand with `dry_run` on, then off against a test
  issue whose date has been checked, and confirm the issue is gone, not closed.
- Confirm which permission the delete token needs, and that it has no more.
- Confirm nobody watching the repository gets issue emails they don't need:
  GitHub emails issue bodies to watchers, and deleting an issue does not recall
  those emails.

## What an issue holds

The type, any answers the person chose to attach (an allow-list of predefined
options, `lib/report/attachableAnswers.ts`), the VA version and the date. For
a report with a description, only what the reviewer submits through the
"Create issue" link. Never the person's email address. Never copy anything from
an issue into a public pull request.

## Retention

Six months, then deleted (Managing Director, 6 December 2026). The emails the
reporter sends to the reviewer are covered by a mailbox rule, set up
separately.
