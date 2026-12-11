import React, { Component, ErrorInfo, ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Linking,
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
  COLOR_PALETTES,
  INITIAL_CLOSET,
  MOBILE_DESIGN_BRANDS,
  MOBILE_LOOKS,
  MOBILE_MARKETPLACES,
  MOBILE_OCCASIONS,
  MobileGarment,
} from './src/data';

type MobileTab = 'style' | 'groom' | 'shop' | 'color' | 'wardrobe';

const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');
const TOP_INSET = Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 28 : 44;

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
  const [tab, setTab] = useState<MobileTab>('style');
  const [budget, setBudget] = useState<number>(3500);
  const [occasion, setOccasion] = useState<string>(MOBILE_OCCASIONS[0]);
  const [closet, setCloset] = useState<MobileGarment[]>(INITIAL_CLOSET);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [comparedBrands, setComparedBrands] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [newPieceName, setNewPieceName] = useState('');

  const openExternalUrl = (url: string) => {
    Linking.openURL(url).catch((err) => {
      console.warn('Could not open link:', err);
    });
  };
  const [apiStatus, setApiStatus] = useState<string>(
    API_BASE ? 'Connecting to STYLIQ API…' : 'Offline · 0-Token Deterministic Engine'
  );

  useEffect(() => {
    if (!API_BASE) return;
    fetch(`${API_BASE}/api/v1/health`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.status === 'ok') {
          setApiStatus('Connected · Render API + 0-Token Engine');
        } else {
          setApiStatus('Deterministic Engine Active (API standby)');
        }
      })
      .catch(() => setApiStatus('Deterministic Engine Active (Offline mode)'));
  }, []);

  const ownedNames = useMemo(
    () => new Set(closet.map((c) => c.name.toLowerCase())),
    [closet]
  );

  const computedLooks = useMemo(() => {
    return MOBILE_LOOKS.map((look) => {
      const incrementalCost = look.items.reduce((sum, item) => {
        const isOwned = ownedNames.has(item.name.toLowerCase());
        return sum + (isOwned ? 0 : item.estPriceInr);
      }, 0);
      return { ...look, incrementalCost };
    })
      .filter((look) => look.incrementalCost <= budget)
      .sort((a, b) => {
        const aHit = a.occasion === occasion ? 0 : 1;
        const bHit = b.occasion === occasion ? 0 : 1;
        return aHit - bHit || a.incrementalCost - b.incrementalCost;
      });
  }, [ownedNames, budget, occasion]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCompareBrand = (id: string) => {
    setComparedBrands((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id]
    );
  };

  const handleAddClosetPiece = () => {
    const clean = newPieceName.trim();
    if (!clean) return;
    setCloset((prev) => [
      {
        id: `w-${Date.now()}`,
        name: clean,
        slot: 'top',
        color: 'Custom',
        colorHex: '#2563EB',
        fabric: 'Cotton',
        estPriceInr: 0,
      },
      ...prev,
    ]);
    setNewPieceName('');
  };

  return (
    <View style={[styles.root, { paddingTop: TOP_INSET }]}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>STYLIQ</Text>
        <View style={styles.headerRight}>
          <Text style={styles.badge}>Cap ≤ ₹{budget.toLocaleString('en-IN')}</Text>
          <Text style={styles.savedPill}>Saved ({savedIds.length})</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{apiStatus}</Text>
        </View>

        {/* FIT LAB */}
        {tab === 'style' && (
          <>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>FIT LAB · 0-TOKEN ENGINE</Text>
              <Text style={styles.title}>Closet-First Looks</Text>
              <Text style={styles.copy}>
                Pick your occasion &amp; hard budget ceiling. Owned items cost ₹0 extra.
              </Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                {MOBILE_OCCASIONS.map((occ) => (
                  <TouchableOpacity
                    key={occ}
                    onPress={() => setOccasion(occ)}
                    style={[styles.chip, occasion === occ && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, occasion === occ && styles.chipTextActive]}>
                      {occ}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.row}>
                {[0, 1500, 3500, 5000].map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => setBudget(b)}
                    style={[styles.chip, budget === b && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, budget === b && styles.chipTextActive]}>
                      {b === 0 ? '₹0 Only' : `≤ ₹${b.toLocaleString('en-IN')}`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {computedLooks.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>NO EXACT MATCH UNDER ₹{budget}</Text>
                <Text style={styles.title}>No ₹0 / Budget Match Yet</Text>
                <Text style={styles.copy}>
                  Add items you already own in Closet, or tap below to relax your budget ceiling.
                </Text>
                <View style={styles.lookActions}>
                  <TouchableOpacity onPress={() => setBudget(3500)} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Set ≤ ₹3,500</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setTab('wardrobe')} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>Open Closet</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              computedLooks.map((look) => {
              const isSaved = savedIds.includes(look.id);
              return (
                <View key={look.id} style={styles.lookCard}>
                  <View style={styles.lookHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eyebrow}>
                        {look.occasion} · {look.vibe}
                      </Text>
                      <Text style={styles.lookTitle}>{look.title}</Text>
                    </View>
                    <Text style={styles.priceBadge}>
                      Est. ₹{look.incrementalCost.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <Text style={styles.copy}>{look.whyItWorks}</Text>

                  <View style={styles.slotList}>
                    {look.items.map((item) => {
                      const owned = ownedNames.has(item.name.toLowerCase());
                      return (
                        <View key={item.id} style={styles.slotRow}>
                          <View style={[styles.swatch, { backgroundColor: item.colorHex }]} />
                          <Text style={styles.slotName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text style={owned ? styles.ownedTag : styles.buyTag}>
                            {owned ? 'OWNED · ₹0' : `Est. ₹${item.estPriceInr}`}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.lookActions}>
                    <TouchableOpacity
                      onPress={() => toggleSave(look.id)}
                      style={[styles.secondaryBtn, isSaved && styles.secondaryBtnActive]}
                    >
                      <Text style={[styles.secondaryBtnText, isSaved && { color: '#FFFFFF' }]}>
                        {isSaved ? '✓ Saved' : 'Save Look'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setTab('shop')} style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Shop Gaps →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
            )}
          </>
        )}

        {/* GROOM LAB */}
        {tab === 'groom' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>GROOM LAB · NON-MEDICAL</Text>
            <Text style={styles.title}>Coordinated Presentation</Text>
            <Text style={styles.copy}>
              Non-medical hair framing, daily SPF/cleanser basics, and climate-aware scent pairing
              for {occasion}.
            </Text>
            {computedLooks.slice(0, 3).map((look) => (
              <View key={look.id} style={styles.subCard}>
                <Text style={styles.subCardTitle}>{look.title}</Text>
                <Text style={styles.copy}>{look.groomingTip}</Text>
              </View>
            ))}
          </View>
        )}

        {/* COLOR IQ */}
        {tab === 'color' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>COLOR IQ · NO MANDATORY PHOTOS</Text>
            <Text style={styles.title}>Harmonious Palettes</Text>
            <Text style={styles.copy}>
              Explore colors matched to your undertone—never any skin-lightening or complexion
              hierarchy.
            </Text>
            {COLOR_PALETTES.map((pal) => (
              <View key={pal.undertone} style={styles.subCard}>
                <Text style={styles.subCardTitle}>{pal.undertone}</Text>
                <Text style={styles.copy}>{pal.notes}</Text>
                <View style={styles.swatchRow}>
                  {pal.swatches.map((sw) => (
                    <View key={sw.name} style={styles.swatchItem}>
                      <View style={[styles.bigSwatch, { backgroundColor: sw.hex }]} />
                      <Text style={styles.swatchLabel}>{sw.name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* CLOSET */}
        {tab === 'wardrobe' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>CLOSET · REUSE FIRST</Text>
            <Text style={styles.title}>Your Owned Pieces ({closet.length})</Text>
            <View style={styles.addRow}>
              <TextInput
                value={newPieceName}
                onChangeText={setNewPieceName}
                placeholder="Add garment (e.g., Navy Polo)"
                placeholderTextColor="#525866"
                style={styles.input}
              />
              <TouchableOpacity onPress={handleAddClosetPiece} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {closet.map((item) => (
              <View key={item.id} style={styles.subCardRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={[styles.swatch, { backgroundColor: item.colorHex }]} />
                  <View>
                    <Text style={styles.subCardTitle}>{item.name}</Text>
                    <Text style={styles.storeSub}>
                      {item.slot.toUpperCase()} · {item.fabric}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setCloset((prev) => prev.filter((x) => x.id !== item.id))}
                >
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* SHOP SMART */}
        {tab === 'shop' && (
          <>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>TIER 1 · BUDGET-FILTERED STORES</Text>
              <Text style={styles.title}>Major Marketplaces</Text>
              <Text style={styles.copy}>
                Prices are estimates. Verify live pricing on the retailer site.
              </Text>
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
              {MOBILE_MARKETPLACES.map((s) => (
                <TouchableOpacity
                  key={s.name}
                  onPress={() => openExternalUrl(s.buildUrl(budget))}
                  style={[styles.storeBtn, { borderLeftColor: s.color }]}
                >
                  <Text style={styles.storeName}>{s.name}</Text>
                  <Text style={styles.storeSub}>Filtered ≤ ₹{budget.toLocaleString('en-IN')} →</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.card}>
              <View style={styles.lookHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>TIER 2 · ORIGINAL DESIGN HOUSES</Text>
                  <Text style={styles.title}>D2C &amp; Global Brands</Text>
                </View>
                {comparedBrands.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setShowCompareModal((v) => !v)}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>
                      {showCompareModal ? 'Hide Compare' : `Compare (${comparedBrands.length}/3)`}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.copy}>
                Selected for comparison: {comparedBrands.length}/3
              </Text>

              {showCompareModal && comparedBrands.length > 0 && (
                <View style={styles.compareBox}>
                  <Text style={styles.eyebrow}>SIDE-BY-SIDE COMPARISON</Text>
                  {MOBILE_DESIGN_BRANDS.filter((b) => comparedBrands.includes(b.id)).map((b) => (
                    <View key={b.id} style={styles.subCard}>
                      <View style={styles.lookHeader}>
                        <Text style={styles.subCardTitle}>{b.name}</Text>
                        <Text style={styles.badge}>{b.fit}</Text>
                      </View>
                      <Text style={styles.copy}>{b.dna}</Text>
                      <Text style={styles.storeSub}>Est. {b.range}</Text>
                    </View>
                  ))}
                </View>
              )}

              {MOBILE_DESIGN_BRANDS.map((b) => {
                const picked = comparedBrands.includes(b.id);
                return (
                  <View key={b.id} style={styles.subCard}>
                    <View style={styles.lookHeader}>
                      <Text style={styles.subCardTitle}>{b.name}</Text>
                      <Text style={styles.badge}>{b.tier}</Text>
                    </View>
                    <Text style={styles.copy}>{b.dna}</Text>
                    <Text style={styles.storeSub}>
                      Fit: {b.fit} · Est. {b.range}
                    </Text>
                    <View style={styles.lookActions}>
                      <TouchableOpacity
                        onPress={() => openExternalUrl(b.url)}
                        style={styles.primaryBtn}
                      >
                        <Text style={styles.primaryBtnText}>Shop ↗</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => toggleCompareBrand(b.id)}
                        style={[styles.secondaryBtn, picked && styles.secondaryBtnActive]}
                      >
                        <Text style={[styles.secondaryBtnText, picked && { color: '#FFFFFF' }]}>
                          {picked ? '✓ Comparing' : '+ Compare'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Fixed 5-Tab Bottom Bar */}
      <View style={styles.bottomNav}>
        {(
          [
            { id: 'style', label: 'Fit Lab' },
            { id: 'groom', label: 'Groom Lab' },
            { id: 'shop', label: 'Shop Smart' },
            { id: 'color', label: 'Color IQ' },
            { id: 'wardrobe', label: 'Closet' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.navItem, item.id === 'shop' && styles.navHighlight]}
            >
              <Text
                style={[
                  styles.navText,
                  active && styles.navTextActive,
                  item.id === 'shop' && styles.navHighlightText,
                ]}
              >
                {item.label}
              </Text>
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
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  logo: { fontSize: 18, fontWeight: '800', letterSpacing: 3, color: '#09090B' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  savedPill: {
    fontSize: 11,
    fontWeight: '600',
    color: '#09090B',
    backgroundColor: '#F4F6FA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  body: { padding: 16, gap: 14, paddingBottom: 96 },
  statusPill: {
    backgroundColor: '#F4F6FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
  },
  statusText: { fontSize: 12, color: '#525866', fontWeight: '500' },
  card: {
    backgroundColor: '#F4F6FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  lookCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  lookHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  lookTitle: { fontSize: 17, fontWeight: '700', color: '#09090B', marginTop: 2 },
  priceBadge: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  slotList: { gap: 6, paddingTop: 4 },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: '#CBD5E1' },
  slotName: { flex: 1, fontSize: 12, fontWeight: '500', color: '#09090B' },
  ownedTag: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  buyTag: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  lookActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    backgroundColor: '#F4F6FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnActive: { backgroundColor: '#09090B', borderColor: '#09090B' },
  secondaryBtnText: { color: '#09090B', fontSize: 12, fontWeight: '600' },
  eyebrow: { fontSize: 10, fontWeight: '700', color: '#2563EB', letterSpacing: 1.2 },
  title: { fontSize: 21, fontWeight: '800', color: '#09090B' },
  copy: { fontSize: 13, color: '#525866', lineHeight: 19 },
  hScroll: { flexDirection: 'row', marginVertical: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 6,
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#525866' },
  chipTextActive: { color: '#FFFFFF' },
  subCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  subCardRow: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subCardTitle: { fontSize: 14, fontWeight: '700', color: '#09090B' },
  swatchRow: { flexDirection: 'row', gap: 12, marginTop: 6 },
  swatchItem: { alignItems: 'center', gap: 4 },
  bigSwatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#CBD5E1' },
  swatchLabel: { fontSize: 11, color: '#525866' },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: '#09090B',
  },
  removeText: { fontSize: 12, fontWeight: '600', color: '#DC2626' },
  storeBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeName: { fontSize: 14, fontWeight: '700', color: '#09090B' },
  storeSub: { fontSize: 12, color: '#525866' },
  compareBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  navHighlight: { backgroundColor: '#2563EB', borderRadius: 14 },
  navText: { fontSize: 10, fontWeight: '600', color: '#525866' },
  navTextActive: { color: '#2563EB', fontWeight: '700' },
  navHighlightText: { color: '#FFFFFF', fontWeight: '700' },
});
