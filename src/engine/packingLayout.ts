import { SUITCASE_DIMS } from './suitcaseConfig';
import type { AssetCategory } from '../types';

export interface HoverSlot {
  position: [number, number, number];
  rotation: [number, number, number];
  bobPhase: number;
  bobSpeed: number;
  bobAmp: number;
}

export interface PackedSlot {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

/**
 * Per-category bottom extent (in world Y units below mesh center) so projected
 * screen-space labels always sit cleanly beneath every item without overlapping!
 */
export const CATEGORY_BOTTOM_OFFSET: Record<AssetCategory, number> = {
  passport: 0.18,
  wallet: 0.13,
  keys: 0.15,
  pillow: 0.16,
  headphones: 0.15,
  laptop: 0.16,
  tablet: 0.17,
  camera: 0.14,
  charger: 0.12,
  powerbank: 0.14,
  apparel: 0.13,
  hoodie: 0.14,
  jeans: 0.14,
  tshirt: 0.13,
  jacket: 0.15,
  swimwear: 0.13,
  socks: 0.13,
  hat: 0.13,
  shoes: 0.13,
  sandals: 0.13,
  sunglasses: 0.11,
  watch: 0.16,
  umbrella: 0.13,
  toiletries: 0.14,
  sunscreen: 0.16,
  bottle: 0.13,
  book: 0.18,
  meds: 0.13,
  token: 0.11,
};

const CATEGORY_PACKED_POSE: Record<
  AssetCategory,
  { halfHeight: number; rot: [number, number, number]; scale: number }
> = {
  passport: { halfHeight: 0.022, rot: [-0.06, 0.14, 0], scale: 0.94 },
  wallet: { halfHeight: 0.032, rot: [-0.06, 0.16, 0], scale: 0.94 },
  keys: { halfHeight: 0.024, rot: [-0.05, 0.25, 0], scale: 0.94 },
  pillow: { halfHeight: 0.052, rot: [-0.04, 0.08, 0], scale: 0.88 },
  headphones: { halfHeight: 0.072, rot: [Math.PI / 2 - 0.16, 0.12, 0.06], scale: 0.88 },
  laptop: { halfHeight: 0.018, rot: [-0.04, 0.04, 0], scale: 0.88 },
  tablet: { halfHeight: 0.018, rot: [-0.04, 0.12, 0], scale: 0.9 },
  camera: { halfHeight: 0.088, rot: [-0.14, 0.22, 0], scale: 0.92 },
  charger: { halfHeight: 0.042, rot: [-0.1, -0.15, 0], scale: 0.94 },
  powerbank: { halfHeight: 0.026, rot: [-0.06, 0.14, 0], scale: 0.94 },
  apparel: { halfHeight: 0.056, rot: [-0.04, 0.06, 0], scale: 0.94 },
  hoodie: { halfHeight: 0.062, rot: [-0.04, -0.08, 0], scale: 0.92 },
  jeans: { halfHeight: 0.056, rot: [-0.04, 0.1, 0], scale: 0.92 },
  tshirt: { halfHeight: 0.05, rot: [-0.04, -0.1, 0], scale: 0.94 },
  jacket: { halfHeight: 0.064, rot: [-0.04, 0.08, 0], scale: 0.92 },
  swimwear: { halfHeight: 0.044, rot: [-0.04, -0.12, 0], scale: 0.94 },
  socks: { halfHeight: 0.048, rot: [-0.06, 0.18, 0], scale: 0.94 },
  hat: { halfHeight: 0.062, rot: [-0.08, 0.14, 0], scale: 0.92 },
  shoes: { halfHeight: 0.058, rot: [-0.06, -0.24, 0], scale: 0.9 },
  sandals: { halfHeight: 0.046, rot: [-0.05, -0.18, 0], scale: 0.92 },
  sunglasses: { halfHeight: 0.042, rot: [-0.26, 0.15, 0], scale: 0.94 },
  watch: { halfHeight: 0.074, rot: [-0.62, 0.1, 0], scale: 0.94 },
  umbrella: { halfHeight: 0.046, rot: [-0.08, 0.22, 0], scale: 0.92 },
  toiletries: { halfHeight: 0.076, rot: [-0.05, 0.12, 0], scale: 0.9 },
  sunscreen: { halfHeight: 0.048, rot: [Math.PI / 2 - 0.12, 0.16, 0], scale: 0.92 },
  bottle: { halfHeight: 0.072, rot: [-0.12, 0.12, 0], scale: 0.9 },
  book: { halfHeight: 0.03, rot: [-0.05, 0.1, 0], scale: 0.94 },
  meds: { halfHeight: 0.048, rot: [-0.05, 0.12, 0], scale: 0.94 },
  token: { halfHeight: 0.022, rot: [-0.12, 0.08, 0], scale: 0.94 },
};

/**
 * Maximum unpacked items displayed simultaneously in the locked-camera staging tray
 * (remaining items stay queued and glide in smoothly as items get packed — zero off-screen clipping!).
 */
export function getMaxVisibleUnpacked(isPortrait: boolean): number {
  return isPortrait ? 6 : 5;
}

/**
 * Computes spacious, gallery-grade floating hover slots arrayed cleanly in the pure
 * white upper studio space ABOVE the bottom-anchored open suitcase (no cover behind them!).
 */
export function computeHoverSlot(
  unpackedIndex: number,
  visibleUnpacked: number,
  isPortrait: boolean,
): HoverSlot {
  const count = Math.max(1, visibleUnpacked);

  const maxPerRow = isPortrait ? 3 : 5;
  const rowIndex = Math.floor(unpackedIndex / maxPerRow);
  const indexInRow = unpackedIndex % maxPerRow;
  const itemsInThisRow = Math.min(maxPerRow, count - rowIndex * maxPerRow);

  const normalized =
    itemsInThisRow === 1 ? 0 : (indexInRow / (itemsInThisRow - 1)) * 2 - 1;

  const spreadX = isPortrait
    ? Math.min(1.52, (itemsInThisRow - 1) * 0.76)
    : Math.min(2.62, (itemsInThisRow - 1) * 0.66);

  const x = normalized * (spreadX * 0.5);

  // Poised cleanly in the airy upper half of the screen well above the bottom-anchored suitcase!
  const baseHoverY = isPortrait ? 1.54 : 1.52;
  const arcLift = (1 - normalized * normalized) * (isPortrait ? 0.06 : 0.1);
  const rowOffsetY = rowIndex * (isPortrait ? 0.68 : 0.62);
  const y = baseHoverY + arcLift + rowOffsetY;

  const baseZ = isPortrait ? -0.18 : -0.14;
  const arcZ = normalized * normalized * 0.1;
  const rowOffsetZ = rowIndex * -0.2;
  const z = baseZ + arcZ + rowOffsetZ;

  const rotY = -normalized * 0.2;
  const rotX = 0.2;
  const rotZ = -normalized * 0.04;

  return {
    position: [x, y, z],
    rotation: [rotX, rotY, rotZ],
    bobPhase: unpackedIndex * 1.18 + rowIndex * 0.7,
    bobSpeed: 1.25 + (unpackedIndex % 3) * 0.14,
    bobAmp: 0.038,
  };
}

/**
 * Computes grounded flatlay packed coordinates nestled neatly inside the bottom cavity
 * well between the two side compression straps.
 */
export function computePackedSlot(
  slotIndex: number,
  sizeScale: [number, number, number],
  category: AssetCategory = 'token',
): PackedSlot {
  const cols = 3;
  const rows = 2;
  const perLayer = cols * rows;

  const layer = Math.floor(slotIndex / perLayer);
  const idxInLayer = slotIndex % perLayer;
  const col = idxInLayer % cols;
  const row = Math.floor(idxInLayer / cols);

  const usableW = (SUITCASE_DIMS.cavityWidth - 0.96) * sizeScale[0];
  const usableD = (SUITCASE_DIMS.cavityDepth - 0.78) * sizeScale[2];

  const colFrac = col / (cols - 1) - 0.5;
  const rowFrac = row / (rows - 1) - 0.5;

  const nudgeX = Math.sin(slotIndex * 2.3) * 0.03;
  const nudgeZ = Math.cos(slotIndex * 1.9) * 0.025;
  const yawNudge = Math.sin(slotIndex * 3.1) * 0.1;

  const pose = CATEGORY_PACKED_POSE[category] ?? CATEGORY_PACKED_POSE.token;
  const floorTopY = 0.106 * sizeScale[1];
  const layerStep = 0.115 * sizeScale[1];
  const maxCavityY = (SUITCASE_DIMS.rimY - 0.1) * sizeScale[1];
  const y = Math.min(floorTopY + pose.halfHeight * pose.scale + layer * layerStep, maxCavityY);

  return {
    position: [colFrac * usableW + nudgeX, y, rowFrac * usableD + nudgeZ],
    rotation: [pose.rot[0], pose.rot[1] + yawNudge, pose.rot[2]],
    scale: pose.scale,
  };
}

/**
 * Tests whether a world-space point (x, z, optional y) lies inside the suitcase packing drop zone.
 * Requiring y <= 1.22 prevents sky-level floating items from falsely triggering the drop zone
 * on the tilted 1:1 cursor-locked drag plane before the user drags them down to the cavity.
 */
export function isInsideDropZone(
  x: number,
  z: number,
  sizeScale: [number, number, number],
  generousMargin = 0.26,
  y?: number,
): boolean {
  if (y !== undefined && y > 1.22) return false;
  const halfW = SUITCASE_DIMS.width * 0.5 * sizeScale[0] + generousMargin;
  const halfD = SUITCASE_DIMS.depth * 0.5 * sizeScale[2] + generousMargin;
  return Math.abs(x) <= halfW && z >= -halfD && z <= halfD + 0.16;
}
