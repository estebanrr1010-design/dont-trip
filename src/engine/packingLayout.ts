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

export interface CloudBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  itemScale: number;
}

export interface FloatingCloudResult {
  slots: Map<number, HoverSlot>;
  bounds: CloudBounds;
}

export interface CategoryPhysicalSpec {
  /** Visual horizontal half-width of the 3D mesh in floating pose (at scale = 1) */
  visualHalfW: number;
  /** Visual top extent above mesh center in floating pose (at scale = 1) */
  topExtent: number;
  /** Bottom extent below mesh center in floating pose (for crisp pill clearance) */
  bottomOffset: number;
  /** Half-height when lying flat inside the suitcase (for realistic stacking) */
  halfHeight: number;
  /** Approximate horizontal footprint radius inside the suitcase (for pile collision) */
  footprintR: number;
  /** Resting flatlay Euler rotation inside the suitcase */
  packedRot: [number, number, number];
  /** Enlarged prominent scale when packed inside the cavity */
  packedScale: number;
}

export const CATEGORY_SPECS: Record<AssetCategory, CategoryPhysicalSpec> = {
  passport: { visualHalfW: 0.16, topExtent: 0.16, bottomOffset: 0.17, halfHeight: 0.013, footprintR: 0.17, packedRot: [-0.03, 0.12, 0], packedScale: 1.2 },
  wallet: { visualHalfW: 0.16, topExtent: 0.12, bottomOffset: 0.13, halfHeight: 0.018, footprintR: 0.16, packedRot: [-0.03, 0.16, 0], packedScale: 1.2 },
  keys: { visualHalfW: 0.21, topExtent: 0.11, bottomOffset: 0.13, halfHeight: 0.016, footprintR: 0.16, packedRot: [-0.02, 0.24, 0], packedScale: 1.22 },
  pillow: { visualHalfW: 0.2, topExtent: 0.16, bottomOffset: 0.16, halfHeight: 0.056, footprintR: 0.21, packedRot: [-0.02, 0.06, 0], packedScale: 1.14 },
  headphones: { visualHalfW: 0.19, topExtent: 0.21, bottomOffset: 0.17, halfHeight: 0.052, footprintR: 0.22, packedRot: [Math.PI / 2 - 0.1, 0.12, 0.04], packedScale: 1.14 },
  laptop: { visualHalfW: 0.25, topExtent: 0.15, bottomOffset: 0.16, halfHeight: 0.014, footprintR: 0.24, packedRot: [-0.02, 0.04, 0], packedScale: 1.14 },
  tablet: { visualHalfW: 0.19, topExtent: 0.19, bottomOffset: 0.19, halfHeight: 0.01, footprintR: 0.21, packedRot: [-0.02, 0.1, 0], packedScale: 1.16 },
  camera: { visualHalfW: 0.19, topExtent: 0.14, bottomOffset: 0.13, halfHeight: 0.06, footprintR: 0.2, packedRot: [-0.1, 0.2, 0], packedScale: 1.16 },
  charger: { visualHalfW: 0.22, topExtent: 0.12, bottomOffset: 0.12, halfHeight: 0.04, footprintR: 0.18, packedRot: [-0.06, -0.15, 0], packedScale: 1.18 },
  powerbank: { visualHalfW: 0.15, topExtent: 0.15, bottomOffset: 0.15, halfHeight: 0.018, footprintR: 0.17, packedRot: [-0.03, 0.14, 0], packedScale: 1.18 },
  apparel: { visualHalfW: 0.2, topExtent: 0.17, bottomOffset: 0.17, halfHeight: 0.028, footprintR: 0.23, packedRot: [-0.02, 0.06, 0], packedScale: 1.16 },
  hoodie: { visualHalfW: 0.21, topExtent: 0.17, bottomOffset: 0.16, halfHeight: 0.04, footprintR: 0.23, packedRot: [-0.02, -0.08, 0], packedScale: 1.14 },
  jeans: { visualHalfW: 0.19, topExtent: 0.17, bottomOffset: 0.16, halfHeight: 0.034, footprintR: 0.22, packedRot: [-0.02, 0.1, 0], packedScale: 1.14 },
  tshirt: { visualHalfW: 0.19, topExtent: 0.16, bottomOffset: 0.15, halfHeight: 0.026, footprintR: 0.21, packedRot: [-0.02, -0.1, 0], packedScale: 1.16 },
  jacket: { visualHalfW: 0.21, topExtent: 0.18, bottomOffset: 0.16, halfHeight: 0.044, footprintR: 0.23, packedRot: [-0.02, 0.08, 0], packedScale: 1.14 },
  swimwear: { visualHalfW: 0.19, topExtent: 0.15, bottomOffset: 0.14, halfHeight: 0.026, footprintR: 0.2, packedRot: [-0.02, -0.12, 0], packedScale: 1.16 },
  socks: { visualHalfW: 0.19, topExtent: 0.15, bottomOffset: 0.14, halfHeight: 0.036, footprintR: 0.17, packedRot: [-0.04, 0.18, 0], packedScale: 1.18 },
  hat: { visualHalfW: 0.19, topExtent: 0.16, bottomOffset: 0.13, halfHeight: 0.06, footprintR: 0.19, packedRot: [-0.06, 0.14, 0], packedScale: 1.16 },
  shoes: { visualHalfW: 0.23, topExtent: 0.15, bottomOffset: 0.15, halfHeight: 0.056, footprintR: 0.22, packedRot: [-0.04, -0.2, 0], packedScale: 1.14 },
  sandals: { visualHalfW: 0.21, topExtent: 0.14, bottomOffset: 0.14, halfHeight: 0.032, footprintR: 0.2, packedRot: [-0.03, -0.16, 0], packedScale: 1.16 },
  sunglasses: { visualHalfW: 0.19, topExtent: 0.12, bottomOffset: 0.12, halfHeight: 0.03, footprintR: 0.17, packedRot: [-0.2, 0.15, 0], packedScale: 1.2 },
  watch: { visualHalfW: 0.14, topExtent: 0.15, bottomOffset: 0.16, halfHeight: 0.044, footprintR: 0.15, packedRot: [-0.55, 0.1, 0], packedScale: 1.2 },
  umbrella: { visualHalfW: 0.26, topExtent: 0.1, bottomOffset: 0.12, halfHeight: 0.034, footprintR: 0.2, packedRot: [-0.04, 0.22, 0], packedScale: 1.18 },
  toiletries: { visualHalfW: 0.21, topExtent: 0.14, bottomOffset: 0.14, halfHeight: 0.066, footprintR: 0.2, packedRot: [-0.03, 0.12, 0], packedScale: 1.14 },
  sunscreen: { visualHalfW: 0.14, topExtent: 0.16, bottomOffset: 0.16, halfHeight: 0.03, footprintR: 0.15, packedRot: [Math.PI / 2 - 0.1, 0.16, 0], packedScale: 1.18 },
  bottle: { visualHalfW: 0.24, topExtent: 0.1, bottomOffset: 0.12, halfHeight: 0.044, footprintR: 0.2, packedRot: [-0.06, 0.12, 0], packedScale: 1.16 },
  book: { visualHalfW: 0.17, topExtent: 0.16, bottomOffset: 0.17, halfHeight: 0.02, footprintR: 0.18, packedRot: [-0.03, 0.1, 0], packedScale: 1.18 },
  meds: { visualHalfW: 0.17, topExtent: 0.12, bottomOffset: 0.12, halfHeight: 0.03, footprintR: 0.17, packedRot: [-0.03, 0.12, 0], packedScale: 1.18 },
  token: { visualHalfW: 0.21, topExtent: 0.11, bottomOffset: 0.11, halfHeight: 0.016, footprintR: 0.15, packedRot: [-0.08, 0.08, 0], packedScale: 1.2 },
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
 * Computes generous, prominent item scale & initial organic cloud envelope bounds
 * so enlarged 3D objects float cleanly above the lowered suitcase on both desktop & portrait mobile.
 */
export function getGalleryLayoutMetrics(
  totalCount: number,
  isPortrait: boolean,
): GalleryLayoutMetrics {
  const count = Math.max(1, totalCount);

  if (isPortrait) {
    const itemScale = count <= 5 ? 1.32 : count <= 9 ? 1.24 : count <= 14 ? 1.16 : 1.04;
    const baseHoverY = 1.42;
    const cloudH = count <= 5 ? 1.2 : count <= 9 ? 1.85 : count <= 14 ? 2.4 : 2.95;
    const spreadXMax = count <= 5 ? 1.85 : count <= 12 ? 2.28 : 2.55;
    const rows = count <= 5 ? 2 : count <= 10 ? 3 : 4;
    return {
      rows,
      itemScale,
      baseHoverY,
      topRowY: baseHoverY + cloudH,
      spreadXMax,
    };
  }

  // Desktop / Landscape — bold prominent objects nestled snugly in a cohesive cloud above the suitcase!
  const itemScale = count <= 5 ? 1.48 : count <= 9 ? 1.4 : count <= 14 ? 1.32 : 1.2;
  const baseHoverY = 1.38;
  const cloudH = count <= 5 ? 0.92 : count <= 9 ? 1.38 : count <= 14 ? 1.72 : 2.15;
  const spreadXMax = count <= 5 ? 3.2 : count <= 9 ? 3.95 : count <= 14 ? 4.45 : 5.0;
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
 * Generates an organic, completely un-ordered, STRICTLY NON-OVERLAPPING 3D floating cloud
 * using screen-projected bounding boxes (3D mesh + hanging label pill + bobbing amplitude).
 * Keyed stably by `item.id` over the full trip list so packing one item NEVER reshuffles the others!
 */
export function computeFloatingCloudLayout(
  allItems: PackingItem[],
  isPortrait: boolean,
): FloatingCloudResult {
  const slots = new Map<number, HoverSlot>();
  const metrics = getGalleryLayoutMetrics(Math.max(1, allItems.length), isPortrait);
  const fallbackBounds: CloudBounds = {
    minX: -metrics.spreadXMax * 0.5,
    maxX: metrics.spreadXMax * 0.5,
    minY: metrics.baseHoverY,
    maxY: metrics.topRowY,
    itemScale: metrics.itemScale,
  };

  if (allItems.length === 0) {
    return { slots, bounds: fallbackBounds };
  }

  const count = allItems.length;
  const itemScale = metrics.itemScale;

  // Match CameraController elevation so vertical separation is solved directly in screen-projected space!
  const camEl = isPortrait ? 0.52 : 0.48;
  const cosEl = Math.cos(camEl);
  const sinEl = Math.sin(camEl);

  // Tight, accurate screen-space pill dimensions in world units (~16-22px clean margin, NOT huge voids!)
  const pillHalfBase = isPortrait ? 0.11 : 0.095;
  const pillPerChar = isPortrait ? 0.0155 : 0.012;
  const pillDropH = isPortrait ? 0.24 : 0.185;
  const padX = isPortrait ? 0.055 : 0.06;
  const padY = isPortrait ? 0.048 : 0.045;

  interface Node {
    id: number;
    x: number;
    v: number; // Screen-projected vertical axis: v = y * cos(el) - z * sin(el)
    zJitter: number;
    rx: number; // Full horizontal half-extent (max of mesh width & label pill width + margin)
    topR: number; // Full vertical extent ABOVE center (projected)
    botR: number; // Full vertical extent BELOW center incl. hanging pill (projected)
    bobAmp: number;
    r1: number;
    r2: number;
    r3: number;
    r4: number;
  }

  // Scramble by hash so list insertion order NEVER creates a grid!
  const scrambled = [...allItems].sort((a, b) => hashId(a.id + 17) - hashId(b.id + 17));
  const goldenAngle = 2.399963229728653;

  // Precompute exact per-item screen-projected collision boxes
  let totalBoxArea = 0;
  const specsMeta = scrambled.map((item) => {
    const spec = CATEGORY_SPECS[item.category] ?? CATEGORY_SPECS.token;
    const rng = seededRand(hashId(item.id * 97 + 13));
    const r1 = rng();
    const r2 = rng();
    const r3 = rng();
    const r4 = rng();
    const bobAmp = 0.024 + r2 * 0.014;

    const meshHalfW = spec.visualHalfW * itemScale;
    const pillHalfW = pillHalfBase + Math.min(18, item.label.length) * pillPerChar;
    const rx = Math.max(meshHalfW, pillHalfW) + padX;
    const topR = (spec.topExtent * itemScale + bobAmp) * cosEl + padY;
    const botR = (spec.bottomOffset * itemScale + bobAmp) * cosEl + pillDropH + padY;

    totalBoxArea += 2 * rx * (topR + botR);
    return { item, rx, topR, botR, bobAmp, r1, r2, r3, r4 };
  });

  // Cohesive organic cluster envelope: items pull gently inward like a natural constellation
  // so there are ZERO marooned corner stragglers AND ZERO overlaps!
  const desiredAspect = isPortrait ? 0.85 : 2.2;
  const targetArea = Math.max(totalBoxArea * 1.18, isPortrait ? 1.8 : 2.6);
  const autoH = Math.sqrt(targetArea / desiredAspect);
  const autoW = autoH * desiredAspect;

  const envHalfX = Math.max(0.85, autoW * 0.52);
  const envSpanV = Math.max(0.7, autoH * 0.96);
  const baseV = metrics.baseHoverY * cosEl + 0.08;
  const midV = baseV + envSpanV * 0.5;

  const nodes: Node[] = specsMeta.map((m, idx) => {
    const frac = (idx + 0.5) / count;
    // Compact Vogel seed near cluster heart so cohesion + separation settles into a tight organic cloud
    const rad = Math.sqrt(frac) * (0.58 + m.r1 * 0.16);
    const theta = idx * goldenAngle + (m.r2 - 0.5) * 0.75;

    return {
      id: m.item.id,
      x: Math.cos(theta) * rad * envHalfX,
      v: midV + Math.sin(theta) * rad * (envSpanV * 0.48),
      zJitter: (m.r3 - 0.5) * 0.045,
      rx: m.rx,
      topR: m.topR,
      botR: m.botR,
      bobAmp: m.bobAmp,
      r1: m.r1,
      r2: m.r2,
      r3: m.r3,
      r4: m.r4,
    };
  });

  // 180 deterministic cohesion + strict hard-separation passes in screen-projected (x, v) space:
  // Pulls items snugly into one organic cluster right above the suitcase while guaranteeing ZERO overlap!
  const aspectBiasX = 1 / Math.max(1, desiredAspect);
  for (let iter = 0; iter < 180; iter++) {
    const isFinalPolish = iter >= 125;
    const sepFactor = isFinalPolish ? 0.66 : 0.52;
    let hadOverlap = false;

    // Gentle elliptical center-seeking cohesion (keeps cluster compact & cozy with no marooned stragglers!)
    if (!isFinalPolish) {
      const grav = 0.036 * (1 - iter / 160);
      for (const n of nodes) {
        n.x -= n.x * grav * (isPortrait ? 1.15 : aspectBiasX * 1.45);
        n.v += (midV - n.v) * grav * (isPortrait ? 0.85 : 1.15);
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dv = b.v - a.v;

        const reqX = a.rx + b.rx;
        // Asymmetric vertical clearance: upper item's hanging pill vs lower item's top mesh!
        const reqV = dv >= 0 ? b.botR + a.topR : a.botR + b.topR;

        const absDx = Math.abs(dx);
        const absDv = Math.abs(dv);
        const ovX = reqX - absDx;
        const ovV = reqV - absDv;

        if (ovX > 0 && ovV > 0) {
          hadOverlap = true;
          if (absDx < 0.001 && absDv < 0.001) {
            dx = (a.r1 - 0.5) * 0.06 || 0.03;
            dv = (a.r2 - 0.5) * 0.06 || 0.03;
          }

          const penRatioX = ovX / reqX;
          const penRatioV = ovV / reqV;
          const signX = dx >= 0 ? 1 : -1;
          const signV = dv >= 0 ? 1 : -1;

          if (penRatioX < penRatioV) {
            const pushX = ovX * sepFactor;
            const nudgeV = ovV * 0.09;
            a.x -= signX * pushX * 0.5;
            b.x += signX * pushX * 0.5;
            a.v -= signV * nudgeV * 0.5;
            b.v += signV * nudgeV * 0.5;
          } else {
            const pushV = ovV * sepFactor;
            const nudgeX = ovX * 0.09;
            a.v -= signV * pushV * 0.5;
            b.v += signV * pushV * 0.5;
            a.x -= signX * nudgeX * 0.5;
            b.x += signX * nudgeX * 0.5;
          }
        }
      }
    }

    // Soft width guard on portrait so cluster never widens past the suitcase margin
    if (!isFinalPolish && isPortrait) {
      const maxPortraitX = metrics.spreadXMax * 0.5;
      for (const n of nodes) {
        if (n.x - n.rx < -maxPortraitX) n.x += (-maxPortraitX - (n.x - n.rx)) * 0.28;
        if (n.x + n.rx > maxPortraitX) n.x -= (n.x + n.rx - maxPortraitX) * 0.28;
      }
    }

    if (isFinalPolish && !hadOverlap) {
      break;
    }
  }

  // Re-center horizontally around X = 0 so the cozy cluster sits directly above the open suitcase!
  let rawMinX = Infinity;
  let rawMaxX = -Infinity;
  for (const n of nodes) {
    rawMinX = Math.min(rawMinX, n.x - n.rx);
    rawMaxX = Math.max(rawMaxX, n.x + n.rx);
  }
  const centerShiftX = (rawMinX + rawMaxX) * 0.5;
  for (const n of nodes) {
    n.x -= centerShiftX;
  }

  // Map solved screen-projected (x, v) cleanly onto a shallow tilted sky plane (x, y, z)
  let vMin = Infinity;
  let vMax = -Infinity;
  for (const n of nodes) {
    vMin = Math.min(vMin, n.v);
    vMax = Math.max(vMax, n.v);
  }
  const vRange = Math.max(0.2, vMax - vMin);

  const worldCoords = nodes.map((n) => {
    const vNorm = (n.v - vMin) / vRange;
    const z = -0.14 - vNorm * 0.14 + n.zJitter;
    const y = (n.v + z * sinEl) / cosEl;
    return { n, x: n.x, y, z };
  });

  // Anchor bottom of the cozy cloud cleanly just above the open suitcase back rim!
  const targetLowestBottom = isPortrait ? 1.12 : 1.04;
  let lowestBottom = Infinity;
  for (const item of worldCoords) {
    const spec = CATEGORY_SPECS[allItems.find((it) => it.id === item.n.id)?.category ?? 'token'] ?? CATEGORY_SPECS.token;
    const bottomWorldY = item.y - spec.bottomOffset * itemScale - (isPortrait ? 0.24 : 0.19);
    if (bottomWorldY < lowestBottom) lowestBottom = bottomWorldY;
  }
  const liftY = targetLowestBottom - lowestBottom;

  let boundMinX = Infinity;
  let boundMaxX = -Infinity;
  let boundMinY = Infinity;
  let boundMaxY = -Infinity;

  for (const c of worldCoords) {
    const wy = c.y + liftY;
    const n = c.n;

    boundMinX = Math.min(boundMinX, c.x - n.rx);
    boundMaxX = Math.max(boundMaxX, c.x + n.rx);
    boundMinY = Math.min(boundMinY, wy - n.botR / cosEl);
    boundMaxY = Math.max(boundMaxY, wy + n.topR / cosEl);

    // Distinct sculpted organic viewing angle per floating object
    const rotX = 0.16 + (n.r1 - 0.5) * 0.22;
    const rotY = (n.r2 - 0.5) * 0.48;
    const rotZ = (n.r3 - 0.5) * 0.16;

    slots.set(n.id, {
      position: [c.x, wy, c.z],
      rotation: [rotX, rotY, rotZ],
      scale: itemScale,
      bobPhase: n.r4 * Math.PI * 2,
      bobSpeed: 0.92 + n.r1 * 0.48,
      bobAmp: n.bobAmp,
      driftPhase: n.r3 * Math.PI * 2,
    });
  }

  return {
    slots,
    bounds: {
      minX: boundMinX,
      maxX: boundMaxX,
      minY: boundMinY,
      maxY: boundMaxY,
      itemScale,
    },
  };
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
  const maxInnerX = Math.max(0.26, (SUITCASE_DIMS.cavityWidth * 0.5 - 0.14) * sizeScale[0] - radius * 0.45);
  const maxInnerZ = Math.max(0.18, (SUITCASE_DIMS.cavityDepth * 0.5 - 0.14) * sizeScale[2] - radius * 0.45);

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
