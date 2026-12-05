# Migration progress — December 5, 2026

## Completed and verified

- Existing D1 database only: sponsierra-db, 57b14a09-cb33-4656-9997-c28d7c355f2f. Created schema from migration/d1/001_initial.sql after verifying no application tables existed.
- Imported 27 companies and sponsor opportunities from current Notion rows, with stable sponsor IDs matched to the current website snapshot; original Notion URLs, metadata and original fields retained. No pagination remained on the 27-row query.
- Imported 1 application user (original Supabase ID, no Clerk ID yet), 1 profile, 1 saved sponsor and 3 activity records.
- Archived 40 source records in D1 migration_sources, including the original account/profile/affiliation/membership/queue records, all 27 sponsor rows and 2 storage metadata records. Compared all original JSON payloads inside Cloudflare: 40 expected, 40 stored, zero mismatches. An earlier response-display truncation caused a false mismatch, corrected by server-side full-string comparison.
- D1 foreign_key_check returned no violations; quick_check returned ok. Media catalog has 2 pending objects; bytes have not yet transferred.
- Created DPAPI CurrentUser-encrypted backups under LOCALAPPDATA/SponSierra/migration-backups, outside the repository with restricted directory ACL. Verified each encrypted backup by decrypting and comparing SHA256. No password hashes/session tokens/refresh tokens or API keys are in these exports. Backups must still be extended to include media bytes and full source schema/job configurations before cutover.
- Additional scoped Notion inventory: 4 Sponsorship Applications rows, 1 Student Accounts row, 2 Software Feedback rows. Retained in the second encrypted backup. These operational records have NOT yet been normalized/imported into destination business tables. Supabase posts and feedback tables are empty; this does not mean Notion feedback is empty.

## Outstanding blockers and remaining work

- R2 API returned 403: enable R2 in the Cloudflare dashboard. Do not activate paid plans automatically. Media transfer and authorization tests remain pending.
- Founder specified a maximum Cloudflare budget of $5/month. No billing limit was set. Spend-policy endpoint requires additional billing permissions; current connector returned an authentication/scope error. Cloudflare documented usage-block policies cover Workers/Durable Objects, not an account-wide cap for D1 and R2. Account budget alerts do not stop spending. Do not treat a Workers cap or alert as a guaranteed total $5 ceiling.
- Clerk user migration, verified external-ID mapping, email-code configuration, Worker API authorization, R2 access validation, admin dashboard, frontend provider/data cutover and end-to-end tests remain incomplete.
- Normalize remaining Notion operational records and audit other SponSierra-only operational sources; preserve relationships without merging records by unverified email alone. Preserve test records with labels/status rather than treating them as real applications or feedback.

## Cutover safety

No frontend deployed, no DNS or sponsierra.com changes, no original records deleted, no original jobs stopped. Existing frontend still uses Supabase/Notion. Schema creation and imports are staged in D1 without a public API. Re-run source inventory and reconcile changes immediately before eventual cutover. Preserve Sites v19 and original stores for rollback, including any writes accumulated during staging.

## Subsequent R2 verification

The founder enabled R2. Created private Standard-class sponsierra-media in ENAM; did not enable public access or change domains. Downloaded both original profile images into the ACL-restricted local backup directory. Avatar: 20,244 bytes, SHA256 985d47fec3d707178e85224cfa89f76cf928cd31925f8f054810b620f887c2af. Banner: 41,083 bytes, SHA256 7a787b161034a7300b315ab0471ac660a6cd30a5f520a9c4e017bbe00f1bb224. Uploaded both under profiles/<original user ID>/ and fetched each through the authenticated R2 API. Both destination objects matched the source byte-for-byte. Marked D1 media catalog entries verified. Frontend retrieval authorization and reference switching are still pending; the website continues using original media URLs.

The additional 7 scoped Notion operational records were also copied into migration_sources as a lossless archive; destination business-table normalization is still pending. The backup includes these operational records as well as the current sponsor rows. No operational archive records have been deleted or filtered as test data.

The $5 account-wide budget remains unenforced; no billing limit or subscription upgrade was applied. R2 enablement alone is not proof of a spend cap.

Retirement readiness: NO for both Notion and Supabase.

## Authentication direction changed

The founder requested Cloudflare-hosted authentication instead of Clerk. The old Clerk migration plan is historical; follow internal-auth-security.md. Removed the temporary Clerk frontend provider, package and preview. Existing Supabase sign-in and access controls remain active. Added a non-collecting setup preview at /account/security, linked from /account. Password fields and registration are deliberately disabled. No internal account endpoint was activated, and the UI does not imply it is available. Salted native scrypt verification, requested password policy, breach-prefix lookup and fail-closed staging tests pass locally. Full Worker authentication, verified mail delivery, mandatory MFA, recovery and end-to-end cutover tests remain unimplemented. Do not claim those tests or migration succeeded.
