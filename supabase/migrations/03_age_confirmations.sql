-- Records that someone confirmed they are 18 or over. /api/advisor checks it.

create table public.age_confirmations (
  user_id uuid primary key references auth.users (id) on delete cascade,
  confirmed_at timestamp with time zone not null default now()
);

alter table public.age_confirmations enable row level security;

-- Newer Supabase projects give no access to a new table until it is granted.
-- Row-level security still decides which rows each person can reach.
grant select, insert on public.age_confirmations to authenticated;

create policy "Users can read their own age confirmation"
  on public.age_confirmations for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can confirm their own age once"
  on public.age_confirmations for insert
  to authenticated
  with check (auth.uid() = user_id);

-- No update or delete policy: once recorded, a confirmation can't be changed
-- from the browser.
