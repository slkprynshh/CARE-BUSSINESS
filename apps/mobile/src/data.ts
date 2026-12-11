export interface MobileGarment {
  id: string;
  name: string;
  slot: 'top' | 'bottom' | 'layer' | 'footwear';
  color: string;
  colorHex: string;
  fabric: string;
  estPriceInr: number;
}

export interface MobileLook {
  id: string;
  title: string;
  occasion: string;
  vibe: string;
  whyItWorks: string;
  groomingTip: string;
  items: MobileGarment[];
}

export const MOBILE_OCCASIONS = [
  'Campus & College',
  'Tech Interview',
  'Date Night',
  'Party / Night Out',
  'Festive / Sangeet',
] as const;

export const INITIAL_CLOSET: MobileGarment[] = [
  {
    id: 'w-1',
    name: 'Crisp White Linen Shirt',
    slot: 'top',
    color: 'White',
    colorHex: '#F7F7F5',
    fabric: 'Linen-Cotton',
    estPriceInr: 1499,
  },
  {
    id: 'w-2',
    name: 'Charcoal Relaxed Trousers',
    slot: 'bottom',
    color: 'Charcoal',
    colorHex: '#343638',
    fabric: 'Cotton Twill',
    estPriceInr: 1699,
  },
  {
    id: 'w-3',
    name: 'Minimal White Low-Top Sneakers',
    slot: 'footwear',
    color: 'White',
    colorHex: '#FFFFFF',
    fabric: 'Canvas / Leather',
    estPriceInr: 1999,
  },
];

export const MOBILE_LOOKS: MobileLook[] = [
  {
    id: 'look-1',
    title: 'Airy Linen Clarity',
    occasion: 'Tech Interview',
    vibe: 'Smart Casual',
    whyItWorks: 'Breathable weave keeps you composed in warm rooms while relaxed tailoring stays sharp.',
    groomingTip: 'Clean side-part or natural crown volume + matte SPF 50 + fresh citrus-wood scent.',
    items: [
      INITIAL_CLOSET[0],
      INITIAL_CLOSET[1],
      INITIAL_CLOSET[2],
    ],
  },
  {
    id: 'look-2',
    title: 'Obsidian Street Drape',
    occasion: 'Party / Night Out',
    vibe: 'Streetwear',
    whyItWorks: 'Boxy heavyweight top balanced with relaxed cargos for effortless movement.',
    groomingTip: 'Textured matte clay finish + clean neckline trim + warm amber evening scent.',
    items: [
      {
        id: 'cat-1',
        name: 'Emerald Heavyweight Boxy Tee',
        slot: 'top',
        color: 'Emerald',
        colorHex: '#1F4E46',
        fabric: '240 GSM Cotton',
        estPriceInr: 1199,
      },
      INITIAL_CLOSET[1],
      INITIAL_CLOSET[2],
    ],
  },
  {
    id: 'look-3',
    title: 'Indigo Architectural Edit',
    occasion: 'Campus & College',
    vibe: 'Clean Minimal',
    whyItWorks: 'Unstructured indigo overshirt adds structure over a light base without overheating.',
    groomingTip: 'Natural texture + lip balm + subtle clean-musk daytime mist.',
    items: [
      {
        id: 'cat-2',
        name: 'Indigo Relaxed Cotton Overshirt',
        slot: 'layer',
        color: 'Indigo',
        colorHex: '#2D3A4B',
        fabric: 'Cotton Twill',
        estPriceInr: 1899,
      },
      INITIAL_CLOSET[0],
      INITIAL_CLOSET[1],
    ],
  },
  {
    id: 'look-4',
    title: 'Burgundy Evening Camp',
    occasion: 'Date Night',
    vibe: 'Soft Tailored',
    whyItWorks: 'Open camp collar frames the jawline cleanly and pairs effortlessly with neutral trousers.',
    groomingTip: 'Soft natural waves or neat taper + subtle woody-vanilla scent.',
    items: [
      {
        id: 'cat-3',
        name: 'Burgundy Linen Camp Shirt',
        slot: 'top',
        color: 'Burgundy',
        colorHex: '#5E2332',
        fabric: 'Linen Blend',
        estPriceInr: 1399,
      },
      INITIAL_CLOSET[1],
      INITIAL_CLOSET[2],
    ],
  },
  {
    id: 'look-5',
    title: 'Modern Handloom Edit',
    occasion: 'Festive / Sangeet',
    vibe: 'Indo-Modern',
    whyItWorks: 'Handloom texture elevates festive evenings while reusing your own neutral bottoms.',
    groomingTip: 'Defined beard/brow neatness + warm sandalwood-vetiver scent.',
    items: [
      {
        id: 'cat-4',
        name: 'Indigo Handloom Short Kurta',
        slot: 'top',
        color: 'Indigo',
        colorHex: '#2D3A4B',
        fabric: 'Handloom Cotton',
        estPriceInr: 1499,
      },
      INITIAL_CLOSET[1],
      INITIAL_CLOSET[2],
    ],
  },
];

export const COLOR_PALETTES = [
  {
    undertone: 'Warm Undertone',
    notes: 'Earthy ivory, olive, sand, espresso, and rich emerald bring natural warmth.',
    swatches: [
      { name: 'Ivory', hex: '#F3F1EB' },
      { name: 'Olive', hex: '#5D664B' },
      { name: 'Espresso', hex: '#4A3528' },
      { name: 'Emerald', hex: '#1F4E46' },
    ],
  },
  {
    undertone: 'Cool Undertone',
    notes: 'Crisp white, navy, slate, charcoal, and deep burgundy create sharp contrast.',
    swatches: [
      { name: 'White', hex: '#F7F7F5' },
      { name: 'Navy', hex: '#1F3044' },
      { name: 'Slate', hex: '#5F6D78' },
      { name: 'Burgundy', hex: '#5E2332' },
    ],
  },
  {
    undertone: 'Olive / Neutral',
    notes: 'Balanced stone, sage, indigo, and charcoal work across day and night.',
    swatches: [
      { name: 'Stone', hex: '#D8D4C9' },
      { name: 'Sage', hex: '#869682' },
      { name: 'Indigo', hex: '#2D3A4B' },
      { name: 'Charcoal', hex: '#343638' },
    ],
  },
];

export const MOBILE_MARKETPLACES = [
  { name: 'Flipkart', color: '#2874F0', buildUrl: (max: number) => `https://www.flipkart.com/search?q=linen+shirt+men&p%5B%5D=facets.price_range.to%3D${max}` },
  { name: 'Amazon.in', color: '#FF9900', buildUrl: (max: number) => `https://www.amazon.in/s?k=linen+shirt&rh=p_36%3A-${max * 100}` },
  { name: 'Myntra', color: '#FF3F6C', buildUrl: (max: number) => `https://www.myntra.com/shirts?f=Price%3A0.0_${max}.0` },
  { name: 'AJIO', color: '#2C4152', buildUrl: (max: number) => `https://www.ajio.com/search/?text=linen%20shirt%20under%20${max}` },
  { name: 'Meesho', color: '#570D48', buildUrl: (max: number) => `https://www.meesho.com/search?q=linen%20shirt%20under%20${max}` },
];

export const MOBILE_DESIGN_BRANDS = [
  { id: 'snitch', name: 'Snitch', tier: 'INDIAN D2C', dna: 'Korean-fit trousers & party shirts', fit: 'Tailored', range: '₹999–₹2,499', url: 'https://www.snitch.co.in/search?q=shirt' },
  { id: 'bonkers', name: 'Bonkers Corner', tier: 'INDIAN D2C', dna: 'Heavyweight oversized tees & IP drops', fit: 'Boxy', range: '₹799–₹2,199', url: 'https://www.bonkerscorner.com/' },
  { id: 'urban-monkey', name: 'Urban Monkey', tier: 'INDIAN D2C', dna: 'Skate streetwear, caps & artist collabs', fit: 'Boxy', range: '₹999–₹2,999', url: 'https://www.urbanmonkey.com/' },
  { id: 'souled-store', name: 'The Souled Store', tier: 'INDIAN D2C', dna: 'Official fandom prints & relaxed polos', fit: 'Relaxed', range: '₹699–₹1,899', url: 'https://www.thesouledstore.com/' },
  { id: 'bluorng', name: 'Bluorng', tier: 'INDIAN D2C', dna: 'Luxury-weight puff prints & street drops', fit: 'Boxy', range: '₹2,200–₹4,999', url: 'https://bluorng.com/' },
  { id: 'zara', name: 'Zara', tier: 'GLOBAL ICON', dna: 'Architectural tailoring & evening looks', fit: 'Tailored', range: '₹1,990–₹5,990', url: 'https://www.zara.com/in/' },
  { id: 'hm', name: 'H&M', tier: 'GLOBAL ICON', dna: 'Scandi basics & linen-blend layers', fit: 'Relaxed', range: '₹799–₹2,999', url: 'https://www2.hm.com/en_in/' },
  { id: 'uniqlo', name: 'Uniqlo', tier: 'GLOBAL ICON', dna: 'AIRism breathable weaves & LifeWear', fit: 'Relaxed', range: '₹990–₹3,490', url: 'https://www.uniqlo.com/in/' },
  { id: 'bershka', name: 'Bershka', tier: 'GLOBAL ICON', dna: 'Cropped layers & wide-leg cargos', fit: 'Boxy', range: '₹1,490–₹3,990', url: 'https://www.bershka.com/in/' },
];
