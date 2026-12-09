import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CATALOG_ITEMS, OCCASION_OPTIONS } from '../data/catalog';
import { buildMultiStoreSearchLinks, MARKETPLACE_META } from '../lib/marketplaces';
import { formatMoney, SLOT_LABELS } from '../lib/storage';
import {
  CatalogItem,
  CrossStoreProductMatch,
  CrossStoreSearchTarget,
  CurrencyCode,
  MarketplaceId,
  OccasionId,
  OutfitRecommendation,
  SavedOutfit,
  StyleProfile,
  WardrobeItem,
} from '../types/styliq';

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

const STORE_FILTERS: Array<{ id: 'all' | Exclude<MarketplaceId, 'web'>; label: string }> = [
  { id: 'all', label: 'All stores' },
  { id: 'flipkart', label: 'Flipkart' },
  { id: 'amazon', label: 'Amazon' },
  { id: 'meesho', label: 'Meesho' },
  { id: 'myntra', label: 'Myntra' },
  { id: 'ajio', label: 'AJIO' },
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

  // Sync finder inputs whenever user arrives from Style Me, Outfit Detail, or Color Match
  useEffect(() => {
    if (!activeSearchTarget) return;
    setSearchQuery(activeSearchTarget.searchQuery);
    setSearchColor(activeSearchTarget.colorFamily || '');
    setSearchMaxInr(Math.max(500, Math.min(12000, activeSearchTarget.maxPriceInr || 3500)));
  }, [activeSearchTarget]);

  // Aggregate missing (non-owned) items across active & saved recommendations ranked by reuse frequency
  const gapSummary = useMemo(() => {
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
      .filter((x) => x.item.estimatedPriceInr <= maxPriceFilter)
      .sort((a, b) => b.unlockCount - a.unlockCount || a.item.estimatedPriceInr - b.item.estimatedPriceInr);
  }, [recommendations, savedOutfits, maxPriceFilter]);

  const totalGapCost = useMemo(
    () => gapSummary.reduce((sum, g) => sum + g.item.estimatedPriceInr, 0),
    [gapSummary]
  );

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
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
      <header className="pb-6 border-b border-[#E2E2DC]">
        <p className="text-xs text-[#52524E] mb-2">
          Shop Smart · Beyond-Platform Cross-Store Finder
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#141413]">
          Only what’s missing—across real stores
        </h1>
        <p className="mt-2.5 text-sm text-[#52524E] max-w-[60ch]">
          Reuse your closet first. When you need a missing piece, search Flipkart, Amazon, Meesho,
          Myntra, and AJIO matched to your exact color palette and budget ceiling.
        </p>
      </header>

      {/* Honest pricing & affiliate disclosure */}
      <p className="mt-4 text-xs text-[#6E6E68]">
        Disclosure: In-app prices are estimates, never fabricated live quotes. Always verify live
        pricing and stock on the retailer’s site; future partner links will carry clear affiliate
        disclosures.
      </p>

      {/* Section 00: Cross-Store Product Finder */}
      <section
        id="cross-store-finder"
        className="mt-8 bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFEFEB]">
          <div>
            <h2 className="font-sans text-base font-semibold text-[#141413]">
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
            <span className="inline-flex items-center gap-2 text-xs text-[#52524E]">
              {activeSearchTarget.colorHex && (
                <span
                  className="w-3.5 h-3.5 rounded-xs border border-[#C9C9C0]"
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
                className="w-full h-11 pl-9 pr-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm text-[#141413]"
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
              className="w-full h-11 px-3 text-sm bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm text-[#141413]"
            />
          </div>

          <div className="md:col-span-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="store-max-budget" className="font-medium text-[#141413]">
                Store budget cap
              </label>
              <span className="font-mono text-[#141413] tabular-nums">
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
              className="w-full accent-[#1B3A4B] h-11"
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
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141413] text-white border-[#141413]'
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {storeLoading ? 'Searching live web stores…' : 'Find real listings with AI'}
            </span>
          </button>
        </div>

        {/* Unbundled DPDP AI Consent prompt when needed */}
        {showConsentPrompt && !aiConsentGranted && (
          <div className="p-4 bg-[#F7F7F5] border border-[#C9C9C0] rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#52524E]">
              <ShieldCheck className="w-4 h-4 text-[#1B3A4B] shrink-0 mt-0.5" />
              <p>
                Under India’s DPDP Act 2023, live AI product discovery sends only your garment query,
                color tone, and budget cap (never your name or photo).{' '}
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
                className="px-3.5 py-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer whitespace-nowrap"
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
          <p role="alert" className="text-xs text-[#8B2635]">
            {storeError}
          </p>
        )}

        {/* AI Web-Grounded Product Results */}
        {(storeBuyingGuide || filteredMatches.length > 0) && (
          <div className="pt-4 border-t border-[#EFEFEB] space-y-4">
            {storeBuyingGuide && (
              <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DC] rounded-sm text-xs text-[#141413] leading-relaxed">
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
                      className="group p-4 bg-[#F7F7F5]/70 hover:bg-[#F7F7F5] border border-[#E2E2DC] hover:border-[#1B3A4B] rounded-sm transition-colors flex flex-col justify-between gap-2"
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

        {/* Always-available budget-filtered direct links across Flipkart, Amazon, Meesho, Myntra, AJIO */}
        <div className="pt-4 border-t border-[#EFEFEB]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
            <p className="text-xs font-semibold text-[#141413]">
              Open budget-filtered search directly on major platforms
            </p>
            <p className="text-[11px] text-[#6E6E68]">
              Opens in a new tab · Live prices verified on retailer site
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {instantStoreLinks.map((store) => (
              <a
                key={store.id}
                href={store.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-3.5 bg-[#F7F7F5] hover:bg-[#FFFFFF] border border-[#E2E2DC] hover:border-[#1B3A4B] rounded-sm transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#141413] group-hover:text-[#1B3A4B]">
                    {store.name}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#6E6E68] group-hover:text-[#1B3A4B] shrink-0" />
                </div>
                <div>
                  <p className="text-[11px] text-[#52524E]">{store.regionTag}</p>
                  <p className="text-[11px] font-mono text-[#1E5631] mt-0.5 tabular-nums">
                    {store.budgetHint}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Step 1: Owned Items First */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-sans text-base font-semibold text-[#141413]">
            01. In your closet ({wardrobe.length})
          </h2>
          <span className="text-xs text-[#1E5631] font-mono tabular-nums">
            {formatMoney(0, currency)} spend
          </span>
        </div>

        {wardrobe.length === 0 ? (
          <p className="text-sm text-[#52524E] bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5">
            Add pieces you already own to avoid buying duplicates.
          </p>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wardrobe.map((item) => (
              <div key={item.id} className="flex items-start gap-3">
                <span
                  className="w-4 h-4 mt-1 shrink-0 border border-[#C9C9C0] rounded-xs"
                  style={{ backgroundColor: item.colorHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#141413] truncate">{item.name}</p>
                  <p className="text-xs text-[#6E6E68]">
                    {SLOT_LABELS[item.slot]} · {item.fabric}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 2: Prioritized Gaps Under Budget */}
      <section className="mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-sans text-base font-semibold text-[#141413]">
              02. Suggested additions ({gapSummary.length})
            </h2>
            {gapSummary.length > 0 && (
              <p className="text-xs text-[#52524E] mt-0.5 font-mono tabular-nums">
                Est. total: {formatMoney(totalGapCost, currency)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs">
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
              className="w-32 accent-[#1B3A4B]"
            />
            <span className="font-mono text-[#141413] tabular-nums w-16 text-right">
              {formatMoney(maxPriceFilter, currency)}
            </span>
          </div>
        </div>

        {gapSummary.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm p-10 text-center">
            <p className="font-display text-2xl text-[#141413]">All covered</p>
            <p className="text-sm text-[#52524E] mt-1">
              Your closet covers your current looks under this budget.
            </p>
            <button
              type="button"
              onClick={onGoToStyle}
              className="mt-5 px-4 py-2 text-xs font-semibold bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer"
            >
              Open Style Me
            </button>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E2E2DC] rounded-sm divide-y divide-[#EFEFEB]">
            {gapSummary.map(({ item, unlockCount, lookTitles }) => (
              <div
                key={item.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="w-6 h-6 mt-0.5 shrink-0 border border-[#C9C9C0] rounded-xs"
                    style={{ backgroundColor: item.colorHex }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-[#6E6E68]">
                      {SLOT_LABELS[item.slot]} · {item.colorFamily} · {item.fabric}
                    </p>
                    <h3 className="text-sm font-semibold text-[#141413] mt-0.5">{item.name}</h3>
                    <p className="text-xs text-[#52524E] mt-1">
                      Unlocks {unlockCount} look{unlockCount > 1 ? 's' : ''}:{' '}
                      {lookTitles.slice(0, 2).join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-2 shrink-0">
                  <p className="text-sm font-medium text-[#8A5A00] font-mono tabular-nums">
                    Est. {formatMoney(item.estimatedPriceInr, currency)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadGapIntoFinder(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#1B3A4B] text-[#1B3A4B] rounded-sm hover:bg-[#1B3A4B] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Find across stores</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySearch(item.id, item.searchQueryHint)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#C9C9C0] text-[#141413] rounded-sm hover:border-[#141413] cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1E5631]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy search</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkCatalogOwned(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1B3A4B] text-white rounded-sm hover:bg-[#132A36] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>I own this</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
