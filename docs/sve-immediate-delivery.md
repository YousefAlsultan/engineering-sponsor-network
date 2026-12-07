# Immediate report delivery — December 7, 2026

## Result

Qualified individual reports are persisted to D1 as soon as their assessment
commits, independently of the run's completion or fourteen-day discovery date.
The founder dashboard polls every five seconds while visible and refreshes when
the tab becomes visible again. Reports remain stored until Accept or Reject.
If evidence later becomes stale or a recheck fails, the report stays visible;
Accept is blocked pending automatic reverification, while Reject remains available.
Acceptance still checks fresh, complete evidence on the server. No new sponsor is
automatically published.

## Durable delivery

Migration `0006_immediate_reports.sql` adds completed report snapshots, a capture
recovery queue, notification batches/items, a rolling five-minute grouping window,
backfill state and a delivery heartbeat. It is additive and does not alter account,
media, existing sponsor, verification-job or verification-run tables.

The assessment transaction records the capture intent alongside its result. A
failed capture is retried from the persisted queue with backoff. Initial backfill
captures already qualified, undelivered reports without restarting any research.
The normal founder API reads retained snapshots instead of repeatedly reconstructing
the entire evidence inventory on every five-second refresh.

New report notifications use the existing Cloudflare Email Sending binding and
configured founder recipient secret. They include company, support types, a short
research summary and the protected dashboard link. HTML content is escaped.
Five-minute windows start with the first new report, rather than wall-clock bucket
boundaries. Atomic window selection groups concurrent completions consistently.
Stable fact fingerprints prevent duplicate notices on unchanged reverification;
the previous biweekly notification ledger is also honored.

Batch claims use conditional D1 updates and leases. Explicit temporary provider
rejections retry with bounded exponential backoff. An interrupted or ambiguous
send is quarantined as `uncertain`, retaining its payload, items and dashboard
alert. It is not blindly resent: the sending API does not provide an established
idempotency guarantee, so claiming exactly-once external delivery across all
possible transport failures would be inaccurate. Reconcile such a batch against
the provider before retrying. No ambiguous send occurred in the live test.

Decided, superseded-content and no-longer-verifiable candidates are excluded from
notification sends. Accepted/rejected snapshots are retained as decision history.

## Schedules and infrastructure

- The existing research trigger `*/5 * * * *` remains in place, with its original
  Cloudflare creation timestamp `2026-12-07T03:06:05.239015Z` unchanged.
- A separate `* * * * *` trigger checks delivery. Its handler does not process
  research jobs or start runs. Cron propagation may take up to fifteen minutes.
- The fourteen-day research slot and existing active run are preserved. The run
  at rollout was `68143659-3c11-430e-a25a-b66aa89e40e6`, started
  `2026-12-07T03:20:57.217Z`.
- The separate operational-summary schedule remains
  `2026-12-21T03:06:03.927Z` (December 20, 10:06 PM Eastern), then every fourteen
  days. It is no longer a gate for individual report notifications.
- Account D1, media R2, authentication, domain ownership, DNS, Tavily key and credit
  budget remain unchanged. No paid plans, subscriptions or providers were added.
- Additional scheduler load is 1,440 lightweight invocations/day. This stays within
  the existing free request allowance at the current scale, but it is not an
  unlimited-traffic cost guarantee. Existing source/API/email quotas still apply.

## Actual validation

- Production static build passed: 45 pages. Root tests: 15 passed.
- Full Worker regression checkpoint: 35 passed, including auth, optional MFA,
  sessions, recovery, isolation and then-current SVE tests.
- Expanded SVE suite: 29 passed, including capture-failure recovery, immediate
  report persistence during a running cycle, grouping, concurrent delivery,
  duplicate suppression, temporary rejection retry, interrupted-send quarantine,
  retained stale reports, blocked stale acceptance, backfill, separate operational
  summaries, and decision-before-send suppression.
- An additional targeted test passed for a rolling window spanning a wall-clock
  five-minute boundary; those completions remain in one batch.
- Both TypeScript checks and both deployment bundles passed.
- Live integration used an isolated Cloudflare D1 and temporary private Worker,
  with clearly labeled synthetic `TEST Alpha` and `TEST Beta` research sources.
  No test company was placed in the production database or public directory.
- Processing the first job produced one Ready for Review report while that test
  run was still `running`, with zero public records. The real browser displayed it.
- After the second job, the dashboard automatically changed from one to two
  reports without clicking Refresh. Both reports were grouped into one real email
  through the same notification implementation and Cloudflare sending binding.
  The email flush used the isolated harness's controlled clock.
- Gmail receipt was verified in the configured founder's inbox. The message
  contained both test company names, `manufacturing, software`, the research
  summaries and the dashboard link. Subject:
  `[TEST - isolated workflow] SponSierra: 2 completed research reports ready for review`.
- Repeating the delivery invocation left the same single sent batch, one attempt
  and one provider message ID. No second email was produced.
- Browser Accept published one fixture only in the isolated directory; browser
  Reject left the other unpublished. Final test state: accepted=1, rejected=1,
  Ready for Review=0, published=1, sent batches=1.
- Production and ChatGPT proxy served the updated five-second-refresh/retention
  interface, returned the original 27 public records and blocked anonymous admin
  API requests with 401.
- Production backfill completed automatically. The delivery heartbeat recorded a
  successful check at `2026-12-07T21:46:04.421Z`. The original research run ID,
  start time, research slot and operational-summary slot were unchanged.
- Independent minute-trigger execution was subsequently verified at
  `2026-12-07T21:51:38.726Z`, after the research tick had finished at
  `21:51:08.775Z`. Thus minute delivery execution, not just its saved configuration,
  was observed on production.
- Temporary QA Worker and fixture-only D1 were removed after receipts were saved.
  Original services, accounts and production records were not deleted.

There were **no genuine production reports meeting every verification requirement**
at the checkpoint. Consequently no genuine sponsor notification was claimed.
The isolated delivered test validates the delivery machinery, not sponsor facts
or progress toward 100 verified companies. Incomplete real research remains internal.

## Rollback and evidence

The private rollout baseline and isolated receipts are saved in ignored local
files `.local/immediate-predeploy.json` and `.local/immediate-qa-final.json`.
Private connection tokens and recipient values are not in GitHub.

Pre-change Cloudflare versions:
- Website: `1a6432bf-3f29-4668-8cec-e959afa87e77`.
- Research Worker: `ff045a9d-43d9-49dd-8a62-33b316d661a4`.
- Git baseline: `8f80eb8`.

To roll back, restore the earlier Worker versions and restore only the original
five-minute research trigger. Remove the added minute trigger, since an older
handler would otherwise run research at the wrong cadence. Keep existing secrets,
account/media bindings, database records and additive delivery tables. Do not
restart or delete the current run. Removing `REPORT_EMAIL` suppresses mail while
leaving report persistence and research intact. No original service is deleted.
