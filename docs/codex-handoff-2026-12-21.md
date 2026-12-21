# Codex handoff: sponsor-card alignment

Date: 2026-12-21

The user reported that support-type icons on sponsor cards were not aligned across cards and could overlap text. The card grid in selected-design.css had four fixed tracks, but VerificationLabel adds a child before the icons.

A CSS fix was saved in commit 6906938 on feature/milestone-1-1-sponsor-verification. Review that commit for the exact changes. It has not been published or verified on the live site.

Deployment attempt: the Cloudflare Worker was manually deployed and had no connected Git repository. The user authorized the GitHub integration, but asked to leave deployment alone before the Cloudflare connection was submitted. No new Cloudflare API token or repository connection was created by the assistant.

The unsubmitted connection dialog had the feature branch selected, with pnpm run build and a Wrangler deploy command using --keep-vars. Its Connect action would create a broadly scoped API token. Do not assume the connection or deployment succeeded; check the current settings and existing deployment procedure before proceeding.

Next: test cards with and without verification labels at desktop and mobile widths. If deployment is later requested, preserve the authentication secret and verify the live result afterward.
