import { generateThreeOutfits } from './stylingEngine';
import {
  FeedbackEntry,
  OutfitRecommendation,
  StyleProfile,
  StylingRequest,
  WardrobeItem,
} from '../types/styliq';

export const ENGINE_VERSION = '1.1.0-kb';
export const DATASET_VERSION = '2026.12.1';

export type RequestRouteType =
  | 'routine_outfit'
  | 'piece_remix'
  | 'color_harmony'
  | 'conversational_creative';

export interface RoutedRecommendationResult {
  engineVersion: string;
  datasetVersion: string;
  routeType: RequestRouteType;
  routedInternally: boolean;
  cacheHit: boolean;
  llmTokensUsed: number;
  estimatedCostInr: number;
  latencyMs: number;
  qualityGatePassed: boolean;
  recommendations: OutfitRecommendation[];
  budgetRelaxationHintInr?: number;
  excludedForBudgetCount: number;
}

interface CacheEntry {
  engineVersion: string;
  datasetVersion: string;
  result: Omit<RoutedRecommendationResult, 'cacheHit' | 'latencyMs'>;
}

const FORBIDDEN_OUTPUT_PATTERNS: RegExp[] = [
  /\b\d+(\.\d+)?\s*\/\s*10\b/i,
  /\battractiveness\s+score\b/i,
  /\bskin\s*(lightening|whitening|bleach|fairness\s+cream)\b/i,
  /\bflattering\s+for\s+(fat|chubby|skinny|ugly)\b/i,
  /\bdiagnos(e|is)\b|\bprescrib(e|ed|ing)\b/i,
];

function passesSafetyTextCheck(text: string): boolean {
  return !FORBIDDEN_OUTPUT_PATTERNS.some((p) => p.test(text));
}

const MAX_CACHE_ENTRIES = 64;
const recommendationCache = new Map<string, CacheEntry>();

function buildCacheKey(
  profile: StyleProfile,
  wardrobe: WardrobeItem[],
  request: StylingRequest,
  feedback: FeedbackEntry[]
): string {
  const wardrobeSig = wardrobe
    .map((w) => `${w.id}:${w.slot}:${w.colorFamily}:${w.fit}`)
    .sort()
    .join('|');
  const feedbackSig = feedback
    .slice(-10)
    .map((f) => `${f.recommendationId}:${f.sentiment}:${f.reason}`)
    .join('|');

  return JSON.stringify({
    v: `${ENGINE_VERSION}:${DATASET_VERSION}`,
    p: {
      pres: profile.presentation,
      styles: [...profile.styleArchetypes].sort(),
      colors: [...profile.preferredColors].sort(),
      avoid: [...profile.avoidColors].sort(),
      bounds: [...profile.comfortBoundaries].sort(),
      sens: [...(profile.skinSensitivities ?? [])].sort(),
      build: profile.bodyBuild,
      tone: profile.skinUndertone,
    },
    r: request,
    w: wardrobeSig,
    f: feedbackSig,
  });
}

/**
 * 10-step Intelligent Request Router:
 * 1. Validate request -> 2. Classify -> 3. Version-aware cache ->
 * 4. Retrieve KB -> 5. Hard constraints -> 6. Rank -> 7. Template explanations ->
 * 8. Quality & safety gate -> 9. Return with 0-token telemetry -> 10. Reserve LLM for creative/explicit AI only.
 */
export function routeStylingRequest(params: {
  profile: StyleProfile;
  wardrobe: WardrobeItem[];
  request: StylingRequest;
  feedbackHistory: FeedbackEntry[];
}): RoutedRecommendationResult {
  const startedAt = performance.now();

  // 1. Validate & sanitize request bounds
  const safeBudget = Number.isFinite(params.request.hardBudgetInr)
    ? Math.max(0, Math.round(params.request.hardBudgetInr))
    : 0;
  const normalizedRequest: StylingRequest = {
    ...params.request,
    hardBudgetInr: safeBudget,
    contextNote: (params.request.contextNote || '').trim().slice(0, 240),
  };

  // 2. Classify request
  const routeType: RequestRouteType = 'routine_outfit';

  // 3. Check version-aware cache
  const cacheKey = buildCacheKey(
    params.profile,
    params.wardrobe,
    normalizedRequest,
    params.feedbackHistory
  );
  const cached = recommendationCache.get(cacheKey);
  if (
    cached &&
    cached.engineVersion === ENGINE_VERSION &&
    cached.datasetVersion === DATASET_VERSION
  ) {
    return {
      ...cached.result,
      cacheHit: true,
      latencyMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  // 4-7. Deterministic KB retrieval, hard constraints, ranking & template explanations
  const generated = generateThreeOutfits(
    normalizedRequest,
    params.profile,
    params.wardrobe,
    params.feedbackHistory
  );

  // 8. Validate recommendation quality (0 budget violations + 0 safety violations)
  const budgetValid = generated.recommendations.every(
    (rec) => rec.incrementalCostInr <= normalizedRequest.hardBudgetInr
  );
  const safetyValid = generated.recommendations.every((rec) =>
    passesSafetyTextCheck(
      `${rec.title} ${rec.explanation.whyItWorks} ${rec.explanation.confidenceNote}`
    )
  );

  const payload: Omit<RoutedRecommendationResult, 'cacheHit' | 'latencyMs'> = {
    engineVersion: ENGINE_VERSION,
    datasetVersion: DATASET_VERSION,
    routeType,
    routedInternally: true,
    llmTokensUsed: 0,
    estimatedCostInr: 0,
    qualityGatePassed: budgetValid && safetyValid,
    recommendations: generated.recommendations,
    budgetRelaxationHintInr: generated.budgetRelaxationHintInr,
    excludedForBudgetCount: generated.excludedForBudgetCount,
  };

  if (recommendationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recommendationCache.keys().next().value;
    if (oldestKey) recommendationCache.delete(oldestKey);
  }
  recommendationCache.set(cacheKey, {
    engineVersion: ENGINE_VERSION,
    datasetVersion: DATASET_VERSION,
    result: payload,
  });

  // 9. Return deterministic result with zero external LLM token usage
  return {
    ...payload,
    cacheHit: false,
    latencyMs: Number((performance.now() - startedAt).toFixed(2)),
  };
}
