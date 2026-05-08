create table if not exists public.goose_book_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null,
  snapshot_version integer not null default 1,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists goose_book_snapshots_updated_at_idx
  on public.goose_book_snapshots (updated_at desc);

alter table public.goose_book_snapshots enable row level security;

drop policy if exists "Users can read their own Goose Book snapshot"
  on public.goose_book_snapshots;
create policy "Users can read their own Goose Book snapshot"
  on public.goose_book_snapshots
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own Goose Book snapshot"
  on public.goose_book_snapshots;
create policy "Users can insert their own Goose Book snapshot"
  on public.goose_book_snapshots
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Goose Book snapshot"
  on public.goose_book_snapshots;
create policy "Users can update their own Goose Book snapshot"
  on public.goose_book_snapshots
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'goose_book_snapshots'
  ) then
    alter publication supabase_realtime add table public.goose_book_snapshots;
  end if;
end
$$;
