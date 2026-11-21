# Software feedback

The website /feedback page accepts suggestions, bug reports and other feedback from signed-in accounts. The browser calls submit_software_feedback. It validates title (3–120 characters), message (10–1800 characters) and category, enforces five submissions per account per hour, and uses a client-generated UUID for retry deduplication. Row-level security exposes only the submitter's own feedback; clients cannot edit synchronization fields.

Feedback is durably saved in public.software_feedback before it is queued for Notion. The feedback-notion-sync Edge Function copies only the title, category, message, submission ID and submission time. It never copies user IDs, account emails, passwords, codes or session tokens. Notion records start with Status = New; retries preserve reviewer status. Users should avoid including sensitive data in free text.

Database: https://www.notion.so/41f60d63f6288193b6cbd068bb5524ca
Data source: 41f60d63-f628-8197-bff8-000bbff88267
Cron job: sponsierra-feedback-notion-sync, every five minutes.
Authentication: private secret in Supabase Vault, sponsierra_notion_sync_secret. The handler contains its SHA-256 digest only. Notion credentials remain in the NOTION_INTEGRATION_TOKEN Edge Function secret.

Verified: RPC accepts a valid submission, duplicate UUID retries return one record, unauthenticated submission fails, another account cannot read feedback, and the labeled connection verification test reached Notion with HTTP 200. This integration test is retained as a clearly labeled tracker record.

The /card-designs route previews four alternatives without replacing the directory card design: A Clean accent, B Soft header, C Editorial, D Midnight. Sponsor details omit the decorative introduction, mission quote and Keep exploring block. Signed-out account navigation explicitly says Sign in.

## Guided feedback update

The selected Quiet split / Guided review concept is implemented as Experience → Details → Review. A feedback type is required, then a trimmed title of at least three characters and message of at least ten characters. No submit control is rendered on the first two steps. Back retains answers; only the final review step permits a signed-in submission. The existing RPC and Notion sync remain in use.

Browser checks passed for disabled incomplete steps, review content, Back retention and no premature submit control. Header theme and sign-in controls both measure 116×40 on desktop and 104×40 at a 390-pixel mobile viewport, with no horizontal overflow. TypeScript, production build and six public-data/application tests passed.
