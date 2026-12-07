# Controlled live discovery validation

Executed December 6, 2026 (America/New_York), after the founder confirmed Tavily paid options are disabled and no billing details are on the account.

## Actual execution

Only `sponsierra-sve-preview` and its isolated D1 were modified. Production website, account/media databases, R2, DNS and domain ownership were unchanged. A temporary, secret-authenticated operator harness invoked the real engine in bounded HTTP batches; it did not bypass or change the website's account/admin controls. The harness and its credential were removed after testing.

An existing founder-requested verification cycle (`22d90486-1eee-4bc9-bd06-cdfcb2c2d785`) contained 32 queued records. It was processed before discovery, using direct sources without Tavily credits. For the controlled pass, maximum attempts was temporarily set to one to avoid repeatedly requesting inaccessible sites; the normal three-attempt setting was restored. Eleven jobs completed an evidence assessment; 21 recorded source/access/rate-limit failures. This is not 11 verified sponsors. No company passed all mandatory verification requirements.

Discovery cycle `03f71092-8824-41ae-ae15-7dfd6c0eba5b` then completed three basic Tavily searches:

- Solar car team sponsorship, civil/environmental/construction, United States.
- Formula SAE sponsorship, robotics/automation, United States.
- Engineering capstone project sponsorship, automotive/motorsports, Ohio.

All three discovery jobs completed; three credits were reserved and their request records marked completed. Six returned URLs were retained for review. No additional searches were needed to correct classifications or test duplicate prevention.

## Quality issue found and fixed

The original candidate extractor treated the result's host as a provisional company even when the URL represented a sponsorship request, video, academic paper or university overview. This inflated the discovery report's raw company-lead count. Nothing had been published or counted as verified.

Migration `0003_discovery_source_leads.sql` adds a separate unresolved-source queue. The extractor now separates requests, social/community content, document sources, university pages and insufficient support claims from provisional corporate-domain leads. These source leads cannot be published as sponsorship opportunities. The administrator must manually identify the actual company and official website before converting a source into an ordinary pending candidate, which still requires identity/evidence review and explicit publication approval. Source leads may also be dismissed without deleting their history.

The six already-retrieved results were reclassified without further API calls:

| Classification | Results |
| --- | --- |
| Provisional company leads | NAPA solar-car sponsorship announcement; U.S. Steel/Michigan solar-car support announcement |
| Unresolved source leads | NVIDIA forum sponsorship request; Gene Haas Foundation-related YouTube video; ASEE capstone paper; Ohio State capstone overview |

The original four source-only opportunity/company rows remain as rejected/inactive historical records for traceability; they are excluded from active opportunity and sponsor progress metrics. Their source content is retained separately in `sve_source_leads`. The cycle report was corrected to two provisional company leads and four unresolved source leads; its original and corrected values are preserved in a private audit event. No evidence of an open program, U.S. team eligibility, benefits or partnership was inferred from those URLs.

Replaying an exact retained candidate through the actual duplicate-detection path returned `duplicatePrevented: true`, with no new opportunity created and no extra search credit consumed.

## Resulting state

- Public published listings: **27**, unchanged.
- Pending company/opportunity candidates: **7** (five earlier research candidates plus two new provisional leads).
- Pending unresolved source leads: **4**, separate from company counts.
- Published SVE-verified companies: **0 / 100**.
- Newly published listings: **0**.
- Running cycles after processing: **0**.
- This discovery cycle: **3** reserved search credits.
- Internal monthly ledger: **5** reserved credits total (three discovery, two earlier connection-test reservations), leaving **995** under the configured internal 1,000-credit cap. This is an internal conservative allowance, not a claim about the provider's live account balance.
- All scheduled automation remains disabled. Search is paused again after the bounded test. Founder-confirmed free-plan settings are recorded; normal batch/retry/query-count settings and the original next-due timestamp are preserved.

## Verification

Executed successfully after the classification fix: both TypeScript checks, 16 SVE tests, 15 root tests, production frontend build, and the preview Worker bundle dry-run. New tests cover source-only classification, separation from company identities, public exclusion and administrator conversion into an unpublished candidate. Existing approval, duplicate, scheduling, budget, source security and account/media regression coverage remains in the repository.

Operational reports and alerts are available inside Sponsor Intelligence. The new source-lead controls are in Discovery. Authenticated founder acceptance of these controls and reliable Cron-trigger execution remain outstanding; completing this small live test does not establish public-beta or full production-automation readiness. The next inventory step is administrator review and permitted evidence gathering, not automatic publication.
