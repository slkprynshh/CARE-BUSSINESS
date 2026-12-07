import React, { useState } from 'react';
import {
  COMPETITOR_TARGETS,
  FOUNDER_DECISIONS_NEEDED,
  INITIAL_BUDGET_LEDGER,
  PHASE_ROADMAP,
  RISK_REGISTER,
} from '../data/phase0Data';
import { Phase0Task } from '../types/styliq';

interface FounderPlanViewProps {
  tasks: Phase0Task[];
  onCycleTaskStatus: (id: string) => void;
  aiConfigured: boolean | null;
}

type PlanTab = 'backlog' | 'roadmap' | 'competitors' | 'budget' | 'decisions' | 'architecture';

const SCHEMA_TABLES = [
  'profiles',
  'style_profiles',
  'consent_records',
  'clothing_items',
  'outfit_templates',
  'wardrobe_items',
  'styling_requests',
  'recommendations',
  'recommendation_items',
  'saved_outfits',
  'feedback',
  'grooming_recommendations',
  'products',
  'usage_events',
  'subscriptions',
  'usage_ledger',
];

export const FounderPlanView: React.FC<FounderPlanViewProps> = ({
  tasks,
  onCycleTaskStatus,
  aiConfigured,
}) => {
  const [tab, setTab] = useState<PlanTab>('backlog');

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const totalBudget = INITIAL_BUDGET_LEDGER.reduce((s, r) => s + r.plannedInr, 0);
  const totalSpent = INITIAL_BUDGET_LEDGER.reduce((s, r) => s + r.spentInr, 0);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
      <header className="pb-6 border-b border-[#E2E2DC]">
        <p className="text-xs text-[#52524E] mb-2">
          STYLIQ_MASTER_CONTEXT.md v1.0.0 · Phase 0 — Validation & Scope
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
          Founder Build Plan
        </h1>
        <p className="mt-2.5 text-sm text-[#52524E] max-w-[60ch]">
          Target stack: Next.js, FastAPI, Supabase. All research, interviews, and budgets below are
          tracked honestly with zero invented figures.
        </p>
      </header>

      {/* Honest Pre-Validation Facts Strip */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums">
        <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
          <p className="text-lg font-medium text-[#141413]">
            {doneCount}/{tasks.length}
          </p>
          <p className="text-xs font-sans text-[#52524E] mt-1">Phase 0 tasks complete</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
          <p className="text-lg font-medium text-[#141413]">0 / 30</p>
          <p className="text-xs font-sans text-[#52524E] mt-1">Real interviews logged</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
          <p className="text-lg font-medium text-[#141413]">0 / 8</p>
          <p className="text-xs font-sans text-[#52524E] mt-1">Competitors verified</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
          <p className="text-lg font-medium text-[#141413]">
            ₹{totalSpent.toLocaleString('en-IN')} / ₹{totalBudget.toLocaleString('en-IN')}
          </p>
          <p className="text-xs font-sans text-[#52524E] mt-1">Initial budget spent</p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Founder build plan sections"
        className="mt-8 flex flex-wrap gap-1 bg-[#EFEFEB] p-1 rounded-sm"
      >
        {(
          [
            ['backlog', 'Phase 0 Backlog'],
            ['decisions', 'Decisions & Risks'],
            ['competitors', 'Competitors (Pending)'],
            ['budget', 'Budget & Grant Ledger'],
            ['roadmap', 'Phase 0–10 Roadmap'],
            ['architecture', 'Architecture & Files'],
          ] as Array<[PlanTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
              tab === id
                ? 'bg-[#FFFFFF] text-[#141413] font-semibold'
                : 'text-[#52524E] hover:text-[#141413]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'backlog' && (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E2DC] text-[#52524E]">
                <tr>
                  <th className="py-3 px-4 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">Task & Acceptance Criteria</th>
                  <th className="py-3 px-4 font-medium">Depends On</th>
                  <th className="py-3 px-4 font-medium text-right">Status (click to update)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEB]">
                {tasks.map((task) => (
                  <tr key={task.id} className="align-top">
                    <td className="py-3.5 px-4 font-mono text-[#141413] whitespace-nowrap tabular-nums">
                      {task.id} · {task.priority}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-sm font-medium text-[#141413]">{task.title}</p>
                      <p className="text-xs text-[#52524E] mt-1">
                        Exit criteria: {task.acceptanceCriteria}
                      </p>
                      {task.notes && (
                        <p className="text-[11px] text-[#6E6E68] mt-1">{task.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#6E6E68] whitespace-nowrap">
                      {task.dependencies.length > 0 ? task.dependencies.join(', ') : 'None'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onCycleTaskStatus(task.id)}
                        className={`px-3 py-1.5 text-xs font-medium border rounded-sm cursor-pointer ${
                          task.status === 'done'
                            ? 'border-[#1E5631] text-[#1E5631]'
                            : task.status === 'in_progress'
                            ? 'border-[#1B3A4B] text-[#1B3A4B]'
                            : 'border-[#C9C9C0] text-[#52524E]'
                        }`}
                      >
                        {task.status === 'done'
                          ? 'Done'
                          : task.status === 'in_progress'
                          ? 'In progress'
                          : 'Pending'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'decisions' && (
          <div className="space-y-8">
            <section>
              <h2 className="font-sans text-base font-semibold text-[#141413] mb-3">
                Founder Decisions Needed
              </h2>
              <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm divide-y divide-[#EFEFEB]">
                {FOUNDER_DECISIONS_NEEDED.map((d) => (
                  <div key={d.id} className="p-5">
                    <p className="text-xs font-mono text-[#6E6E68]">
                      {d.id} · {d.topic}
                    </p>
                    <p className="text-sm font-semibold text-[#141413] mt-1">{d.question}</p>
                    <p className="text-xs text-[#52524E] mt-1.5">{d.whyItMatters}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-sans text-base font-semibold text-[#141413] mb-3">
                Phase 0 Risk Register Seed
              </h2>
              <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E2DC] text-[#52524E]">
                    <tr>
                      <th className="py-3 px-4 font-medium">ID</th>
                      <th className="py-3 px-4 font-medium">Risk</th>
                      <th className="py-3 px-4 font-medium">Likelihood</th>
                      <th className="py-3 px-4 font-medium">Impact</th>
                      <th className="py-3 px-4 font-medium">Mitigation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFEB]">
                    {RISK_REGISTER.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 px-4 font-mono text-[#141413]">{r.id}</td>
                        <td className="py-3 px-4 font-medium text-[#141413]">{r.risk}</td>
                        <td className="py-3 px-4 text-[#52524E]">{r.likelihood}</td>
                        <td className="py-3 px-4 text-[#52524E]">{r.impact}</td>
                        <td className="py-3 px-4 text-[#52524E]">{r.mitigation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === 'competitors' && (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5">
            <p className="text-xs text-[#52524E] mb-4">
              Pending hands-on verification in{' '}
              <code className="font-mono text-[#141413]">docs/PHASE0_RESEARCH_TEMPLATE.md</code>.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E2DC] text-[#52524E]">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Target</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Official Pricing</th>
                    <th className="py-2.5 px-3 font-medium">Grooming</th>
                    <th className="py-2.5 px-3 font-medium">India Context</th>
                    <th className="py-2.5 px-3 font-medium">Strict Budget</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEB]">
                  {COMPETITOR_TARGETS.map((c) => (
                    <tr key={c.name}>
                      <td className="py-3 px-3 font-medium text-[#141413]">{c.name}</td>
                      <td className="py-3 px-3 text-[#8A5A00]">{c.status}</td>
                      <td className="py-3 px-3 text-[#6E6E68]">{c.pricing}</td>
                      <td className="py-3 px-3 text-[#6E6E68]">{c.grooming}</td>
                      <td className="py-3 px-3 text-[#6E6E68]">{c.indiaFocus}</td>
                      <td className="py-3 px-3 text-[#6E6E68]">{c.wardrobeBudget}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'budget' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-x-auto">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="border-b border-[#E2E2DC] text-[#52524E] font-sans">
                  <tr>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium text-right">Planned Cap (₹)</th>
                    <th className="py-3 px-4 font-medium text-right">Actual Spent (₹)</th>
                    <th className="py-3 px-4 font-medium">Governance Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEB]">
                  {INITIAL_BUDGET_LEDGER.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-sans font-medium text-[#141413]">
                        {row.category}
                      </td>
                      <td className="py-3 px-4 text-right">
                        ₹{row.plannedInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right text-[#1E5631]">
                        ₹{row.spentInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-sans text-[#52524E]">{row.note}</td>
                    </tr>
                  ))}
                  <tr className="bg-[#F7F7F5] font-semibold">
                    <td className="py-3 px-4 font-sans text-[#141413]">Total Personal Ceiling</td>
                    <td className="py-3 px-4 text-right">₹{totalBudget.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-right">₹{totalSpent.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 font-sans text-[#52524E]">
                      Recurring cap ₹5,000/mo subject to approval
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 space-y-4 text-xs leading-relaxed text-[#52524E]">
              <h2 className="font-sans text-sm font-semibold text-[#141413]">
                Separate Grant Ledger Rule
              </h2>
              <p>
                Potential ₹1,00,000 Parul University / PIERC grant is{' '}
                <strong className="text-[#141413]">not guaranteed</strong> and must remain on a
                separate ledger with GST invoices and written approval before spend. Do not assume
                paid ads are grant-eligible.
              </p>
              <div className="pt-3 border-t border-[#EFEFEB]">
                <p className="font-medium text-[#141413] mb-1">
                  Unvalidated Pricing Hypotheses (Phase 7)
                </p>
                <p>India: ₹199–₹399/mo · International: $4.99–$9.99/mo</p>
                <p className="mt-1 text-[#6E6E68]">
                  Prioritize contribution margin, retention, and LTV/CAC &gt; 3 over headline
                  valuation.
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'roadmap' && (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E2DC] text-[#52524E]">
                <tr>
                  <th className="py-3 px-4 font-medium">Phase</th>
                  <th className="py-3 px-4 font-medium">Window</th>
                  <th className="py-3 px-4 font-medium">Core Scope</th>
                  <th className="py-3 px-4 font-medium">Exit Gate</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEB]">
                {PHASE_ROADMAP.map((row) => (
                  <tr key={row.phase} className="align-top">
                    <td className="py-3 px-4 font-semibold text-[#141413] whitespace-nowrap">
                      {row.phase}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#52524E] whitespace-nowrap">
                      {row.window}
                    </td>
                    <td className="py-3 px-4 text-[#141413]">{row.focus}</td>
                    <td className="py-3 px-4 text-[#52524E]">{row.gate}</td>
                    <td className="py-3 px-4 text-[#52524E] whitespace-nowrap">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'architecture' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-6 space-y-4">
              <h2 className="font-sans text-sm font-semibold text-[#141413]">
                Preview Adapter vs. Target Production Stack
              </h2>
              <p className="text-[#52524E] leading-relaxed">
                This environment executes Vite 8 + React 19 + Express 4 on port 3000. It does not
                provision Next.js, Python FastAPI, or hosted Supabase. We documented this limitation
                in <code className="font-mono text-[#141413]">STYLIQ_MASTER_CONTEXT.md</code> and{' '}
                <code className="font-mono text-[#141413]">docs/ARCHITECTURE.md</code> without
                silently changing your production stack.
              </p>
              <div className="border-t border-[#EFEFEB] pt-4 space-y-2 text-[#52524E]">
                <p>
                  <strong className="text-[#141413]">Target Production:</strong> Next.js (TS,
                  Tailwind) · Python FastAPI/Pydantic · Supabase PostgreSQL, Auth & private Storage
                  · React Native/Expo (Phase 7+) · GitHub CI (`pytest` + Playwright).
                </p>
                <p>
                  <strong className="text-[#141413]">Server-side AI Adapter:</strong>{' '}
                  <code className="font-mono">POST /api/v1/ai/explain-outfits</code> (`gemini-4-hydrogen`) —{' '}
                  {aiConfigured === null
                    ? 'checking server health…'
                    : aiConfigured
                    ? 'server key detected'
                    : 'no live server key configured (deterministic mode works with zero key)'}
                  .
                </p>
              </div>
              <div className="border-t border-[#EFEFEB] pt-4">
                <p className="font-semibold text-[#141413] mb-2">Repository Files Created</p>
                <ul className="font-mono text-[11px] space-y-1 text-[#52524E]">
                  <li>/STYLIQ_MASTER_CONTEXT.md — Canonical handover</li>
                  <li>/AGENTS.md — Engineering & safety rules</li>
                  <li>/README.md — Setup & architecture guide</li>
                  <li>/docs/PRD.md — Product Requirements v0.1 draft</li>
                  <li>/docs/ARCHITECTURE.md — Dual stack & AI pipeline spec</li>
                  <li>/docs/SCHEMA.sql — Reference PostgreSQL DDL + RLS</li>
                  <li>/docs/PHASE0_RESEARCH_TEMPLATE.md — Competitor & interview pack</li>
                  <li>/.env.example — Placeholder variables only (zero secrets)</li>
                  <li>/server.ts — Express + server-side Gemini adapter</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-6">
              <h2 className="font-sans text-sm font-semibold text-[#141413] mb-2">
                16 Reference Tables (docs/SCHEMA.sql)
              </h2>
              <p className="text-[#52524E] mb-4 leading-relaxed">
                All private tables include UUID keys, UTC timestamps, foreign keys, indexes, and
                Supabase RLS policies isolating rows to <code className="font-mono">auth.uid()</code>.
              </p>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-[#141413]">
                {SCHEMA_TABLES.map((tbl) => (
                  <div key={tbl} className="py-1.5 border-b border-[#EFEFEB]">
                    {tbl}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
