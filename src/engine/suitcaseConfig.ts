import * as THREE from 'three';
import type { SuitcaseColorId, SuitcaseSizeId } from '../types';

export interface SuitcaseFinishSpec {
  id: SuitcaseColorId;
  name: string;
  subtitle: string;
  swatch: string;
  swatchRing: string;
  finishType: 'gloss' | 'satin' | 'matte';
  shellColor: string;
  shellRoughness: number;
  shellMetalness: number;
  shellClearcoat: number;
  shellClearcoatRoughness: number;
  shellEnvIntensity: number;
  grooveShadowColor: string;
  interiorLining: string;
  interiorTrim: string;
  dividerMesh: string;
  strapColor: string;
  hardwareColor: string;
  hardwareMetalness: number;
  hardwareRoughness: number;
  zipperTapeColor: string;
  zipperTeethColor: string;
  /** High-contrast machined metal color for the tactile zipper carriage & pull tab */
  zipperPullColor: string;
  /** Contrast trim / leather accent for Trunk & Soft Duffel details */
  leatherAccent: string;
  pipingColor: string;
}

export interface SuitcaseStyleSpec {
  id: SuitcaseSizeId;
  name: string;
  subtitle: string;
  description: string;
  scale: [number, number, number];
}

/**
 * Curated iconic 3-color palette: Crimson Red, Cobalt Blue, and Obsidian Black.
 */
export const SUITCASE_FINISHES: Record<SuitcaseColorId, SuitcaseFinishSpec> = {
  red: {
    id: 'red',
    name: 'Crimson Red',
    subtitle: 'Lacquered Finish',
    swatch: '#B80C1E',
    swatchRing: '#6E0511',
    finishType: 'gloss',
    shellColor: '#A80818',
    shellRoughness: 0.18,
    shellMetalness: 0.24,
    shellClearcoat: 0.94,
    shellClearcoatRoughness: 0.08,
    shellEnvIntensity: 1.55,
    grooveShadowColor: '#5C040E',
    interiorLining: '#D0C6B8',
    interiorTrim: '#B5AA9C',
    dividerMesh: '#C4BBAE',
    strapColor: '#680C18',
    hardwareColor: '#D8DDE6',
    hardwareMetalness: 0.94,
    hardwareRoughness: 0.22,
    zipperTapeColor: '#1E1518',
    zipperTeethColor: '#E4E8F0',
    zipperPullColor: '#E6EAF2',
    leatherAccent: '#7C4D2B',
    pipingColor: '#1D1417',
  },
  blue: {
    id: 'blue',
    name: 'Cobalt Blue',
    subtitle: 'Satin Anodized Finish',
    swatch: '#0D3EA8',
    swatchRing: '#072262',
    finishType: 'satin',
    shellColor: '#0A3596',
    shellRoughness: 0.22,
    shellMetalness: 0.34,
    shellClearcoat: 0.8,
    shellClearcoatRoughness: 0.13,
    shellEnvIntensity: 1.58,
    grooveShadowColor: '#06205E',
    interiorLining: '#C7CFD9',
    interiorTrim: '#A4B0C2',
    dividerMesh: '#B8C2D2',
    strapColor: '#0D2252',
    hardwareColor: '#DCE2EC',
    hardwareMetalness: 0.95,
    hardwareRoughness: 0.22,
    zipperTapeColor: '#141B29',
    zipperTeethColor: '#E2E7F0',
    zipperPullColor: '#E6EBF4',
    leatherAccent: '#8F5B34',
    pipingColor: '#111826',
  },
  black: {
    id: 'black',
    name: 'Obsidian Black',
    subtitle: 'Matte Architectural Finish',
    swatch: '#16181F',
    swatchRing: '#08090C',
    finishType: 'matte',
    shellColor: '#101218',
    shellRoughness: 0.32,
    shellMetalness: 0.22,
    shellClearcoat: 0.44,
    shellClearcoatRoughness: 0.26,
    shellEnvIntensity: 1.38,
    grooveShadowColor: '#08090C',
    interiorLining: '#2E323C',
    interiorTrim: '#1E2128',
    dividerMesh: '#3E4350',
    strapColor: '#14161D',
    hardwareColor: '#C4CAD6',
    hardwareMetalness: 0.93,
    hardwareRoughness: 0.24,
    zipperTapeColor: '#0E1015',
    zipperTeethColor: '#D2D7E2',
    zipperPullColor: '#DCE0EA',
    leatherAccent: '#8D5832',
    pipingColor: '#22252E',
  },
};

export const SUITCASE_FINISH_LIST: SuitcaseFinishSpec[] = [
  SUITCASE_FINISHES.red,
  SUITCASE_FINISHES.blue,
  SUITCASE_FINISHES.black,
];

/**
 * Three genuinely distinct suitcase archetypes — each with unique 3D shell architecture,
 * exterior hardware, textures, and trim!
 */
export const SUITCASE_SIZES: Record<SuitcaseSizeId, SuitcaseStyleSpec> = {
  hardshell: {
    id: 'hardshell',
    name: 'Hard-Shell',
    subtitle: 'Ribbed Aluminum',
    description: 'Grooved architectural clamshell',
    scale: [1, 1, 1],
  },
  trunk: {
    id: 'trunk',
    name: 'Vintage Trunk',
    subtitle: 'Leather & Brass',
    description: 'Leather & brass heritage trunk',
    scale: [1.03, 1.03, 0.97],
  },
  softshell: {
    id: 'softshell',
    name: 'Soft Duffel',
    subtitle: 'Ballistic Weave',
    description: 'Woven pack with front pocket',
    scale: [0.97, 0.97, 1.02],
  },
};

export const SUITCASE_SIZE_LIST: SuitcaseStyleSpec[] = [
  SUITCASE_SIZES.hardshell,
  SUITCASE_SIZES.trunk,
  SUITCASE_SIZES.softshell,
];

/** Migrates any legacy V1/V2 color IDs saved in IndexedDB cleanly into Red / Blue / Black */
export function normalizeSuitcaseColor(raw: unknown): SuitcaseColorId {
  if (raw === 'red' || raw === 'blue' || raw === 'black') return raw;
  if (raw === 'obsidian') return 'black';
  if (raw === 'sand') return 'red';
  return 'blue';
}

/** Migrates any legacy V1/V2 size IDs saved in IndexedDB cleanly into the 3 distinct archetypes */
export function normalizeSuitcaseStyle(raw: unknown): SuitcaseSizeId {
  if (raw === 'hardshell' || raw === 'trunk' || raw === 'softshell') return raw;
  if (raw === 'weekender') return 'softshell';
  if (raw === 'check-in') return 'trunk';
  return 'hardshell';
}

/**
 * Canonical suitcase local dimensions (baseline clamshell lying flat on back shell).
 */
export const SUITCASE_DIMS = {
  width: 2.36,
  depth: 1.66,
  cornerRadius: 0.24,
  wallThickness: 0.068,
  halfHeight: 0.42,
  zipperBandHeight: 0.036,
  rimY: 0.456,
  lidOpenAngle: -1.72,
  cavityWidth: 2.12,
  cavityDepth: 1.42,
  cavityFloorY: 0.088,
} as const;

export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w - 0.001, h - 0.001);
  const shape = new THREE.Shape();

  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  shape.closePath();

  return shape;
}

export function createRoundedRectPath(
  width: number,
  height: number,
  radius: number,
): THREE.Path {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w - 0.001, h - 0.001);
  const path = new THREE.Path();

  path.moveTo(-w + r, -h);
  path.lineTo(w - r, -h);
  path.quadraticCurveTo(w, -h, w, -h + r);
  path.lineTo(w, h - r);
  path.quadraticCurveTo(w, h, w - r, h);
  path.lineTo(-w + r, h);
  path.quadraticCurveTo(-w, h, -w, h - r);
  path.lineTo(-w, -h + r);
  path.quadraticCurveTo(-w, -h, -w + r, -h);
  path.closePath();

  return path;
}

export interface PerimeterSample {
  x: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
}

export function sampleZipperPerimeter(
  tInput: number,
  width = SUITCASE_DIMS.width + 0.012,
  depth = SUITCASE_DIMS.depth + 0.012,
  radius = SUITCASE_DIMS.cornerRadius + 0.006,
): PerimeterSample {
  const t = Math.max(0, Math.min(1, tInput));
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw - 0.01, hd - 0.01);

  const straightZ = Math.max(0.01, depth - 2 * r);
  const straightX = Math.max(0.01, width - 2 * r);
  const arcLen = (Math.PI / 2) * r;

  const totalLen = straightZ + arcLen + straightX + arcLen + straightZ;
  let d = t * totalLen;

  if (d <= straightZ) {
    const z = -hd + r + d;
    return { x: -hw, z, tx: 0, tz: 1, nx: -1, nz: 0 };
  }
  d -= straightZ;

  if (d <= arcLen) {
    const theta = Math.PI - (d / arcLen) * (Math.PI / 2);
    const cx = -hw + r;
    const cz = hd - r;
    const nx = Math.cos(theta);
    const nz = Math.sin(theta);
    return {
      x: cx + r * nx,
      z: cz + r * nz,
      tx: nz,
      tz: -nx,
      nx,
      nz,
    };
  }
  d -= arcLen;

  if (d <= straightX) {
    const x = -hw + r + d;
    return { x, z: hd, tx: 1, tz: 0, nx: 0, nz: 1 };
  }
  d -= straightX;

  if (d <= arcLen) {
    const theta = Math.PI / 2 - (d / arcLen) * (Math.PI / 2);
    const cx = hw - r;
    const cz = hd - r;
    const nx = Math.cos(theta);
    const nz = Math.sin(theta);
    return {
      x: cx + r * nx,
      z: cz + r * nz,
      tx: nz,
      tz: -nx,
      nx,
      nz,
    };
  }
  d -= arcLen;

  const z = hd - r - Math.min(d, straightZ);
  return { x: hw, z, tx: 0, tz: -1, nx: 1, nz: 0 };
}
