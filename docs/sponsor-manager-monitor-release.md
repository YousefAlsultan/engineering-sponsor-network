# Sponsor directory restructuring: release record

Observed on 2027-01-01 UTC. This report distinguishes completed checks from outstanding live checks.

## Shipped

The research/discovery Worker schedules and configuration were disabled. The replacement Worker contains only Sponsor Manager, Sponsor Monitor, public directory, and logo APIs; the AI binding and research-mode binding were removed. The 14-day monitor is enabled with a five-minute due-time trigger. Its next anchored cycle is 2027-01-04 03:06:03 UTC. The monitor checks published official sources first and may use Tavily Extract for a source it cannot read directly. Its internal cap is 100 Tavily credits per month, beneath the existing global 1,000-credit limit. No paid plan was enabled.

The additive migration preserved 99 companies, 113 opportunities, and all 27 published listings. It archived 86 untouched research candidates from routine management without deleting them. Of the published listings, one had verified evidence and 26 were marked needs review; the restructuring does **not** falsely label them verified. Original listing snapshots, old research tables, account data, and media remain intact. The public API returns 27 records and the directory displays 25 per page.

Sponsor Manager supports structured company and opportunity editing, shared companies, taxonomy, evidence, versions, drafts, publication controls, recoverable deletion, and CSV/JSON preview and import. Sponsor Monitor provides a source-only schedule, attempts, pending changes, Accept/Reject/Edit approval, credit limits, and persistent email outbox. Public detail pages use seven consistent sections and only show confirmed information.

## Verification performed

- Worker tests: 75 passed, zero failed. Root tests: 15 passed, zero failed. Type checks and production build passed. Production dependency audit reported zero advisories.
- A private Cloudflare D1/R2 end-to-end run passed creation, upload, import, source-change proposal, queued/deduplicated mock email, Accept/Reject/Edit, immediate public update, archive, restore, and recoverable delete. Private resources and its one test R2 object were removed after testing.
- The previous 4.8 MB D1 SQL backup was restored into an isolated local database; the migration preserved all 113 snapshots and 27 published listings, archived 86 candidates, and had no foreign-key errors.
- On the deployed Worker address, 84 desktop/mobile route visits had no route, browser-script, layout-overflow, or internal-link failures. The live card grid was visually reviewed. The sponsor API and anonymous founder authorization response were checked.
- Automated headless Edge encountered `ERR_HTTP2_PROTOCOL_ERROR` on `sponsierra.com`, while HTTP/1.1 and Node HTTP/2 requests returned 200. The in-app browser opened the live custom domain and visibly loaded all 27 sponsor records. The Worker address also passed the full page audit. Temporarily toggling HTTP/3 did not fix headless Edge, so the original setting was restored. The headless Edge anomaly remains a test-environment limitation to investigate if users report access trouble.

## Email and monitor status

A harmless deployment summary was queued in the persistent email outbox. The scheduled Worker sent it at 03:50:37 UTC, confirming that the trigger ran. A protected live delivery test sent a second summary at 03:53:25 UTC. Repeating the same test returned the original sent timestamp and attempt count of one, confirming deduplication for that event. Gmail showed both test messages in the configured founder inbox. These were two distinct test events, not a duplicate send. The first production 14-day monitoring cycle has not yet completed; production source-change acceptance was intentionally not performed on real sponsor data.

## Rollback

Pause `directory_monitor_config.enabled` and remove the `*/5 * * * *` schedule before rolling back the monitor Worker. Deploy the previous Worker versions while retaining the additive D1 schema. Local ignored backups include the pre-change SQL export and Git bundle; a D1 Time Travel bookmark was also recorded. Export current data and reconcile newer founder edits before any database restore. Keep the original services and archives.
