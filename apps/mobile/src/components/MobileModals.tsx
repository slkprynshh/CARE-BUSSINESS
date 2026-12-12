import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MONK_SKIN_TONES } from '@shared/data/catalog';
import { trackBetaEvent } from '@shared/lib/analytics';
import { formatMoney, SLOT_LABELS } from '@shared/lib/storage';
import {
  CurrencyCode,
  FaceShape,
  GarmentSlot,
  MonkSkinTone,
  OutfitRecommendation,
  SkinUndertone,
  StyleProfile,
} from '@shared/types/styliq';
import { isLightHex, LG } from '../theme';

export const SwatchDot: React.FC<{ hex: string; size?: number }> = ({ hex, size = 14 }) => {
  const light = isLightHex(hex);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: hex,
        borderWidth: 1,
        borderColor: light ? '#CBD5E1' : 'rgba(9,9,11,0.18)',
      }}
    />
  );
};

const UNDERTONE_CARDS: Array<{
  id: SkinUndertone;
  title: string;
  metal: string;
  metalHex: string;
  whiteSample: string;
  whiteHex: string;
  cue: string;
}> = [
  {
    id: 'cool',
    title: 'Cool',
    metal: 'Silver Jewelry',
    metalHex: '#CBD5E1',
    whiteSample: 'Crisp White',
    whiteHex: '#FFFFFF',
    cue: 'Silver jewellery and pure optic white brighten your face cleanly.',
  },
  {
    id: 'warm',
    title: 'Warm',
    metal: 'Gold Jewelry',
    metalHex: '#D4AF37',
    whiteSample: 'Ivory / Sand',
    whiteHex: '#F3EEE4',
    cue: 'Gold accents and warm off-white/ivory harmonize without washing you out.',
  },
  {
    id: 'neutral',
    title: 'Neutral',
    metal: 'Both Metals',
    metalHex: '#94A3B8',
    whiteSample: 'Soft White',
    whiteHex: '#F8FAFC',
    cue: 'Both silver and gold work effortlessly; ice grey and navy anchor most looks.',
  },
];

const FACE_SHAPES: Array<{ id: FaceShape; label: string; cue: string }> = [
  { id: 'oval', label: 'Oval', cue: 'Balanced length, softly rounded jaw' },
  { id: 'square', label: 'Square', cue: 'Strong angular jawline & forehead' },
  { id: 'round', label: 'Round', cue: 'Similar width & length, soft curves' },
  { id: 'diamond', label: 'Diamond', cue: 'Widest cheekbones, tapered chin' },
  { id: 'oblong_long', label: 'Oblong', cue: 'Noticeably longer than cheek width' },
];

export const VisualCalibrationCard: React.FC<{
  profile: StyleProfile;
  onUpdate: (patch: Partial<StyleProfile>) => void;
  onClose?: () => void;
}> = ({ profile, onUpdate, onClose }) => {
  const activeHex =
    MONK_SKIN_TONES.find((t) => t.level === profile.skinToneMst)?.hex ?? '#D7A98C';

  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>VISUAL CALIBRATION · ZERO PHOTOS</Text>
          <Text style={styles.title}>Skin Tone, Undertone &amp; Face</Text>
        </View>
        {onClose ? (
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.linkText}>Done</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.subHeading}>1. MONK SKIN TONE (MST 1–10)</Text>
      <View style={styles.mstRow}>
        {MONK_SKIN_TONES.map((tone) => {
          const active = profile.skinToneMst === tone.level;
          return (
            <TouchableOpacity
              key={tone.level}
              onPress={() => onUpdate({ skinToneMst: tone.level as MonkSkinTone })}
              style={[
                styles.mstTile,
                { backgroundColor: tone.hex },
                active && { borderColor: LG.sapphire, borderWidth: 2.5 },
              ]}
            />
          );
        })}
      </View>

      <Text style={styles.subHeading}>2. JEWELRY &amp; WHITE COMPARISON (UNDERTONE)</Text>
      <View style={{ gap: 8 }}>
        {UNDERTONE_CARDS.map((card) => {
          const active = profile.skinUndertone === card.id;
          return (
            <TouchableOpacity
              key={card.id}
              onPress={() => onUpdate({ skinUndertone: card.id })}
              style={[
                styles.undertoneCard,
                active && { borderColor: LG.sapphire, backgroundColor: LG.sapphireSoft },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.boldSub}>{card.title}</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <SwatchDot hex={activeHex} size={16} />
                  <SwatchDot hex={card.metalHex} size={16} />
                  <SwatchDot hex={card.whiteHex} size={16} />
                </View>
              </View>
              <Text style={styles.microBlue}>
                {card.metal} · {card.whiteSample}
              </Text>
              <Text style={styles.copy}>{card.cue}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.subHeading}>3. FACE SHAPE LANDMARKS</Text>
      <View style={styles.wrapRow}>
        {FACE_SHAPES.map((fs) => {
          const active = profile.faceShape === fs.id;
          return (
            <TouchableOpacity
              key={fs.id}
              onPress={() => onUpdate({ faceShape: fs.id })}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{fs.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {profile.faceShape ? (
        <Text style={styles.copy}>
          {FACE_SHAPES.find((f) => f.id === profile.faceShape)?.cue}
        </Text>
      ) : null}
    </View>
  );
};

export const OutfitDetailModal: React.FC<{
  look: OutfitRecommendation | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSwapSlot: (lookId: string, slot: GarmentSlot, nextItemId: string) => void;
}> = ({ look, currency, onClose, onSwapSlot }) => {
  if (!look) return null;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>FULL LOOK BREAKDOWN · 0-TOKEN ENGINE</Text>
              <Text style={styles.title}>{look.title}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.linkText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ marginTop: 12 }} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
            <View style={styles.infoBox}>
              <Text style={styles.boldSub}>Why It Works</Text>
              <Text style={styles.copy}>{look.explanation.whyItWorks}</Text>
              <Text style={[styles.boldSub, { marginTop: 8 }]}>Fit &amp; Proportion</Text>
              <Text style={styles.copy}>{look.explanation.fitAndComfortNote}</Text>
              <Text style={[styles.boldSub, { marginTop: 8 }]}>Grooming Bridge</Text>
              <Text style={styles.copy}>{look.explanation.groomingBridge}</Text>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.boldSub}>Weighted Match Score ({look.scoreBreakdown.weightedTotal}/100)</Text>
              <Text style={styles.copy}>
                Style {look.scoreBreakdown.style} · Occasion {look.scoreBreakdown.occasion} · Budget{' '}
                {look.scoreBreakdown.budget} · Fit/Climate {look.scoreBreakdown.fitAndClimate} · Color{' '}
                {look.scoreBreakdown.colorHarmony}
              </Text>
            </View>

            <Text style={styles.subHeading}>SWAP ITEMS BY SLOT</Text>
            {look.slots.map((slot) => (
              <View key={slot.slot} style={styles.infoBox}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <SwatchDot hex={slot.colorHex} size={14} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.microMuted}>{SLOT_LABELS[slot.slot]}</Text>
                      <Text style={styles.boldSub}>{slot.name}</Text>
                    </View>
                  </View>
                  <Text style={slot.isOwned ? styles.ownedTag : styles.buyTag}>
                    {slot.isOwned
                      ? 'OWNED · ₹0'
                      : `Est. ${formatMoney(slot.estimatedPriceInr, currency)}`}
                  </Text>
                </View>

                {slot.alternatives.length > 0 && (
                  <View style={styles.wrapRow}>
                    {slot.alternatives.map((alt) => (
                      <TouchableOpacity
                        key={alt.itemId}
                        onPress={() => onSwapSlot(look.id, slot.slot, alt.itemId)}
                        style={styles.altChip}
                      >
                        <SwatchDot hex={alt.colorHex} size={10} />
                        <Text style={styles.altChipText} numberOfLines={1}>
                          Swap: {alt.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const BETA_WTP_TIERS = [
  { id: 'in_99', label: 'India · ₹99 / mo' },
  { id: 'in_199', label: 'India · ₹199 / mo' },
  { id: 'intl_299', label: 'Global · $2.99 / mo' },
  { id: 'intl_499', label: 'Global · $4.99 / mo' },
];

export const ProUpgradeModal: React.FC<{
  visible: boolean;
  closetCount: number;
  onClose: () => void;
}> = ({ visible, closetCount, onClose }) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [selectedWtp, setSelectedWtp] = useState<string | null>(null);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.eyebrow}>HYBRID VALUE MODEL</Text>
              <Text style={styles.title}>STYLIQ Free vs. Pro</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.linkText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ marginTop: 12 }} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
            <View style={styles.wrapRow}>
              <TouchableOpacity
                onPress={() => setBilling('monthly')}
                style={[styles.chip, billing === 'monthly' && styles.chipActive]}
              >
                <Text style={[styles.chipText, billing === 'monthly' && styles.chipTextActive]}>
                  Monthly · ₹149/mo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setBilling('annual')}
                style={[styles.chip, billing === 'annual' && styles.chipActive]}
              >
                <Text style={[styles.chipText, billing === 'annual' && styles.chipTextActive]}>
                  Annual · ₹999/yr (Save 44%)
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.boldSub}>Free Tier (₹0 forever)</Text>
              <Text style={styles.copy}>
                • Everyday casual look + grooming sync{'\n'}• Visual Color IQ calibration{'\n'}• Up
                to 15 Closet items ({closetCount}/15 used){'\n'}• Standard Shop Smart deep links
              </Text>
            </View>

            <View style={[styles.infoBox, { borderColor: LG.sapphire, backgroundColor: LG.sapphireSoft }]}>
              <Text style={[styles.boldSub, { color: LG.sapphire }]}>
                STYLIQ Pro ({billing === 'monthly' ? '₹149 / mo' : '₹999 / yr'})
              </Text>
              <Text style={styles.copy}>
                • Unlimited Closet digitization{'\n'}• Occasion Styling (Date, Wedding, Interview){'\n'}•
                Seasonal Capsule Planner{'\n'}• Price-drop alerts on saved items
              </Text>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.boldSub}>Beta Pricing Experiment (Optional)</Text>
              <Text style={styles.copy}>Which tier feels fair after free beta?</Text>
              <View style={styles.wrapRow}>
                {BETA_WTP_TIERS.map((t) => {
                  const active = selectedWtp === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      onPress={() => {
                        setSelectedWtp(t.id);
                        trackBetaEvent('beta_wtp_selected', t.id);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {selectedWtp ? (
                <Text style={[styles.copy, { color: LG.green, fontWeight: '700' }]}>
                  Thanks — recorded locally (zero payment collected).
                </Text>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const HowItWorksModal: React.FC<{
  visible: boolean;
  initialTab: 'how' | 'privacy';
  onClose: () => void;
}> = ({ visible, initialTab, onClose }) => {
  const [section, setSection] = useState<'how' | 'privacy'>(initialTab);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>
              {section === 'how' ? 'How STYLIQ Works' : 'Privacy & DPDP Notice'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.linkText}>Close</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.wrapRow}>
            <TouchableOpacity
              onPress={() => setSection('how')}
              style={[styles.chip, section === 'how' && styles.chipActive]}
            >
              <Text style={[styles.chipText, section === 'how' && styles.chipTextActive]}>
                How It Works
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSection('privacy')}
              style={[styles.chip, section === 'privacy' && styles.chipActive]}
            >
              <Text style={[styles.chipText, section === 'privacy' && styles.chipTextActive]}>
                Privacy &amp; Ethics
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ marginTop: 12 }} contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
            {section === 'how' ? (
              <>
                <View style={styles.infoBox}>
                  <Text style={styles.microBlue}>01. DECODE YOUR BLUEPRINT</Text>
                  <Text style={styles.boldSub}>Visual Calibration Without Uploads</Text>
                  <Text style={styles.copy}>
                    Match Monk Skin Tone, Jewelry/White undertone, and Face Shape silhouettes in 60 seconds with zero mandatory photos.
                  </Text>
                </View>
                <View style={styles.infoBox}>
                  <Text style={styles.microBlue}>02. PAIR FASHION × GROOMING</Text>
                  <Text style={styles.boldSub}>Dual-Engine Today’s Brief</Text>
                  <Text style={styles.copy}>
                    Every outfit formula syncs Color IQ swatches with a 2-minute hair, skincare, and scent routine matched to weather and time of day.
                  </Text>
                </View>
                <View style={styles.infoBox}>
                  <Text style={styles.microBlue}>03. SHOP SMART, PAY LESS</Text>
                  <Text style={styles.boldSub}>1-Item Gap-Fill + Indian Marketplaces</Text>
                  <Text style={styles.copy}>
                    Reuse owned Closet pieces first, then browse pre-filtered budget links across Flipkart, Amazon.in, Myntra, AJIO, Snitch, and Bonkers Corner.
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.infoBox}>
                <Text style={styles.microBlue}>DPDP ACT 2023 &amp; PRODUCT ETHICS</Text>
                <Text style={styles.copy}>
                  • Adults 18+ only.{'\n'}• Zero attractiveness scores, body shaming, skin-lightening advice, or medical diagnoses.{'\n'}• Zero mandatory photos or raw image storage.{'\n'}• Full JSON export and local/account reset controls available in the Account tab.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const ExportJsonModal: React.FC<{
  visible: boolean;
  jsonString: string;
  onClose: () => void;
}> = ({ visible, jsonString, onClose }) => (
  <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View style={styles.sheet}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>Your Data Export (JSON)</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.linkText}>Close</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={[styles.infoBox, { marginTop: 12, maxHeight: 340 }]}>
          <Text style={styles.monoText}>{jsonString}</Text>
        </ScrollView>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: LG.bg,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: LG.border,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.3, color: LG.sapphire },
  title: { fontSize: 19, fontWeight: '800', color: LG.ink, marginTop: 2 },
  boldSub: { fontSize: 13, fontWeight: '700', color: LG.ink },
  copy: { fontSize: 12, lineHeight: 18, color: LG.slate, marginTop: 3 },
  microBlue: { fontSize: 11, fontWeight: '700', color: LG.sapphire, marginTop: 4 },
  microMuted: { fontSize: 10, color: LG.slate },
  subHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: LG.sapphire,
    marginTop: 14,
    marginBottom: 6,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  linkText: { fontSize: 12, fontWeight: '700', color: LG.sapphire },
  mstRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mstTile: { width: '18%', height: 32, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' },
  undertoneCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.mist,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: LG.border,
    backgroundColor: LG.mist,
  },
  chipActive: { backgroundColor: LG.sapphire, borderColor: LG.sapphire },
  chipText: { fontSize: 12, fontWeight: '600', color: LG.ink },
  chipTextActive: { color: '#FFFFFF' },
  backdrop: { flex: 1, backgroundColor: 'rgba(9,9,11,0.45)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '85%',
    backgroundColor: LG.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
  },
  infoBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: LG.mist,
    borderWidth: 1,
    borderColor: LG.border,
  },
  ownedTag: { fontSize: 10, fontWeight: '800', color: LG.green },
  buyTag: { fontSize: 10, fontWeight: '800', color: LG.sapphire },
  altChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: LG.bg,
    borderWidth: 1,
    borderColor: LG.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: '100%',
  },
  altChipText: { fontSize: 11, fontWeight: '600', color: LG.ink },
  monoText: { fontFamily: 'monospace', fontSize: 11, color: LG.ink },
});
