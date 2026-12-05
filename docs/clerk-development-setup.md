# Clerk development setup

CLI authentication succeeded for the founder account. Linked existing application: app_3N1qoqXGTOvOVhUjCEtoQ0iRRG9 (SponSierra), development instance ins_3N1qooLexHpW30FRR8557uxsp0H. No new application or production instance was created. Development keys were written by the Clerk CLI to ignored .env.local; never print or commit that file. Clerk MCP was registered for Codex; server sign-in/reload may still be needed independently of CLI login.

The CLI installed @clerk/nextjs initially. Production build failed because its server actions cannot be exported as static files. Replaced it with pinned @clerk/react 6.20.1, client provider and /clerk-preview. Removed unused generated proxy and catch-all auth routes. The production static export now passes with 41 pages. Browser verified both the branded sign-in and registration forms render. No application user was created, imported or signed in during these form checks. The current Clerk registration configuration includes a password; passwordless email-code configuration and full session tests remain pending.

Existing /account, profile, saved-sponsor and feedback authorization still use Supabase. This is an isolated development connection test, not a migration cutover or production security verification. A verified Worker backend, immutable old-to-new identity map and source backups are prerequisites to changing protected data access. Do not deploy the preview as a completed migration or attach sponsierra.com.

Clerk's init started its skills installation subprocess but completion has not been confirmed. MCP installation completed via clerk mcp install --client codex --json. Preserve the original data and deployment for rollback.
