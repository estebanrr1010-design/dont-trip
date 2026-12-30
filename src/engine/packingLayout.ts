import { SUITCASE_DIMS } from './suitcaseConfig';
import type { AssetCategory, DropPlacement, PackingItem } from '../types';

export interface HoverSlot {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  bobPhase: number;
  bobSpeed: number;
  bobAmp: number;
  driftPhase: number;
}

export interface PackedSlot {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

export interface CategoryPhysicalSpec {
  /** Bottom extent below mesh center in floating pose (for crisp pill clearance) */
  bottomOffset: number;
  /** Half-height when lying flat inside the suitcase (for realistic stacking) */
  halfHeight: number;
  /** Approximate horizontal footprint radius inside the suitcase (for pile collision) */
  footprintR: number;
  /** Resting flatlay Euler rotation inside the suitcase */
  packedRot: [number, number, number];
  /** Scale when packed inside the cavity */
  packedScale: number;
}

export const CATEGORY_SPECS: Record<AssetCategory, CategoryPhysicalSpec> = {
  passport: { bottomOffset: 0.17, halfHeight: 0.011, footprintR: 0.17, packedRot: [-0.03, 0.12, 0], packedScale: 0.96 },
  wallet: { bottomOffset: 0.13, halfHeight: 0.016, footprintR: 0.16, packedRot: [-0.03, 0.16, 0], packedScale: 0.96 },
  keys: { bottomOffset: 0.14, halfHeight: 0.014, footprintR: 0.15, packedRot: [-0.02, 0.24, 0], packedScale: 0.96 },
  pillow: { bottomOffset: 0.16, halfHeight: 0.052, footprintR: 0.2, packedRot: [-0.02, 0.06, 0], packedScale: 0.9 },
  headphones: { bottomOffset: 0.17, halfHeight: 0.048, footprintR: 0.21, packedRot: [Math.PI / 2 - 0.1, 0.12, 0.04], packedScale: 0.9 },
  laptop: { bottomOffset: 0.16, halfHeight: 0.012, footprintR: 0.24, packedRot: [-0.02, 0.04, 0], packedScale: 0.9 },
  tablet: { bottomOffset: 0.19, halfHeight: 0.008, footprintR: 0.21, packedRot: [-0.02, 0.1, 0], packedScale: 0.92 },
  camera: { bottomOffset: 0.13, halfHeight: 0.056, footprintR: 0.19, packedRot: [-0.1, 0.2, 0], packedScale: 0.92 },
  charger: { bottomOffset: 0.12, halfHeight: 0.036, footprintR: 0.17, packedRot: [-0.06, -0.15, 0], packedScale: 0.94 },
  powerbank: { bottomOffset: 0.15, halfHeight: 0.016, footprintR: 0.17, packedRot: [-0.03, 0.14, 0], packedScale: 0.95 },
  apparel: { bottomOffset: 0.17, halfHeight: 0.024, footprintR: 0.23, packedRot: [-0.02, 0.06, 0], packedScale: 0.94 },
  hoodie: { bottomOffset: 0.16, halfHeight: 0.036, footprintR: 0.23, packedRot: [-0.02, -0.08, 0], packedScale: 0.92 },
  jeans: { bottomOffset: 0.16, halfHeight: 0.03, footprintR: 0.22, packedRot: [-0.02, 0.1, 0], packedScale: 0.92 },
  tshirt: { bottomOffset: 0.15, halfHeight: 0.022, footprintR: 0.21, packedRot: [-0.02, -0.1, 0], packedScale: 0.94 },
  jacket: { bottomOffset: 0.16, halfHeight: 0.04, footprintR: 0.23, packedRot: [-0.02, 0.08, 0], packedScale: 0.92 },
  swimwear: { bottomOffset: 0.14, halfHeight: 0.022, footprintR: 0.2, packedRot: [-0.02, -0.12, 0], packedScale: 0.94 },
  socks: { bottomOffset: 0.13, halfHeight: 0.034, footprintR: 0.16, packedRot: [-0.04, 0.18, 0], packedScale: 0.94 },
  hat: { bottomOffset: 0.13, halfHeight: 0.056, footprintR: 0.19, packedRot: [-0.06, 0.14, 0], packedScale: 0.92 },
  shoes: { bottomOffset: 0.14, halfHeight: 0.052, footprintR: 0.22, packedRot: [-0.04, -0.2, 0], packedScale: 0.92 },
  sandals: { bottomOffset: 0.14, halfHeight: 0.028, footprintR: 0.2, packedRot: [-0.03, -0.16, 0], packedScale: 0.94 },
  sunglasses: { bottomOffset: 0.11, halfHeight: 0.026, footprintR: 0.17, packedRot: [-0.2, 0.15, 0], packedScale: 0.95 },
  watch: { bottomOffset: 0.16, halfHeight: 0.042, footprintR: 0.15, packedRot: [-0.55, 0.1, 0], packedScale: 0.95 },
  umbrella: { bottomOffset: 0.12, halfHeight: 0.032, footprintR: 0.19, packedRot: [-0.04, 0.22, 0], packedScale: 0.94 },
  toiletries: { bottomOffset: 0.14, halfHeight: 0.062, footprintR: 0.2, packedRot: [-0.03, 0.12, 0], packedScale: 0.9 },
  sunscreen: { bottomOffset: 0.16, halfHeight: 0.028, footprintR: 0.15, packedRot: [Math.PI / 2 - 0.1, 0.16, 0], packedScale: 0.94 },
  bottle: { bottomOffset: 0.13, halfHeight: 0.042, footprintR: 0.19, packedRot: [-0.06, 0.12, 0], packedScale: 0.92 },
  book: { bottomOffset: 0.17, halfHeight: 0.018, footprintR: 0.18, packedRot: [-0.03, 0.1, 0], packedScale: 0.95 },
  meds: { bottomOffset: 0.12, halfHeight: 0.026, footprintR: 0.17, packedRot: [-0.03, 0.12, 0], packedScale: 0.94 },
  token: { bottomOffset: 0.11, halfHeight: 0.014, footprintR: 0.15, packedRot: [-0.08, 0.08, 0], packedScale: 0.95 },
};

export const CATEGORY_BOTTOM_OFFSET: Record<AssetCategory, number> = Object.fromEntries(
  Object.entries(CATEGORY_SPECS).map(([k, v]) => [k, v.bottomOffset]),
) as Record<AssetCategory, number>;

export interface GalleryLayoutMetrics {
  rows: number;
  itemScale: number;
  baseHoverY: number;
  topRowY: number;
  spreadXMax: number;
}

function seededRand(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashId(id: number): number {
  let h = (id * 2654435761) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Computes responsive organic cloud envelope bounds so ALL floating items stay cleanly
 * visible above the lowered suitcase on both desktop & portrait mobile with NO grid order!
 */
export function getGalleryLayoutMetrics(
  totalCount: number,
  isPortrait: boolean,
): GalleryLayoutMetrics {
  const count = Math.max(1, totalCount);

  if (isPortrait) {
    const itemScale = count <= 5 ? 0.94 : count <= 9 ? 0.84 : count <= 14 ? 0.76 : 0.68;
    const baseHoverY = count <= 5 ? 1.56 : 1.5;
    const cloudH = count <= 5 ? 0.98 : count <= 9 ? 1.48 : count <= 14 ? 1.88 : 2.18;
    const spreadXMax = count <= 5 ? 1.72 : count <= 9 ? 2.06 : 2.26;
    const rows = count <= 5 ? 2 : count <= 10 ? 3 : 4;
    return {
      rows,
      itemScale,
      baseHoverY,
      topRowY: baseHoverY + cloudH,
      spreadXMax,
    };
  }

  // Desktop / Landscape
  const itemScale = count <= 5 ? 0.98 : count <= 10 ? 0.88 : count <= 16 ? 0.8 : 0.72;
  const baseHoverY = count <= 5 ? 1.48 : 1.42;
  const cloudH = count <= 5 ? 0.78 : count <= 10 ? 1.2 : count <= 16 ? 1.48 : 1.72;
  const spreadXMax = count <= 5 ? 2.85 : count <= 10 ? 3.45 : 3.85;
  const rows = count <= 5 ? 1 : count <= 10 ? 2 : 3;

  return {
    rows,
    itemScale,
    baseHoverY,
    topRowY: baseHoverY + cloudH,
    spreadXMax,
  };
}

/**
 * Generates an organic, completely un-ordered, non-overlapping 3D floating constellation
 * (seeded blue-noise scatter + elliptical soft-repulsion relaxation) above the open suitcase.
 * Keyed by `item.id` over the full trip list so packing one item NEVER reshuffles the others!
 */
export function computeFloatingCloudLayout(
  allItems: PackingItem[],
  isPortrait: boolean,
): Map<number, HoverSlot> {
  const result = new Map<number, HoverSlot>();
  if (allItems.length === 0) return result;

  const count = allItems.length;
  const metrics = getGalleryLayoutMetrics(count, isPortrait);

  const halfX = metrics.spreadXMax * 0.5;
  const minY = metrics.baseHoverY;
  const maxY = metrics.topRowY;
  const spanY = Math.max(0.32, maxY - minY);

  // Per-item minimum horizontal & vertical separation (generous clearance for both 3D mesh & label pill!)
  const minSepX = (isPortrait ? 0.72 : 0.78) * metrics.itemScale;
  const minSepY = (isPortrait ? 0.64 : 0.62) * metrics.itemScale;

  // Deterministic un-ordered scatter seed (order-independent of list sequence!)
  interface Node {
    id: number;
    x: number;
    y: number;
    z: number;
    r1: number;
    r2: number;
    r3: number;
    r4: number;
  }

  // Sort by scrambled hash so insertion order NEVER creates a left-to-right grid pattern!
  const scrambled = [...allItems].sort((a, b) => hashId(a.id + 17) - hashId(b.id + 17));
  const goldenAngle = 2.399963229728653;

  const nodes: Node[] = scrambled.map((item, idx) => {
    const rng = seededRand(hashId(item.id * 97 + 13));
    const r1 = rng();
    const r2 = rng();
    const r3 = rng();
    const r4 = rng();

    // Organic Vogel-spiral initial seed with radial & angular jitter -> completely non-grid!
    const frac = (idx + 0.5) / count;
    const rad = Math.sqrt(frac) * (0.86 + r1 * 0.14);
    const theta = idx * goldenAngle + (r2 - 0.5) * 0.9;

    const x = Math.cos(theta) * rad * halfX;
    const y = minY + spanY * 0.5 + Math.sin(theta) * rad * (spanY * 0.5);
    const z = -0.18 + (r3 - 0.5) * 0.44 - ((y - minY) / spanY) * 0.18;

    return { id: item.id, x, y, z, r1, r2, r3, r4 };
  });

  // 48 fast deterministic repulsion passes so ZERO items or labels ever collide,
  // while keeping an organic asymmetrical cloud (NOT aligned rows or columns!)
  for (let iter = 0; iter < 48; iter++) {
    const strength = 0.36 * (1 - iter / 64);

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const nx = dx / minSepX;
        const ny = dy / minSepY;
        const d2 = nx * nx + ny * ny;

        if (d2 < 1.0) {
          const d = Math.sqrt(d2);
          if (d < 0.001) {
            dx = (a.r1 - 0.5) * 0.05;
            dy = (a.r2 - 0.5) * 0.05;
          }
          const push = ((1.0 - d) / Math.max(0.08, d)) * strength;
          const px = (dx / minSepX) * push * minSepX * 0.5;
          const py = (dy / minSepY) * push * minSepY * 0.5;
          a.x -= px;
          a.y -= py;
          b.x += px;
          b.y += py;
        }
      }
    }

    // Soft organic rounded-cloud envelope clamp (tapers gently at top/bottom corners)
    for (const n of nodes) {
      n.y = Math.max(minY, Math.min(maxY, n.y));
      const yNorm = ((n.y - minY) / spanY) * 2 - 1; // -1..+1
      const maxXAtY = halfX * (1 - 0.14 * yNorm * yNorm);
      n.x = Math.max(-maxXAtY, Math.min(maxXAtY, n.x));
    }
  }

  for (const n of nodes) {
    // Organic sculpted viewing angle per floating object (each slightly distinct!)
    const rotX = 0.16 + (n.r1 - 0.5) * 0.24;
    const rotY = (n.r2 - 0.5) * 0.52;
    const rotZ = (n.r3 - 0.5) * 0.18;

    result.set(n.id, {
      position: [n.x, n.y, n.z],
      rotation: [rotX, rotY, rotZ],
      scale: metrics.itemScale,
      bobPhase: n.r4 * Math.PI * 2,
      bobSpeed: 0.92 + n.r1 * 0.48,
      bobAmp: 0.024 + n.r2 * 0.014,
      driftPhase: n.r3 * Math.PI * 2,
    });
  }

  return result;
}

/**
 * Clamps a world-space drop coordinate cleanly inside the open suitcase interior cavity,
 * computes realistic 3D pile stacking directly ON TOP OF any already-packed overlapping items,
 * and adds a subtle natural rest yaw & tilt when perched partially on another object!
 */
export function computeDropPlacement(
  item: PackingItem,
  rawX: number,
  rawZ: number,
  alreadyPackedSiblings: PackingItem[],
  sizeScale: [number, number, number],
): DropPlacement {
  const spec = CATEGORY_SPECS[item.category] ?? CATEGORY_SPECS.token;
  const radius = spec.footprintR * spec.packedScale;
  const halfH = spec.halfHeight * spec.packedScale;

  // Clamp strictly inside the inner fabric cavity walls with safe margin
  const maxInnerX = Math.max(0.28, (SUITCASE_DIMS.cavityWidth * 0.5 - 0.14) * sizeScale[0] - radius * 0.45);
  const maxInnerZ = Math.max(0.2, (SUITCASE_DIMS.cavityDepth * 0.5 - 0.14) * sizeScale[2] - radius * 0.45);

  const dropX = Math.max(-maxInnerX, Math.min(maxInnerX, rawX));
  const dropZ = Math.max(-maxInnerZ, Math.min(maxInnerZ, rawZ));

  const floorTopY = 0.112 * sizeScale[1];
  let supportTopY = floorTopY;
  let tiltX = 0;
  let tiltZ = 0;

  // Check every already-packed item for horizontal overlap -> stack directly ON TOP!
  for (const sib of alreadyPackedSiblings) {
    if (sib.id === item.id || !sib.packed) continue;
    const sibSlot = resolvePackedSlot(sib, sizeScale);
    const sibSpec = CATEGORY_SPECS[sib.category] ?? CATEGORY_SPECS.token;
    const sibR = sibSpec.footprintR * sibSpec.packedScale;
    const sibHalfH = sibSpec.halfHeight * sibSpec.packedScale;

    const dx = dropX - sibSlot.position[0];
    const dz = dropZ - sibSlot.position[2];
    const dist = Math.hypot(dx, dz);
    const contactDist = (radius + sibR) * 0.92;

    if (dist < contactDist) {
      const sibTop = sibSlot.position[1] + sibHalfH;
      if (sibTop > supportTopY) {
        supportTopY = sibTop;
        // Slight realistic slope when perched off-center on top of an underlying object
        const offFrac = Math.min(1, dist / Math.max(0.08, contactDist));
        if (dist > 0.015) {
          tiltZ = -(dx / dist) * offFrac * 0.13;
          tiltX = (dz / dist) * offFrac * 0.13;
        }
      }
    }
  }

  // Cap stack height gracefully right below the closed lid rim so items visibly pile up
  // while still fitting neatly when the lid swings shut!
  const maxCenterY = (SUITCASE_DIMS.rimY - 0.055) * sizeScale[1];
  const rawCenterY = supportTopY + halfH + 0.004;
  const packedY =
    rawCenterY <= maxCenterY
      ? rawCenterY
      : maxCenterY - 0.01 + Math.min(0.025, (rawCenterY - maxCenterY) * 0.18);

  // Organic non-aligned resting yaw angle (messy real-world packing!)
  const rng = seededRand(hashId(item.id * 131 + alreadyPackedSiblings.length * 17));
  const dropYaw = (rng() - 0.5) * 0.95;

  return {
    x: Number(dropX.toFixed(3)),
    z: Number(dropZ.toFixed(3)),
    y: Number(packedY.toFixed(3)),
    yaw: Number(dropYaw.toFixed(3)),
    tiltX: Number(tiltX.toFixed(3)),
    tiltZ: Number(tiltZ.toFixed(3)),
  };
}

/**
 * Resolves the resting 3D transform of a packed item inside the suitcase.
 * Uses the exact saved drop coordinates + stack height (`dropX`, `dropZ`, `packedY`),
 * with an organic pile fallback for any legacy items packed prior to drop-stacking.
 */
export function resolvePackedSlot(
  item: PackingItem,
  sizeScale: [number, number, number],
): PackedSlot {
  const spec = CATEGORY_SPECS[item.category] ?? CATEGORY_SPECS.token;

  if (typeof item.dropX === 'number' && typeof item.dropZ === 'number') {
    const floorTopY = 0.112 * sizeScale[1];
    const y =
      typeof item.packedY === 'number'
        ? item.packedY
        : floorTopY + spec.halfHeight * spec.packedScale;
    const yaw = typeof item.dropYaw === 'number' ? item.dropYaw : 0;
    const tx = typeof item.dropTiltX === 'number' ? item.dropTiltX : 0;
    const tz = typeof item.dropTiltZ === 'number' ? item.dropTiltZ : 0;

    return {
      position: [item.dropX, y, item.dropZ],
      rotation: [spec.packedRot[0] + tx, spec.packedRot[1] + yaw, spec.packedRot[2] + tz],
      scale: spec.packedScale,
    };
  }

  // Deterministic organic pile fallback for pre-existing saved trips without dropX/dropZ
  const rng = seededRand(hashId(item.id * 53 + item.slotIndex * 19));
  const usableW = (SUITCASE_DIMS.cavityWidth - 0.72) * sizeScale[0];
  const usableD = (SUITCASE_DIMS.cavityDepth - 0.58) * sizeScale[2];
  const x = (rng() - 0.5) * usableW;
  const z = (rng() - 0.5) * usableD;
  const floorTopY = 0.112 * sizeScale[1];
  const layer = Math.floor(item.slotIndex / 4);
  const y = Math.min(
    floorTopY + spec.halfHeight * spec.packedScale + layer * 0.068,
    (SUITCASE_DIMS.rimY - 0.07) * sizeScale[1],
  );
  const yaw = (rng() - 0.5) * 0.85;

  return {
    position: [x, y, z],
    rotation: [spec.packedRot[0], spec.packedRot[1] + yaw, spec.packedRot[2]],
    scale: spec.packedScale,
  };
}

/**
 * Tests whether a world-space point (x, z, optional y) lies inside the suitcase packing drop zone.
 */
export function isInsideDropZone(
  x: number,
  z: number,
  sizeScale: [number, number, number],
  generousMargin = 0.24,
  y?: number,
): boolean {
  if (y !== undefined && y > 1.24) return false;
  const halfW = SUITCASE_DIMS.width * 0.5 * sizeScale[0] + generousMargin;
  const halfD = SUITCASE_DIMS.depth * 0.5 * sizeScale[2] + generousMargin;
  return Math.abs(x) <= halfW && z >= -halfD && z <= halfD + 0.16;
}
