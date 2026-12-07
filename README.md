# STYLIQ

**Tagline:** Your style. Your identity. Your confidence.  
**Status:** Phase 0 initialized + runnable Local Preview Adapter *(working name — trademark & domain not yet cleared)*

An AI personal presentation companion for adults (18–30), built India-first and global by design. One editable personal profile coordinates clothing, grooming, wardrobe reuse, strict budget discipline, and supportive, nonjudgmental presentation guidance.

## Key Governance & Reference Files
- [`STYLIQ_MASTER_CONTEXT.md`](./STYLIQ_MASTER_CONTEXT.md) — Canonical handover & phase state
- [`AGENTS.md`](./AGENTS.md) — Engineering, safety, security, and session rules
- [`docs/PRD.md`](./docs/PRD.md) — Product Requirements Document (v0.1 draft)
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Target production stack vs. local preview adapter
- [`docs/SCHEMA.sql`](./docs/SCHEMA.sql) — Reference Supabase PostgreSQL DDL & RLS policies (16 tables)
- [`docs/PHASE0_RESEARCH_TEMPLATE.md`](./docs/PHASE0_RESEARCH_TEMPLATE.md) — Blank competitor matrix, 30-interview guide, PIERC checklist

## Runtime Note
The target production stack is **Next.js (TypeScript, Tailwind) + Python FastAPI/Pydantic + Supabase (PostgreSQL, Auth, private Storage) + provider-independent AI adapter**. This workspace runs a compatible **Vite + React + Express local preview adapter** on port `3000` using browser `localStorage` for single-device persistence and an optional server-side Gemini adapter (`/api/v1/ai/explain-outfits`).

## Local Setup
```bash
npm install
npm run lint    # TypeScript check
npm run build   # Production bundle
npm run dev     # Preview server on http://localhost:3000
```

Configure server-side secrets only via environment variables (see `.env.example`). Never commit real keys or personal user data.
