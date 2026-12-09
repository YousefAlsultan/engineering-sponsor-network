# Directory-first verification and website audit — December 8, 2026

## Scope and verified outcome

Audited the live Cloudflare website against the current feature branch, preserving account data, media, listings, approved changes, hosting and domain configuration. The directory inventory is 27 published listings. All 27 received a fresh evidence-check attempt after the priority pass began at 7:29:42 PM America/New_York. The initial pass finished in approximately twelve minutes. Checking a source is not the same as verifying its claims.

A bounded follow-up pass runs independently of Codex until no eligible work remains or 9:29:42 PM America/New_York (02:29:42 UTC December 9). Its progress and unresolved IDs persist in D1. Reports are still delivered immediately and require founder acceptance for material changes. No report was accepted on the founder's behalf. At the last intermediate observation: one published listing was verified and 26 required review; these numbers may change as research and founder decisions continue.

## Repairs

- Added migration 0011 and a durable published-directory priority pass. Existing listings lease before unpublished/discovery jobs regardless of numeric job priority. Initial coverage precedes bounded follow-up rounds; the regular December 21 verification schedule is unchanged.
- Expanded the existing ten-listing recovery scope to all 27 published listings, retaining the original 50-credit recovery ceiling, ten-credit candidate ceiling, extraction limits and 1,000-credit account-wide monthly ceiling. Broad discovery remains paused during the priority pass.
- Priority research may issue one different follow-up query for an already-researched missing fact. Exact repeats and third queries remain blocked, as do searches outside the priority window. All existing credit reservations still apply.
- Reconcile measured Workers AI usage against each successful response's reservation. Unknown charges remain conservatively reserved; the daily internal allocation was not increased.
- Accept now atomically persists the evidence-backed approved canonical source URL. Previously, accepted facts could retain an outdated URL and repeatedly trigger a source-change review. Repaired two URLs using existing founder-approved change records and logged both repairs. Genuine contradictions still require review.
- Recognize an explicit statement of support for university engineering teams as documented recipient eligibility, without treating ordinary individual student discounts as team eligibility.
- Added CSP, clickjacking, MIME, referrer, permissions and HSTS headers to static responses without invoking a Worker for every static request. CSP permits the existing Cloudflare Insights beacon and required Next inline scripts; nonce-only CSP is not claimed.
- Patched Next.js, Zod and source-map-js dependency advisories. Production dependency audit reports zero known advisories at execution time.
- Corrected team-profile and preview/submission copy and route headings. Removed duplicate sponsor overview paragraphs. Kept company website links available independently of the stricter application gate. Added distinct sponsorship loading, fetch-failure and unavailable states, with automatic recovery.

## Executed validation

- Production browser crawl: 42 routes at desktop 1440px and mobile 390px = 84 rendered page visits, including all 27 sponsor routes, account/security/profile/settings, admin gate, directory aliases, saved redirect, feedback, about, pricing placeholder and card concepts. Zero page/JavaScript/CSP errors, broken internal links or horizontal-overflow findings after final deployment. Pricing is intentionally unavailable; protected-page sign-in gates are expected.
- Live dark-mode navigation/layout/source-link checks also passed for five representative routes at desktop and mobile sizes.
- Eight live anonymous security assertions: signed-out session, denied admin/manager/profile/media access, rejected cross-origin authentication and admin writes. No production user was created or altered for testing.
- Built-asset browser interaction tests with mocked account/public responses: mobile navigation; initial loading; failure and retry recovery; company source access; overview deduplication; search/clear; archived inclusion; list view; signed-out saved gate. All passed.
- Root unit suite: 15/15 passed. Worker full suite: 63/63 passed. Subsequent affected publication tests: 4/4 passed, including the new atomic canonical-source regression. Subsequent budget/priority-query tests: 3/3 passed. These are separate executions, not a claim that the final expanded suite was rerun in full.
- Frontend and Worker type checks passed. Production Next static build and both Worker dry-run builds passed. No lint script is configured.
- Live response headers were inspected. A first CSP recheck caught the existing Cloudflare analytics beacon being blocked; its exact script/connect hosts were allowed. An immediate deployment-window crawl also caught a stale root-page chunk reference; the settled deployment was checked again rather than counting that run as a pass.
- Worker upload bundles were SHA-256 checked before deployment. Secret bindings and existing resources were preserved.

## Remaining limits

The engine cannot honestly promise all sponsors will become verified within two hours. Missing U.S./team eligibility, incomplete terms, conflicting evidence and access restrictions remain substantive research failures. It never bypasses robots rules or access barriers. Unverifiable applications remain disabled, and prior successful verification dates are retained separately from attempt dates. Historical support is not an open program.

Incomplete research includes ten published records missing documented eligibility, nine missing explicit U.S. applicability, eight missing engineering-team eligibility and seven missing documented availability (overlapping counts). These are not automatically waived to inflate verification counts.

Production registration remains limited to configured pre-verified email recipients on the existing free email configuration. Live unrestricted signup and real email recovery were not asserted as tested in this audit. Authentication/session/permissions were exercised by the existing automated Worker suite and anonymous live checks. This is a scoped audit, not a penetration-test certification or a guarantee of absence of vulnerabilities.

Observed conservative Tavily ledger during this audit: 433 / 1,000 monthly credits. No plan, overage setting, domain ownership, DNS, original service or account was deleted or changed. No additional recurring resource was created; existing free-tier limits and bounded workload remain relevant capacity constraints.

## Rollback

Pre-audit root version: b10042a8-3567-403a-967b-ec5f7d592166. Pre-audit research version: f68d6c4f-a1cd-4461-840a-82c53fe1dcbb. Current versions are recorded in the Cloudflare deployment history. Roll back Worker versions through Cloudflare if necessary; preserve bindings and secrets. Migration 0011 is additive and can remain in place. Stop only the priority pass with a guarded status update if needed; do not reset the regular schedule or delete reports/evidence.

A pre-audit D1 Time Travel bookmark was captured privately. Do not blindly restore the whole database: the founder made real approval decisions during this work. Prefer forward repair or a selective rollback after comparing current audit history. The two approved-source corrections have before/after URLs in sve_audit. No private user records, API keys or notification credentials belong in this repository.
