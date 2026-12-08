# Sponsor Intelligence recovery — December 8, 2026

## Diagnosis

Before recovery: 403 internally reserved Tavily credits, 82 pending opportunities, 27 published listings requiring verification, zero completed reports and zero notification batches. Provider reconciliation was stale and is refreshed by the protected operational probe.

Historical retrieval failures: 53 inaccessible robots policies, 45 oversized pages (44 old extraction-limit errors plus one newer bounded-limit error), 15 access barriers, eight unsupported formats and six robots restrictions. Assessment history included 60 missing accepted identity/evidence results, 21 combined identity/team/geography/availability failures, and only two assessments with no mandatory failures. The latter still failed complete-report fields.

Root causes: single-source assessment discarded complementary facts; narrow sentence selection and exact program-name matching omitted useful evidence; legitimate nonportal application methods were rejected; source redirects and PDFs were unsupported; partial evidence could be lost if subsequent research failed; broad discovery accumulated low-quality employment, donor-request and aggregator leads.

## Changes

- Recovery mode suspends broad discovery. First Five selects ten ranked existing opportunities, preserves published-listing priority and requires five real reports before gradual discovery resumes.
- D1 enforces a 50-credit pilot ceiling and ten credits per candidate, including up to two extraction credits. These are maximums, not targets. Confirmed fractional extraction usage is reconciled; ambiguous failures retain the conservative reservation.
- Search and Extract share the existing account-wide allowance. Basic Extract batches up to five compatible URLs; only successful, provider-reported charges are reconciled. No advanced extraction or paid services are enabled.
- Failed policy/access checks never invoke Extract. Successful compliant oversized retrieval may use Extract. Robots redirects remain DNS/SSRF validated. Official PDFs up to 1 MiB can use Cloudflare's text conversion, never local execution or a paid document service.
- Cloudflare Workers AI uses `@cf/ibm-granite/granite-4.0-h-micro`. Input is bounded to 12,000 bytes, output to 2,200 tokens. Each inference reserves 100 neurons against a conservative 6,000-neuron daily application limit. Platform free-plan enforcement remains authoritative account-wide.
- Strict schema validation requires exact source URL and verbatim supporting quotes. Deterministic identity, engineering-team, geography, contradiction, availability and approval safeguards remain final gates. Unknown optional facts remain unknown.
- Partial evidence and missing-fact plans persist. Duplicate research purposes are suppressed; saved official-source alternatives are resumed in bounded invocations. Completed reports retain immediate persistence, five-minute notification grouping and Accept/Reject controls.

## Validation

Full Worker regression: 50 passed. Website regression: 15 passed. Both TypeScript checks, production build and Worker bundle dry-run succeeded. Ten focused recovery regressions also passed after follow-up refinements. Live model connectivity succeeded; anonymous processor and founder endpoints return 403 and 401 respectively. No production report target is satisfied by these fixtures.

## Operations and rollback

Migration `0008_recovery.sql` is additive and preserves existing records, counters, evidence and account data. New tables record the pilot, plans, queries, source frontier, extraction/AI caches and daily AI usage. Existing request records gain an operation discriminator. AI is added to the existing research Worker only. The main website, authentication, DNS, domain ownership and hosting remain unchanged.

Rollback: pause optional API spending (`searchEnabled=false`), then restore Worker version `81f83680-3dc9-4679-9cd7-e43c8e417ff4`. Keep `queriesPerCycle=0` until the recovery issue is understood. Additive tables can remain; never reset counters or delete evidence.

Official references: [Tavily costs](https://docs.tavily.com/documentation/api-credits), [rate limits](https://docs.tavily.com/documentation/rate-limits), [business integration terms](https://www.tavily.com/terms), [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [Granite model](https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/), [PDF conversion](https://developers.cloudflare.com/workers-ai/features/markdown-conversion/how-it-works/).

Costs: intended additional monthly charge $0 within current free plans. Tavily free allowance is 1,000 credits/month; basic Search costs one credit, basic Extract costs one credit per five successful URLs. Workers AI includes 10,000 neurons/day; the smaller internal reserve leaves headroom. This does not promise unlimited free capacity.

## Live rollout

Deployed to the existing research Worker serving sponsierra.com. Latest recovery deployment: `396a5d84-4f4d-464e-9346-9ecf09d5a47c`.

The protected provider probe returned actual Tavily plan usage 401/1,000 with 404 conservatively reserved locally at 22:01 UTC. At pilot start the conservative local counter was 405; the additional two reservations since the initial audit are retained, never reset. The pilot baseline is 405 and the total reservation ceiling is therefore 455, subject to the account-wide free cap.

Operation First Five started at 2026-12-08T22:03:05.855Z (5:03 PM Eastern), run `bbaf41b2-396a-4fff-8434-7753cb12029a`. Ranked candidates: OSH Cut, Onshape, Elecrow, PCBWay, Altium, Dassault Systèmes, Altair, JLCPCB, maxon and Siemens. Selection uses official-source relevance, existing evidence, accessibility, incomplete-field cost and published-listing priority. It is not a claim that these ten programs are verified.

No fabricated production data was added. No production report, notification or approval is claimed merely because automated tests passed. Email-provider acceptance and actual inbox receipt must be reported separately.

The initial live pilot exposed that the model omitted required quote fields when given only prose instructions. It was prevented from publishing anything. The integration now sends the actual JSON Schema in `response_format`, validates the returned shape, omits individually unsupported facts, and rejects results with no grounded claims. A live schema-constrained provider probe succeeded. Actual model neuron/token usage is recorded separately from conservative reservations by migration `0009_ai_metering.sql`.

At the pilot baseline, conservative remaining monthly capacity was 595 credits. Proportional planning ceilings are approximately 219 for pending reports, 159 for published verification, 100 for extraction, 80 for missing evidence and 37 held in reserve. Extraction/missing-evidence spending is a subcategory of the same candidate and global ledger, never an additional allowance. The current pilot may consume at most 50 total credits across these purposes.

## Latest observed status

Final validated Worker deployment: `5d7b560f-47a4-46c4-8708-afed4253ff26`. All 27 published listings remain stored. Public website, session and sponsor endpoints returned 200; unauthenticated founder access remained blocked (401).

At the latest live checkpoint: pilot running, 5/50 reserved Tavily credits consumed, 410/1,000 conservatively reserved monthly (590 remaining). Three validated AI analyses were cached; 15 inference reservations total 1,500 neurons against the 6,000 daily internal cap. Metered calls after metering deployment consumed approximately 45.93 neurons; earlier attempts remain covered by conservative reservations, so 45.93 is not a complete day total. Additional native connectivity probes consumed less than one neuron outside this application meter.

Completed genuine reports: 0/5; awaiting approval: 0; notification batches: 0. No real report email delivery is claimed. Missing U.S./engineering-team eligibility and conflicting independent evidence remain unresolved. The autonomous source frontier, follow-ups, 50-credit pilot stop and per-candidate limits continue on Cloudflare independently of Codex. Broad discovery remains paused until five genuine reports qualify. No founder research is required; no artificial publication or email was used to satisfy acceptance criteria.

Second full Worker regression also passed 50/50. The additional source-version regression passed, confirming that newer retrievals supersede prior versions of the same source while conflicting independent sources still prevent verification. Website tests passed 15/15 and production build succeeded. Targeted type checks passed after final changes.

Assessments at this checkpoint:
- Research engine repaired: NO — repair deployed, productivity acceptance target still unproven.
- Tavily credit controls verified: YES — atomic accounting tests and live ledger checks passed.
- AI-assisted evidence analysis operational: YES — validated real source analyses are stored.
- Immediate report delivery operational: NO — automated persistence/notification tests pass, but no genuine pilot report has yet reached live delivery.
- Operation First Five: 0/5, in progress.
- Pilot credits consumed: 5/50 at checkpoint.
- Additional monthly cost: estimated $0 within current free limits; no paid plan enabled.
- Ready to resume broad discovery: NO.
- Founder manual research required: NO.

Provider reconciliation at 2026-12-08T22:14:02.446Z returned Tavily account usage **401/1,000** (599 provider-reported credits remaining), unchanged from the earlier live probe. The local safety ledger remains **410/1,000**, leaving **590** available under the more conservative gate. Therefore the pilot's 5 credits are reserved exposure, not a claim that the provider charged five new credits. No counter was reset. Four validated AI analyses were cached by this checkpoint; metered post-instrumentation usage reached 90.07 neurons, still within the conservative 1,500-neuron reservation. Completed reports and notification batches remain zero.
