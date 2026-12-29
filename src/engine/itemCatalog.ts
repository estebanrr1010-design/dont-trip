import type { AssetCategory } from '../types';

interface CategoryMatcher {
  category: AssetCategory;
  keywords: string[];
  accentColor: string;
}

const CATEGORY_MATCHERS: CategoryMatcher[] = [
  {
    category: 'passport',
    keywords: ['passport', 'visa', 'id', 'boarding', 'ticket', 'document', 'wallet', 'card'],
    accentColor: '#1E2D45',
  },
  {
    category: 'headphones',
    keywords: ['headphone', 'airpod', 'earbud', 'earphone', 'audio', 'beats', 'bose', 'sony'],
    accentColor: '#2C2D30',
  },
  {
    category: 'laptop',
    keywords: ['laptop', 'macbook', 'ipad', 'tablet', 'computer', 'kindle', 'e-reader'],
    accentColor: '#C9CDD3',
  },
  {
    category: 'camera',
    keywords: ['camera', 'leica', 'fuji', 'lens', 'gopro', 'film', 'polaroid'],
    accentColor: '#2A2B2E',
  },
  {
    category: 'shoes',
    keywords: ['shoe', 'sneaker', 'boot', 'sandal', 'loafer', 'heel', 'trainer', 'slipper', 'flip'],
    accentColor: '#E8E6E1',
  },
  {
    category: 'sunglasses',
    keywords: ['sunglass', 'glasses', 'shade', 'eyewear', 'ray-ban', 'frames', 'goggles'],
    accentColor: '#252322',
  },
  {
    category: 'toiletries',
    keywords: [
      'toiletr',
      'toothbrush',
      'toothpaste',
      'shampoo',
      'skincare',
      'sunscreen',
      'perfume',
      'cologne',
      'dopp',
      'makeup',
      'cosmetic',
      'razor',
      'deodorant',
      'lotion',
      'meds',
      'medicine',
    ],
    accentColor: '#B59E85',
  },
  {
    category: 'charger',
    keywords: [
      'charger',
      'cable',
      'adapter',
      'power',
      'battery',
      'usb',
      'plug',
      'cord',
      'magsafe',
      'bank',
    ],
    accentColor: '#E6E7EB',
  },
  {
    category: 'bottle',
    keywords: ['bottle', 'water', 'flask', 'thermos', 'tumbler', 'mug', 'hydro'],
    accentColor: '#5B746C',
  },
  {
    category: 'book',
    keywords: ['book', 'notebook', 'journal', 'magazine', 'guide', 'novel', 'diary', 'moleskine'],
    accentColor: '#C6B9A6',
  },
  {
    category: 'watch',
    keywords: ['watch', 'jewelry', 'ring', 'necklace', 'bracelet', 'accessory', 'belt'],
    accentColor: '#3C3F46',
  },
  {
    category: 'apparel',
    keywords: [
      'shirt',
      't-shirt',
      'tee',
      'sweater',
      'hoodie',
      'jacket',
      'coat',
      'pants',
      'jeans',
      'shorts',
      'dress',
      'skirt',
      'sock',
      'underwear',
      'pajama',
      'swim',
      'bikini',
      'trunk',
      'scarf',
      'hat',
      'cap',
      'beanie',
      'clothes',
      'outfit',
      'linen',
      'knit',
      'blazer',
      'towel',
    ],
    accentColor: '#8B95A3',
  },
];

export function inferAssetCategory(label: string): AssetCategory {
  const normalized = label.toLowerCase().trim();
  for (const entry of CATEGORY_MATCHERS) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return entry.category;
    }
  }
  return 'token';
}

export function getCategoryAccentColor(category: AssetCategory): string {
  const found = CATEGORY_MATCHERS.find((m) => m.category === category);
  return found?.accentColor ?? '#D7DCE4';
}

export interface QuickAddPreset {
  label: string;
  category: AssetCategory;
}

export const QUICK_ADD_PRESETS: QuickAddPreset[] = [
  { label: 'Passport', category: 'passport' },
  { label: 'Headphones', category: 'headphones' },
  { label: 'Sunglasses', category: 'sunglasses' },
  { label: 'Camera', category: 'camera' },
  { label: 'Sneakers', category: 'shoes' },
  { label: 'USB-C Charger', category: 'charger' },
  { label: 'Cashmere Sweater', category: 'apparel' },
  { label: 'Toiletries', category: 'toiletries' },
  { label: 'MacBook', category: 'laptop' },
  { label: 'Water Bottle', category: 'bottle' },
  { label: 'Journal', category: 'book' },
  { label: 'Watch', category: 'watch' },
];

export const STARTER_TRIP_TEMPLATES = [
  {
    name: 'Kyoto Weekend',
    suitcaseColor: 'titanium' as const,
    suitcaseSize: 'carry-on' as const,
    items: ['Passport', 'Camera', 'Headphones', 'Linen Shirt', 'Sneakers'],
  },
  {
    name: 'Amalfi Coast',
    suitcaseColor: 'sand' as const,
    suitcaseSize: 'weekender' as const,
    items: ['Passport', 'Sunglasses', 'Swimwear', 'Toiletries', 'Journal'],
  },
  {
    name: 'Tokyo Work Trip',
    suitcaseColor: 'obsidian' as const,
    suitcaseSize: 'carry-on' as const,
    items: ['Passport', 'MacBook', 'USB-C Charger', 'Headphones', 'Watch', 'Blazer'],
  },
];
