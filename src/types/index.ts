export type SuitcaseColorId =
  | 'titanium'
  | 'obsidian'
  | 'sand'
  | 'pine'
  | 'chalk';

export type SuitcaseSizeId = 'weekender' | 'carry-on' | 'check-in';

export type AssetCategory =
  | 'passport'
  | 'headphones'
  | 'laptop'
  | 'camera'
  | 'shoes'
  | 'apparel'
  | 'toiletries'
  | 'sunglasses'
  | 'charger'
  | 'bottle'
  | 'book'
  | 'watch'
  | 'token';

export type AppScreen =
  | 'setup_style'
  | 'setup_color'
  | 'setup_items'
  | 'packing';

export type SuitcasePhase =
  | 'open'
  | 'settling'
  | 'closing_lid'
  | 'ready_to_zip'
  | 'completed'
  | 'reopening';

export interface Trip {
  id: number;
  name: string;
  suitcaseColor: SuitcaseColorId;
  suitcaseSize: SuitcaseSizeId;
  isCompleted: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PackingItem {
  id: number;
  tripId: number;
  label: string;
  category: AssetCategory;
  packed: boolean;
  slotIndex: number;
  createdAt: number;
}

export interface UserPreferences {
  id: string;
  activeTripId: number | null;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  hasDraggedBefore: boolean;
}

export interface AssetDescriptor {
  file: string;
  scale?: number;
  rotation?: [number, number, number];
  offset?: [number, number, number];
  envMapIntensity?: number;
  roughnessOverride?: number;
  metalnessOverride?: number;
}

export interface AssetManifest {
  version: number;
  source: string;
  dracoPath: string;
  assets: Partial<Record<AssetCategory | 'suitcase', AssetDescriptor>>;
}
