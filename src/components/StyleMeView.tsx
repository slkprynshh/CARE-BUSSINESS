import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Palette,
  Plus,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { CLIMATE_OPTIONS, OCCASION_OPTIONS, STYLE_ARCHETYPE_OPTIONS } from '../data/catalog';
import { getRotationBadgeText, sortRecommendationsByRotation } from '../lib/retention';
import { formatMoney } from '../lib/storage';
import {
  ClimateZone,
  ComfortPriority,
  CrossStoreSearchTarget,
  FeedbackEntry,
  FeedbackReason,
  OccasionId,
  OutfitRecommendation,
  ResolvedOutfitSlot,
  StyleArchetype,
  StyleProfile,
  StylingRequest,
  WornHistoryEntry,
} from '../types/styliq';
import { ColorSwatch } from './ColorSwatch';
import { EditorialImage } from './EditorialImage';

interface StyleMeViewProps {
  profile: StyleProfile;
  request: StylingRequest;
  onChangeRequest: (next: StylingRequest) => void;
  onGenerate: () => void;
  recommendations: OutfitRecommendation[];
  budgetRelaxationHintInr?: number;
  excludedForBudgetCount: number;
  savedIds: Set<string>;
  onToggleSave: (rec: OutfitRecommendation) => void;
  onInspectOutfit: (rec: OutfitRecommendation) => void;
  onSubmitFeedback: (entry: Omit<FeedbackEntry, 'id' | 'createdAt'>) => void;
  feedbackHistory: FeedbackEntry[];
  onOpenGrooming: (groomingId: string) => void;
  onOpenColorMatch: () => void;
  onOpenPrivacyPolicy: () => void;
  onFindSlotAcrossStores: (target: CrossStoreSearchTarget) => void;
  aiConsentGranted: boolean;
  onGrantAiConsent: () => void;
  onCurateWithAi: () => Promise<void>;
  aiLoading: boolean;
  aiError: string | null;
  aiStatusNote: string | null;
  aiStylistSummary: string | null;
  wardrobeCount: number;
  wornHistory: WornHistoryEntry[];
  onMarkWornToday: (rec: OutfitRecommendation) => void;
  onSaveSlotToCloset: (slot: ResolvedOutfitSlot) => void;
}

const ADJUST_REASONS: Array<{ code: FeedbackReason; label: string }> = [
  { code: 'too_formal', label: 'Too formal' },
  { code: 'too_casual', label: 'Too casual' },
  { code: 'color_shift', label: 'Different colors' },
  { code: 'climate_note', label: 'Climate fit' },
];

function formatArchetypeLabel(slug: string): string {
  const match = STYLE_ARCHETYPE_OPTIONS.find((opt) => opt.id === slug);
  if (match) return match.label;
  return slug
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

const VIBE_MIXER_OPTIONS: Array<{ id: StyleArchetype | 'all'; label: string }> = [
  { id: 'all', label: 'All your vibes' },
  { id: 'minimalist', label: 'Clean Minimal' },
  { id: 'smart_casual', label: 'Smart Casual' },
  { id: 'streetwear', label: 'Street & Utility' },
  { id: 'indo_western', label: 'Indo-Modern' },
];

const QUICK_INTENT_CHIPS = [
  'Party evening glow',
  'Use mostly my closet',
  'Breathable for humidity',
  'Relaxed drape, sharp lines',
];

export const StyleMeView: React.FC<StyleMeViewProps> = ({
  profile,
  request,
  onChangeRequest,
  onGenerate,
  recommendations,
  budgetRelaxationHintInr,
  excludedForBudgetCount,
  savedIds,
  onToggleSave,
  onInspectOutfit,
  onSubmitFeedback,
  feedbackHistory,
  onOpenGrooming,
  onOpenColorMatch,
  onOpenPrivacyPolicy,
  onFindSlotAcrossStores,
  aiConsentGranted,
  onGrantAiConsent,
  onCurateWithAi,
  aiLoading,
  aiError,
  aiStatusNote,
  aiStylistSummary,
  wardrobeCount,
  wornHistory,
  onMarkWornToday,
  onSaveSlotToCloset,
}) => {
  const [adjustOpenFor, setAdjustOpenFor] = useState<string | null>(null);
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const rotatedRecommendations = useMemo(
    () => sortRecommendationsByRotation(recommendations, wornHistory),
    [recommendations, wornHistory]
  );

  const sanitizedAiError =
    aiError && !/GEMINI_API_KEY|Secrets|not configured|API key/i.test(aiError) ? aiError : null;

  const selectedOccasion = OCCASION_OPTIONS.find((o) => o.id === request.occasion);
  const selectedClimate = CLIMATE_OPTIONS.find((c) => c.id === request.climateZone);

  const handleAiClick = () => {
    if (!aiConsentGranted) {
      setShowConsentPrompt(true);
      return;
    }
    setShowConsentPrompt(false);
    void onCurateWithAi();
  };

  const openStoreFinderForFirstMissing = (rec: OutfitRecommendation) => {
    const missing: ResolvedOutfitSlot | undefined = rec.slots.find((s) => !s.isOwned);
    if (!missing) return;
    onFindSlotAcrossStores({
      itemId: missing.itemId,
      name: missing.name,
      slot: missing.slot,
      colorFamily: missing.colorFamily,
      colorHex: missing.colorHex,
      fabric: missing.fabric,
      fit: missing.fit,
      maxPriceInr: Math.max(500, missing.estimatedPriceInr || request.hardBudgetInr),
      searchQuery: missing.searchQueryHint || `${missing.colorFamily} ${missing.name}`,
      occasion: rec.occasion,
    });
  };

  const latestFeedbackFor = (recId: string) =>
    feedbackHistory.find((f) => f.recommendationId === recId);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#09090B]">
      {/* Luminous Header */}
      <header className="bg-[#F4F6FA] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-[0.14em] mb-3">
              Fit Lab · {wardrobeCount} Closet Pieces
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#09090B]">
              Three looks ready for today
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#525866] max-w-sm leading-relaxed">
            Starts with what you already own and always stays comfortably within your budget.
          </p>
        </div>
      </header>

      <div className="bg-[#FFFFFF] px-4 sm:px-6 pt-8 pb-16">
        <div className="max-w-[1200px] mx-auto">

      {/* Clean Request Controls */}
      <section
        aria-label="Occasion and budget parameters"
        className="mt-8 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-4">
            <label htmlFor="req-occasion" className="block text-xs font-medium text-[#141413] mb-1.5">
              Where are you headed?
            </label>
            <select
              id="req-occasion"
              value={request.occasion}
              onChange={(e) =>
                onChangeRequest({ ...request, occasion: e.target.value as OccasionId })
              }
              className="w-full h-11 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm text-[#141413]"
            >
              {OCCASION_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id === 'weekend_smart' ? 'Everyday Casual (Default)' : o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="req-climate" className="block text-xs font-medium text-[#141413] mb-1.5">
              Weather
            </label>
            <select
              id="req-climate"
              value={request.climateZone}
              onChange={(e) =>
                onChangeRequest({ ...request, climateZone: e.target.value as ClimateZone })
              }
              className="w-full h-11 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm text-[#141413]"
            >
              {CLIMATE_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="req-budget" className="text-xs font-medium text-[#141413]">
                Max new spend
              </label>
              <span className="font-mono text-xs font-medium text-[#1B3A4B] tabular-nums">
                {formatMoney(request.hardBudgetInr, profile.currency)}
              </span>
            </div>
            <input
              id="req-budget"
              type="range"
              min={0}
              max={10000}
              step={200}
              value={request.hardBudgetInr}
              onChange={(e) =>
                onChangeRequest({ ...request, hardBudgetInr: Number(e.target.value) })
              }
              className="w-full accent-[#1B3A4B] h-11"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={onGenerate}
              className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#EFEFEB] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3A4B] hover:text-[#141413] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>More filters &amp; vibe</span>
            {showMoreFilters ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[#52524E]">
            <span>{request.wardrobeFirst ? 'Closet-first active' : 'Open catalog'}</span>
            {request.vibeFocus && (
              <span className="px-2 py-0.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] font-semibold text-[#2563EB]">
                {VIBE_MIXER_OPTIONS.find((v) => v.id === request.vibeFocus)?.label}
              </span>
            )}
          </div>
        </div>

        {showMoreFilters && (
          <div className="mt-4 pt-4 border-t border-[#EFEFEB] space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#141413] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={request.wardrobeFirst}
                    onChange={(e) =>
                      onChangeRequest({ ...request, wardrobeFirst: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1B3A4B]"
                  />
                  <span>Use my wardrobe first</span>
                </label>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#52524E]">Feel:</span>
                  <div className="inline-flex bg-[#EFEFEB] p-0.5 rounded-sm">
                    {(
                      [
                        { id: 'maximum_breathability', label: 'Airy' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'sharp_structure', label: 'Structured' },
                      ] as Array<{ id: ComfortPriority; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onChangeRequest({ ...request, comfortPriority: mode.id })}
                        className={`px-2.5 py-1 text-xs rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                          request.comfortPriority === mode.id
                            ? 'bg-[#FFFFFF] text-[#141413] font-semibold'
                            : 'text-[#52524E] hover:text-[#141413]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full lg:w-80">
                <label htmlFor="req-note" className="sr-only">
                  Optional occasion note
                </label>
                <input
                  id="req-note"
                  type="text"
                  maxLength={140}
                  value={request.contextNote}
                  onChange={(e) => onChangeRequest({ ...request, contextNote: e.target.value })}
                  placeholder="Optional vibe note (e.g. earth tones, rooftop)"
                  className="w-full h-9 px-3 text-xs bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm text-[#141413] placeholder:text-[#6E6E68]"
                />
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#52524E] mr-1">Vibe blend:</span>
                <div className="inline-flex flex-wrap bg-[#EFEFEB] p-0.5 rounded-sm gap-0.5">
                  {VIBE_MIXER_OPTIONS.map((v) => {
                    const active = (request.vibeFocus ?? 'all') === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          onChangeRequest({
                            ...request,
                            vibeFocus: v.id === 'all' ? undefined : v.id,
                          })
                        }
                        className={`px-2.5 py-1 text-xs rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#FFFFFF] text-[#141413] font-semibold'
                            : 'text-[#52524E] hover:text-[#141413]'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenColorMatch}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3A4B] hover:underline underline-offset-4 cursor-pointer self-start lg:self-auto"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Match colors from photo / skin tone</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_INTENT_CHIPS.map((chip) => {
                const active = request.contextNote.toLowerCase().includes(chip.toLowerCase());
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      onChangeRequest({
                        ...request,
                        contextNote: active ? '' : chip,
                      })
                    }
                    className={`px-2.5 py-1 text-[11px] rounded-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                        : 'bg-[#F7F7F5] text-[#52524E] border-[#E2E2DC] hover:border-[#141413] hover:text-[#141413]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Subtle Context Strip + Primary AI Outfit Curator Trigger */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#52524E]">
        <p>
          <span className="font-medium text-[#141413]">{selectedOccasion?.label}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{selectedClimate?.label}</span>
          {excludedForBudgetCount > 0 && (
            <>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Filtered to stay within {formatMoney(request.hardBudgetInr, profile.currency)}</span>
            </>
          )}
        </p>

        <button
          type="button"
          onClick={handleAiClick}
          disabled={aiLoading}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{aiLoading ? 'Curating looks with AI…' : 'Curate best looks with AI'}</span>
        </button>
      </div>

      {/* Explicit DPDP Consent Inline Prompt for AI Curation */}
      {showConsentPrompt && !aiConsentGranted && (
        <div className="mt-4 p-4 bg-[#FFFFFF] border border-[#1B3A4B] rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#141413] max-w-2xl leading-relaxed">
            <span className="font-semibold">DPDP Act 2023 Consent Check:</span> Only anonymized
            style preferences, build/color cues, and eligible garment IDs are sent to curate your
            outfits—never your name, email, or photos.{' '}
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="text-[#1B3A4B] font-medium underline underline-offset-2 cursor-pointer"
            >
              Read Privacy Policy
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowConsentPrompt(false)}
              className="px-3 py-1.5 text-xs text-[#52524E] hover:text-[#141413] cursor-pointer"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => {
                onGrantAiConsent();
                setShowConsentPrompt(false);
                void onCurateWithAi();
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer whitespace-nowrap"
            >
              Allow & curate with AI
            </button>
          </div>
        </div>
      )}

      {/* Honest AI Status / Stylist Summary (Never expose raw backend/secret setup errors) */}
      {sanitizedAiError && (
        <div role="alert" className="mt-4 p-3.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-sm text-xs text-[#525866]">
          {sanitizedAiError}
        </div>
      )}
      {aiStylistSummary && !sanitizedAiError && (
        <div className="mt-4 p-4 bg-[#FFFFFF] border border-[#1B3A4B]/30 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs text-[#141413] leading-relaxed">
            <span className="font-semibold text-[#1B3A4B]">AI Stylist Note:</span> {aiStylistSummary}
          </p>
          {aiStatusNote && (
            <span className="text-[11px] font-mono text-[#6E6E68] shrink-0">{aiStatusNote}</span>
          )}
        </div>
      )}
      {!aiStylistSummary && (aiStatusNote || (aiError && !sanitizedAiError)) && (
        <div className="mt-4 p-3.5 bg-[#F4F6FA] border border-[#E2E8F0] rounded-sm text-xs text-[#525866]">
          {aiStatusNote || 'Instant closet-first curation active · Live rules synced.'}
        </div>
      )}

      {/* Calm Loading Skeleton during AI Curation */}
      {aiLoading ? (
        <div
          aria-live="polite"
          aria-label="Curating your looks with AI"
          className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7"
        >
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-hidden animate-pulse"
            >
              <div className="aspect-[3/4] w-full bg-[#EFEFEB]" />
              <div className="p-6 space-y-4">
                <div className="h-3 w-28 bg-[#EFEFEB] rounded-xs" />
                <div className="h-6 w-48 bg-[#E2E2DC] rounded-xs" />
                <div className="space-y-2">
                  <div className="h-3 w-full bg-[#EFEFEB] rounded-xs" />
                  <div className="h-3 w-4/5 bg-[#EFEFEB] rounded-xs" />
                </div>
                <div className="h-10 w-full bg-[#EFEFEB] rounded-xs pt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="mt-10 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-10 text-center max-w-xl mx-auto">
          <h2 className="font-display text-2xl font-medium text-[#141413]">
            Let’s unlock a look within your budget
          </h2>
          <p className="mt-2 text-sm text-[#52524E] leading-relaxed">
            We kept your {formatMoney(request.hardBudgetInr, profile.currency)} cap protected and
            didn’t show anything over budget. Try reusing your wardrobe, clearing a vibe filter, or
            adjusting the cap slightly.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {budgetRelaxationHintInr !== undefined && (
              <button
                type="button"
                onClick={() => {
                  onChangeRequest({ ...request, hardBudgetInr: budgetRelaxationHintInr });
                }}
                className="px-4 py-2.5 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer"
              >
                Try {formatMoney(budgetRelaxationHintInr, profile.currency)} cap
              </button>
            )}
            {!request.wardrobeFirst && (
              <button
                type="button"
                onClick={() => onChangeRequest({ ...request, wardrobeFirst: true })}
                className="px-4 py-2.5 text-xs font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] cursor-pointer"
              >
                Use my wardrobe first
              </button>
            )}
            {request.vibeFocus && (
              <button
                type="button"
                onClick={() => onChangeRequest({ ...request, vibeFocus: undefined })}
                className="px-4 py-2.5 text-xs font-medium border border-[#C9C9C0] bg-[#FFFFFF] text-[#141413] rounded-sm hover:border-[#141413] cursor-pointer"
              >
                Show all vibes
              </button>
            )}
          </div>
        </div>
      ) : (
        /* 3 Airy, Scannable, Optimistic Outfit Cards */
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {rotatedRecommendations.map((rec, idx) => {
            const isSaved = savedIds.has(rec.id);
            const fb = latestFeedbackFor(rec.id);
            const adjustOpen = adjustOpenFor === rec.id;
            const readyFromCloset = rec.incrementalCostInr === 0;
            const swappableCount = rec.slots.filter((s) => s.alternatives.length > 0).length;
            const rotationBadge = getRotationBadgeText(rec.templateId, wornHistory);
            const firstMissing = rec.slots.find((s) => !s.isOwned);

            return (
              <article
                key={rec.id}
                className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Clean Editorial Portrait */}
                <button
                  type="button"
                  onClick={() => onInspectOutfit(rec)}
                  className="aspect-[3/4] w-full bg-[#EFEFEB] overflow-hidden text-left cursor-pointer group block shrink-0"
                  aria-label={`Customize and inspect ${rec.title}`}
                >
                  <EditorialImage
                    src={rec.imageUrl}
                    alt={rec.imageAlt}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    fallbackTitle={rec.title}
                    fallbackSubtitle={rec.colorStory}
                    paletteHexes={rec.paletteHexes}
                  />
                </button>

                {/* Streamlined Card Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col gap-5">
                  {/* 1. Title + One Optimistic Line */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-[#6E6E68]">
                        Look 0{idx + 1} · {formatArchetypeLabel(rec.styleArchetype)}
                      </p>
                      {rec.explanation.source === 'ai_curated' && (
                        <span className="text-[11px] font-medium text-[#1B3A4B]">
                          {rec.rank === 1 ? 'AI Top Pick' : 'AI Curated'}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-medium text-[#141413] mt-1 leading-snug">
                      {rec.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#52524E] leading-relaxed">
                      {rec.explanation.source === 'gemini_validated' ||
                      rec.explanation.source === 'ai_curated'
                        ? rec.explanation.whyItWorks
                        : rec.explanation.confidenceNote}
                    </p>
                  </div>

                  {/* 2. Human-First Closet / Spend Highlight + Palette */}
                  <div className="py-3.5 border-y border-[#EFEFEB] flex items-center justify-between gap-3">
                    <div>
                      {readyFromCloset ? (
                        <>
                          <p className="text-sm font-semibold text-[#1E5631]">
                            Ready from your closet
                          </p>
                          <p className="text-xs text-[#52524E] mt-0.5 tabular-nums">
                            {formatMoney(0, profile.currency)} to spend · {rec.ownedCount} pieces you own
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-mono text-base font-medium text-[#141413] tabular-nums">
                            Est. {formatMoney(rec.incrementalCostInr, profile.currency)} new
                          </p>
                          <p className="text-xs text-[#52524E] mt-0.5">
                            {rec.ownedCount > 0 ? `${rec.ownedCount} owned · ` : ''}
                            {rec.buyCount} {rec.buyCount === 1 ? 'piece' : 'pieces'} to add
                          </p>
                        </>
                      )}
                    </div>
                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      aria-label={`Color palette: ${rec.colorStory}`}
                    >
                      {rec.paletteHexes.map((hex, idx) => (
                        <ColorSwatch key={`${hex}-${idx}`} hex={hex} label={hex} size="sm" />
                      ))}
                    </div>
                  </div>

                  {/* 3. Clean Piece Summary (No inline swap dropdown noise) */}
                  <div className="space-y-2">
                    <ul className="space-y-2 text-xs">
                      {rec.slots.map((slot) => (
                        <li
                          key={slot.slot}
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ColorSwatch hex={slot.colorHex} label={slot.colorFamily} size="xs" />
                            <span className="text-[#141413] font-medium truncate">
                              {slot.name}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-[11px] tabular-nums ${
                              slot.isOwned ? 'text-[#1E5631]' : 'text-[#8A5A00]'
                            }`}
                          >
                            {slot.isOwned
                              ? 'Owned'
                              : `~${formatMoney(slot.estimatedPriceInr, profile.currency)}`}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      {swappableCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onInspectOutfit(rec)}
                          className="text-xs text-[#1B3A4B] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Swap pieces & tips
                        </button>
                      )}
                      {rec.buyCount > 0 && firstMissing && (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openStoreFinderForFirstMissing(rec)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline underline-offset-4 cursor-pointer"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>Find across stores</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveSlotToCloset(firstMissing)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] hover:underline underline-offset-4 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add to Closet</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {rec.buyCount > 0 && (
                      <p className="text-[10px] text-[#6E6E68]">
                        Live stock &amp; final checkout price verified directly on partner store.
                      </p>
                    )}
                  </div>

                  {/* 4. Focused Bottom Action Bar */}
                  <div className="mt-auto pt-4 border-t border-[#E2E2DC] space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#525866]">
                      <span>{rotationBadge.text}</span>
                      <button
                        type="button"
                        onClick={() => onMarkWornToday(rec)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer ${
                          rotationBadge.wornToday
                            ? 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/40'
                            : 'bg-[#F4F6FA] text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{rotationBadge.wornToday ? 'Worn Today' : 'Mark Worn Today'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectOutfit(rec)}
                          className="px-3.5 py-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
                        >
                          Customize look
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenGrooming(rec.groomingId)}
                          className="px-3 py-2 text-xs font-medium text-[#141413] border border-[#C9C9C0] rounded-sm hover:border-[#141413] transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
                        >
                          Grooming
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={isSaved ? 'Remove from saved looks' : 'Save this look'}
                          onClick={() => onToggleSave(rec)}
                          className={`p-2 rounded-sm border transition-colors cursor-pointer ${
                            isSaved
                              ? 'border-[#1B3A4B] bg-[#1B3A4B] text-white'
                              : 'border-[#E2E2DC] text-[#52524E] hover:text-[#141413]'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          aria-label="Love this look"
                          onClick={() => {
                            setAdjustOpenFor(null);
                            onSubmitFeedback({
                              recommendationId: rec.id,
                              templateSlug: rec.templateSlug,
                              styleArchetype: rec.styleArchetype,
                              occasion: rec.occasion,
                              sentiment: 'helpful',
                              reason: 'great_overall',
                            });
                          }}
                          className={`p-2 rounded-sm border transition-colors cursor-pointer ${
                            fb?.sentiment === 'helpful'
                              ? 'border-[#1E5631] text-[#1E5631]'
                              : 'border-[#E2E2DC] text-[#52524E] hover:text-[#141413]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Tweak future looks"
                          onClick={() => setAdjustOpenFor(adjustOpen ? null : rec.id)}
                          className={`p-2 rounded-sm border transition-colors cursor-pointer ${
                            fb?.sentiment === 'adjust'
                              ? 'border-[#8A5A00] text-[#8A5A00]'
                              : 'border-[#E2E2DC] text-[#52524E] hover:text-[#141413]'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {adjustOpen && (
                      <div className="pt-2 border-t border-[#EFEFEB]">
                        <p className="text-[11px] text-[#52524E] mb-2">
                          How can we tune this next time?
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {ADJUST_REASONS.map((r) => (
                            <button
                              key={r.code}
                              type="button"
                              onClick={() => {
                                onSubmitFeedback({
                                  recommendationId: rec.id,
                                  templateSlug: rec.templateSlug,
                                  styleArchetype: rec.styleArchetype,
                                  occasion: rec.occasion,
                                  sentiment: 'adjust',
                                  reason: r.code,
                                });
                                setAdjustOpenFor(null);
                              }}
                              className="px-2.5 py-1.5 text-[11px] text-left border border-[#E2E2DC] rounded-xs hover:border-[#1B3A4B] text-[#141413] cursor-pointer"
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {fb && !adjustOpen && (
                      <p className="text-[11px] text-[#1E5631]">
                        {fb.sentiment === 'helpful'
                          ? 'Noted — we’ll lean into looks like this.'
                          : `Noted (${fb.reason.replace('_', ' ')}) — we’ll tune your next looks.`}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
