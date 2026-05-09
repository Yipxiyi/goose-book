-- Goose Book official optional cloud sync.
-- Client reads and writes this table with the Supabase publishable key after
-- Supabase Auth signs the user in. RLS keeps every row private to its owner.

create table if not exists public.user_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null default '{}'::jsonb,
  snapshot_version integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists user_snapshots_updated_at_idx
  on public.user_snapshots (updated_at desc);

alter table public.user_snapshots enable row level security;

revoke all on table public.user_snapshots from anon;
grant select, insert, update, delete on table public.user_snapshots
  to authenticated;

drop policy if exists "Goose Book users can read their own snapshot"
  on public.user_snapshots;
create policy "Goose Book users can read their own snapshot"
  on public.user_snapshots
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Goose Book users can insert their own snapshot"
  on public.user_snapshots;
create policy "Goose Book users can insert their own snapshot"
  on public.user_snapshots
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Goose Book users can update their own snapshot"
  on public.user_snapshots;
create policy "Goose Book users can update their own snapshot"
  on public.user_snapshots
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_snapshots'
  ) then
    alter publication supabase_realtime add table public.user_snapshots;
  end if;
end
$$;
