# STYLIQ — Architecture Specification

- **Last Updated (UTC):** `2026-12-04T10:06:38Z`
- **Pattern:** Modular Monolith with Shared Typed API Contracts (no microservices, no vector DB unless measured need).

## 1. Dual-View Architecture: Target Production vs. Current Preview Adapter

| Layer | Target Production Stack (`[PLANNED]`) | Current Local Preview Adapter (`[FACT]`) |
| --- | --- | --- |
| **Web Frontend** | Next.js (App Router, TypeScript, Tailwind CSS) | Vite 8 + React 19 + TypeScript + Tailwind CSS v4 |
| **Mobile** | React Native / Expo (Android Phase 7, iOS Phase 8) | Responsive mobile-first web layout |
| **API Backend** | Python FastAPI + Pydantic v2 | Node.js Express (`server.ts`) mounting Vite middleware |
| **Database & Auth** | Supabase PostgreSQL + Supabase Auth + RLS | Browser `localStorage` adapter (single-device, explicitly labeled) |
| **Private Storage** | Supabase Storage w/ signed URLs (opt-in Phase 9 photos) | None (manual entries only; zero raw user photo uploads) |
| **AI Adapter** | Provider-independent interface (`GeminiAdapter`, swappable) | Server-side `GeminiAdapter` (`@google/genai`, `gemini-4-hydrogen`) + deterministic engine |
| **CI/CD & Tests** | GitHub Actions (`pytest`, frontend unit, Playwright E2E) | Local `npm run lint` (`tsc --noEmit`) + `npm run build` |

## 2. Styling Recommendation Pipeline

```text
Structured Input (Profile + Occasion + Hard Budget + Climate + Wardrobe)
  │
  ▼
[1] Hard Filter Stage (Deterministic — NEVER overridden)
    • Exclude presentation/comfort mismatches
    • Enforce owned-item matching first (if wardrobe-first enabled)
    • Enforce incremental_purchase_cost <= hard_budget_cap
  │
  ▼
[2] Candidate Retrieval & Heuristic Ranking (Deterministic)
    Score = 0.30 * style
          + 0.25 * occasion
          + 0.20 * budget_efficiency
          + 0.10 * fit_and_climate
          + 0.10 * color_harmony
          + 0.05 * explicit_feedback
    Diversity filter ensures 3 distinct silhouettes / primary templates.
  │
  ▼
[3] Optional LLM Explanation Layer (Server-Side Provider Adapter)
    • Receives ONLY sanitized non-PII outfit metadata & style constraints
    • Prompts Gemini with strict JSON responseSchema
    • Output limited to supportive explanation, styling tips, fit note, grooming link
    • Never alters prices, items, links, or budget arithmetic
  │
  ▼
[4] Schema & Safety Validation Gate
    • Validates required JSON keys & string lengths
    • Blocks forbidden patterns (attractiveness scores, body shaming, skin lightening, medical diagnoses)
    • Records non-sensitive telemetry (model, latency_ms, tokens)
  │
  ▼
[5] Explicit Safe Fallback / Error Transparency
    • Deterministic explanation always available and clearly labeled
    • Live AI errors returned honestly to client (never disguised as AI output)
```

## 3. Security & Privacy Controls
- Server-only `GEMINI_API_KEY`; never bundled into client JS.
- Request body size limit (`64kb`) and in-memory per-IP rate limiting on `/api/v1/ai/*` in preview; Redis/Supabase-backed quota ledger in production.
- No PII (email, full name, raw images) sent to logs or AI prompts.
- Strict SQL Row-Level Security policies defined in `/docs/SCHEMA.sql` ensuring `auth.uid() = user_id` ownership isolation on all private tables.
- Prompt injection mitigation: untrusted free-text notes are stripped of control markers, bounded to 160 characters, and placed inside structured data fields with explicit system instructions treating user notes strictly as styling preferences.

## 4. Migration Path from Preview to Phase 1 Production
1. Initialize `apps/web` (porting `src/components`, `src/types`, design tokens) and `services/api` (porting `src/engine/stylingEngine.ts` logic to deterministic Python/Pydantic + `pytest` budget invariant suite).
2. Apply `/docs/SCHEMA.sql` as initial Supabase migration in `supabase/migrations/0001_initial_schema.sql`.
3. Add automated ownership-isolation tests across two distinct test JWT accounts verifying zero cross-tenant reads/writes.
4. Wire CI workflow (`.github/workflows/ci.yml`) for lint, typecheck, `pytest`, build, and Playwright smoke tests.
