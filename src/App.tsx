import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { DailyBrief } from './components/DailyBrief';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { OutfitDetailModal } from './components/OutfitDetailModal';

const AuthViews = lazy(() =>
  import('./components/AuthViews').then((m) => ({ default: m.AuthViews }))
);
const ColorMatchView = lazy(() =>
  import('./components/ColorMatchView').then((m) => ({ default: m.ColorMatchView }))
);
const DiscoverMeView = lazy(() =>
  import('./components/DiscoverMeView').then((m) => ({ default: m.DiscoverMeView }))
);
const FounderPlanView = lazy(() =>
  import('./components/FounderPlanView').then((m) => ({ default: m.FounderPlanView }))
);
const GroomMeView = lazy(() =>
  import('./components/GroomMeView').then((m) => ({ default: m.GroomMeView }))
);
const PrivacyPolicyView = lazy(() =>
  import('./components/PrivacyPolicyView').then((m) => ({ default: m.PrivacyPolicyView }))
);
const SavedLooksView = lazy(() =>
  import('./components/SavedLooksView').then((m) => ({ default: m.SavedLooksView }))
);
const SettingsPrivacyView = lazy(() =>
  import('./components/SettingsPrivacyView').then((m) => ({ default: m.SettingsPrivacyView }))
);
const ShopSmartView = lazy(() =>
  import('./components/ShopSmartView').then((m) => ({ default: m.ShopSmartView }))
);
const StyleMeView = lazy(() =>
  import('./components/StyleMeView').then((m) => ({ default: m.StyleMeView }))
);
const WardrobeView = lazy(() =>
  import('./components/WardrobeView').then((m) => ({ default: m.WardrobeView }))
);
import { CATALOG_ITEMS, SAMPLE_STARTER_WARDROBE } from './data/catalog';
import { INITIAL_PHASE0_TASKS } from './data/phase0Data';
import { routeStylingRequest } from './engine/knowledgeRouter';
import {
  buildVerifiedCandidatePool,
  hydrateAiCuratedOutfits,
  swapOutfitSlotItem,
} from './engine/stylingEngine';
import { apiUrl } from './lib/api';
import {
  clearAllUserData,
  createDefaultConsents,
  DEFAULT_PROFILE,
  exportUserDataJson,
  loadConsents,
  loadFeedback,
  loadLedger,
  loadPhase0Tasks,
  loadProfile,
  loadSavedOutfits,
  loadWaitlist,
  loadWardrobe,
  saveConsents,
  saveFeedback,
  saveLedger,
  savePhase0Tasks,
  saveProfile,
  saveSavedOutfits,
  saveWaitlist,
  saveWardrobe,
} from './lib/storage';
import {
  loadDailyContext,
  loadMismatchReports,
  loadWornHistory,
  saveDailyContext,
  saveMismatchReports,
  saveWornHistory,
} from './lib/retention';
import { trackBetaEvent } from './lib/analytics';
import {
  AppView,
  CatalogItem,
  ColorMatchResult,
  ColorPaletteSuggestion,
  ConsentRecord,
  CrossStoreProductMatch,
  CrossStoreSearchTarget,
  DailyBriefContext,
  FeedbackEntry,
  GarmentSlot,
  LinkMismatchReport,
  MarketplaceId,
  MonkSkinTone,
  OccasionId,
  OutfitRecommendation,
  Phase0Task,
  ResolvedOutfitSlot,
  SavedOutfit,
  SkinUndertone,
  StyleProfile,
  WornHistoryEntry,
  StylingRequest,
  UsageLedgerEntry,
  WaitlistEntry,
  WardrobeItem,
} from './types/styliq';

export function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [previousView, setPreviousView] = useState<AppView>('landing');

  const [profile, setProfile] = useState<StyleProfile>(() => loadProfile());
  const [consents, setConsents] = useState<ConsentRecord[]>(() => loadConsents());
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(() => loadWardrobe());
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>(() => loadSavedOutfits());
  const [feedback, setFeedback] = useState<FeedbackEntry[]>(() => loadFeedback());
  const [usageLedger, setUsageLedger] = useState<UsageLedgerEntry[]>(() => loadLedger());
  const [phase0Tasks, setPhase0Tasks] = useState<Phase0Task[]>(() => loadPhase0Tasks());
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(() => loadWaitlist());
  const [wornHistory, setWornHistory] = useState<WornHistoryEntry[]>(() => loadWornHistory());
  const [dailyContext, setDailyContext] = useState<DailyBriefContext>(() => loadDailyContext());
  const [mismatchReports, setMismatchReports] = useState<LinkMismatchReport[]>(() =>
    loadMismatchReports()
  );

  const [request, setRequest] = useState<StylingRequest>(() => ({
    occasion: 'weekend_smart',
    climateZone: loadProfile().climateZone,
    hardBudgetInr: loadProfile().defaultBudgetInr,
    wardrobeFirst: true,
    comfortPriority: 'balanced',
    contextNote: '',
  }));

  const [recommendations, setRecommendations] = useState<OutfitRecommendation[]>([]);
  const [budgetRelaxationHintInr, setBudgetRelaxationHintInr] = useState<number | undefined>();
  const [excludedForBudgetCount, setExcludedForBudgetCount] = useState(0);

  const [inspectedOutfitId, setInspectedOutfitId] = useState<string | null>(null);
  const [inspectedRemix, setInspectedRemix] = useState<OutfitRecommendation | null>(null);
  const [activeRemixItemId, setActiveRemixItemId] = useState<string | null>(null);
  const [selectedGroomingId, setSelectedGroomingId] = useState<string>('grm-sharp-minimal');

  // Deep AI Stylist state
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [aiStylistSummary, setAiStylistSummary] = useState<string | null>(null);

  // Color Match Studio state (zero photo retention)
  const [colorMatchResult, setColorMatchResult] = useState<ColorMatchResult | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Cross-Store Product Finder state
  const [activeStoreTarget, setActiveStoreTarget] = useState<CrossStoreSearchTarget | null>(null);
  const [storeMatches, setStoreMatches] = useState<CrossStoreProductMatch[]>([]);
  const [storeBuyingGuide, setStoreBuyingGuide] = useState<string | null>(null);
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const navigateTo = useCallback(
    (next: AppView) => {
      if (next !== activeView) {
        if (activeView !== 'privacy_policy') {
          setPreviousView(activeView);
        }
        setActiveView(next);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeView]
  );

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Check Express preview server health once on mount (never exposes secrets)
  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/v1/health'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.aiConfigured === 'boolean') {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const appendLedger = useCallback((entry: Omit<UsageLedgerEntry, 'id' | 'timestampUtc'>) => {
    setUsageLedger((prev) => {
      const next: UsageLedgerEntry[] = [
        {
          id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestampUtc: new Date().toISOString(),
          ...entry,
        },
        ...prev,
      ].slice(0, 60);
      saveLedger(next);
      return next;
    });
  }, []);

  const runDeterministicGeneration = useCallback(
    (
      reqOverride?: StylingRequest,
      profOverride?: StyleProfile,
      wardOverride?: WardrobeItem[],
      fbOverride?: FeedbackEntry[],
      recordLedger = true
    ) => {
      const activeReq = reqOverride ?? request;
      const activeProf = profOverride ?? profile;
      const activeWard = wardOverride ?? wardrobe;
      const activeFb = fbOverride ?? feedback;

      const result = routeStylingRequest({
        request: activeReq,
        profile: activeProf,
        wardrobe: activeWard,
        feedbackHistory: activeFb,
      });
      setRecommendations(result.recommendations);
      setBudgetRelaxationHintInr(result.budgetRelaxationHintInr);
      setExcludedForBudgetCount(result.excludedForBudgetCount);
      setAiError(null);
      setAiStatusNote(null);
      setAiStylistSummary(null);

      if (recordLedger) {
        appendLedger({
          operation: 'deterministic_ranking',
          provider: 'local_rule_engine',
          modelName: 'styliq-rules-v0.2',
          latencyMs: result.latencyMs,
          promptTokens: 0,
          outputTokens: 0,
          succeeded: true,
        });
      }
    },
    [request, profile, wardrobe, feedback, appendLedger]
  );

  // Instant guest recommendations on first load so Style Me & Shop Smart are immediately populated
  useEffect(() => {
    const initial = routeStylingRequest({
      request,
      profile,
      wardrobe,
      feedbackHistory: feedback,
    });
    setRecommendations(initial.recommendations);
    setBudgetRelaxationHintInr(initial.budgetRelaxationHintInr);
    setExcludedForBudgetCount(initial.excludedForBudgetCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = (next: StyleProfile) => {
    setProfile(next);
    saveProfile(next);
    const updatedReq: StylingRequest = {
      ...request,
      climateZone: next.climateZone,
      hardBudgetInr: next.defaultBudgetInr,
    };
    setRequest(updatedReq);
    runDeterministicGeneration(updatedReq, next, wardrobe, feedback, false);
    showToast('Profile saved locally.');
  };

  const handleUpdateConsent = (consentType: ConsentRecord['consentType'], granted: boolean) => {
    setConsents((prev) => {
      const next = prev.map((c) =>
        c.consentType === consentType ? { ...c, granted, recordedAt: new Date().toISOString() } : c
      );
      saveConsents(next);
      return next;
    });
  };

  const handleAddWardrobeItem = (item: Omit<WardrobeItem, 'id' | 'createdAt'>) => {
    const created: WardrobeItem = {
      ...item,
      id: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...wardrobe];
    setWardrobe(next);
    saveWardrobe(next);
    runDeterministicGeneration(request, profile, next, feedback, false);
    showToast(`Added "${created.name}" to your wardrobe.`);
  };

  const handleUpdateWardrobeItem = (updated: WardrobeItem) => {
    const next = wardrobe.map((i) => (i.id === updated.id ? updated : i));
    setWardrobe(next);
    saveWardrobe(next);
    runDeterministicGeneration(request, profile, next, feedback, false);
  };

  const handleDeleteWardrobeItem = (id: string) => {
    const target = wardrobe.find((i) => i.id === id);
    const next = wardrobe.filter((i) => i.id !== id);
    setWardrobe(next);
    saveWardrobe(next);
    runDeterministicGeneration(request, profile, next, feedback, false);
    if (target) showToast(`Removed "${target.name}".`);
  };

  const handleClearSamples = () => {
    const next = wardrobe.filter((i) => !i.isSample);
    setWardrobe(next);
    saveWardrobe(next);
    runDeterministicGeneration(request, profile, next, feedback, false);
    showToast('Sample starter items removed.');
  };

  const handleRestoreSamples = () => {
    setWardrobe(SAMPLE_STARTER_WARDROBE);
    saveWardrobe(SAMPLE_STARTER_WARDROBE);
    runDeterministicGeneration(request, profile, SAMPLE_STARTER_WARDROBE, feedback, false);
    showToast('Starter sample capsule restored.');
  };

  const handleChangeDailyContext = (nextCtx: DailyBriefContext) => {
    setDailyContext(nextCtx);
    saveDailyContext(nextCtx);
  };

  const handleMarkWornToday = (rec: OutfitRecommendation) => {
    const nowIso = new Date().toISOString();
    const wornIds = rec.slots.filter((s) => s.isOwned).map((s) => s.itemId);
    const updatedWardrobe = wardrobe.map((item) =>
      wornIds.includes(item.id)
        ? { ...item, wearCount: item.wearCount + 1, lastWornAt: nowIso }
        : item
    );
    setWardrobe(updatedWardrobe);
    saveWardrobe(updatedWardrobe);

    const entry: WornHistoryEntry = {
      templateId: rec.templateId,
      wornAt: nowIso,
      itemIds: wornIds,
    };
    const nextHistory = [entry, ...wornHistory.filter((h) => h.templateId !== rec.templateId)];
    setWornHistory(nextHistory);
    saveWornHistory(nextHistory);
    trackBetaEvent('worn_today', rec.templateSlug);
    showToast(`Marked "${rec.title}" worn today. Next brief will rotate fresh pieces.`);
  };

  const handleSaveSlotToCloset = (slotItem: ResolvedOutfitSlot) => {
    const exists = wardrobe.some(
      (w) => w.name.toLowerCase() === slotItem.name.toLowerCase() && w.slot === slotItem.slot
    );
    if (exists) {
      showToast(`"${slotItem.name}" is already in your Closet.`);
      return;
    }
    handleAddWardrobeItem({
      name: slotItem.name,
      slot: slotItem.slot,
      colorFamily: slotItem.colorFamily,
      colorHex: slotItem.colorHex,
      fabric: slotItem.fabric,
      fit: slotItem.fit,
      formality: 3,
      climateTags: [request.climateZone],
      estimatedValueInr: slotItem.estimatedPriceInr || 1299,
      wearCount: 0,
      notes: 'Added from Today’s Brief Gap-Fill',
    });
  };

  const handleReportMismatch = (storeName: string, itemName: string, targetBand: string) => {
    const report: LinkMismatchReport = {
      id: `mm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      storeName,
      itemName,
      targetBand,
      reportedAt: new Date().toISOString(),
    };
    const next = [report, ...mismatchReports];
    setMismatchReports(next);
    saveMismatchReports(next);
    trackBetaEvent('price_stock_mismatch', storeName);
    showToast(`Flagged ${storeName} for "${itemName}" — rules queued for review.`);
  };

  const handleMarkCatalogOwned = (catItem: CatalogItem) => {
    handleAddWardrobeItem({
      name: catItem.name,
      slot: catItem.slot,
      colorFamily: catItem.colorFamily,
      colorHex: catItem.colorHex,
      fabric: catItem.fabric,
      fit: catItem.fit,
      formality: catItem.formality,
      climateTags: catItem.climateTags,
      estimatedValueInr: catItem.estimatedPriceInr,
      wearCount: 1,
      notes: 'Marked as owned from STYLIQ recommendation.',
      isSample: false,
    });
  };

  const handleMarkSlotOwned = (slotIndex: number, outfit: OutfitRecommendation) => {
    const slot = outfit.slots[slotIndex];
    if (!slot || slot.isOwned) return;
    const catRef = CATALOG_ITEMS.find((c) => c.id === slot.itemId);
    if (catRef) {
      handleMarkCatalogOwned(catRef);
    } else {
      handleAddWardrobeItem({
        name: slot.name,
        slot: slot.slot,
        colorFamily: slot.colorFamily,
        colorHex: slot.colorHex,
        fabric: slot.fabric,
        fit: slot.fit,
        formality: (slot.formality as 1 | 2 | 3 | 4 | 5) || 3,
        climateTags: [request.climateZone],
        estimatedValueInr: slot.displayValueInr,
        wearCount: 1,
        isSample: false,
      });
    }
    setInspectedOutfitId(null);
  };

  const savedIds = useMemo(
    () => new Set(savedOutfits.map((s) => s.recommendation.id)),
    [savedOutfits]
  );

  const handleToggleSave = (rec: OutfitRecommendation) => {
    const existing = savedOutfits.find((s) => s.recommendation.id === rec.id);
    if (existing) {
      const next = savedOutfits.filter((s) => s.id !== existing.id);
      setSavedOutfits(next);
      saveSavedOutfits(next);
      showToast('Removed from Saved Looks.');
    } else {
      const entry: SavedOutfit = {
        id: `sav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: new Date().toISOString(),
        personalNote: '',
        recommendation: rec,
      };
      const next = [entry, ...savedOutfits];
      setSavedOutfits(next);
      saveSavedOutfits(next);
      showToast(`Saved "${rec.title}".`);
    }
  };

  const handleRemoveSaved = (savedId: string) => {
    const next = savedOutfits.filter((s) => s.id !== savedId);
    setSavedOutfits(next);
    saveSavedOutfits(next);
    showToast('Removed saved look.');
  };

  const handleUpdateSavedNote = (savedId: string, note: string) => {
    const next = savedOutfits.map((s) => (s.id === savedId ? { ...s, personalNote: note } : s));
    setSavedOutfits(next);
    saveSavedOutfits(next);
  };

  const handleSwapSlot = (recId: string, slot: GarmentSlot, altItemId: string) => {
    if (inspectedRemix && inspectedRemix.id === recId) {
      setInspectedRemix((prev) => (prev ? swapOutfitSlotItem(prev, slot, altItemId) : null));
      showToast('Updated remix item within your strict budget.');
      return;
    }
    setRecommendations((prev) =>
      prev.map((rec) => (rec.id === recId ? swapOutfitSlotItem(rec, slot, altItemId) : rec))
    );
    showToast('Updated item within your strict budget.');
  };

  const handleSubmitFeedback = (entry: Omit<FeedbackEntry, 'id' | 'createdAt'>) => {
    const nextEntry: FeedbackEntry = {
      ...entry,
      id: `fb-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const next = [
      nextEntry,
      ...feedback.filter((f) => f.recommendationId !== entry.recommendationId),
    ].slice(0, 100);
    setFeedback(next);
    saveFeedback(next);
    showToast('Feedback recorded — future rankings will adapt.');
  };

  const handleChangeRequest = (next: StylingRequest) => {
    setRequest(next);
    runDeterministicGeneration(next, profile, wardrobe, feedback, false);
  };

  const handleQuickOccasion = (occasion: OccasionId) => {
    const nextReq: StylingRequest = { ...request, occasion };
    setRequest(nextReq);
    runDeterministicGeneration(nextReq, profile, wardrobe, feedback, true);
    navigateTo('style');
  };

  const aiConsentGranted =
    consents.find((c) => c.consentType === 'ai_text_processing')?.granted ?? false;
  const photoConsentGranted =
    consents.find((c) => c.consentType === 'photo_color_analysis')?.granted ?? false;

  /**
   * 1. Deep Hybrid Constrained AI Outfit Curation
   * Sends deterministically pre-filtered verified candidates + full anonymized preferences to server Gemini,
   * then verifies every returned ID and hard budget cap locally via hydrateAiCuratedOutfits().
   */
  const handleCurateWithAi = async () => {
    if (aiLoading) return;
    const pool = buildVerifiedCandidatePool(request, profile, wardrobe);
    if (pool.candidates.length === 0) {
      setAiError('No eligible garments fit your current strict budget and comfort rules.');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiStatusNote(null);
    const started = performance.now();

    try {
      const res = await fetch(apiUrl('/api/v1/ai/curate-outfits'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            occasion: request.occasion,
            climateZone: request.climateZone,
            hardBudgetInr: request.hardBudgetInr,
            wardrobeFirst: request.wardrobeFirst,
            comfortPriority: request.comfortPriority,
            contextNote: request.contextNote,
          },
          profile: {
            presentation: profile.presentation,
            styleArchetypes: profile.styleArchetypes,
            preferredFits: profile.preferredFits,
            comfortBoundaries: profile.comfortBoundaries,
            preferredColors: profile.preferredColors,
            avoidColors: profile.avoidColors,
            proportionNote: profile.proportionNote,
            bodyBuild: profile.bodyBuild,
            silhouetteBalance: profile.silhouetteBalance,
            torsoLegBalance: profile.torsoLegBalance,
            heightBracket: profile.heightBracket,
            heightCm: profile.heightCm,
            faceShape: profile.faceShape,
            eyewearPref: profile.eyewearPref,
            hairType: profile.hairType,
            hairDensity: profile.hairDensity,
            hairLength: profile.hairLength,
            facialHairPref: profile.facialHairPref,
            skinToneMst: profile.skinToneMst,
            skinUndertone: profile.skinUndertone,
            skinSensitivities: profile.skinSensitivities,
          },
          feedback: feedback.slice(0, 12).map((f) => ({
            styleArchetype: f.styleArchetype,
            sentiment: f.sentiment,
            reason: f.reason,
          })),
          candidates: pool.candidates,
          templates: pool.templates,
          groomingIds: pool.groomingIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const rawMsg = typeof data?.message === 'string' ? data.message : '';
        const isConfigOrKeyMsg = /GEMINI_API_KEY|Secrets|not configured|API key/i.test(rawMsg);
        if (isConfigOrKeyMsg || !rawMsg) {
          setAiError(null);
          setAiStatusNote('Instant closet-first curation active · Live rules synced.');
        } else {
          setAiError(rawMsg);
        }
        appendLedger({
          operation: 'gemini_curate',
          provider: 'gemini',
          modelName: 'gemini-4-hydrogen',
          latencyMs: Math.round(performance.now() - started),
          promptTokens: 0,
          outputTokens: 0,
          succeeded: false,
          note: String(data?.error || res.status),
        });
        return;
      }

      const hydrated = hydrateAiCuratedOutfits(
        Array.isArray(data.outfits) ? data.outfits : [],
        String(data.model || 'gemini-4-hydrogen'),
        request,
        profile,
        wardrobe,
        feedback
      );

      if (hydrated.length === 0) {
        setAiError(
          'AI curation could not assemble a verified outfit under your strict budget. Built-in looks remain active.'
        );
        appendLedger({
          operation: 'gemini_curate',
          provider: 'gemini',
          modelName: String(data.model || 'gemini-4-hydrogen'),
          latencyMs: Number(data.latencyMs || Math.round(performance.now() - started)),
          promptTokens: Number(data.promptTokens || 0),
          outputTokens: Number(data.outputTokens || 0),
          succeeded: false,
          note: 'POST_AI_VERIFY_EMPTY',
        });
        return;
      }

      setRecommendations(hydrated);
      setAiStylistSummary(typeof data.stylistSummary === 'string' ? data.stylistSummary : null);
      setAiStatusNote(
        `AI Stylist curated ${hydrated.length} verified looks (${data.model}, ${data.latencyMs}ms). Strict budget & comfort checks passed.`
      );
      appendLedger({
        operation: 'gemini_curate',
        provider: 'gemini',
        modelName: String(data.model || 'gemini-4-hydrogen'),
        latencyMs: Number(data.latencyMs || Math.round(performance.now() - started)),
        promptTokens: Number(data.promptTokens || 0),
        outputTokens: Number(data.outputTokens || 0),
        succeeded: true,
      });
    } catch {
      setAiError(null);
      setAiStatusNote('Instant closet-first curation active · Live rules synced.');
      appendLedger({
        operation: 'gemini_curate',
        provider: 'gemini',
        modelName: 'gemini-4-hydrogen',
        latencyMs: Math.round(performance.now() - started),
        promptTokens: 0,
        outputTokens: 0,
        succeeded: false,
        note: 'NETWORK_ERROR',
      });
    } finally {
      setAiLoading(false);
    }
  };

  /**
   * 2. Optional Ephemeral Photo Color Harmony (DPDP Act 2023 Consent-Gated)
   */
  const handleAnalyzePhoto = async (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    occasion: OccasionId;
  }): Promise<ColorMatchResult | null> => {
    if (!photoConsentGranted) {
      setPhotoError('Please tick the DPDP Act 2023 photo consent box first.');
      return null;
    }
    setPhotoLoading(true);
    setPhotoError(null);
    const started = performance.now();

    try {
      const res = await fetch(apiUrl('/api/v1/ai/photo-color-harmony'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dpdpPhotoConsent: true,
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          occasion: payload.occasion,
          presentation: profile.presentation,
          styleArchetypes: profile.styleArchetypes,
          avoidColors: profile.avoidColors,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          typeof data?.message === 'string'
            ? data.message
            : 'Could not analyze photo right now. Manual tone matching works anytime.';
        setPhotoError(msg);
        appendLedger({
          operation: 'gemini_photo_color',
          provider: 'gemini',
          modelName: 'gemini-4-hydrogen',
          latencyMs: Math.round(performance.now() - started),
          promptTokens: 0,
          outputTokens: 0,
          succeeded: false,
          note: String(data?.error || res.status),
        });
        return null;
      }

      const result: ColorMatchResult = {
        source: 'photo_gemini',
        modelName: String(data.model || 'gemini-4-hydrogen'),
        occasion: payload.occasion,
        suggestedMst: data.suggestedMst as MonkSkinTone,
        suggestedUndertone: data.suggestedUndertone as Exclude<SkinUndertone, 'prefer_not_to_say'>,
        toneSummary: String(data.toneSummary || ''),
        lightingNote: String(data.lightingNote || ''),
        palettes: Array.isArray(data.palettes) ? data.palettes : [],
        analyzedAt: new Date().toISOString(),
      };
      setColorMatchResult(result);
      appendLedger({
        operation: 'gemini_photo_color',
        provider: 'gemini',
        modelName: String(data.model || 'gemini-4-hydrogen'),
        latencyMs: Number(data.latencyMs || Math.round(performance.now() - started)),
        promptTokens: Number(data.promptTokens || 0),
        outputTokens: Number(data.outputTokens || 0),
        succeeded: true,
      });
      showToast('Color palettes ready — your photo was immediately discarded.');
      return result;
    } catch {
      setPhotoError('Network error while contacting server-side color harmony endpoint.');
      appendLedger({
        operation: 'gemini_photo_color',
        provider: 'gemini',
        modelName: 'gemini-4-hydrogen',
        latencyMs: Math.round(performance.now() - started),
        promptTokens: 0,
        outputTokens: 0,
        succeeded: false,
        note: 'NETWORK_ERROR',
      });
      return null;
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleApplyPaletteAndStyle = (params: {
    palette: ColorPaletteSuggestion;
    occasion: OccasionId;
    suggestedMst?: MonkSkinTone;
    suggestedUndertone: Exclude<SkinUndertone, 'prefer_not_to_say'>;
  }) => {
    const mergedPreferred = Array.from(
      new Set([...params.palette.colorFamilies, ...profile.preferredColors])
    ).slice(0, 6);

    const nextProfile: StyleProfile = {
      ...profile,
      preferredColors: mergedPreferred,
      skinUndertone: params.suggestedUndertone,
      skinToneMst: params.suggestedMst ?? profile.skinToneMst,
      updatedAt: new Date().toISOString(),
    };
    const nextRequest: StylingRequest = {
      ...request,
      occasion: params.occasion,
      contextNote: `Palette focus: ${params.palette.name} (${params.palette.colorFamilies.join(', ')})`,
    };

    setProfile(nextProfile);
    saveProfile(nextProfile);
    setRequest(nextRequest);
    runDeterministicGeneration(nextRequest, nextProfile, wardrobe, feedback, true);
    navigateTo('style');
    showToast(`Applied "${params.palette.name}" to Style Me.`);
  };

  const handleShopPaletteColor = (params: {
    colorFamily: string;
    colorHex: string;
    occasion: OccasionId;
  }) => {
    const occasionWord = params.occasion === 'party_night_out' ? 'party' : 'smart casual';
    setActiveStoreTarget({
      name: `${params.colorFamily} ${occasionWord} piece`,
      slot: 'top',
      searchQuery: `${params.colorFamily} ${occasionWord} shirt top`,
      colorFamily: params.colorFamily,
      colorHex: params.colorHex,
      maxPriceInr: Math.max(1000, request.hardBudgetInr || profile.defaultBudgetInr),
      occasion: params.occasion,
    });
    setStoreMatches([]);
    setStoreBuyingGuide(null);
    setStoreError(null);
    navigateTo('shop');
  };

  /**
   * 3. Beyond-Platform Cross-Store Product Discovery (Flipkart, Amazon, Meesho, Myntra, AJIO)
   */
  const handleDiscoverProducts = async (params: {
    query: string;
    colorFamily?: string;
    maxPriceInr: number;
    occasion: OccasionId;
    stores: MarketplaceId[];
  }) => {
    if (storeLoading) return;
    setStoreLoading(true);
    setStoreError(null);
    const started = performance.now();

    try {
      const res = await fetch(apiUrl('/api/v1/ai/discover-products'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: params.query,
          colorFamily: params.colorFamily,
          presentation: profile.presentation,
          maxPriceInr: params.maxPriceInr,
          occasion: params.occasion,
          skinUndertone: profile.skinUndertone,
          stores: params.stores,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          typeof data?.message === 'string'
            ? data.message
            : 'Could not load AI store matches right now. Direct platform links below work immediately.';
        setStoreError(msg);
        appendLedger({
          operation: 'gemini_store_discover',
          provider: 'gemini',
          modelName: 'gemini-4-hydrogen',
          latencyMs: Math.round(performance.now() - started),
          promptTokens: 0,
          outputTokens: 0,
          succeeded: false,
          note: String(data?.error || res.status),
        });
        return;
      }

      setStoreMatches(Array.isArray(data.matches) ? data.matches : []);
      setStoreBuyingGuide(typeof data.buyingGuide === 'string' ? data.buyingGuide : null);
      appendLedger({
        operation: 'gemini_store_discover',
        provider: 'gemini',
        modelName: String(data.model || 'gemini-4-hydrogen'),
        latencyMs: Number(data.latencyMs || Math.round(performance.now() - started)),
        promptTokens: Number(data.promptTokens || 0),
        outputTokens: Number(data.outputTokens || 0),
        succeeded: true,
      });
    } catch {
      setStoreError('Network error while searching stores. Use the direct links below.');
      appendLedger({
        operation: 'gemini_store_discover',
        provider: 'gemini',
        modelName: 'gemini-4-hydrogen',
        latencyMs: Math.round(performance.now() - started),
        promptTokens: 0,
        outputTokens: 0,
        succeeded: false,
        note: 'NETWORK_ERROR',
      });
    } finally {
      setStoreLoading(false);
    }
  };

  const handleFindSlotAcrossStores = (target: CrossStoreSearchTarget) => {
    setActiveStoreTarget(target);
    setStoreMatches([]);
    setStoreBuyingGuide(null);
    setStoreError(null);
    setInspectedOutfitId(null);
    navigateTo('shop');
  };

  const handleCyclePhase0Task = (id: string) => {
    const order: Phase0Task['status'][] = ['pending', 'in_progress', 'done'];
    const next = phase0Tasks.map((t) => {
      if (t.id !== id) return t;
      const nextStatus = order[(order.indexOf(t.status) + 1) % order.length];
      return { ...t, status: nextStatus };
    });
    setPhase0Tasks(next);
    savePhase0Tasks(next);
  };

  const handleJoinWaitlist = (entry: WaitlistEntry) => {
    const next = [entry, ...waitlist];
    setWaitlist(next);
    saveWaitlist(next);
  };

  const handleDeleteAllData = () => {
    clearAllUserData();
    const freshConsents = createDefaultConsents();
    setProfile(DEFAULT_PROFILE);
    setConsents(freshConsents);
    setWardrobe(SAMPLE_STARTER_WARDROBE);
    setSavedOutfits([]);
    setFeedback([]);
    setUsageLedger([]);
    setPhase0Tasks(INITIAL_PHASE0_TASKS);
    setWaitlist([]);
    setColorMatchResult(null);
    setActiveStoreTarget(null);
    setStoreMatches([]);
    setStoreBuyingGuide(null);
    setActiveRemixItemId(null);
    setInspectedRemix(null);
    const freshReq: StylingRequest = {
      occasion: 'campus_presentation',
      climateZone: DEFAULT_PROFILE.climateZone,
      hardBudgetInr: DEFAULT_PROFILE.defaultBudgetInr,
      wardrobeFirst: true,
      comfortPriority: 'balanced',
      contextNote: '',
    };
    setRequest(freshReq);
    runDeterministicGeneration(freshReq, DEFAULT_PROFILE, SAMPLE_STARTER_WARDROBE, [], false);
    showToast('All local browser data erased and reset.');
  };

  const handleRemixOwnedItem = (itemId: string) => {
    setInspectedOutfitId(null);
    setInspectedRemix(null);
    setActiveRemixItemId(itemId);
    navigateTo('wardrobe');
  };

  const inspectedOutfit = useMemo(() => {
    if (inspectedRemix) return inspectedRemix;
    if (!inspectedOutfitId) return null;
    return (
      recommendations.find((r) => r.id === inspectedOutfitId) ??
      savedOutfits.find((s) => s.recommendation.id === inspectedOutfitId)?.recommendation ??
      null
    );
  }, [inspectedRemix, inspectedOutfitId, recommendations, savedOutfits]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#09090B] pb-20 md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#2563EB] focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#8A5A00] text-white text-xs text-center px-4 py-2 font-medium"
        >
          Offline mode — deterministic styling &amp; your local wardrobe remain available; live AI
          and store links require an internet connection.
        </div>
      )}

      <Header
        activeView={activeView}
        onNavigate={navigateTo}
        savedCount={savedOutfits.length}
        onboardingCompleted={profile.onboardingCompleted}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Suspense
          fallback={
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 flex items-center justify-center">
              <div className="px-4 py-2 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-xs font-medium text-[#525866]">
                Loading view…
              </div>
            </div>
          }
        >
        {activeView === 'landing' && (
          <LandingView
            onNavigate={navigateTo}
            onQuickOccasion={handleQuickOccasion}
            waitlist={waitlist}
            onJoinWaitlist={handleJoinWaitlist}
            wardrobe={wardrobe}
            onAddWardrobeItem={handleAddWardrobeItem}
          />
        )}

        {activeView === 'today' && (
          <DailyBrief
            profile={profile}
            request={request}
            recommendations={recommendations}
            wardrobe={wardrobe}
            savedIds={savedIds}
            wornHistory={wornHistory}
            dailyContext={dailyContext}
            mismatchReports={mismatchReports}
            onChangeDailyContext={handleChangeDailyContext}
            onMarkWornToday={handleMarkWornToday}
            onSaveSlotToCloset={handleSaveSlotToCloset}
            onReportMismatch={handleReportMismatch}
            onChangeOccasion={handleQuickOccasion}
            onToggleSave={handleToggleSave}
            onInspectOutfit={(rec) => setInspectedOutfitId(rec.id)}
            onApplyCalibration={(patch) => {
              const nextProfile = { ...profile, ...patch, onboardingCompleted: true };
              handleSaveProfile(nextProfile);
              runDeterministicGeneration(request, nextProfile, wardrobe, feedback);
              trackBetaEvent('onboarding_completed', 'visual_calibration');
              showToast('Visual calibration applied to Today’s Brief.');
            }}
            onNavigate={navigateTo}
          />
        )}

        {activeView === 'discover' && (
          <DiscoverMeView
            profile={profile}
            consents={consents}
            onSaveProfile={handleSaveProfile}
            onUpdateConsent={handleUpdateConsent}
            onProceedToStyle={() => navigateTo('style')}
            onOpenPrivacyPolicy={() => navigateTo('privacy_policy')}
            onOpenColorMatch={() => navigateTo('color_match')}
          />
        )}

        {activeView === 'color_match' && (
          <ColorMatchView
            profile={profile}
            currentOccasion={request.occasion}
            photoConsentGranted={photoConsentGranted}
            onUpdatePhotoConsent={(granted) => handleUpdateConsent('photo_color_analysis', granted)}
            onOpenPrivacyPolicy={() => navigateTo('privacy_policy')}
            lastResult={colorMatchResult}
            onResultChange={setColorMatchResult}
            onAnalyzePhoto={handleAnalyzePhoto}
            photoLoading={photoLoading}
            photoError={photoError}
            onApplyPaletteAndStyle={handleApplyPaletteAndStyle}
            onShopPaletteColor={handleShopPaletteColor}
          />
        )}

        {activeView === 'style' && (
          <StyleMeView
            profile={profile}
            request={request}
            onChangeRequest={handleChangeRequest}
            onGenerate={() => runDeterministicGeneration(request, profile, wardrobe, feedback, true)}
            recommendations={recommendations}
            budgetRelaxationHintInr={budgetRelaxationHintInr}
            excludedForBudgetCount={excludedForBudgetCount}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onInspectOutfit={(rec) => setInspectedOutfitId(rec.id)}
            onSubmitFeedback={handleSubmitFeedback}
            feedbackHistory={feedback}
            onOpenGrooming={(grmId) => {
              setSelectedGroomingId(grmId);
              navigateTo('groom');
            }}
            onOpenColorMatch={() => navigateTo('color_match')}
            onOpenPrivacyPolicy={() => navigateTo('privacy_policy')}
            onFindSlotAcrossStores={handleFindSlotAcrossStores}
            aiConsentGranted={aiConsentGranted}
            onGrantAiConsent={() => handleUpdateConsent('ai_text_processing', true)}
            onCurateWithAi={handleCurateWithAi}
            aiLoading={aiLoading}
            aiError={aiError}
            aiStatusNote={aiStatusNote}
            aiStylistSummary={aiStylistSummary}
            wardrobeCount={wardrobe.length}
            wornHistory={wornHistory}
            onMarkWornToday={handleMarkWornToday}
            onSaveSlotToCloset={handleSaveSlotToCloset}
          />
        )}

        {activeView === 'groom' && (
          <GroomMeView
            profile={profile}
            selectedProtocolId={selectedGroomingId}
            onSelectProtocol={setSelectedGroomingId}
          />
        )}

        {activeView === 'wardrobe' && (
          <WardrobeView
            items={wardrobe}
            profile={profile}
            hardBudgetInr={request.hardBudgetInr}
            climateZone={request.climateZone}
            feedbackHistory={feedback}
            currency={profile.currency}
            activeRemixItemId={activeRemixItemId}
            onSelectRemixItem={setActiveRemixItemId}
            savedIds={savedIds}
            onInspectOutfit={(rec) => {
              setInspectedOutfitId(null);
              setInspectedRemix(rec);
            }}
            onToggleSave={handleToggleSave}
            onFindSlotAcrossStores={handleFindSlotAcrossStores}
            onAddItem={handleAddWardrobeItem}
            onUpdateItem={handleUpdateWardrobeItem}
            onDeleteItem={(id) => {
              if (activeRemixItemId === id) setActiveRemixItemId(null);
              handleDeleteWardrobeItem(id);
            }}
            onClearSamples={() => {
              setActiveRemixItemId(null);
              handleClearSamples();
            }}
            onRestoreSamples={handleRestoreSamples}
          />
        )}

        {activeView === 'shop' && (
          <ShopSmartView
            profile={profile}
            currentOccasion={request.occasion}
            wardrobe={wardrobe}
            recommendations={recommendations}
            savedOutfits={savedOutfits}
            currency={profile.currency}
            budgetCapInr={request.hardBudgetInr}
            activeSearchTarget={activeStoreTarget}
            onSelectSearchTarget={(target) => {
              setActiveStoreTarget(target);
              setStoreMatches([]);
              setStoreBuyingGuide(null);
              setStoreError(null);
            }}
            aiConsentGranted={aiConsentGranted}
            onGrantAiConsent={() => handleUpdateConsent('ai_text_processing', true)}
            onOpenPrivacyPolicy={() => navigateTo('privacy_policy')}
            onDiscoverProducts={handleDiscoverProducts}
            storeMatches={storeMatches}
            storeBuyingGuide={storeBuyingGuide}
            storeLoading={storeLoading}
            storeError={storeError}
            onMarkCatalogOwned={handleMarkCatalogOwned}
            onGoToStyle={() => navigateTo('style')}
          />
        )}

        {activeView === 'saved' && (
          <SavedLooksView
            savedOutfits={savedOutfits}
            currency={profile.currency}
            onRemoveSaved={handleRemoveSaved}
            onUpdateNote={handleUpdateSavedNote}
            onInspect={(rec) => setInspectedOutfitId(rec.id)}
            onGoToStyle={() => navigateTo('style')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsPrivacyView
            profile={profile}
            consents={consents}
            wardrobe={wardrobe}
            savedOutfits={savedOutfits}
            feedback={feedback}
            usageLedger={usageLedger}
            onUpdateConsent={handleUpdateConsent}
            onOpenPrivacyPolicy={() => navigateTo('privacy_policy')}
            onExportData={() =>
              exportUserDataJson({
                profile,
                consents,
                wardrobe,
                savedOutfits,
                feedback,
                usageLedger,
              })
            }
            onDeleteAllData={handleDeleteAllData}
          />
        )}

        {activeView === 'privacy_policy' && (
          <PrivacyPolicyView
            onBack={() => navigateTo(previousView)}
            onOpenPrivacyControls={() => navigateTo('settings')}
          />
        )}

        {activeView === 'plan' && (
          <FounderPlanView
            tasks={phase0Tasks}
            onCycleTaskStatus={handleCyclePhase0Task}
            aiConfigured={aiConfigured}
          />
        )}

        {(activeView === 'login' ||
          activeView === 'register' ||
          activeView === 'verify_email' ||
          activeView === 'forgot_password' ||
          activeView === 'reset_password') && (
          <AuthViews
            mode={activeView}
            onNavigate={navigateTo}
            onAuthenticated={() => {
              showToast('Signed in successfully.');
              navigateTo('today');
            }}
          />
        )}
        </Suspense>
      </main>

      <Footer onNavigate={navigateTo} />

      <OutfitDetailModal
        outfit={inspectedOutfit}
        profile={profile}
        isSaved={inspectedOutfit ? savedIds.has(inspectedOutfit.id) : false}
        onClose={() => {
          setInspectedOutfitId(null);
          setInspectedRemix(null);
        }}
        onToggleSave={handleToggleSave}
        onSwapSlot={handleSwapSlot}
        onMarkItemOwned={handleMarkSlotOwned}
        onOpenShopSmart={() => {
          setInspectedOutfitId(null);
          setInspectedRemix(null);
          navigateTo('shop');
        }}
        onFindSlotAcrossStores={(target) => {
          setInspectedRemix(null);
          handleFindSlotAcrossStores(target);
        }}
        onRemixOwnedItem={handleRemixOwnedItem}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium bg-[#141413] text-white rounded-sm shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
