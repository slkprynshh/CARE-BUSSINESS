# STYLIQ — Proprietary Fashion Intelligence & Token Optimization Architecture

- **Document Version:** `1.0.0`
- **Engine Version:** `1.1.0-kb`
- **Knowledge Dataset Version:** `2026.12.1`
- **Status:** `[FACT]` Implemented in preview deterministic router (`src/engine/knowledgeRouter.ts`) · `[PLANNED]` PostgreSQL migration (`docs/KNOWLEDGE_SCHEMA.sql`)

---

## 1. Strategic Objective

STYLIQ does not depend on external LLMs for routine styling, grooming, or budget-filtered shopping requests.
- **Long-Term Optimization Target (`[ASSUMPTION]`):** Handle 90–95% of supported routine recommendation requests internally with **zero external LLM tokens**, subject to measured recommendation usefulness (long-term target ≥ 90%) and actual cohort usage.
- **Current Verified Baseline (`[VERIFIED]`):** All routine 3-look outfit + grooming generations in `src/engine/stylingEngine.ts` + `src/engine/knowledgeRouter.ts` execute with **0 external LLM tokens** and deterministic hard-constraint enforcement.

---

## 2. Knowledge Database vs. Private Customer Data

Company-controlled fashion knowledge is stored separately from private customer profiles, wardrobes, and consent records (`docs/KNOWLEDGE_SCHEMA.sql` + `docs/SCHEMA.sql`):

- **Every knowledge record includes:**
  - `stable_id` (immutable identifier, e.g., `kb-top-linen-white-01`)
  - `source_provenance` (e.g., `STYLIQ Original Textile & Silhouette Spec v1`)
  - `validation_status` (`draft` | `reviewed` | `verified` | `deprecated`)
  - `confidence_level` (`0.00–1.00`)
  - `version` (semver/date tag)
  - `last_verified_at` (UTC timestamp)
- **Domains covered:** Style families, gender-inclusive clothing collections, clothing archetypes, outfit templates, color palettes & harmony, MST/undertone guidance, body proportion & fit guidance, fabric properties, climate/occasion/regional suitability, hairstyles, beard styles, accessories, budget-aware rules, parameterized explanation templates, and trends.
- **Ethics & Safety Invariants:** Never infer preferences solely from age, gender, nationality, skin tone, or body proportions; never score attractiveness or frame natural physical traits as defects; never fabricate live retail prices or stock.

---

## 3. 10-Step Intelligent Request Routing

Implemented in `src/engine/knowledgeRouter.ts` (`routeStylingRequest`):

1. **Validate Request:** Sanitize occasion, climate, budget ceiling (`>= 0`), and profile inputs.
2. **Classify Request Type:** `routine_outfit`, `piece_remix`, `color_harmony`, or `conversational_creative`.
3. **Check Version-Aware Cache:** Keyed by `(ENGINE_VERSION, DATASET_VERSION, profileHash, wardrobeHash, requestParams)`.
4. **Retrieve Fashion Knowledge:** Load verified archetypes, templates, grooming protocols, and proportion rules.
5. **Apply Deterministic Hard Constraints:** Maximum incremental budget ceiling, presentation preferences, comfort boundaries (`no_tight_fits`, `no_synthetic`, `no_sleeveless`, `no_heavy_layers`, `flat_footwear_only`), and color exclusions.
6. **Generate & Rank Combinations:** Weighted heuristic scoring (`style 30%`, `occasion 25%`, `budget 20%`, `fit & climate 10%`, `color 10%`, `feedback 5%`) prioritizing owned wardrobe items first.
7. **Parameterized Template Explanations:** Populate structured explanation templates with zero LLM tokens.
8. **Validate Recommendation Quality:** Assert `incrementalCost <= hardBudgetInr`, zero forbidden phrases, and minimum slot completeness.
9. **Return Result + Telemetry:** Emit `routedInternally: true`, `llmTokensUsed: 0`, `cacheHit`, and `latencyMs`.
10. **Selective External AI (Only When Required):** Reserved for complex conversational styling, unusual creative requests, optional ephemeral photo color harmony, or grounded web store discovery—protected by DPDP consent, compact prompts (never sending the full KB), per-request cost tracking, monthly spend caps, and deterministic fallback if unavailable.

---

## 4. Token Optimization, Economics & Future Agents

- **Pricing Experiments (`[ASSUMPTION]` — unvalidated):** Exploring `₹99/mo` and `₹199/mo` tiers in India with meaningful free deterministic functionality and credit-capped generative AI features.
- **Continuous Improvement:** Likes, saves, adjustments, and wear feedback update individual preference weights only—production fashion rules are never auto-mutated without human review.
- **Future Hermes Agents (`[PLANNED]` Phase 9):** Research, knowledge validation, localization, feedback synthesis, and cost optimization agents gated by explicit human approval before publishing knowledge updates.
