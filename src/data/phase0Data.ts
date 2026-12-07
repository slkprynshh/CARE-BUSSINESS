import { Phase0Task } from '../types/styliq';

export const INITIAL_PHASE0_TASKS: Phase0Task[] = [
  {
    id: 'P0-01',
    priority: 'P0',
    title: 'Initialize canonical handover, AGENTS rules, PRD, Architecture, Schema DDL, and research template',
    dependencies: [],
    acceptanceCriteria: 'Files exist in repo, separate facts vs assumptions vs planned, contain zero secrets or invented data.',
    status: 'done',
    notes: 'Created STYLIQ_MASTER_CONTEXT.md, AGENTS.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/SCHEMA.sql, docs/PHASE0_RESEARCH_TEMPLATE.md.',
  },
  {
    id: 'P0-02',
    priority: 'P0',
    title: 'Verify 5+ closest competitors from official sources and hands-on tests',
    dependencies: ['P0-01'],
    acceptanceCriteria: 'Capture dates, official URLs, verified prices, grooming & India coverage, and real UX gaps logged without guesswork.',
    status: 'pending',
  },
  {
    id: 'P0-03',
    priority: 'P0',
    title: 'Conduct 30 consented user interviews (adults 18–30)',
    dependencies: ['P0-01'],
    acceptanceCriteria: '30 anonymized structured notes, coded pain frequencies, top 3 jobs-to-be-done, and willingness-to-pay ranges.',
    status: 'pending',
  },
  {
    id: 'P0-04',
    priority: 'P0',
    title: 'Contact PIERC (Parul University) for written grant eligibility and allowable expenses',
    dependencies: [],
    acceptanceCriteria: 'Written response detailing eligible categories (cloud, AI API, domain, legal, marketing) and reporting/invoice rules.',
    status: 'pending',
  },
  {
    id: 'P0-05',
    priority: 'P0',
    title: 'Define primary launch segment and top 3 occasions from evidence',
    dependencies: ['P0-02', 'P0-03'],
    acceptanceCriteria: 'Signed 1-page wedge decision in docs/PRD.md with explicit MVP exclusions.',
    status: 'pending',
  },
  {
    id: 'P0-06',
    priority: 'P0',
    title: 'Validate pricing and free-quota hypotheses (₹199–399 India / $4.99–9.99 intl)',
    dependencies: ['P0-03'],
    acceptanceCriteria: 'Price sensitivity summary backed by interview data and contribution margin model.',
    status: 'pending',
  },
  {
    id: 'P0-07',
    priority: 'P0',
    title: 'Trademark and domain clearance check for STYLIQ',
    dependencies: [],
    acceptanceCriteria: 'IP India public search (Class 9/42/45) logged + 2 backup names shortlisted before branding spend.',
    status: 'pending',
  },
  {
    id: 'P0-08',
    priority: 'P0',
    title: 'Complete risk register and privacy/compliance checklist (DPDP Act, consumer disclosures)',
    dependencies: ['P0-02', 'P0-04'],
    acceptanceCriteria: 'Top risks scored with concrete mitigations and pre-launch review owner.',
    status: 'pending',
  },
  {
    id: 'P0-09',
    priority: 'P1',
    title: 'Ratify preview styling pipeline weights, taxonomy, and nonjudgmental UX rules',
    dependencies: ['P0-01'],
    acceptanceCriteria: 'Founder reviews interactive preview, approves or adjusts heuristic weights and onboarding fields.',
    status: 'in_progress',
  },
  {
    id: 'P0-10',
    priority: 'P0',
    title: 'Phase 0 Exit Gate Go / No-Go review',
    dependencies: ['P0-02', 'P0-03', 'P0-04', 'P0-05', 'P0-06', 'P0-07', 'P0-08'],
    acceptanceCriteria: 'Founder signs off scope and hypotheses before incurring production infrastructure costs.',
    status: 'pending',
  },
];

export const COMPETITOR_TARGETS = [
  { name: 'Style DNA', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'Alta', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'StyleBuddy', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'Acloset', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'Whering', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'Cladwell', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'Indyx', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
  { name: 'General AI Assistants', status: 'Verification pending', pricing: 'Unverified', grooming: 'Unverified', indiaFocus: 'Unverified', wardrobeBudget: 'Unverified' },
];

export const INITIAL_BUDGET_LEDGER = [
  { category: 'Domain', plannedInr: 1000, spentInr: 0, note: 'Hold until P0-07 name clearance' },
  { category: 'Hosting', plannedInr: 3000, spentInr: 0, note: 'Web-first free/starter tiers initially' },
  { category: 'Storage', plannedInr: 2000, spentInr: 0, note: 'Photos optional/deferred until Phase 9' },
  { category: 'AI API', plannedInr: 5000, spentInr: 0, note: 'Deterministic ranking reduces token spend' },
  { category: 'Tools', plannedInr: 3000, spentInr: 0, note: 'Verify student discounts first' },
  { category: 'Automation', plannedInr: 2000, spentInr: 0, note: 'Keep read-only & capped early' },
  { category: 'Android Registration', plannedInr: 2500, spentInr: 0, note: 'Defer until Phase 7 web validation' },
  { category: 'Branding', plannedInr: 1000, spentInr: 0, note: 'After trademark screening' },
  { category: 'Marketing', plannedInr: 3000, spentInr: 0, note: 'Organic campus ambassadors first' },
  { category: 'Reserve', plannedInr: 2500, spentInr: 0, note: 'Unallocated buffer' },
];

export const PHASE_ROADMAP = [
  { phase: 'Phase 0', window: 'Dec 2026', focus: 'Validation, 5+ competitors, 30 interviews, PIERC grant check, PRD & name clearance', gate: 'Founder approves scope & evidence-backed hypotheses', status: 'In progress' },
  { phase: 'Phase 1', window: 'Dec–Jan 2027', focus: 'Repo, design tokens, responsive shell, Supabase auth/RLS migrations, CI', gate: 'Reproducible setup, build/lint/test & ownership tests pass', status: 'Preview adapter' },
  { phase: 'Phase 2', window: 'Jan 2027', focus: 'Onboarding, editable profile, optional fields, consent, seed catalog, rule engine', gate: 'Profile persists, edits/deletion work, deterministic budget tests pass', status: 'Preview adapter' },
  { phase: 'Phase 3', window: 'Jan–Feb 2027', focus: 'Occasion request, 3 outfit cards, grooming, save/feedback, AI JSON adapter & fallback', gate: 'Zero hard budget violations, p95 < 10s text, ≥75% useful target in beta', status: 'Preview adapter' },
  { phase: 'Phase 4', window: 'Feb 2027', focus: 'Manual wardrobe CRUD, owned-item reuse, incremental gaps, disclosed links', gate: 'Ownership isolation, exact incremental purchase cost, E2E pass', status: 'Preview adapter' },
  { phase: 'Phase 5', window: 'Feb–Mar 2027', focus: '50–100 beta testers, usability, a11y, security/privacy review, export/deletion', gate: '70% onboarding, 30% save, D7 25%, D30 15%, 0 critical defects', status: 'Planned' },
  { phase: 'Phase 6', window: 'Mar–Apr 2027', focus: 'Production web launch, legal/privacy review, campus ambassadors, grant pitch', gate: 'Approved prod checklist, spending cap, rollback plan', status: 'Planned' },
  { phase: 'Phase 7', window: 'Apr–Sep 2027', focus: 'Subscription experiments (₹199–399 / $4.99–9.99), affiliate pilot, Expo Android', gate: 'Verified billing lifecycle & positive contribution margin', status: 'Planned' },
  { phase: 'Phase 8', window: 'Oct 2027–Jun 2028', focus: 'iOS, US/UK/CA/AU/UAE pilots, localized sizing/currency, ASO', gate: 'Measured regional retention, CAC, and contribution margin', status: 'Planned' },
  { phase: 'Phase 9', window: 'Jul–Dec 2028', focus: 'Opt-in photo tagging, weather/calendar, consented try-on, isolated Hermes agents', gate: 'Quality/cost/privacy evals, human approval gates, kill switch', status: 'Planned' },
  { phase: 'Phase 10', window: '2029', focus: 'Scale proven channels, B2B pilots, selective hiring, cost optimization', gate: 'Ambition: 100k MAU, 5k paid, ₹5–10L MRR (quarterly review)', status: 'Planned' },
];

export const FOUNDER_DECISIONS_NEEDED = [
  {
    id: 'DEC-01',
    topic: 'Initial Primary Segment Wedge',
    question: 'Start Phase 0 interviews exclusively with Parul University students (placements & campus fests) or split 15 students + 15 early-career professionals (0–3 yrs)?',
    whyItMatters: 'Students provide fast campus reach, while early-career adults may show stronger subscription willingness-to-pay.',
  },
  {
    id: 'DEC-02',
    topic: 'Working Name & Backup Names',
    question: 'Provide 2 backup brand names alongside STYLIQ before running the IP India trademark screen and domain checks.',
    whyItMatters: 'Avoids rework or losing ₹1,000+ branding/domain spend if STYLIQ has a Class 9/42/45 conflict.',
  },
  {
    id: 'DEC-03',
    topic: 'PIERC Grant Application Timing',
    question: 'Confirm the next PIERC / SSIP submission deadline and send the eligibility email before committing any reimbursable expenses.',
    whyItMatters: 'Grant expenses require separate invoices, prior approval, and eligible categories.',
  },
  {
    id: 'DEC-04',
    topic: 'Production Hosting & Repo Cutover',
    question: 'Confirm whether to bootstrap the Next.js + FastAPI + Supabase monorepo on GitHub immediately after Phase 0 Gate approval.',
    whyItMatters: 'This interactive app runs a Vite + Express preview adapter; real multi-user beta requires PostgreSQL RLS and server auth.',
  },
];

export const RISK_REGISTER = [
  { id: 'R-01', risk: 'Trademark conflict on STYLIQ', likelihood: 'Medium', impact: 'High', mitigation: 'Run IP India public search + keep 2 backups before buying domain/logo.' },
  { id: 'R-02', risk: 'Wardrobe manual entry drop-off', likelihood: 'High', impact: 'High', mitigation: 'Guest instant 3-look flow first; optional 1-click capsule starter; no mandatory photos.' },
  { id: 'R-03', risk: 'Low student willingness to pay', likelihood: 'High', impact: 'High', mitigation: 'Test student vs early-career cohorts in 30 interviews; validate ₹199–399 vs affiliate mix.' },
  { id: 'R-04', risk: 'AI API cost creep on free tier', likelihood: 'Medium', impact: 'Medium', mitigation: 'Deterministic ranking costs ₹0; LLM gated behind explicit user action & daily quotas.' },
  { id: 'R-05', risk: 'Unsafe or judgmental AI output', likelihood: 'Low', impact: 'High', mitigation: 'Strict system prompt + deterministic regex safety validator + zero attractiveness scoring.' },
  { id: 'R-06', risk: 'Stale prices / broken affiliate links', likelihood: 'Medium', impact: 'Medium', mitigation: 'Label all prices as estimates; never claim live stock; add last-verified date per product.' },
  { id: 'R-07', risk: 'DPDP Act & consumer disclosure gaps', likelihood: 'Medium', impact: 'High', mitigation: 'Data minimization, explicit consent ledger, JSON export, hard delete, legal check pre-launch.' },
];
