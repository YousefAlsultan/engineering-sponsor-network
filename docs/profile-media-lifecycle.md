# Profile picture storage lifecycle

The founder requested no storage of discarded pictures. Current website account storage remains Supabase; the Cloudflare migration is staged separately.

- Dropping or selecting an image prepares it in browser memory. No upload happens until Save. Removing it before Save leaves an empty draft and never uploads those bytes.
- Save uploads new pictures to immutable, random object names, then updates the owner-scoped profile with a compare-and-swap on previously loaded photo URLs. A competing photo change fails rather than silently overwriting it.
- After the profile update, cleanup reads authoritative current photo URLs and uses the Storage API to delete superseded/removed objects. It never deletes a file still referenced by either current photo field.
- Failed or partially successful uploads and failed profile writes trigger cleanup of newly staged objects. After an ambiguous network reply, current database references are checked first so an actually committed photo is preserved.
- Failures are visible with Retry photo cleanup. Cleanup object keys (never image bytes) are retained in browser local storage when available, and loaded on the next visit. Cleanup also retries on the next Save. No always-on background cleanup service is claimed.
- Ownership, bucket and project origin are checked before deletion. Existing Storage RLS policies were read and confirm owner-only INSERT/SELECT/UPDATE/DELETE. No RLS or database schema changes were needed.

Tests cover discarded drafts, removals, replacement, failed saves, partial upload failures, lost save responses, failed deletion/retry, ownership and active-file protection. They use a simulated storage adapter; no real user image was deleted during testing.

Existing migration backup copies are not a live mirror. Before Cloudflare cutover, reconcile source references and prune staged R2 copies whose source photos were removed; do not reintroduce deleted pictures from an old snapshot. No backup purge was performed by this change.
