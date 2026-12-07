# Autonomous Sponsor Intelligence — December 6, 2026

## Founder workflow

Open `/admin/sponsor-intelligence` and sign in with the existing founder account.
The normal interface contains one queue of completed research reports. New
sponsorships and material listing changes use the same **Accept / Reject** actions.
Reports include eligibility, benefits, support categories, availability,
application instructions and portal when documented, evidence excerpts and links,
confidence rationale, and the system's recommendation. Unknown deadlines and
restrictions are explicitly identified as unknown. Historical sponsorship never
implies an open application.

No separate identity approval, raw JSON editor, manual research form, job queue,
or batch-processing button appears in the routine workflow. Optional automation
settings, cycle summaries and operational alerts are under Advanced settings.
The normal API response omits raw evidence tables, audit tables and technical jobs;
authorized technical inspection remains available with `?advanced=1`.

## Actual backend changes

- Discovery creates follow-up verification jobs in its own run automatically.
- University sponsor sections produce bounded internal company leads. A linked
  company is not verified merely because a university linked to it.
- Company identity can be established from the company's fetched page and its
  expected identity or a matching site-name/domain. Search snippets do not approve
  identity. Unsupported identity stays unresolved.
- Incomplete assessments trigger targeted official-domain searches, rotating
  eligibility, benefits/application requirements and current availability queries.
- Prior fresh evidence is retained. Failed work and incomplete assessments enter
  persistent follow-up state with increasing delays, capped at fourteen days.
  Follow-up runs do not reset the regular discovery schedule.
- Reports require the existing mandatory verification checks **plus** documented
  eligibility, benefits/support types, public official sources, and instructions
  and an official portal for open applications. Uncertain duplicates stay internal.
- A report fingerprint fences stale Accept/Reject decisions. Existing publication,
  evidence and revision checks still run before a decision is applied.
- Material-change IDs are deterministic for the opportunity, revision and proposed
  facts; repeated checks cannot create another identical proposal after rejection.
- Existing listings remain stored when checks fail; applications are disabled.
  Newly discovered sponsors cannot publish automatically. Partner classifications
  still require documented explicit administrator approval.

This is conservative, deterministic extraction, not an LLM browsing agent. Sites
that block compliant requests, require authentication or publish ambiguous claims
can remain unresolved. The engine does not bypass robots directives or CAPTCHAs,
invent missing facts, collect sponsorship contacts or send inquiries.

## Scheduling and credit budget

The regular fourteen-day anchor was enabled at **December 6, 2026, 10:06 PM
America/New_York** (`2026-12-07T03:06:03.927Z`). The next regular slot is December
20 at 10:06 PM. A five-minute Cron Trigger processes one leased job per invocation;
it does not start a fresh discovery cycle every five minutes. Catch-up, overlap
prevention and interrupted-job recovery remain in place. The stored due slot
advances after the scheduled cycle completes, rather than hiding incomplete work.

The monthly local hard cap is 1,000 credits. Discovery has a 300-credit maximum;
the remaining allowance is reserved for verification. Up to 150 rotating discovery
queries are queued per cycle; research follow-ups use the verification allocation.
Provider usage is reconciled at most hourly and includes usage outside this engine.
Local reservations never refund ambiguous requests. Account-wide usage can reduce
the usable allowance further. Searches stop at the conservative free limit.

Only explicit one-credit basic searches are used. Unexpected provider cost, paid
usage, a different plan or a failed usage reconciliation prevents additional
searches. No paid plan, credit purchase or paid-overage setting was enabled.
Direct source checks do not spend Tavily credits. The original 75/90/100 percent
warnings and verification priority are preserved.

**The engine can use up to the full allowance for useful research; exact spending
of 1,000 credits is not promised.** Missing work, duplicate queries, source access
restrictions, conservative reservations and the verification reserve can leave
credits unused. Quota-filling searches are not generated.

Official policies checked during implementation:
- https://docs.tavily.com/documentation/api-credits — Researcher free allowance and
  one-credit basic searches.
- https://developers.cloudflare.com/workers/platform/limits/ — free CPU,
  subrequest and request limits. Bounded batches are essential; capacity is finite.

## Deployment and resources

`sponsierra-app` serves both the live website and existing Sites proxy. Its new
`SVE_ENGINE` service binding forwards sponsorship API requests to
`sponsierra-sve-preview`. That existing Worker name is retained; it now supplies
the live Sponsor Intelligence service. Treat changes to it as production changes.

The research store remains the existing isolated D1 database
`sponsierra-sve-preview` (`7e7983b4-fc05-40bf-8ab6-b0ba449a1ec9`). No account data
was moved into it. The authentication D1, media R2, email bindings, secret bindings,
domain ownership and hourly media-cleanup schedule are unchanged. No Supabase,
Notion or Clerk runtime dependencies were introduced.

Migration `0004_autonomous_budget.sql` adds provider-usage reconciliation,
autonomous research follow-up state and scheduler heartbeat tables. It is additive.
Tavily credentials remain exclusively in the existing Worker secret binding.
No credentials, private accounts or local backup are committed to GitHub.

## Verification evidence and limitations

- Existing root suite: 15 passed, including photo lifecycle and public data guards.
- Full Worker regression run: 28 passed, including account registration, optional
  MFA, sessions, recovery, account isolation and the then-current 20 SVE tests.
- Further targeted tests cover the compact founder response and the complete
  automated discovery → research → report → founder acceptance → publication path.
- The expanded 22-test SVE suite subsequently passed in one run. An additional
  targeted test passed for repeated checks generating one stable proposal.
- Both TypeScript checks and the production static build passed (45 pages).
- Both Worker deployment bundles compiled successfully.
- Desktop and 390px mobile browser QA used disposable local data. Only Accept and
  Reject were present on report cards; acceptance removed the report and published
  the local test record. No synthetic company was added to production.
- Deployed website and ChatGPT proxy return the new dashboard JavaScript, including
  the official application portal link. Public API returns the original 27 listings;
  anonymous admin requests return 401. Account service readiness remained true.
- Real Cron execution was observed: scheduled run
  `68143659-3c11-430e-a25a-b66aa89e40e6` started at `2026-12-07T03:20:57.217Z`.
  The heartbeat completed at `03:41:06.145Z`, with actual verification jobs and
  search reservations recorded. This was not merely a saved Cron configuration.
- At that checkpoint the cycle had 185 jobs: 1 done, 2 failed and 182 queued.
  Failed evidence checks are retained and applications remain disabled.
- The conservative monthly ledger was 10 / 1,000. Last provider reconciliation
  reported 4 used on Researcher, with no pay-as-you-go usage; subsequent local
  reservations account for further searches and possible provider reporting lag.
- Verified published companies remain **0 / 100**. Existing 27 public listings are
  preserved, not retroactively called verified. The initial live cycle remains in
  progress; no claim is made that every source passed or that beta inventory is met.
- A real founder-session acceptance on production was not performed. Server-side
  approval and browser interaction were exercised with disposable local fixtures.

Additional software charges activated: **$0**. The engine is sized for free-tier
use but does not guarantee the entire account will remain free at arbitrary traffic
or database growth. Existing email recipient restrictions were not changed.

## Founder email notifications (subsequently authorized)

The founder explicitly requested biweekly email notifications after approving
the autonomous dashboard. This overrides the earlier dashboard-only notification
preference for the founder's own report-review notices; reports themselves remain
in the protected dashboard. No outreach or other-recipient notifications were added.

`0005_report_email.sql` adds a separate fourteen-day notification schedule and
deduplicated delivery outbox. The first slot is `2026-12-21T03:06:03.927Z`
(December 20, 2026, 10:06 PM Eastern). Existing five-minute Cron execution checks
this schedule; no laptop-based reminder or additional Cron Trigger is required.
No new completed reports means no email. Previously notified unchanged report
facts are not repeatedly announced. Schedule slots advance by true 14-day intervals.

The existing Cloudflare Email Sending service sends from `no-reply@sponsierra.com`.
The destination is held in the `REPORT_RECIPIENT` Worker secret; the deployed
`REPORT_EMAIL` binding restricts both sender and destination. The private email
address is not included in GitHub. The deployment preserves all existing secrets.
No paid plan, DNS change, new provider or API search credit is required.

Notification claiming is atomic. The schedule advances before the send, so an
ambiguous provider result cannot spam the founder every five minutes. Delivery
failure creates an internal warning and retains the report in the dashboard;
the same uncertain slot is not automatically resent. A setup confirmation was
accepted and queued by Cloudflare. Provider acceptance is not proof of inbox
placement. Automated tests cover concurrent ticks, empty periods and report
deduplication. Disable email by setting `sve_report_email_schedule.enabled=0`;
removing the email binding also stops sends without deleting reports.

## Rollback

1. Pause automation in Advanced settings, or remove the SVE Worker's Cron Trigger.
2. Roll `sponsierra-app` back to pre-change Cloudflare version
   `f7736ea1-6f34-465c-86d2-1f920903b7f1`. This restores its earlier assets and
   removes the new service forwarding. Keep account/email/media secrets intact.
3. Pause the separate SVE Worker as well; rolling back the website alone does not
   stop its schedule.
4. Source baseline is Git commit `1114d82`; the feature branch preserves subsequent
   changes. Revert later commits rather than overwriting unrelated work.
5. The private pre-change research snapshot is in ignored local file
   `.local/sve-before-autonomous-2026-12-06.json`. Use D1 Time Travel or a reviewed
   restore if research state must be recovered. This snapshot contains no auth DB.
6. Leave additive research tables in place during code rollback. Do not delete
   services, accounts, evidence history or media to roll back this feature.
