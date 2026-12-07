# SponSierra Verification Engine: operations and security

## Environment boundaries

Production remains `sponsierra-app`, serving `sponsierra.com`, with account D1 `sponsierra-accounts-v2` and R2 `sponsierra-media-v2`. The older sponsor store is `sponsierra-db` (`57b14a09-cb33-4656-9997-c28d7c355f2f`). Neither production store was modified for this milestone.

The preview is `sponsierra-sve-preview`, with isolated D1 `sponsierra-sve-preview` (`7e7983b4-fc05-40bf-8ab6-b0ba449a1ec9`). It stores only public directory data, research leads, evidence and operational records. No account records, password digests or pictures were copied. No R2 bucket was created or modified.

The preview delegates existing-account sign-in, sign-out, session checks and enabled second-factor checks to the unchanged production account Worker through the `ACCOUNTS` service binding. It does not implement another identity provider or bypass admin permission checks. The preview does not support account creation, account recovery, enrollment changes, profile edits or photo uploads. Use production for those operations. After signing in on the preview, open `/admin/sponsor-intelligence` again. Only the existing founder/admin account is authorized; an OSU email does not confer administrator rights.

## Source and data model

`auth-worker/src/sve/` separates source retrieval, extraction/scoring, discovery, storage, jobs/scheduling, admin/public APIs and preview hosting. Production integration points are in the existing `service.ts` and `index.ts`; their new functionality remains inactive without an `SVE_DB` binding.

Versioned SQL is under `auth-worker/sve-migrations/`. Apply migrations in order, once each, to the sponsor store, never to the account store. Existing `companies`, `sponsorship_opportunities` and `sponsor_verification_history` tables are reused. Additive one-to-one company/opportunity state tables preserve original IDs and records. Unresolved source leads are kept separately from company identities in `sve_source_leads`; university pages, sponsorship requests, documents and social results require manual identification before conversion. Operational tables hold evidence, run/job leases, discovery candidates/query coverage, proposed changes, alerts, usage reservations, source throttles, configuration, commit guards and audit history. Company descriptions/geography may remain null. Opportunity `details` stores the comprehensive eligibility/support/application fields, including future delivery requirements and documents; `authorizedSubmission` is forced false in this milestone.

`scripts/seed-sve.mjs` prepares a public-only seed. `scripts/audit-sve.mjs` runs controlled live checks in disposable local D1 and writes ignored local SQL/results for review/import into the isolated preview. `scripts/seed-sve-leads.mjs` prepares five manually researched pending leads from the versioned public research input. Generated `.local/` artifacts are not GitHub source. They contain no account data, but evidence/audit exports still belong outside public Git.

## Verification policy

Program availability, evidence verification, publication, application authorization and platform relationship remain separate. Unknown stays null/unknown. A successful HTTP request is never sufficient. The extractor is deterministic; no LLM executes or follows source instructions.

Accepted evidence is official company content, administrator-reviewed authorized direct confirmation, or official university content. Other search results are leads only. Company identity/domain must be explicitly approved before accepted evidence can verify a listing. University-only evidence establishes history, never an open program. Old historical evidence may prove past support; it cannot prove present availability. Ordinary academic discounts without engineering-team support are insufficient.

Scoring: company/direct authority +35 (university +30); named company/program +15; explicit engineering-team eligibility +15; explicit U.S. eligibility +15; recent publication +10; explicit classified availability or open application link +10; independent supporting domains +5. Old active-program evidence −20; contradictions −40. Scores clamp to 0–100. Default threshold 85, configurable 70–100. Missing identity, named program, U.S. applicability, team relevance or explicit availability blocks verification regardless of score. Historical classification and source age are explained in stored rationale.

Significant eligibility, benefit, category, deadline, application URL, source-page or availability changes create review proposals. Applications stay disabled until review. Same-page canonical normalization and successful unchanged verification can update automatically, with audit entries. Failed checks preserve records and the prior successful date, disable applications and write a reason/history/alert. `last_checked` is never substituted for `last_verified`.

Source extraction is intentionally limited: public DNS names only; public A/AAAA checks; one followed redirect; 8-second request timeouts; robots policy checks; HTML/plain text only; maximum 256 KiB HTML and 2,000-character stored excerpt. Larger, blocked, JavaScript-only, restrictive or inaccessible pages require another permitted source or administrator evidence. No CAPTCHA/auth barrier bypasses or file downloads. These restrictions are a deliberate security/free-tier tradeoff, not proof a program is closed.

## Scheduling, recovery and capacity

Preview has **no Cron Trigger** and `SVE_AUTOMATION=false`. Database automation/search settings default paused. A settings checkbox alone cannot activate undeployed scheduling.

After founder approval and resource validation, a prepared production schedule can call `tick()` every 15 minutes (`*/15 * * * *`). Keep the existing hourly media-cleanup trigger. SVE reads the persisted next UTC due time and runs on a true 14-day interval. Catch-up advances by whole 14-day intervals; manual runs do not reset it. The dashboard renders dates in America/New_York. A unique active-run index prevents overlapping cycles; jobs have unique run/kind/target identities and conditional leases. Seed creation uses set-based SQL, with persisted manifests to recover interrupted seeding.

One job per invocation is enforced for the free tier. Leases last five minutes; expired leases recover, with bounded attempts (default three). Retry backoff doubles from one minute, capped at one day. Provider-budget deferrals wait for the next UTC month and can resume when a configured provider and enabled processing are available. Manual retries are audited and cannot activate a second concurrent run. A transaction guard rejects stale leases/revisions before recording assessments. Merges retain source records/evidence/history and a target association.

At 100 listings, a 15-minute one-job worker needs about 25 hours per pass, excluding retries and discovery. This fits a 14-day interval but is not an unlimited capacity promise. Verify actual CPU/subrequest consumption before production: Workers Free documents 10 ms CPU and 50 subrequests per invocation, shared account limits of 100,000 requests/day; D1 Free has 5 million reads/day, 100,000 writes/day, 5 GB total and ten databases. Source parsing, auth delegation, repair search and unusually large records need profiling against those limits. No production CPU assurance has been established by local tests. Increase neither plans nor batch size to hide failures.

Monitor Worker errors/CPU and D1 Metrics in Cloudflare. Dashboard alerts persist when D1 is reachable; a database outage cannot persist an alert in that same unavailable database, so structured Worker error logs are the fallback. Set evidence/history retention/export policy before sustained production growth; no silent deletion is implemented. Stop processing rather than incur extra services or paid capacity.

## Tavily: setup without exposing secrets

Official documentation checked December 6, 2026: Researcher Free includes 1,000 monthly credits without a credit card; basic Search costs one, advanced costs two. Pay-as-you-go is separate and chargeable. The documented free-plan limit is 100 requests/minute, shared by account/organization; SVE reserves at most one search per second and respects Retry-After before retries. Terms permit internal business/API application integration under the plan's restrictions; no account-specific agreement has been accepted by this implementation.

1. Founder opens [Tavily](https://app.tavily.com/) and accepts the applicable terms personally, selecting **Researcher Free**.
2. Keep pay-as-you-go, automatic credit purchases and paid plans disabled. Do not attach a card for this milestone. Check the actual remaining credits and current rate limits in that account.
3. Create a dedicated SVE key. In [Cloudflare dashboard](https://dash.cloudflare.com/), select Workers & Pages → `sponsierra-sve-preview` → Settings → Variables and Secrets → Add → **Secret**, named `TAVILY_API_KEY`. Enter the key there. Never send it in chat, client code, logs or GitHub.
4. In Sponsor Intelligence → Settings, set the internal monthly cap to no more than actual free remaining credits (maximum 1,000); confirm the free-plan checkbox, then enable Search only. Leave scheduled automation paused pending controlled live tests.
5. Run a discovery cycle and process a batch. Verify one credit is reserved, leads stay pending, and no contacts or answer/raw-page payloads are requested. Test the provider's actual authentication/limit responses. Review Cloudflare CPU and query usage. Do not enable production until these checks pass.

Implementation forces `basic`, `auto_parameters=false`, no generated answers/images/raw content, two returned leads per request, timeouts and bounded schema validation. Contact-search terms are rejected. Local credit reservation is atomic and conservative: timeouts/failed/ambiguous calls are never refunded automatically. A dedicated ledger tracks attempts and separates discovery/verification. At most 30% is initially allocated to discovery; the rest remains available for repair verification. Direct webpage checks consume no search credits. Warnings are persisted at 75/90/100%; exhaustion stops new credit-consuming requests. Monthly counters key on UTC calendar month. Account usage outside SVE must be deducted manually from the internal cap. The displayed internal allowance is not a live Tavily account-balance assertion.

API references: [credits](https://docs.tavily.com/documentation/api-credits), [Search](https://docs.tavily.com/documentation/api-reference/endpoint/search), [rate limits](https://docs.tavily.com/documentation/rate-limits), [terms](https://www.tavily.com/terms), [free-plan billing behavior](https://help.tavily.com/articles/8298987937-billing-credits-usage-limits). Cloudflare references: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

## Dashboard workflows

Overview shows distinct company counts, verified/open/historical counts, candidates, usage, progress, schedule and persistent alerts. Verification supports full/selected/single cycles, bounded processing, failed retries, evidence/history and pause/resume settings. Discovery supports manual leads, filters, identity review, evidence entry, edit/reverify, reject, explicit publication approval, confirmed bulk approvals and duplicate merges. Change Review shows before/after, evidence references, risks and approve/reject/defer actions. Candidate field editing and the change API's `details` payload support manual corrections. Relationships require separate documented administrator approval. Invalidating evidence immediately pauses applications and creates an alert. Reports persist after completed cycles. Advanced field editing uses schema-validated JSON; there is no secret editor.

The public API is an explicit field projection. Pending/rejected/merged records, private confirmations, evidence excerpts/claims, audit actors, admin notes and secrets are excluded. Company-confirmed/partner labels are never inferred. New published programs use `/sponsor?id=...`, avoiding the static route generation restriction. Existing detail URLs/IDs remain. Application links fail closed, and no Universal Application submission is implemented.

## Tests and reproducibility

From repository root: `pnpm run typecheck`, `pnpm run test`, `pnpm run build`. From `auth-worker`: `pnpm run typecheck`, `pnpm run test`, `pnpm exec wrangler deploy --config wrangler.sve-preview.jsonc --dry-run --outdir ../.local/sve-bundle`. No lint script is configured; do not claim a lint run. Unit/integration tests mock external requests and use disposable Miniflare D1/R2. The pinned Miniflare runtime supports the existing July compatibility date; local database tests use that supported date, while preview deployment uses December 6. This runtime difference requires live rollout checks.

Controlled live source evidence/results are distinct from mocked provider tests. Local UI QA uses a loopback-only ignored harness with a synthetic administrator, never a deployed bypass. No real password or authenticator secret is entered by the agent.

## Production cutover and rollback — approval required

1. Finish provider, founder-login/approval and free-tier CPU checks. Resolve the initial review queue. Establish acceptable extractor coverage; the initial pass did not verify any sponsor under the new policy.
2. Export/back up the existing sponsor database and deployed Worker/assets/settings. Preserve the current production baseline commit `7a1fc3fbe0a7017ada43d019fe2d877759c01b70`. Preserve account DB, R2, secrets and DNS.
3. Apply the ordered SVE migrations to the existing sponsor database. Initialize one-to-one state around existing company/opportunity IDs. Do not import preview research/audit wholesale or replace the account database. Approve selected research leads explicitly.
4. Add `SVE_DB` bound to `sponsierra-db` to the existing production Worker, preserving all current account/media/assets/email/secret bindings. Deploy reviewed feature code/assets initially with `SVE_AUTOMATION=false` and database automation paused. Verify public projection, dates, disabled applications and authenticated saves against the production sponsor store. No DNS/domain cutover is necessary.
5. After a separate approved controlled production cycle, enable the 15-minute due-check trigger and `SVE_AUTOMATION=true`, then enable database automation. Set a future approved initial due time; subsequent advances remain 14-day based. Observe a full report and run/lease recovery.
6. Roll back by pausing SVE, disabling its runtime switch/trigger, and restoring the baseline Worker plus matching assets/settings. Leave additive sponsor tables/evidence intact for recovery; do not delete originals or account/media stores. Preview can remain paused or be disabled through its workers.dev subdomain. No production rollback was needed during this implementation.

No billing plan, ownership transfer, production DNS update, automatic paid overage or legacy service deletion is part of this milestone.
