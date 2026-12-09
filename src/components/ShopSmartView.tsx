import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CATALOG_ITEMS, OCCASION_OPTIONS } from '../data/catalog';
import { BrandVibe, DESIGN_BRANDS } from '../data/designBrands';
import { buildMultiStoreSearchLinks, MARKETPLACE_META } from '../lib/marketplaces';
import { formatMoney, SLOT_LABELS } from '../lib/storage';
import {
  CatalogItem,
  CrossStoreProductMatch,
  CrossStoreSearchTarget,
  CurrencyCode,
  GarmentSlot,
  MarketplaceId,
  OccasionId,
  OutfitRecommendation,
  SavedOutfit,
  StyleProfile,
  WardrobeItem,
} from '../types/styliq';
import { PlatformButton } from './PlatformButton';

interface ShopSmartViewProps {
  profile: StyleProfile;
  currentOccasion: OccasionId;
  wardrobe: WardrobeItem[];
  recommendations: OutfitRecommendation[];
  savedOutfits: SavedOutfit[];
  currency: CurrencyCode;
  budgetCapInr: number;
  activeSearchTarget: CrossStoreSearchTarget | null;
  onSelectSearchTarget: (target: CrossStoreSearchTarget) => void;
  aiConsentGranted: boolean;
  onGrantAiConsent: () => void;
  onOpenPrivacyPolicy: () => void;
  onDiscoverProducts: (params: {
    query: string;
    colorFamily?: string;
    maxPriceInr: number;
    occasion: OccasionId;
    stores: MarketplaceId[];
  }) => Promise<void>;
  storeMatches: CrossStoreProductMatch[];
  storeBuyingGuide: string | null;
  storeLoading: boolean;
  storeError: string | null;
  onMarkCatalogOwned: (item: CatalogItem) => void;
  onGoToStyle: () => void;
}

type IntentChip = 'all' | 'high_reuse' | 'under_1500' | 'breathable';
type SortMode = 'best_match' | 'lowest_cost';

const STORE_FILTERS: Array<{ id: 'all' | Exclude<MarketplaceId, 'web'>; label: string }> = [
  { id: 'all', label: 'All stores' },
  { id: 'flipkart', label: 'Flipkart' },
  { id: 'amazon', label: 'Amazon' },
  { id: 'meesho', label: 'Meesho' },
  { id: 'myntra', label: 'Myntra' },
  { id: 'ajio', label: 'AJIO' },
];

const INTENT_CHIPS: Array<{ id: IntentChip; label: string }> = [
  { id: 'all', label: 'All Gaps' },
  { id: 'high_reuse', label: 'High Reuse (2+ Looks)' },
  { id: 'under_1500', label: 'Under ₹1,500' },
  { id: 'breathable', label: 'Breathable / Humid' },
];

export const ShopSmartView: React.FC<ShopSmartViewProps> = ({
  profile,
  currentOccasion,
  wardrobe,
  recommendations,
  savedOutfits,
  currency,
  budgetCapInr,
  activeSearchTarget,
  onSelectSearchTarget,
  aiConsentGranted,
  onGrantAiConsent,
  onOpenPrivacyPolicy,
  onDiscoverProducts,
  storeMatches,
  storeBuyingGuide,
  storeLoading,
  storeError,
  onMarkCatalogOwned,
  onGoToStyle,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(Math.max(1500, budgetCapInr));
  const [intentChip, setIntentChip] = useState<IntentChip>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | GarmentSlot>('all');
  const [sortMode, setSortMode] = useState<SortMode>('best_match');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [brandVibeFilter, setBrandVibeFilter] = useState<'All' | BrandVibe | 'Under ₹2,000'>('All');
  const [comparedBrandIds, setComparedBrandIds] = useState<string[]>([]);
  const [showBrandCompareDrawer, setShowBrandCompareDrawer] = useState(false);

  const [searchQuery, setSearchQuery] = useState<string>(
    activeSearchTarget?.searchQuery ||
      `${profile.preferredColors[0] || 'Navy'} breathable linen shirt`
  );
  const [searchColor, setSearchColor] = useState<string>(
    activeSearchTarget?.colorFamily || profile.preferredColors[0] || ''
  );
  const [searchMaxInr, setSearchMaxInr] = useState<number>(
    activeSearchTarget?.maxPriceInr || Math.max(1500, Math.min(6000, budgetCapInr || 3500))
  );
  const [selectedStore, setSelectedStore] = useState<'all' | Exclude<MarketplaceId, 'web'>>('all');
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);

  // Close comparison drawers on Escape for keyboard accessibility
  useEffect(() => {
    if (!showBrandCompareDrawer && !showCompareDrawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowBrandCompareDrawer(false);
        setShowCompareDrawer(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showBrandCompareDrawer, showCompareDrawer]);

  // Sync finder inputs whenever user arrives from Style Me, Outfit Detail, or Color Match
  useEffect(() => {
    if (!activeSearchTarget) return;
    setSearchQuery(activeSearchTarget.searchQuery);
    setSearchColor(activeSearchTarget.colorFamily || '');
    setSearchMaxInr(Math.max(500, Math.min(12000, activeSearchTarget.maxPriceInr || 3500)));
  }, [activeSearchTarget]);

  // Aggregate missing (non-owned) items across active & saved recommendations ranked by reuse frequency
  const rawGaps = useMemo(() => {
    const counts = new Map<string, { item: CatalogItem; lookTitles: Set<string> }>();
    const allLooks = [...recommendations, ...savedOutfits.map((s) => s.recommendation)];

    for (const look of allLooks) {
      for (const slot of look.slots) {
        if (slot.isOwned) continue;
        const catalogRef = CATALOG_ITEMS.find((c) => c.id === slot.itemId);
        if (!catalogRef) continue;
        const existing = counts.get(catalogRef.id);
        if (existing) {
          existing.lookTitles.add(look.title);
        } else {
          counts.set(catalogRef.id, { item: catalogRef, lookTitles: new Set([look.title]) });
        }
      }
    }

    return Array.from(counts.values())
      .map((entry) => ({
        item: entry.item,
        unlockCount: entry.lookTitles.size,
        lookTitles: Array.from(entry.lookTitles),
      }))
      .filter((x) => x.item.estimatedPriceInr <= maxPriceFilter);
  }, [recommendations, savedOutfits, maxPriceFilter]);

  const gapSummary = useMemo(() => {
    const filtered = rawGaps.filter(({ item, unlockCount }) => {
      if (slotFilter !== 'all' && item.slot !== slotFilter) return false;
      if (intentChip === 'high_reuse' && unlockCount < 2) return false;
      if (intentChip === 'under_1500' && item.estimatedPriceInr > 1500) return false;
      if (
        intentChip === 'breathable' &&
        !item.climateTags.includes('hot_humid') &&
        !item.climateTags.includes('monsoon')
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'lowest_cost') {
        return a.item.estimatedPriceInr - b.item.estimatedPriceInr || b.unlockCount - a.unlockCount;
      }
      return b.unlockCount - a.unlockCount || a.item.estimatedPriceInr - b.item.estimatedPriceInr;
    });
  }, [rawGaps, slotFilter, intentChip, sortMode]);

  const totalGapCost = useMemo(
    () => gapSummary.reduce((sum, g) => sum + g.item.estimatedPriceInr, 0),
    [gapSummary]
  );

  const compareEntries = useMemo(
    () => rawGaps.filter((g) => compareIds.includes(g.item.id)),
    [rawGaps, compareIds]
  );

  const compareTotalInr = useMemo(
    () => compareEntries.reduce((sum, g) => sum + g.item.estimatedPriceInr, 0),
    [compareEntries]
  );

  const filteredBrands = useMemo(() => {
    if (brandVibeFilter === 'All') return DESIGN_BRANDS;
    if (brandVibeFilter === 'Under ₹2,000') {
      return DESIGN_BRANDS.filter((b) => b.estPriceRangeInr[0] <= 2000);
    }
    return DESIGN_BRANDS.filter((b) => b.vibes.includes(brandVibeFilter));
  }, [brandVibeFilter]);

  const comparedBrands = useMemo(
    () => DESIGN_BRANDS.filter((b) => comparedBrandIds.includes(b.id)),
    [comparedBrandIds]
  );

  const toggleBrandCompare = (id: string) => {
    setComparedBrandIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  // Always-available budget-scoped search links across Flipkart, Amazon, Meesho, Myntra, AJIO
  const instantStoreLinks = useMemo(() => {
    const allLinks = buildMultiStoreSearchLinks({
      query: searchQuery || 'breathable shirt',
      maxPriceInr: searchMaxInr,
      presentation: profile.presentation,
      currency,
    });
    if (selectedStore === 'all') return allLinks;
    return allLinks.filter((l) => l.id === selectedStore);
  }, [searchQuery, searchMaxInr, profile.presentation, currency, selectedStore]);

  const filteredMatches = useMemo(() => {
    if (selectedStore === 'all') return storeMatches;
    return storeMatches.filter((m) => m.store === selectedStore);
  }, [storeMatches, selectedStore]);

  const handleCopySearch = (id: string, query: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(query);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id]
    );
  };

  const handleRunAiStoreDiscovery = () => {
    if (!searchQuery.trim()) return;
    if (!aiConsentGranted) {
      setShowConsentPrompt(true);
      return;
    }
    setShowConsentPrompt(false);
    const storesToSearch: MarketplaceId[] =
      selectedStore === 'all'
        ? ['flipkart', 'amazon', 'meesho', 'myntra', 'ajio']
        : [selectedStore];
    void onDiscoverProducts({
      query: searchQuery.trim(),
      colorFamily: searchColor.trim() || undefined,
      maxPriceInr: searchMaxInr,
      occasion: activeSearchTarget?.occasion || currentOccasion,
      stores: storesToSearch,
    });
  };

  const handleLoadGapIntoFinder = (item: CatalogItem) => {
    onSelectSearchTarget({
      itemId: item.id,
      slot: item.slot,
      name: item.name,
      searchQuery: item.searchQueryHint || `${item.colorFamily} ${item.fabric} ${item.name}`,
      colorFamily: item.colorFamily,
      colorHex: item.colorHex,
      maxPriceInr: Math.min(12000, Math.max(500, item.estimatedPriceInr)),
      occasion: currentOccasion,
    });
    const el = document.getElementById('cross-store-finder');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeOccasionLabel =
    OCCASION_OPTIONS.find((o) => o.id === (activeSearchTarget?.occasion || currentOccasion))?.label ??
    'Your Occasion';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#09090B]">
      {/* 1. Top Luminous Header (Cool Ice Mist #F4F6FA) */}
      <section className="bg-[#F4F6FA] border-b border-[#E2E8F0] px-4 sm:px-6 pt-10 pb-12">
        <div className="max-w-[1200px] mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-[0.14em]">
                <Sparkles className="w-3 h-3" /> Wardrobe-First
              </span>
              <span className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#09090B] text-[11px] font-mono tabular-nums">
                Cap: {formatMoney(budgetCapInr, currency)}
              </span>
              <span className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#525866] text-[11px]">
                {activeOccasionLabel}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#09090B] leading-[1.04]">
              Only what’s missing—across real stores
            </h1>

            <p className="text-xs sm:text-sm text-[#525866] max-w-[58ch] leading-relaxed">
              Reuse what you already own first. When a look has a real gap, jump straight into
              budget-filtered listings across Flipkart, Amazon, Meesho, Myntra, and AJIO.
            </p>
          </div>

          <div className="flex items-center gap-5 text-xs text-[#525866] bg-white border border-[#E2E8F0] rounded-2xl px-5 py-4 shrink-0">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#525866]">Owned</p>
              <p className="text-base font-bold text-[#09090B] tabular-nums mt-0.5">{wardrobe.length}</p>
            </div>
            <div className="h-7 w-px bg-[#E2E8F0]" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#525866]">Open Gaps</p>
              <p className="text-base font-bold text-[#2563EB] tabular-nums mt-0.5">{gapSummary.length}</p>
            </div>
            <div className="h-7 w-px bg-[#E2E8F0]" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#525866]">Est. Spend</p>
              <p className="text-base font-bold text-[#09090B] font-mono tabular-nums mt-0.5">
                {formatMoney(totalGapCost, currency)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Radiant White Shopping Zone */}
      <div className="bg-[#FFFFFF] text-[#09090B] px-4 sm:px-6 pt-8 pb-28">
        <div className="max-w-[1200px] mx-auto">
          {/* Honest pricing & affiliate disclosure */}
          <p className="text-xs text-[#525866] pb-5 border-b border-[#E2E8F0]">
            Disclosure: In-app prices are estimates, never fabricated live quotes. Always verify
            live pricing and stock on the retailer’s site; future partner links will carry clear
            affiliate disclosures.
          </p>

          {/* Section 00: Cross-Store Product Finder */}
          <section
            id="cross-store-finder"
            className="mt-8 bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFEFEB]">
              <div>
                <h2 className="font-sans text-base font-bold text-[#141413]">
                  00. Cross-Store Product Finder
                </h2>
                <p className="text-xs text-[#52524E] mt-0.5">
                  Matched to <span className="font-medium text-[#141413]">{activeOccasionLabel}</span>
                  {profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
                    ? ` · ${profile.skinUndertone} undertone`
                    : ''}
                  {' · '}strict budget filter
                </p>
              </div>
              {activeSearchTarget && (
                <span className="inline-flex items-center gap-2 text-xs text-[#52524E] bg-[#F7F7F5] px-3 py-1.5 rounded-full border border-[#E2E2DC]">
                  {activeSearchTarget.colorHex && (
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#C9C9C0]"
                      style={{ backgroundColor: activeSearchTarget.colorHex }}
                      aria-hidden="true"
                    />
                  )}
                  <span>Loaded: {activeSearchTarget.name}</span>
                </span>
              )}
            </div>

            {/* Search controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label htmlFor="store-query" className="block text-xs font-medium text-[#141413] mb-1.5">
                  What piece are you looking for?
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#6E6E68] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="store-query"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g., emerald linen party shirt breathable"
                    maxLength={120}
                    className="w-full h-11 pl-9 pr-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-xl text-[#141413]"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="store-color" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Color priority (optional)
                </label>
                <input
                  id="store-color"
                  type="text"
                  value={searchColor}
                  onChange={(e) => setSearchColor(e.target.value)}
                  placeholder="e.g., Emerald, Navy, Ivory"
                  maxLength={30}
                  className="w-full h-11 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-xl text-[#141413]"
                />
              </div>

              <div className="md:col-span-4">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="store-max-budget" className="font-medium text-[#141413]">
                    Store budget cap
                  </label>
                  <span className="font-mono text-[#141413] tabular-nums font-semibold">
                    {formatMoney(searchMaxInr, currency)}
                  </span>
                </div>
                <input
                  id="store-max-budget"
                  type="range"
                  min={500}
                  max={12000}
                  step={250}
                  value={searchMaxInr}
                  onChange={(e) => setSearchMaxInr(Number(e.target.value))}
                  className="w-full accent-[#0B0B0D] h-11"
                />
              </div>
            </div>

            {/* Store filter tabs + AI discovery button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter stores">
                {STORE_FILTERS.map((st) => {
                  const active = selectedStore === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedStore(st.id)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-full border transition-all cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-[#0B0B0D] text-white border-[#0B0B0D]'
                          : 'bg-[#F7F7F5] text-[#52524E] border-[#E2E2DC] hover:border-[#141413] hover:text-[#141413]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleRunAiStoreDiscovery}
                disabled={storeLoading || !searchQuery.trim()}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 text-xs font-semibold bg-[#2563EB] text-white rounded-xl hover:bg-[#1D4ED8] hover:shadow-[0_8px_20px_-6px_rgba(37,99,235,0.4)] disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {storeLoading ? 'Searching live web stores…' : 'Find real listings with AI'}
                </span>
              </button>
            </div>

            {/* Unbundled DPDP AI Consent prompt when needed */}
            {showConsentPrompt && !aiConsentGranted && (
              <div className="p-4 bg-[#F7F7F5] border border-[#C9C9C0] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-[#52524E]">
                  <ShieldCheck className="w-4 h-4 text-[#1B3A4B] shrink-0 mt-0.5" />
                  <p>
                    Under India’s DPDP Act 2023, live AI product discovery sends only your garment
                    query, color tone, and budget cap (never your name or photo).{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacyPolicy}
                      className="text-[#1B3A4B] font-medium underline underline-offset-2 cursor-pointer"
                    >
                      Read Privacy Policy
                    </button>
                    .
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onGrantAiConsent();
                      setShowConsentPrompt(false);
                      void onDiscoverProducts({
                        query: searchQuery.trim(),
                        colorFamily: searchColor.trim() || undefined,
                        maxPriceInr: searchMaxInr,
                        occasion: activeSearchTarget?.occasion || currentOccasion,
                        stores:
                          selectedStore === 'all'
                            ? ['flipkart', 'amazon', 'meesho', 'myntra', 'ajio']
                            : [selectedStore],
                      });
                    }}
                    className="px-3.5 py-2 text-xs font-semibold bg-[#0B0B0D] text-white rounded-xl hover:bg-[#1E1E24] cursor-pointer whitespace-nowrap"
                  >
                    Allow & search stores
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConsentPrompt(false)}
                    className="px-2.5 py-2 text-xs text-[#52524E] hover:text-[#141413] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {storeError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#8B2635]/10 border border-[#8B2635]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B2635]"
              >
                <span>{storeError}</span>
                <button
                  type="button"
                  onClick={handleRunAiStoreDiscovery}
                  disabled={storeLoading || !searchQuery.trim()}
                  className="px-3 py-1 rounded-lg bg-[#8B2635] text-white font-semibold hover:opacity-90 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Calm AI Loading Skeletons */}
            {storeLoading && (
              <div className="pt-4 border-t border-[#EFEFEB] grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-[#E2E2DC] bg-[#F7F7F5]/60 space-y-2.5 animate-pulse"
                  >
                    <div className="h-3 w-20 bg-[#E2E2DC] rounded" />
                    <div className="h-4 w-3/4 bg-[#E2E2DC] rounded" />
                    <div className="h-3 w-1/2 bg-[#E2E2DC] rounded" />
                  </div>
                ))}
              </div>
            )}

            {/* AI Web-Grounded Product Results */}
            {!storeLoading && (storeBuyingGuide || filteredMatches.length > 0) && (
              <div className="pt-4 border-t border-[#EFEFEB] space-y-4">
                {storeBuyingGuide && (
                  <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] rounded-xl text-xs text-[#141413] leading-relaxed">
                    <span className="font-semibold text-[#1B3A4B]">AI shopping note: </span>
                    {storeBuyingGuide}
                  </div>
                )}

                {filteredMatches.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-[#52524E] mb-2.5">
                      Verified web listings ({filteredMatches.length})
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredMatches.map((match) => (
                        <a
                          key={match.id}
                          href={match.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group p-4 bg-[#F7F7F5]/70 hover:bg-[#F7F7F5] border border-[#E2E2DC] hover:border-[#1B3A4B] rounded-xl transition-colors flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#52524E]">
                              <span className="font-semibold text-[#1B3A4B]">
                                {match.storeLabel || MARKETPLACE_META[match.store]?.label || 'Store'}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 text-[#6E6E68] group-hover:text-[#1B3A4B]" />
                            </div>
                            <p className="text-sm font-medium text-[#141413] mt-1 line-clamp-2">
                              {match.title}
                            </p>
                            <p className="text-xs text-[#52524E] mt-1">{match.matchNote}</p>
                          </div>
                          <p className="text-[11px] text-[#6E6E68] pt-2 border-t border-[#E2E2DC]">
                            {match.priceDisclaimer}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tier 1: Brand-Themed Major Platform Buttons + Dynamic Budget Sync */}
            <div className="pt-4 border-t border-[#EFEFEB]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <p className="text-xs font-semibold text-[#141413]">
                    Shop across major platforms (budget-filtered ≤ {formatMoney(searchMaxInr, currency)})
                  </p>
                  <p className="text-[11px] text-[#6E6E68]">
                    Opens in a new tab · Live prices verified on retailer site
                  </p>
                </div>
                <div className="flex items-center gap-1.5" aria-label="Quick budget presets">
                  {[1500, 3500, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSearchMaxInr(preset)}
                      className={`px-3 py-1 rounded-full text-[11px] font-mono tabular-nums border transition-all cursor-pointer ${
                        searchMaxInr === preset
                          ? 'bg-[#2563EB] text-white border-[#2563EB] font-semibold'
                          : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      ≤ {formatMoney(preset, currency)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {instantStoreLinks.map((store) => (
                  <PlatformButton
                    key={store.id}
                    platform={store.id}
                    href={store.url}
                    variant="tinted"
                    external
                    subtitle={`${store.regionTag} · ${store.budgetHint}`}
                    className="w-full"
                  >
                    {store.name}
                  </PlatformButton>
                ))}
              </div>
            </div>
          </section>

          {/* Tier 2: Original Design & Streetwear Houses (Luminous Ice Mist Showcase) */}
          <section className="mt-10 bg-[#F4F6FA] text-[#09090B] rounded-3xl p-6 sm:p-9 border border-[#E2E8F0] space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-[0.14em]">
                  <Sparkles className="w-3 h-3" /> Tier 2 · Curated Drop Houses
                </span>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#09090B]">
                  Original Design &amp; Streetwear Houses
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#525866] max-w-[60ch]">
                  Custom silhouettes, heavyweight drops, and signature prints—synced to your{' '}
                  <span className="font-mono font-semibold text-[#2563EB]">
                    ≤ {formatMoney(searchMaxInr, currency)}
                  </span>{' '}
                  target. Select up to 3 brands to compare side-by-side.
                </p>
              </div>
              <p className="text-[11px] text-[#525866]">
                Typical ranges shown are estimates · Verify live prices on brand site
              </p>
            </div>

            {/* Vibe Filter Chips */}
            <div className="flex flex-wrap gap-2">
              {(['All', 'Streetwear & Prints', 'Smart Casual', 'Global High-Street', 'Under ₹2,000'] as const).map(
                (vibe) => {
                  const active = brandVibeFilter === vibe;
                  return (
                    <button
                      key={vibe}
                      type="button"
                      onClick={() => setBrandVibeFilter(vibe)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      {vibe}
                    </button>
                  );
                }
              )}
            </div>

            {/* 9 Editorial Brand Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBrands.map((brand) => {
                const isCompared = comparedBrandIds.includes(brand.id);
                const brandUrl = brand.buildSearchUrl(searchQuery || 'oversized shirt');
                return (
                  <article
                    key={brand.id}
                    className={`bg-white rounded-2xl p-6 border flex flex-col justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5 ${
                      isCompared ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: brand.accentHex }}
                            aria-hidden="true"
                          />
                          <h3 className="font-display text-lg font-bold text-[#09090B]">
                            {brand.name}
                          </h3>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#525866] text-[10px] font-semibold uppercase tracking-wider">
                          {brand.originTier}
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-[#525866] leading-relaxed">
                        {brand.designDna}
                      </p>

                      <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2.5 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#09090B]">
                          Fit: {brand.fitProfile}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#09090B] font-mono tabular-nums">
                          Est. {formatMoney(brand.estPriceRangeInr[0], currency)}–
                          {formatMoney(brand.estPriceRangeInr[1], currency)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#E2E8F0]">
                      <a
                        href={brandUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-9 px-3 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>Shop ≤ {formatMoney(searchMaxInr, currency)}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleBrandCompare(brand.id)}
                        className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          isCompared
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-[#F4F6FA] text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB]'
                        }`}
                      >
                        {isCompared ? '✓ Added' : '+ Compare'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Step 1: Owned Items First (Horizontal Snap Strip on Mobile) */}
          <section className="mt-10">
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h2 className="font-sans text-base font-bold text-[#141413]">
                  01. Already in your closet ({wardrobe.length})
                </h2>
                <p className="text-xs text-[#6E6E68]">Use these first before spending a rupee.</p>
              </div>
              <span className="text-xs text-[#1E5631] font-mono font-semibold tabular-nums">
                {formatMoney(0, currency)} spend
              </span>
            </div>

            {wardrobe.length === 0 ? (
              <p className="text-sm text-[#52524E] bg-[#F7F7F5] border border-[#E2E2DC] rounded-2xl p-5">
                Add pieces you already own to avoid buying duplicates.
              </p>
            ) : (
              <div className="flex lg:grid lg:grid-cols-3 gap-3 overflow-x-auto pb-2 no-scrollbar snap-x">
                {wardrobe.map((item) => (
                  <div
                    key={item.id}
                    className="shrink-0 w-64 lg:w-auto snap-start bg-[#F7F7F5] border border-[#E2E2DC] rounded-2xl p-4 flex items-start gap-3"
                  >
                    <span
                      className="w-5 h-5 mt-0.5 shrink-0 border border-[#C9C9C0] rounded-full"
                      style={{ backgroundColor: item.colorHex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#141413] truncate">{item.name}</p>
                      <p className="text-xs text-[#6E6E68]">
                        {SLOT_LABELS[item.slot]} · {item.fabric}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Step 2: Sticky Smart Filters & Prioritized Additions */}
          <section className="mt-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="font-sans text-base font-bold text-[#141413]">
                  02. Suggested additions ({gapSummary.length})
                </h2>
                {gapSummary.length > 0 && (
                  <p className="text-xs text-[#52524E] mt-0.5 font-mono tabular-nums">
                    Est. total: {formatMoney(totalGapCost, currency)}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setSortMode((prev) => (prev === 'best_match' ? 'lowest_cost' : 'best_match'))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E2E2DC] bg-[#F7F7F5] text-[#141413] font-medium cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{sortMode === 'best_match' ? 'Best Match' : 'Lowest Est. Cost'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <label htmlFor="gap-max-price" className="text-[#52524E] whitespace-nowrap">
                    Max per item
                  </label>
                  <input
                    id="gap-max-price"
                    type="range"
                    min={500}
                    max={6000}
                    step={250}
                    value={maxPriceFilter}
                    onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                    className="w-28 accent-[#0B0B0D]"
                  />
                  <span className="font-mono text-[#141413] tabular-nums w-16 text-right font-semibold">
                    {formatMoney(maxPriceFilter, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Sticky Quick-Intent & Slot Filter Chips */}
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md py-2.5 mb-4 border-y border-[#EFEFEB] flex flex-wrap items-center gap-2">
              {INTENT_CHIPS.map((chip) => {
                const active = intentChip === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setIntentChip(chip.id)}
                    className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                      active
                        ? 'bg-[#0B0B0D] text-white'
                        : 'bg-[#F7F7F5] text-[#52524E] hover:bg-[#EFEFEB] hover:text-[#141413]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

              <div className="h-4 w-px bg-[#E2E2DC] mx-1 hidden sm:block" />

              {(['all', 'top', 'bottom', 'layer', 'footwear', 'accessory'] as const).map((slot) => {
                const active = slotFilter === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSlotFilter(slot)}
                    className={`h-8 px-3 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                      active
                        ? 'border-[#1B3A4B] bg-[#1B3A4B]/10 text-[#1B3A4B]'
                        : 'border-[#E2E2DC] text-[#6E6E68] hover:text-[#141413]'
                    }`}
                  >
                    {slot === 'all' ? 'All Slots' : SLOT_LABELS[slot]}
                  </button>
                );
              })}
            </div>

            {gapSummary.length === 0 ? (
              <div className="bg-[#F7F7F5] border border-[#E2E2DC] rounded-2xl p-10 text-center">
                <p className="font-display text-2xl text-[#141413]">All covered</p>
                <p className="text-sm text-[#52524E] mt-1">
                  Your closet covers your current looks under this filter and budget.
                </p>
                <div className="mt-5 flex items-center justify-center gap-2.5">
                  {(intentChip !== 'all' || slotFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setIntentChip('all');
                        setSlotFilter('all');
                      }}
                      className="px-4 py-2 text-xs font-semibold border border-[#C9C9C0] text-[#141413] rounded-xl hover:bg-white cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onGoToStyle}
                    className="px-4 py-2 text-xs font-semibold bg-[#0B0B0D] text-white rounded-xl hover:bg-[#1E1E24] cursor-pointer"
                  >
                    Open Style Me
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gapSummary.map(({ item, unlockCount, lookTitles }, idx) => {
                  const isCompared = compareIds.includes(item.id);
                  const badgeLabel =
                    idx === 0
                      ? 'Smart Pick'
                      : unlockCount >= 2
                      ? `High Reuse (${unlockCount} looks)`
                      : item.estimatedPriceInr <= 1500
                      ? 'Under ₹1,500'
                      : 'Gap Fill';

                  return (
                    <article
                      key={item.id}
                      className="bg-[#FFFFFF] border border-[#E2E2DC] hover:border-[#C9C9C0] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span
                            className="w-8 h-8 mt-0.5 shrink-0 border border-[#C9C9C0] rounded-xl"
                            style={{ backgroundColor: item.colorHex }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB] text-[10px] font-semibold uppercase tracking-wider">
                                {badgeLabel}
                              </span>
                              <span className="text-[11px] text-[#6E6E68]">
                                {SLOT_LABELS[item.slot]} · {item.colorFamily}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-[#141413]">{item.name}</h3>
                            <p className="text-xs text-[#52524E] mt-1">
                              {item.fabric} · Unlocks {unlockCount} look{unlockCount > 1 ? 's' : ''}:{' '}
                              {lookTitles.slice(0, 2).join(', ')}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm font-bold text-[#8A5A00] font-mono tabular-nums shrink-0">
                          Est. {formatMoney(item.estimatedPriceInr, currency)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFEFEB]">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleLoadGapIntoFinder(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0B0B0D] text-white rounded-xl hover:bg-[#1E1E24] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>Find in stores</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopySearch(item.id, item.searchQueryHint)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#C9C9C0] text-[#141413] rounded-xl hover:border-[#141413] cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#1E5631]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkCatalogOwned(item)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1E5631]/10 text-[#1E5631] rounded-xl hover:bg-[#1E5631] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>I own this</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors cursor-pointer ${
                            isCompared
                              ? 'bg-[#1B3A4B] text-white border-[#1B3A4B]'
                              : 'bg-[#F7F7F5] text-[#52524E] border-[#E2E2DC] hover:text-[#141413]'
                          }`}
                        >
                          <Layers className="w-3 h-3" />
                          <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Floating Compare Pills (Brands + Gap Items, non-overlapping) */}
      {(comparedBrands.length > 0 || compareEntries.length > 0) && (
        <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-col sm:flex-row items-center gap-2 w-max max-w-[95vw]">
          {comparedBrands.length > 0 && (
            <div className="bg-white text-[#09090B] px-4 py-2.5 rounded-2xl border border-[#2563EB] shadow-[0_12px_32px_-8px_rgba(37,99,235,0.28)] flex items-center gap-3">
              <span className="text-xs font-semibold">
                Compare Brands{' '}
                <span className="text-[#2563EB] font-mono">({comparedBrands.length}/3)</span>
              </span>
              <button
                type="button"
                onClick={() => setShowBrandCompareDrawer(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
              >
                Compare Now
              </button>
              <button
                type="button"
                onClick={() => setComparedBrandIds([])}
                aria-label="Clear selected brands"
                className="text-[#525866] hover:text-[#09090B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {compareEntries.length > 0 && (
            <div className="bg-white text-[#09090B] px-4 py-2.5 rounded-2xl border border-[#E2E8F0] shadow-lg flex items-center gap-3">
              <div className="text-xs">
                <span className="font-semibold text-[#2563EB]">{compareEntries.length} items</span>
                <span className="text-[#525866] ml-2 font-mono tabular-nums">
                  Est. {formatMoney(compareTotalInr, currency)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareDrawer(true)}
                className="px-3 py-1.5 rounded-xl bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
              >
                Compare
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                aria-label="Clear comparison"
                className="text-[#525866] hover:text-[#09090B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Brand Comparison Slide-Up Drawer */}
      {showBrandCompareDrawer && comparedBrands.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="brand-compare-title"
          className="fixed inset-0 z-50 bg-[#09090B]/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-3xl bg-white text-[#09090B] rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 space-y-5 max-h-[85vh] overflow-y-auto border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                  Side-by-Side Brand Comparison
                </p>
                <h3 id="brand-compare-title" className="font-display text-2xl font-bold text-[#09090B]">
                  Synced to Budget ≤ {formatMoney(searchMaxInr, currency)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBrandCompareDrawer(false)}
                aria-label="Close brand comparison"
                className="p-2 rounded-full bg-[#F4F6FA] text-[#09090B] border border-[#E2E8F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {comparedBrands.map((brand) => {
                const withinBudget = brand.estPriceRangeInr[0] <= searchMaxInr;
                return (
                  <div
                    key={brand.id}
                    className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#F4F6FA] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#09090B]">{brand.name}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#525866]">
                          {brand.originTier}
                        </span>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Signature Style & Prints
                        </p>
                        <p className="text-xs text-[#09090B] mt-0.5">{brand.designDna}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Fit Profile
                        </p>
                        <p className="text-xs font-semibold text-[#09090B] mt-0.5">
                          {brand.fitProfile}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Est. Price Sweet Spot
                        </p>
                        <p
                          className={`text-xs font-mono font-semibold mt-0.5 ${
                            withinBudget ? 'text-[#2563EB]' : 'text-[#525866]'
                          }`}
                        >
                          Est. {formatMoney(brand.estPriceRangeInr[0], currency)}–
                          {formatMoney(brand.estPriceRangeInr[1], currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Best Occasion
                        </p>
                        <p className="text-xs text-[#09090B] mt-0.5">{brand.bestOccasion}</p>
                      </div>
                    </div>

                    <a
                      href={brand.buildSearchUrl(searchQuery || 'oversized shirt')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Shop {brand.name}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Compare Bottom Sheet */}
      {showCompareDrawer && compareEntries.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-compare-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EFEFEB] pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#6E6E68]">
                  Side-by-Side Comparison
                </p>
                <h3 id="item-compare-title" className="text-base font-bold text-[#141413]">
                  Incremental Est. Total: {formatMoney(compareTotalInr, currency)} (Cap:{' '}
                  {formatMoney(budgetCapInr, currency)})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareDrawer(false)}
                aria-label="Close item comparison"
                className="p-2 rounded-full bg-[#F7F7F5] text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {compareEntries.map(({ item, unlockCount }) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-[#E2E2DC] bg-[#F7F7F5]/60 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-[#C9C9C0]"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span className="text-[11px] font-semibold text-[#6E6E68]">
                      {SLOT_LABELS[item.slot]}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#141413]">{item.name}</p>
                  <p className="text-xs text-[#52524E]">{item.fabric}</p>
                  <p className="text-xs text-[#1E5631] font-medium">
                    Unlocks {unlockCount} look{unlockCount > 1 ? 's' : ''}
                  </p>
                  <p className="text-sm font-bold text-[#8A5A00] font-mono tabular-nums pt-1">
                    Est. {formatMoney(item.estimatedPriceInr, currency)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
