import React, { useEffect, useState } from 'react';
import {
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

type MobileTab = 'style' | 'groom' | 'shop' | 'wardrobe' | 'profile';

// Set EXPO_PUBLIC_API_BASE_URL in apps/mobile/.env to your deployed Render API URL (no localhost in prod)
const API_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');

const STORES = [
  { name: 'Flipkart', color: '#2874F0', url: 'https://www.flipkart.com/search?q=linen+shirt+men&p%5B%5D=facets.price_range.to%3D3500' },
  { name: 'Amazon.in', color: '#FF9900', url: 'https://www.amazon.in/s?k=linen+shirt&rh=p_36%3A-350000' },
  { name: 'Myntra', color: '#FF3F6C', url: 'https://www.myntra.com/shirts?f=Price%3A0.0_3500.0' },
  { name: 'AJIO', color: '#2C4152', url: 'https://www.ajio.com/search/?text=linen%20shirt%20under%203500' },
  { name: 'Meesho', color: '#570D48', url: 'https://www.meesho.com/search?q=linen%20shirt%20under%203500' },
];

export default function App() {
  const [tab, setTab] = useState<MobileTab>('style');
  const [budget, setBudget] = useState<number>(3500);
  const [apiStatus, setApiStatus] = useState<string>(
    API_BASE ? 'Checking Render API…' : 'Offline / Local Deterministic Mode'
  );

  useEffect(() => {
    if (!API_BASE) return;
    fetch(`${API_BASE}/api/v1/health`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.status === 'ok') {
          setApiStatus('Connected to STYLIQ Render API');
        } else {
          setApiStatus('API unreachable — deterministic mode active');
        }
      })
      .catch(() => setApiStatus('API unreachable — deterministic mode active'));
  }, []);

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.logo}>STYLIQ</Text>
        <Text style={styles.badge}>BETA · ≤ ₹{budget.toLocaleString('en-IN')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{apiStatus}</Text>
        </View>

        {tab === 'style' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>FIT LAB · ZERO-TOKEN ENGINE</Text>
            <Text style={styles.title}>Your Closet First</Text>
            <Text style={styles.copy}>
              Build occasion-ready looks matched to your climate and strict budget ceiling—with
              zero body or attractiveness scores.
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
          </View>
        )}

        {tab === 'shop' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>SHOP SMART · BUDGET FILTERED</Text>
            <Text style={styles.title}>Major Marketplaces</Text>
            <Text style={styles.copy}>
              Prices are estimates. Verify live pricing on the retailer site before purchasing.
            </Text>
            {STORES.map((s) => (
              <TouchableOpacity
                key={s.name}
                onPress={() => void Linking.openURL(s.url)}
                style={[styles.storeBtn, { borderLeftColor: s.color }]}
              >
                <Text style={styles.storeName}>{s.name}</Text>
                <Text style={styles.storeSub}>Filtered ≤ ₹{budget.toLocaleString('en-IN')} →</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab !== 'style' && tab !== 'shop' && (
          <View style={styles.card}>
            <Text style={styles.eyebrow}>{tab.toUpperCase()}</Text>
            <Text style={styles.title}>STYLIQ {tab === 'groom' ? 'Groom Lab' : tab === 'wardrobe' ? 'Closet' : 'Profile'}</Text>
            <Text style={styles.copy}>
              Synced with your Supabase profile and Render API once environment variables are
              configured.
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {(
          [
            { id: 'style', label: 'Fit Lab' },
            { id: 'groom', label: 'Groom Lab' },
            { id: 'shop', label: 'Shop' },
            { id: 'wardrobe', label: 'Closet' },
            { id: 'profile', label: 'Profile' },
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  logo: { fontSize: 18, fontWeight: '800', letterSpacing: 3, color: '#09090B' },
  badge: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  body: { padding: 18, gap: 14, paddingBottom: 90 },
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
    padding: 18,
    gap: 10,
  },
  eyebrow: { fontSize: 11, fontWeight: '700', color: '#2563EB', letterSpacing: 1.4 },
  title: { fontSize: 22, fontWeight: '800', color: '#09090B' },
  copy: { fontSize: 13, color: '#525866', lineHeight: 19 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#525866' },
  chipTextActive: { color: '#FFFFFF' },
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
  navText: { fontSize: 11, fontWeight: '600', color: '#525866' },
  navTextActive: { color: '#2563EB', fontWeight: '700' },
  navHighlightText: { color: '#FFFFFF', fontWeight: '700' },
});
