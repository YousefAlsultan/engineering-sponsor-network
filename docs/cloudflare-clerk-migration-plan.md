# Cloudflare and Clerk migration plan

## Confirmed scope

- Apply only to the existing ChatGPT-hosted website. Do not attach sponsierra.com or change its DNS, forwarding, registrar, or hosting.
- Initial platform administrator: the verified account belonging to yousefsultan101@gmail.com only. Platform roles must be server-controlled.
- Student and organization features are free. Remove Student Plus promotion, paid posting gates, and OSU trial benefits. Retain a verified OSU email badge, based on verified identity rather than editable profile data.
- Preserve existing sponsor data and designs. No payment activation or automatic sponsorship-verification jobs.

## Audit evidence

- Existing source is a Next.js static export, with output directory out and a Sites hosting manifest. The frontend must remain on its current host; authenticated data operations will use a separately secured Workers API.
- Existing D1 database sponsierra-db (57b14a09-cb33-4656-9997-c28d7c355f2f) is accessible in account c85619c1eacde6ec38ece358f9dfaf66, region ENAM; reported user table count: zero.
- Latest read-only Supabase count: 1 user, 1 profile, 1 affiliation, 1 membership, 1 saved sponsor, 3 activity records, 0 posts, 0 software-feedback rows, 3 Notion account queue records, 2 storage objects. These counts must be refreshed at migration time.
- Clerk tools are installed but get_application currently returns USER_NOT_LOGGED_IN. Existing application app_3N1qoqXGTOvOVhUjCEtoQ0iRRG9 cannot yet be verified. No duplicate application should be created.
- Full Notion inventory, protected backups, media downloads and reconciliation remain pending. No backup completion is claimed.

## Execution and cutover sequence

1. Complete source, Notion, storage, job and policy inventory. Export scoped project data and media to a restricted backup outside the public repository; omit sessions/refresh tokens and credentials. Verify backup readability and hashes.
2. Verify the existing Clerk application and its environment. Inspect available verified-email migration procedures, organization controls, keys and permitted website origins. Present the precise identity mapping and cutover configuration before replacing auth.
3. Implement D1 schema, immutable legacy-ID mappings, Worker API authorization, private R2 uploads, scoped admin roles, audit logs and exports on the migration branch. Do not alter existing source systems.
4. Import data with idempotent scripts and reconcile source counts, relationships, metadata and media hashes. Preserve unmapped fields in protected archives.
5. Integrate Clerk and the Worker API into a non-production preview. Test identity ownership, re-verification, session lifecycle, account isolation, organization admin boundaries, upload validation and admin restrictions.
6. Run automated tests, type checking, linting and production build. Validate existing sponsor directory, saved sponsors, profile, feedback and mobile layouts. Review source changes before merge/deployment.
7. Publish only the tested ChatGPT website configuration, with no domain changes. Keep original data and the previous deployment available for rollback. Switch off old synchronization jobs only at successful cutover, after capturing their configuration.

## Rollback

Retain the exact existing deployment/source commit, original Supabase/Notion data and job definitions. Restore the prior frontend and its original Supabase connection if cutover fails. Record any new Clerk/D1 writes during the cutover window for reconciliation before a rollback; do not discard user writes. Never delete original projects or databases automatically.

## Current retirement readiness

NO. No records or media have been migrated, Clerk access is blocked, and production independence has not been tested.
