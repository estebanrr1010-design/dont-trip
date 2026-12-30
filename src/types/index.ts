export type SuitcaseColorId = 'red' | 'blue' | 'black';

export type SuitcaseSizeId = 'hardshell' | 'trunk' | 'softshell';

export type AssetCategory =
  | 'passport'
  | 'wallet'
  | 'keys'
  | 'pillow'
  | 'headphones'
  | 'laptop'
  | 'tablet'
  | 'camera'
  | 'charger'
  | 'powerbank'
  | 'apparel'
  | 'hoodie'
  | 'jeans'
  | 'tshirt'
  | 'jacket'
  | 'swimwear'
  | 'socks'
  | 'hat'
  | 'shoes'
  | 'sandals'
  | 'sunglasses'
  | 'watch'
  | 'umbrella'
  | 'toiletries'
  | 'sunscreen'
  | 'bottle'
  | 'book'
  | 'meds'
  | 'token';

export type AppScreen =
  | 'setup_style'
  | 'setup_color'
  | 'setup_items'
  | 'packing';

export type SuitcasePhase =
  | 'open'
  | 'confirm_close'
  | 'closing_lid'
  | 'zipping'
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

export interface DropPlacement {
  x: number;
  z: number;
  y?: number;
  yaw?: number;
  tiltX?: number;
  tiltZ?: number;
}

export interface PackingItem {
  id: number;
  tripId: number;
  label: string;
  category: AssetCategory;
  packed: boolean;
  slotIndex: number;
  createdAt: number;
  /** Exact organic drop placement inside the suitcase cavity (optional for backwards compatibility) */
  dropX?: number;
  dropZ?: number;
  packedY?: number;
  dropYaw?: number;
  dropTiltX?: number;
  dropTiltZ?: number;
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
