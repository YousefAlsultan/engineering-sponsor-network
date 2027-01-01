# Sponsor Manager and Sponsor Monitor

This replaces Sponsor Intelligence research. Sponsor Manager is the founder's private directory editor at `/admin/sponsor-manager`. Sponsor Monitor checks **existing published** official sources. It does not discover companies, run broad Tavily searches, use AI, or publish changes without review. The former research tables remain in D1 as an archive.

## Daily use

- **All Sponsors:** search, filter, edit, duplicate as a draft, publish, unpublish, archive, restore, or move a listing to recoverable trash. Company records can be shared by several programs. Published factual changes require new evidence.
- **Add Sponsor:** enter company and program facts. Unknown facts remain unknown. Record source category, official URL, supporting excerpt, and the reason for manual verification. A draft is never public until published.
- **Bulk Import:** preview CSV or JSON rows, correct errors, then import as drafts. Existing listing conflicts are staged for review, never silently overwritten. Export is available in both formats. Review each draft before publishing.
- **Sponsor Monitor:** shows the anchored 14-day schedule, source-check attempts, and summaries. Manual runs do not move the scheduled date. The monitor checks official URLs directly and uses Tavily Extract only for eligible sources it cannot read directly.
- **Pending Updates:** inspect the old and proposed facts with source evidence, then accept, reject, or edit and approve. An accepted proposal updates the public directory immediately. Source failures are recorded without claiming a program closed.
- **Settings:** pause monitoring, adjust its credit cap (at most 1,000 per month), and inspect email delivery. Uncertain email delivery requires manual reconciliation before retry.

## Operations and safety

The Worker `sponsierra-sve-preview` now serves the directory API and runs the monitor every five minutes to check whether the next 14-day cycle is due. It uses D1 `sponsierra-sve-preview` and existing R2 `sponsierra-media-v2`. The account Worker `sponsierra-app` serves the public site, authentication, and founder authorization. The old research configuration remains disabled. No new paid service is required. An internal monitor cap of 100 Tavily credits per month and global cap of 1,000 prevent excess searches; direct official-source checks consume no Tavily credits. Provider and Cloudflare usage must still be watched because free allowances may change.

Source checks are bounded, leased, retried, and idempotent. The monitor never replaces an approved fact without a pending update. A source returning HTTP 200 alone does not establish an open program. PDF/oversized sources may use Tavily Extract if credits remain. Private notes and direct-confirmation documents are not returned by the public API. Founder permissions are checked server side.

## Database migration and rollback

Migration `auth-worker/sve-migrations/0012_directory_monitor.sql` is additive and version controlled. It preserves all original company and opportunity IDs, publication states, auth records, images, and research history. It saves original listing snapshots in `directory_original_listings`, archives untouched candidates in `directory_retired_candidates`, and creates monitor and review tables. Before deployment, a full D1 SQL export and Git bundle were saved under the ignored `.local` directory and a D1 Time Travel bookmark was recorded. Keep these outside the public repository.

To pause automation, remove the `*/5 * * * *` schedule from `sponsierra-sve-preview` and set `directory_monitor_config.enabled=0`. Preserve the D1 tables and R2 objects. For a code rollback, deploy the previous Worker versions; the additive schema can remain. Before restoring data, export the current D1 state and reconcile founder edits made since the bookmark. A full old backup restore without reconciliation could erase newer edits.

## Verification

Run the root and Worker test suites, type checks, production build, and a private end-to-end test before release. Test public and founder-only routes, source-change review, Accept/Reject/Edit, R2 logo lifecycle, import conflict staging, 14-day scheduling, retries, credit limits, email deduplication, and mobile/desktop layouts. A queued email and Worker acceptance are not proof of inbox delivery.
