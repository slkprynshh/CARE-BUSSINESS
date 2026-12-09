export type BrandVibe =
  | 'Streetwear & Prints'
  | 'Smart Casual'
  | 'Global High-Street';

export interface DesignBrand {
  id: string;
  name: string;
  originTier: 'INDIAN D2C' | 'GLOBAL ICON';
  vibes: BrandVibe[];
  accentHex: string;
  glowRgba: string;
  designDna: string;
  fitProfile: string;
  estPriceRangeInr: [number, number];
  bestOccasion: string;
  buildSearchUrl: (query: string) => string;
}

export const DESIGN_BRANDS: DesignBrand[] = [
  {
    id: 'snitch',
    name: 'Snitch',
    originTier: 'INDIAN D2C',
    vibes: ['Smart Casual'],
    accentHex: '#E5E7EB',
    glowRgba: 'rgba(229, 231, 235, 0.22)',
    designDna: 'Trend-led shirts, Korean-fit trousers & sharp evening partywear.',
    fitProfile: 'Tailored / Korean Relaxed',
    estPriceRangeInr: [999, 2499],
    bestOccasion: 'Party, Casual Date & Campus',
    buildSearchUrl: (q) => `https://www.snitch.co.in/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'bonkers',
    name: 'Bonkers Corner',
    originTier: 'INDIAN D2C',
    vibes: ['Streetwear & Prints'],
    accentHex: '#D4FF00',
    glowRgba: 'rgba(212, 255, 0, 0.25)',
    designDna: 'Heavyweight oversized tees, drop-shoulder hoodies & pop-culture IP drops.',
    fitProfile: 'Boxy / Oversized',
    estPriceRangeInr: [799, 2199],
    bestOccasion: 'Street, College & Weekend',
    buildSearchUrl: (q) => `https://www.bonkerscorner.com/?s=${encodeURIComponent(q)}&post_type=product`,
  },
  {
    id: 'urban-monkey',
    name: 'Urban Monkey',
    originTier: 'INDIAN D2C',
    vibes: ['Streetwear & Prints'],
    accentHex: '#F97316',
    glowRgba: 'rgba(249, 115, 22, 0.26)',
    designDna: 'Skate-rooted graphic streetwear, utility caps, eyewear & artist collabs.',
    fitProfile: 'Boxy / Skate Relaxed',
    estPriceRangeInr: [999, 2999],
    bestOccasion: 'Street, Skate & Night Out',
    buildSearchUrl: (q) => `https://www.urbanmonkey.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'souled-store',
    name: 'The Souled Store',
    originTier: 'INDIAN D2C',
    vibes: ['Streetwear & Prints'],
    accentHex: '#EF4444',
    glowRgba: 'rgba(239, 68, 68, 0.24)',
    designDna: 'Official fandom graphics, heavyweight polos & everyday relaxed capsules.',
    fitProfile: 'Relaxed / Oversized',
    estPriceRangeInr: [699, 1899],
    bestOccasion: 'College, Travel & Casual',
    buildSearchUrl: (q) => `https://www.thesouledstore.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'bluorng',
    name: 'Bluorng',
    originTier: 'INDIAN D2C',
    vibes: ['Streetwear & Prints'],
    accentHex: '#3B82F6',
    glowRgba: 'rgba(59, 130, 246, 0.28)',
    designDna: 'Luxury-weight puff prints, custom embroidery & limited Indian street drops.',
    fitProfile: 'Boxy / Heavyweight',
    estPriceRangeInr: [2200, 4999],
    bestOccasion: 'Street, Art Events & Night Out',
    buildSearchUrl: (q) => `https://bluorng.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'zara',
    name: 'Zara',
    originTier: 'GLOBAL ICON',
    vibes: ['Global High-Street', 'Smart Casual'],
    accentHex: '#F5F5F4',
    glowRgba: 'rgba(245, 245, 244, 0.2)',
    designDna: 'Runway-fast tailoring, architectural blazers & monochrome evening silhouettes.',
    fitProfile: 'Tailored / Sharp',
    estPriceRangeInr: [1990, 5990],
    bestOccasion: 'Interview, Office & Party',
    buildSearchUrl: (q) => `https://www.zara.com/in/en/search?searchTerm=${encodeURIComponent(q)}`,
  },
  {
    id: 'hm',
    name: 'H&M',
    originTier: 'GLOBAL ICON',
    vibes: ['Global High-Street', 'Smart Casual'],
    accentHex: '#E11D48',
    glowRgba: 'rgba(225, 29, 72, 0.24)',
    designDna: 'Accessible Scandi basics, linen-blend shirts & seasonal capsule layers.',
    fitProfile: 'Relaxed / Regular',
    estPriceRangeInr: [799, 2999],
    bestOccasion: 'Campus, Office & Everyday',
    buildSearchUrl: (q) => `https://www2.hm.com/en_in/search-results.html?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'uniqlo',
    name: 'Uniqlo',
    originTier: 'GLOBAL ICON',
    vibes: ['Smart Casual', 'Global High-Street'],
    accentHex: '#DC2626',
    glowRgba: 'rgba(220, 38, 38, 0.24)',
    designDna: 'Breathable AIRism weaves, Japanese LifeWear drape & wrinkle-resistant basics.',
    fitProfile: 'Relaxed / Functional',
    estPriceRangeInr: [990, 3490],
    bestOccasion: 'Minimalist Everyday & Humid Commute',
    buildSearchUrl: (q) => `https://www.uniqlo.com/in/en/search/?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'bershka',
    name: 'Bershka',
    originTier: 'GLOBAL ICON',
    vibes: ['Global High-Street', 'Streetwear & Prints'],
    accentHex: '#A855F7',
    glowRgba: 'rgba(168, 85, 247, 0.26)',
    designDna: 'Gen-Z cropped layers, wide-leg cargos & bold youth-culture graphics.',
    fitProfile: 'Boxy / Cropped',
    estPriceRangeInr: [1490, 3990],
    bestOccasion: 'Street, Concerts & Party',
    buildSearchUrl: (q) => `https://www.bershka.com/in/q/${encodeURIComponent(q)}`,
  },
];
