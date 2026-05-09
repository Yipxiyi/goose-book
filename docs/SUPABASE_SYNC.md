# Goose Book Supabase Sync

Goose Book cloud sync is an optional official service. Users can keep all data
local, or sign in to sync through the Goose Book Supabase project.

## Environment

Set these variables in local development and in Cloudflare Pages:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SUPABASE_AUTH_PROVIDERS=google,apple
```

Only the publishable key is used in the browser. Never expose a service role key.
`NEXT_PUBLIC_SUPABASE_AUTH_PROVIDERS` is a comma-separated allow list for the
Google / Apple sign-in methods that are enabled in Supabase Auth. Goose Book no
longer exposes email Magic Link in the product UI.

## Database

Apply `supabase/migrations/202605090001_goose_book_official_sync.sql` to the
Supabase project. The migration creates `public.user_snapshots`, enables RLS,
revokes anonymous table access, grants authenticated client access, and adds
owner-only policies for select, insert, and update.

The app stores one JSON snapshot per authenticated user. Local IndexedDB remains
the startup cache and offline copy; after sign-in, the cloud snapshot is merged
and uploaded as the authority.

## Auth

Enable the Auth providers you want to offer:

- Google OAuth
- Apple OAuth

Only expose a provider in the app after the corresponding Supabase Auth provider
is enabled in the Supabase Dashboard. Supabase returns `Unsupported provider`
when the app starts an OAuth flow for a disabled provider.

Allowed redirect URLs should include:

```text
http://localhost:3000/profile?sync=callback
https://goose-book.pages.dev/profile?sync=callback
```

## Privacy Boundary

Story data, reading progress, bookmarks, token records, preferences, and custom
narrative styles are synced. BYOK API keys stay on the current device: cloud
snapshots only include API profile metadata plus whether a key was configured.
