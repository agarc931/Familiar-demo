-- One row per call to the AI provider, for the daily limit and cost estimates.
-- A message normally makes two calls; the limit counts call_index = 0 rows.
-- Message text is never stored.
--
-- Row-level security is on with no policies, so only server code using the
-- service-role key can read or write this table.

create table public.advisor_usage_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamp with time zone not null default now(),
  model text not null,
  call_index smallint not null default 0,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_usd numeric(10,6) not null default 0
);

alter table public.advisor_usage_log enable row level security;

-- Newer Supabase projects need this even for the service-role key.
grant select, insert on public.advisor_usage_log to service_role;

create index advisor_usage_log_user_created_idx on public.advisor_usage_log (user_id, created_at);
