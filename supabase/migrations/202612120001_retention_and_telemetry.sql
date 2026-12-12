-- STYLIQ Phase 0/1 Retention, Rotation & Link-Trust Telemetry Migration
-- Enforces strict row-level security (RLS) and user ownership isolation.
-- Stores zero raw photos, emails, or sensitive traits.

create extension if not exists "pgcrypto";

-- 1. Outfit Rotation History (tracks lastWornAt per template)
create table if not exists public.worn_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id text not null,
  item_ids text[] not null default '{}',
  worn_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_worn_history_user_worn_at
  on public.worn_history (user_id, worn_at desc);

alter table public.worn_history enable row level security;

create policy "Users manage own worn_history"
  on public.worn_history
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Daily Context Preferences (Daytime/Evening & Warm/Cool)
create table if not exists public.daily_contexts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  time_of_day text not null default 'daytime' check (time_of_day in ('daytime', 'evening')),
  weather text not null default 'warm_humid' check (weather in ('warm_humid', 'cool_indoor')),
  updated_at timestamptz not null default now()
);

alter table public.daily_contexts enable row level security;

create policy "Users manage own daily_contexts"
  on public.daily_contexts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Price / Stock Mismatch Reports (for partner link QA review)
create table if not exists public.link_mismatch_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  store_name text not null,
  item_name text not null,
  target_band text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  reported_at timestamptz not null default now()
);

create index if not exists idx_link_mismatch_status_reported
  on public.link_mismatch_reports (status, reported_at desc);

alter table public.link_mismatch_reports enable row level security;

create policy "Users insert own link_mismatch_reports"
  on public.link_mismatch_reports
  for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Users read own link_mismatch_reports"
  on public.link_mismatch_reports
  for select
  using (auth.uid() = user_id);

-- 4. Privacy-Safe Beta Funnel Events (aggregate outcome keys only, zero PII)
create table if not exists public.beta_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event_name text not null check (
    event_name in (
      'onboarding_completed',
      'first_useful_look',
      'worn_today',
      'usefulness_checkin',
      'gap_fill_click',
      'price_stock_mismatch',
      'starter_preset_added',
      'beta_wtp_selected'
    )
  ),
  outcome text,
  occurred_at timestamptz not null default now()
);

create index if not exists idx_beta_events_name_time
  on public.beta_events (event_name, occurred_at desc);

alter table public.beta_events enable row level security;

create policy "Users insert own beta_events"
  on public.beta_events
  for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Users read own beta_events"
  on public.beta_events
  for select
  using (auth.uid() = user_id);
