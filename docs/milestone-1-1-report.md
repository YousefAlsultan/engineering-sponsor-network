# Milestone 1.1 implementation and readiness report

Prepared December 6, 2026 (America/New_York). This report distinguishes implemented code, controlled tests and unfinished production acceptance.

Subsequent live validation: see [controlled discovery results](sve-live-discovery-validation.md). Three live searches completed, yielding two provisional company leads and four separately held source leads. There are now seven pending candidates; public listings remain 27 and verified-company progress remains 0/100. Historical inventory figures below describe the initial checkpoint.

## 1. Executive summary

SVE has been implemented and deployed to an isolated Cloudflare preview. It includes discovery-provider abstraction, evidence extraction/scoring, persistent jobs, 14-day due-time logic, review workflows, dashboard reports/alerts and public verification/application gating. Production remains unchanged. The milestone is **not yet technically complete**: the Tavily secret and an authenticated provider smoke test are now verified, but complete live discovery-cycle acceptance and source coverage are insufficient, authenticated founder acceptance and live free-tier automation behavior remain unverified. No beta-readiness claim is made.

## 2. Implementation status

Audit, additive migrations, core discovery/verification/jobs, administration, public integration, mocked integration tests, controlled direct-source checks and preview deployment are implemented. Newly discovered sponsors and material changes require explicit administrator approval. No new candidate was approved or published. Production activation is paused. Existing services, accounts, pictures and production sponsor listings are preserved.

## 3. Architecture

The static Next.js frontend calls the existing Cloudflare backend integration boundary. The isolated preview Worker uses `SVE_DB` for sponsor state and an `ACCOUNTS` service binding for the unchanged custom production authentication and founder authorization. `sources.ts`, `verification.ts`, `discovery.ts`, `store.ts`, `engine.ts` and `routes.ts` separate responsibilities. There is no AI-generated factual verification or source-instruction execution.

## 4. Technologies and APIs

Existing Next.js/React/TypeScript, Cloudflare Workers/D1 and custom Cloudflare-backed Better Auth are retained. Zod validates administrative/extraction inputs. Tavily basic Search is the optional provider; direct HTTP checks do not consume search credits. Neither Clerk, Twilio, Supabase nor Notion was introduced. No SMS/email/external reporting was added.

Official Tavily documentation was reviewed: Researcher Free offers 1,000 credits/month; basic Search costs one credit; the free rate limit is 100 requests/minute shared across keys in an account/organization. No card is required; pay-as-you-go is separately opt-in and chargeable. Its platform terms allow internal business and customer-application API integration subject to plan restrictions. After key setup, the authenticated usage endpoint reported Researcher with a 1,000-credit plan limit, zero plan/pay-as-you-go usage at the immediate observation, and a null pay-as-you-go limit. Null was not interpreted as proof that paid overages are disabled. See the [operations guide](sve-operations.md) for official documentation links and secure setup steps.

## 5. Cloudflare resources

Created Worker `sponsierra-sve-preview` and D1 `sponsierra-sve-preview`, ID `7e7983b4-fc05-40bf-8ab6-b0ba449a1ec9`, in account `c85619c1eacde6ec38ece358f9dfaf66`. Preview includes Worker assets, observability and a service binding to existing account authentication. A temporary preview-only Cron Trigger was used for a bounded execution-observation attempt and is removed before handoff; this is not production scheduling.

The requested `sponsierra-db` exists but is an older sponsor/migration store. Production actually binds account D1 `sponsierra-accounts-v2` and R2 `sponsierra-media-v2`. Those bindings were verified before selecting the baseline. Neither those resources nor `sponsierra-media` were modified. No production DNS, ownership, routing, hosting or billing plan was changed.

## 6. Database changes

Three versioned SVE migrations reuse the existing companies/opportunities/verification-history structures and add one-to-one company/opportunity metadata plus evidence, runs, jobs, candidates, query history, proposals, alerts, usage/credit ledger, configuration, source throttles, transaction guards and audit tables. Constraints validate enum states, JSON, confidence, relationships and uniqueness. A unique active-run index, run/job identity keys and conditional leases prevent duplicate/concurrent execution. The preview schema has been applied; production has not been migrated.

## 7. Inventory before implementation

Live read-only SQL counted **27 companies, 27 opportunities, 27 published records and zero verification-history rows** in `sponsierra-db`. The website's latest public snapshot also contained 27 records, including two archived listings. A legacy Verified Sponsor label was not accepted as proof of SVE verification.

## 8. Inventory after implementation

Production remains 27/27. The isolated preview contains **32 companies, 32 opportunities, 27 retained published listings and five unpublished pending leads**. All 27 retained listings require SVE review; application links are disabled in the preview. The public API returns exactly 27 records and excludes all pending candidates. The preview database occupied approximately 426 KB at the measured snapshot, before subsequent small test/audit additions.

## 9. Verified company count

**0 genuinely SVE-verified companies / 100.** Imported identities have not been automatically approved. Retrieved pages without complete identity, engineering-team eligibility, U.S. applicability and current availability are not counted. No mock/test company is in the preview inventory.

## 10. Active verified program count

**0.** No open application program passed all mandatory SVE checks and administrator review requirements in the initial live pass.

## 11. Historical sponsorship count

Five pending historical-support research leads; **zero fully verified historical companies**. These distinguish documented past support from current application availability. Their private queue entries reference official company/university sources and do not expose contacts or imply partnership.

## 12. Administrator approvals

Five pending candidates: TE Connectivity's completed Sustainability Cup cycle, Honda and Keysight's documented Formula Buckeyes support, and Eaton/Ford's documented Ohio State underwater-robotics support. Source URLs and concise paraphrases are versioned in `data/sve-initial-leads.json`; these were manually researched, not represented as live Tavily output. All require identity/evidence review and explicit publication approval. No material-change proposal passed the mandatory-evidence gate in the initial retained-directory pass.

## 13. Verification failures and incompleteness

Two controlled direct-source passes were performed in disposable local D1, with real HTTP requests and no search credits. The retained full pass checked all 27 listings: 11 yielded bounded extractable evidence; 16 failed retrieval safeguards (seven oversized pages, six inaccessible robots policies and three timeouts). All 27 need review. The final extractor further limits redirects for free-tier safety. Retrieval failures do not establish closure or remove a listing. The export of this controlled pass was imported into the isolated Cloudflare preview, preserving traceable source links, excerpts, checks, failures, alerts and a completed cycle report.

Improved adapters/permitted alternate sources and administrator-reviewed confirmations are needed for broader coverage. CAPTCHA/JavaScript/access barriers were not bypassed. A high HTTP-success count would not substitute for verified eligibility.

## 14. Scheduling

Persisted UTC next-due time, completed-run history, 14-day interval advancement, catch-up behavior, single active run, job leases, attempts/backoff, seed recovery and manual-run schedule preservation are implemented and tested locally. Production activation is not performed. Preview returns to no scheduled triggers and `SVE_AUTOMATION=false` after the bounded observation attempt. The temporary preview Cron observation left its one job queued with zero attempts; execution was not observed. Its trigger was removed, the test run was retained as failed/unconfirmed, settings were restored, and the deployed runtime flag was read back as false with an empty schedule list. This does not prove why the trigger did not execute. A real 14-day production cycle has not been observed, and actual scheduled-worker free-tier CPU acceptance remains a readiness gate.

## 15. API usage

The Cloudflare secret is configured and an authenticated basic search returned two results. An earlier transport attempt failed before fetching; the adapter now invokes receiver-sensitive fetch transports as free functions. The SVE ledger conservatively retains two reserved verification credits (one failed-before-fetch attempt, one completed search), leaving 998 of its internal 1,000-credit policy allowance. The provider usage endpoint still reported zero immediately after the successful request; that observation is not a promise of zero eventual credit consumption. Search and automation settings remain paused. The internal policy allowance is 1,000/month, with 70% reserved from discovery and a default 30% discovery maximum; this is not an assertion of the founder's live Tavily account balance. Requests reserve credits atomically, are never automatically refunded after ambiguous errors, and stop at the cap. Direct checks continue without search credits. Warnings, failed attempts, UTC reset, provider errors, backoff and monthly deferrals are represented in persistent state.

## 16. Monthly cost estimate

**Estimated additional software/infrastructure subscription cost: $0/month** at the bounded preview/initial workload. No paid subscription, credit purchase or paid overage mode was activated. The preview adds one small D1 database and Worker; no R2 storage. Current documented free allowances and limits are cited in the operations guide. Account-wide traffic, existing R2 billing and future growth were not independently reconciled against an invoice; indefinite free operation or an account-wide hard billing ceiling is not promised. CPU, query limits and retention need ongoing monitoring.

## 17. Dashboard features

Overview metrics, distinct-company progress, cycle/credit status and persistent severity/unread alerts; full/single/selected verification and bounded processing; failure retries; discovery filters; candidate add/edit/reverify/approve/reject; explicit bulk approval; identity review; evidence inspection/manual confirmation/invalidation; duplicate merge retaining associations; separate documented relationship approval; before/after change review; approve/reject/defer; persistent reports/history/audit; validated configuration, source categories, priorities, thresholds and usage controls. Advanced comprehensive fields use validated JSON. No secrets are shown.

## 18. Automated tests

Executed root type checking, 15 root tests and the production build successfully. Worker regression covered registration, verification, password recovery, optional authenticator opt-in and enforcement, sessions, account isolation, media removal, saved sponsors and feedback. The final full Worker suite passed **21 test groups**, including 13 SVE groups and the 100-opportunity/concurrent-start test. All 36 root/Worker tests passed across the two executed suites. After the live transport fix, Worker type checking and the 14-group SVE subset were rerun successfully. The final preview bundle dry-run succeeded (approximately 491 KiB JavaScript, 108 KiB gzip). No lint script exists; no lint result is claimed.

SVE tests cover authority/mandatory-evidence gates, historical/closed/seasonal/invitation-only classifications, contradictory/stale evidence, deceptive HTTP 200, unsupported claims, multiple support types, geography, duplicate/candidate approval gates, private public-field projection, changed fields/proposals, successful-date preservation, expired job leases, backoff/limits, pause, missed/14-day/manual schedule behavior, query-budget seeding, hard credit caps/reserves/reset/warnings, invalid providers, SSRF/redirect/robots/size/content defenses, inert malicious content, CSRF, authorization and audit/publication traceability. External search/source responses are mocked in automated tests.

## 19. Live and browser tests

Preview dashboard HTML and public API returned HTTP 200. Anonymous admin API returned 401 and the live UI requested founder sign-in. Session delegation returned signed-out state without exposing tokens. Public API inspection confirmed 27 published records, zero enabled applications and no evidence claims, private confirmation bodies or audit payloads.

A loopback-only synthetic-admin harness tested actual dashboard rendering, candidate filtering, inspection and an attempted publication. Approval was blocked with an explicit reason when mandatory evidence/identity were missing. Desktop, 768-pixel tablet and 390-pixel mobile layout were inspected; tables scroll within their container and the settled mobile page had no horizontal page overflow. Viewport overrides were reset. This harness was not deployed and is not an authentication bypass.

An authenticated provider smoke test passed after the founder configured the secret. A temporary one-use operator diagnostic was protected by a separate short-lived Cloudflare secret; that credential and diagnostic deployment were removed afterward. Founder-authenticated approval and a complete live Tavily discovery cycle have **not** been verified. Neither a signed-out browser nor a mocked provider establishes those outcomes.

## 20. Security findings and mitigations

Server-side existing founder authorization and verified/assured account sessions; same-origin mutation checks; parameterized SQL; strict request/schema limits; escaped React output; public field projection; private direct evidence; secret-only provider configuration; bounded, non-executable extraction; HTTP(S) public-host/DNS checks; private/IP/metadata/userinfo/port rejection; redirect revalidation; robots/access restrictions; no automatic contact harvesting/outreach; content-type/body/time/rate limits; bounded leases/retries and transactional stale-lease/revision guards. Application authorization is distinct from evidence and defaults false. Partnership cannot be assigned by automation.

Residual readiness findings: external-domain DNS validation is not an IP-pinned custom transport; page parsing/repair-search paths require live CPU/subrequest profiling. Miniflare uses its supported July compatibility date while the actual preview uses December 6. Source coverage is low by design until permitted evidence is reviewed. No penetration-test certification or complete absence-of-bugs claim is made.

## 21. GitHub baseline and commits

Branch: `feature/milestone-1-1-sponsor-verification`, created from latest verified migration/Sites baseline `7a1fc3fbe0a7017ada43d019fe2d877759c01b70`, not GitHub `main` (`2a9f1ea`). Existing photo fitting and later account changes are retained. Logical implementation commits include `a51eca6` (core engine) and `a9b9815` (dashboard/integration/isolated preview), followed by tests, safety refinements and documentation. The final pushed HEAD is provided in the handoff; no merge into main or production branch was performed.

## 22. Preview URL

[Sponsor Intelligence preview](https://sponsierra-sve-preview.sponsierra-platform.workers.dev/admin/sponsor-intelligence). Sign in on that preview using the existing founder account, then return to the dashboard URL. Production remains [sponsierra.com](https://sponsierra.com/).

## 23. Outstanding blockers

Account-specific paid-overage settings confirmation; full live discovery/budget-response checks; authenticated founder approval acceptance; low retained-directory extraction/mandatory-evidence coverage; live scheduled execution and free-tier CPU/subrequest acceptance; growth/retention monitoring; subsequent founder-approved production integration/cutover. The 100 verified-company beta target is separate and unmet.

## 24. Founder actions

The Tavily secret has been configured successfully; keep it in Cloudflare Secrets and do not paste it in chat. Confirm pay-as-you-go/automatic purchases remain disabled before enabling recurring searches. Sign in to the preview with the administrator account and review the five leads plus retained-directory evidence. Supply existing authorized confirmations where public automated checks cannot establish facts. Keep automation paused until the provider, coverage, capacity and approval flows pass acceptance. Approve production cutover only after those checks; no paid-plan approval is requested.

## 25. Implementation decisions without additional guidance

Used an isolated sponsor-only D1 rather than modifying either live database. Retained all 27 legacy public listings but removed any implied SVE verification/application entitlement in the preview. Required identity review for imported domains; used conservative deterministic extraction rather than a paid AI model. Limited each invocation to one job and each search to two leads, used set-based seeding, a 256 KiB HTML cap, one redirect and fail-closed application links. Used existing account-service delegation for preview access, without copying credentials/users or changing authentication. Added five manually researched leads clearly labelled pending historical support. No product requirement, publication approval or platform relationship was silently changed.

## 26. Rollback

No production rollback is needed because production was not cut over. Preview automation is paused and its temporary trigger removed before handoff. Preserve the isolated database/evidence for review; disabling its workers.dev subdomain reversibly removes preview access. For a later approved production deployment, first back up the sponsor D1 and baseline Worker/assets/settings, then follow `sve-operations.md`. Rollback restores the baseline Worker/assets and disables SVE while leaving additive sponsor evidence/tables intact. Do not delete account databases, R2 buckets, original sponsor records, legacy services, secrets or DNS ownership.

## Separate readiness assessments

- Milestone 1.1 technical completion: **NO**.
- Automatic verification production readiness: **NO**.
- Additional monthly software cost: **estimated $0/month**, within the documented workload assumptions; no paid service activated.
- Verified sponsor target: **0 / 100**.
- Ready to begin Milestone 2: **NO** for production integration; application data fields are prepared.
- Ready for public beta: **NO**.
