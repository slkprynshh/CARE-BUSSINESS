-- ==============================================================================
-- STYLIQ — Proprietary Fashion Knowledge Database Schema (V2 Portable SQL)
-- Separated from private customer data (see /docs/SCHEMA.sql) and operational telemetry.
-- Every knowledge record includes stable_id, source/license, evidence_type,
-- review_status, confidence, version, effective/review dates, and locale.
-- ==============================================================================

do $$ begin
  create type public.kb_review_status as enum ('draft', 'reviewed', 'verified', 'deprecated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.kb_evidence_type as enum ('editorial_spec', 'textile_ref', 'user_study', 'partner_verified');
exception when duplicate_object then null; end $$;

-- Provenance & Versioning Metadata
create table if not exists public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  title text not null,
  license text not null,
  url text,
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_versions (
  version text primary key,
  notes text not null,
  published_at timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Style Families & Aliases
create table if not exists public.style_families (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  label text not null,
  description text not null,
  source_id text not null references public.knowledge_sources(stable_id),
  evidence_type public.kb_evidence_type not null default 'editorial_spec',
  review_status public.kb_review_status not null default 'reviewed',
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN',
  effective_at timestamptz not null default now(),
  review_by timestamptz
);

create table if not exists public.style_aliases (
  id uuid primary key default gen_random_uuid(),
  alias text not null,
  style_family_id text not null references public.style_families(stable_id),
  locale text not null default 'en-IN',
  unique (alias, locale)
);

-- Garment Archetypes, Edges & Compatibility
create table if not exists public.garment_archetypes (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  name text not null,
  slot text not null check (slot in ('top', 'bottom', 'layer', 'footwear', 'accessory')),
  presentation_tags text[] not null default '{}',
  color_family text not null,
  color_hex text not null,
  fabric text not null,
  fit text not null,
  formality smallint not null check (formality between 1 and 5),
  comfort_flags text[] not null default '{}',
  est_price_inr integer not null check (est_price_inr >= 0),
  est_range_min_inr integer not null check (est_range_min_inr >= 0),
  est_range_max_inr integer not null check (est_range_max_inr >= est_range_min_inr),
  source_id text not null references public.knowledge_sources(stable_id),
  evidence_type public.kb_evidence_type not null default 'editorial_spec',
  review_status public.kb_review_status not null default 'reviewed',
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN',
  effective_at timestamptz not null default now(),
  review_by timestamptz
);

create table if not exists public.garment_style_edges (
  garment_id text not null references public.garment_archetypes(stable_id) on delete cascade,
  style_family_id text not null references public.style_families(stable_id) on delete cascade,
  affinity numeric(3,2) not null default 1.00 check (affinity between 0 and 1),
  primary key (garment_id, style_family_id)
);

create table if not exists public.garment_compatibility (
  garment_a_id text not null references public.garment_archetypes(stable_id) on delete cascade,
  garment_b_id text not null references public.garment_archetypes(stable_id) on delete cascade,
  compatibility_score numeric(3,2) not null check (compatibility_score between 0 and 1),
  reason_code text not null,
  primary key (garment_a_id, garment_b_id),
  check (garment_a_id <> garment_b_id)
);

-- Outfit Templates & Items (prefixed kb_ to avoid collision with 0001_initial_schema.sql)
create table if not exists public.kb_outfit_templates (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  title text not null,
  occasion_id text not null,
  style_family_id text not null references public.style_families(stable_id),
  grooming_id text not null,
  source_id text not null references public.knowledge_sources(stable_id),
  evidence_type public.kb_evidence_type not null default 'editorial_spec',
  review_status public.kb_review_status not null default 'reviewed',
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN',
  effective_at timestamptz not null default now(),
  review_by timestamptz
);

create table if not exists public.kb_outfit_template_items (
  template_id text not null references public.kb_outfit_templates(stable_id) on delete cascade,
  slot text not null check (slot in ('top', 'bottom', 'layer', 'footwear', 'accessory')),
  default_garment_id text not null references public.garment_archetypes(stable_id),
  required boolean not null default true,
  primary key (template_id, slot)
);

-- Colour Palettes, Fit, Fabrics, Occasions, Climate, Regional & Grooming Rules
create table if not exists public.colour_palettes (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  undertone text not null check (undertone in ('warm', 'cool', 'olive', 'neutral')),
  colors text[] not null default '{}',
  notes text not null,
  review_status public.kb_review_status not null default 'reviewed',
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN'
);

create table if not exists public.palette_rules (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  rule_code text not null,
  description text not null,
  version text not null references public.knowledge_versions(version)
);

create table if not exists public.fit_guidelines (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  proportion_key text not null,
  silhouette_note text not null,
  respects_relaxed_fit boolean not null default true,
  review_status public.kb_review_status not null default 'reviewed',
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN'
);

create table if not exists public.fabric_properties (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  fabric_name text not null,
  breathability smallint not null check (breathability between 1 and 5),
  humidity_safe boolean not null default true,
  is_synthetic boolean not null default false,
  version text not null references public.knowledge_versions(version)
);

create table if not exists public.occasion_rules (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  occasion_id text not null,
  min_formality smallint not null check (min_formality between 1 and 5),
  max_formality smallint not null check (max_formality between 1 and 5),
  version text not null references public.knowledge_versions(version)
);

create table if not exists public.climate_rules (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  climate_zone text not null,
  preferred_fabrics text[] not null default '{}',
  avoid_heavy_layers boolean not null default false,
  version text not null references public.knowledge_versions(version)
);

create table if not exists public.regional_variants (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  region_code text not null,
  currency text not null,
  sizing_system text not null,
  version text not null references public.knowledge_versions(version)
);

create table if not exists public.grooming_guidelines (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  title text not null,
  hair_guidance text not null,
  beard_guidance text,
  accessory_guidance text not null,
  scent_family text not null,
  non_medical_care text not null,
  review_status public.kb_review_status not null default 'reviewed',
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN'
);

create table if not exists public.explanation_templates (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  template_key text not null,
  template_body text not null,
  required_vars text[] not null default '{}',
  version text not null references public.knowledge_versions(version),
  locale text not null default 'en-IN'
);

create table if not exists public.evaluation_cases (
  id uuid primary key default gen_random_uuid(),
  stable_id text not null unique,
  scenario_name text not null,
  input_payload jsonb not null,
  expected_invariants jsonb not null,
  version text not null references public.knowledge_versions(version)
);

-- Operational Cost & Telemetry Ledger (Separate from Private User Profiles)
create table if not exists public.cost_events (
  id uuid primary key default gen_random_uuid(),
  request_type text not null,
  routed_internally boolean not null,
  model_name text,
  prompt_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_inr numeric(10,4) not null default 0,
  latency_ms integer not null default 0,
  fallback_used boolean not null default false,
  created_at timestamptz not null default now()
);

-- RLS: public knowledge tables are read-only for verified records; writes require service_role
alter table public.style_families enable row level security;
alter table public.garment_archetypes enable row level security;
alter table public.kb_outfit_templates enable row level security;
alter table public.colour_palettes enable row level security;
alter table public.fit_guidelines enable row level security;
alter table public.grooming_guidelines enable row level security;

drop policy if exists "kb_read_verified_archetypes" on public.garment_archetypes;
create policy "kb_read_verified_archetypes" on public.garment_archetypes
  for select using (review_status = 'verified');

drop policy if exists "kb_read_verified_templates" on public.kb_outfit_templates;
create policy "kb_read_verified_templates" on public.kb_outfit_templates
  for select using (review_status = 'verified');
