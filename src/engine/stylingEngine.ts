import { CATALOG_ITEMS, GROOMING_PROTOCOLS, OUTFIT_TEMPLATES } from '../data/catalog';
import {
  CatalogItem,
  ClimateZone,
  ColorMatchResult,
  ColorPaletteSuggestion,
  FeedbackEntry,
  GarmentSlot,
  GroomingProtocol,
  MonkSkinTone,
  OccasionId,
  OutfitRecommendation,
  OutfitTemplate,
  PieceRemixOption,
  PieceRemixResult,
  ResolvedOutfitSlot,
  ScoreBreakdown,
  SkinUndertone,
  StyleProfile,
  StylingRequest,
  WardrobeItem,
} from '../types/styliq';

/**
 * STYLIQ Deterministic Styling Engine (v0.1 Preview Adapter)
 * Pipeline:
 * 1. Structured input
 * 2. Hard filters (presentation, comfort boundaries, avoid colors, STRICT incremental budget ceiling)
 * 3. Candidate retrieval & heuristic ranking (V2 weights, NEVER override hard constraints):
 *    style 25% · fit & comfort 20% · occasion 15% · colour 10% · wardrobe 10% · feedback 10% · climate 5% · trends 5%
 * 4. Diversity filter (3 distinct templates) with reproducible tie-breaking
 * 5. Deterministic safe explanation ready immediately (optionally enriched via server-side Gemini JSON adapter)
 */

const WEIGHTS = {
  style: 0.25,
  fitComfort: 0.2,
  occasion: 0.15,
  colorHarmony: 0.1,
  wardrobeBudget: 0.1,
  feedback: 0.1,
  climate: 0.05,
  trends: 0.05,
} as const;

const HARMONIOUS_NEUTRALS = new Set(['White', 'Ivory', 'Stone', 'Sand', 'Slate', 'Charcoal', 'Black', 'Navy']);

const UNDERTONE_PALETTES: Record<string, Set<string>> = {
  warm: new Set(['Ivory', 'Sand', 'Stone', 'Olive', 'Emerald', 'Burgundy', 'Espresso', 'Indigo']),
  cool: new Set(['White', 'Slate', 'Navy', 'Charcoal', 'Black', 'Emerald', 'Burgundy', 'Sage']),
  olive: new Set(['Ivory', 'Stone', 'Charcoal', 'Navy', 'Olive', 'Emerald', 'Burgundy', 'Espresso', 'Sage']),
  neutral: new Set(['White', 'Ivory', 'Stone', 'Indigo', 'Navy', 'Charcoal', 'Emerald', 'Burgundy', 'Sage']),
};

function passesComfortBoundaries(item: CatalogItem, profile: StyleProfile): boolean {
  const boundaries = profile.comfortBoundaries;
  const sensitivities = profile.skinSensitivities ?? [];
  const flags = item.comfortFlags ?? [];
  if (boundaries.includes('no_sleeveless') && flags.includes('sleeveless')) return false;
  if (
    (boundaries.includes('no_synthetic') || sensitivities.includes('synthetic_fabric')) &&
    flags.includes('synthetic')
  ) {
    return false;
  }
  if (boundaries.includes('no_heavy_layers') && flags.includes('heavy_layer')) return false;
  if (boundaries.includes('no_tight_fits') && item.fit === 'slim') return false;
  if (boundaries.includes('flat_footwear_only') && flags.includes('heels')) return false;
  return true;
}

function buildProportionFitNote(profile: StyleProfile): string {
  const noTight = profile.comfortBoundaries.includes('no_tight_fits');
  const tips: string[] = [];

  switch (profile.bodyBuild) {
    case 'lean_slender':
      tips.push('Textured weaves and light overshirt layering add crisp visual depth.');
      break;
    case 'athletic_muscular':
      tips.push(
        noTight
          ? 'Relaxed breathable weaves with clean shoulder seams drape smoothly without pulling.'
          : 'Breathable stretch-blends and clean tailoring follow shoulder lines comfortably.'
      );
      break;
    case 'average_balanced':
      tips.push('Standard tailored or relaxed blocks keep upper and lower proportions balanced.');
      break;
    case 'broad_solid':
      tips.push('Open necklines, clean vertical tonal lines, and structured breathable fabrics keep the drape crisp.');
      break;
    case 'curvy_full':
      tips.push(
        noTight
          ? 'Fluid, softly skimming cuts with breathable stretch move comfortably without clinging.'
          : 'Fluid drapes and softly defined waistlines follow natural proportions with all-day ease.'
      );
      break;
    default:
      break;
  }

  switch (profile.silhouetteBalance) {
    case 'balanced_h':
      tips.push('Light layering or subtle waist structure adds effortless dimension.');
      break;
    case 'shoulder_dominant_v':
      tips.push('Straight-leg or relaxed trousers balance broader shoulders cleanly.');
      break;
    case 'hip_dominant_a':
      tips.push('Structured collars, open necklines, or crisp upper layers balance lower volume evenly.');
      break;
    case 'waist_defined_x':
      tips.push(
        noTight
          ? 'Softly skimming midsections and fluid hems maintain natural balance without feeling tight.'
          : 'Clean waist alignment or a neat French tuck highlights balanced upper and lower lines.'
      );
      break;
    case 'midsection_focused_o':
      tips.push('Unstructured vertical layers and calm tonal mid-pieces elongate cleanly with room to move.');
      break;
    default:
      break;
  }

  if (profile.torsoLegBalance === 'longer_torso') {
    tips.push('Mid-to-high rise trousers and slightly shorter hems lengthen the leg line.');
  } else if (profile.torsoLegBalance === 'longer_legs') {
    tips.push('Longer untucked tops or relaxed layers keep upper and lower lengths balanced.');
  } else if (
    profile.heightBracket === 'petite_shorter' ||
    (profile.heightCm !== undefined && profile.heightCm <= 165)
  ) {
    tips.push('Tonal color-matching and clean ankle-length hems create an uninterrupted vertical line.');
  } else if (
    profile.heightBracket === 'tall' ||
    (profile.heightCm !== undefined && profile.heightCm >= 183)
  ) {
    tips.push('Contrasting separates, subtle cuffs, or textured layers balance vertical proportions naturally.');
  }

  // Keep concise: at most 2 complementary sentences inside the detail modal
  return tips.slice(0, 2).join(' ');
}

/**
 * Generates modern, comfort-safe volume contrast guidance (e.g., boxy/relaxed top
 * balanced with straight/tailored bottoms, or unstructured layer over clean base).
 * Respects `no_tight_fits` strictly — never suggests body-hugging silhouettes when active.
 */
function buildVolumeContrastNote(slots: ResolvedOutfitSlot[], profile: StyleProfile): string {
  const noTight = profile.comfortBoundaries.includes('no_tight_fits');
  const top = slots.find((s) => s.slot === 'top');
  const bottom = slots.find((s) => s.slot === 'bottom');
  const layer = slots.find((s) => s.slot === 'layer');

  if (layer && top) {
    return noTight
      ? 'Keep the outer layer unbuttoned over a relaxed base for clean vertical movement with zero cling.'
      : 'An open structured layer over a clean base adds modern depth without feeling heavy.';
  }

  if (top && bottom) {
    const topWide = top.fit === 'oversized' || top.fit === 'relaxed';
    const bottomWide = bottom.fit === 'oversized' || bottom.fit === 'relaxed';
    if (topWide && !bottomWide) {
      return 'Relaxed upper volume paired with a cleaner leg line keeps proportions intentional and sharp.';
    }
    if (!topWide && bottomWide) {
      return noTight
        ? 'A clean-draping top over relaxed bottoms creates effortless modern balance with room to move.'
        : 'A neater top tucked or hemmed at the hip balances relaxed trousers for a modern silhouette.';
    }
    if (topWide && bottomWide) {
      return 'Intentional relaxed-on-relaxed volume looks sharpest with crisp cuffs, clean sneakers, or a light half-tuck.';
    }
  }
  return '';
}

function matchesPresentation(tags: string[], presentation: StyleProfile['presentation']): boolean {
  if (presentation === 'fluid' || presentation === 'androgynous') {
    return tags.includes(presentation) || tags.includes('androgynous') || tags.includes('menswear') || tags.includes('womenswear');
  }
  return tags.includes(presentation) || tags.includes('androgynous') || tags.includes('fluid');
}

function matchWardrobeItem(
  slot: GarmentSlot,
  template: OutfitTemplate,
  request: StylingRequest,
  profile: StyleProfile,
  wardrobe: WardrobeItem[]
): WardrobeItem[] {
  if (!request.wardrobeFirst || wardrobe.length === 0) return [];

  const avoid = new Set(profile.avoidColors.map((c) => c.toLowerCase()));
  return wardrobe
    .filter((w) => {
      if (w.slot !== slot) return false;
      if (avoid.has(w.colorFamily.toLowerCase())) return false;
      if (profile.comfortBoundaries.includes('no_tight_fits') && w.fit === 'slim') return false;
      // Allow formality within ±2 so real user closets actually get reused naturally, tighter for formal panel
      const maxGap = template.targetFormality >= 5 ? 1 : 2;
      if (Math.abs(w.formality - template.targetFormality) > maxGap) return false;
      return true;
    })
    .sort((a, b) => {
      const aColorMatch = template.preferredColors.includes(a.colorFamily) ? 2 : HARMONIOUS_NEUTRALS.has(a.colorFamily) ? 1 : 0;
      const bColorMatch = template.preferredColors.includes(b.colorFamily) ? 2 : HARMONIOUS_NEUTRALS.has(b.colorFamily) ? 1 : 0;
      const aClimate = a.climateTags.includes(request.climateZone) ? 1 : 0;
      const bClimate = b.climateTags.includes(request.climateZone) ? 1 : 0;
      const aFormalityDiff = -Math.abs(a.formality - template.targetFormality);
      const bFormalityDiff = -Math.abs(b.formality - template.targetFormality);
      return bColorMatch + bClimate + bFormalityDiff - (aColorMatch + aClimate + aFormalityDiff);
    });
}

function rankCatalogCandidates(
  slot: GarmentSlot,
  template: OutfitTemplate,
  request: StylingRequest,
  profile: StyleProfile,
  excludeCatalogIds?: Set<string>
): CatalogItem[] {
  const avoid = new Set(profile.avoidColors.map((c) => c.toLowerCase()));
  const prefColors = new Set(profile.preferredColors.map((c) => c.toLowerCase()));
  const undertoneSet =
    profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
      ? UNDERTONE_PALETTES[profile.skinUndertone]
      : undefined;
  const isEthnicOccasion =
    request.occasion === 'festive_sangeet' ||
    request.occasion === 'wedding_guest' ||
    template.styleArchetype === 'indo_western' ||
    template.styleArchetype === 'ethnic_contemporary';

  let candidates = CATALOG_ITEMS.filter((item) => {
    if (item.slot !== slot) return false;
    if (!matchesPresentation(item.presentationTags, profile.presentation)) return false;
    if (!passesComfortBoundaries(item, profile)) return false;
    if (avoid.has(item.colorFamily.toLowerCase())) return false;
    // Prevent festive/ethnic accessories (e.g., organza stole) from leaking into non-ethnic casual/work/party looks
    const looksEthnic =
      /stole|dupatta|kurta|juttis|mojari/i.test(item.name) ||
      (item.styleTags.length > 0 &&
        item.styleTags.every((t) => t === 'indo_western' || t === 'ethnic_contemporary'));
    if (looksEthnic && !isEthnicOccasion) return false;
    return true;
  });

  // Relax avoidColors only if zero candidates exist in slot (never relax budget or comfort boundaries)
  if (candidates.length === 0) {
    candidates = CATALOG_ITEMS.filter(
      (item) =>
        item.slot === slot &&
        matchesPresentation(item.presentationTags, profile.presentation) &&
        passesComfortBoundaries(item, profile)
    );
  }

  return candidates.sort((a, b) => {
    const scoreItem = (item: CatalogItem) => {
      let s = 0;
      if (item.occasionTags.includes(request.occasion)) s += 30;
      if (item.climateTags.includes(request.climateZone)) s += 16;
      if (item.styleTags.includes(template.styleArchetype)) s += 18;
      if (template.preferredColors.includes(item.colorFamily)) s += 14;
      if (prefColors.has(item.colorFamily.toLowerCase())) s += 8;
      if (undertoneSet?.has(item.colorFamily)) s += 6;
      if (profile.preferredFits.includes(item.fit)) s += 10;
      if (excludeCatalogIds?.has(item.id)) s -= 65;
      s -= Math.abs(item.formality - template.targetFormality) * 6;
      // Slight boost for lower cost when budget is tight
      if (request.hardBudgetInr <= 2500) {
        s -= item.estimatedPriceInr / 250;
      }
      return s;
    };
    return scoreItem(b) - scoreItem(a);
  });
}

function buildAlternatives(
  chosenId: string,
  ownedMatches: WardrobeItem[],
  catalogMatches: CatalogItem[],
  maxAllowedPrice: number
): ResolvedOutfitSlot['alternatives'] {
  const alts: ResolvedOutfitSlot['alternatives'] = [];

  for (const w of ownedMatches) {
    if (w.id === chosenId) continue;
    alts.push({
      itemId: w.id,
      isOwned: true,
      name: w.name,
      colorFamily: w.colorFamily,
      colorHex: w.colorHex,
      fabric: w.fabric,
      fit: w.fit,
      estimatedPriceInr: 0,
      displayValueInr: w.estimatedValueInr ?? 0,
    });
  }

  for (const c of catalogMatches) {
    if (c.id === chosenId) continue;
    if (c.estimatedPriceInr <= maxAllowedPrice) {
      alts.push({
        itemId: c.id,
        isOwned: false,
        name: c.name,
        colorFamily: c.colorFamily,
        colorHex: c.colorHex,
        fabric: c.fabric,
        fit: c.fit,
        estimatedPriceInr: c.estimatedPriceInr,
        displayValueInr: c.estimatedPriceInr,
      });
    }
  }

  return alts.slice(0, 3);
}

function assembleTemplateUnderBudget(
  template: OutfitTemplate,
  request: StylingRequest,
  profile: StyleProfile,
  wardrobe: WardrobeItem[],
  anchorItem?: WardrobeItem,
  excludeCatalogIds?: Set<string>
): ResolvedOutfitSlot[] | null {
  const budgetCap = Math.max(0, request.hardBudgetInr);

  // Gather candidate pools for required slots
  const requiredPools = template.requiredSlots.map((slot) => ({
    slot,
    owned: matchWardrobeItem(slot, template, request, profile, wardrobe),
    catalog: rankCatalogCandidates(slot, template, request, profile, excludeCatalogIds),
  }));

  // First pass: pick best item per required slot (anchor item locked first, then owned if wardrobeFirst)
  const chosen: Array<{
    slot: GarmentSlot;
    owned?: WardrobeItem;
    catalog?: CatalogItem;
    cost: number;
    ownedPool: WardrobeItem[];
    catalogPool: CatalogItem[];
    locked?: boolean;
  }> = [];

  for (const pool of requiredPools) {
    if (anchorItem && anchorItem.slot === pool.slot) {
      chosen.push({
        slot: pool.slot,
        owned: anchorItem,
        cost: 0,
        ownedPool: [anchorItem, ...pool.owned.filter((w) => w.id !== anchorItem.id)],
        catalogPool: pool.catalog,
        locked: true,
      });
    } else if (pool.owned.length > 0) {
      chosen.push({
        slot: pool.slot,
        owned: pool.owned[0],
        cost: 0,
        ownedPool: pool.owned,
        catalogPool: pool.catalog,
      });
    } else if (pool.catalog.length > 0) {
      chosen.push({
        slot: pool.slot,
        catalog: pool.catalog[0],
        cost: pool.catalog[0].estimatedPriceInr,
        ownedPool: pool.owned,
        catalogPool: pool.catalog,
      });
    } else {
      return null;
    }
  }

  // Hard budget optimization: if over budget, swap most expensive catalog slot down to a cheaper valid candidate
  let currentCost = chosen.reduce((sum, c) => sum + c.cost, 0);
  if (currentCost > budgetCap) {
    let improved = true;
    while (currentCost > budgetCap && improved) {
      improved = false;
      // Sort indexes by cost desc
      const sortedIdx = chosen
        .map((c, idx) => ({ idx, cost: c.cost, isCatalog: !c.owned }))
        .filter((x) => x.isCatalog)
        .sort((a, b) => b.cost - a.cost);

      for (const entry of sortedIdx) {
        const slotPick = chosen[entry.idx];
        const cheaper = slotPick.catalogPool
          .filter((c) => c.estimatedPriceInr < slotPick.cost)
          .sort((a, b) => a.estimatedPriceInr - b.estimatedPriceInr)[0];
        if (cheaper) {
          currentCost -= slotPick.cost - cheaper.estimatedPriceInr;
          slotPick.catalog = cheaper;
          slotPick.cost = cheaper.estimatedPriceInr;
          improved = true;
          if (currentCost <= budgetCap) break;
        }
      }
    }
  }

  // Hard constraint enforcement: NEVER exceed budgetCap
  if (currentCost > budgetCap) {
    return null;
  }

  // Optional slots (layer, accessory) — only include if owned OR fits comfortably under remaining budget
  // Also skip heavy layer in hot_humid/dry_heat when user selects maximum_breathability
  const remaining = () => budgetCap - chosen.reduce((sum, c) => sum + c.cost, 0);

  for (const optSlot of template.optionalSlots) {
    if (anchorItem && anchorItem.slot === optSlot) {
      const ownedPool = matchWardrobeItem(optSlot, template, request, profile, wardrobe);
      const catalogPool = rankCatalogCandidates(optSlot, template, request, profile);
      chosen.push({
        slot: optSlot,
        owned: anchorItem,
        cost: 0,
        ownedPool: [anchorItem, ...ownedPool.filter((w) => w.id !== anchorItem.id)],
        catalogPool,
        locked: true,
      });
      continue;
    }
    if (
      optSlot === 'layer' &&
      request.comfortPriority === 'maximum_breathability' &&
      (request.climateZone === 'hot_humid' || request.climateZone === 'dry_heat')
    ) {
      continue;
    }
    const ownedPool = matchWardrobeItem(optSlot, template, request, profile, wardrobe);
    const catalogPool = rankCatalogCandidates(optSlot, template, request, profile, excludeCatalogIds);

    if (ownedPool.length > 0) {
      chosen.push({
        slot: optSlot,
        owned: ownedPool[0],
        cost: 0,
        ownedPool,
        catalogPool,
      });
    } else {
      const rem = remaining();
      const affordable = catalogPool.find((c) => c.estimatedPriceInr <= rem);
      if (affordable) {
        chosen.push({
          slot: optSlot,
          catalog: affordable,
          cost: affordable.estimatedPriceInr,
          ownedPool,
          catalogPool,
        });
      }
    }
  }

  // Ensure an optional-slot anchor item (layer/accessory) is always included even if template didn't list that optional slot
  if (anchorItem && !chosen.some((c) => c.slot === anchorItem.slot)) {
    chosen.push({
      slot: anchorItem.slot,
      owned: anchorItem,
      cost: 0,
      ownedPool: [anchorItem],
      catalogPool: [],
      locked: true,
    });
  }

  const finalCost = chosen.reduce((sum, c) => sum + c.cost, 0);
  if (finalCost > budgetCap) {
    return null; // Final safety invariant
  }

  // Convert into ResolvedOutfitSlot with budget-safe alternatives
  return chosen.map((c) => {
    const slotBudgetRoom = budgetCap - (finalCost - c.cost);
    if (c.owned) {
      return {
        slot: c.slot,
        isOwned: true,
        itemId: c.owned.id,
        name: c.owned.name,
        colorFamily: c.owned.colorFamily,
        colorHex: c.owned.colorHex,
        fabric: c.owned.fabric,
        fit: c.owned.fit,
        formality: c.owned.formality,
        estimatedPriceInr: 0,
        displayValueInr: c.owned.estimatedValueInr ?? 0,
        alternatives: buildAlternatives(c.owned.id, c.ownedPool, c.catalogPool, slotBudgetRoom),
      };
    }
    const item = c.catalog!;
    return {
      slot: c.slot,
      isOwned: false,
      itemId: item.id,
      name: item.name,
      colorFamily: item.colorFamily,
      colorHex: item.colorHex,
      fabric: item.fabric,
      fit: item.fit,
      formality: item.formality,
      estimatedPriceInr: item.estimatedPriceInr,
      displayValueInr: item.estimatedPriceInr,
      estimatedRangeInr: item.estimatedRangeInr,
      searchQueryHint: item.searchQueryHint,
      alternatives: buildAlternatives(item.id, c.ownedPool, c.catalogPool, slotBudgetRoom),
    };
  });
}

function computeScoreBreakdown(
  template: OutfitTemplate,
  slots: ResolvedOutfitSlot[],
  request: StylingRequest,
  profile: StyleProfile,
  feedbackHistory: FeedbackEntry[]
): ScoreBreakdown {
  // 1. Style (30%) — blends active Style Me vibeFocus smoothly with profile archetypes
  const matchesFocus = request.vibeFocus ? template.styleArchetype === request.vibeFocus : false;
  const exactStyle = profile.styleArchetypes.includes(template.styleArchetype);
  const style = matchesFocus
    ? 100
    : exactStyle
    ? request.vibeFocus
      ? 78
      : 94
    : profile.styleArchetypes.length === 0
    ? 78
    : 68;

  // 2. Occasion (25%)
  const occasion = template.occasionTags.includes(request.occasion) ? 95 : 58;

  // 3. Budget efficiency (20%) — rewards owned reuse + headroom under budget cap
  const incrementalCost = slots.reduce((s, sl) => s + sl.estimatedPriceInr, 0);
  const ownedRatio = slots.filter((s) => s.isOwned).length / Math.max(1, slots.length);
  let budget = 100;
  if (request.hardBudgetInr === 0) {
    budget = incrementalCost === 0 ? 100 : 0;
  } else {
    const ratioUsed = incrementalCost / request.hardBudgetInr;
    budget = Math.round(Math.min(100, Math.max(55, (1 - ratioUsed * 0.4) * 90 + ownedRatio * 18)));
  }

  // 4. Fit & Comfort (20%) + Climate (5%)
  const climateHit = template.climateTags.includes(request.climateZone) ? 100 : 55;
  const fitMatchCount = slots.filter((s) => profile.preferredFits.includes(s.fit)).length;
  const fitScore =
    profile.preferredFits.length === 0
      ? 80
      : Math.round(50 + (fitMatchCount / Math.max(1, slots.length)) * 50);
  const fitAndClimate = Math.min(100, Math.round(fitScore * 0.8 + climateHit * 0.2));

  // 5. Color harmony (10%) — normalized if no color preferences or undertone selected
  const uniqueColors = new Set(slots.map((s) => s.colorFamily));
  const neutralCount = slots.filter((s) => HARMONIOUS_NEUTRALS.has(s.colorFamily)).length;
  const prefHits = slots.filter((s) =>
    profile.preferredColors.some((p) => p.toLowerCase() === s.colorFamily.toLowerCase())
  ).length;
  const undertoneSet =
    profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
      ? UNDERTONE_PALETTES[profile.skinUndertone]
      : undefined;
  const undertoneHits = undertoneSet
    ? slots.filter((s) => undertoneSet.has(s.colorFamily)).length
    : 0;
  const colorHarmony = Math.min(
    100,
    Math.round(
      62 +
        (neutralCount >= 2 ? 16 : 8) +
        (uniqueColors.size <= 4 ? 10 : 0) +
        Math.min(10, prefHits * 5) +
        Math.min(8, undertoneHits * 3)
    )
  );

  // 6. Feedback (10%) — adjusts dynamically from explicit saved/helpful/adjust signals
  const relevant = feedbackHistory.filter(
    (f) => f.templateSlug === template.slug || f.styleArchetype === template.styleArchetype
  );
  let feedback = 75;
  for (const f of relevant) {
    const delta = f.templateSlug === template.slug ? 12 : 6;
    feedback += f.sentiment === 'helpful' ? delta : -delta;
  }
  feedback = Math.max(20, Math.min(100, feedback));

  // 7. Optional evergreen/modern trend relevance (5%)
  const trendScore = 80;

  const weightedTotal = Number(
    (
      style * WEIGHTS.style +
      fitScore * WEIGHTS.fitComfort +
      occasion * WEIGHTS.occasion +
      colorHarmony * WEIGHTS.colorHarmony +
      budget * WEIGHTS.wardrobeBudget +
      feedback * WEIGHTS.feedback +
      climateHit * WEIGHTS.climate +
      trendScore * WEIGHTS.trends
    ).toFixed(1)
  );

  return {
    style,
    occasion,
    budget,
    fitAndClimate,
    colorHarmony,
    feedback,
    weightedTotal,
  };
}

export interface GenerateLooksResult {
  recommendations: OutfitRecommendation[];
  latencyMs: number;
  budgetRelaxationHintInr?: number;
  excludedForBudgetCount: number;
}

export function generateThreeOutfits(
  request: StylingRequest,
  profile: StyleProfile,
  wardrobe: WardrobeItem[],
  feedbackHistory: FeedbackEntry[]
): GenerateLooksResult {
  const start = performance.now();

  const eligibleTemplates = OUTFIT_TEMPLATES.filter((tpl) =>
    matchesPresentation(tpl.presentationTags, profile.presentation)
  );

  const scored: Array<{
    template: OutfitTemplate;
    slots: ResolvedOutfitSlot[];
    breakdown: ScoreBreakdown;
  }> = [];

  let excludedForBudgetCount = 0;

  for (const template of eligibleTemplates) {
    const slots = assembleTemplateUnderBudget(template, request, profile, wardrobe);
    if (!slots) {
      excludedForBudgetCount += 1;
      continue;
    }
    const breakdown = computeScoreBreakdown(template, slots, request, profile, feedbackHistory);
    scored.push({ template, slots, breakdown });
  }

  // Sort by active vibe focus (if toggled), occasion relevance, weighted score, then reproducible tie-breaking
  scored.sort((a, b) => {
    const aOcc = a.template.occasionTags.includes(request.occasion) ? 1 : 0;
    const bOcc = b.template.occasionTags.includes(request.occasion) ? 1 : 0;
    const aVibe = request.vibeFocus && a.template.styleArchetype === request.vibeFocus ? 1 : 0;
    const bVibe = request.vibeFocus && b.template.styleArchetype === request.vibeFocus ? 1 : 0;
    if (aOcc + aVibe !== bOcc + bVibe) return bOcc + bVibe - (aOcc + aVibe);
    if (b.breakdown.weightedTotal !== a.breakdown.weightedTotal) {
      return b.breakdown.weightedTotal - a.breakdown.weightedTotal;
    }
    const aCost = a.slots.reduce((s, sl) => s + sl.estimatedPriceInr, 0);
    const bCost = b.slots.reduce((s, sl) => s + sl.estimatedPriceInr, 0);
    if (aCost !== bCost) return aCost - bCost;
    return a.template.slug.localeCompare(b.template.slug);
  });

  // Diversity pick: prefer distinct core combos (top+bottom+layer) & distinct gap items across the 3 looks
  const getCoreSig = (slots: ResolvedOutfitSlot[]) =>
    slots
      .filter((s) => s.slot === 'top' || s.slot === 'bottom' || s.slot === 'layer')
      .map((s) => `${s.slot}:${s.itemId}`)
      .sort()
      .join('|');

  const topThree: typeof scored = [];
  const usedCoreSigs = new Set<string>();
  const usedGapIds = new Set<string>();

  for (const candidate of scored) {
    if (topThree.length >= 3) break;
    const sig = getCoreSig(candidate.slots);
    if (usedCoreSigs.has(sig)) continue;

    // Re-assemble with excludeCatalogIds if its gap items duplicate an earlier look
    let finalSlots = candidate.slots;
    const hasDupGap = finalSlots.some((s) => !s.isOwned && usedGapIds.has(s.itemId));
    if (hasDupGap && usedGapIds.size > 0) {
      const diversified = assembleTemplateUnderBudget(
        candidate.template,
        request,
        profile,
        wardrobe,
        undefined,
        usedGapIds
      );
      if (diversified) {
        finalSlots = diversified;
      }
    }

    usedCoreSigs.add(getCoreSig(finalSlots));
    finalSlots.filter((s) => !s.isOwned).forEach((s) => usedGapIds.add(s.itemId));
    topThree.push({ ...candidate, slots: finalSlots });
  }

  // Fallback fill if fewer than 3 distinct core signatures exist
  if (topThree.length < 3) {
    for (const candidate of scored) {
      if (topThree.length >= 3) break;
      if (topThree.some((t) => t.template.id === candidate.template.id)) continue;
      topThree.push(candidate);
    }
  }
  const nowIso = new Date().toISOString();

  const recommendations: OutfitRecommendation[] = topThree.map((entry, idx) => {
    const ownedCount = entry.slots.filter((s) => s.isOwned).length;
    const buyCount = entry.slots.length - ownedCount;
    const incrementalCostInr = entry.slots.reduce((sum, s) => sum + s.estimatedPriceInr, 0);
    const totalLookValueInr = entry.slots.reduce((sum, s) => sum + s.displayValueInr, 0);
    const paletteHexes = Array.from(new Set(entry.slots.map((s) => s.colorHex))).slice(0, 4);

    // Tailor deterministic explanation slightly with owned-item reuse & undertone/sensitivity notes
    const reuseNote =
      ownedCount > 0
        ? ` Reuses ${ownedCount} item${ownedCount > 1 ? 's' : ''} already in your wardrobe to keep new spend minimal.`
        : '';

    const undertoneSet =
      profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
        ? UNDERTONE_PALETTES[profile.skinUndertone]
        : undefined;
    const undertoneMatch = undertoneSet
      ? entry.slots.filter((s) => undertoneSet.has(s.colorFamily)).length >= 2
      : false;
    const undertoneNote =
      undertoneMatch && profile.skinUndertone && profile.skinUndertone !== 'prefer_not_to_say'
        ? ` Palette complements ${profile.skinUndertone} undertones naturally.`
        : '';

    const nickelNote =
      (profile.skinSensitivities ?? []).includes('nickel_metal') &&
      entry.slots.some((s) => s.slot === 'accessory')
        ? ' Choose a leather strap or surgical-steel/titanium finish to stay nickel-free.'
        : '';

    const proportionTip = buildProportionFitNote(profile);
    const volumeTip = buildVolumeContrastNote(entry.slots, profile);
    const combinedFitNotes = [entry.template.baseFitNote, proportionTip || volumeTip]
      .filter(Boolean)
      .join(' ');
    const fitAndComfortNote = combinedFitNotes;

    return {
      id: `rec-${entry.template.slug}-${Date.now()}-${idx + 1}`,
      templateId: entry.template.id,
      templateSlug: entry.template.slug,
      rank: (idx + 1) as 1 | 2 | 3,
      title: entry.template.title,
      subtitle: entry.template.subtitle,
      occasion: request.occasion,
      climate: request.climateZone,
      styleArchetype: entry.template.styleArchetype,
      imageUrl: entry.template.imageUrl,
      imageAlt: entry.template.imageAlt,
      colorStory: entry.template.colorStory,
      paletteHexes,
      slots: entry.slots,
      ownedCount,
      buyCount,
      totalLookValueInr,
      incrementalCostInr,
      budgetCapInr: request.hardBudgetInr,
      scoreBreakdown: entry.breakdown,
      explanation: {
        source: 'deterministic',
        whyItWorks: `${entry.template.baseWhyItWorks}${reuseNote}${undertoneNote}`,
        fitAndComfortNote,
        stylingTip: `${entry.template.baseStylingTip}${nickelNote}`,
        groomingBridge: entry.template.baseGroomingBridge,
        confidenceNote: entry.template.baseConfidenceNote,
      },
      groomingId: entry.template.groomingId,
      createdAt: nowIso,
    };
  });

  // Compute helpful minimum budget hint if fewer than 3 looks fit strict cap
  let budgetRelaxationHintInr: number | undefined;
  if (recommendations.length === 0) {
    let minNeeded = Infinity;
    for (const template of eligibleTemplates) {
      const relaxedSlots = assembleTemplateUnderBudget(
        template,
        { ...request, hardBudgetInr: 50000 },
        profile,
        wardrobe
      );
      if (relaxedSlots) {
        const reqCost = relaxedSlots
          .filter((s) => template.requiredSlots.includes(s.slot))
          .reduce((sum, s) => sum + s.estimatedPriceInr, 0);
        if (reqCost < minNeeded) minNeeded = reqCost;
      }
    }
    if (Number.isFinite(minNeeded)) {
      budgetRelaxationHintInr = Math.ceil(minNeeded / 100) * 100;
    }
  }

  return {
    recommendations,
    latencyMs: Math.max(1, Math.round(performance.now() - start)),
    budgetRelaxationHintInr,
    excludedForBudgetCount,
  };
}

export function getGroomingForRecommendation(
  groomingId: string,
  profile: StyleProfile
): GroomingProtocol {
  const exact = GROOMING_PROTOCOLS.find((g) => g.id === groomingId);
  if (exact) return exact;
  return (
    GROOMING_PROTOCOLS.find((g) => matchesPresentation(g.presentationTags, profile.presentation)) ??
    GROOMING_PROTOCOLS[0]
  );
}

export function swapOutfitSlotItem(
  outfit: OutfitRecommendation,
  slot: GarmentSlot,
  alternativeItemId: string
): OutfitRecommendation {
  const targetIdx = outfit.slots.findIndex((s) => s.slot === slot);
  if (targetIdx === -1) return outfit;
  const current = outfit.slots[targetIdx];
  const chosenAlt = current.alternatives.find((a) => a.itemId === alternativeItemId);
  if (!chosenAlt) return outfit;

  const newIncremental = outfit.incrementalCostInr - current.estimatedPriceInr + chosenAlt.estimatedPriceInr;
  // Enforce hard budget invariant on swaps too
  if (newIncremental > outfit.budgetCapInr) return outfit;

  const catalogRef = chosenAlt.isOwned
    ? undefined
    : CATALOG_ITEMS.find((c) => c.id === chosenAlt.itemId);

  const updatedCurrentAsAlt = {
    itemId: current.itemId,
    isOwned: current.isOwned,
    name: current.name,
    colorFamily: current.colorFamily,
    colorHex: current.colorHex,
    fabric: current.fabric,
    fit: current.fit,
    estimatedPriceInr: current.estimatedPriceInr,
    displayValueInr: current.displayValueInr,
  };

  const updatedSlot: ResolvedOutfitSlot = {
    slot: current.slot,
    isOwned: chosenAlt.isOwned,
    itemId: chosenAlt.itemId,
    name: chosenAlt.name,
    colorFamily: chosenAlt.colorFamily,
    colorHex: chosenAlt.colorHex,
    fabric: chosenAlt.fabric,
    fit: chosenAlt.fit,
    formality: catalogRef?.formality ?? current.formality,
    estimatedPriceInr: chosenAlt.estimatedPriceInr,
    displayValueInr: chosenAlt.displayValueInr,
    estimatedRangeInr: catalogRef?.estimatedRangeInr,
    searchQueryHint: catalogRef?.searchQueryHint,
    alternatives: [
      updatedCurrentAsAlt,
      ...current.alternatives.filter((a) => a.itemId !== alternativeItemId),
    ],
  };

  const nextSlots = outfit.slots.map((s, idx) => (idx === targetIdx ? updatedSlot : s));
  const ownedCount = nextSlots.filter((s) => s.isOwned).length;
  const buyCount = nextSlots.length - ownedCount;
  const totalLookValueInr = nextSlots.reduce((sum, s) => sum + s.displayValueInr, 0);

  return {
    ...outfit,
    slots: nextSlots,
    ownedCount,
    buyCount,
    incrementalCostInr: newIncremental,
    totalLookValueInr,
    paletteHexes: Array.from(new Set(nextSlots.map((s) => s.colorHex))).slice(0, 4),
  };
}

export interface VerifiedCandidateItem {
  id: string;
  slot: GarmentSlot;
  isOwned: boolean;
  name: string;
  colorFamily: string;
  fabric: string;
  fit: string;
  formality: number;
  estimatedPriceInr: number;
}

export interface VerifiedCandidatePool {
  candidates: VerifiedCandidateItem[];
  templates: Array<{
    id: string;
    slug: string;
    title: string;
    styleArchetype: string;
    groomingId: string;
  }>;
  groomingIds: string[];
}

export function buildVerifiedCandidatePool(
  request: StylingRequest,
  profile: StyleProfile,
  wardrobe: WardrobeItem[]
): VerifiedCandidatePool {
  const avoid = new Set(profile.avoidColors.map((c) => c.toLowerCase()));
  const slots: GarmentSlot[] = ['top', 'bottom', 'footwear', 'layer', 'accessory'];
  const candidates: VerifiedCandidateItem[] = [];

  for (const slot of slots) {
    if (request.wardrobeFirst) {
      const owned = wardrobe.filter((w) => {
        if (w.slot !== slot) return false;
        if (avoid.has(w.colorFamily.toLowerCase())) return false;
        if (profile.comfortBoundaries.includes('no_tight_fits') && w.fit === 'slim') return false;
        return true;
      });
      for (const w of owned.slice(0, 8)) {
        candidates.push({
          id: w.id,
          slot: w.slot,
          isOwned: true,
          name: w.name,
          colorFamily: w.colorFamily,
          fabric: w.fabric,
          fit: w.fit,
          formality: w.formality,
          estimatedPriceInr: 0,
        });
      }
    }

    let catalog = CATALOG_ITEMS.filter((item) => {
      if (item.slot !== slot) return false;
      if (!matchesPresentation(item.presentationTags, profile.presentation)) return false;
      if (!passesComfortBoundaries(item, profile)) return false;
      if (avoid.has(item.colorFamily.toLowerCase())) return false;
      if (request.hardBudgetInr === 0) return false;
      if (item.estimatedPriceInr > request.hardBudgetInr) return false;
      return true;
    });

    if (catalog.length === 0 && request.hardBudgetInr > 0) {
      catalog = CATALOG_ITEMS.filter(
        (item) =>
          item.slot === slot &&
          matchesPresentation(item.presentationTags, profile.presentation) &&
          passesComfortBoundaries(item, profile) &&
          item.estimatedPriceInr <= request.hardBudgetInr
      );
    }

    const prefColors = new Set(profile.preferredColors.map((c) => c.toLowerCase()));
    catalog.sort((a, b) => {
      const score = (x: CatalogItem) =>
        (x.occasionTags.includes(request.occasion) ? 20 : 0) +
        (x.climateTags.includes(request.climateZone) ? 10 : 0) +
        (prefColors.has(x.colorFamily.toLowerCase()) ? 8 : 0) -
        x.estimatedPriceInr / 1000;
      return score(b) - score(a);
    });

    for (const c of catalog.slice(0, 8)) {
      candidates.push({
        id: c.id,
        slot: c.slot,
        isOwned: false,
        name: c.name,
        colorFamily: c.colorFamily,
        fabric: c.fabric,
        fit: c.fit,
        formality: c.formality,
        estimatedPriceInr: c.estimatedPriceInr,
      });
    }
  }

  const templates = OUTFIT_TEMPLATES.filter((t) =>
    matchesPresentation(t.presentationTags, profile.presentation)
  ).map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    styleArchetype: t.styleArchetype,
    groomingId: t.groomingId,
  }));

  const groomingIds = GROOMING_PROTOCOLS.filter((g) =>
    matchesPresentation(g.presentationTags, profile.presentation)
  ).map((g) => g.id);

  return { candidates, templates, groomingIds };
}

export interface AiCuratedLookPayload {
  rank: number;
  title: string;
  subtitle: string;
  templateId: string;
  groomingId: string;
  colorStory: string;
  itemIds: string[];
  whyItWorks: string;
  fitAndComfortNote: string;
  stylingTip: string;
  groomingBridge: string;
  confidenceNote: string;
  preferenceHighlights?: string[];
}

export function hydrateAiCuratedOutfits(
  aiLooks: AiCuratedLookPayload[],
  modelName: string,
  request: StylingRequest,
  profile: StyleProfile,
  wardrobe: WardrobeItem[],
  feedbackHistory: FeedbackEntry[]
): OutfitRecommendation[] {
  const budgetCap = Math.max(0, request.hardBudgetInr);
  const ownedById = new Map(wardrobe.map((w) => [w.id, w]));
  const catalogById = new Map(CATALOG_ITEMS.map((c) => [c.id, c]));
  const templateById = new Map(OUTFIT_TEMPLATES.map((t) => [t.id, t]));
  const fallbackTemplates = OUTFIT_TEMPLATES.filter((t) =>
    matchesPresentation(t.presentationTags, profile.presentation)
  );
  const nowIso = new Date().toISOString();

  const hydrated: OutfitRecommendation[] = [];

  for (let i = 0; i < aiLooks.length && hydrated.length < 3; i++) {
    const raw = aiLooks[i];
    const tpl =
      templateById.get(raw.templateId) ??
      fallbackTemplates[i % Math.max(1, fallbackTemplates.length)] ??
      OUTFIT_TEMPLATES[0];

    const chosenBySlot = new Map<
      GarmentSlot,
      { owned?: WardrobeItem; catalog?: CatalogItem; cost: number }
    >();

    for (const id of raw.itemIds) {
      const owned = ownedById.get(id);
      if (owned && request.wardrobeFirst) {
        if (!chosenBySlot.has(owned.slot)) {
          chosenBySlot.set(owned.slot, { owned, cost: 0 });
        }
        continue;
      }
      const cat = catalogById.get(id);
      if (
        cat &&
        passesComfortBoundaries(cat, profile) &&
        matchesPresentation(cat.presentationTags, profile.presentation)
      ) {
        if (!chosenBySlot.has(cat.slot)) {
          chosenBySlot.set(cat.slot, { catalog: cat, cost: cat.estimatedPriceInr });
        }
      }
    }

    const requiredSlots: GarmentSlot[] = ['top', 'bottom', 'footwear'];
    let missingRequired = false;
    for (const reqSlot of requiredSlots) {
      if (chosenBySlot.has(reqSlot)) continue;
      const ownedPool = matchWardrobeItem(reqSlot, tpl, request, profile, wardrobe);
      if (ownedPool.length > 0) {
        chosenBySlot.set(reqSlot, { owned: ownedPool[0], cost: 0 });
      } else {
        const catPool = rankCatalogCandidates(reqSlot, tpl, request, profile);
        if (catPool.length > 0) {
          chosenBySlot.set(reqSlot, { catalog: catPool[0], cost: catPool[0].estimatedPriceInr });
        } else {
          missingRequired = true;
        }
      }
    }
    if (missingRequired) continue;

    const calcCost = () =>
      Array.from(chosenBySlot.values()).reduce((sum, entry) => sum + entry.cost, 0);

    if (calcCost() > budgetCap) {
      for (const optSlot of ['layer', 'accessory'] as GarmentSlot[]) {
        const entry = chosenBySlot.get(optSlot);
        if (entry && !entry.owned) {
          chosenBySlot.delete(optSlot);
          if (calcCost() <= budgetCap) break;
        }
      }
    }

    let improved = true;
    while (calcCost() > budgetCap && improved) {
      improved = false;
      const pricey = Array.from(chosenBySlot.entries())
        .filter(([, entry]) => !entry.owned)
        .sort((a, b) => b[1].cost - a[1].cost);

      for (const [slot, entry] of pricey) {
        const ownedFallback = matchWardrobeItem(slot, tpl, request, profile, wardrobe)[0];
        if (ownedFallback) {
          chosenBySlot.set(slot, { owned: ownedFallback, cost: 0 });
          improved = true;
          if (calcCost() <= budgetCap) break;
          continue;
        }
        const cheaper = rankCatalogCandidates(slot, tpl, request, profile)
          .filter((c) => c.estimatedPriceInr < entry.cost)
          .sort((a, b) => a.estimatedPriceInr - b.estimatedPriceInr)[0];
        if (cheaper) {
          chosenBySlot.set(slot, { catalog: cheaper, cost: cheaper.estimatedPriceInr });
          improved = true;
          if (calcCost() <= budgetCap) break;
        }
      }
    }

    const finalCost = calcCost();
    if (finalCost > budgetCap) continue;

    const slotOrder: GarmentSlot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
    const resolvedSlots: ResolvedOutfitSlot[] = [];

    for (const slot of slotOrder) {
      const entry = chosenBySlot.get(slot);
      if (!entry) continue;
      const ownedPool = matchWardrobeItem(slot, tpl, request, profile, wardrobe);
      const catalogPool = rankCatalogCandidates(slot, tpl, request, profile);
      const slotBudgetRoom = budgetCap - (finalCost - entry.cost);

      if (entry.owned) {
        const w = entry.owned;
        resolvedSlots.push({
          slot,
          isOwned: true,
          itemId: w.id,
          name: w.name,
          colorFamily: w.colorFamily,
          colorHex: w.colorHex,
          fabric: w.fabric,
          fit: w.fit,
          formality: w.formality,
          estimatedPriceInr: 0,
          displayValueInr: w.estimatedValueInr ?? 0,
          alternatives: buildAlternatives(w.id, ownedPool, catalogPool, slotBudgetRoom),
        });
      } else if (entry.catalog) {
        const c = entry.catalog;
        resolvedSlots.push({
          slot,
          isOwned: false,
          itemId: c.id,
          name: c.name,
          colorFamily: c.colorFamily,
          colorHex: c.colorHex,
          fabric: c.fabric,
          fit: c.fit,
          formality: c.formality,
          estimatedPriceInr: c.estimatedPriceInr,
          displayValueInr: c.estimatedPriceInr,
          estimatedRangeInr: c.estimatedRangeInr,
          searchQueryHint: c.searchQueryHint,
          alternatives: buildAlternatives(c.id, ownedPool, catalogPool, slotBudgetRoom),
        });
      }
    }

    const ownedCount = resolvedSlots.filter((s) => s.isOwned).length;
    const buyCount = resolvedSlots.length - ownedCount;
    const totalLookValueInr = resolvedSlots.reduce((sum, s) => sum + s.displayValueInr, 0);
    const paletteHexes = Array.from(new Set(resolvedSlots.map((s) => s.colorHex))).slice(0, 4);
    const breakdown = computeScoreBreakdown(tpl, resolvedSlots, request, profile, feedbackHistory);
    const validGroomingId = GROOMING_PROTOCOLS.some((g) => g.id === raw.groomingId)
      ? raw.groomingId
      : tpl.groomingId;

    hydrated.push({
      id: `ai-rec-${tpl.slug}-${Date.now()}-${hydrated.length + 1}`,
      templateId: tpl.id,
      templateSlug: tpl.slug,
      rank: (hydrated.length + 1) as 1 | 2 | 3,
      title: raw.title || tpl.title,
      subtitle: raw.subtitle || tpl.subtitle,
      occasion: request.occasion,
      climate: request.climateZone,
      styleArchetype: tpl.styleArchetype,
      imageUrl: tpl.imageUrl,
      imageAlt: tpl.imageAlt,
      colorStory:
        raw.colorStory ||
        Array.from(new Set(resolvedSlots.map((s) => s.colorFamily)))
          .slice(0, 3)
          .join(' · '),
      paletteHexes,
      slots: resolvedSlots,
      ownedCount,
      buyCount,
      totalLookValueInr,
      incrementalCostInr: finalCost,
      budgetCapInr: budgetCap,
      scoreBreakdown: breakdown,
      explanation: {
        source: 'ai_curated',
        modelName,
        whyItWorks: raw.whyItWorks || tpl.baseWhyItWorks,
        fitAndComfortNote: raw.fitAndComfortNote || tpl.baseFitNote,
        stylingTip: raw.stylingTip || tpl.baseStylingTip,
        groomingBridge: raw.groomingBridge || tpl.baseGroomingBridge,
        confidenceNote: raw.confidenceNote || tpl.baseConfidenceNote,
        preferenceHighlights: raw.preferenceHighlights?.slice(0, 3),
      },
      groomingId: validGroomingId,
      createdAt: nowIso,
    });
  }

  return hydrated;
}

export function buildManualColorMatchResult(params: {
  occasion: OccasionId;
  mst?: MonkSkinTone;
  undertone: SkinUndertone;
}): ColorMatchResult {
  const resolvedUndertone: Exclude<SkinUndertone, 'prefer_not_to_say'> =
    params.undertone === 'prefer_not_to_say' ? 'neutral' : params.undertone;
  const isEvening =
    params.occasion === 'party_night_out' ||
    params.occasion === 'festive_sangeet' ||
    params.occasion === 'wedding_guest' ||
    params.occasion === 'casual_date';

  const palettesByUndertone: Record<
    Exclude<SkinUndertone, 'prefer_not_to_say'>,
    ColorPaletteSuggestion[]
  > = {
    warm: [
      {
        id: 'pal-warm-1',
        name: isEvening ? 'Deep Emerald & Warm Espresso' : 'Ivory, Sand & Deep Olive',
        colorFamilies: isEvening ? ['Emerald', 'Espresso', 'Ivory'] : ['Ivory', 'Sand', 'Olive'],
        hexSwatches: isEvening ? ['#1F4E46', '#4B362A', '#F3F1EB'] : ['#F3F1EB', '#D6CCB8', '#55604A'],
        whyItSuits: 'Warm earth and rich botanical tones echo golden undertones without washing out natural depth.',
        bestFor: isEvening ? 'Evening lights & indoor gatherings' : 'Daytime confidence & warm weather',
      },
      {
        id: 'pal-warm-2',
        name: 'Burgundy, Charcoal & Sand',
        colorFamilies: ['Burgundy', 'Charcoal', 'Sand'],
        hexSwatches: ['#5E2332', '#343638', '#D6CCB8'],
        whyItSuits: 'Deep wine accents paired with soft warm neutrals create effortless contrast.',
        bestFor: 'Parties, dinners & festive nights',
      },
      {
        id: 'pal-warm-3',
        name: 'Indigo, Ivory & Espresso',
        colorFamilies: ['Indigo', 'Ivory', 'Espresso'],
        hexSwatches: ['#1B3A4B', '#F3F1EB', '#4B362A'],
        whyItSuits: 'Soft ivory instead of stark optic white keeps warm undertones balanced and sharp.',
        bestFor: 'Versatile day-to-evening dressing',
      },
    ],
    cool: [
      {
        id: 'pal-cool-1',
        name: isEvening ? 'Midnight Black, Emerald & Slate' : 'Crisp White, Navy & Slate',
        colorFamilies: isEvening ? ['Black', 'Emerald', 'Slate'] : ['White', 'Navy', 'Slate'],
        hexSwatches: isEvening ? ['#181818', '#1F4E46', '#66717A'] : ['#FFFFFF', '#1E293B', '#66717A'],
        whyItSuits: 'Clean jewel and cool-neutral shades create crisp clarity alongside cool undertones.',
        bestFor: isEvening ? 'Parties, lounges & evening dinners' : 'Work, campus & sharp daytime looks',
      },
      {
        id: 'pal-cool-2',
        name: 'Burgundy, White & Charcoal',
        colorFamilies: ['Burgundy', 'White', 'Charcoal'],
        hexSwatches: ['#5E2332', '#FFFFFF', '#343638'],
        whyItSuits: 'Cool berry-burgundy brings statement depth while charcoal anchors the silhouette.',
        bestFor: 'Night outs & celebratory events',
      },
      {
        id: 'pal-cool-3',
        name: 'Sage, Indigo & Crisp White',
        colorFamilies: ['Sage', 'Indigo', 'White'],
        hexSwatches: ['#8A9889', '#1B3A4B', '#FFFFFF'],
        whyItSuits: 'Muted cool greens and deep indigo keep smart-casual outfits composed and fresh.',
        bestFor: 'Dates, travel & relaxed weekends',
      },
    ],
    olive: [
      {
        id: 'pal-olive-1',
        name: isEvening ? 'Deep Burgundy & Midnight Black' : 'Ivory, Deep Indigo & Espresso',
        colorFamilies: isEvening ? ['Burgundy', 'Black', 'Ivory'] : ['Ivory', 'Indigo', 'Espresso'],
        hexSwatches: isEvening ? ['#5E2332', '#181818', '#F3F1EB'] : ['#F3F1EB', '#1B3A4B', '#4B362A'],
        whyItSuits: 'Rich jewel tones and clean off-whites balance subtle olive-neutral casts harmoniously.',
        bestFor: isEvening ? 'Parties & evening lighting' : 'Everyday polished dressing',
      },
      {
        id: 'pal-olive-2',
        name: 'Emerald, Stone & Charcoal',
        colorFamilies: ['Emerald', 'Stone', 'Charcoal'],
        hexSwatches: ['#1F4E46', '#C6C2B8', '#343638'],
        whyItSuits: 'Deep forest emerald and stone neutrals look grounded without turning muted or sallow.',
        bestFor: 'Smart evening & festive remixing',
      },
      {
        id: 'pal-olive-3',
        name: 'Navy, Sage & Sand',
        colorFamilies: ['Navy', 'Sage', 'Sand'],
        hexSwatches: ['#1E293B', '#8A9889', '#D6CCB8'],
        whyItSuits: 'Balanced mid-contrast pairings transition easily from humid afternoons to night.',
        bestFor: 'Dates, campus & casual outings',
      },
    ],
    neutral: [
      {
        id: 'pal-neutral-1',
        name: isEvening ? 'Emerald, Charcoal & Ivory' : 'Indigo, White & Stone',
        colorFamilies: isEvening ? ['Emerald', 'Charcoal', 'Ivory'] : ['Indigo', 'White', 'Stone'],
        hexSwatches: isEvening ? ['#1F4E46', '#343638', '#F3F1EB'] : ['#1B3A4B', '#FFFFFF', '#C6C2B8'],
        whyItSuits: 'Balanced undertones pair cleanly across both rich jewel accents and crisp studio neutrals.',
        bestFor: isEvening ? 'Parties & elevated evenings' : 'All-purpose smart casual',
      },
      {
        id: 'pal-neutral-2',
        name: 'Burgundy, Navy & Ivory',
        colorFamilies: ['Burgundy', 'Navy', 'Ivory'],
        hexSwatches: ['#5E2332', '#1E293B', '#F3F1EB'],
        whyItSuits: 'Confident deep color pairing that stands out naturally without feeling loud.',
        bestFor: 'Evening events & celebrations',
      },
      {
        id: 'pal-neutral-3',
        name: 'Sage, Charcoal & White',
        colorFamilies: ['Sage', 'Charcoal', 'White'],
        hexSwatches: ['#8A9889', '#343638', '#FFFFFF'],
        whyItSuits: 'Calm low-noise palette that lets fabric texture and fit take the lead.',
        bestFor: 'Daytime, campus & travel',
      },
    ],
  };

  return {
    source: 'manual_guide',
    occasion: params.occasion,
    suggestedMst: params.mst,
    suggestedUndertone: resolvedUndertone,
    toneSummary: params.mst
      ? `MST ${params.mst} with ${resolvedUndertone} undertone`
      : `Balanced ${resolvedUndertone} undertone palette`,
    lightingNote: 'Generated from your selected manual inputs — adjust anytime with zero photo needed.',
    palettes: palettesByUndertone[resolvedUndertone],
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * "One Piece, Multiple Vibes" Remix Engine:
 * Anchors a single owned WardrobeItem at ₹0 cost and generates up to 3 distinct
 * everyday remixes (Day · Campus/Work, Evening · Hangout/Party, Festive · Indo-Modern)
 * strictly enforcing the user's hard budget ceiling and comfort boundaries.
 */
export function generatePieceRemixes(params: {
  anchorItem: WardrobeItem;
  profile: StyleProfile;
  wardrobe: WardrobeItem[];
  hardBudgetInr: number;
  climateZone: ClimateZone;
  feedbackHistory: FeedbackEntry[];
}): PieceRemixResult {
  const { anchorItem, profile, wardrobe, hardBudgetInr, climateZone, feedbackHistory } = params;
  const budgetCap = Math.max(0, hardBudgetInr);

  const vibeTracks: Array<{
    id: string;
    vibeLabel: string;
    occasionLabel: string;
    occasion: OccasionId;
    preferredStyles: Array<StyleProfile['styleArchetypes'][number]>;
  }> = [
    {
      id: 'day-campus-work',
      vibeLabel: 'Day · Campus or Work',
      occasionLabel: 'Campus / Internship',
      occasion: 'campus_presentation',
      preferredStyles: ['smart_casual', 'minimalist', 'classic_tailored'],
    },
    {
      id: 'evening-hangout-party',
      vibeLabel: 'Evening · Hangout or Party',
      occasionLabel: 'Party / Night Out',
      occasion: 'party_night_out',
      preferredStyles: ['streetwear', 'minimalist', 'smart_casual'],
    },
    {
      id: 'festive-indo-modern',
      vibeLabel: 'Festive · Indo-Modern',
      occasionLabel: 'Festive / Smart Weekend',
      occasion: 'festive_sangeet',
      preferredStyles: ['indo_western', 'ethnic_contemporary', 'smart_casual'],
    },
  ];

  const eligibleTemplates = OUTFIT_TEMPLATES.filter((tpl) =>
    matchesPresentation(tpl.presentationTags, profile.presentation)
  );
  const usedTemplateIds = new Set<string>();
  const remixes: PieceRemixOption[] = [];
  const nowIso = new Date().toISOString();

  for (let idx = 0; idx < vibeTracks.length; idx++) {
    const track = vibeTracks[idx];
    const req: StylingRequest = {
      occasion: track.occasion,
      climateZone,
      hardBudgetInr: budgetCap,
      wardrobeFirst: true,
      comfortPriority: 'balanced',
      contextNote: `Remixed around your ${anchorItem.name}`,
    };

    const ranked = [...eligibleTemplates].sort((a, b) => {
      const aUsed = usedTemplateIds.has(a.id) ? -40 : 0;
      const bUsed = usedTemplateIds.has(b.id) ? -40 : 0;
      const aOcc = a.occasionTags.includes(track.occasion) ? 25 : 0;
      const bOcc = b.occasionTags.includes(track.occasion) ? 25 : 0;
      const aStyle = track.preferredStyles.includes(a.styleArchetype) ? 18 : 0;
      const bStyle = track.preferredStyles.includes(b.styleArchetype) ? 18 : 0;
      return bUsed + bOcc + bStyle - (aUsed + aOcc + aStyle);
    });

    for (const tpl of ranked) {
      const slots = assembleTemplateUnderBudget(tpl, req, profile, wardrobe, anchorItem);
      if (!slots) continue;

      const incrementalCostInr = slots.reduce((sum, s) => sum + s.estimatedPriceInr, 0);
      if (incrementalCostInr > budgetCap) continue; // Final strict budget invariant

      usedTemplateIds.add(tpl.id);
      const ownedCount = slots.filter((s) => s.isOwned).length;
      const buyCount = slots.length - ownedCount;
      const totalLookValueInr = slots.reduce((sum, s) => sum + s.displayValueInr, 0);
      const breakdown = computeScoreBreakdown(tpl, slots, req, profile, feedbackHistory);
      const proportionTip = buildProportionFitNote(profile);
      const volumeTip = buildVolumeContrastNote(slots, profile);

      const recommendation: OutfitRecommendation = {
        id: `remix-${anchorItem.id}-${track.id}-${Date.now()}`,
        templateId: tpl.id,
        templateSlug: tpl.slug,
        rank: (remixes.length + 1) as 1 | 2 | 3,
        title: `${track.vibeLabel.split(' · ')[0]} Remix: ${tpl.title}`,
        subtitle: `Built around your ${anchorItem.name}`,
        occasion: track.occasion,
        climate: climateZone,
        styleArchetype: tpl.styleArchetype,
        imageUrl: tpl.imageUrl,
        imageAlt: tpl.imageAlt,
        colorStory: Array.from(new Set(slots.map((s) => s.colorFamily))).slice(0, 3).join(' · '),
        paletteHexes: Array.from(new Set(slots.map((s) => s.colorHex))).slice(0, 4),
        slots,
        ownedCount,
        buyCount,
        totalLookValueInr,
        incrementalCostInr,
        budgetCapInr: budgetCap,
        scoreBreakdown: breakdown,
        explanation: {
          source: 'deterministic',
          whyItWorks: `Centers your owned ${anchorItem.name} (${anchorItem.colorFamily}) for ${track.occasionLabel.toLowerCase()}, pairing ${ownedCount} closet pieces within your strict budget.`,
          fitAndComfortNote: [tpl.baseFitNote, proportionTip || volumeTip].filter(Boolean).join(' '),
          stylingTip: tpl.baseStylingTip,
          groomingBridge: tpl.baseGroomingBridge,
          confidenceNote: `One versatile staple, styled fresh for ${track.vibeLabel.toLowerCase()}.`,
        },
        groomingId: tpl.groomingId,
        createdAt: nowIso,
      };

      remixes.push({
        id: track.id,
        vibeLabel: track.vibeLabel,
        occasionLabel: track.occasionLabel,
        recommendation,
      });
      break;
    }
  }

  return {
    anchorItem,
    budgetCapInr: budgetCap,
    remixes,
  };
}

