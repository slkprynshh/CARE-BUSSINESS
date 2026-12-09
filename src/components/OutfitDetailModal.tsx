import React, { useEffect, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, ShoppingBag, X } from 'lucide-react';
import { getGroomingForRecommendation } from '../engine/stylingEngine';
import { formatMoney, SLOT_LABELS } from '../lib/storage';
import {
  CrossStoreSearchTarget,
  GarmentSlot,
  OutfitRecommendation,
  StyleProfile,
} from '../types/styliq';
import { EditorialImage } from './EditorialImage';

interface OutfitDetailModalProps {
  outfit: OutfitRecommendation | null;
  profile: StyleProfile;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (rec: OutfitRecommendation) => void;
  onSwapSlot: (recId: string, slot: GarmentSlot, altItemId: string) => void;
  onMarkItemOwned: (slotIndex: number, outfit: OutfitRecommendation) => void;
  onOpenShopSmart: () => void;
  onFindSlotAcrossStores: (target: CrossStoreSearchTarget) => void;
  onRemixOwnedItem?: (itemId: string) => void;
}

export const OutfitDetailModal: React.FC<OutfitDetailModalProps> = ({
  outfit,
  profile,
  isSaved,
  onClose,
  onToggleSave,
  onSwapSlot,
  onMarkItemOwned,
  onOpenShopSmart,
  onFindSlotAcrossStores,
  onRemixOwnedItem,
}) => {
  const [matchOpen, setMatchOpen] = useState(false);

  useEffect(() => {
    setMatchOpen(false);
    if (!outfit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [outfit, onClose]);

  if (!outfit) return null;

  const grooming = getGroomingForRecommendation(outfit.groomingId, profile);
  const readyFromCloset = outfit.incrementalCostInr === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outfit-modal-title"
      className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#FFFFFF] border-b border-[#E2E2DC] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6E6E68]">
              Look 0{outfit.rank} · {outfit.colorStory}
            </p>
            <h2 id="outfit-modal-title" className="font-display text-2xl font-medium text-[#141413]">
              {outfit.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(outfit)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                  : 'bg-[#FFFFFF] text-[#141413] border-[#C9C9C0] hover:border-[#141413]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved' : 'Save look'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close outfit details"
              className="w-9 h-9 inline-flex items-center justify-center border border-[#E2E2DC] rounded-sm text-[#141413] hover:bg-[#EFEFEB] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-4">
            <div className="aspect-[3/4] bg-[#EFEFEB] rounded-sm overflow-hidden border border-[#E2E2DC]">
              <EditorialImage
                src={outfit.imageUrl}
                alt={outfit.imageAlt}
                className="w-full h-full object-cover object-top"
                fallbackTitle={outfit.title}
                paletteHexes={outfit.paletteHexes}
              />
            </div>

            <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm space-y-2 text-xs">
              {readyFromCloset ? (
                <div className="pb-2 border-b border-[#E2E2DC]">
                  <p className="text-sm font-semibold text-[#1E5631]">Ready from your closet</p>
                  <p className="text-[#52524E] mt-0.5">
                    All {outfit.ownedCount} pieces are already in your wardrobe — nothing new needed.
                  </p>
                </div>
              ) : (
                <div className="flex justify-between">
                  <span className="text-[#52524E]">Est. new spend</span>
                  <span className="font-mono font-medium tabular-nums text-[#141413]">
                    {formatMoney(outfit.incrementalCostInr, profile.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#52524E]">Your budget cap</span>
                <span className="font-mono tabular-nums text-[#141413]">
                  {formatMoney(outfit.budgetCapInr, profile.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52524E]">Budget left over</span>
                <span className="font-mono text-[#1E5631] font-medium tabular-nums">
                  {formatMoney(Math.max(0, outfit.budgetCapInr - outfit.incrementalCostInr), profile.currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-semibold text-[#141413]">Why this works for you</h3>
                {outfit.explanation.source === 'ai_curated' && (
                  <span className="text-[11px] font-medium text-[#1B3A4B]">AI Curated</span>
                )}
              </div>
              {outfit.explanation.preferenceHighlights &&
                outfit.explanation.preferenceHighlights.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {outfit.explanation.preferenceHighlights.map((h) => (
                      <span
                        key={h}
                        className="px-2 py-0.5 text-[11px] bg-[#F7F7F5] border border-[#E2E2DC] text-[#141413] rounded-xs"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              <p className="text-sm text-[#141413] leading-relaxed">{outfit.explanation.whyItWorks}</p>
              <p className="mt-2.5 text-sm text-[#52524E] leading-relaxed">
                <span className="font-medium text-[#141413]">Fit & comfort:</span>{' '}
                {outfit.explanation.fitAndComfortNote}
              </p>
              <p className="mt-2 text-sm text-[#52524E] leading-relaxed">
                <span className="font-medium text-[#141413]">Quick styling tip:</span>{' '}
                {outfit.explanation.stylingTip}
              </p>
              <p className="mt-3 text-sm italic text-[#1B3A4B]">
                “{outfit.explanation.confidenceNote}”
              </p>
            </div>

            {/* Interactive Piece-by-Piece Swaps */}
            <div className="pt-5 border-t border-[#E2E2DC]">
              <h3 className="text-xs font-semibold text-[#141413] mb-3">
                Pieces in this look (swap any item within budget)
              </h3>
              <div className="divide-y divide-[#EFEFEB] border-y border-[#EFEFEB]">
                {outfit.slots.map((slot, idx) => (
                  <div key={slot.slot} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span
                          className="w-4 h-4 mt-0.5 shrink-0 border border-[#C9C9C0] rounded-xs"
                          style={{ backgroundColor: slot.colorHex }}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs text-[#6E6E68]">{SLOT_LABELS[slot.slot]}</p>
                          <p className="text-sm font-medium text-[#141413]">{slot.name}</p>
                          <p className="text-xs text-[#52524E]">
                            {slot.fabric} · {slot.fit} fit · {slot.colorFamily}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {slot.isOwned ? (
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs font-medium text-[#1E5631]">Owned</span>
                            {onRemixOwnedItem && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onRemixOwnedItem(slot.itemId);
                                }}
                                className="text-[11px] text-[#1B3A4B] hover:underline underline-offset-2 cursor-pointer"
                              >
                                Remix 3 ways
                              </button>
                            )}
                          </div>
                        ) : (
                          <div>
                            <p className="font-mono text-xs text-[#8A5A00] tabular-nums">
                              Est. {formatMoney(slot.estimatedPriceInr, profile.currency)}
                            </p>
                            {slot.estimatedRangeInr && (
                              <p className="font-mono text-[11px] text-[#6E6E68] tabular-nums">
                                {formatMoney(slot.estimatedRangeInr[0], profile.currency)}–
                                {formatMoney(slot.estimatedRangeInr[1], profile.currency)}
                              </p>
                            )}
                            <div className="mt-1.5 flex flex-col items-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onFindSlotAcrossStores({
                                    itemId: slot.itemId,
                                    name: slot.name,
                                    slot: slot.slot,
                                    colorFamily: slot.colorFamily,
                                    colorHex: slot.colorHex,
                                    fabric: slot.fabric,
                                    fit: slot.fit,
                                    maxPriceInr: Math.max(500, slot.estimatedPriceInr),
                                    searchQuery:
                                      slot.searchQueryHint || `${slot.colorFamily} ${slot.name}`,
                                    occasion: outfit.occasion,
                                  });
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A5A00] hover:underline underline-offset-2 cursor-pointer"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>Find on Flipkart / Amazon / Meesho</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onMarkItemOwned(idx, outfit)}
                                className="text-[11px] text-[#1B3A4B] underline underline-offset-2 cursor-pointer"
                              >
                                I already own similar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {slot.alternatives.length > 0 && (
                      <div className="pl-7 flex items-center gap-2 text-xs text-[#52524E]">
                        <label htmlFor={`swap-${slot.slot}`} className="text-[11px] text-[#6E6E68]">
                          Try another {SLOT_LABELS[slot.slot].toLowerCase()}:
                        </label>
                        <select
                          id={`swap-${slot.slot}`}
                          value=""
                          onChange={(e) => {
                            if (e.target.value) onSwapSlot(outfit.id, slot.slot, e.target.value);
                          }}
                          className="h-8 px-2 text-xs bg-[#F7F7F5] border border-[#E2E2DC] rounded-xs text-[#1B3A4B] cursor-pointer max-w-[260px] truncate"
                        >
                          <option value="">
                            {slot.alternatives.length} budget-safe{' '}
                            {slot.alternatives.length === 1 ? 'option' : 'options'}
                          </option>
                          {slot.alternatives.map((alt) => (
                            <option key={alt.itemId} value={alt.itemId}>
                              {alt.name} (
                              {alt.isOwned
                                ? 'Owned'
                                : `~${formatMoney(alt.estimatedPriceInr, profile.currency)}`}
                              )
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {outfit.buyCount > 0 && (
                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#6E6E68]">
                  <span>Prices are estimates — verify live store pricing before buying.</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenShopSmart();
                    }}
                    className="text-[#1B3A4B] font-medium hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    Open Shop Smart
                  </button>
                </div>
              )}
            </div>

            <div className="pt-5 border-t border-[#E2E2DC]">
              <h3 className="text-xs font-semibold text-[#141413] mb-2">
                Paired Grooming · {grooming.title} ({grooming.prepTimeMinutes} min)
              </h3>
              <p className="text-xs text-[#52524E] leading-relaxed">
                <span className="font-medium text-[#141413]">Hair:</span> {grooming.hairGuidance}
              </p>
              <p className="mt-1.5 text-xs text-[#52524E] leading-relaxed">
                <span className="font-medium text-[#141413]">Finishing touch:</span>{' '}
                {outfit.explanation.groomingBridge}
              </p>
              <p className="mt-1.5 text-xs text-[#52524E] leading-relaxed">
                <span className="font-medium text-[#141413]">Scent direction:</span>{' '}
                {grooming.fragranceFamily}
              </p>
              <p className="mt-2 text-[11px] text-[#6E6E68]">
                General non-medical personal presentation guidance only.
              </p>
            </div>

            {/* Quiet Progressive Disclosure for Ranking Transparency */}
            <div className="pt-4 border-t border-[#EFEFEB]">
              <button
                type="button"
                onClick={() => setMatchOpen((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs text-[#6E6E68] hover:text-[#141413] cursor-pointer py-1"
              >
                <span>How STYLIQ matched this look</span>
                {matchOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {matchOpen && (
                <div className="mt-2.5 space-y-1.5 text-xs text-[#52524E] font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span>Style fit (30%)</span>
                    <span>{outfit.scoreBreakdown.style}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Occasion match (25%)</span>
                    <span>{outfit.scoreBreakdown.occasion}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Budget & closet reuse (20%)</span>
                    <span>{outfit.scoreBreakdown.budget}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fit & weather comfort (10%)</span>
                    <span>{outfit.scoreBreakdown.fitAndClimate}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Color harmony (10%)</span>
                    <span>{outfit.scoreBreakdown.colorHarmony}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Your past feedback (5%)</span>
                    <span>{outfit.scoreBreakdown.feedback}/100</span>
                  </div>
                  <p className="pt-2 font-sans text-[11px] text-[#6E6E68]">
                    Curation mode:{' '}
                    {outfit.explanation.source === 'ai_curated'
                      ? `AI Outfit Stylist (${outfit.explanation.modelName ?? 'Gemini'})`
                      : outfit.explanation.source === 'gemini_validated'
                      ? `AI-refined notes (${outfit.explanation.modelName ?? 'Gemini'})`
                      : 'Built-in style guide (no AI call needed)'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
