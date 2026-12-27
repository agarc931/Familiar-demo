-- One profile per account, created automatically at sign-up.
-- Run the files in this folder in order, in the Supabase SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  onboarding_completed boolean not null default false,
  -- Unlocks the AI usage page. Set by hand in the Supabase dashboard.
  is_admin boolean not null default false
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Row policies can't limit which columns change, so column grants do that.
-- Without this, anyone could set is_admin on their own row.
revoke update on public.profiles from anon, authenticated;
grant update (onboarding_completed) on public.profiles to authenticated;

-- Newer Supabase projects give no access to a new table until it is granted.
-- Row-level security still decides which rows each person can reach.
grant select on public.profiles to authenticated, service_role;

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- "do nothing" so that running twice can never block a sign-up.
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
