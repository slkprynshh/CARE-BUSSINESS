import React, { useState } from 'react';
import { ChevronDown, Download, Trash2 } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/catalog';
import { getBetaFunnelSummary } from '../lib/analytics';
import { loadMismatchReports, saveMismatchReports } from '../lib/retention';
import { formatHeight } from '../lib/storage';
import {
  ConsentRecord,
  FeedbackEntry,
  SavedOutfit,
  StyleProfile,
  UsageLedgerEntry,
  WardrobeItem,
} from '../types/styliq';

interface SettingsPrivacyViewProps {
  profile: StyleProfile;
  consents: ConsentRecord[];
  wardrobe: WardrobeItem[];
  savedOutfits: SavedOutfit[];
  feedback: FeedbackEntry[];
  usageLedger: UsageLedgerEntry[];
  onUpdateConsent: (type: ConsentRecord['consentType'], granted: boolean) => void;
  onOpenPrivacyPolicy: () => void;
  onExportData: () => void;
  onDeleteAllData: () => void;
}

export const SettingsPrivacyView: React.FC<SettingsPrivacyViewProps> = ({
  profile,
  consents,
  wardrobe,
  savedOutfits,
  feedback,
  usageLedger,
  onUpdateConsent,
  onOpenPrivacyPolicy,
  onExportData,
  onDeleteAllData,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mismatchReports, setMismatchReports] = useState(() => loadMismatchReports());
  const funnel = getBetaFunnelSummary();
  const [showLog, setShowLog] = useState(false);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-top bg-no-repeat opacity-40"
        style={{ backgroundImage: `url(${EDITORIAL_IMAGES.sanctuary})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#F7F7F5]/40 via-[#F7F7F5]/80 to-[#F7F7F5]/95"
      />

      <div className="relative z-10 max-w-[960px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="bg-[#F7F7F5]/90 backdrop-blur-md border border-[#E2E2DC] rounded-sm shadow-[0_12px_36px_rgba(20,20,19,0.05)] overflow-hidden">
          <header className="px-6 sm:px-10 pt-8 pb-6 border-b border-[#E2E2DC]">
            <p className="text-xs text-[#52524E] mb-2">Privacy & Data · DPDP Act, 2023</p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
              Your data, your control
            </h1>
            <p className="mt-2.5 text-sm text-[#52524E] max-w-[58ch]">
              Stored locally in this browser. Optional Color IQ photos are processed in temporary
              memory and never saved.
            </p>
          </header>

          <div className="px-6 sm:px-10 divide-y divide-[#E2E2DC]">
        {/* Permissions */}
        <section className="py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="font-sans text-base font-semibold text-[#141413]">
              01. Permissions & DPDP Consent
            </h2>
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="text-xs font-medium text-[#1B3A4B] underline underline-offset-2 hover:text-[#132A36] self-start sm:self-auto cursor-pointer"
            >
              Read full Privacy Policy & DPDP Notice
            </button>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm divide-y divide-[#EFEFEB]">
            {consents.map((c) => (
              <label
                key={c.id}
                className="p-4 flex items-start justify-between gap-4 cursor-pointer"
              >
                <div>
                  <p className="text-sm text-[#141413] font-medium">
                    {c.label}
                    {c.required && (
                      <span className="ml-2 text-xs font-normal text-[#6E6E68]">(Required)</span>
                    )}
                  </p>
                  <p className="text-[11px] font-mono text-[#6E6E68] mt-1 tabular-nums">
                    {c.granted ? 'Enabled' : 'Disabled'} · Updated{' '}
                    {new Date(c.recordedAt).toLocaleDateString()}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={c.granted}
                  onChange={(e) => onUpdateConsent(c.consentType, e.target.checked)}
                  className="w-4 h-4 mt-1 accent-[#1B3A4B] shrink-0"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Saved Data Summary */}
        <section className="py-8">
          <h2 className="font-sans text-base font-semibold text-[#141413]">02. Saved Data</h2>
          <div className="mt-4 grid grid-cols-3 gap-4 font-mono tabular-nums">
            <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
              <p className="text-lg font-medium text-[#141413]">{wardrobe.length}</p>
              <p className="text-xs font-sans text-[#52524E] mt-1">Wardrobe items</p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
              <p className="text-lg font-medium text-[#141413]">{savedOutfits.length}</p>
              <p className="text-xs font-sans text-[#52524E] mt-1">Saved looks</p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
              <p className="text-lg font-medium text-[#141413]">{feedback.length}</p>
              <p className="text-xs font-sans text-[#52524E] mt-1">Feedback signals</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#6E6E68]">
            {profile.displayName} · {profile.regionLabel} ·{' '}
            {formatHeight(profile.heightCm, profile.unitSystem)} · {profile.currency}
          </p>
        </section>

        {/* Export & Permanent Deletion */}
        <section className="py-8 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div>
            <h2 className="font-sans text-base font-semibold text-[#141413]">
              03. Export or Delete
            </h2>
            <p className="text-xs text-[#52524E] mt-1 max-w-md">
              Download a JSON copy of your profile and wardrobe, or permanently erase all local
              data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExportData}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#8B2635] text-[#8B2635] bg-[#FFFFFF] rounded-sm hover:bg-[#8B2635] hover:text-white transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete all data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 p-2 border border-[#8B2635] bg-[#FFFFFF] rounded-sm">
                <span className="text-xs text-[#8B2635] font-medium px-1">Erase all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAllData();
                    setConfirmDelete(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#8B2635] text-white rounded-xs cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1.5 text-xs text-[#52524E] hover:text-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Beta Funnel & Link-Trust Summary (Local Preview Telemetry — Zero PII) */}
        <section className="py-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-base font-semibold text-[#141413]">
                04. Beta Funnel &amp; Link-Trust Summary
              </h2>
              <p className="text-xs text-[#52524E] mt-1">
                Local preview counts only — no emails, photos, or sensitive traits are logged.
              </p>
            </div>
            {mismatchReports.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  saveMismatchReports([]);
                  setMismatchReports([]);
                }}
                className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer self-start sm:self-auto"
              >
                Clear flagged reports ({mismatchReports.length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Onboarding Done', value: funnel.onboardingCompleted },
              { label: 'Worn Today', value: funnel.wornTodayCount },
              {
                label: 'Useful Rate',
                value: funnel.checkinTotal > 0 ? `${funnel.usefulRatePct}%` : '—',
              },
              { label: 'Gap-Fill Clicks', value: funnel.gapFillClicks },
              { label: 'Starter Presets', value: funnel.starterPresetsAdded },
              { label: 'WTP Signals', value: funnel.wtpSelections },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3.5 rounded-xl bg-[#F4F6FA] border border-[#E2E8F0]"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#525866]">
                  {stat.label}
                </p>
                <p className="font-mono text-lg font-bold text-[#09090B] mt-1 tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {mismatchReports.length > 0 && (
            <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
              <p className="text-xs font-semibold text-[#09090B]">
                Recent Price / Stock Mismatch Flags
              </p>
              <ul className="space-y-1.5 text-xs text-[#525866]">
                {mismatchReports.slice(0, 5).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong className="text-[#09090B]">{r.storeName}</strong> · {r.itemName}
                    </span>
                    <span className="font-mono text-[11px]">{r.targetBand}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Optional Activity Log (Collapsed by default) */}
        <section className="py-6">
          <button
            type="button"
            onClick={() => setShowLog((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#52524E] hover:text-[#141413] cursor-pointer"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showLog ? 'rotate-180' : ''}`}
            />
            <span>
              {showLog ? 'Hide activity log' : `Show activity log (${usageLedger.length})`}
            </span>
          </button>

          {showLog && (
            <div className="mt-4">
              {usageLedger.length === 0 ? (
                <p className="text-xs text-[#6E6E68] bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-4">
                  No activity recorded yet.
                </p>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead className="border-b border-[#E2E2DC] text-[#52524E] font-sans">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Time (UTC)</th>
                        <th className="py-2.5 px-4 font-medium">Operation</th>
                        <th className="py-2.5 px-4 font-medium">Engine</th>
                        <th className="py-2.5 px-4 font-medium text-right">Latency</th>
                        <th className="py-2.5 px-4 font-medium text-right">Tokens</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEFEB]">
                      {usageLedger.slice(0, 12).map((row) => (
                        <tr key={row.id}>
                          <td className="py-2.5 px-4 text-[#52524E] whitespace-nowrap">
                            {row.timestampUtc.slice(11, 19)}
                          </td>
                          <td className="py-2.5 px-4 text-[#141413] whitespace-nowrap">
                            {row.operation}
                          </td>
                          <td className="py-2.5 px-4 text-[#52524E] whitespace-nowrap">
                            {row.modelName}
                          </td>
                          <td className="py-2.5 px-4 text-right text-[#141413]">
                            {row.latencyMs}ms
                          </td>
                          <td className="py-2.5 px-4 text-right text-[#52524E]">
                            {row.promptTokens + row.outputTokens}
                          </td>
                          <td
                            className={`py-2.5 px-4 whitespace-nowrap font-sans ${
                              row.succeeded ? 'text-[#1E5631]' : 'text-[#8B2635]'
                            }`}
                          >
                            {row.succeeded ? 'OK' : row.note || 'Failed'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
          </div>
        </div>
      </div>
    </div>
  );
};
