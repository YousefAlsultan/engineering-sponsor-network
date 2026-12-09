# Sponsor Intelligence 2.0 — implementation and verification

## Critical repair

A ready production report contained a 2,198-character description while the old approval schema allowed only 1,000. Acceptance therefore returned a validation error. The UI showed errors above the report, making a failed click appear inactive. Production audit history contained no successful founder publication for these attempts. No evidence was found that authentication itself caused this failure.

The validated text limit now matches engine output. Accept rechecks the current report and revision and commits publication, proposal status, report decision and audit history atomically. An idempotent repeat returns the same successful result. Failed transactions retain the report. The UI shows a saving state, an adjacent actionable error, an explicit publication success message and View Listing / Edit Listing links. Reject retains evidence and does not remove an existing published listing. Rejected reports can be restored for reconsideration; current evidence is still required.

## Directory and administration

Cloudflare D1 remains authoritative. The existing public API supplies all directory records. Browser refreshes follow publication/edit events, cross-tab storage signals, focus and a bounded polling interval. Build snapshots are no longer used as public-content fallbacks. Existing stable links remain valid; newly approved IDs use the existing runtime detail route. Cards, search, support/category filters and details use canonical live records.

Administration now has Overview, Review Center, Sponsor Manager, Labels & Categories, Research Reports and Settings. Sponsor Manager includes all stored non-merged opportunities, table/card views, search, publication/verification/availability/relationship and industry/discipline/support/tag filters, sorting and 25-row pages. Routine review remains Accept / Reject. Evidence-backed incomplete reports remain separately labelled and cannot be accepted as complete.

The visual editor supports company information, descriptions, industries, program information, benefits, amounts, eligibility, geography, application method/URL/instructions, deadlines, required documents, restrictions, authorized logos, approved palettes, accents, logo placement, Featured/Recommended, tags, private notes, evidence links and verification controls. It has a live preview, save/cancel, unsaved-change warning, version loading and public listing links. Shared company edits require confirmation when they affect multiple opportunities.

Manual verified status requires adequate current evidence or a documented reviewed company confirmation; partner/company-confirmed relationships require explicit authorization. Unsupported material changes remain private draft changes, with applications disabled. Cosmetic edits preserve the verification date. Protected editorial fields, revision guards, provenance and version history prevent silent automated replacement. Automatic contradictory findings still create proposals or suspend unsafe applications.

Bulk changes are confirmed and processed automatically in bounded groups of five to respect free Worker/D1 limits. Each result is checked and audited; partial failures are reported. Archive/restore never deletes the original opportunity. Restoring an archive defaults to unpublished; eligible records can then be published explicitly.

Tags have approved colors/icons, public/private visibility, usage counts, merge and archive controls. Custom labels cannot impersonate verification, eligibility, popularity or partnership claims. Featured/Recommended are editorial; New/Closing Soon are date-derived. Popular remains unavailable because no meaningful popularity metric is established.

Reports retain original findings, evidence and decisions; listing editors link their original research and verification history. Settings include grouped completed-report and biweekly-summary notification preferences. Cosmetic edits do not send emails.

## Schema, security and infrastructure

Additive migration: `0010_sponsor_manager.sql`. New structures: listing administration metadata and draft changes; field provenance; versions; taxonomy and listing-tag relationships; sponsor-logo metadata; reverification requests; notification preferences. Existing company, opportunity, evidence, report, audit, account and saved-sponsor records are retained.

The existing research Worker gained a binding to the existing `sponsierra-media-v2` bucket for sponsor logos. PNG validation enforces bounded file size/dimensions and rejects active formats. The editor re-encodes accepted images to bounded PNGs. Unreferenced staged uploads are cleaned; saved/versioned logos are retained for restoration. Public logo requests are limited to published references; unpublished previews require founder authentication.

Founder authorization and CSRF enforcement remain on both gateway and research endpoints. Requests use strict schemas, safe URLs and parameterized SQL. Public representations exclude private notes, confirmations, authorization documents and account data. Old editing paths cannot silently change published factual information. No Clerk, Supabase, Notion, Twilio, new paid service, domain ownership change or DNS change was introduced.

## Executed validation

- Full Worker regression: 58 passed, including account authentication, optional MFA, sessions/recovery, report persistence, email deduplication, retries, credit limits, publication, manager editing, protected labels, archive/restore, stale forms, failed transaction retention and automated-edit protection.
- Additional Sponsor Manager overview query test passed after the full suite. Final targeted publication/manager/query tests passed.
- Website regression: 15 passed. Both TypeScript checks, production build and both Worker dry-runs passed.
- Isolated live Cloudflare Worker + disposable D1: authorization gate; Accept; immediate public API publication; duplicate acceptance; manual editing; category assignment; private-note exclusion; archive; restore; republish; version history all passed. These fixtures were never published on sponsierra.com. Temporary Worker and D1 database were deleted afterward.
- Desktop light, tablet dark and mobile dark browser tests passed against the built frontend and the deployed website, using isolated mocked founder responses. Tests covered visible acceptance errors, retry success, listing edits and immediate dynamic directory display without redeployment. No real pending report was accepted/rejected for testing.
- Production homepage, directory, account and admin HTML returned 200. Public session API returned 200; unauthenticated admin/manager APIs returned 401; unknown logo returned 404; public directory returned exactly 27 records.

## Production integrity and operations

Before and after migration: 99 companies, 113 opportunities and 27 published listings. Both pending founder reports (Dassault Systèmes and Altium) retained their IDs, ready status and completion timestamps. Two existing report notification batches remain provider-accepted/sent; inbox receipt was not independently asserted in this release. The next scheduled cycle remains `2026-12-21T03:06:03.927Z`. Operation First Five and its 50-credit cap, candidate limits and paused broad discovery remain unchanged. The local Tavily counter was 414 before and after administrative validation; QA used mocked sources and no Tavily/AI keys.

A D1 Time Travel rollback bookmark and pre-migration counts were captured privately in ignored `.local/si2-rollback.json`. No private account data or credentials are included in GitHub.

## Rollback and limits

Prefer rolling back code while retaining additive tables and all subsequent user edits. Pre-release main Worker: `3002c6d7-9db0-49a1-a1d1-4e891808e1bf`. The independently deployed critical acceptance fix can be retained using research Worker version `df9342ef-69a2-445f-a112-b0c3a66cb540`. Use the private D1 bookmark only if data recovery is actually required; restoring it would discard newer edits and must be assessed separately. Never reset usage counters or delete original services as a rollback shortcut.

Additional monthly infrastructure cost: estimated $0 within existing free allowances; no plan or paid overage was enabled. The interface retrieves up to 1,000 non-merged listings for client-side filtering; table pages show 25, and bulk work is bounded per request. This supports the requested hundreds of records; larger inventories would need server-side cursor filtering. Sponsor logos use the existing storage allowance. Archived restoration requires explicit republishing. Public beta and the five-report recovery target are separate from this administration release.

No founder setup is required. Sign in, open Review Center, review the two retained reports and decide normally. Production acceptance of a real report was deliberately left to the founder.

Assessments: Accept repaired YES; automatic directory publication YES (isolated real Cloudflare/D1 pathway verified); existing cards editable YES; verification labels manageable YES; custom tags manageable YES; manual editing protected YES; autonomous research operational YES; notification pipeline operational YES (provider acceptance, not inbox confirmation); production deployment verified YES; Sponsor Intelligence 2.0 complete YES within the documented free-tier and inventory bounds.

Final release references: main website Worker `b10042a8-3567-403a-967b-ec5f7d592166`; research/admin Worker `f68d6c4f-a1cd-4461-840a-82c53fe1dcbb`. Implementation commits: `fada58a` (critical acceptance repair) and `0692c27` (administration release). The final deployed desktop/tablet/mobile browser check was repeated successfully. Both minute and five-minute cron triggers were read back unchanged. Final canonical counts remained 99 companies / 113 opportunities / 27 published; both real founder reports remained ready; local Tavily reservations remained 414. No extra founder action is required for setup.
