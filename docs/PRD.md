# STYLIQ — Product Requirements Document (PRD v0.1 Draft)

- **Status:** Draft — Pending Phase 0 validation (`P0-02`, `P0-03`, `P0-05`)
- **Last Updated (UTC):** `2026-12-04T10:06:38Z`
- **Owner:** Solo Founder (Parul University, India)

## 1. Problem Statement (`[ASSUMPTION]` — Verify in 30 interviews)
Students and early-career adults (18–30) frequently struggle to assemble occasion-appropriate, weather-comfortable outfits and coordinated grooming within tight budgets. Existing tools either push new fast-fashion purchases, ignore grooming/accessories, lack Indian occasion & climate relevance (e.g., Sangeet, campus presentations, humid summers, monsoons), or rely on judgmental appearance scoring.

## 2. Target Audience (Initial Segment)
- **Age:** Adults 18–30 only (strict 18+ gate).
- **Geography:** India first (university campuses & tier-1/2 early-career metros), architected for global English-speaking expansion (Phase 8+).
- **Primary Personas (`[ASSUMPTION]`):**
  1. Final-year university student preparing for placements, presentations, fests, and casual hangouts on a ₹1,500–₹4,000/month discretionary budget.
  2. Early-career professional (0–4 yrs experience) building a versatile work-to-weekend & festive capsule wardrobe without wasteful impulse buying.

## 3. Core Jobs-To-Be-Done (`[ASSUMPTION]` — Top 3 to validate in `P0-03`)
1. *"Tell me what to wear and how to groom for a specific upcoming event using what I already own first."*
2. *"If I need to buy one or two pieces, keep my total spend strictly under my budget cap."*
3. *"Explain why the combination fits my climate, comfort, and identity in plain, encouraging language."*

## 4. MVP Functional Requirements (Phases 1–4)
- **FR-01 Guest First Recommendation:** Allow guests to generate a first 3-outfit recommendation before creating an account; prompt sign-in to sync/save cross-device (production).
- **FR-02 Discover Me (Profile & Consent):** Editable style profile with optional proportions, fit comfort, climate/region, presentation preference, budget ceiling, locale/currency, 18+ confirmation, and granular consent checkboxes with timestamps.
- **FR-03 Style Me (3 Coordinated Outfits):** Structured occasion request producing 3 distinct looks, showing owned vs estimated-to-buy items, exact incremental cost, fit/fabric rationale, color swatches, and per-slot budget-safe alternatives.
- **FR-04 Hard Budget Guarantee:** Incremental purchase cost of every recommended look MUST be `<=` user budget cap (zero silent overrides). When no look fits the cap, explicitly return a transparent empty/relaxation suggestion instead of breaking the budget.
- **FR-05 Groom Me:** Non-medical hair, facial hair (when applicable), minimal accessories, climate-suitable fragrance family, and basic care checklist coordinated with the chosen occasion/outfit.
- **FR-06 My Wardrobe (Manual CRUD):** Add, edit, filter, search, track wear count, and delete owned items. No mandatory photo uploads.
- **FR-07 Shop Smart:** Owned items prioritized first; gap items presented with clearly labeled estimated price ranges and explicit affiliate disclosure banner.
- **FR-08 Explicit Feedback Loop:** Save, "Helpful", and "Too formal / Too casual / Over style comfort / Color shift" signals stored and fed into ranking heuristic (5% weight initially).
- **FR-09 Privacy, Export & Deletion:** Downloadable JSON export of all personal data and permanent delete-account/wipe control.

## 5. Non-Functional Requirements
- **Accessibility:** WCAG 2.1 AA contrast (`≥4.5:1` body, `≥3:1` large), full keyboard navigation, visible focus states, touch targets `≥44px` on mobile.
- **Latency:** Target p95 `< 10s` for text recommendation enrichment (deterministic baseline `< 100ms`).
- **Safety:** Zero attractiveness scores, skin-lightening, body shaming, or medical diagnosis text.
- **Internationalization Readiness:** English-first copy with currency/locale (`INR`, `USD`, `GBP`, `AED`), metric/imperial units, and regional catalog extensibility.

## 6. Explicit MVP Non-Goals (Deferred)
- Virtual try-on / generative photo edits (`Phase 9`)
- Computer-vision automatic wardrobe photo tagging (`Phase 9`)
- Separate conversational "Confidence Coach" chatbot (embedded philosophy in MVP)
- Live multi-retailer scraping or unverified real-time inventory claims
- Native iOS / Android builds (`Android Phase 7`, `iOS Phase 8`)
- Under-18 teen accounts

## 7. Beta Success Targets (`[ASSUMPTION]` — Phase 5 denominators defined before beta)
- Onboarding completion rate: `≥ 70%` (`completed_profile / started_onboarding`)
- Recommendation usefulness rating: `≥ 75%` (`positive_feedback / rated_recommendations`)
- Outfit save rate: `≥ 30%` (`sessions_with_save / sessions_with_results`)
- Retention: `D7 ≥ 25%`, `D30 ≥ 15%` (measured on mature cohorts only)
- Critical security or safety defects: `0`
