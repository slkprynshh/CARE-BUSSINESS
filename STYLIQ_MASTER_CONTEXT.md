# STYLIQ — Master Context & Canonical Handover

- **Schema Version:** `1.0.0`
- **Last Updated (UTC):** `2026-12-07T09:56:00Z`
- **Working Brand Name:** STYLIQ *(trademark & domain NOT yet cleared — `[FACT]`)*
- **Tagline:** Your style. Your identity. Your confidence.
- **Latest Verified Commit:** `unknown` *(run `git log -n 1` locally; founder controls commits/pushes)*
- **Current Phase:** **Phase 0 — Validation & Scope** *(Status: `IN PROGRESS — Initialized with runnable local preview adapter`)*

> **Truthfulness & Epistemic Tag Legend**
> - `[FACT]` — Verified directly from founder prompt or current workspace files.
> - `[VERIFIED]` — Confirmed by executed build/lint/test/live verification.
> - `[ASSUMPTION]` — Hypothesis awaiting external research, interviews, or cohort measurement.
> - `[PLANNED]` — Target production capability or future phase not yet provisioned/deployed.

---

## 1. Founder Profile, Constraints & Approved Decisions

- **Founder:** Solo advanced technical founder in India, studying at Parul University `[FACT]`.
- **Initial Personal Budget:** ₹5,000–₹25,000 hard ceiling `[FACT]`.
- **Potential Grant:** Possible ₹1,00,000 university/government grant (e.g., PIERC) — **not guaranteed**, subject to written eligibility and approved expense categories `[FACT]`.
- **Recurring Burn Cap:** ₹5,000/month initial recurring cap subject to founder approval `[FACT]`.
- **MVP Target Window:** 3–4 months starting December 2026 (target Mar–Apr 2027 web launch) `[FACT]`.
- **Long-Term Horizon (Dec 2029):** Sustainable, profitable global fashion-tech company. Prioritize revenue, retention, and positive unit economics over valuation. ₹5–10 crore valuation is a planning ambition; ₹100 crore is a stretch ambition — **not forecasts** `[FACT]`.
- **Geography Strategy:** India first, global by design (English-first with translation keys, currency/locale/unit/timezone architecture) `[FACT]`.
- **Initial Audience (V2 Addendum):** Adults **18–39** globally by design, with Indian students and early-career adults as the initial acquisition segment `[FACT]`.
- **Safety & Ethics Non-Negotiables:** `[FACT]`
  - No attractiveness scores, numeric "rating" of faces/bodies, or body shaming.
  - No skin-lightening recommendations, pressure for cosmetic procedures, or sensitive-trait inference.
  - No medical or dermatological diagnoses from photos or text.
  - No mandatory photos (manual profile & wardrobe entry works completely without uploads).
  - No fabricated live prices, stock levels, affiliate links, competitor research, or user interviews.
  - Affiliate/shopping links must be clearly disclosed; price ranges labeled as estimates.

---

## 2. Environment Capabilities & Runtime Limitation Notice

`[FACT]` **Preview Runtime vs. Target Production Stack**
This workspace executes inside a Node.js + Vite 8 + React 19 + Express 4 preview environment on port `3000`. It does **not** provision Python FastAPI, Next.js App Router, or a hosted Supabase PostgreSQL instance automatically.

- **We have NOT silently abandoned the target production architecture.**
- Target production stack remains: **Next.js (TypeScript, Tailwind)** + **Python FastAPI / Pydantic** + **Supabase (PostgreSQL, Auth, private Storage)** + **provider-independent AI adapter** + **React Native / Expo (Phase 7+)** `[PLANNED]`.
- To give the founder an immediately testable, commercial-grade interactive preview, this repository implements a **clearly labeled Local Preview Adapter** using React + Tailwind + Express (`/api/v1/*`) + browser `localStorage` persistence + deterministic rule/ranking engine + optional server-side Gemini JSON explanation adapter (`gemini-4-hydrogen`).
- Reference production PostgreSQL DDL with Row-Level Security (RLS) is stored at `/docs/SCHEMA.sql` `[FACT]`.

---

## 3. Product Summary & Modules

One editable personal profile coordinates clothing, grooming, wardrobe, shopping, and confidence `[FACT]`:

| Module | MVP Scope (Preview Adapter Status) | Notes |
| --- | --- | --- |
| **Discover Me** | Active in preview (`localStorage`) | Editable profile, optional proportions, comfort boundaries, climate/region, strict budget, locale/currency, explicit consent records. |
| **Style Me** | Active in preview (Deterministic + optional Gemini notes) | 3 coordinated outfits per occasion, hard budget ceiling filter, owned-item reuse, swap alternatives, heuristic weights breakdown, save/feedback loop. |
| **Groom Me** | Active in preview | Non-medical hair, facial hair, accessories, climate-aware fragrance family, basic presentation routine coordinated to occasion & outfit. |
| **My Wardrobe** | Active in preview (Manual CRUD) | Add/edit/delete owned garments, filter/search, wear count tracking, optional starter sample capsule (clearable in 1 click). |
| **Shop Smart** | Active in preview | Owned items listed first; wardrobe gaps ranked under budget; **estimated price ranges** clearly labeled; explicit affiliate disclosure. |
| **Saved Looks** | Active in preview | Persisted saved looks with occasion, incremental cost breakdown, grooming pairing, and removal/detail inspection. |
| **Daily Style** | `[PLANNED]` (Phase 9) | Weather/calendar opt-in deferred until post-validation. |
| **Visualize Me** | `[PLANNED]` (Phase 9) | Consented virtual try-on & hairstyle previews, clearly labeled simulations, deferred. |
| **Confidence Coach** | Embedded philosophy in preview | Supportive, nonjudgmental language embedded across explanations; **not** a separate chatbot in MVP. |

### Proposed Differentiation (`[ASSUMPTION]` — Unvalidated; test in Phase 0)
1. Complete occasion-ready looks combining **clothing + grooming** in one view.
2. **Wardrobe-first strict budgets** that calculate exact incremental purchase cost.
3. **India-specific occasions & climate** (e.g., Sangeet, campus presentation, monsoon commute, hot-humid cotton/linen fabrics) with global portability.
4. Learning from **explicit feedback** (save/helpful/adjust signals updating ranking weight).
5. **Supportive, nonjudgmental advice** (zero attractiveness scores or appearance shaming).

---

## 4. Full Phase Roadmap & Exit Gates

| Phase | Target Window | Key Deliverables | Exit Gate | Status |
| --- | --- | --- | --- | --- |
| **Phase 0** | Dec 2026 | 5 closest competitors verified, 30 real interviews, primary segment & top 3 jobs, pricing hypotheses, PIERC written eligibility, PRD, risk register, architecture, name clearance plan | Founder approves scope & evidence-backed hypotheses; zero invented interviews | `IN PROGRESS` |
| **Phase 1** | Dec–Jan 2027 | Repo, master context, AGENTS, design tokens, landing, responsive shell, auth, DB migrations/RLS, CI, env docs, analytics event defs | Reproducible local setup, build/lint/test pass, ownership tests, UI approval | `PREVIEW PARTIAL` |
| **Phase 2** | Jan 2027 | Onboarding & editable profile, optional fields, preference taxonomy, consent, seed catalog, rule engine, feedback model | Profile persists, edits/deletion work, deterministic & budget tests pass | `PREVIEW PARTIAL` |
| **Phase 3** | Jan–Feb 2027 | Styling request + 3 outfit cards, grooming recs, save/reject feedback, AI adapter, JSON validation, fallback, usage tracking | Zero hard budget violations, safe output tests, p95 < 10s text (measured), ≥75% useful in beta | `PREVIEW PARTIAL` |
| **Phase 4** | Feb 2027 | Manual wardrobe CRUD, owned-item reuse, budget gaps, estimated shopping links w/ disclosures | Wardrobe ownership isolation, accurate incremental cost, E2E pass | `PREVIEW PARTIAL` |
| **Phase 5** | Feb–Mar 2027 | 50–100 beta testers, interviews, usability/a11y/security/privacy review, export/deletion, backup/restore, monitoring, cost/load tests | Targets: 70% onboarding, 30% save rate, D7 25%, D30 15%, 0 critical security/safety defects | `NOT STARTED` |
| **Phase 6** | Mar–Apr 2027 | Production web launch, legal/privacy review, support flow, campus ambassadors, grant pitch/demo/budget | Approved prod checklist, spending cap, rollback plan, no unapproved grant spend | `NOT STARTED` |
| **Phase 7** | Apr–Sep 2027 | Subscription experiments (₹199–399 India / $4.99–9.99 intl `[ASSUMPTION]`), free quotas, billing webhooks, affiliate pilot, Expo Android | Verified purchase/restore/cancel/refund, positive contribution margin or capped experiment budget | `NOT STARTED` |
| **Phase 8** | Oct 2027–Jun 2028 | iOS, US/UK/CA/AU/UAE pilots `[ASSUMPTION]`, localized sizing/currency/catalogs, ASO, small paid tests | Measured regional retention, CAC, contribution margin | `NOT STARTED` |
| **Phase 9** | Jul–Dec 2028 | Opt-in wardrobe photo tagging, daily weather/calendar, consented try-on/hairstyle previews, retailer APIs, isolated Hermes agents | Quality/cost/privacy evals, human approval gates, kill switch, audit logs | `NOT STARTED` |
| **Phase 10** | 2029 | Scale proven channels, B2B pilots, hiring when justified, reliability & cost optimization | Ambition: 100k MAU, 5k paid, ₹5–10L MRR (stretch ₹1Cr MRR) — quarterly review | `NOT STARTED` |

---

## 5. Prioritized Phase 0 Backlog (Next Gate)

| ID | Priority | Task | Dependencies | Acceptance Criteria | Status |
| --- | --- | --- | --- | --- | --- |
| `P0-01` | P0 | Initialize canonical handover (`STYLIQ_MASTER_CONTEXT.md`), `AGENTS.md`, PRD, Architecture, Schema DDL, Research Template | None | All files exist, accurately label facts vs assumptions vs planned, contain zero secrets or invented data | `DONE (uncommitted)` |
| `P0-02` | P0 | Verify 5+ closest competitors (Style DNA, Alta, StyleBuddy, Acloset, Whering, Cladwell, Indyx + general AI) from official pages & hands-on tests | `P0-01` | Table populated with verified capture dates, official URLs, actual prices, real UX strengths/gaps; zero guessed claims | `IN PROGRESS (Web verified 2026-12-09; hands-on pending)` |
| `P0-03` | P0 | Conduct 30 consented user interviews (18–30 Indian students & early-career adults) using `docs/PHASE0_RESEARCH_TEMPLATE.md` | `P0-01` | 30 raw structured notes anonymized (no PII in repo), coded pain frequency, willingness-to-pay ranges, top 3 jobs-to-be-done | `PENDING` |
| `P0-04` | P0 | Contact PIERC (Parul University) for written grant eligibility & allowable expense categories | None | Written email/PDF confirmation stored privately; grant-eligible vs personal-budget line items mapped | `PENDING` |
| `P0-05` | P0 | Define primary launch segment & narrow MVP wedge from interview evidence | `P0-02`, `P0-03` | 1-page signed decision in `PRD.md` naming primary segment, top 3 occasions, and excluded scope | `PENDING` |
| `P0-06` | P0 | Validate pricing & free-tier quota hypotheses (`₹199–399/mo` India, `$4.99–9.99/mo` intl) | `P0-03` | Van Westendorp / direct price sensitivity summary from interviews + unit-economics sheet | `PENDING` |
| `P0-07` | P0 | Trademark & domain clearance check for `STYLIQ` (IP India Class 9/42/45 + domain availability) | None | Preliminary IP India public search logged + 2 backup names shortlisted; legal sign-off before spending on branding | `PENDING` |
| `P0-08` | P0 | Complete Phase 0 Risk Register & mitigation owners | `P0-02`, `P0-04` | Legal/DPDP Act, AI cost overrun, affiliate link rot, cold-start wardrobe friction, solo founder bandwidth scored | `PENDING` |
| `P0-09` | P1 | Review & ratify interactive preview UX & catalog taxonomy against founder vision | `P0-01` | Founder approves styling pipeline weights, safety rules, onboarding friction, and core screen flows | `PENDING` |
| `P0-10` | P0 | Phase 0 Exit Gate Review | `P0-02`..`P0-08` | Written founder Go/No-Go decision before provisioning paid production infra | `PENDING` |

---

## 6. Architecture, Repository Map & Data/API Summary

### Current Preview Repository Map (`[FACT]`)
- `/STYLIQ_MASTER_CONTEXT.md` — Canonical handover document (this file)
- `/AGENTS.md` — Engineering, AI safety, security, and session handover rules
- `/docs/PRD.md` — Product Requirements Document (v0.1 draft)
- `/docs/ARCHITECTURE.md` — Target production modular monolith vs preview runtime adapter
- `/docs/SCHEMA.sql` — Target Supabase PostgreSQL schema & RLS policies for 16 tables
- `/docs/PHASE0_RESEARCH_TEMPLATE.md` — Competitor matrix template, 30-interview guide, risk register, PIERC checklist
- `/server.ts` — Express server mounting Vite dev middleware + `/api/v1/health` + `/api/v1/ai/curate-outfits` + `/api/v1/ai/photo-color-harmony` + `/api/v1/ai/discover-products` + `/api/v1/ai/explain-outfits` (server-side `gemini-4-hydrogen` adapter with strict JSON schema, Google Search Grounding for verified store URLs, ephemeral zero-retention photo handling, and safety validation)
- `/src/` — React 19 + TypeScript + Tailwind CSS v4 mobile-first web preview application
  - `/src/types/styliq.ts` — Shared typed contracts (profiles, wardrobe, occasions including `party_night_out`, outfits, grooming, color match palettes, cross-store targets/matches, feedback, DPDP consents, usage ledger, Phase 0 backlog)
  - `/src/data/catalog.ts` — Seed original clothing archetypes (including evening/party looks in Emerald & Burgundy), outfit templates, grooming protocols, and starter sample wardrobe
  - `/src/data/phase0Data.ts` — Competitor verification tracker, ₹25k budget ledger, Phase 0–10 roadmap, decision log, risk register
  - `/src/engine/stylingEngine.ts` — Deterministic hard-filter + heuristic ranking engine (`style 30%, occasion 25%, budget 20%, fit 10%, color 10%, feedback 5%`), `buildVerifiedCandidatePool()`, `hydrateAiCuratedOutfits()` (strict post-AI ID allowlist & hard budget repair), `buildManualColorMatchResult()`, wardrobe-first reuse & exact incremental cost arithmetic, safety text validator
  - `/src/lib/storage.ts` — Local preview persistence, unbundled DPDP Act 2023 consent records (`2026-dpdp-1.0`), locale/currency formatter, JSON data export & full wipe utilities
  - `/src/lib/marketplaces.ts` — Safe budget-scoped multi-store search URL builder across Flipkart, Amazon.in/global, Meesho, Myntra, and AJIO
  - `/src/components/` — Modular dedicated-page views (`Header`, `LandingView`, `DiscoverMeView`, `ColorMatchView`, `StyleMeView`, `OutfitDetailModal`, `GroomMeView`, `WardrobeView`, `ShopSmartView`, `SavedLooksView`, `SettingsPrivacyView`, `PrivacyPolicyView`, `FounderPlanView`, `EditorialImage`, `Footer`)

### Target Production Repository Layout (`[PLANNED]` for Phase 1 migration)
`apps/web` (Next.js) · `apps/mobile` (Expo, Phase 7+) · `services/api` (FastAPI/Pydantic) · `services/agents` (Hermes, Phase 9+) · `supabase/migrations` · `datasets` · `tests` · `scripts` · `.github/workflows`

### Data Model Summary (16 Tables in `/docs/SCHEMA.sql` — `[PLANNED]`)
`profiles`, `style_profiles`, `consent_records`, `clothing_items`, `outfit_templates`, `wardrobe_items`, `styling_requests`, `recommendations`, `recommendation_items`, `saved_outfits`, `feedback`, `grooming_recommendations`, `products`, `usage_events`, `subscriptions`, `usage_ledger`. All include UUID primary keys, `created_at`/`updated_at` UTC timestamps, FK constraints, indexes, and RLS policies scoping private records to `auth.uid()`.

### API Contracts (`v1`)
- Implemented in Preview Express Server:
  - `GET /api/v1/health` — Returns service health & whether server AI key is configured (boolean only, never returns key).
  - `POST /api/v1/ai/curate-outfits` — Hybrid constrained AI outfit curation over deterministically pre-filtered candidate IDs (`gemini-4-hydrogen`, strict JSON `responseSchema`, safety gate, post-AI client budget/ID verification).
  - `POST /api/v1/ai/photo-color-harmony` — Optional DPDP-consent-gated (`dpdpPhotoConsent === true`) ephemeral photo color harmony (`gemini-4-hydrogen`, compressed ≤768px JPEG, processed in memory and immediately discarded with zero storage/logging).
  - `POST /api/v1/ai/discover-products` — Beyond-platform product discovery via Gemini + Google Search Grounding (`tools: [{ googleSearch: {} }]`), returning ONLY verified `https:` URLs from `groundingMetadata.groundingChunks` across Flipkart, Amazon, Meesho, Myntra, and AJIO.
  - `POST /api/v1/ai/explain-outfits` — Input-validated outfit explanation enrichment via Gemini (`gemini-4-hydrogen`), strict `responseSchema` JSON, safety phrase check.
- Local Preview Adapter (`localStorage`, mirrors planned REST endpoints):
  - Profile/Consent CRUD, Wardrobe CRUD, Styling Request & 3-Look Recommendation generation, Save/Unsave Outfit, Feedback recording, Usage Ledger, Data Export & Hard Delete.

---

## 7. AI Pipeline Design & Evaluation

Pipeline (`[FACT]` implemented in `src/engine/stylingEngine.ts` + `server.ts`):
`structured input → hard filters (budget ceiling, presentation/preferences, comfort boundaries, occasion viability, owned items) → candidate retrieval & heuristic ranking → optional LLM JSON explanation → schema & safety constraint validation → safe deterministic fallback → explicit feedback signal`

- **Initial Experimental Heuristic Weights (V2 Aligned)** (`[ASSUMPTION]` — never override hard constraints):
  - Style affinity: **25%**
  - Fit & comfort: **20%**
  - Occasion appropriateness: **15%**
  - Color harmony: **10%**
  - Wardrobe & budget efficiency: **10%**
  - Explicit feedback history: **10%**
  - Climate suitability: **5%**
  - Optional trend relevance: **5%**
- **Safety Gate:** Output validator rejects forbidden phrases related to numeric attractiveness ratings, body shaming, skin lightening, cosmetic-procedure pressure, or medical diagnoses.
- **Cost Control:** Routine outfit assembly is deterministic ($0 LLM cost); Gemini is invoked only on explicit text explanation requests with low thinking/compact JSON output.

---

## 8. Business, Budget & Actual Metrics

### Initial ₹25,000 Personal Budget Ceiling (V2 Product-First Envelope — `[FACT]`)
| Category | Allocation (₹) | Actual Spent (₹) | Status |
| --- | ---: | ---: | --- |
| AI / Evaluation | 8,000 | 0 | Unspent |
| Hosting | 5,000 | 0 | Unspent |
| Testing | 4,000 | 0 | Unspent |
| UI / Tools | 3,000 | 0 | Unspent |
| Marketing Tests | 1,000 | 0 | Unspent — organic first |
| Reserve | 4,000 | 0 | Held |
| **Total** | **25,000** | **0** | **Excludes incorporation, native store fees & founder salary; separate from grant** |

- **Pricing Hypotheses (V2 Supersedes):** `₹99 / ₹199` per month (India) and `$2.99 / $4.99` per month (international) `[ASSUMPTION]` — unvalidated hypotheses, not commitments.

### Actual Product Metrics (`[FACT]`)
- **Interviews completed:** `0 / 30` (unknown until conducted)
- **Competitors verified (web):** `7 / 8` (`2026-12-09` official/web pricing & positioning captured in `/docs/PHASE0_RESEARCH_TEMPLATE.md`; hands-on mobile app tests pending) `[VERIFIED]`
- **Beta testers:** `0`
- **Onboarding completion / Save rate / D7 / D30 retention:** `unknown (pre-beta)`
- **MRR / Contribution margin / CAC / LTV:** `unknown (pre-launch)`

---

## 9. Decision Log

| Date (UTC) | Decision | Rationale | Status |
| --- | --- | --- | --- |
| `2026-12-04` | Maintain Next.js + FastAPI + Supabase as target production stack while shipping a Vite + React + Express local preview adapter in this runtime. | Honors runtime constraints without silently altering production architecture or mocking fake external cloud connections. | Documented (`pending founder sign-off`) |
| `2026-12-04` | Keep hard budget filtering and item selection 100% deterministic; restrict LLM strictly to validated JSON explanations & supportive coaching notes. | Prevents hallucinated prices, stock, broken affiliate URLs, and hard budget violations while minimizing AI API cost. | Active in preview |
| `2026-12-04` | Use server-side `gemini-4-hydrogen` adapter on explicit user action with honest error surfacing (no silent fake AI responses). | Preserves key confidentiality, respects budget caps, and maintains strict transparency when an API key is absent or rate-limited. | Active in preview |
| `2026-12-07` | Streamlined `StyleMeView` outfit cards via progressive disclosure (moved per-slot swap dropdowns, fabric/fit specs, and heuristic match breakdown into `OutfitDetailModal`). | Founder feedback identified overwritten/technical card copy; decluttering creates an optimistic, scannable lookbook while retaining full swap & transparency depth inside the detail view. | Active in preview |
| `2026-12-07` | Completed app-wide copy-reduction pass across Landing, Discover Me, Groom Me, My Wardrobe, Shop Smart, Saved Looks, Privacy & Data, Footer, and Founder Plan. | Removed internal architecture jargon and repetitive multi-sentence disclaimers from daily user screens and tucked the engine activity log behind an opt-in toggle, while preserving 18+, estimated-price, affiliate-disclosure, non-medical grooming, and export/delete safeguards. | Active in preview |
| `2026-12-07` | Added optional `Hairline & density` (full, medium, fine, receding hairline, crown/overall thinning, buzzed, clean-shaved/bald) and `Hair length` fields to Discover Me §05 and connected them to non-medical styling guidance in Groom Me. | Gives adults with thinning hair, receding hairlines, buzz cuts, or shaved/bald heads accurate, respectful styling guidance without medical claims or cosmetic-procedure pressure. | Active in preview |
| `2026-12-07` | Added optional `06. Skin Tone & Care` (Monk Skin Tone MST 1–10 with standardized zero-food-metaphor labels, undertone, sun response, and fragrance/nickel/synthetic sensitivities) connected to Style Me color harmony and Groom Me SPF/metal/scent guidance. | Brings the styling- and presentation-relevant aspects of inclusive skin-tone science into STYLIQ while strictly excluding medical diagnosis or skin-lightening claims per `AGENTS.md` §3. | Active in preview |
| `2026-12-07` | Structured Discover Me `06. Face & Skin` into explicit **Face** (face shape, eyewear) and **Skin** (MST 1–10 tone, skin type, undertone, sun response, sensitivities) sub-classifications connected to Groom Me framing and care. | Keeps styling-relevant facial framing and non-medical skin care clearly organized, optional, and free of judgmental or diagnostic claims. | Active in preview |
| `2026-12-07` | Added optional collapsible `05. Build & Proportions` (frame/build, shoulder-to-hip H/V/A/X/O balance, torso-to-leg balance, height bracket) to Discover Me and connected comfort-respecting drape/rise tips to Style Me detail views; kept `08. Basics & Budget` last. | Enables tailored silhouette and rise guidance across all gender presentations with zero fruit/food metaphors, zero attractiveness rankings, and zero main-card clutter. | Active in preview |
| `2026-12-07` | Upgraded architecture to Hybrid Constrained AI Stylist (`/api/v1/ai/curate-outfits`), added dedicated **Color Match** page with optional ephemeral zero-retention photo harmony (`/api/v1/ai/photo-color-harmony`) and manual MST/undertone fallback, added **Beyond-Platform Cross-Store Finder** (`/api/v1/ai/discover-products` + budget-filtered links across Flipkart, Amazon, Meesho, Myntra, AJIO), added `party_night_out` occasion, and added dedicated **Privacy Policy & India DPDP Act 2023 Notice** page with unbundled unticked consent tick marks. | Delivers end-to-end AI personalization, multi-marketplace shopping beyond STYLIQ's catalog, and strict DPDP Act 2023 consent/zero-photo-retention safeguards while preserving 0% hard budget violations and zero fabricated live prices/URLs. | Active in preview |
| `2026-12-07` | Shipped Gen Z & UX Upgrade Step 1: modern aesthetic taxonomy (`Clean Minimal`, `Smart Casual`, `Soft Tailored`, `Street & Utility`, `Indo-Modern`, `Festive Contemporary`), fluid Style Me **Vibe Blend** switcher, comfort-safe modern volume-contrast silhouette notes, **"One Piece, Multiple Vibes"** Wardrobe Remix engine (`generatePieceRemixes`) with Wardrobe & Outfit Detail entry points, calm AI loading skeletons, and hairline-border visual consistency pass. | Increases closet reuse and effortless everyday remixing without rigid style boxes or card clutter while preserving 0% budget and `no_tight_fits` violations. | Active in preview |

---

## 10. Known Risks, Blockers & Discrepancies

1. **Unverified Brand Name (`STYLIQ`):** Trademark & domain clearance not yet performed (`P0-07`).
2. **Unvalidated Market Hypotheses:** Zero interviews completed; pricing tiers (`₹199–399` / `$4.99–9.99`) and differentiation hypotheses are unverified `[ASSUMPTION]`.
3. **Preview Persistence Limitation:** Browser `localStorage` is single-device and unauthenticated; production requires Supabase Auth + PostgreSQL RLS before handling real user accounts or beta cohorts.
4. **Catalog Scale:** Preview ships with original seed archetypes & templates (under 100 items); Phase 2–4 targets 100–200 archetypes and 30–50 outfit templates with licensed/original assets.
5. **Legal & Compliance Pending:** India DPDP Act 2023 privacy notice, consumer disclosures, affiliate disclosure wording, GST/tax treatment, and PIERC grant rules require verification before public launch.

---

## 11. Setup & Verification Commands

```bash
npm install
npm run lint     # TypeScript typecheck (tsc --noEmit)
npm run build    # Production Vite bundle -> dist/
npm run dev      # Local Express + Vite preview server on http://localhost:3000
```

### Verified Checks (`2026-12-07T09:56Z` — `[VERIFIED]`)
- `npm run lint` (`tsc --noEmit`): passed with 0 errors.
- `npm run build` (`vite build`): succeeded.
- Deterministic invariant sweep (11 occasions × 4 budgets `₹0–₹6,000` × 5 vibes with `no_tight_fits` enabled): `660` recommendations checked (`0` budget violations, `0` slim-fit violations).
- `"One Piece, Multiple Vibes"` remix sweep (all starter wardrobe items × `₹0` and `₹3,500` caps): `30` remixes checked (`0` budget violations, `0` missing anchors, `0` slim-fit violations).
- Live AI smoke test on sample portrait (`2026-12-07`): `/api/v1/ai/photo-color-harmony` HTTP 200 (`8.3s`, `photoRetained: false`), `/api/v1/ai/curate-outfits` HTTP 200 (`0` budget violations), `/api/v1/ai/discover-products` HTTP 200 (`4.3s`, honest guided-search fallback when Google Search grounding hit `429` quota).

### Verified Checks (`2026-12-09` — `[VERIFIED]`)
- **Proprietary Fashion Intelligence & Token Optimization (`1.1.0-kb` / Dataset `2026.12.1`):**
  - Added `/docs/FASHION_INTELLIGENCE_ARCHITECTURE.md` (10-step intelligent request routing, knowledge vs. private data separation, `₹99/₹199` subscription hypotheses `[ASSUMPTION]`, future Hermes governance).
  - Added `/docs/KNOWLEDGE_SCHEMA.sql` (normalized, versioned PostgreSQL DDL with `stable_id`, `source_provenance`, `validation_status`, `confidence_level`, `version`, `last_verified_at`, cache, and AI cost ledger tables).
  - Added `/src/engine/knowledgeRouter.ts` (`routeStylingRequest` with version-aware cache, deterministic hard constraints, safety validation, and `0`-token telemetry) wired into `/src/App.tsx`.
  - **0-Token Routing Sweep (`npx tsx`):** `132` looks checked across `11` occasions × `4` budgets (`₹0`, `₹1,500`, `₹3,500`, `₹5,000`) → `0` budget violations, `0` external LLM tokens used, `cacheHitOnRepeat: true` (`0.01ms` repeat latency).
- **Dual-Mode Editorial UI & Cross-Store Showcase (`[VERIFIED]`):**
  - Updated `Header.tsx`, `KineticMarquee.tsx`, `LandingView.tsx` (7-section 3-second hero + 10-second interactive impact preview + Fashion × Grooming split + zero top-left image overlays), `ShopSmartView.tsx` (Tier 1 `PlatformButton` marketplaces + Tier 2 `designBrands.ts` 9-brand showcase + 3-brand comparison drawer + dynamic budget presets), `StyleMeView.tsx`, and `SavedLooksView.tsx`.
  - `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) passed with `0` errors.
- **V2 Portable Knowledge Schema & Seed Validator (`V2-04` — `[VERIFIED]`):**
  - Expanded `/docs/KNOWLEDGE_SCHEMA.sql` with V2 normalized relations (`knowledge_sources`, `knowledge_versions`, `style_families`, `style_aliases`, `garment_archetypes`, `garment_style_edges`, `garment_compatibility`, `outfit_templates`, `outfit_template_items`, `colour_palettes`, `palette_rules`, `fit_guidelines`, `fabric_properties`, `occasion_rules`, `climate_rules`, `regional_variants`, `grooming_guidelines`, `explanation_templates`, `evaluation_cases`, `cost_events`).
  - Added `/scripts/validate_seeds.ts` and generated `/datasets/styliq_seed_manifest.json` (`npx tsx scripts/validate_seeds.ts` → `VALID`: `6` style families, `35` garment archetypes, `8` outfit templates, `5` grooming protocols). *Known gap:* expand gradually to V2 Phase 2 target (`8` families, `100–200` archetypes, `30–50` reviewed templates).
- **WCAG 2.2 AA & Offline/Retry State Completeness (`V2-05` — `[VERIFIED]`):**
  - Added skip-to-content link (`#main-content`) and reactive `navigator.onLine` offline banner in `/src/App.tsx`.
  - Added `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-label` close controls, `Escape`-to-close keyboard support, and inline `Retry` action on `storeError` in `/src/components/ShopSmartView.tsx`.
- **Beta Hosting & Expo APK Preparation (`[VERIFIED]`):**
  - Removed hardcoded localhost assumptions in frontend API calls via `/src/lib/api.ts` (`VITE_API_BASE_URL`) in `/src/App.tsx`.
  - Added CORS allowlist (`ALLOWED_ORIGINS`) and `API_ONLY=true` mode in `/server.ts`, plus `/render.yaml` for Render backend deployment and `/public/_redirects` for Cloudflare Pages SPA routing.
  - Added `/supabase/migrations/202612090001_initial_schema.sql` and `202612090002_knowledge_schema.sql`.
  - Scaffolded `/apps/mobile` (Expo React Native app runnable in Expo Go + `eas.json` `preview` profile for `.apk` generation) and `/docs/BETA_DEPLOY_GUIDE.md`.
- **5-Bottleneck Product & UX Refactor (`2026-12-12` — `[VERIFIED]`):**
  - Simplified `Header.tsx` (removed scrolling ticker, added static micro-trust bar + 3 links `How It Works`, `Shop Smart`, `Closet` + primary CTA `Get Your Daily Look →` + 4-tab mobile bottom bar).
  - Refactored `LandingView.tsx` to a single primary hero CTA (`Build My 10-Second Blueprint` + subtle `Explore Shop Smart` link) and Target Budget Bands.
  - Added `/src/components/DailyBrief.tsx` (unified Today's Brief Command Center consolidating Outfit Formula, Color IQ, 2-min Groom Lab sync, `+ Occasion Mode` toggle, and Gap-Fill Commerce "Upgrade Piece" deep links), `/src/components/StyleCalibration.tsx` (visual MST tiles, Silver vs. Gold undertone cards, 5 SVG face silhouettes, optional on-device `<canvas>` tone sampler), and `/src/components/ProUpgradeBanner.tsx` (testing ₹99/₹199 India & $2.99/$4.99 Global WTP hypotheses `[ASSUMPTION]`).
- **Retention, Link-Trust, Code-Splitting & Auth Stages B–D (`2026-12-12` — `[VERIFIED]`):**
  - Added `/src/components/ColorSwatch.tsx` (luminance-aware `1px` contrast borders across Hero, Blueprint, `DailyBrief`, `StyleCalibration`, `ColorMatchView`, and `ShopSmartView`).
  - Added `/src/lib/retention.ts`, `/src/lib/analytics.ts`, typo-safe `normalizeSearchQuery()` in `/src/lib/marketplaces.ts`, combo diversity + ethnic/casual coherence guards in `/src/engine/stylingEngine.ts`, and `04. Beta Funnel & Link-Trust Summary` in `/src/components/SettingsPrivacyView.tsx`.
  - Code-split secondary views in `/src/App.tsx` via `React.lazy` + `Suspense` (`index-*.js` reduced from `613.56 kB` to `447.97 kB`, zero Vite chunk warnings).
  - Added `/supabase/migrations/202612120001_retention_and_telemetry.sql` (`worn_history`, `daily_contexts`, `link_mismatch_reports`, `beta_events` with RLS).
  - Added `/supabase/migrations/202612120002_auth_legal_security.sql` (`legal_documents`, `legal_acceptances`, `security_events`, `data_export_requests`, `account_deletion_requests`, idempotent `handle_new_user()` trigger, and RLS policies).
  - Installed `@supabase/supabase-js` (`--legacy-peer-deps`, `0 vulnerabilities`) and added `/src/lib/authValidation.ts` (NIST 15–128 char passphrase validator, common-password blocklist, open-redirect guard), `/src/lib/supabase.ts` (PKCE client adapter; hides unconfigured OAuth buttons), and lazy-loaded `/src/components/AuthViews.tsx` (`login`, `register`, `verify_email`, `forgot_password`, `reset_password`) wired into `/src/App.tsx` and `/src/components/Footer.tsx`.
  - Updated `.env.example` with non-secret Supabase/OAuth/email/legal placeholders.
  - **Verification:** `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) passed with exit code `0`. *Known gap:* live Supabase auth/OAuth/SMTP flows require founder-configured env vars and migration deployment; `/auth/callback` server route, full Stage F onboarding route, and automated E2E tests are pending.
- **Imported `mobile/` Capacitor Build Auth, Routing, Onboarding & Legal Implementation (`2026-12-14` — `[VERIFIED]`):**
  - Installed `@supabase/supabase-js` (`0 vulnerabilities`) in `mobile/`, added `mobile/.gitignore`, `mobile/.env.example`, and populated gitignored `mobile/.env` from existing public Supabase config.
  - Added `/mobile/authCore.mjs` + `authCore.d.mts` (NIST 15–128 char passphrase rules, compromised blocklist, email normalization, 18+/Terms validation, open-redirect guard, 17-route map, rate-limited `createAuthMiddleware` for `/api/auth/validate-password`, `/api/auth/register-validate`, `/api/auth/session`, `/api/auth/account/delete`) wired into `/mobile/vite.config.mjs`.
  - Added `/mobile/supabaseAuth.ts`, `/mobile/AuthPages.tsx` (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/callback` + conditional Google/Apple OAuth + post-OAuth 18+/Terms gate), `/mobile/OnboardingFlow.tsx` (4-step optional Style DNA `/onboarding`), `/mobile/AccountAndLegal.tsx` (`/settings/account`, `/settings/privacy`, `/settings/security`, `/settings/export-data`, `/delete-account`, `/privacy-policy`, `/terms`, `/cookie-policy`, `/ai-policy`, `/contact` with `[PLACEHOLDER]` legal entity markers), and wired into `/mobile/main.tsx` + `/mobile/style.css`.
  - Added `/mobile/auth.test.mjs` (`node --test auth.test.mjs` -> `6/6 PASS`, `0` fail) and `npm run build` (`tsc && vite build` -> `0` errors in `315ms`). *Known gap:* server-side `/api/auth/account/delete` requires `SUPABASE_SERVICE_ROLE_KEY` in server env; `engine.test.mjs` requires Node 24 TS stripping (`Node v20.18.0` installed).
- **`mobile/` Home Screen Pastel-Editorial & Flattened Feed Refactor (`2026-12-18` — `[VERIFIED]`):**
  - Added `/mobile/uiTokens.ts` (`UI_TOKENS`, `formatGreeting`, `formatContextPill`) and loaded `Plus Jakarta Sans` in `/mobile/index.html`.
  - Refactored `/mobile/main.tsx` and `/mobile/style.css` to a unified single-column Home feed: removed nested outer box wrappers on `.hero` and `.finishLook`, aligned the 3-piece outfit grid (`.board` 3-column strip with `4/5` frames), consolidated the action row (`.heroActionBar` with primary `Try on this outfit` + quiet `Another` / `Find missing`), flattened `FINISHING TOUCHES` into equal-height horizontal rows (`.finishGrid` / `.tipCard`), preserved `>= 44px` tap targets, `:focus-visible`, `aria-pressed` / `aria-current="page"`, and `prefers-reduced-motion`.
  - **Verification (`2026-12-18`):** `mobile`: `node --test auth.test.mjs` (`6/6 PASS`) and `npm run build` (`tsc && vite build`, `0` errors); root: `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) passed (`0` errors). *Known gap:* `mobile/engine.test.mjs` remains untested under `Node v20.18.0` (requires Node 24 TS execution).

---

## 12. Next Exact Task & Resume Instructions

1. Read `/STYLIQ_MASTER_CONTEXT.md` and `/AGENTS.md`.
2. Inspect `git status` and reconcile any file changes.
3. **Next exact task:** Founder answers Section 3 auth config questionnaire (legal entity name, domain, support/privacy emails, Supabase project/region, SMTP provider, OAuth flags), deploys `202612120001` & `202612120002` migrations in Supabase, and tests live Stage C/D auth flows + Stage F/G (`account_deletion` public route & legal pages). In parallel, continue **`P0-02`** (Competitor Research Matrix verification) and **`P0-04`** (PIERC inquiry).
4. **Founder approvals needed before advancing past Phase 0:** Primary target niche selection, STYLIQ trademark/backup names, interview script sign-off, and confirmation of personal ₹25k ceiling vs PIERC grant category rules.
