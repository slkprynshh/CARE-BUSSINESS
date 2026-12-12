import React, { Component, ErrorInfo, ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  CATALOG_ITEMS,
  GROOMING_PROTOCOLS,
  OCCASION_OPTIONS,
  SAMPLE_STARTER_WARDROBE,
} from '@shared/data/catalog';
import { BrandVibe, DESIGN_BRANDS } from '@shared/data/designBrands';
import {
  generatePieceRemixes,
  generateThreeOutfits,
  swapOutfitSlotItem,
} from '@shared/engine/stylingEngine';
import { getBetaFunnelSummary, trackBetaEvent } from '@shared/lib/analytics';
import { buildMultiStoreSearchLinks, normalizeSearchQuery } from '@shared/lib/marketplaces';
import {
  buildBackupArchetypeOptions,
  getRotationBadgeText,
  sortRecommendationsByRotation,
  STARTER_CAPSULE_PRESETS,
} from '@shared/lib/retention';
import { DEFAULT_PROFILE, formatMoney, SLOT_LABELS } from '@shared/lib/storage';
import {
  DailyBriefContext,
  FitPreference,
  GarmentSlot,
  LinkMismatchReport,
  OccasionId,
  OutfitRecommendation,
  PresentationStyle,
  ResolvedOutfitSlot,
  StyleProfile,
  WaitlistEntry,
  WardrobeItem,
  WornHistoryEntry,
} from '@shared/types/styliq';
import {
  ExportJsonModal,
  HowItWorksModal,
  OutfitDetailModal,
  ProUpgradeModal,
  SwatchDot,
  VisualCalibrationCard,
} from './src/components/MobileModals';
import { MobileAuthUser, NativeAuthPanel } from './src/components/NativeAuthPanel';
import { LG } from './src/theme';

type MobileTab = 'today' | 'shop' | 'closet' | 'account';
type MobileBrandFilter = BrandVibe | 'All' | 'Under ₹2,000';

const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');
const TOP_INSET = Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 28 : 44;

const OCCASION_MODES: Array<{ id: OccasionId; label: string }> = [
  { id: 'campus_presentation', label: 'Campus' },
  { id: 'casual_date', label: 'Date Night' },
  { id: 'tech_interview', label: 'Interview' },
  { id: 'party_night_out', label: 'Party' },
  { id: 'festive_sangeet', label: 'Festive' },
];

const VIBE_FILTERS: MobileBrandFilter[] = [
  'All',
  'Streetwear & Prints',
  'Smart Casual',
  'Global High-Street',
  'Under ₹2,000',
];

const CLOSET_SLOTS: Array<{ id: GarmentSlot | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'top', label: 'Tops' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'layer', label: 'Layers' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'accessory', label: 'Accessories' },
];

const MARKETPLACE_STYLES: Record<string, { bg: string; accent: string }> = {
  flipkart: { bg: '#EFF6FF', accent: '#2874F0' },
  amazon: { bg: '#FFFBEB', accent: '#B45309' },
  meesho: { bg: '#FDF2F8', accent: '#9D174D' },
  myntra: { bg: '#FFF1F2', accent: '#E11D48' },
  ajio: { bg: '#F1F5F9', accent: '#0F766E' },
};

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('STYLIQ Mobile ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={[styles.root, { paddingTop: TOP_INSET + 24, paddingHorizontal: 20 }]}>
          <Text style={styles.logo}>STYLIQ</Text>
          <Text style={[styles.title, { marginTop: 16 }]}>Something went wrong</Text>
          <Text style={[styles.copy, { marginTop: 8 }]}>{this.state.message}</Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={[styles.primaryBtn, { marginTop: 16 }]}
          >
            <Text style={styles.primaryBtnText}>Reload App</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

function StyliqMobileApp() {
  const [tab, setTab] = useState<MobileTab>('today');
  const [profile, setProfile] = useState<StyleProfile>(DEFAULT_PROFILE);
  const [occasionMode, setOccasionMode] = useState(false);
  const [occasion, setOccasion] = useState<OccasionId>('weekend_smart');
  const [budget, setBudget] = useState<number>(3500);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(SAMPLE_STARTER_WARDROBE);
  const [savedLooks, setSavedLooks] = useState<OutfitRecommendation[]>([]);
  const [wornHistory, setWornHistory] = useState<WornHistoryEntry[]>([]);
  const [dailyContext, setDailyContext] = useState<DailyBriefContext>({
    timeOfDay: 'daytime',
    weather: 'warm_humid',
  });
  const [selectedLookIdx, setSelectedLookIdx] = useState(0);
  const [slotOverrides, setSlotOverrides] = useState<Record<string, OutfitRecommendation>>({});
  const [backupIdx, setBackupIdx] = useState(0);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [inspectedLookId, setInspectedLookId] = useState<string | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'how' | 'privacy' | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [usefulnessReply, setUsefulnessReply] = useState<
    Record<string, 'useful' | 'needs_tweak' | 'not_for_me'>
  >({});
  const [mismatchReports, setMismatchReports] = useState<LinkMismatchReport[]>([]);

  // Shop Smart controls
  const [brandVibe, setBrandVibe] = useState<MobileBrandFilter>('All');
  const [comparedBrandIds, setComparedBrandIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shopSearch, setShopSearch] = useState('Relaxed cotton shirt');
  const [shopColor, setShopColor] = useState('');

  // Closet controls
  const [closetSlotFilter, setClosetSlotFilter] = useState<GarmentSlot | 'all'>('all');
  const [closetSearch, setClosetSearch] = useState('');
  const [newPieceName, setNewPieceName] = useState('');
  const [remixItemId, setRemixItemId] = useState<string | null>(null);

  // Account & Waitlist
  const [authUser, setAuthUser] = useState<MobileAuthUser | null>(null);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [waitEmail, setWaitEmail] = useState('');
  const [waitMsg, setWaitMsg] = useState('');
  const [apiStatus, setApiStatus] = useState<string>(
    API_BASE ? 'Connecting to STYLIQ API…' : 'Offline · 0-Token Deterministic Engine'
  );

  useEffect(() => {
    if (!API_BASE) return;
    fetch(`${API_BASE}/api/v1/health`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setApiStatus(
          data?.status === 'ok'
            ? 'Connected · 0-Token Engine Synced'
            : 'Deterministic Engine Active'
        );
      })
      .catch(() => setApiStatus('Deterministic Engine Active (Offline Ready)'));
  }, []);

  const openExternalUrl = (url: string, label?: string) => {
    if (label) trackBetaEvent('gap_fill_click', label);
    Linking.openURL(url).catch((err) => {
      console.warn('Could not open link:', err);
    });
  };

  const requestObj = useMemo(
    () => ({
      occasion,
      climateZone: (dailyContext.weather === 'warm_humid' ? 'hot_humid' : 'moderate') as
        | 'hot_humid'
        | 'moderate',
      hardBudgetInr: budget,
      wardrobeFirst: true,
      comfortPriority: (dailyContext.weather === 'warm_humid'
        ? 'maximum_breathability'
        : 'balanced') as 'maximum_breathability' | 'balanced',
      contextNote: '',
    }),
    [occasion, dailyContext.weather, budget]
  );

  // Exact shared deterministic styling engine
  const engineResult = useMemo(
    () => generateThreeOutfits(requestObj, profile, wardrobe, []),
    [requestObj, profile, wardrobe]
  );

  const rotatedLooks = useMemo(() => {
    const merged = engineResult.recommendations.map((r) => slotOverrides[r.templateId] ?? r);
    return sortRecommendationsByRotation(merged, wornHistory);
  }, [engineResult.recommendations, slotOverrides, wornHistory]);

  const safeIdx = selectedLookIdx < rotatedLooks.length ? selectedLookIdx : 0;
  const primaryLook = rotatedLooks[safeIdx] ?? rotatedLooks[0] ?? null;
  const inspectedLook = rotatedLooks.find((r) => r.id === inspectedLookId) ?? null;

  const gapLookIdx = useMemo(
    () => rotatedLooks.findIndex((r) => r.slots.some((s) => !s.isOwned)),
    [rotatedLooks]
  );

  const grooming =
    GROOMING_PROTOCOLS.find((g) => g.id === primaryLook?.groomingId) ?? GROOMING_PROTOCOLS[0];

  const upgradeSlot = useMemo(
    () => primaryLook?.slots.find((s) => !s.isOwned) ?? null,
    [primaryLook]
  );
  const gapCount = primaryLook ? primaryLook.slots.filter((s) => !s.isOwned).length : 0;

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
    const links = buildMultiStoreSearchLinks({
      query: activeUpgradeQuery,
      maxPriceInr: maxCap,
      presentation: profile.presentation,
      currency: profile.currency,
    });
    return [
      ...links.filter((l) => ['myntra', 'ajio', 'flipkart', 'amazon'].includes(l.id)),
      { id: 'snitch', name: 'Snitch', url: `https://www.snitch.co.in/search?q=${q}` },
      {
        id: 'bonkers',
        name: 'Bonkers Corner',
        url: `https://www.bonkerscorner.com/?s=${q}&post_type=product`,
      },
    ];
  }, [upgradeSlot, activeUpgradeQuery, profile.presentation, profile.currency]);

  const rotationBadge = useMemo(
    () =>
      primaryLook
        ? getRotationBadgeText(primaryLook.templateId, wornHistory)
        : { text: 'Fresh rotation · Ready today', wornToday: false },
    [primaryLook, wornHistory]
  );

  const handleSwapSlot = (lookId: string, slot: GarmentSlot, nextItemId: string) => {
    const target = rotatedLooks.find((r) => r.id === lookId);
    if (!target) return;
    const updated = swapOutfitSlotItem(target, slot, nextItemId);
    setSlotOverrides((prev) => ({ ...prev, [target.templateId]: updated }));
  };

  const handleMarkWornToday = (rec: OutfitRecommendation) => {
    const nowIso = new Date().toISOString();
    const wornIds = rec.slots.filter((s) => s.isOwned).map((s) => s.itemId);
    setWardrobe((prev) =>
      prev.map((w) =>
        wornIds.includes(w.id) ? { ...w, wearCount: w.wearCount + 1, lastWornAt: nowIso } : w
      )
    );
    setWornHistory((prev) => [
      { templateId: rec.templateId, wornAt: nowIso, itemIds: wornIds },
      ...prev.filter((h) => h.templateId !== rec.templateId),
    ]);
    trackBetaEvent('worn_today', rec.templateSlug);
  };

  const handleSaveSlotToCloset = (slotItem: {
    name: string;
    slot: GarmentSlot;
    colorFamily: string;
    colorHex: string;
    fabric: string;
    fit: FitPreference;
    estimatedPriceInr?: number;
  }) => {
    const exists = wardrobe.some(
      (w) => w.name.toLowerCase() === slotItem.name.toLowerCase() && w.slot === slotItem.slot
    );
    if (exists) return;
    const newItem: WardrobeItem = {
      id: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: slotItem.name,
      slot: slotItem.slot,
      colorFamily: slotItem.colorFamily,
      colorHex: slotItem.colorHex,
      fabric: slotItem.fabric,
      fit: slotItem.fit,
      formality: 3,
      climateTags: ['hot_humid', 'moderate'],
      estimatedValueInr: slotItem.estimatedPriceInr || 1299,
      wearCount: 0,
      createdAt: new Date().toISOString(),
    };
    setWardrobe((prev) => [newItem, ...prev]);
    setSlotOverrides({});
    setBackupIdx(0);
    trackBetaEvent('starter_preset_added', 'mobile_add_owned');
  };

  const handleAddPreset = (preset: (typeof STARTER_CAPSULE_PRESETS)[number]) => {
    const exists = wardrobe.some((w) => w.name.toLowerCase() === preset.item.name.toLowerCase());
    if (exists) return;
    setWardrobe((prev) => [
      {
        ...preset.item,
        id: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setSlotOverrides({});
    trackBetaEvent('starter_preset_added', preset.id);
  };

  const handleAddCustomPiece = () => {
    const clean = newPieceName.trim();
    if (!clean) return;
    setWardrobe((prev) => [
      {
        id: `wd-${Date.now()}`,
        name: clean,
        slot: 'top',
        colorFamily: 'Custom',
        colorHex: '#2563EB',
        fabric: 'Cotton',
        fit: 'relaxed',
        formality: 3,
        climateTags: ['hot_humid', 'moderate'],
        estimatedValueInr: 999,
        wearCount: 0,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setSlotOverrides({});
    setNewPieceName('');
  };

  const handleToggleSaveLook = (rec: OutfitRecommendation) => {
    setSavedLooks((prev) =>
      prev.some((s) => s.id === rec.id) ? prev.filter((s) => s.id !== rec.id) : [rec, ...prev]
    );
  };

  const handleReportMismatch = (storeName: string, itemName: string, band: string) => {
    setMismatchReports((prev) => [
      {
        id: `mm-${Date.now()}`,
        storeName,
        itemName,
        targetBand: band,
        reportedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    trackBetaEvent('price_stock_mismatch', storeName);
  };

  const shopMarketplaceLinks = useMemo(() => {
    const combined = `${shopColor.trim()} ${shopSearch.trim()}`.trim() || 'cotton overshirt';
    return buildMultiStoreSearchLinks({
      query: combined,
      maxPriceInr: budget,
      presentation: profile.presentation,
      currency: profile.currency,
    });
  }, [shopSearch, shopColor, budget, profile.presentation, profile.currency]);

  const gapCatalogPieces = useMemo(() => {
    const ownedSet = new Set(wardrobe.map((w) => w.name.toLowerCase()));
    return CATALOG_ITEMS.filter(
      (c) =>
        c.presentationTags.includes(profile.presentation) &&
        c.estimatedPriceInr <= budget &&
        !ownedSet.has(c.name.toLowerCase())
    ).slice(0, 6);
  }, [wardrobe, profile.presentation, budget]);

  const filteredBrands = useMemo(
    () =>
      brandVibe === 'All'
        ? DESIGN_BRANDS
        : brandVibe === 'Under ₹2,000'
        ? DESIGN_BRANDS.filter((b) => b.estPriceRangeInr[0] <= 1999)
        : DESIGN_BRANDS.filter((b) => b.vibes.includes(brandVibe)),
    [brandVibe]
  );

  const comparedBrands = useMemo(
    () => DESIGN_BRANDS.filter((b) => comparedBrandIds.includes(b.id)),
    [comparedBrandIds]
  );

  const filteredCloset = useMemo(() => {
    return wardrobe.filter((item) => {
      if (closetSlotFilter !== 'all' && item.slot !== closetSlotFilter) return false;
      if (
        closetSearch.trim() &&
        !item.name.toLowerCase().includes(closetSearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [wardrobe, closetSlotFilter, closetSearch]);

  const activeRemixAnchor = useMemo(
    () => (remixItemId ? wardrobe.find((w) => w.id === remixItemId) ?? null : null),
    [remixItemId, wardrobe]
  );

  const remixResult = useMemo(() => {
    if (!activeRemixAnchor) return null;
    return generatePieceRemixes({
      anchorItem: activeRemixAnchor,
      profile,
      wardrobe,
      hardBudgetInr: budget,
      climateZone: requestObj.climateZone,
      feedbackHistory: [],
    });
  }, [activeRemixAnchor, profile, wardrobe, budget, requestObj.climateZone]);

  const activeOccasionLabel =
    !occasionMode && occasion === 'weekend_smart'
      ? 'Everyday Casual'
      : OCCASION_OPTIONS.find((o) => o.id === occasion)?.label ?? 'Everyday Casual';

  const funnel = getBetaFunnelSummary();
  const hasSampleItems = wardrobe.some((i) => i.isSample);

  const handleJoinWaitlist = () => {
    const clean = waitEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      setWaitMsg('Please enter a valid email address.');
      return;
    }
    setWaitlist((prev) => [
      { email: clean, role: 'Mobile Beta', city: 'India', joinedAt: new Date().toISOString() },
      ...prev.filter((w) => w.email !== clean),
    ]);
    setWaitEmail('');
    setWaitMsg('Joined local beta waitlist preview.');
  };

  const handleDeleteAllLocalData = () => {
    setProfile(DEFAULT_PROFILE);
    setWardrobe(SAMPLE_STARTER_WARDROBE);
    setSavedLooks([]);
    setWornHistory([]);
    setMismatchReports([]);
    setSlotOverrides({});
    setAuthUser(null);
    setConfirmDeleteAll(false);
  };

  return (
    <View style={[styles.root, { paddingTop: TOP_INSET }]}>
      <StatusBar style="dark" />

      {/* Streamlined Luminous Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>STYLIQ</Text>
          <Text style={styles.trustSub}>18+ · Zero Body Scores · DPDP</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setInfoModal('how')} style={styles.infoPillBtn}>
            <Text style={styles.infoPillText}>? Guide</Text>
          </TouchableOpacity>
          <Text style={styles.badge}>≤ {formatMoney(budget, profile.currency)}</Text>
          <TouchableOpacity onPress={() => setTab('account')} style={styles.savedPillBtn}>
            <Text style={styles.savedPillText}>
              {authUser ? authUser.displayName || 'Account' : `Saved (${savedLooks.length})`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{apiStatus}</Text>
        </View>

        {/* ================= 1. TODAY'S BRIEF ================= */}
        {tab === 'today' && (
          <>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>
                    {occasionMode ? 'OCCASION MODE' : 'TODAY’S BRIEF · EVERYDAY CASUAL'}
                  </Text>
                  <Text style={styles.title}>{activeOccasionLabel}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    const next = !occasionMode;
                    setOccasionMode(next);
                    setOccasion(next ? 'campus_presentation' : 'weekend_smart');
                    setSelectedLookIdx(0);
                    setSlotOverrides({});
                    setBackupIdx(0);
                  }}
                  style={[styles.chip, occasionMode && styles.chipActive]}
                >
                  <Text style={[styles.chipText, occasionMode && styles.chipTextActive]}>
                    {occasionMode ? 'Everyday Default' : '+ Occasion Mode'}
                  </Text>
                </TouchableOpacity>
              </View>

              {occasionMode && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.hScroll}
                >
                  {OCCASION_MODES.map((m) => (
                    <TouchableOpacity
                      key={m.id}
                      onPress={() => {
                        setOccasion(m.id);
                        setSelectedLookIdx(0);
                        setSlotOverrides({});
                      }}
                      style={[styles.chip, occasion === m.id && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, occasion === m.id && styles.chipTextActive]}>
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {/* Context Pills + Inline Calibration Trigger */}
              <View style={styles.contextRow}>
                <TouchableOpacity
                  onPress={() =>
                    setDailyContext((c) => ({
                      ...c,
                      timeOfDay: c.timeOfDay === 'daytime' ? 'evening' : 'daytime',
                    }))
                  }
                  style={styles.contextPill}
                >
                  <Text style={styles.contextPillText}>
                    {dailyContext.timeOfDay === 'daytime' ? '☀ Daytime' : '☾ Evening'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    setDailyContext((c) => ({
                      ...c,
                      weather: c.weather === 'warm_humid' ? 'cool_indoor' : 'warm_humid',
                    }))
                  }
                  style={styles.contextPill}
                >
                  <Text style={styles.contextPillText}>
                    {dailyContext.weather === 'warm_humid' ? 'Warm & Humid' : 'Moderate'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setCalibrationOpen((v) => !v)}
                  style={[styles.contextPill, calibrationOpen && { borderColor: LG.sapphire }]}
                >
                  <Text style={[styles.contextPillText, { color: LG.sapphire }]}>
                    {calibrationOpen ? 'Close Calibration' : 'Calibrate Tone'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Max Budget Chips */}
              <View style={styles.row}>
                {[0, 1500, 3500, 5000].map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => {
                      setBudget(b);
                      setSlotOverrides({});
                    }}
                    style={[styles.chip, budget === b && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, budget === b && styles.chipTextActive]}>
                      {b === 0 ? '₹0 Only' : `≤ ₹${b.toLocaleString('en-IN')}`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {calibrationOpen && (
              <VisualCalibrationCard
                profile={profile}
                onUpdate={(patch) => {
                  setProfile((p) => ({ ...p, ...patch, onboardingCompleted: true }));
                  trackBetaEvent('onboarding_completed', 'mobile_calibration');
                }}
                onClose={() => setCalibrationOpen(false)}
              />
            )}

            {primaryLook ? (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.ownedMetaBadge}>
                    {primaryLook.ownedCount} Owned · {gapCount} Gap
                  </Text>
                  <Text style={styles.rotationCue}>{rotationBadge.text}</Text>
                </View>

                {rotatedLooks.length > 1 && (
                  <View style={styles.lookTabsRow}>
                    {rotatedLooks.map((r, idx) => (
                      <TouchableOpacity
                        key={r.id}
                        onPress={() => {
                          setSelectedLookIdx(idx);
                          setBackupIdx(0);
                        }}
                        style={[styles.miniTab, safeIdx === idx && styles.miniTabActive]}
                      >
                        <Text
                          style={[styles.miniTabText, safeIdx === idx && styles.miniTabTextActive]}
                        >
                          Look {idx + 1}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={styles.lookTitle}>{primaryLook.title}</Text>
                <Text style={styles.copy}>{primaryLook.subtitle}</Text>

                {/* Action Bar: Mark Worn Today / Swap Look / Save / Breakdown */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => handleMarkWornToday(primaryLook)}
                    style={[
                      styles.primaryBtnSmall,
                      rotationBadge.wornToday && { backgroundColor: LG.green },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      {rotationBadge.wornToday ? '✓ Worn Today' : 'Mark Worn Today'}
                    </Text>
                  </TouchableOpacity>
                  {rotatedLooks.length > 1 && (
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedLookIdx((safeIdx + 1) % rotatedLooks.length);
                        setBackupIdx(0);
                      }}
                      style={styles.secondaryBtnSmall}
                    >
                      <Text style={styles.secondaryBtnText}>↻ Swap Look</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => handleToggleSaveLook(primaryLook)}
                    style={[
                      styles.secondaryBtnSmall,
                      savedLooks.some((s) => s.id === primaryLook.id) && styles.secondaryBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.secondaryBtnText,
                        savedLooks.some((s) => s.id === primaryLook.id) && { color: '#FFFFFF' },
                      ]}
                    >
                      {savedLooks.some((s) => s.id === primaryLook.id) ? 'Saved ★' : 'Save'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setInspectedLookId(primaryLook.id)}
                    style={styles.secondaryBtnSmall}
                  >
                    <Text style={[styles.secondaryBtnText, { color: LG.sapphire }]}>
                      Swap Pieces →
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* 1. Outfit Formula */}
                <View style={styles.subPanel}>
                  <Text style={styles.subHeading}>1. OUTFIT FORMULA</Text>
                  {primaryLook.slots.map((slot) => (
                    <View key={slot.slot} style={styles.slotRow}>
                      <SwatchDot hex={slot.colorHex} size={15} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.slotLabel}>{SLOT_LABELS[slot.slot]}</Text>
                        <Text style={styles.slotName} numberOfLines={1}>
                          {slot.name}
                        </Text>
                      </View>
                      <Text style={slot.isOwned ? styles.ownedTag : styles.buyTag}>
                        {slot.isOwned ? 'OWNED' : 'GAP'}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* 2. Color IQ Harmony */}
                <View style={styles.subPanel}>
                  <Text style={styles.subHeading}>2. COLOR IQ HARMONY</Text>
                  <Text style={styles.boldSub}>{primaryLook.colorStory}</Text>
                  <View style={styles.swatchRow}>
                    {primaryLook.paletteHexes.map((hex) => (
                      <SwatchDot key={hex} hex={hex} size={24} />
                    ))}
                  </View>
                  <Text style={styles.copy}>{primaryLook.explanation.whyItWorks}</Text>
                </View>

                {/* 3. 2-Min Groom & Scent Sync */}
                <View style={styles.subPanel}>
                  <Text style={styles.subHeading}>3. 2-MIN GROOM &amp; SCENT SYNC</Text>
                  <Text style={styles.boldSub}>{grooming.title}</Text>
                  <Text style={styles.copy}>
                    <Text style={styles.boldInline}>Hair: </Text>
                    {grooming.hairGuidance}
                  </Text>
                  <Text style={styles.copy}>
                    <Text style={styles.boldInline}>Scent: </Text>
                    {grooming.fragranceFamily} ·{' '}
                    {dailyContext.timeOfDay === 'evening' ? 'Evening (2 sprays)' : 'Daytime mist'}
                  </Text>
                  <Text style={styles.copy}>
                    <Text style={styles.boldInline}>Care: </Text>
                    {dailyContext.weather === 'warm_humid'
                      ? `${grooming.summary} · Matte oil-control finish.`
                      : grooming.summary}
                  </Text>
                </View>

                {/* 1-Item Upgrade Piece (Gap-Fill) OR 100% Owned */}
                {gapCount >= 1 && upgradeSlot && upgradeBand ? (
                  <View style={styles.gapPanel}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.eyebrow}>1-ITEM UPGRADE PIECE (GAP-FILL)</Text>
                        <Text style={styles.boldSub}>{upgradeSlot.name}</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleSaveSlotToCloset(upgradeSlot)}
                        style={styles.darkPillBtn}
                      >
                        <Text style={styles.darkPillText}>+ Add to Wardrobe</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.bandText}>
                      Target Band: {formatMoney(upgradeBand.min, profile.currency)} –{' '}
                      {formatMoney(upgradeBand.max, profile.currency)} · Catalog rules synced daily
                    </Text>

                    {backupArchetypes.length > 1 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.hScroll}
                      >
                        {backupArchetypes.map((opt, idx) => (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => setBackupIdx(idx)}
                            style={[styles.chip, backupIdx === idx && styles.chipActive]}
                          >
                            <Text
                              style={[styles.chipText, backupIdx === idx && styles.chipTextActive]}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}

                    <View style={styles.storeGrid}>
                      {upgradeLinks.map((link) => {
                        const bandLabel = `${formatMoney(
                          upgradeBand.min,
                          profile.currency
                        )} – ${formatMoney(upgradeBand.max, profile.currency)}`;
                        const flagged = mismatchReports.some(
                          (r) => r.storeName === link.name && r.itemName === activeUpgradeQuery
                        );
                        return (
                          <View key={link.id} style={styles.storeBox}>
                            <TouchableOpacity
                              onPress={() => openExternalUrl(link.url, link.name)}
                              style={{ flex: 1 }}
                            >
                              <Text style={styles.storeBoxName}>{link.name} ↗</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              disabled={flagged}
                              onPress={() =>
                                handleReportMismatch(link.name, activeUpgradeQuery, bandLabel)
                              }
                            >
                              <Text style={styles.flagText}>
                                {flagged ? 'Flagged' : 'Price / Stock Off?'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>
                    <Text style={styles.disclaimerText}>
                      Live stock &amp; final checkout price verified directly on partner store.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.subPanel}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.boldSub, { color: LG.green }]}>
                        ✓ 100% Owned · ₹0 incremental spend today
                      </Text>
                      {gapLookIdx !== -1 && (
                        <TouchableOpacity onPress={() => setSelectedLookIdx(gapLookIdx)}>
                          <Text style={styles.linkInline}>Preview 1-Gap →</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}

                {/* Usefulness Check-In */}
                <View style={styles.checkinRow}>
                  <Text style={styles.checkinPrompt}>Was this brief useful today?</Text>
                  <View style={styles.checkinBtns}>
                    {(
                      [
                        { id: 'useful', label: 'Useful' },
                        { id: 'needs_tweak', label: 'Needs tweak' },
                        { id: 'not_for_me', label: 'Not for me' },
                      ] as const
                    ).map((opt) => {
                      const active = usefulnessReply[primaryLook.id] === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          onPress={() => {
                            setUsefulnessReply((prev) => ({
                              ...prev,
                              [primaryLook.id]: opt.id,
                            }));
                            trackBetaEvent('usefulness_checkin', opt.id);
                            if (opt.id === 'useful') {
                              trackBetaEvent('first_useful_look', primaryLook.templateSlug);
                            }
                          }}
                          style={[styles.miniTab, active && styles.miniTabActive]}
                        >
                          <Text style={[styles.miniTabText, active && styles.miniTabTextActive]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.title}>No match under ₹{budget}</Text>
                <TouchableOpacity onPress={() => setBudget(3500)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Reset Cap to ≤ ₹3,500</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Pro Upgrade Banner (matching Web DailyBrief) */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>STYLIQ PRO · FREE CLOSET {wardrobe.length}/15</Text>
                  <Text style={styles.boldSub}>
                    Unlock Unlimited Closet &amp; Seasonal Planner
                  </Text>
                  <Text style={styles.copy}>
                    Daily casual looks, grooming &amp; Color IQ stay free forever.
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setProModalOpen(true)} style={styles.darkPillBtn}>
                  <Text style={styles.darkPillText}>Free vs. Pro →</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* ================= 2. SHOP SMART ================= */}
        {tab === 'shop' && (
          <>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>SHOP SMART · BUDGET FILTERED</Text>
              <Text style={styles.title}>Search Across Top Stores</Text>
              <TextInput
                value={shopSearch}
                onChangeText={setShopSearch}
                placeholder="Search item (auto typo-fixed, e.g. bloack tee)"
                placeholderTextColor={LG.slate}
                style={styles.input}
              />
              <TextInput
                value={shopColor}
                onChangeText={setShopColor}
                placeholder="Color priority (optional, e.g. Navy, White)"
                placeholderTextColor={LG.slate}
                style={styles.input}
              />
              <View style={styles.row}>
                {[1500, 3500, 5000].map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => setBudget(b)}
                    style={[styles.chip, budget === b && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, budget === b && styles.chipTextActive]}>
                      ≤ ₹{b.toLocaleString('en-IN')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.brandGrid}>
                {shopMarketplaceLinks.slice(0, 5).map((m) => {
                  const st = MARKETPLACE_STYLES[m.id] || { bg: LG.mist, accent: LG.ink };
                  return (
                    <TouchableOpacity
                      key={m.id}
                      onPress={() => openExternalUrl(m.url, m.name)}
                      style={[styles.marketBtn, { backgroundColor: st.bg, borderColor: st.accent }]}
                    >
                      <Text style={[styles.marketBtnTitle, { color: st.accent }]}>{m.name} ↗</Text>
                      <Text style={styles.marketBtnSub}>{m.budgetHint}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.disclaimerText}>
                Live stock &amp; final checkout price verified directly on partner store.
              </Text>
            </View>

            {/* Already in Your Closet (Avoid Duplicate Buys) */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>ALREADY IN YOUR CLOSET ({wardrobe.length})</Text>
              <Text style={styles.copy}>Owned staples to pair first before buying anything new:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                {wardrobe.map((w) => (
                  <View key={w.id} style={styles.ownedMiniCard}>
                    <SwatchDot hex={w.colorHex} size={13} />
                    <Text style={styles.ownedMiniName} numberOfLines={1}>
                      {w.name}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* High-Leverage Gap Pieces */}
            {gapCatalogPieces.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>HIGH-LEVERAGE GAP PIECES ≤ ₹{budget}</Text>
                <Text style={styles.title}>Fill Missing Slots Cleanly</Text>
                {gapCatalogPieces.map((item) => (
                  <View key={item.id} style={styles.brandCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <SwatchDot hex={item.colorHex} size={16} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.boldSub} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text style={styles.slotLabel}>
                            {SLOT_LABELS[item.slot]} · Target Band ₹
                            {item.estimatedRangeInr[0].toLocaleString('en-IN')}–₹
                            {item.estimatedRangeInr[1].toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        onPress={() => setShopSearch(item.searchQueryHint || item.name)}
                        style={styles.darkPillBtn}
                      >
                        <Text style={styles.darkPillText}>Load Store Links ↑</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          handleSaveSlotToCloset({
                            name: item.name,
                            slot: item.slot,
                            colorFamily: item.colorFamily,
                            colorHex: item.colorHex,
                            fabric: item.fabric,
                            fit: item.fit,
                            estimatedPriceInr: item.estimatedPriceInr,
                          })
                        }
                        style={styles.secondaryBtnSmall}
                      >
                        <Text style={styles.secondaryBtnText}>+ I own this</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Original Design & Streetwear Houses */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>ORIGINAL DESIGN &amp; STREETWEAR HOUSES</Text>
              <Text style={styles.title}>D2C &amp; Global Brands</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                {VIBE_FILTERS.map((v) => (
                  <TouchableOpacity
                    key={v}
                    onPress={() => setBrandVibe(v)}
                    style={[styles.chip, brandVibe === v && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, brandVibe === v && styles.chipTextActive]}>
                      {v}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {comparedBrands.length > 0 && (
                <TouchableOpacity onPress={() => setCompareOpen(true)} style={styles.compareBanner}>
                  <Text style={styles.compareBannerText}>
                    Compare Selected Brands ({comparedBrands.length}/3) → Tap to Open
                  </Text>
                </TouchableOpacity>
              )}

              {filteredBrands.map((brand) => {
                const isCompared = comparedBrandIds.includes(brand.id);
                return (
                  <View
                    key={brand.id}
                    style={[
                      styles.brandCard,
                      { borderLeftWidth: 4, borderLeftColor: brand.accentHex },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.brandName}>{brand.name}</Text>
                        <Text style={styles.brandTier}>
                          {brand.originTier} · {brand.fitProfile} · Est. ₹
                          {brand.estPriceRangeInr[0].toLocaleString('en-IN')}–₹
                          {brand.estPriceRangeInr[1].toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          setComparedBrandIds((prev) =>
                            prev.includes(brand.id)
                              ? prev.filter((x) => x !== brand.id)
                              : prev.length >= 3
                              ? [...prev.slice(1), brand.id]
                              : [...prev, brand.id]
                          )
                        }
                        style={[styles.miniTab, isCompared && styles.miniTabActive]}
                      >
                        <Text style={[styles.miniTabText, isCompared && styles.miniTabTextActive]}>
                          {isCompared ? '✓ Comparing' : '+ Compare'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.copy}>{brand.designDna}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        openExternalUrl(
                          brand.buildSearchUrl(normalizeSearchQuery(shopSearch || 'overshirt')),
                          brand.name
                        )
                      }
                      style={styles.darkPillBtn}
                    >
                      <Text style={styles.darkPillText}>
                        Shop ≤ ₹{budget.toLocaleString('en-IN')} ↗
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* ================= 3. CLOSET ================= */}
        {tab === 'closet' && (
          <>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>1-TAP STARTER CAPSULE PRESETS</Text>
              <Text style={styles.title}>Seed Closet in Seconds</Text>
              <Text style={styles.copy}>
                Tap essentials you own to immediately recalculate 0-Gap / 1-Gap looks in Today.
              </Text>
              <View style={styles.row}>
                {STARTER_CAPSULE_PRESETS.map((preset) => {
                  const owned = wardrobe.some(
                    (w) => w.name.toLowerCase() === preset.item.name.toLowerCase()
                  );
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      disabled={owned}
                      onPress={() => handleAddPreset(preset)}
                      style={[
                        styles.presetChip,
                        owned && { borderColor: LG.green, backgroundColor: LG.greenSoft },
                      ]}
                    >
                      <SwatchDot hex={preset.item.colorHex} size={12} />
                      <Text style={styles.presetChipText}>
                        {preset.label} {owned ? '✓' : '+'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Remix Result Panel */}
            {activeRemixAnchor && remixResult && (
              <View style={styles.gapPanel}>
                <View style={styles.rowBetween}>
                  <Text style={styles.eyebrow}>PIECE REMIX ENGINE</Text>
                  <TouchableOpacity onPress={() => setRemixItemId(null)}>
                    <Text style={styles.linkInline}>Close Remix</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.boldSub}>
                  {remixResult.remixes.length} Outfits Around {activeRemixAnchor.name}
                </Text>
                {remixResult.remixes.map((rm) => (
                  <View key={rm.recommendation.id} style={styles.subPanel}>
                    <Text style={styles.microBlue}>{rm.vibeLabel}</Text>
                    <Text style={styles.boldSub}>{rm.recommendation.title}</Text>
                    <Text style={styles.copy}>
                      {rm.recommendation.slots.map((s) => s.name).join(' + ')}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.eyebrow}>YOUR CLOSET · {wardrobe.length} ITEMS</Text>
                {hasSampleItems ? (
                  <TouchableOpacity
                    onPress={() => setWardrobe((prev) => prev.filter((i) => !i.isSample))}
                  >
                    <Text style={styles.removeText}>Clear Samples</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => setWardrobe(SAMPLE_STARTER_WARDROBE)}>
                    <Text style={styles.linkInline}>Restore Samples</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.title}>Search &amp; Manage Pieces</Text>

              <TextInput
                value={closetSearch}
                onChangeText={setClosetSearch}
                placeholder="Filter closet by name…"
                placeholderTextColor={LG.slate}
                style={styles.input}
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                {CLOSET_SLOTS.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setClosetSlotFilter(s.id)}
                    style={[styles.chip, closetSlotFilter === s.id && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, closetSlotFilter === s.id && styles.chipTextActive]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.addRow}>
                <TextInput
                  value={newPieceName}
                  onChangeText={setNewPieceName}
                  placeholder="Add piece (e.g. Navy Overshirt)"
                  placeholderTextColor={LG.slate}
                  style={styles.inputInline}
                />
                <TouchableOpacity onPress={handleAddCustomPiece} style={styles.addBtn}>
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {filteredCloset.map((item) => (
                <View key={item.id} style={styles.closetRow}>
                  <SwatchDot hex={item.colorHex} size={18} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotName}>{item.name}</Text>
                    <Text style={styles.slotLabel}>
                      {SLOT_LABELS[item.slot]} · {item.fabric} · Worn {item.wearCount}×
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setRemixItemId(item.id)}
                    style={styles.miniTab}
                  >
                    <Text style={styles.miniTabText}>Remix ↻</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setWardrobe((prev) => prev.filter((x) => x.id !== item.id))}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}

        {/* ================= 4. ACCOUNT & CALIBRATION ================= */}
        {tab === 'account' && (
          <>
            <VisualCalibrationCard
              profile={profile}
              onUpdate={(patch) => setProfile((p) => ({ ...p, ...patch, onboardingCompleted: true }))}
            />

            {/* Presentation & Fit Preferences */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>FIT &amp; PRESENTATION PREFERENCES</Text>
              <Text style={styles.subHeading}>STYLE PRESENTATION</Text>
              <View style={styles.row}>
                {(['menswear', 'womenswear', 'androgynous', 'fluid'] as PresentationStyle[]).map(
                  (pStyle) => (
                    <TouchableOpacity
                      key={pStyle}
                      onPress={() => setProfile((p) => ({ ...p, presentation: pStyle }))}
                      style={[styles.chip, profile.presentation === pStyle && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          profile.presentation === pStyle && styles.chipTextActive,
                        ]}
                      >
                        {pStyle}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>

              <Text style={styles.subHeading}>PREFERRED FIT</Text>
              <View style={styles.row}>
                {(['slim', 'tailored', 'relaxed', 'oversized'] as FitPreference[]).map((fitOpt) => {
                  const active = profile.preferredFits.includes(fitOpt);
                  return (
                    <TouchableOpacity
                      key={fitOpt}
                      onPress={() =>
                        setProfile((p) => ({
                          ...p,
                          preferredFits: active && p.preferredFits.length > 1
                            ? p.preferredFits.filter((x) => x !== fitOpt)
                            : [...new Set([...p.preferredFits, fitOpt])],
                        }))
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {fitOpt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Saved Looks */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>SAVED LOOKS · {savedLooks.length}</Text>
              {savedLooks.length === 0 ? (
                <Text style={styles.copy}>Tap Save on any Today brief to bookmark it here.</Text>
              ) : (
                savedLooks.map((rec) => (
                  <View key={rec.id} style={styles.closetRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.slotName}>{rec.title}</Text>
                      <Text style={styles.slotLabel}>{rec.colorStory}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleToggleSaveLook(rec)}>
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>

            {/* Auth Panel */}
            <NativeAuthPanel
              user={authUser}
              onAuthSuccess={(u) => setAuthUser(u)}
              onSignOut={() => setAuthUser(null)}
            />

            {/* Early Beta Waitlist */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>EARLY BETA WAITLIST · {waitlist.length} JOINED</Text>
              <View style={styles.addRow}>
                <TextInput
                  value={waitEmail}
                  onChangeText={setWaitEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={LG.slate}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.inputInline}
                />
                <TouchableOpacity onPress={handleJoinWaitlist} style={styles.addBtn}>
                  <Text style={styles.addBtnText}>Join</Text>
                </TouchableOpacity>
              </View>
              {waitMsg ? <Text style={[styles.copy, { color: LG.sapphire }]}>{waitMsg}</Text> : null}
            </View>

            {/* Beta Funnel + DPDP Controls */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.eyebrow}>BETA FUNNEL &amp; DATA CONTROLS</Text>
                {mismatchReports.length > 0 && (
                  <TouchableOpacity onPress={() => setMismatchReports([])}>
                    <Text style={styles.linkInline}>Clear Flags ({mismatchReports.length})</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.copy}>
                Worn Today: {funnel.wornTodayCount} · Useful Rate:{' '}
                {funnel.checkinTotal > 0 ? `${funnel.usefulRatePct}%` : '—'} · Gap Clicks:{' '}
                {funnel.gapFillClicks} · Mismatch Flags: {mismatchReports.length}
              </Text>
              <View style={styles.actionRow}>
                <TouchableOpacity
                  onPress={() => setInfoModal('privacy')}
                  style={styles.secondaryBtnSmall}
                >
                  <Text style={styles.secondaryBtnText}>Privacy Policy (DPDP)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setExportOpen(true)}
                  style={styles.secondaryBtnSmall}
                >
                  <Text style={styles.secondaryBtnText}>Export JSON</Text>
                </TouchableOpacity>
                {!confirmDeleteAll ? (
                  <TouchableOpacity
                    onPress={() => setConfirmDeleteAll(true)}
                    style={[styles.secondaryBtnSmall, { borderColor: LG.red }]}
                  >
                    <Text style={[styles.secondaryBtnText, { color: LG.red }]}>Reset All Data</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={handleDeleteAllLocalData}
                    style={[styles.primaryBtnSmall, { backgroundColor: LG.red }]}
                  >
                    <Text style={styles.primaryBtnText}>Confirm Erase</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Modals */}
      <OutfitDetailModal
        look={inspectedLook}
        currency={profile.currency}
        onClose={() => setInspectedLookId(null)}
        onSwapSlot={handleSwapSlot}
      />

      <ProUpgradeModal
        visible={proModalOpen}
        closetCount={wardrobe.length}
        onClose={() => setProModalOpen(false)}
      />

      {infoModal && (
        <HowItWorksModal
          visible
          initialTab={infoModal}
          onClose={() => setInfoModal(null)}
        />
      )}

      <ExportJsonModal
        visible={exportOpen}
        jsonString={JSON.stringify({ profile, wardrobe, savedLooks, mismatchReports }, null, 2)}
        onClose={() => setExportOpen(false)}
      />

      {/* Brand Compare Modal */}
      <Modal
        visible={compareOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCompareOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>Compare Selected Brands</Text>
              <TouchableOpacity onPress={() => setCompareOpen(false)}>
                <Text style={styles.linkInline}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 12 }}>
              {comparedBrands.map((b) => (
                <View key={b.id} style={styles.brandCard}>
                  <Text style={styles.brandName}>{b.name}</Text>
                  <Text style={styles.copy}>Fit: {b.fitProfile}</Text>
                  <Text style={styles.copy}>
                    Sweet Spot: Est. ₹{b.estPriceRangeInr[0].toLocaleString('en-IN')}–₹
                    {b.estPriceRangeInr[1].toLocaleString('en-IN')}
                  </Text>
                  <Text style={styles.copy}>Best For: {b.bestOccasion}</Text>
                  <TouchableOpacity
                    onPress={() =>
                      openExternalUrl(
                        b.buildSearchUrl(normalizeSearchQuery(shopSearch || 'overshirt')),
                        b.name
                      )
                    }
                    style={styles.darkPillBtn}
                  >
                    <Text style={styles.darkPillText}>
                      Shop ≤ ₹{budget.toLocaleString('en-IN')} ↗
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Streamlined 4-Tab Native Bottom Bar */}
      <View style={styles.bottomBar}>
        {(
          [
            { id: 'today', label: 'Today' },
            { id: 'shop', label: 'Shop Smart' },
            { id: 'closet', label: 'Closet' },
            { id: 'account', label: 'Account' },
          ] as Array<{ id: MobileTab; label: string }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <StyliqMobileApp />
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LG.mist },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: LG.bg,
    borderBottomWidth: 1,
    borderBottomColor: LG.border,
  },
  logo: { fontSize: 18, fontWeight: '800', letterSpacing: 2.2, color: LG.ink },
  trustSub: { fontSize: 10, color: LG.slate, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoPillBtn: {
    backgroundColor: LG.mist,
    borderWidth: 1,
    borderColor: LG.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  infoPillText: { fontSize: 10, fontWeight: '700', color: LG.ink },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    color: LG.sapphire,
    backgroundColor: LG.sapphireSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  savedPillBtn: {
    backgroundColor: LG.ink,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  savedPillText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  body: { padding: 14, gap: 12, paddingBottom: 92 },
  statusPill: {
    alignSelf: 'flex-start',
    backgroundColor: LG.bg,
    borderColor: LG.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontSize: 10, fontWeight: '600', color: LG.slate },
  card: {
    backgroundColor: LG.bg,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: LG.border,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.3, color: LG.sapphire },
  title: { fontSize: 20, fontWeight: '800', color: LG.ink, marginTop: 3 },
  lookTitle: { fontSize: 21, fontWeight: '800', color: LG.ink, marginTop: 8 },
  copy: { fontSize: 12, lineHeight: 18, color: LG.slate, marginTop: 4 },
  boldSub: { fontSize: 13, fontWeight: '700', color: LG.ink, marginTop: 3 },
  boldInline: { fontWeight: '700', color: LG.ink },
  microBlue: { fontSize: 10, fontWeight: '800', color: LG.sapphire, letterSpacing: 1 },
  subHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: LG.sapphire,
    marginTop: 12,
    marginBottom: 4,
  },
  hScroll: { marginTop: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.mist,
    marginRight: 6,
  },
  chipActive: { backgroundColor: LG.sapphire, borderColor: LG.sapphire },
  chipText: { fontSize: 12, fontWeight: '600', color: LG.ink },
  chipTextActive: { color: '#FFFFFF' },
  contextRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  contextPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: LG.mist,
    borderWidth: 1,
    borderColor: LG.border,
  },
  contextPillText: { fontSize: 11, fontWeight: '700', color: LG.ink },
  ownedMetaBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: LG.sapphire,
    backgroundColor: LG.sapphireSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rotationCue: { fontSize: 11, color: LG.slate, flexShrink: 1, textAlign: 'right' },
  lookTabsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  miniTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.bg,
  },
  miniTabActive: { backgroundColor: LG.ink, borderColor: LG.ink },
  miniTabText: { fontSize: 11, fontWeight: '600', color: LG.slate },
  miniTabTextActive: { color: '#FFFFFF' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: LG.sapphire,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnSmall: {
    backgroundColor: LG.sapphire,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  secondaryBtnSmall: {
    backgroundColor: LG.mist,
    borderColor: LG.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryBtnActive: { backgroundColor: LG.ink, borderColor: LG.ink },
  secondaryBtnText: { fontSize: 12, fontWeight: '700', color: LG.ink },
  subPanel: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: LG.mist,
    borderWidth: 1,
    borderColor: LG.border,
  },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  slotLabel: { fontSize: 10, color: LG.slate },
  slotName: { fontSize: 13, fontWeight: '600', color: LG.ink },
  ownedTag: { fontSize: 10, fontWeight: '800', color: LG.green },
  buyTag: { fontSize: 10, fontWeight: '800', color: LG.sapphire },
  swatchRow: { flexDirection: 'row', gap: 10, marginVertical: 8 },
  gapPanel: {
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: LG.sapphireSoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  bandText: { fontSize: 11, fontWeight: '700', color: LG.sapphire, marginTop: 6 },
  darkPillBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: LG.ink,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  darkPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  storeGrid: { gap: 8, marginTop: 10 },
  storeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: LG.bg,
    borderWidth: 1,
    borderColor: LG.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  storeBoxName: { fontSize: 12, fontWeight: '700', color: LG.ink },
  flagText: { fontSize: 11, fontWeight: '600', color: LG.slate },
  disclaimerText: { fontSize: 10, color: LG.slate, marginTop: 8 },
  linkInline: { fontSize: 12, fontWeight: '700', color: LG.sapphire },
  checkinRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: LG.border,
    gap: 8,
  },
  checkinPrompt: { fontSize: 12, color: LG.slate },
  checkinBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: {
    marginTop: 10,
    height: 44,
    borderWidth: 1,
    borderColor: LG.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: LG.mist,
    color: LG.ink,
    fontSize: 13,
  },
  brandGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  marketBtn: {
    width: '48%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  marketBtnTitle: { fontSize: 13, fontWeight: '800' },
  marketBtnSub: { fontSize: 10, color: LG.slate, marginTop: 2 },
  ownedMiniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: LG.mist,
    borderWidth: 1,
    borderColor: LG.border,
    marginRight: 8,
    maxWidth: 180,
  },
  ownedMiniName: { fontSize: 12, fontWeight: '600', color: LG.ink },
  compareBanner: {
    marginTop: 10,
    backgroundColor: LG.sapphire,
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  compareBannerText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  brandCard: {
    marginTop: 10,
    backgroundColor: LG.mist,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LG.border,
    padding: 12,
  },
  brandName: { fontSize: 15, fontWeight: '800', color: LG.ink },
  brandTier: { fontSize: 10, fontWeight: '700', color: LG.slate, marginTop: 2 },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.bg,
  },
  presetChipText: { fontSize: 11, fontWeight: '600', color: LG.ink },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  inputInline: {
    flex: 1,
    borderWidth: 1,
    borderColor: LG.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    backgroundColor: LG.mist,
    color: LG.ink,
    fontSize: 13,
  },
  addBtn: {
    backgroundColor: LG.sapphire,
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  closetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: LG.border,
  },
  removeText: { fontSize: 11, fontWeight: '700', color: LG.red },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9,9,11,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '80%',
    backgroundColor: LG.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: LG.bg,
    borderTopWidth: 1,
    borderTopColor: LG.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: LG.sapphire },
  tabText: { fontSize: 11, fontWeight: '700', color: LG.slate },
  tabTextActive: { color: '#FFFFFF' },
});
