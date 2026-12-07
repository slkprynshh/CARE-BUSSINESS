import { SAMPLE_STARTER_WARDROBE } from '../data/catalog';
import { INITIAL_PHASE0_TASKS } from '../data/phase0Data';
import {
  ConsentRecord,
  CurrencyCode,
  FeedbackEntry,
  Phase0Task,
  SavedOutfit,
  StyleProfile,
  UsageLedgerEntry,
  WaitlistEntry,
  WardrobeItem,
} from '../types/styliq';

const STORAGE_KEYS = {
  profile: 'styliq_preview_profile_v1',
  consents: 'styliq_preview_consents_v1',
  wardrobe: 'styliq_preview_wardrobe_v1',
  saved: 'styliq_preview_saved_v1',
  feedback: 'styliq_preview_feedback_v1',
  ledger: 'styliq_preview_ledger_v1',
  phase0: 'styliq_preview_phase0_v1',
  waitlist: 'styliq_preview_waitlist_v1',
} as const;

export const DEFAULT_PROFILE: StyleProfile = {
  displayName: 'Guest',
  isAdultConfirmed: false,
  onboardingCompleted: false,
  presentation: 'menswear',
  styleArchetypes: ['minimalist', 'smart_casual'],
  preferredFits: ['relaxed', 'tailored'],
  comfortBoundaries: [],
  preferredColors: ['White', 'Indigo', 'Charcoal', 'Stone'],
  avoidColors: [],
  climateZone: 'hot_humid',
  regionLabel: 'Vadodara, India',
  defaultBudgetInr: 3500,
  currency: 'INR',
  unitSystem: 'metric',
  language: 'en-IN',
  hairType: 'wavy',
  hairDensity: 'prefer_not_to_say',
  hairLength: 'prefer_not_to_say',
  facialHairPref: 'trimmed_beard',
  bodyBuild: 'prefer_not_to_say',
  silhouetteBalance: 'prefer_not_to_say',
  torsoLegBalance: 'prefer_not_to_say',
  heightBracket: 'prefer_not_to_say',
  faceShape: 'prefer_not_to_say',
  eyewearPref: 'prefer_not_to_say',
  skinType: 'prefer_not_to_say',
  skinToneMst: undefined,
  skinUndertone: 'prefer_not_to_say',
  sunResponse: 'prefer_not_to_say',
  skinSensitivities: [],
  updatedAt: new Date().toISOString(),
};

export function createDefaultConsents(): ConsentRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'con-adult',
      consentType: 'adult_18_plus',
      label: 'I confirm I am 18 years or older.',
      policyVersion: '2026-dpdp-1.0',
      granted: false,
      recordedAt: now,
      required: true,
    },
    {
      id: 'con-terms',
      consentType: 'terms_privacy',
      label:
        'I have read and agree to the Privacy Policy & DPDP Act 2023 Notice for saving and processing my styling preferences.',
      policyVersion: '2026-dpdp-1.0',
      granted: false,
      recordedAt: now,
      required: true,
    },
    {
      id: 'con-personalize',
      consentType: 'profile_personalization',
      label: 'Use my style preferences, colors, and feedback to personalize outfit and grooming suggestions.',
      policyVersion: '2026-dpdp-1.0',
      granted: true,
      recordedAt: now,
    },
    {
      id: 'con-ai',
      consentType: 'ai_text_processing',
      label:
        'Allow server-side AI outfit curation and cross-store product search using anonymized preferences (never shares your name, email, or photos).',
      policyVersion: '2026-dpdp-1.0',
      granted: false,
      recordedAt: now,
    },
    {
      id: 'con-photo',
      consentType: 'photo_color_analysis',
      label:
        'Allow temporary, one-time AI analysis of an optional uploaded photo solely for skin-tone/undertone color harmony (never stored, logged, or scored).',
      policyVersion: '2026-dpdp-1.0',
      granted: false,
      recordedAt: now,
    },
    {
      id: 'con-analytics',
      consentType: 'product_analytics',
      label: 'Keep a local on-device activity log of engine latency and model calls.',
      policyVersion: '2026-dpdp-1.0',
      granted: false,
      recordedAt: now,
    },
  ];
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully in private browsing
  }
}

export const loadProfile = (): StyleProfile => ({
  ...DEFAULT_PROFILE,
  ...safeRead<Partial<StyleProfile>>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
});
export const saveProfile = (p: StyleProfile): void => safeWrite(STORAGE_KEYS.profile, p);

export const loadConsents = (): ConsentRecord[] => {
  const defaults = createDefaultConsents();
  const saved = safeRead<ConsentRecord[] | null>(STORAGE_KEYS.consents, null);
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  const byType = new Map(saved.map((c) => [c.consentType, c]));
  return defaults.map((def) => {
    const existing = byType.get(def.consentType);
    if (!existing) return def;
    return {
      ...def,
      granted: Boolean(existing.granted),
      recordedAt: existing.recordedAt || def.recordedAt,
    };
  });
};
export const saveConsents = (c: ConsentRecord[]): void => safeWrite(STORAGE_KEYS.consents, c);

export const loadWardrobe = (): WardrobeItem[] => safeRead(STORAGE_KEYS.wardrobe, SAMPLE_STARTER_WARDROBE);
export const saveWardrobe = (w: WardrobeItem[]): void => safeWrite(STORAGE_KEYS.wardrobe, w);

export const loadSavedOutfits = (): SavedOutfit[] => safeRead(STORAGE_KEYS.saved, []);
export const saveSavedOutfits = (s: SavedOutfit[]): void => safeWrite(STORAGE_KEYS.saved, s);

export const loadFeedback = (): FeedbackEntry[] => safeRead(STORAGE_KEYS.feedback, []);
export const saveFeedback = (f: FeedbackEntry[]): void => safeWrite(STORAGE_KEYS.feedback, f);

export const loadLedger = (): UsageLedgerEntry[] => safeRead(STORAGE_KEYS.ledger, []);
export const saveLedger = (l: UsageLedgerEntry[]): void => safeWrite(STORAGE_KEYS.ledger, l.slice(0, 60));

export const loadPhase0Tasks = (): Phase0Task[] => safeRead(STORAGE_KEYS.phase0, INITIAL_PHASE0_TASKS);
export const savePhase0Tasks = (t: Phase0Task[]): void => safeWrite(STORAGE_KEYS.phase0, t);

export const loadWaitlist = (): WaitlistEntry[] => safeRead(STORAGE_KEYS.waitlist, []);
export const saveWaitlist = (w: WaitlistEntry[]): void => safeWrite(STORAGE_KEYS.waitlist, w);

export function clearAllUserData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function exportUserDataJson(snapshot: {
  profile: StyleProfile;
  consents: ConsentRecord[];
  wardrobe: WardrobeItem[];
  savedOutfits: SavedOutfit[];
  feedback: FeedbackEntry[];
  usageLedger: UsageLedgerEntry[];
}): void {
  const payload = {
    schema: 'styliq.user_export.v1',
    exportedAtUtc: new Date().toISOString(),
    notice: 'Exported from STYLIQ Local Preview Adapter. Prices are estimates.',
    ...snapshot,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `styliq-data-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Illustrative preview conversion rates (clearly labeled as estimated conversions, not live FX)
const FX_RATES: Record<CurrencyCode, { symbol: string; divisorFromInr: number; locale: string }> = {
  INR: { symbol: '₹', divisorFromInr: 1, locale: 'en-IN' },
  USD: { symbol: '$', divisorFromInr: 84, locale: 'en-US' },
  GBP: { symbol: '£', divisorFromInr: 106, locale: 'en-GB' },
  AED: { symbol: 'AED ', divisorFromInr: 23, locale: 'en-AE' },
};

export function formatMoney(amountInr: number, currency: CurrencyCode): string {
  const fx = FX_RATES[currency] ?? FX_RATES.INR;
  const converted = currency === 'INR' ? Math.round(amountInr) : Math.round(amountInr / fx.divisorFromInr);
  return `${fx.symbol}${converted.toLocaleString(fx.locale)}`;
}

export function formatHeight(heightCm: number | undefined, unit: 'metric' | 'imperial'): string {
  if (!heightCm) return 'Not set';
  if (unit === 'metric') return `${heightCm} cm`;
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export const SLOT_LABELS: Record<string, string> = {
  top: 'Top',
  bottom: 'Bottom',
  layer: 'Layer',
  footwear: 'Footwear',
  accessory: 'Accessory',
};
