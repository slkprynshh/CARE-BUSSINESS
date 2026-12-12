import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ExternalLink,
  Flag,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Thermometer,
} from 'lucide-react';
import { GROOMING_PROTOCOLS, OCCASION_OPTIONS } from '../data/catalog';
import { trackBetaEvent } from '../lib/analytics';
import { buildMultiStoreSearchLinks, normalizeSearchQuery } from '../lib/marketplaces';
import {
  buildBackupArchetypeOptions,
  getRotationBadgeText,
  sortRecommendationsByRotation,
} from '../lib/retention';
import { ColorSwatch } from './ColorSwatch';
import { formatMoney, SLOT_LABELS } from '../lib/storage';
import {
  AppView,
  DailyBriefContext,
  FaceShape,
  LinkMismatchReport,
  MonkSkinTone,
  OccasionId,
  OutfitRecommendation,
  ResolvedOutfitSlot,
  SkinUndertone,
  StyleProfile,
  StylingRequest,
  WardrobeItem,
  WornHistoryEntry,
} from '../types/styliq';
import { ProUpgradeBanner } from './ProUpgradeBanner';
import { StyleCalibration } from './StyleCalibration';

interface DailyBriefProps {
  profile: StyleProfile;
  request: StylingRequest;
  recommendations: OutfitRecommendation[];
  wardrobe: WardrobeItem[];
  savedIds: Set<string>;
  wornHistory: WornHistoryEntry[];
  dailyContext: DailyBriefContext;
  mismatchReports: LinkMismatchReport[];
  onChangeDailyContext: (next: DailyBriefContext) => void;
  onMarkWornToday: (rec: OutfitRecommendation) => void;
  onSaveSlotToCloset: (slot: ResolvedOutfitSlot) => void;
  onReportMismatch: (storeName: string, itemName: string, targetBand: string) => void;
  onChangeOccasion: (occasion: OccasionId) => void;
  onToggleSave: (rec: OutfitRecommendation) => void;
  onInspectOutfit: (rec: OutfitRecommendation) => void;
  onApplyCalibration: (patch: {
    skinToneMst: MonkSkinTone;
    skinUndertone: SkinUndertone;
    faceShape: FaceShape;
  }) => void;
  onNavigate: (view: AppView) => void;
}

const OCCASION_MODES: Array<{ id: OccasionId; label: string }> = [
  { id: 'campus_presentation', label: 'Campus Presentation' },
  { id: 'casual_date', label: 'Date Night' },
  { id: 'tech_interview', label: 'Tech Interview' },
  { id: 'party_night_out', label: 'Party / Night Out' },
  { id: 'festive_sangeet', label: 'Wedding / Festive' },
];

export const DailyBrief: React.FC<DailyBriefProps> = ({
  profile,
  request,
  recommendations,
  wardrobe,
  savedIds,
  wornHistory,
  dailyContext,
  mismatchReports,
  onChangeDailyContext,
  onMarkWornToday,
  onSaveSlotToCloset,
  onReportMismatch,
  onChangeOccasion,
  onToggleSave,
  onInspectOutfit,
  onApplyCalibration,
  onNavigate,
}) => {
  const [occasionMode, setOccasionMode] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [selectedLookIdx, setSelectedLookIdx] = useState(0);
  const [backupIdx, setBackupIdx] = useState(0);
  const [usefulnessReply, setUsefulnessReply] = useState<
    Record<string, 'useful' | 'needs_tweak' | 'not_for_me'>
  >({});

  const rotatedRecommendations = useMemo(
    () => sortRecommendationsByRotation(recommendations, wornHistory),
    [recommendations, wornHistory]
  );

  const safeIdx = selectedLookIdx < rotatedRecommendations.length ? selectedLookIdx : 0;
  const primaryLook = rotatedRecommendations[safeIdx] ?? rotatedRecommendations[0] ?? null;

  // Locate a look with >= 1 Gap item so users can inspect/preview the 1-Item Upgrade Piece anytime
  const gapLookIdx = useMemo(
    () => rotatedRecommendations.findIndex((r) => r.slots.some((s) => !s.isOwned)),
    [rotatedRecommendations]
  );

  const rotationBadge = useMemo(
    () =>
      primaryLook
        ? getRotationBadgeText(primaryLook.templateId, wornHistory)
        : { text: 'Fresh rotation · Ready today', wornToday: false },
    [primaryLook, wornHistory]
  );

  const grooming =
    GROOMING_PROTOCOLS.find((g) => g.id === primaryLook?.groomingId) ?? GROOMING_PROTOCOLS[0];

  // Gap-Fill Commerce: highlight the 1 highest-leverage non-owned item ("The Upgrade Piece")
  const upgradeSlot = useMemo(() => {
    if (!primaryLook) return null;
    return primaryLook.slots.find((s) => !s.isOwned) ?? null;
  }, [primaryLook]);

  const gapCount = primaryLook ? primaryLook.slots.filter((s) => !s.isOwned).length : 0;

  const targetBand = useMemo(() => {
    if (!primaryLook) return null;
    const min = Math.max(0, Math.round((primaryLook.incrementalCostInr * 0.85) / 100) * 100);
    const max = Math.max(min, Math.round((primaryLook.incrementalCostInr * 1.15) / 100) * 100);
    return { min, max };
  }, [primaryLook]);

  const upgradeBand = useMemo(() => {
    if (!upgradeSlot) return null;
    const min = Math.max(300, Math.round((upgradeSlot.estimatedPriceInr * 0.85) / 100) * 100);
    const max = Math.max(min, Math.round((upgradeSlot.estimatedPriceInr * 1.15) / 100) * 100);
    return { min, max };
  }, [upgradeSlot]);

  const backupArchetypes = useMemo(
    () => (upgradeSlot ? buildBackupArchetypeOptions(upgradeSlot.name, upgradeSlot.slot) : []),
    [upgradeSlot]
  );

  const activeUpgradeQuery = normalizeSearchQuery(
    backupArchetypes[backupIdx] ?? upgradeSlot?.name ?? ''
  );

  const upgradeLinks = useMemo(() => {
    if (!upgradeSlot) return [];
    const maxCap = Math.max(500, Math.round(upgradeSlot.estimatedPriceInr * 1.15));
    const q = encodeURIComponent(activeUpgradeQuery);
    const marketplaceLinks = buildMultiStoreSearchLinks({
      query: activeUpgradeQuery,
      maxPriceInr: maxCap,
      presentation: profile.presentation,
      currency: profile.currency,
    });
    return [
      ...marketplaceLinks.filter((l) =>
        ['myntra', 'ajio', 'flipkart', 'amazon'].includes(l.id)
      ),
      {
        id: 'snitch',
        name: 'Snitch',
        url: `https://www.snitch.co.in/search?q=${q}`,
        budgetHint: `Search ≤ ₹${maxCap.toLocaleString('en-IN')}`,
      },
      {
        id: 'bonkers',
        name: 'Bonkers Corner',
        url: `https://www.bonkerscorner.com/?s=${q}&post_type=product`,
        budgetHint: `Search ≤ ₹${maxCap.toLocaleString('en-IN')}`,
      },
    ];
  }, [upgradeSlot, activeUpgradeQuery, profile.presentation, profile.currency]);

  const isEverydayDefault = !occasionMode && request.occasion === 'weekend_smart';
  const activeOccasionLabel = isEverydayDefault
    ? 'Everyday Casual'
    : OCCASION_OPTIONS.find((o) => o.id === request.occasion)?.label ?? 'Everyday Casual';

  const handleToggleOccasionMode = () => {
    if (occasionMode) {
      setOccasionMode(false);
      setSelectedLookIdx(0);
      onChangeOccasion('weekend_smart');
    } else {
      setOccasionMode(true);
    }
  };

  const handleSelectOccasion = (occId: OccasionId) => {
    setSelectedLookIdx(0);
    onChangeOccasion(occId);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#09090B]">
      {/* Luminous Command Center Header */}
      <header className="bg-[#F4F6FA] border-b border-[#E2E8F0] px-4 sm:px-6 py-8">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />{' '}
              {occasionMode ? 'Today’s Brief · Occasion Mode' : 'Today’s Brief · Everyday Casual'}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#09090B] mt-2">
              {activeOccasionLabel}
            </h1>
            <p className="text-xs sm:text-sm text-[#525866] mt-1">
              Outfit formula, Color IQ harmony, and 2-minute Groom Lab sync in one view.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleOccasionMode}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                occasionMode
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB]'
              }`}
            >
              {occasionMode ? <RotateCcw className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{occasionMode ? 'Reset to Everyday Casual' : 'Occasion Mode'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCalibrationOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-white text-[#09090B] border border-[#E2E8F0] hover:border-[#2563EB] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{calibrationOpen ? 'Hide Calibration' : 'Visual Calibration'}</span>
            </button>
          </div>
        </div>

        {/* Explicit + Occasion Mode Selector */}
        {occasionMode && (
          <div className="max-w-[1200px] mx-auto mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] mr-1">
              Choose Occasion:
            </span>
            {OCCASION_MODES.map((m) => {
              const active = request.occasion === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectOccasion(m.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {calibrationOpen && (
          <StyleCalibration
            selectedMst={profile.skinToneMst}
            selectedUndertone={profile.skinUndertone}
            selectedFaceShape={profile.faceShape}
            onApplyCalibration={(patch) => {
              onApplyCalibration(patch);
              setCalibrationOpen(false);
            }}
          />
        )}

        {/* Cohesive Daily Action Card */}
        {primaryLook ? (
          <section className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[11px] font-semibold text-[#2563EB]">
                    {primaryLook.ownedCount} Owned · {gapCount} Gap
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[11px] font-medium text-[#525866]">
                    {rotationBadge.text}
                  </span>

                  {rotatedRecommendations.length > 1 && (
                    <div className="inline-flex items-center gap-1 ml-1">
                      {rotatedRecommendations.map((rec, idx) => (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => {
                            setSelectedLookIdx(idx);
                            setBackupIdx(0);
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                            safeIdx === idx
                              ? 'bg-[#09090B] text-white border-[#09090B]'
                              : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB]'
                          }`}
                        >
                          Look {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#09090B] mt-2">
                  {primaryLook.title}
                </h2>
                <p className="text-xs text-[#525866] mt-0.5">
                  {primaryLook.subtitle} · Target Band:{' '}
                  <span className="font-mono font-semibold text-[#09090B]">
                    {targetBand && targetBand.max > 0
                      ? `${formatMoney(targetBand.min, profile.currency)} – ${formatMoney(
                          targetBand.max,
                          profile.currency
                        )}`
                      : '₹0 (100% Owned)'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onMarkWornToday(primaryLook)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    rotationBadge.wornToday
                      ? 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/40'
                      : 'bg-[#2563EB] text-white border-[#2563EB] hover:bg-[#1D4ED8]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{rotationBadge.wornToday ? 'Worn Today' : 'Mark Worn Today'}</span>
                </button>
                {rotatedRecommendations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLookIdx((safeIdx + 1) % rotatedRecommendations.length);
                      setBackupIdx(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F4F6FA] text-[#09090B] border border-[#E2E8F0] hover:border-[#2563EB] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Swap Look</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleSave(primaryLook)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                    savedIds.has(primaryLook.id)
                      ? 'bg-[#09090B] text-white border-[#09090B]'
                      : 'bg-white text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{savedIds.has(primaryLook.id) ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectOutfit(primaryLook)}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold bg-white text-[#525866] border border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B] cursor-pointer"
                >
                  Full Breakdown →
                </button>
              </div>
            </div>

            {/* Lightweight Context Pills (Daytime/Evening & Warm/Cool) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#525866]">
                  Today’s Context:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeDailyContext({
                      ...dailyContext,
                      timeOfDay: dailyContext.timeOfDay === 'daytime' ? 'evening' : 'daytime',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] hover:border-[#2563EB] font-semibold text-[#09090B] cursor-pointer"
                >
                  {dailyContext.timeOfDay === 'daytime' ? (
                    <Sun className="w-3 h-3 text-[#2563EB]" />
                  ) : (
                    <Moon className="w-3 h-3 text-[#2563EB]" />
                  )}
                  <span>{dailyContext.timeOfDay === 'daytime' ? 'Daytime' : 'Evening'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeDailyContext({
                      ...dailyContext,
                      weather: dailyContext.weather === 'warm_humid' ? 'cool_indoor' : 'warm_humid',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] hover:border-[#2563EB] font-semibold text-[#09090B] cursor-pointer"
                >
                  <Thermometer className="w-3 h-3 text-[#2563EB]" />
                  <span>
                    {dailyContext.weather === 'warm_humid' ? 'Warm / Humid' : 'Cool / Indoor'}
                  </span>
                </button>
              </div>
              <span className="text-[11px] text-[#525866]">
                {dailyContext.weather === 'warm_humid'
                  ? 'Prioritizing breathable cotton/linen weave'
                  : 'Balanced layering & structured drape'}
              </span>
            </div>

            {/* 3-Column Unified Command Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 1. Outfit Formula */}
              <div className="bg-[#F4F6FA] border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <Shirt className="w-4 h-4" /> 1. Outfit Formula
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectOutfit(primaryLook)}
                    className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    Swap items →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {primaryLook.slots.map((slot) => (
                    <div
                      key={slot.slot}
                      className="p-3 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ColorSwatch hex={slot.colorHex} label={slot.colorFamily} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wider text-[#525866]">
                            {SLOT_LABELS[slot.slot]}
                          </p>
                          <p className="text-xs font-semibold text-[#09090B] truncate">
                            {slot.name}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          slot.isOwned ? 'text-[#16A34A]' : 'text-[#2563EB]'
                        }`}
                      >
                        {slot.isOwned ? 'OWNED' : 'GAP'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Color IQ Harmony */}
              <div className="bg-[#F4F6FA] border border-[#E2E8F0] rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <Palette className="w-4 h-4" /> 2. Color IQ Harmony
                  </span>
                  <p className="text-sm font-bold text-[#09090B]">{primaryLook.colorStory}</p>
                  <div className="flex items-center gap-2.5">
                    {primaryLook.paletteHexes.map((hex) => (
                      <ColorSwatch
                        key={hex}
                        hex={hex}
                        label={hex}
                        size="md"
                        className="w-8 h-8"
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#525866] leading-relaxed">
                    {primaryLook.explanation.whyItWorks}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCalibrationOpen(true)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline self-start cursor-pointer"
                >
                  Recalibrate undertone &amp; face →
                </button>
              </div>

              {/* 3. 2-Minute Grooming & Scent Sync */}
              <div className="bg-[#F4F6FA] border border-[#E2E8F0] rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    <Scissors className="w-4 h-4" /> 3. 2-Min Groom &amp; Scent Sync
                  </span>
                  <p className="text-sm font-bold text-[#09090B]">{grooming.title}</p>
                  <p className="text-xs text-[#525866]">
                    <strong className="text-[#09090B]">Hair:</strong> {grooming.hairGuidance}
                  </p>
                  <p className="text-xs text-[#525866]">
                    <strong className="text-[#09090B]">Scent:</strong> {grooming.fragranceFamily} ·{' '}
                    {dailyContext.timeOfDay === 'evening'
                      ? 'Evening warmth (2 sprays pulse points)'
                      : 'Daytime clean (1–2 sprays light mist)'}
                  </p>
                  <p className="text-xs text-[#525866]">
                    <strong className="text-[#09090B]">Care:</strong>{' '}
                    {dailyContext.weather === 'warm_humid'
                      ? `${grooming.summary} · Oil-control matte finish for humidity.`
                      : grooming.summary}
                  </p>
                </div>
                <span className="text-[11px] text-[#525866]">
                  Non-medical presentation guidance
                </span>
              </div>
            </div>

            {/* Gap-Fill Commerce Engine: 1 High-Leverage Upgrade Piece when Gap >= 1 */}
            {gapCount >= 1 && upgradeSlot && upgradeBand ? (
              <div className="bg-[#F4F6FA] border border-[#2563EB]/30 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                      1-Item Upgrade Piece (Gap-Fill) · Unlocks 4+ Closet Combos
                    </span>
                    <h3 className="text-base font-bold text-[#09090B] mt-0.5">
                      {upgradeSlot.name} ({SLOT_LABELS[upgradeSlot.slot]})
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-left sm:text-right">
                      <p className="text-xs font-mono font-bold text-[#2563EB]">
                        Target Band: {formatMoney(upgradeBand.min, profile.currency)} –{' '}
                        {formatMoney(upgradeBand.max, profile.currency)}
                      </p>
                      <p className="text-[11px] text-[#525866]">Catalog rules synced daily</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSaveSlotToCloset(upgradeSlot)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#09090B] text-white hover:bg-[#2563EB] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save to Closet</span>
                    </button>
                  </div>
                </div>

                {/* Backup Archetype Options */}
                {backupArchetypes.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#525866] mr-1">
                      Backup cuts if sold out:
                    </span>
                    {backupArchetypes.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setBackupIdx(idx)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          backupIdx === idx
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {upgradeLinks.map((link) => {
                    const bandLabel = `${formatMoney(upgradeBand.min, profile.currency)} – ${formatMoney(
                      upgradeBand.max,
                      profile.currency
                    )}`;
                    const isReported = mismatchReports.some(
                      (r) => r.storeName === link.name && r.itemName === activeUpgradeQuery
                    );
                    return (
                      <div
                        key={link.id}
                        className="p-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] flex items-center justify-between gap-2 transition-colors"
                      >
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackBetaEvent('gap_fill_click', link.name)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#09090B] hover:text-[#2563EB] min-w-0"
                        >
                          <span className="truncate">{link.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onReportMismatch(link.name, activeUpgradeQuery, bandLabel)}
                          disabled={isReported}
                          className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 cursor-pointer ${
                            isReported
                              ? 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0]'
                              : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#2563EB]'
                          }`}
                          title="Report price or stock mismatch"
                        >
                          <Flag className="w-2.5 h-2.5" />
                          <span>{isReported ? 'Flagged' : 'Price / Stock Off?'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#525866]">
                  Live stock &amp; final checkout price verified directly on partner store.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#F4F6FA] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#16A34A]">
                  <Check className="w-4 h-4" /> 100% Owned · ₹0 incremental spend today.
                </span>
                <div className="flex items-center gap-3">
                  {gapLookIdx !== -1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedLookIdx(gapLookIdx)}
                      className="px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-[#2563EB] font-semibold text-[#09090B] cursor-pointer"
                    >
                      Preview 1-Gap Upgrade Look →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    Open Shop Smart →
                  </button>
                </div>
              </div>
            )}

            {/* Quiet Morning Usefulness Check-In (North Star validation without notifications) */}
            <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-[#525866]">
                Was this brief useful for your morning?
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'useful', label: 'Useful' },
                    { id: 'needs_tweak', label: 'Needs tweak' },
                    { id: 'not_for_me', label: 'Not for me' },
                  ] as const
                ).map((opt) => {
                  const chosen = usefulnessReply[primaryLook.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setUsefulnessReply((prev) => ({ ...prev, [primaryLook.id]: opt.id }));
                        trackBetaEvent('usefulness_checkin', opt.id);
                        if (opt.id === 'useful') {
                          trackBetaEvent('first_useful_look', primaryLook.templateSlug);
                        }
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        chosen
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : (
          <div className="p-8 rounded-2xl bg-[#F4F6FA] border border-[#E2E8F0] text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#09090B]">No match under current cap</p>
            <button
              type="button"
              onClick={() => onNavigate('style')}
              className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
            >
              Adjust Budget
            </button>
          </div>
        )}

        {/* Supporting Closet & Pro Upgrade Hook */}
        <ProUpgradeBanner closetCount={wardrobe.length} />
      </div>
    </div>
  );
};
