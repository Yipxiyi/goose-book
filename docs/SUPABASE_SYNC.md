# Goose Book Supabase Sync

Goose Book cloud sync is an optional official service. Users can keep all data
local, or sign in to sync through the Goose Book Supabase project.

## Environment

Set these variables in local development and in Cloudflare Pages:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Only the publishable key is used in the browser. Never expose a service role key.

## Database

Apply `supabase/migrations/202605090001_goose_book_official_sync.sql` to the
Supabase project. The migration creates `public.user_snapshots`, enables RLS,
revokes anonymous table access, grants authenticated client access, and adds
owner-only policies for select, insert, and update.

The app stores one JSON snapshot per authenticated user. Local IndexedDB remains
the startup cache and offline copy; after sign-in, the cloud snapshot is merged
and uploaded as the authority.

## Auth

Enable the Email provider in Supabase Auth. Goose Book uses passwordless Email
Magic Link sign-in for the official cloud sync service, so users do not need to
create or remember a password.

Allowed redirect URLs should include:

```text
https://goose-book.pages.dev/profile?sync=callback
https://goose-book.pages.dev/profile**
http://localhost:3000/**
http://127.0.0.1:3000/**
```

## Privacy Boundary

Story data, reading progress, bookmarks, token records, preferences, and custom
narrative styles are synced. BYOK API keys stay on the current device: cloud
snapshots only include API profile metadata plus whether a key was configured.
