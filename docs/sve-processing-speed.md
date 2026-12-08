# Faster processing — December 8, 2026

Research now uses the existing minute trigger instead of the five-minute trigger.
Each invocation still processes at most one leased job, so a queue can advance up
to five times faster without increasing per-invocation CPU/subrequest exposure.
The separate five-minute trigger performs delivery checks only. No new triggers,
plans or services were added; notification checks still run after minute research.

The fourteen-day cycle, source restrictions, verification requirements, 1,000-credit
monthly cap and verification reserve remain unchanged. No cycle was restarted.
One candidate with evidence confidence 90 was given an earlier recheck instead of
waiting until December 10; the previous due time is preserved in the audit log.
Confidence is not completion percentage, and the candidate is not published.

At diagnosis there were no queued jobs: 268 had finished and 134 had failed.
Common failures were inaccessible robots policies (50), oversized source pages
(44), blocked sources (15), unsupported content types (8) and robots exclusions
(6). These are evidence/access problems, not merely slow processing. The timing
change does not make those sources verifiable or promise a report completion time.

Validation: Worker TypeScript check and deployment bundle passed. A targeted
integration test executed the actual scheduled handler, confirmed that the minute
trigger advanced exactly one job, and confirmed that the five-minute delivery-only
trigger did not process a second job or consume search credits.

Rollback: restore the previous handler mapping or Cloudflare Worker version
`57163124-00b8-41ce-af94-f567638491fd`. No schema changes are required.
