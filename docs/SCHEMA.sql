-- =============================================================================
-- STYLIQ — Target Production PostgreSQL Schema & RLS Policies (Supabase)
-- Status: [PLANNED] Reference Migration (v0.1 Draft — Not yet deployed)
-- Last Updated (UTC): 2026-12-04T10:06:38Z
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles (1:1 with auth.users; adults 18+ only)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  is_adult_confirmed boolean not null default false,
  adult_confirmed_at timestamptz,
  locale text not null default 'en-IN',
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'GBP', 'AED', 'CAD', 'AUD')),
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  timezone text not null default 'Asia/Kolkata',
  role text not null default 'user' check (role in ('user', 'admin')),
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. style_profiles (editable personal presentation profile)
create table if not exists public.style_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  presentation text not null default 'menswear' check (presentation in ('menswear', 'womenswear', 'androgynous', 'fluid')),
  style_archetypes text[] not null default array['minimalist', 'smart_casual'],
  preferred_fits text[] not null default array['tailored', 'relaxed'],
  comfort_boundaries text[] not null default array[]::text[],
  preferred_colors text[] not null default array[]::text[],
  avoid_colors text[] not null default array[]::text[],
  climate_zone text not null default 'hot_humid' check (climate_zone in ('hot_humid', 'dry_heat', 'monsoon', 'moderate', 'cold')),
  region_code text not null default 'IN-GJ',
  monthly_budget_minor integer not null default 300000 check (monthly_budget_minor >= 0),
  height_cm smallint check (height_cm is null or height_cm between 120 and 230),
  proportion_note text check (proportion_note is null or char_length(proportion_note) <= 120),
  hair_type text,
  facial_hair_pref text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. consent_records (immutable append-friendly audit log of explicit user consents)
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null check (consent_type in ('terms_privacy', 'adult_18_plus', 'profile_personalization', 'ai_text_processing', 'product_analytics', 'marketing_email', 'photo_processing')),
  policy_version text not null,
  granted boolean not null,
  recorded_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_consent_records_user_type on public.consent_records(user_id, consent_type, recorded_at desc);

-- 4. clothing_items (original curated catalog archetypes — read-only to users)
create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  slot text not null check (slot in ('top', 'bottom', 'layer', 'footwear', 'accessory', 'ethnic_top', 'ethnic_bottom')),
  presentation_tags text[] not null,
  style_tags text[] not null,
  occasion_tags text[] not null,
  climate_tags text[] not null,
  color_family text not null,
  color_hex text not null,
  fabric text not null,
  fit_type text not null check (fit_type in ('slim', 'tailored', 'relaxed', 'oversized')),
  formality smallint not null check (formality between 1 and 5),
  estimated_price_inr integer not null check (estimated_price_inr >= 0),
  price_is_estimate boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. outfit_templates (curated multi-slot templates)
create table if not exists public.outfit_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  presentation_tags text[] not null,
  style_archetype text not null,
  occasion_tags text[] not null,
  climate_tags text[] not null,
  required_slots text[] not null,
  optional_slots text[] not null default array[]::text[],
  color_story text not null,
  confidence_note text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

-- 6. wardrobe_items (user-owned manual entries; photos optional later)
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  slot text not null check (slot in ('top', 'bottom', 'layer', 'footwear', 'accessory', 'ethnic_top', 'ethnic_bottom')),
  color_family text not null,
  color_hex text not null default '#4A4A48',
  fabric text not null default 'Cotton',
  fit_type text not null default 'relaxed' check (fit_type in ('slim', 'tailored', 'relaxed', 'oversized')),
  formality smallint not null default 2 check (formality between 1 and 5),
  climate_tags text[] not null default array['hot_humid', 'moderate'],
  estimated_value_inr integer check (estimated_value_inr is null or estimated_value_inr >= 0),
  wear_count integer not null default 0 check (wear_count >= 0),
  notes text check (notes is null or char_length(notes) <= 200),
  storage_object_path text, -- private bucket path only if opted-in (Phase 9)
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_wardrobe_items_user_slot on public.wardrobe_items(user_id, slot);

-- 7. styling_requests
create table if not exists public.styling_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  occasion text not null,
  climate_zone text not null,
  hard_budget_inr integer not null check (hard_budget_inr >= 0),
  wardrobe_first boolean not null default true,
  comfort_priority text not null default 'balanced',
  context_note text check (context_note is null or char_length(context_note) <= 160),
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_styling_requests_user on public.styling_requests(user_id, created_at desc);

-- 8. recommendations (1..3 generated looks per request)
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.styling_requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rank_position smallint not null check (rank_position between 1 and 3),
  template_id uuid references public.outfit_templates(id),
  title text not null,
  total_look_value_inr integer not null check (total_look_value_inr >= 0),
  incremental_cost_inr integer not null check (incremental_cost_inr >= 0),
  heuristic_score numeric(5,2) not null,
  score_breakdown jsonb not null,
  explanation_source text not null check (explanation_source in ('deterministic', 'gemini_validated')),
  explanation_json jsonb not null,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_recommendations_user on public.recommendations(user_id, created_at desc);

-- 9. recommendation_items (links each recommendation slot to owned OR catalog item)
create table if not exists public.recommendation_items (
  id uuid primary key default gen_random_uuid(),
  recommendation_id uuid not null references public.recommendations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  slot text not null,
  is_owned boolean not null,
  wardrobe_item_id uuid references public.wardrobe_items(id) on delete set null,
  clothing_item_id uuid references public.clothing_items(id) on delete set null,
  estimated_cost_inr integer not null default 0 check (estimated_cost_inr >= 0),
  check ((is_owned = true and estimated_cost_inr = 0) or (is_owned = false))
);

-- 10. saved_outfits
create table if not exists public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  snapshot_json jsonb not null,
  occasion text not null,
  personal_note text check (personal_note is null or char_length(personal_note) <= 200),
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_saved_outfits_user on public.saved_outfits(user_id, created_at desc);

-- 11. feedback (explicit signals feeding ranking weight)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  template_slug text not null,
  sentiment text not null check (sentiment in ('helpful', 'adjust', 'dismiss')),
  reason_code text check (reason_code in ('great_fit', 'great_budget', 'too_formal', 'too_casual', 'color_mismatch', 'climate_mismatch', 'comfort_issue')),
  comment text check (comment is null or char_length(comment) <= 240),
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_feedback_user on public.feedback(user_id, created_at desc);

-- 12. grooming_recommendations (non-medical only)
create table if not exists public.grooming_recommendations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  occasion_tags text[] not null,
  presentation_tags text[] not null,
  climate_tags text[] not null,
  hair_guidance text not null,
  facial_hair_guidance text,
  accessory_guidance text not null,
  fragrance_family text not null,
  basic_care_checklist text[] not null,
  safety_disclaimer text not null default 'General non-medical personal presentation guidance only.',
  created_at timestamptz not null default timezone('utc', now())
);

-- 13. products (verified affiliate/retailer entries; never fabricated)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  clothing_item_id uuid not null references public.clothing_items(id) on delete cascade,
  retailer_name text not null,
  product_title text not null,
  currency text not null default 'INR',
  estimated_price_minor integer not null check (estimated_price_minor >= 0),
  product_url text not null,
  is_affiliate boolean not null default false,
  affiliate_disclosure text not null,
  last_verified_at timestamptz,
  is_active boolean not null default false, -- stays false until URL/price manually verified
  created_at timestamptz not null default timezone('utc', now())
);

-- 14. usage_events (non-PII analytics events)
create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_usage_events_name_time on public.usage_events(event_name, created_at desc);

-- 15. subscriptions (Phase 7 monetization; webhook verified & idempotent)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe', 'google_play', 'app_store')),
  provider_subscription_id text not null unique,
  plan_code text not null,
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  current_period_end timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. usage_ledger (AI provider cost, tokens, latency — NO sensitive payloads)
create table if not exists public.usage_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  provider text not null,
  model_name text not null,
  operation text not null,
  prompt_tokens integer not null default 0,
  output_tokens integer not null default 0,
  latency_ms integer not null default 0,
  estimated_cost_usd numeric(10,6) not null default 0,
  succeeded boolean not null default true,
  error_code text,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_usage_ledger_user_time on public.usage_ledger(user_id, created_at desc);

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) — Ownership Isolation
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.style_profiles enable row level security;
alter table public.consent_records enable row level security;
alter table public.clothing_items enable row level security;
alter table public.outfit_templates enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.styling_requests enable row level security;
alter table public.recommendations enable row level security;
alter table public.recommendation_items enable row level security;
alter table public.saved_outfits enable row level security;
alter table public.feedback enable row level security;
alter table public.grooming_recommendations enable row level security;
alter table public.products enable row level security;
alter table public.usage_events enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_ledger enable row level security;

-- Public read-only catalog policies
create policy "catalog_read_clothing" on public.clothing_items for select using (is_active = true);
create policy "catalog_read_templates" on public.outfit_templates for select using (is_active = true);
create policy "catalog_read_grooming" on public.grooming_recommendations for select using (true);
create policy "catalog_read_products" on public.products for select using (is_active = true);

-- Strictly scoped user-owned policies
create policy "profiles_owner_all" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "style_profiles_owner_all" on public.style_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "consent_owner_select_insert" on public.consent_records for select using (auth.uid() = user_id);
create policy "consent_owner_insert" on public.consent_records for insert with check (auth.uid() = user_id);
create policy "wardrobe_owner_all" on public.wardrobe_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "requests_owner_all" on public.styling_requests for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recs_owner_select" on public.recommendations for select using (auth.uid() = user_id);
create policy "rec_items_owner_select" on public.recommendation_items for select using (auth.uid() = user_id);
create policy "saved_owner_all" on public.saved_outfits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "feedback_owner_all" on public.feedback for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "subscriptions_owner_select" on public.subscriptions for select using (auth.uid() = user_id);
create policy "usage_ledger_owner_select" on public.usage_ledger for select using (auth.uid() = user_id);

-- Retention note: hard-delete cascades from auth.users -> profiles -> all private tables.
-- Anonymized usage_events & usage_ledger set user_id = NULL to retain aggregate cost accounting.
