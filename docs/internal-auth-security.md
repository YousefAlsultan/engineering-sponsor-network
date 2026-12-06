# Internal authentication migration — staging specification

Historical staging specification, superseded by cloudflare-production-audit-2026-12-05.md. The founder subsequently authorized a fresh database, no old-user import, removal of all old runtime providers and preparation of sponsierra.com. The current backend is implemented and locally tested, with public registration still disabled pending live release gates.

The founder replaced the Clerk target with Cloudflare-hosted authentication on December 5, 2026. This is not a completed authentication implementation. Live Supabase access remains unchanged. No domain or DNS changes are authorized. The ChatGPT website now includes a non-collecting account setup preview at /account/security, linked from /account. Its disabled inputs prevent anyone from submitting real passwords to an unfinished backend. The temporary Clerk provider and preview were removed from the frontend. No Clerk application or credentials were deleted.

Use Better Auth (pinned 1.7.29) on Workers with D1 rather than writing a new session or TOTP protocol. The isolated auth-worker package currently contains password policy, breach-check and salted scrypt credential primitives, plus a fail-closed staging entrypoint. These are not connected to account creation or D1. Its wrangler configuration intentionally disables public endpoints and AUTH_ENABLED. Do not deploy until the implementation and tests below exist.

## Required implementation and acceptance gates

- Email plus 12–128 character passphrase (updated at the founder's request); confirmation on signup/reset. Mandatory MFA is required before access. Allow spaces, paste and password managers. Printable ASCII restriction follows the founder's explicit preference; it is stricter than NIST's recommended Unicode support and is not an extra security guarantee. No forced character mixtures or periodic changes.
- Reject known compromised/common/context-specific secrets before storing credentials; breach-service failures block creation/change with an actionable message. Current prefix lookup is tested with mocks, not live accounts. Add a local common/context blocklist and bounded streamed response before production.
- Prefer Argon2id at OWASP parameters. Workers currently does not implement native Argon2. Evaluate native scrypt at an OWASP-listed equivalent parameter set (for example N=32768,r=8,p=3) with unique random salts, versioned parameters and timing-safe verification. Benchmark in actual Workers; never lower cost merely to pass a free-tier CPU limit. Budget and runtime feasibility are cutover gates.
- Map the credential column to credential_digest. Naming is descriptive, not protection. Never store plaintext/reversible passwords, confirmation values, hashes or TOTP seeds in Notion or logs.
- Verify email before authenticator enrollment; require successful TOTP enrollment before any application data access. Existing source identity must be linked only after verified ownership, preserving legacy UUIDs. Do not merge by unverified email or migrate existing sessions.
- Standard RFC 6238 enrollment, local QR generation, encrypted TOTP seeds using a Worker secret stored separately from D1. Test Google/Microsoft Authenticator compatibility; Duo only where standard TOTP is supported, not Duo Push.
- No authenticated application session until second factor succeeds. Enforce this on every Worker resource, not just navigation. Test replay resistance, parallel requests, expired/wrong codes, challenge expiry and lockout. No trusted-device MFA bypass initially.
- Single-use recovery codes, protected storage, atomic consumption, and recovery requiring a fresh MFA enrollment where appropriate. Email password reset must not bypass existing MFA. Sensitive changes require recent authentication and session revocation.
- Secure HttpOnly SameSite cookies; explicit trusted origins, CSRF checks, session expiry/revocation, generic account-existence responses, per-account and per-IP throttling backed by authoritative storage. No tokens in localStorage. Redact request bodies, cookies, reset URLs and QR secrets from observability.
- Configure a verified email sender for verification/recovery, explicit origin and durable secret/key rotation plan. No production sender is currently configured for this Worker.
- Full local and deployed-staging end-to-end checks, authorization isolation, restored backup test and rollback plan before changing the website. Keep Supabase and Notion intact.

HTTPS protects transport. Server-side verification and at-rest protection are not end-to-end encryption; application-content E2EE would need a separate key and recovery design.

## References checked

- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/
- https://better-auth.com/docs/plugins/2fa
- https://better-auth.com/docs/concepts/database

The requested $5 total Cloudflare ceiling is still not enforced. No paid plan or public deployment was enabled by this work.
