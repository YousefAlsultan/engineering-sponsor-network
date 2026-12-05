# Cloudflare account-code delivery

The founder selected sponsierra.com for email only on December 5, 2026. This does not authorize moving the website, changing its forwarding, or purchasing a plan.

Prepared AUTH_EMAIL Workers binding, generated matching types, and a server-only adapter using no-reply@sponsierra.com. Adapter sends a single six-digit code with text and HTML alternatives and redacts provider failures. Mock tests cover successful delivery calls, disabled sending, invalid codes/recipients and failure handling. No real email was sent; this adapter is not yet wired into a challenge/session implementation. The five-minute expiry stated in the template must be enforced by that future implementation, with hashed challenges, resend/attempt limits and atomic single use. Authenticator-app MFA remains separate from email verification/recovery.

## Verified blockers

- Connected Cloudflare account has zero DNS zones. Email Sending limits report recipient_mode=verified_only, with quota and usage unresolved (null).
- Cloudflare documentation requires Cloudflare DNS for Email Service. Sponsierra.com currently uses nsc1–nsc4.squarespacedns.com. DNS TXT lookup shows v=spf1 -all. A standard MX lookup returned no MX answer. These public lookups are not a complete DNS backup.
- Moving DNS management requires a full export of current Squarespace records and forwarding configuration, a reviewed import and rollback plan, then specific authorization for the nameserver change. Existing web routes must be preserved. No zone, nameserver or DNS records were changed by this work.
- Workers Free sends only to verified destination addresses. Sending to arbitrary signup addresses requires Workers Paid. No upgrade was made, and a guaranteed account-wide $5 ceiling remains unresolved.

Sources checked:

- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
- https://developers.cloudflare.com/email-service/platform/pricing/

## Profile media update

Added preview, Remove and Undo controls to profile and cover uploads. Removing updates the draft immediately; Save persists an empty photo URL through the existing authorized profile update. Pending decoding is invalidated on removal so a late result cannot restore the picture. Save waits for image processing. No stored source images are deleted, preserving migration rollback data.

Browser QA used a temporary local fixture: both previews disappeared on removal and both returned on Undo. Fixture and temporary route were removed before packaging. File-chooser upload automation was blocked by the Edge extension's file URL permission; no browser security settings were changed. No real account writes were performed during QA.
