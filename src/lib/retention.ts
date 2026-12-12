import {
  DailyBriefContext,
  GarmentSlot,
  LinkMismatchReport,
  OutfitRecommendation,
  StarterCapsulePreset,
  WornHistoryEntry,
} from '../types/styliq';

const WORN_HISTORY_KEY = 'styliq_worn_history_v1';
const DAILY_CONTEXT_KEY = 'styliq_daily_context_v1';
const MISMATCH_REPORTS_KEY = 'styliq_mismatch_reports_v1';

export const STARTER_CAPSULE_PRESETS: StarterCapsulePreset[] = [
  {
    id: 'preset_white_tee',
    label: 'Heavyweight White Crew Tee',
    item: {
      name: 'Heavyweight White Crew Tee',
      slot: 'top',
      colorFamily: 'White',
      colorHex: '#FFFFFF',
      fabric: '240gsm Combed Cotton',
      fit: 'relaxed',
      formality: 2,
      climateTags: ['hot_humid', 'dry_heat', 'moderate'],
      estimatedValueInr: 799,
      wearCount: 0,
      notes: '1-tap starter capsule essential',
    },
  },
  {
    id: 'preset_slate_chinos',
    label: 'Relaxed Slate Chinos',
    item: {
      name: 'Relaxed Slate Chinos',
      slot: 'bottom',
      colorFamily: 'Cool Slate',
      colorHex: '#525866',
      fabric: 'Stretch Cotton Twill',
      fit: 'relaxed',
      formality: 3,
      climateTags: ['hot_humid', 'moderate', 'monsoon'],
      estimatedValueInr: 1499,
      wearCount: 0,
      notes: '1-tap starter capsule essential',
    },
  },
  {
    id: 'preset_charcoal_cargos',
    label: 'Charcoal Relaxed Cargos',
    item: {
      name: 'Charcoal Relaxed Cargos',
      slot: 'bottom',
      colorFamily: 'Charcoal',
      colorHex: '#1F2937',
      fabric: 'Ripstop Cotton Blend',
      fit: 'relaxed',
      formality: 2,
      climateTags: ['moderate', 'monsoon', 'cold'],
      estimatedValueInr: 1699,
      wearCount: 0,
      notes: '1-tap starter capsule essential',
    },
  },
  {
    id: 'preset_white_sneakers',
    label: 'Clean White Sneakers',
    item: {
      name: 'Clean White Sneakers',
      slot: 'footwear',
      colorFamily: 'White',
      colorHex: '#F8FAFC',
      fabric: 'Matte Synthetic Leather',
      fit: 'tailored',
      formality: 2,
      climateTags: ['hot_humid', 'dry_heat', 'moderate', 'cold'],
      estimatedValueInr: 1999,
      wearCount: 0,
      notes: '1-tap starter capsule essential',
    },
  },
  {
    id: 'preset_overshirt',
    label: 'Unstructured Cotton Overshirt',
    item: {
      name: 'Unstructured Cotton Overshirt',
      slot: 'layer',
      colorFamily: 'Sand',
      colorHex: '#EAE6DF',
      fabric: 'Breathable Cotton Twill',
      fit: 'relaxed',
      formality: 3,
      climateTags: ['moderate', 'cold', 'dry_heat'],
      estimatedValueInr: 1799,
      wearCount: 0,
      notes: '1-tap starter capsule essential',
    },
  },
];

function getSafeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadWornHistory(): WornHistoryEntry[] {
  try {
    const store = getSafeStorage();
    const raw = store?.getItem(WORN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWornHistory(entries: WornHistoryEntry[]): void {
  try {
    getSafeStorage()?.setItem(WORN_HISTORY_KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}

export function loadDailyContext(): DailyBriefContext {
  try {
    const raw = getSafeStorage()?.getItem(DAILY_CONTEXT_KEY);
    if (!raw) return { timeOfDay: 'daytime', weather: 'warm_humid' };
    const parsed = JSON.parse(raw);
    return {
      timeOfDay: parsed?.timeOfDay === 'evening' ? 'evening' : 'daytime',
      weather: parsed?.weather === 'cool_indoor' ? 'cool_indoor' : 'warm_humid',
    };
  } catch {
    return { timeOfDay: 'daytime', weather: 'warm_humid' };
  }
}

export function saveDailyContext(ctx: DailyBriefContext): void {
  try {
    getSafeStorage()?.setItem(DAILY_CONTEXT_KEY, JSON.stringify(ctx));
  } catch {
    // ignore storage errors
  }
}

export function loadMismatchReports(): LinkMismatchReport[] {
  try {
    const raw = getSafeStorage()?.getItem(MISMATCH_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMismatchReports(reports: LinkMismatchReport[]): void {
  try {
    getSafeStorage()?.setItem(MISMATCH_REPORTS_KEY, JSON.stringify(reports.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

export function getLastWornForTemplate(
  templateId: string,
  history: WornHistoryEntry[]
): WornHistoryEntry | undefined {
  return history.find((h) => h.templateId === templateId);
}

export function getRotationBadgeText(
  templateId: string,
  history: WornHistoryEntry[]
): { text: string; wornToday: boolean } {
  const entry = getLastWornForTemplate(templateId, history);
  if (!entry) {
    return { text: 'Fresh rotation · Ready today', wornToday: false };
  }
  const wornDate = new Date(entry.wornAt);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - wornDate.getTime()) / (1000 * 60 * 60 * 24));
  const isSameDay = wornDate.toDateString() === now.toDateString();

  if (isSameDay || diffDays === 0) {
    return { text: 'Worn today · Deprioritized next brief', wornToday: true };
  }
  if (diffDays === 1) {
    return { text: 'Worn yesterday · Cooling down', wornToday: false };
  }
  return { text: `Fresh rotation · ${diffDays} days since worn`, wornToday: false };
}

/**
 * Automatically deprioritizes recently worn combinations so Today's Brief stays fresh.
 */
export function sortRecommendationsByRotation(
  recs: OutfitRecommendation[],
  history: WornHistoryEntry[]
): OutfitRecommendation[] {
  if (history.length === 0) return recs;
  return [...recs].sort((a, b) => {
    const aEntry = getLastWornForTemplate(a.templateId, history);
    const bEntry = getLastWornForTemplate(b.templateId, history);
    if (!aEntry && bEntry) return -1;
    if (aEntry && !bEntry) return 1;
    if (aEntry && bEntry) {
      return new Date(aEntry.wornAt).getTime() - new Date(bEntry.wornAt).getTime();
    }
    return 0;
  });
}

export function buildBackupArchetypeOptions(itemName: string, slot: GarmentSlot): string[] {
  const base = itemName.trim();
  if (slot === 'top') {
    return [base, 'Relaxed Drop-Shoulder Cotton Tee', 'Breathable Solid Linen-Blend Shirt'];
  }
  if (slot === 'bottom') {
    return [base, 'Relaxed Straight-Fit Chinos', 'Charcoal Utility Cargo Trousers'];
  }
  if (slot === 'layer') {
    return [base, 'Unstructured Cotton Twill Overshirt', 'Lightweight Zip Utility Jacket'];
  }
  if (slot === 'footwear') {
    return [base, 'Clean Minimalist Low-Top Sneakers', 'Matte Suede Everyday Loafers'];
  }
  return [base, 'Minimalist Brushed Steel Watch', 'Structured Everyday Crossbody'];
}
