# Cloudflare production-readiness audit — December 5, 2026

Subsequent release: the domain cutover completed and an owner-only account trial is now enabled. Public registration remains unavailable. See [current annotation release notes](annotation-changes.md); the disabled-registration findings below record the earlier audit checkpoint.

Result: Cloudflare-only application runtime prepared and deployed to the workers.dev preview. Full production readiness is NOT confirmed. Public registration and email sending remain disabled. Do not retire the original Supabase or Notion services yet.

The founder's latest instruction supersedes importing old users: start fresh and keep originals/backups. No original service or records were deleted. The old migration database and media bucket remain separate archives, not live dependencies.

| Check | Verified result | Limit |
| --- | --- | --- |
| New account database | sponsierra-accounts-v2, a0f397dc-a5c6-4891-81f1-eb00e7559dbd; auth, profile, affiliations, memberships and application-data tables created | Zero real users/profiles/affiliations/memberships imported or created in the remote database |
| D1 integrity | quick_check=ok; foreign_key_check returned no violations | Fresh database, not reconciliation of old user records |
| New media storage | Private sponsierra-media-v2; remote listing empty | Old pictures deliberately not attached to new accounts |
| Original migrated avatar | 20,244 bytes; SHA256 985d47fec3d707178e85224cfa89f76cf928cd31925f8f054810b620f887c2af | Retained in old archive bucket |
| Original migrated banner | 41,083 bytes; SHA256 7a787b161034a7300b315ab0471ac660a6cd30a5f520a9c4e017bbe00f1bb224 | Retained in old archive bucket |
| Registration/verification | Local end-to-end test passes password confirmation, verified-email requirement and code delivery to a local mail simulator | Real delivery through Cloudflare has NOT been verified |
| Password storage | Salted scrypt N=32768,r=8,p=3; timing-safe verification; credential_digest column; 12–128 printable ASCII characters; local common-password blocklist | Live Workers free-plan KDF CPU/concurrency benchmark remains a release gate |
| MFA | Local bundled-Worker test passes RFC 6238 TOTP enrollment, independent code generation, replay rejection and recovery-code single use | No human authenticator-app device enrollment was performed |
| Sessions | Local test passes sign-out, password-reset revocation and denial of pre-MFA sessions after enrollment; assurance is tied to session ID and expires after 12 hours | Cookies are HttpOnly, Secure on HTTPS, SameSite=Lax; no tokens exposed in browser responses or localStorage |
| Permissions | Local tests reject cross-origin writes, unauthenticated/MFA-incomplete data access, another account's media key and non-admin access; client-supplied owner IDs do not control backend ownership | Admin requires a verified email matching the private ADMIN_EMAIL binding |
| Affiliations/memberships | Local tests verify university/organization affiliations and free membership for new accounts | Self-declared affiliation is not university-verified status |
| Pictures | Local real R2 binding test verifies byte round-trip, rejects active-file deletion and physically removes a picture after profile removal | Hourly sweep retries abandoned uploads; existing archive backups remain preserved |
| Feedback/saves | Local tests verify per-account saved sponsors and D1 feedback persistence | Live real-user writes intentionally not exercised while registration is disabled |
| Runtime providers | Removed frontend SDK/client and production environment keys for Supabase; no Notion or Clerk calls; optional OAuth connectors excluded from Worker bundle; library telemetry disabled | Better Auth is self-hosted code, not an external auth service |
| Sponsor listings | All 27 public records remain in the static export | Official program links are external links, not runtime integrations |
| Deployment | Cloudflare Worker sponsierra-app, native assets, fresh D1/R2 bindings, private secret bindings and hourly media sweep | Live /api/status returns provider=cloudflare and ready=false |
| Domain | Cloudflare zone active; apex and www attached to Worker; actual HTTPS requests return the new application and Cloudflare status API | Some browser/DNS caches still return the previous forwarding page; www rendered the new account page in the browser |
| DNS backup | Full authenticated Squarespace DNS view recorded in domain-dns-rollback.json; protected local copy has matching SHA256 | Original DNSSEC is enabled; its transition requires confirmation before temporary weakening |
| Billing | Dashboard shows Workers Free active; observed cost $0.00, with no usage data yet available; R2 billing-enabled plan remains unchanged | No guaranteed account-wide cap; R2 remains pay-as-you-go beyond its free allowance |

Fresh D1 storage observed: 204,800 bytes; old archive D1: 372,736 bytes. Original archived R2 images total 61,327 bytes; new R2 bucket is empty. Native static assets are approximately 6 MB and are served by Workers Assets, not R2. These measured storage quantities are below the documented free allowances. This is not a promise about future traffic or the final invoice.

## Required involvement and release gates

Publication verification: ChatGPT Site version 24 was successfully published from commit `113d19a50517e6aedcd47dcd7cbb0071b80ae662`. Its same-origin proxy serves the independently deployed Cloudflare Worker. Actual HTTP checks against both public URLs returned 200 for `/account`, `/directory`, `/api/status` and `/api/session`; status reports Cloudflare and registration disabled. Browser checks confirmed the setup explanation on the account page and a signed-out gate on Saved sponsors. GitHub branch `migration/cloudflare-only` was pushed and its remote SHA matched the published implementation. The ChatGPT address still uses Sites for its public address/proxy; application authentication, database, media and feedback use Cloudflare only.

Latest Worker deployment returned success with etag `9326839c88f2f75fe1e20c43bd13f9ebf0cd9a6271f1fd9a65d729a686c35c73`. Registration remains disabled, so none of these checks constitutes live production account-flow verification.

1. Domain cutover completed after explicit user confirmation: removed old DNSSEC configuration, verified old DS absent, saved finley.ns.cloudflare.com and sharon.ns.cloudflare.com at Squarespace, confirmed Cloudflare zone active and both hostnames returning the new API over HTTPS. Enabled Cloudflare DNSSEC and saved its new DS at Squarespace (2371 / 13 / 2 / 0D26A38CF111BB07B4FDA9685880C7F28077CEDC4B11FEA829A4C64A8720315D). Public DS matches and Google DNS reports authenticatedData=true. Cloudflare's DNSSEC status checker still reports pending; its resolver has cached the earlier unsigned answer. Registrar, ownership, domain lock and renewal were not changed. Allow caches to expire before claiming universal propagation.
2. Email: sponsierra.com is now onboarded, and Cloudflare's DNS fix/status API reports ready with no errors. The owner's destination address is verified. Actual inbox delivery and application account-flow verification remain outstanding. Workers Free permits only pre-verified recipients; public signup emails require Workers Paid. No paid upgrade is authorized by the free-tier request. Public registration must stay disabled until this conflict is resolved.
3. Authentication: an isolated temporary Cloudflare Free Worker successfully ran the exact scrypt parameters once and returned a 32-byte digest. Its wall-clock timer reported zero (not useful CPU measurement); concurrency and CPU-budget behavior remain unverified. The disposable probe was removed; no production user data was created. Complete live email verification, recovery and authenticator enrollment tests before setting AUTH_ENABLED and EMAIL_ENABLED true. Also verify all account origins, including www, during that release gate.
4. Billing: verify metered usage once dashboard reporting becomes available. Alerts are not an account-wide hard stop; no $5 cap or guaranteed-zero invoice is claimed.

## Backups and rollback

Original Supabase/Notion services, staged old D1/R2 archives and DPAPI-encrypted exports remain intact. Existing ignored legacy environment configuration was archived outside the repository without reading or printing it. A newly generated backend secret was saved in a restricted DPAPI backup and its restored SHA256 matched the deployed input. DPAPI recovery requires the same Windows user; arrange an independently protected portable key backup before production launch.

The previous ChatGPT Site version 23 remains a rollback target with its archive. Rollback to that version intentionally restores the older Supabase-based runtime, so it is an emergency fallback rather than a Cloudflare-only release. Original services must remain available for that option. Cloudflare Worker code versions and Git history preserve source rollback; database state must be handled separately. D1 Time Travel is automatically available for 7 days on Workers Free. No destructive restore was performed on the remote database.

The new database is empty and its complete creation schema is checked into auth-worker/migrations. Local end-to-end tests recreate that schema in an isolated D1 instance. Never point local tests at production bindings.

Retirement decision: NO for Supabase and NO for Notion at this stage. Their removal from runtime does not prove production account readiness or complete the domain/email cutover. Do not delete them.

Sources checked:

- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/email-service/platform/pricing/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
