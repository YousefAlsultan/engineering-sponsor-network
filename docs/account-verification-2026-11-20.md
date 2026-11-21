# Account verification — November 20, 2026

The site remains owner-private. All 27 source listings are unchanged; existing filters show 25 current listings by default.

Removed the rocket intro from the shell. Applied restrained pastel cards and a contour sidebar. The original card 01 image was absent from the cached conversation, so exact visual fidelity remains unverified.

Profile and settings require a Supabase session. Device-only profile loading and saving were removed. Cloud updates must return an actual updated row. Account-menu database requests run outside the authentication callback.

Passed: TypeScript, production build, six public-data/application tests, browser profile-to-account redirect, desktop directory overflow check, and database owner read/write and cross-account isolation tests. Test accounts were rolled back. Account creation, profile changes and sign-in produced the expected private activity queue records.

Supabase accepted a test sign-in email request to the owner. Email receipt, code verification, browser profile editing, session persistence, media uploads, logout and a second real account remain unverified.

Blockers: custom SMTP and a numeric-code email template are missing. No Edge Functions are deployed; the Notion worker source still needs service credentials and a schedule. No live Notion sync is claimed. Never send passwords, OTPs, session tokens or raw browsing history to Notion.

Sponsor link check found one link requiring review; no listing data was changed.
