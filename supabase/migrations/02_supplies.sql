-- What each person owns. Kept in the database, unlike the journal, because the
-- advisor needs to read it on the server.

create table public.supplies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  category text not null
    check (category in ('crystal', 'herb', 'tarot_deck', 'tool', 'other')),
  created_at timestamp with time zone not null default now()
);

create index supplies_user_id_idx on public.supplies (user_id);

alter table public.supplies enable row level security;

-- Newer Supabase projects give no access to a new table until it is granted.
-- Row-level security still decides which rows each person can reach.
grant select, insert, update, delete on public.supplies to authenticated;

create policy "Users can read their own supplies"
  on public.supplies for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can add their own supplies"
  on public.supplies for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own supplies"
  on public.supplies for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can remove their own supplies"
  on public.supplies for delete
  to authenticated
  using (auth.uid() = user_id);
