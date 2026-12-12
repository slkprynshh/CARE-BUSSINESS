export type AppView =
  | 'landing'
  | 'today'
  | 'discover'
  | 'color_match'
  | 'style'
  | 'groom'
  | 'wardrobe'
  | 'shop'
  | 'saved'
  | 'settings'
  | 'privacy_policy'
  | 'plan'
  | 'login'
  | 'register'
  | 'verify_email'
  | 'forgot_password'
  | 'reset_password';

export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'AED';
export type UnitSystem = 'metric' | 'imperial';

export type PresentationStyle = 'menswear' | 'womenswear' | 'androgynous' | 'fluid';

export type StyleArchetype =
  | 'minimalist'
  | 'smart_casual'
  | 'classic_tailored'
  | 'streetwear'
  | 'indo_western'
  | 'ethnic_contemporary';

export type FitPreference = 'slim' | 'tailored' | 'relaxed' | 'oversized';

export type ClimateZone = 'hot_humid' | 'dry_heat' | 'monsoon' | 'moderate' | 'cold';

export type GarmentSlot = 'top' | 'bottom' | 'layer' | 'footwear' | 'accessory';

export type OccasionId =
  | 'party_night_out'
  | 'campus_presentation'
  | 'tech_interview'
  | 'first_internship'
  | 'festive_sangeet'
  | 'wedding_guest'
  | 'casual_date'
  | 'office_formal'
  | 'monsoon_commute'
  | 'weekend_smart'
  | 'travel_airport';

export type ComfortPriority = 'maximum_breathability' | 'balanced' | 'sharp_structure';

export type HairType =
  | 'straight'
  | 'wavy'
  | 'curly'
  | 'coily'
  | 'short_cropped'
  | 'not_applicable_bald'
  | 'prefer_not_to_say';

export type HairDensityCategory =
  | 'full_thick'
  | 'medium_normal'
  | 'fine_low_volume'
  | 'receding_hairline'
  | 'crown_thinning'
  | 'overall_thinning'
  | 'buzzed_closely_cropped'
  | 'clean_shaved_bald'
  | 'prefer_not_to_say';

export type HairLengthPref =
  | 'shaved_bald'
  | 'buzz_very_short'
  | 'short'
  | 'medium'
  | 'long'
  | 'prefer_not_to_say';

export type FacialHairPref = 'clean_shaven' | 'light_stubble' | 'trimmed_beard' | 'full_beard' | 'not_applicable';

export type MonkSkinTone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type SkinUndertone = 'warm' | 'cool' | 'neutral' | 'olive' | 'prefer_not_to_say';
export type SkinType =
  | 'normal_balanced'
  | 'oily'
  | 'dry'
  | 'combination'
  | 'sensitive_reactive'
  | 'prefer_not_to_say';
export type SunResponseType =
  | 'burns_easily'
  | 'burns_sometimes_tans_gradually'
  | 'rarely_burns_tans_easily'
  | 'deeply_pigmented_minimal_burn'
  | 'prefer_not_to_say';
export type SkinSensitivity = 'fragrance' | 'nickel_metal' | 'synthetic_fabric';

export type FaceShape =
  | 'oval'
  | 'round'
  | 'square'
  | 'heart'
  | 'diamond'
  | 'oblong_long'
  | 'prefer_not_to_say';
export type EyewearPref = 'none' | 'daily_glasses' | 'occasional_sunglasses' | 'prefer_not_to_say';

export type BodyBuild =
  | 'lean_slender'
  | 'athletic_muscular'
  | 'average_balanced'
  | 'broad_solid'
  | 'curvy_full'
  | 'prefer_not_to_say';

export type SilhouetteBalance =
  | 'balanced_h'
  | 'shoulder_dominant_v'
  | 'hip_dominant_a'
  | 'waist_defined_x'
  | 'midsection_focused_o'
  | 'prefer_not_to_say';

export type TorsoLegBalance = 'balanced' | 'longer_torso' | 'longer_legs' | 'prefer_not_to_say';
export type HeightBracket = 'petite_shorter' | 'average' | 'tall' | 'prefer_not_to_say';

export interface ConsentRecord {
  id: string;
  consentType:
    | 'adult_18_plus'
    | 'terms_privacy'
    | 'profile_personalization'
    | 'ai_text_processing'
    | 'photo_color_analysis'
    | 'product_analytics';
  label: string;
  policyVersion: string;
  granted: boolean;
  recordedAt: string;
  required?: boolean;
}

export interface StyleProfile {
  displayName: string;
  isAdultConfirmed: boolean;
  onboardingCompleted: boolean;
  presentation: PresentationStyle;
  styleArchetypes: StyleArchetype[];
  preferredFits: FitPreference[];
  comfortBoundaries: string[];
  preferredColors: string[];
  avoidColors: string[];
  climateZone: ClimateZone;
  regionLabel: string;
  defaultBudgetInr: number;
  currency: CurrencyCode;
  unitSystem: UnitSystem;
  language: string;
  heightCm?: number;
  proportionNote?: string;
  hairType: HairType;
  hairDensity?: HairDensityCategory;
  hairLength?: HairLengthPref;
  facialHairPref: FacialHairPref;
  bodyBuild?: BodyBuild;
  silhouetteBalance?: SilhouetteBalance;
  torsoLegBalance?: TorsoLegBalance;
  heightBracket?: HeightBracket;
  faceShape?: FaceShape;
  eyewearPref?: EyewearPref;
  skinType?: SkinType;
  skinToneMst?: MonkSkinTone;
  skinUndertone?: SkinUndertone;
  sunResponse?: SunResponseType;
  skinSensitivities?: SkinSensitivity[];
  updatedAt: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  slot: GarmentSlot;
  presentationTags: PresentationStyle[];
  styleTags: StyleArchetype[];
  occasionTags: OccasionId[];
  climateTags: ClimateZone[];
  colorFamily: string;
  colorHex: string;
  fabric: string;
  fit: FitPreference;
  formality: 1 | 2 | 3 | 4 | 5;
  estimatedPriceInr: number;
  estimatedRangeInr: [number, number];
  searchQueryHint: string;
  careNote: string;
  comfortFlags?: string[]; // e.g., 'sleeveless', 'synthetic', 'heavy_layer', 'tight_waist', 'heels'
}

export interface WardrobeItem {
  id: string;
  name: string;
  slot: GarmentSlot;
  colorFamily: string;
  colorHex: string;
  fabric: string;
  fit: FitPreference;
  formality: 1 | 2 | 3 | 4 | 5;
  climateTags: ClimateZone[];
  estimatedValueInr?: number;
  wearCount: number;
  lastWornAt?: string;
  notes?: string;
  isSample?: boolean;
  createdAt: string;
}

export interface OutfitTemplate {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  presentationTags: PresentationStyle[];
  styleArchetype: StyleArchetype;
  occasionTags: OccasionId[];
  climateTags: ClimateZone[];
  requiredSlots: GarmentSlot[];
  optionalSlots: GarmentSlot[];
  preferredColors: string[];
  colorStory: string;
  targetFormality: 1 | 2 | 3 | 4 | 5;
  baseWhyItWorks: string;
  baseFitNote: string;
  baseStylingTip: string;
  baseGroomingBridge: string;
  baseConfidenceNote: string;
  groomingId: string;
}

export interface ResolvedOutfitSlot {
  slot: GarmentSlot;
  isOwned: boolean;
  itemId: string;
  name: string;
  colorFamily: string;
  colorHex: string;
  fabric: string;
  fit: FitPreference;
  formality: number;
  estimatedPriceInr: number; // 0 when owned for incremental cost
  displayValueInr: number;
  estimatedRangeInr?: [number, number];
  searchQueryHint?: string;
  alternatives: Array<{
    itemId: string;
    isOwned: boolean;
    name: string;
    colorFamily: string;
    colorHex: string;
    fabric: string;
    fit: FitPreference;
    estimatedPriceInr: number;
    displayValueInr: number;
  }>;
}

export interface ScoreBreakdown {
  style: number; // 0-100, weight 30%
  occasion: number; // 0-100, weight 25%
  budget: number; // 0-100, weight 20%
  fitAndClimate: number; // 0-100, weight 10%
  colorHarmony: number; // 0-100, weight 10%
  feedback: number; // 0-100, weight 5%
  weightedTotal: number;
}

export interface OutfitExplanation {
  source: 'deterministic' | 'gemini_validated' | 'ai_curated';
  modelName?: string;
  whyItWorks: string;
  fitAndComfortNote: string;
  stylingTip: string;
  groomingBridge: string;
  confidenceNote: string;
  preferenceHighlights?: string[];
}

export interface OutfitRecommendation {
  id: string;
  templateId: string;
  templateSlug: string;
  rank: 1 | 2 | 3;
  title: string;
  subtitle: string;
  occasion: OccasionId;
  climate: ClimateZone;
  styleArchetype: StyleArchetype;
  imageUrl: string;
  imageAlt: string;
  colorStory: string;
  paletteHexes: string[];
  slots: ResolvedOutfitSlot[];
  ownedCount: number;
  buyCount: number;
  totalLookValueInr: number;
  incrementalCostInr: number;
  budgetCapInr: number;
  scoreBreakdown: ScoreBreakdown;
  explanation: OutfitExplanation;
  groomingId: string;
  createdAt: string;
}

export interface SavedOutfit {
  id: string;
  savedAt: string;
  personalNote: string;
  recommendation: OutfitRecommendation;
}

export type FeedbackSentiment = 'helpful' | 'adjust';
export type FeedbackReason =
  | 'great_overall'
  | 'great_budget'
  | 'too_formal'
  | 'too_casual'
  | 'color_shift'
  | 'climate_note';

export interface FeedbackEntry {
  id: string;
  recommendationId: string;
  templateSlug: string;
  styleArchetype: StyleArchetype;
  occasion: OccasionId;
  sentiment: FeedbackSentiment;
  reason: FeedbackReason;
  comment?: string;
  createdAt: string;
}

export interface GroomingProtocol {
  id: string;
  title: string;
  occasionTags: OccasionId[];
  presentationTags: PresentationStyle[];
  climateTags: ClimateZone[];
  summary: string;
  hairGuidance: string;
  facialHairGuidance: string;
  accessories: string[];
  fragranceFamily: string;
  fragranceTip: string;
  basicCareChecklist: string[];
  prepTimeMinutes: number;
}

export interface StylingRequest {
  occasion: OccasionId;
  climateZone: ClimateZone;
  hardBudgetInr: number;
  wardrobeFirst: boolean;
  comfortPriority: ComfortPriority;
  contextNote: string;
  vibeFocus?: StyleArchetype;
}

export interface PieceRemixOption {
  id: string;
  vibeLabel: string;
  occasionLabel: string;
  recommendation: OutfitRecommendation;
}

export interface PieceRemixResult {
  anchorItem: WardrobeItem;
  budgetCapInr: number;
  remixes: PieceRemixOption[];
}

export interface UsageLedgerEntry {
  id: string;
  timestampUtc: string;
  operation:
    | 'deterministic_ranking'
    | 'gemini_explain'
    | 'gemini_curate'
    | 'gemini_photo_color'
    | 'gemini_store_discover';
  provider: 'local_rule_engine' | 'gemini';
  modelName: string;
  latencyMs: number;
  promptTokens: number;
  outputTokens: number;
  succeeded: boolean;
  note?: string;
}

export interface ColorPaletteSuggestion {
  id: string;
  name: string;
  colorFamilies: string[];
  hexSwatches: string[];
  whyItSuits: string;
  bestFor: string;
}

export interface ColorMatchResult {
  source: 'photo_gemini' | 'manual_guide';
  modelName?: string;
  occasion: OccasionId;
  suggestedMst?: MonkSkinTone;
  suggestedUndertone: Exclude<SkinUndertone, 'prefer_not_to_say'>;
  toneSummary: string;
  lightingNote: string;
  palettes: ColorPaletteSuggestion[];
  analyzedAt: string;
}

export type MarketplaceId = 'flipkart' | 'amazon' | 'meesho' | 'myntra' | 'ajio' | 'web';

export interface CrossStoreProductMatch {
  id: string;
  store: MarketplaceId;
  storeLabel: string;
  title: string;
  url: string;
  matchNote: string;
  priceDisclaimer: string;
}

export interface CrossStoreSearchTarget {
  itemId?: string;
  name: string;
  slot: GarmentSlot;
  colorFamily: string;
  colorHex?: string;
  fabric?: string;
  fit?: FitPreference;
  maxPriceInr: number;
  searchQuery: string;
  occasion?: OccasionId;
}

export interface Phase0Task {
  id: string;
  priority: 'P0' | 'P1';
  title: string;
  dependencies: string[];
  acceptanceCriteria: string;
  status: 'done' | 'in_progress' | 'pending';
  notes?: string;
}

export interface WaitlistEntry {
  email: string;
  role: string;
  city: string;
  joinedAt: string;
}

export type TimeOfDayContext = 'daytime' | 'evening';
export type WeatherContext = 'warm_humid' | 'cool_indoor';

export interface DailyBriefContext {
  timeOfDay: TimeOfDayContext;
  weather: WeatherContext;
}

export interface WornHistoryEntry {
  templateId: string;
  wornAt: string;
  itemIds: string[];
}

export interface LinkMismatchReport {
  id: string;
  storeName: string;
  itemName: string;
  targetBand: string;
  reportedAt: string;
}

export interface StarterCapsulePreset {
  id: string;
  label: string;
  item: Omit<WardrobeItem, 'id' | 'createdAt'>;
}
