# Migration baseline comparison — December 5, 2026

## Verified sources

- GitHub main: 2a9f1ea884db984d62a068b0979db7174b6f669e (fetched from GitHub before comparison). Older profile prototype and Node-based applications endpoint with Notion/local-file storage.
- GitHub checkpoint/2026-11-21-accounts-notion: f86dd2c873f30b2485d4fe94e41bf3ac55322a5d. Adds Supabase accounts, protected profile UI, storage/profile schema, Notion account sync, contour sidebar and selected card styling. Switches Next.js to static export and removes the old Node applications route.
- Current Sites version 19: 18bac2668456010ac2bfb11a35100ef06e5e4f36. Adds account saved sponsors, guided authenticated feedback and its Notion sync, animated cloud, card alignment/list fixes, profile image drop zones, verified OSU badge/trial logic and student text updates. This source matches the local migration branch starting commit.

Whitespace-insensitive comparison is necessary: line-ending differences inflate ordinary Git statistics. The checkpoint changes 39 files versus GitHub main; Sites v19 changes another 25 files versus the checkpoint. The public sponsor JSON has no whitespace-insensitive difference across main and Sites v19.

## Baseline decision

Use Sites v19, commit 18bac2668456010ac2bfb11a35100ef06e5e4f36, as the application baseline. Preserve earlier references for audit and rollback; do not reset the migration branch to the older GitHub main. The existing local migration/cloudflare-clerk branch starts at this baseline. The plan remains a local uncommitted document; no GitHub migration push or merge is claimed.

Retain the old applications route and validation model as requirements/reference material, not as a deployable Worker implementation: it uses Node filesystem storage and Notion and lacks the target identity/authorization model. Build an authenticated Worker equivalent only when actual sponsor delivery rules permit applications. Static Sites hosting cannot execute the old Node route.

The current baseline still contains obsolete student payment/trial restrictions. The founder has explicitly requested free student and organization features, with only the verified OSU badge retained. That change belongs in the migration implementation and is not yet complete.

## Domain verification

Live HTTPS request to https://sponsierra.com returned HTTP 302, Server: Squarespace, Location: https://www.theframeworkscompany.com/project-shutdown. Following redirects returned HTTP 200 at that destination. Apex DNS returned 198.185.159.144, 198.185.159.145, 198.49.23.144 and 198.49.23.145; authoritative nameserver information is Squarespace DNS.

The separately hosted ChatGPT Site URL is https://engineering-sponsor-network-yousef-preview.yousefalsultan.chatgpt.site . Domain forwarding is not evidence that any GitHub branch serves sponsierra.com. No domain, DNS, forwarding or hosting change was made. Migration publication remains scoped to the ChatGPT website only.

## Required cutover and rollback gates

Keep Notion and Supabase intact. Before replacement: export and verify protected scoped backups including media, reconcile records and stable identity mappings, test registration/login/logout/recovery and migrated-user ownership, verify account/organization/admin isolation, profile/saved-sponsor/feedback/media operations, directory/search, mobile layouts, and production build/deployment. No tests in this document establish migration completion.

Retain Sites v19 and its deployment archive as the pre-migration frontend rollback point. Retain original source data, auth configuration, media, and synchronization job definitions. Capture and reconcile replacement writes before reverting; do not lose new user data. Do not stop original jobs until successful cutover and a reviewed operational rollback plan. Do not delete original projects/databases.

Retirement readiness: NO. Migration end-to-end checks and complete protected backups remain outstanding. Clerk access was previously blocked and must be reverified; installed tool availability alone is not proof of connection.
