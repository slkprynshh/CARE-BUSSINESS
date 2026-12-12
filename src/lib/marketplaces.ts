import { CurrencyCode, MarketplaceId, PresentationStyle } from '../types/styliq';

export interface StoreDeepLink {
  id: MarketplaceId;
  name: string;
  regionTag: string;
  url: string;
  budgetHint: string;
}

export const MARKETPLACE_META: Record<MarketplaceId, { label: string; region: string }> = {
  flipkart: { label: 'Flipkart', region: 'India' },
  amazon: { label: 'Amazon', region: 'India / Global' },
  meesho: { label: 'Meesho', region: 'India · Value' },
  myntra: { label: 'Myntra', region: 'India · Fashion' },
  ajio: { label: 'AJIO', region: 'India · Curated' },
  web: { label: 'Web Store', region: 'Verified Link' },
};

function presentationKeyword(presentation: PresentationStyle): string {
  if (presentation === 'menswear') return 'men';
  if (presentation === 'womenswear') return 'women';
  return 'unisex';
}

const QUERY_TYPO_MAP: Record<string, string> = {
  bloack: 'black',
  blak: 'black',
  whtie: 'white',
  whiet: 'white',
  overszied: 'oversized',
  ovrsized: 'oversized',
  snekaers: 'sneakers',
  snikers: 'sneakers',
  trouserz: 'trousers',
  tousers: 'trousers',
  chinos: 'chinos',
  cagro: 'cargo',
  jcket: 'jacket',
  jackte: 'jacket',
  lini: 'linen',
  coton: 'cotton',
  navvy: 'navy',
};

/**
 * Normalizes common retail search typos before building pre-filtered store URLs.
 */
export function normalizeSearchQuery(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((token) => {
      const lower = token.toLowerCase();
      return QUERY_TYPO_MAP[lower] ?? token;
    })
    .join(' ');
}

/**
 * Generates safe, budget-scoped external search URLs across major Indian & global marketplaces.
 * Never fabricates individual product IDs, live prices, or stock availability.
 */
export function buildMultiStoreSearchLinks(params: {
  query: string;
  maxPriceInr: number;
  presentation: PresentationStyle;
  currency: CurrencyCode;
}): StoreDeepLink[] {
  const cleanBase = normalizeSearchQuery(params.query);
  const genderTerm = presentationKeyword(params.presentation);
  const fullQuery = cleanBase.toLowerCase().includes(genderTerm)
    ? cleanBase
    : `${cleanBase} ${genderTerm}`.trim();

  const maxInr = Math.max(250, Math.round(params.maxPriceInr));
  const encodedQuery = encodeURIComponent(fullQuery);
  const encodedUnderInr = encodeURIComponent(`${fullQuery} under ${maxInr}`);
  const myntraSlug = encodeURIComponent(fullQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-'));

  if (params.currency === 'INR') {
    return [
      {
        id: 'flipkart',
        name: 'Flipkart',
        regionTag: 'India',
        url: `https://www.flipkart.com/search?q=${encodedQuery}&p%5B%5D=facets.price_range.from%3DMin&p%5B%5D=facets.price_range.to%3D${maxInr}`,
        budgetHint: `Filtered ≤ ₹${maxInr.toLocaleString('en-IN')}`,
      },
      {
        id: 'amazon',
        name: 'Amazon.in',
        regionTag: 'India',
        url: `https://www.amazon.in/s?k=${encodedQuery}&rh=p_36%3A-${maxInr * 100}`,
        budgetHint: `Filtered ≤ ₹${maxInr.toLocaleString('en-IN')}`,
      },
      {
        id: 'meesho',
        name: 'Meesho',
        regionTag: 'Value Fashion',
        url: `https://www.meesho.com/search?q=${encodedUnderInr}`,
        budgetHint: `Budget search ≤ ₹${maxInr.toLocaleString('en-IN')}`,
      },
      {
        id: 'myntra',
        name: 'Myntra',
        regionTag: 'Apparel',
        url: `https://www.myntra.com/${myntraSlug}?rawQuery=${encodedQuery}&f=Price%3A0.0_${maxInr}.0`,
        budgetHint: `Filtered ≤ ₹${maxInr.toLocaleString('en-IN')}`,
      },
      {
        id: 'ajio',
        name: 'AJIO',
        regionTag: 'Curated',
        url: `https://www.ajio.com/search/?text=${encodedUnderInr}`,
        budgetHint: `Budget search ≤ ₹${maxInr.toLocaleString('en-IN')}`,
      },
    ];
  }

  // Global fallback when user switches currency to USD / GBP / AED
  const amazonHost =
    params.currency === 'GBP'
      ? 'https://www.amazon.co.uk/s?k='
      : params.currency === 'AED'
      ? 'https://www.amazon.ae/s?k='
      : 'https://www.amazon.com/s?k=';

  return [
    {
      id: 'amazon',
      name: params.currency === 'GBP' ? 'Amazon UK' : params.currency === 'AED' ? 'Amazon UAE' : 'Amazon',
      regionTag: params.currency,
      url: `${amazonHost}${encodedQuery}`,
      budgetHint: 'Check live regional pricing',
    },
    {
      id: 'flipkart',
      name: 'Flipkart (India)',
      regionTag: 'INR',
      url: `https://www.flipkart.com/search?q=${encodedQuery}&p%5B%5D=facets.price_range.to%3D${maxInr}`,
      budgetHint: `India cap ≤ ₹${maxInr.toLocaleString('en-IN')}`,
    },
    {
      id: 'myntra',
      name: 'Myntra (India)',
      regionTag: 'INR',
      url: `https://www.myntra.com/${myntraSlug}?rawQuery=${encodedQuery}`,
      budgetHint: 'Check live store pricing',
    },
    {
      id: 'meesho',
      name: 'Meesho (India)',
      regionTag: 'INR',
      url: `https://www.meesho.com/search?q=${encodedUnderInr}`,
      budgetHint: 'Check live store pricing',
    },
  ];
}

export function detectMarketplaceFromUrl(url: string): MarketplaceId {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('flipkart.')) return 'flipkart';
    if (host.includes('amazon.')) return 'amazon';
    if (host.includes('meesho.')) return 'meesho';
    if (host.includes('myntra.')) return 'myntra';
    if (host.includes('ajio.')) return 'ajio';
    return 'web';
  } catch {
    return 'web';
  }
}
