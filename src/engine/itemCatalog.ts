import type { AssetCategory } from '../types';

export type ItemGroupId = 'all' | 'essentials' | 'tech' | 'clothing' | 'footwear' | 'care';

export interface ItemGroupTab {
  id: ItemGroupId;
  label: string;
}

export const ITEM_GROUP_TABS: ItemGroupTab[] = [
  { id: 'all', label: 'All' },
  { id: 'essentials', label: 'Essentials' },
  { id: 'tech', label: 'Tech' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'care', label: 'Care' },
];

interface CategoryMatcher {
  category: AssetCategory;
  keywords: string[];
  accentColor: string;
}

const CATEGORY_MATCHERS: CategoryMatcher[] = [
  {
    category: 'passport',
    keywords: ['passport', 'visa', 'boarding', 'ticket', 'document', 'id card'],
    accentColor: '#1E40AF',
  },
  {
    category: 'wallet',
    keywords: ['wallet', 'purse', 'cash', 'credit card', 'cardholder'],
    accentColor: '#9A5B32',
  },
  {
    category: 'keys',
    keywords: ['key', 'keychain', 'fob', 'airtag'],
    accentColor: '#D97706',
  },
  {
    category: 'pillow',
    keywords: ['pillow', 'neck pillow', 'cushion', 'sleep mask', 'eyemask'],
    accentColor: '#E05D44',
  },
  {
    category: 'headphones',
    keywords: ['headphone', 'airpod', 'earbud', 'earphone', 'audio', 'beats', 'bose', 'sony'],
    accentColor: '#2563EB',
  },
  {
    category: 'laptop',
    keywords: ['laptop', 'macbook', 'computer', 'notebook pc'],
    accentColor: '#64748B',
  },
  {
    category: 'tablet',
    keywords: ['tablet', 'ipad', 'kindle', 'e-reader', 'switch', 'steam deck'],
    accentColor: '#4F46E5',
  },
  {
    category: 'camera',
    keywords: ['camera', 'leica', 'fuji', 'lens', 'gopro', 'film', 'polaroid', 'drone'],
    accentColor: '#DC2626',
  },
  {
    category: 'powerbank',
    keywords: ['power bank', 'powerbank', 'battery pack', 'portable charger', 'magsafe'],
    accentColor: '#0D9488',
  },
  {
    category: 'charger',
    keywords: ['charger', 'cable', 'adapter', 'power', 'usb', 'plug', 'cord'],
    accentColor: '#EA580C',
  },
  {
    category: 'sandals',
    keywords: ['sandal', 'flip', 'slide', 'birkenstock', 'slipper', 'espadrille'],
    accentColor: '#B47B48',
  },
  {
    category: 'shoes',
    keywords: ['shoe', 'sneaker', 'boot', 'loafer', 'heel', 'trainer', 'runner', 'cleat'],
    accentColor: '#0F766E',
  },
  {
    category: 'sunglasses',
    keywords: ['sunglass', 'glasses', 'shade', 'eyewear', 'ray-ban', 'frames', 'goggles'],
    accentColor: '#B45309',
  },
  {
    category: 'umbrella',
    keywords: ['umbrella', 'parasol', 'rain'],
    accentColor: '#EAB308',
  },
  {
    category: 'sunscreen',
    keywords: ['sunscreen', 'spf', 'sunblock', 'tanning', 'aloe', 'lotion'],
    accentColor: '#F97316',
  },
  {
    category: 'meds',
    keywords: ['med', 'medicine', 'pill', 'vitamin', 'first aid', 'advil', 'inhaler', 'band-aid'],
    accentColor: '#EF4444',
  },
  {
    category: 'toiletries',
    keywords: [
      'toiletr',
      'toothbrush',
      'toothpaste',
      'shampoo',
      'skincare',
      'perfume',
      'cologne',
      'dopp',
      'makeup',
      'cosmetic',
      'razor',
      'deodorant',
      'lip balm',
    ],
    accentColor: '#A1623B',
  },
  {
    category: 'bottle',
    keywords: ['bottle', 'water', 'flask', 'thermos', 'tumbler', 'mug', 'hydro'],
    accentColor: '#0EA5E9',
  },
  {
    category: 'book',
    keywords: ['book', 'notebook', 'journal', 'magazine', 'guide', 'novel', 'diary', 'moleskine'],
    accentColor: '#15803D',
  },
  {
    category: 'watch',
    keywords: ['watch', 'jewelry', 'ring', 'necklace', 'bracelet', 'accessory', 'smartwatch'],
    accentColor: '#1D4ED8',
  },
  {
    category: 'hoodie',
    keywords: ['hoodie', 'sweatshirt', 'pullover', 'fleece', 'crewneck'],
    accentColor: '#047857',
  },
  {
    category: 'jeans',
    keywords: ['jean', 'denim', 'pant', 'trouser', 'chino', 'legging'],
    accentColor: '#1E40AF',
  },
  {
    category: 'tshirt',
    keywords: ['t-shirt', 'tee', 'tank', 'polo', 'top', 'jersey'],
    accentColor: '#EA580C',
  },
  {
    category: 'jacket',
    keywords: ['jacket', 'coat', 'puffer', 'blazer', 'windbreaker', 'raincoat', 'parka'],
    accentColor: '#334155',
  },
  {
    category: 'swimwear',
    keywords: ['swim', 'bikini', 'trunk', 'beach', 'boardshort', 'wetsuit', 'towel'],
    accentColor: '#06B6D4',
  },
  {
    category: 'socks',
    keywords: ['sock', 'underwear', 'boxer', 'brief', 'lingerie', 'pajama', 'sleepwear'],
    accentColor: '#7C3AED',
  },
  {
    category: 'hat',
    keywords: ['hat', 'cap', 'beanie', 'visor', 'beret', 'bucket hat'],
    accentColor: '#2563EB',
  },
  {
    category: 'apparel',
    keywords: ['shirt', 'sweater', 'dress', 'skirt', 'shorts', 'scarf', 'clothes', 'outfit', 'linen', 'knit'],
    accentColor: '#3B82F6',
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
  return found?.accentColor ?? '#6366F1';
}

export interface QuickAddPreset {
  label: string;
  category: AssetCategory;
  group: Exclude<ItemGroupId, 'all'>;
}

export const QUICK_ADD_PRESETS: QuickAddPreset[] = [
  // Essentials
  { label: 'Passport', category: 'passport', group: 'essentials' },
  { label: 'Wallet', category: 'wallet', group: 'essentials' },
  { label: 'Keys', category: 'keys', group: 'essentials' },
  { label: 'Travel Pillow', category: 'pillow', group: 'essentials' },
  { label: 'Umbrella', category: 'umbrella', group: 'essentials' },

  // Tech
  { label: 'Headphones', category: 'headphones', group: 'tech' },
  { label: 'Camera', category: 'camera', group: 'tech' },
  { label: 'MacBook', category: 'laptop', group: 'tech' },
  { label: 'Tablet', category: 'tablet', group: 'tech' },
  { label: 'Charger', category: 'charger', group: 'tech' },
  { label: 'Power Bank', category: 'powerbank', group: 'tech' },

  // Clothing
  { label: 'Linen Shirt', category: 'apparel', group: 'clothing' },
  { label: 'Hoodie', category: 'hoodie', group: 'clothing' },
  { label: 'Denim Jeans', category: 'jeans', group: 'clothing' },
  { label: 'T-Shirt', category: 'tshirt', group: 'clothing' },
  { label: 'Jacket', category: 'jacket', group: 'clothing' },
  { label: 'Swimwear', category: 'swimwear', group: 'clothing' },
  { label: 'Socks', category: 'socks', group: 'clothing' },
  { label: 'Cap / Hat', category: 'hat', group: 'clothing' },

  // Footwear & Accessories
  { label: 'Sneakers', category: 'shoes', group: 'footwear' },
  { label: 'Sandals', category: 'sandals', group: 'footwear' },
  { label: 'Sunglasses', category: 'sunglasses', group: 'footwear' },
  { label: 'Watch', category: 'watch', group: 'footwear' },

  // Care & Lifestyle
  { label: 'Toiletries', category: 'toiletries', group: 'care' },
  { label: 'Sunscreen', category: 'sunscreen', group: 'care' },
  { label: 'Water Bottle', category: 'bottle', group: 'care' },
  { label: 'Journal', category: 'book', group: 'care' },
  { label: 'Medications', category: 'meds', group: 'care' },
];
