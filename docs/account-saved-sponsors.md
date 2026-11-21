# Account saved sponsors

The heart on sponsor cards in Discover, the directory, Smart Match and card previews saves to `public.saved_sponsors`. `/saved` displays that account's shortlist, including any archived listings the user saved. Search and support filters work within the shortlist. The old shared `sponsierra-saved` browser key is deliberately not imported because its owner cannot be determined on shared devices.

The table uses a composite owner/sponsor primary key, cascading account deletion, and owner-only select/insert/delete RLS. Anonymous clients have no grants; updates are not granted. Frontend uses only the existing publishable client key. No saved sponsor data is copied to Notion.

The shared provider clears records on account changes and sign-out, reloads on focus, blocks repeat clicks while a write is pending, validates the current user before writes, and only updates the heart after database success. Signed-out saves explain that nothing was saved and link to sign-in. Failed list loads can be retried from `/saved`.

Schema source: `docs/account-saved-sponsors.sql`; hosted migration: `account_saved_sponsors`. SQL transaction verification covered owner insert/delete, deduplication, forged ownership, cross-account reads/deletes, and anonymous grants. Test rows were rolled back.
