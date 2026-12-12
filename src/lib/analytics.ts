export type BetaEventName =
  | 'onboarding_completed'
  | 'first_useful_look'
  | 'worn_today'
  | 'usefulness_checkin'
  | 'gap_fill_click'
  | 'price_stock_mismatch'
  | 'starter_preset_added'
  | 'beta_wtp_selected';

export interface BetaAnalyticsEvent {
  id: string;
  name: BetaEventName;
  outcome?: string;
  occurredAt: string;
}

const ANALYTICS_KEY = 'styliq_beta_events_v1';

let inMemoryEvents: BetaAnalyticsEvent[] = [];

function getSafeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadBetaEvents(): BetaAnalyticsEvent[] {
  try {
    const store = getSafeStorage();
    if (!store) return inMemoryEvents;
    const raw = store.getItem(ANALYTICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return inMemoryEvents;
  }
}

/**
 * Privacy-safe event logger: records only aggregate funnel/outcome keys, never raw user photos, emails, or PII.
 */
export function trackBetaEvent(name: BetaEventName, outcome?: string): void {
  try {
    const next: BetaAnalyticsEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      outcome,
      occurredAt: new Date().toISOString(),
    };
    const existing = loadBetaEvents();
    const updated = [next, ...existing].slice(0, 200);
    inMemoryEvents = updated;
    getSafeStorage()?.setItem(ANALYTICS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function getBetaFunnelSummary() {
  const events = loadBetaEvents();
  const count = (name: BetaEventName) => events.filter((e) => e.name === name).length;
  const usefulCount = events.filter(
    (e) => e.name === 'usefulness_checkin' && e.outcome === 'useful'
  ).length;
  const checkinTotal = count('usefulness_checkin');

  return {
    totalEvents: events.length,
    onboardingCompleted: count('onboarding_completed'),
    wornTodayCount: count('worn_today'),
    checkinTotal,
    usefulRatePct: checkinTotal > 0 ? Math.round((usefulCount / checkinTotal) * 100) : 0,
    gapFillClicks: count('gap_fill_click'),
    mismatchReports: count('price_stock_mismatch'),
    starterPresetsAdded: count('starter_preset_added'),
    wtpSelections: count('beta_wtp_selected'),
  };
}
