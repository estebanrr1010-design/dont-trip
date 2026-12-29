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
 * Per-category resting floor offset & flatlay rotation so every packed item
 * rests flush on the interior twill floor (y = 0.104) with zero floating or floor-sinking.
 */
const CATEGORY_PACKED_POSE: Record<
  AssetCategory,
  { halfHeight: number; rot: [number, number, number]; scale: number }
> = {
  passport: { halfHeight: 0.02, rot: [-0.06, 0.14, 0], scale: 0.92 },
  headphones: { halfHeight: 0.072, rot: [Math.PI / 2 - 0.48, 0.12, 0.06], scale: 0.86 },
  laptop: { halfHeight: 0.018, rot: [-0.04, 0.04, 0], scale: 0.88 },
  camera: { halfHeight: 0.086, rot: [-0.14, 0.22, 0], scale: 0.9 },
  shoes: { halfHeight: 0.056, rot: [-0.06, -0.24, 0], scale: 0.88 },
  sunglasses: { halfHeight: 0.042, rot: [-0.26, 0.15, 0], scale: 0.92 },
  apparel: { halfHeight: 0.054, rot: [-0.04, 0.06, 0], scale: 0.92 },
  toiletries: { halfHeight: 0.076, rot: [-0.05, 0.12, 0], scale: 0.88 },
  charger: { halfHeight: 0.042, rot: [-0.1, -0.15, 0], scale: 0.92 },
  bottle: { halfHeight: 0.072, rot: [-0.12, 0.12, 0], scale: 0.88 },
  book: { halfHeight: 0.03, rot: [-0.05, 0.1, 0], scale: 0.92 },
  watch: { halfHeight: 0.074, rot: [-0.22, 0.1, 0], scale: 0.92 },
  token: { halfHeight: 0.034, rot: [-0.12, 0.08, 0], scale: 0.92 },
};

/**
 * Computes clean, non-overlapping floating hover slots arrayed in an inviting
 * studio arc above the open suitcase cavity, keeping pills clear of the zipper rim
 * and interior divider zipper on both portrait mobile and desktop landscape viewports.
 */
export function computeHoverSlot(
  unpackedIndex: number,
  totalUnpacked: number,
  isPortrait: boolean,
): HoverSlot {
  const count = Math.max(1, totalUnpacked);

  const maxPerRow = isPortrait ? 3 : 5;
  const rowIndex = Math.floor(unpackedIndex / maxPerRow);
  const indexInRow = unpackedIndex % maxPerRow;
  const itemsInThisRow = Math.min(maxPerRow, count - rowIndex * maxPerRow);

  const normalized =
    itemsInThisRow === 1 ? 0 : (indexInRow / (itemsInThisRow - 1)) * 2 - 1;

  const spreadX = isPortrait
    ? Math.min(1.64, (itemsInThisRow - 1) * 0.82)
    : Math.min(2.24, (itemsInThisRow - 1) * 0.56);

  const x = normalized * (spreadX * 0.5);

  // Portrait: elevate both rows cleanly ABOVE the front rim & divider zipper tangents
  const baseHoverY = isPortrait ? 1.56 : 1.48;
  const arcLift = (1 - normalized * normalized) * (isPortrait ? 0.09 : 0.14);
  const rowOffsetY = rowIndex * (isPortrait ? 0.78 : 0.52);
  const y = baseHoverY + arcLift + rowOffsetY;

  const baseZ = isPortrait ? 0.44 : 0.36;
  const arcZ = normalized * normalized * (isPortrait ? 0.12 : 0.2);
  const rowOffsetZ = rowIndex * (isPortrait ? -0.18 : 0.28);
  const z = baseZ + arcZ + rowOffsetZ;

  const rotY = -normalized * 0.24;
  const rotX = 0.14;
  const rotZ = -normalized * 0.04;

  return {
    position: [x, y, z],
    rotation: [rotX, rotY, rotZ],
    bobPhase: unpackedIndex * 1.18 + rowIndex * 0.7,
    bobSpeed: 1.32 + (unpackedIndex % 3) * 0.15,
    bobAmp: 0.042,
  };
}

/**
 * Computes tidy, grounded flatlay packed coordinates nestled squarely inside the
 * suitcase bottom cavity between the two compression straps (x within [-0.62, 0.62]).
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

  // Keep comfortably inside the compression straps (straps sit at x = +/- 0.95)
  const usableW = (SUITCASE_DIMS.cavityWidth - 0.96) * sizeScale[0];
  const usableD = (SUITCASE_DIMS.cavityDepth - 0.78) * sizeScale[2];

  const colFrac = col / (cols - 1) - 0.5;
  const rowFrac = row / (rows - 1) - 0.5;

  const nudgeX = Math.sin(slotIndex * 2.3) * 0.032;
  const nudgeZ = Math.cos(slotIndex * 1.9) * 0.028;
  const yawNudge = Math.sin(slotIndex * 3.1) * 0.12;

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
 * Tests whether a world-space point (x, z) lies inside the suitcase packing drop zone.
 */
export function isInsideDropZone(
  x: number,
  z: number,
  sizeScale: [number, number, number],
  generousMargin = 0.22,
): boolean {
  const halfW = SUITCASE_DIMS.width * 0.5 * sizeScale[0] + generousMargin;
  const halfD = SUITCASE_DIMS.depth * 0.5 * sizeScale[2] + generousMargin;
  return Math.abs(x) <= halfW && Math.abs(z) <= halfD;
}
