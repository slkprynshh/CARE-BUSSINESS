import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  Flag,
  Layers,
  Moon,
  Plus,
  RefreshCw,
  Scissors,
  Shirt,
  Sparkles,
  Sun,
  Thermometer,
} from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/catalog';
import { DESIGN_BRANDS } from '../data/designBrands';
import { trackBetaEvent } from '../lib/analytics';
import { normalizeSearchQuery } from '../lib/marketplaces';
import {
  getRotationBadgeText,
  loadDailyContext,
  loadMismatchReports,
  loadWornHistory,
  saveDailyContext,
  saveMismatchReports,
  saveWornHistory,
  STARTER_CAPSULE_PRESETS,
} from '../lib/retention';
import { AppView, OccasionId, WaitlistEntry, WardrobeItem } from '../types/styliq';
import { ColorSwatch } from './ColorSwatch';
import { EditorialImage } from './EditorialImage';
import { PlatformButton, PlatformId } from './PlatformButton';

interface LandingViewProps {
  onNavigate: (view: AppView) => void;
  onQuickOccasion: (occasion: OccasionId) => void;
  waitlist: WaitlistEntry[];
  onJoinWaitlist: (entry: WaitlistEntry) => void;
  wardrobe?: WardrobeItem[];
  onAddWardrobeItem?: (item: Omit<WardrobeItem, 'id' | 'createdAt'>) => void;
}

type RoutineHeroVibeId = 'everyday_casual' | 'streetwear' | 'minimalist_clean';
type OccasionHeroVibeId = 'date_night' | 'campus_structured' | 'special_occasion';
type HeroVibeId = RoutineHeroVibeId | OccasionHeroVibeId;

const HERO_VIBES: Record<
  HeroVibeId,
  {
    label: string;
    occasion: OccasionId;
    image: string;
    alt: string;
    groomingTip: string;
    outfit: string;
    estBand: string;
    palette: Array<{ name: string; hex: string }>;
  }
> = {
  everyday_casual: {
    label: 'Everyday Casual',
    occasion: 'weekend_smart',
    image: EDITORIAL_IMAGES.hero,
    alt: 'Relaxed everyday casual breathable tee and straight-fit trousers',
    groomingTip: 'Clean natural hair texture + matte SPF 50 + fresh citrus-cedar daytime scent.',
    outfit: 'Heavyweight cotton tee + relaxed slate chinos + clean everyday white sneakers',
    estBand: 'Target Band: ₹2,100 – ₹2,800',
    palette: [
      { name: 'Crisp White', hex: '#FFFFFF' },
      { name: 'Cool Slate', hex: '#525866' },
      { name: 'Jet Ink', hex: '#09090B' },
    ],
  },
  streetwear: {
    label: 'Oversized Street',
    occasion: 'weekend_smart',
    image: EDITORIAL_IMAGES.hero,
    alt: 'Relaxed street-ready indigo and linen smart-casual look',
    groomingTip: 'Textured crop or natural volume + matte clay finish; fresh citrus-wood scent.',
    outfit: 'Boxy heavy cotton tee + relaxed charcoal cargos + clean low-top sneakers',
    estBand: 'Target Band: ₹2,400 – ₹3,100',
    palette: [
      { name: 'Jet Ink', hex: '#09090B' },
      { name: 'Sapphire', hex: '#2563EB' },
      { name: 'Ice Mist', hex: '#F4F6FA' },
    ],
  },
  minimalist_clean: {
    label: 'Minimalist Clean',
    occasion: 'weekend_smart',
    image: EDITORIAL_IMAGES.womenSmart,
    alt: 'Minimalist structured layer over neutral knit and wide-leg trousers',
    groomingTip: 'Low-maintenance natural part + matte SPF 50 + subtle clean-musk mist.',
    outfit: 'Unstructured cotton overshirt + breathable crew knit + wide-leg slate trousers',
    estBand: 'Target Band: ₹2,500 – ₹3,200',
    palette: [
      { name: 'Electric Navy', hex: '#1E3A8A' },
      { name: 'Liquid Silver', hex: '#E2E8F0' },
      { name: 'Crisp White', hex: '#FFFFFF' },
    ],
  },
  date_night: {
    label: 'Date Night',
    occasion: 'casual_date',
    image: EDITORIAL_IMAGES.menSmart,
    alt: 'Breathable crisp shirt paired with tailored dark trousers',
    groomingTip: 'Clean side-part or soft waves + crisp neckline/beard trim + warm amber scent.',
    outfit: 'Breathable linen-blend camp shirt + pleated relaxed trousers + minimal loafers',
    estBand: 'Target Band: ₹2,800 – ₹3,500',
    palette: [
      { name: 'Crisp White', hex: '#FFFFFF' },
      { name: 'Cool Slate', hex: '#525866' },
      { name: 'Jet Ink', hex: '#09090B' },
    ],
  },
  campus_structured: {
    label: 'Campus / Structured',
    occasion: 'campus_presentation',
    image: EDITORIAL_IMAGES.womenSmart,
    alt: 'Structured cotton overshirt and tailored trousers for presentations',
    groomingTip: 'Tapered clean neckline + matte moisturizer + light bergamot scent.',
    outfit: 'Crisp poplin shirt + tailored navy trousers + clean minimalist leather sneakers',
    estBand: 'Target Band: ₹2,600 – ₹3,400',
    palette: [
      { name: 'Crisp White', hex: '#FFFFFF' },
      { name: 'Navy', hex: '#1E3A8A' },
      { name: 'Ice Grey', hex: '#E2E8F0' },
    ],
  },
  special_occasion: {
    label: 'Special Occasion',
    occasion: 'office_formal',
    image: EDITORIAL_IMAGES.menSmart,
    alt: 'Elevated textured overshirt and tailored trousers for special events',
    groomingTip: 'Sharp temple fade or sleek waves + hydrating serum + subtle oud-amber mist.',
    outfit: 'Textured mandarin-collar overshirt + tailored charcoal trousers + loafers',
    estBand: 'Target Band: ₹3,200 – ₹4,500',
    palette: [
      { name: 'Jet Ink', hex: '#09090B' },
      { name: 'Sapphire', hex: '#2563EB' },
      { name: 'Crisp White', hex: '#FFFFFF' },
    ],
  },
};

const ROUTINE_HERO_IDS: RoutineHeroVibeId[] = ['everyday_casual', 'streetwear', 'minimalist_clean'];
const OCCASION_HERO_IDS: OccasionHeroVibeId[] = ['date_night', 'campus_structured', 'special_occasion'];

type RoutineImpactVibe = 'Everyday Casual' | 'Oversized Street' | 'Minimalist Clean';
type OccasionImpactVibe = 'Date Night' | 'Campus / Structured' | 'Special Occasion';
type ImpactVibe = RoutineImpactVibe | OccasionImpactVibe;
type ImpactFocus = 'Full Glow-Up' | 'Upgrade Wardrobe' | 'Hair & Grooming';
type ImpactBudget = 1500 | 3500 | 5000;

const ROUTINE_IMPACT_VIBES: RoutineImpactVibe[] = [
  'Everyday Casual',
  'Oversized Street',
  'Minimalist Clean',
];
const OCCASION_IMPACT_VIBES: OccasionImpactVibe[] = [
  'Date Night',
  'Campus / Structured',
  'Special Occasion',
];

function buildGapPartnerLinks(query: string, maxBudget: number) {
  const q = encodeURIComponent(normalizeSearchQuery(query));
  return [
    { name: 'Flipkart', url: `https://www.flipkart.com/search?q=${q}&p%5B%5D=facets.price_range.from%3DMin&p%5B%5D=facets.price_range.to%3D${maxBudget}` },
    { name: 'Amazon.in', url: `https://www.amazon.in/s?k=${q}&rh=p_36%3A-${maxBudget * 100}` },
    { name: 'Myntra', url: `https://www.myntra.com/${encodeURIComponent(query.toLowerCase().replace(/\s+/g, '-'))}?f=Price%3A0.0_${maxBudget}.0` },
    { name: 'AJIO', url: `https://www.ajio.com/search/?text=${q}&maxPrice=${maxBudget}` },
    { name: 'Snitch', url: `https://www.snitch.co.in/search?q=${q}` },
    { name: 'Bonkers Corner', url: `https://www.bonkerscorner.com/search?q=${q}` },
  ];
}

const MARKETPLACE_PILLS: Array<{ id: PlatformId; label: string; subtitle: string }> = [
  { id: 'flipkart', label: 'Flipkart', subtitle: 'Budget Picks' },
  { id: 'amazon', label: 'Amazon.in', subtitle: 'Fast Basics' },
  { id: 'myntra', label: 'Myntra', subtitle: 'Apparel & Drops' },
  { id: 'ajio', label: 'AJIO', subtitle: 'Curated Street' },
  { id: 'meesho', label: 'Meesho', subtitle: 'Value Finds' },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onNavigate,
  onQuickOccasion,
  waitlist,
  onJoinWaitlist,
  wardrobe = [],
  onAddWardrobeItem,
}) => {
  const [heroOccasionMode, setHeroOccasionMode] = useState(false);
  const [heroVibe, setHeroVibe] = useState<HeroVibeId>('everyday_casual');
  const [impactOccasionMode, setImpactOccasionMode] = useState(false);
  const [impactVibe, setImpactVibe] = useState<ImpactVibe>('Everyday Casual');
  const [impactFocus, setImpactFocus] = useState<ImpactFocus>('Full Glow-Up');
  const [impactBudget, setImpactBudget] = useState<ImpactBudget>(3500);
  const [impactGapCount, setImpactGapCount] = useState<0 | 1>(1);
  const [dailyContext, setDailyContext] = useState(() => loadDailyContext());
  const [wornHistory, setWornHistory] = useState(() => loadWornHistory());
  const [mismatchReports, setMismatchReports] = useState(() => loadMismatchReports());
  const [usefulnessChoice, setUsefulnessChoice] = useState<
    Record<string, 'useful' | 'needs_tweak' | 'not_for_me'>
  >({});
  const [addedToClosetNames, setAddedToClosetNames] = useState<string[]>([]);
  const [activeEngine, setActiveEngine] = useState<'grooming' | 'wardrobe'>('grooming');

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Student (18–24)');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const activeHero = HERO_VIBES[heroVibe];
  const visibleHeroIds = heroOccasionMode ? OCCASION_HERO_IDS : ROUTINE_HERO_IDS;
  const visibleImpactVibes = impactOccasionMode ? OCCASION_IMPACT_VIBES : ROUTINE_IMPACT_VIBES;

  const toggleHeroOccasionMode = () => {
    const next = !heroOccasionMode;
    setHeroOccasionMode(next);
    setHeroVibe(next ? 'date_night' : 'everyday_casual');
  };

  const toggleImpactOccasionMode = () => {
    const next = !impactOccasionMode;
    setImpactOccasionMode(next);
    setImpactVibe(next ? 'Date Night' : 'Everyday Casual');
  };

  const blueprintTemplateKey = `bp_${impactVibe.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
  const blueprintRotation = useMemo(
    () => getRotationBadgeText(blueprintTemplateKey, wornHistory),
    [blueprintTemplateKey, wornHistory]
  );

  const handleMarkBlueprintWorn = () => {
    const nowIso = new Date().toISOString();
    const next = [
      { templateId: blueprintTemplateKey, wornAt: nowIso, itemIds: [] },
      ...wornHistory.filter((h) => h.templateId !== blueprintTemplateKey),
    ];
    setWornHistory(next);
    saveWornHistory(next);
    trackBetaEvent('worn_today', blueprintTemplateKey);
  };

  const handleSwapBlueprintLook = () => {
    const pool = visibleImpactVibes;
    const idx = pool.indexOf(impactVibe as never);
    const nextVibe = pool[(idx + 1) % pool.length];
    setImpactVibe(nextVibe);
  };

  const handleToggleContextTime = () => {
    const next = {
      ...dailyContext,
      timeOfDay: dailyContext.timeOfDay === 'daytime' ? ('evening' as const) : ('daytime' as const),
    };
    setDailyContext(next);
    saveDailyContext(next);
  };

  const handleToggleContextWeather = () => {
    const next = {
      ...dailyContext,
      weather: dailyContext.weather === 'warm_humid' ? ('cool_indoor' as const) : ('warm_humid' as const),
    };
    setDailyContext(next);
    saveDailyContext(next);
  };

  const liveImpactPlan = useMemo(() => {
    const baseFit =
      impactVibe === 'Oversized Street'
        ? 'Drop-shoulder boxy tee + wide-leg relaxed bottoms'
        : impactVibe === 'Minimalist Clean'
        ? 'Crisp straight-cut poplin shirt + tailored neutral trousers'
        : impactVibe === 'Date Night'
        ? 'Breathable linen-blend camp shirt + pleated relaxed trousers'
        : impactVibe === 'Campus / Structured'
        ? 'Structured cotton overshirt + tapered smart chinos'
        : impactVibe === 'Special Occasion'
        ? 'Textured mandarin-collar overshirt + tailored charcoal trousers'
        : 'Heavyweight everyday tee + relaxed slate chinos + clean sneakers';

    const fit =
      dailyContext.weather === 'warm_humid'
        ? `${baseFit} · Breathable high-airflow cotton/linen`
        : `${baseFit} · Clean layered drape`;

    const swatches: Array<{ name: string; hex: string }> =
      impactVibe === 'Oversized Street'
        ? [
            { name: 'Jet Ink', hex: '#09090B' },
            { name: 'Cool Slate', hex: '#525866' },
            { name: 'Crisp White', hex: '#FFFFFF' },
          ]
        : impactVibe === 'Minimalist Clean'
        ? [
            { name: 'Crisp White', hex: '#FFFFFF' },
            { name: 'Electric Navy', hex: '#1E3A8A' },
            { name: 'Ice Grey', hex: '#E2E8F0' },
          ]
        : impactVibe === 'Date Night'
        ? [
            { name: 'Crisp White', hex: '#FFFFFF' },
            { name: 'Cool Slate', hex: '#525866' },
            { name: 'Jet Ink', hex: '#09090B' },
          ]
        : [
            { name: 'Crisp White', hex: '#FFFFFF' },
            { name: 'Sand', hex: '#EAE6DF' },
            { name: 'Cool Slate', hex: '#525866' },
          ];

    const colors = swatches.map((s) => s.name).join(' · ');

    const baseGrooming =
      impactFocus === 'Hair & Grooming'
        ? impactOccasionMode
          ? `Sharp neckline & temple taper for ${impactVibe.toLowerCase()}; finish with matte SPF & clean evening scent.`
          : 'Ask for tapered sides with natural crown texture; pair with matte SPF & clean neckline.'
        : impactFocus === 'Upgrade Wardrobe'
        ? 'Anchor 2 reusable neutral bottoms first so every top multiplies your weekly outfits.'
        : impactVibe === 'Date Night'
        ? 'Clean side-part or soft waves + crisp neckline trim + warm amber evening scent.'
        : impactVibe === 'Campus / Structured'
        ? 'Tapered clean neckline + matte moisturizer + light bergamot daytime scent.'
        : impactVibe === 'Special Occasion'
        ? 'Sharp temple fade or sleek waves + hydrating serum + subtle oud-amber mist.'
        : 'Sync a low-effort natural hair texture + breathable cotton drape + citrus-cedar daytime scent.';

    const grooming = `${baseGrooming} (${
      dailyContext.timeOfDay === 'evening' ? 'Evening: 2 sprays pulse points' : 'Daytime: light mist + SPF'
    })`;

    const upgradeItem =
      impactVibe === 'Oversized Street'
        ? 'Relaxed Charcoal Cargo Trousers'
        : impactVibe === 'Minimalist Clean'
        ? 'Unstructured Ice-Grey Overshirt'
        : impactVibe === 'Date Night'
        ? 'Breathable Linen Camp Shirt'
        : impactVibe === 'Campus / Structured'
        ? 'Crisp White Poplin Overshirt'
        : impactVibe === 'Special Occasion'
        ? 'Textured Mandarin-Collar Shirt'
        : 'Heavyweight Crisp White Crew Tee';

    const upgradeBand =
      impactBudget === 1500
        ? 'Target Band: ₹700 – ₹1,200'
        : impactBudget === 3500
        ? 'Target Band: ₹900 – ₹1,400'
        : 'Target Band: ₹1,400 – ₹2,400';

    const upgradeUnlocks =
      impactVibe === 'Everyday Casual'
        ? 'Unlocks 5+ weekly outfits with your owned slate chinos & white sneakers'
        : 'Unlocks 4+ new outfit combinations from items already in your Closet';

    const budgetNote =
      impactGapCount === 0
        ? '100% Owned · ₹0 incremental spend today'
        : impactBudget === 1500
        ? '2 Owned items + 1 Upgrade Piece (Target Band: ₹700 – ₹1,200)'
        : impactBudget === 3500
        ? '2 Owned items + 1 Upgrade Piece (Target Band: ₹900 – ₹1,400)'
        : '2 Owned items + 1 Upgrade Piece (Target Band: ₹1,400 – ₹2,400)';

    const partnerLinks = buildGapPartnerLinks(upgradeItem, impactBudget);

    return { fit, swatches, colors, grooming, upgradeItem, upgradeBand, upgradeUnlocks, budgetNote, partnerLinks };
  }, [impactVibe, impactFocus, impactBudget, impactGapCount, impactOccasionMode, dailyContext]);

  const handleWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (waitlist.some((w) => w.email === cleanEmail)) {
      setError('This email is already on the waitlist.');
      return;
    }
    setError('');
    onJoinWaitlist({
      email: cleanEmail,
      role,
      city: city.trim() || 'Not specified',
      joinedAt: new Date().toISOString(),
    });
    setEmail('');
    setCity('');
    setSubmitted(true);
  };

  return (
    <div className="bg-[#FFFFFF] text-[#09090B]">
      {/* Bright Luminous Hero (Pure Radiant White) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-[#2563EB] text-[11px] font-semibold uppercase tracking-[0.14em] mb-6">
                <Sparkles className="w-3.5 h-3.5" /> Personal Style &amp; Grooming OS
              </span>
              <h1
                className="font-display font-extrabold text-[#09090B] leading-[1.02] tracking-[-0.025em]"
                style={{ fontSize: 'clamp(2.5rem, 4.5vw, 4rem)' }}
              >
                Look sharp. Dress smart. Stop guessing.
              </h1>
              <p className="mt-5 text-sm sm:text-base text-[#525866] leading-relaxed max-w-[46ch]">
                Pair tailored grooming &amp; hairstyle guidance with build-matched outfits and
                budget-filtered shopping across major marketplaces and original design houses.
              </p>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('blueprint-widget')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs sm:text-sm font-semibold bg-[#2563EB] text-white rounded-full hover:bg-[#1D4ED8] hover:shadow-[0_10px_24px_-6px_rgba(37,99,235,0.4)] transition-all duration-200 cursor-pointer min-h-[44px] whitespace-nowrap active:scale-95"
                >
                  <span>Build My 10-Second Blueprint</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    className="text-xs font-medium text-[#525866] hover:text-[#2563EB] underline underline-offset-4 cursor-pointer"
                  >
                    or explore Shop Smart →
                  </button>
                </div>
              </div>
            </div>

            {/* 3-Metric Impact Strip */}
            <div className="mt-10 pt-6 border-t border-[#E2E8F0] grid grid-cols-3 gap-6">
              <div>
                <p className="font-mono text-base sm:text-lg font-bold text-[#2563EB] tabular-nums">
                  10-Sec
                </p>
                <p className="text-xs text-[#525866] mt-0.5">Style &amp; Groom Match</p>
              </div>
              <div>
                <p className="font-mono text-base sm:text-lg font-bold text-[#09090B] tabular-nums">
                  14+ Stores
                </p>
                <p className="text-xs text-[#525866] mt-0.5">Marketplaces &amp; D2C</p>
              </div>
              <div>
                <p className="font-mono text-base sm:text-lg font-bold text-[#09090B] tabular-nums">
                  100%
                </p>
                <p className="text-xs text-[#525866] mt-0.5">Budget-Filtered</p>
              </div>
            </div>
          </div>

          {/* Interactive Complete Look Breakdown Card (Luminous Ice Mist Frame) */}
          <div className="lg:col-span-6 bg-[#F4F6FA] border border-[#E2E8F0] rounded-3xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] bg-[#FFFFFF] overflow-hidden">
              <EditorialImage
                src={activeHero.image}
                alt={activeHero.alt}
                className="w-full h-full object-cover object-top transition-all duration-300"
                fallbackTitle="STYLIQ Look Breakdown"
                loading="eager"
              />
            </div>

            <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Hero look vibes">
                  {visibleHeroIds.map((vId) => {
                    const active = heroVibe === vId;
                    return (
                      <button
                        key={vId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setHeroVibe(vId)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                          active
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                        }`}
                      >
                        {HERO_VIBES[vId].label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={heroOccasionMode}
                    onClick={toggleHeroOccasionMode}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                      heroOccasionMode
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-white text-[#2563EB] border-[#2563EB]/40 hover:border-[#2563EB]'
                    }`}
                  >
                    {heroOccasionMode ? <RefreshCw className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{heroOccasionMode ? 'Everyday Default' : 'Occasion Mode'}</span>
                  </button>
                </div>
                <span className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                  {activeHero.estBand}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    Hair &amp; Grooming Pairing
                  </p>
                  <p className="text-[#09090B] mt-1 leading-relaxed">{activeHero.groomingTip}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866]">
                    Complete Outfit
                  </p>
                  <p className="text-[#09090B] mt-1 leading-relaxed">{activeHero.outfit}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#525866]">Palette:</span>
                  {activeHero.palette.map((swatch) => (
                    <ColorSwatch key={swatch.name} hex={swatch.hex} label={swatch.name} size="sm" />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onQuickOccasion(activeHero.occasion)}
                  className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                >
                  Open this look →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 10-Second Impact Preview (Cool Ice Mist Section) */}
      <section id="blueprint-widget" className="bg-[#F4F6FA] border-y border-[#E2E8F0] py-16 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                No Login Required · Instant Preview
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#09090B] mt-1">
                See your impact in 10 seconds
              </h2>
            </div>
            <p className="text-xs text-[#525866]">Tap 3 options to preview your custom action card.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    01. Pick your vibe {impactOccasionMode ? '(Occasion Mode)' : '(Everyday Default)'}
                  </p>
                  <button
                    type="button"
                    aria-pressed={impactOccasionMode}
                    onClick={toggleImpactOccasionMode}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                      impactOccasionMode
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-[#F4F6FA] text-[#2563EB] border-[#2563EB]/30 hover:border-[#2563EB]'
                    }`}
                  >
                    {impactOccasionMode ? <RefreshCw className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{impactOccasionMode ? 'Back to Everyday' : 'Occasion Mode'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {visibleImpactVibes.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setImpactVibe(v)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                        impactVibe === v
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525866] mb-2.5">
                  02. Pick your focus
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Full Glow-Up', 'Upgrade Wardrobe', 'Hair & Grooming'] as ImpactFocus[]).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setImpactFocus(f)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                          impactFocus === f
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                        }`}
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866] mb-2.5">
                    03. Max budget
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {([1500, 3500, 5000] as ImpactBudget[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setImpactBudget(b)}
                        className={`px-3.5 py-2 rounded-full text-xs font-mono font-semibold border transition-all cursor-pointer active:scale-95 ${
                          impactBudget === b
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                        }`}
                      >
                        ≤ ₹{b.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866] mb-2.5">
                    04. Closet state
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setImpactGapCount(1)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                        impactGapCount === 1
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      1 Gap · Upgrade Piece
                    </button>
                    <button
                      type="button"
                      onClick={() => setImpactGapCount(0)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                        impactGapCount === 0
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F4F6FA] text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                      }`}
                    >
                      0 Gap · 100% Owned
                    </button>
                  </div>
                </div>
              </div>

              {/* 1-Tap Starter Staples Seeder */}
              <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
                    05. 1-Tap Starter Staples (Seed Closet in 10s)
                  </p>
                  <span className="text-[11px] font-mono text-[#525866]">
                    {wardrobe.length + addedToClosetNames.length} owned
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_CAPSULE_PRESETS.map((preset) => {
                    const owned =
                      wardrobe.some((w) => w.name.toLowerCase() === preset.item.name.toLowerCase()) ||
                      addedToClosetNames.includes(preset.item.name);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={owned}
                        onClick={() => {
                          onAddWardrobeItem?.(preset.item);
                          setAddedToClosetNames((prev) =>
                            prev.includes(preset.item.name) ? prev : [...prev, preset.item.name]
                          );
                          trackBetaEvent('starter_preset_added', preset.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                          owned
                            ? 'bg-[#F4F6FA] text-[#16A34A] border-[#16A34A]/40 cursor-default'
                            : 'bg-white text-[#09090B] border-[#E2E8F0] hover:border-[#2563EB] cursor-pointer'
                        }`}
                      >
                        <ColorSwatch hex={preset.item.colorHex} label={preset.item.colorFamily} size="xs" />
                        <span>{preset.label}</span>
                        {owned ? (
                          <Check className="w-3 h-3 text-[#16A34A]" />
                        ) : (
                          <Plus className="w-3 h-3 text-[#2563EB]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Instant Live Output Card (Pure Radiant White + Electric Sapphire Accent) */}
            <div className="lg:col-span-5 bg-white border border-[#2563EB]/30 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-[0_12px_32px_-16px_rgba(37,99,235,0.25)]">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#2563EB]/10 text-[#2563EB] text-[11px] font-semibold uppercase tracking-wider">
                    10-Second Blueprint
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#525866]">
                    {impactGapCount === 0
                      ? `${2 + addedToClosetNames.length} Owned · 0 Gap`
                      : `${2 + addedToClosetNames.length} Owned · 1 Gap`}
                  </span>
                </div>

                {/* Context Pills + Rotation Cue */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleContextTime}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] hover:border-[#2563EB] font-semibold text-[#09090B] cursor-pointer"
                    >
                      {dailyContext.timeOfDay === 'daytime' ? (
                        <Sun className="w-3 h-3 text-[#2563EB]" />
                      ) : (
                        <Moon className="w-3 h-3 text-[#2563EB]" />
                      )}
                      <span>{dailyContext.timeOfDay === 'daytime' ? 'Daytime' : 'Evening'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleContextWeather}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] hover:border-[#2563EB] font-semibold text-[#09090B] cursor-pointer"
                    >
                      <Thermometer className="w-3 h-3 text-[#2563EB]" />
                      <span>
                        {dailyContext.weather === 'warm_humid' ? 'Warm & Humid' : 'Moderate'}
                      </span>
                    </button>
                  </div>
                  <span className="text-[11px] text-[#525866]">{blueprintRotation.text}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-[#09090B]">
                    {impactVibe} · {impactFocus}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleMarkBlueprintWorn}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        blueprintRotation.wornToday
                          ? 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/40'
                          : 'bg-[#2563EB] text-white border-[#2563EB] hover:bg-[#1D4ED8]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{blueprintRotation.wornToday ? 'Worn Today' : 'Mark Worn Today'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwapBlueprintLook}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#F4F6FA] text-[#09090B] border border-[#E2E8F0] hover:border-[#2563EB] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Swap Look</span>
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5 text-xs text-[#525866] leading-relaxed">
                  <p>
                    <strong className="text-[#09090B]">Recommended Fit:</strong> {liveImpactPlan.fit}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[#09090B]">Color Pairing:</strong>
                    <div className="inline-flex items-center gap-1.5">
                      {liveImpactPlan.swatches.map((sw) => (
                        <ColorSwatch key={sw.name} hex={sw.hex} label={sw.name} size="xs" />
                      ))}
                    </div>
                    <span>{liveImpactPlan.colors}</span>
                  </div>
                  <p>
                    <strong className="text-[#09090B]">Grooming Action:</strong>{' '}
                    {liveImpactPlan.grooming}
                  </p>
                  <p className="text-[#2563EB] font-mono font-semibold pt-1">
                    {liveImpactPlan.budgetNote}
                  </p>
                </div>

                {impactGapCount >= 1 ? (
                  <div className="mt-2 p-4 rounded-xl bg-[#F4F6FA] border border-[#2563EB]/30 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          <Layers className="w-3.5 h-3.5" /> 1-Item Upgrade Piece (Gap-Fill)
                        </p>
                        <p className="text-sm font-bold text-[#09090B] mt-0.5">
                          {liveImpactPlan.upgradeItem}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] font-mono text-[10px] font-semibold text-[#09090B] shrink-0">
                        {liveImpactPlan.upgradeBand}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-[#525866] leading-relaxed">
                        {liveImpactPlan.upgradeUnlocks} ·{' '}
                        <span className="font-mono text-[#09090B]">Catalog rules synced daily</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onAddWardrobeItem?.({
                            name: liveImpactPlan.upgradeItem,
                            slot: 'top',
                            colorFamily: 'Crisp White',
                            colorHex: '#FFFFFF',
                            fabric: 'Breathable Cotton',
                            fit: 'relaxed',
                            formality: 2,
                            climateTags: ['hot_humid', 'moderate'],
                            estimatedValueInr: 1199,
                            wearCount: 0,
                            notes: 'Added from 10-Second Blueprint Gap-Fill',
                          });
                          setAddedToClosetNames((prev) =>
                            prev.includes(liveImpactPlan.upgradeItem)
                              ? prev
                              : [...prev, liveImpactPlan.upgradeItem]
                          );
                          setImpactGapCount(0);
                          trackBetaEvent('starter_preset_added', 'blueprint_gap_fill');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#09090B] text-white hover:bg-[#2563EB] text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add to Wardrobe</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {liveImpactPlan.partnerLinks.map((store) => (
                        <a
                          key={store.name}
                          href={store.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackBetaEvent('gap_fill_click', store.name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] hover:border-[#2563EB] text-[11px] font-semibold text-[#09090B] hover:text-[#2563EB] transition-colors"
                        >
                          <span>{store.name}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <p className="text-[10px] text-[#525866]">
                        Live stock &amp; final checkout price verified directly on partner store.
                      </p>
                      {(() => {
                        const flagged = mismatchReports.some(
                          (r) => r.itemName === liveImpactPlan.upgradeItem
                        );
                        return (
                          <button
                            type="button"
                            disabled={flagged}
                            onClick={() => {
                              const next = [
                                {
                                  id: `mm-${Date.now()}`,
                                  storeName: 'Partner Links',
                                  itemName: liveImpactPlan.upgradeItem,
                                  targetBand: liveImpactPlan.upgradeBand,
                                  reportedAt: new Date().toISOString(),
                                },
                                ...mismatchReports,
                              ];
                              setMismatchReports(next);
                              saveMismatchReports(next);
                              trackBetaEvent('price_stock_mismatch', liveImpactPlan.upgradeItem);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                              flagged
                                ? 'bg-white text-[#525866] border-[#E2E8F0]'
                                : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#2563EB]'
                            }`}
                          >
                            <Flag className="w-2.5 h-2.5" />
                            <span>{flagged ? 'Flagged for Review' : 'Price / Stock Off?'}</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 p-3.5 rounded-xl bg-[#F4F6FA] border border-[#E2E8F0] flex items-center justify-between gap-2">
                    <p className="text-[11px] text-[#525866]">
                      <strong className="text-[#09090B]">100% Owned:</strong> No new purchase needed today.
                    </p>
                    <button
                      type="button"
                      onClick={() => setImpactGapCount(1)}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
                    >
                      Preview 1-Item Upgrade →
                    </button>
                  </div>
                )}

                {/* Quiet Morning Usefulness Check-In */}
                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#525866]">Was this look useful today?</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'useful', label: 'Useful' },
                        { id: 'needs_tweak', label: 'Needs tweak' },
                        { id: 'not_for_me', label: 'Not for me' },
                      ] as const
                    ).map((opt) => {
                      const active = usefulnessChoice[blueprintTemplateKey] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setUsefulnessChoice((prev) => ({
                              ...prev,
                              [blueprintTemplateKey]: opt.id,
                            }));
                            trackBetaEvent('usefulness_checkin', opt.id);
                          }}
                          className={`px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2563EB] text-white border-[#2563EB]'
                              : 'bg-white text-[#525866] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#09090B]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="w-full h-11 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:shadow-[0_10px_24px_-6px_rgba(37,99,235,0.4)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <span>Shop This Look</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Fashion × Grooming Dual-Engine Split (Radiant White) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
            Two Engines · One Cohesive Presence
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#09090B] mt-1">
            Fashion × Grooming Dual Engine
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => setActiveEngine('grooming')}
            className={`text-left p-7 rounded-2xl border transition-all cursor-pointer ${
              activeEngine === 'grooming'
                ? 'bg-[#F4F6FA] border-[#2563EB]'
                : 'bg-white border-[#E2E8F0] hover:border-[#2563EB]/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Scissors className="w-4 h-4" />
                Grooming &amp; Face Architecture
              </span>
              <span className="text-xs font-mono text-[#2563EB] font-semibold">01</span>
            </div>
            <p className="mt-3 text-sm text-[#525866] leading-relaxed">
              Non-medical hair framing, neckline care, and scent direction matched to your face
              shape and climate.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-[#09090B]">
              <li>• Hairstyles matched to face shape &amp; density</li>
              <li>• Sweat-proof SPF &amp; daily presentation steps</li>
              <li>• Occasion-paired fragrance families</li>
            </ul>
          </button>

          <button
            type="button"
            onClick={() => setActiveEngine('wardrobe')}
            className={`text-left p-7 rounded-2xl border transition-all cursor-pointer ${
              activeEngine === 'wardrobe'
                ? 'bg-[#F4F6FA] border-[#2563EB]'
                : 'bg-white border-[#E2E8F0] hover:border-[#2563EB]/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Shirt className="w-4 h-4" />
                Wardrobe &amp; Silhouette Lab
              </span>
              <span className="text-xs font-mono text-[#2563EB] font-semibold">02</span>
            </div>
            <p className="mt-3 text-sm text-[#525866] leading-relaxed">
              Outfit proportions matched to your build, undertone color harmony, and existing
              closet pieces.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-[#09090B]">
              <li>• Closet-first reuse before any new spend</li>
              <li>• MST &amp; undertone color palette matching</li>
              <li>• Strict deterministic budget ceilings</li>
            </ul>
          </button>
        </div>
      </section>

      {/* 3-Step Visual Journey (Cool Ice Mist) */}
      <section id="how-it-works" className="bg-[#F4F6FA] border-y border-[#E2E8F0] py-16 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
            Simple 3-Step Flow
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#09090B] mt-1 mb-8">
            How it upgrades your daily routine
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01.',
                title: 'Decode Your Blueprint',
                body: 'Understand your build, face shape, and best colors in 60 seconds—with zero mandatory photos.',
              },
              {
                step: '02.',
                title: 'Pair Grooming + Fits',
                body: 'Get cohesive head-to-toe looks so you never mismatch a great outfit with the wrong grooming.',
              },
              {
                step: '03.',
                title: 'Shop Smart, Pay Less',
                body: 'Compare D2C drop houses (Bonkers Corner, Snitch) and major marketplaces filtered strictly to your budget.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-7 rounded-2xl bg-white border border-[#E2E8F0] space-y-2.5"
              >
                <span className="font-mono text-sm font-bold text-[#2563EB]">{item.step}</span>
                <h3 className="text-base font-bold text-[#09090B]">{item.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand-Themed Multi-Platform & Drop Hub Preview (Radiant White) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              Cross-Store + D2C Reach
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#09090B] mt-1">
              Marketplaces &amp; Original Design Houses
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold cursor-pointer self-start sm:self-auto active:scale-95 transition-all"
          >
            <span>Open Full Shop Smart Comparator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {MARKETPLACE_PILLS.map((p) => (
            <PlatformButton
              key={p.id}
              platform={p.id}
              subtitle={p.subtitle}
              onClick={() => onNavigate('shop')}
              className="w-full"
            >
              {p.label}
            </PlatformButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="text-xs font-medium text-[#525866] mr-1">Featured Drop Houses:</span>
          {DESIGN_BRANDS.slice(0, 6).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-3.5 py-1.5 rounded-full bg-[#F4F6FA] border border-[#E2E8F0] text-xs font-semibold text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              {b.name}
            </button>
          ))}
        </div>
      </section>

      {/* Final CTA Banner + Local Beta Waitlist */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-18 space-y-10">
        <div className="bg-[#F4F6FA] border border-[#E2E8F0] rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              Adults 18+ · Zero Body Scores
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#09090B] mt-1">
              Ready to upgrade how you show up?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('style')}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:shadow-[0_10px_24px_-6px_rgba(37,99,235,0.4)] text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <span>Start Your Free Style Match</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleWaitlist}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h3 className="text-base font-bold text-[#09090B]">Join the early beta</h3>
            <p className="text-xs text-[#525866]">
              Adults 18–39 · Saved locally{waitlist.length > 0 ? ` · ${waitlist.length} joined` : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label htmlFor="waitlist-email" className="sr-only">
                Email address
              </label>
              <input
                id="waitlist-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSubmitted(false);
                }}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] placeholder:text-[#525866]"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="waitlist-role" className="sr-only">
                Group
              </label>
              <select
                id="waitlist-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B]"
              >
                <option>Student (18–24)</option>
                <option>Early-Career (22–30)</option>
                <option>Campus Ambassador</option>
                <option>International</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full h-11 px-4 text-xs font-semibold bg-[#09090B] text-white rounded-xl hover:bg-[#2563EB] transition-colors cursor-pointer whitespace-nowrap"
              >
                Join waitlist
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (optional)"
              className="w-full sm:max-w-[220px] h-9 px-3 text-xs bg-[#F4F6FA] border border-[#E2E8F0] rounded-xl text-[#09090B] placeholder:text-[#525866]"
            />
            {error && <p className="text-xs text-[#DC2626]">{error}</p>}
            {submitted && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#16A34A] font-medium">
                <Check className="w-3.5 h-3.5" />
                You’re on the local preview waitlist.
              </p>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};
