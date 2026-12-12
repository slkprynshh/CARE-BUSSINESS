-- =============================================================================
-- STYLIQ — Stage B Auth, Legal Acceptance, Security Audit & Deletion Migration
-- Reuses public.profiles, public.style_profiles, public.consent_records from
-- 202612090001_initial_schema.sql.
-- Zero passwords or auth tokens are duplicated in application tables.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. legal_documents (versioned Terms, Privacy, Cookie, AI policy metadata)
create table if not exists public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null check (doc_type in ('privacy_policy', 'terms', 'cookie_policy', 'ai_policy')),
  version text not null,
  title text not null,
  content_sha256 text not null,
  effective_at timestamptz not null default timezone('utc', now()),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (doc_type, version)
);

alter table public.legal_documents enable row level security;

create policy "Anyone can read active legal_documents"
  on public.legal_documents
  for select
  using (is_active = true);

-- 2. legal_acceptances (immutable acceptance trail separate from blanket consent)
create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.legal_documents(id) on delete set null,
  doc_type text not null check (doc_type in ('privacy_policy', 'terms', 'cookie_policy', 'ai_policy')),
  version text not null,
  accepted_at timestamptz not null default timezone('utc', now()),
  source text not null default 'web_register' check (source in ('web_register', 'oauth_register', 'settings', 'mobile_register'))
);

create index if not exists idx_legal_acceptances_user_doc
  on public.legal_acceptances (user_id, doc_type, accepted_at desc);

alter table public.legal_acceptances enable row level security;

create policy "Users read own legal_acceptances"
  on public.legal_acceptances
  for select
  using (auth.uid() = user_id);

create policy "Users insert own legal_acceptances"
  on public.legal_acceptances
  for insert
  with check (auth.uid() = user_id);

-- 3. security_events (append-only audit log — zero passwords, tokens, or raw PII)
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (
    event_type in (
      'register_succeeded',
      'register_rejected_underage',
      'login_succeeded',
      'login_failed',
      'logout',
      'email_verification_sent',
      'email_verified',
      'password_reset_requested',
      'password_reset_completed',
      'oauth_linked',
      'oauth_unlinked',
      'consent_withdrawn',
      'export_requested',
      'deletion_requested'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_security_events_user_time
  on public.security_events (user_id, created_at desc);

alter table public.security_events enable row level security;

-- Ordinary users cannot read/modify/delete other users' or global security logs
create policy "Users read own security_events"
  on public.security_events
  for select
  using (auth.uid() = user_id);

create policy "Service role inserts security_events"
  on public.security_events
  for insert
  with check (auth.role() = 'service_role');

-- 4. data_export_requests (DPDP / GDPR export tracking)
create table if not exists public.data_export_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'processing', 'ready', 'failed', 'expired')),
  format text not null default 'json' check (format in ('json')),
  requested_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz
);

create index if not exists idx_data_export_user_time
  on public.data_export_requests (user_id, requested_at desc);

alter table public.data_export_requests enable row level security;

create policy "Users manage own data_export_requests"
  on public.data_export_requests
  for select
  using (auth.uid() = user_id);

create policy "Users create own data_export_requests"
  on public.data_export_requests
  for insert
  with check (auth.uid() = user_id);

-- 5. account_deletion_requests (retryable, auditable permanent deletion workflow)
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'verifying', 'scheduled', 'processing', 'completed', 'cancelled')),
  reason text check (reason is null or char_length(reason) <= 240),
  requested_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz
);

create index if not exists idx_account_deletion_user_status
  on public.account_deletion_requests (user_id, status, requested_at desc);

alter table public.account_deletion_requests enable row level security;

create policy "Users read own account_deletion_requests"
  on public.account_deletion_requests
  for select
  using (auth.uid() = user_id);

create policy "Users create own account_deletion_requests"
  on public.account_deletion_requests
  for insert
  with check (auth.uid() = user_id);

-- 6. Idempotent profile creation trigger on auth.users
-- Never allows clients to self-assign admin roles (hard-coded 'user').
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_name text;
  adult_ok boolean;
begin
  safe_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'STYLIQ Member'), '@', 1)
  );
  safe_name := left(safe_name, 80);
  adult_ok := coalesce((new.raw_user_meta_data ->> 'is_adult_confirmed')::boolean, false);

  insert into public.profiles (id, display_name, is_adult_confirmed, adult_confirmed_at, role)
  values (
    new.id,
    safe_name,
    adult_ok,
    case when adult_ok then timezone('utc', now()) else null end,
    'user'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. Seed initial placeholder legal document records (draft v1.0)
insert into public.legal_documents (doc_type, version, title, content_sha256, is_active)
values
  ('privacy_policy', 'draft-1.0', 'STYLIQ Privacy Policy (Draft — Pending Legal Review)', '0000000000000000000000000000000000000000000000000000000000000001', true),
  ('terms', 'draft-1.0', 'STYLIQ Terms of Service (Draft — Pending Legal Review)', '0000000000000000000000000000000000000000000000000000000000000002', true),
  ('cookie_policy', 'draft-1.0', 'STYLIQ Cookie & Local Storage Policy (Draft)', '0000000000000000000000000000000000000000000000000000000000000003', true),
  ('ai_policy', 'draft-1.0', 'STYLIQ AI & Automated Styling Policy (Draft)', '0000000000000000000000000000000000000000000000000000000000000004', true)
on conflict (doc_type, version) do nothing;
