import * as THREE from 'three';
import type { SuitcaseColorId, SuitcaseSizeId } from '../types';

export interface SuitcaseFinishSpec {
  id: SuitcaseColorId;
  name: string;
  subtitle: string;
  swatch: string;
  swatchRing: string;
  finishType: 'metallic' | 'matte';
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
  accentStitch: string;
}

export interface SuitcaseSizeSpec {
  id: SuitcaseSizeId;
  name: string;
  subtitle: string;
  scale: [number, number, number];
}

export const SUITCASE_FINISHES: Record<SuitcaseColorId, SuitcaseFinishSpec> = {
  titanium: {
    id: 'titanium',
    name: 'Titanium Silver',
    subtitle: 'Anodized Aluminum',
    swatch: '#CFD3DA',
    swatchRing: '#9EA3AC',
    finishType: 'metallic',
    shellColor: '#CED2D9',
    shellRoughness: 0.27,
    shellMetalness: 0.72,
    shellClearcoat: 0.26,
    shellClearcoatRoughness: 0.24,
    shellEnvIntensity: 1.05,
    grooveShadowColor: '#A9AEB8',
    interiorLining: '#E4E3E0',
    interiorTrim: '#C5C3BE',
    dividerMesh: '#D5D4D0',
    strapColor: '#54565C',
    hardwareColor: '#C5C9D1',
    hardwareMetalness: 0.88,
    hardwareRoughness: 0.22,
    zipperTapeColor: '#36383D',
    zipperTeethColor: '#D6DAE2',
    zipperPullColor: '#32353D',
    accentStitch: '#9699A2',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Matte Obsidian',
    subtitle: 'Satin Polycarbonate',
    swatch: '#1E1F23',
    swatchRing: '#0E0F12',
    finishType: 'matte',
    shellColor: '#1B1C20',
    shellRoughness: 0.46,
    shellMetalness: 0.06,
    shellClearcoat: 0.14,
    shellClearcoatRoughness: 0.44,
    shellEnvIntensity: 0.65,
    grooveShadowColor: '#121316',
    interiorLining: '#4C4F59',
    interiorTrim: '#363942',
    dividerMesh: '#5A5E69',
    strapColor: '#22242A',
    hardwareColor: '#5C606A',
    hardwareMetalness: 0.86,
    hardwareRoughness: 0.26,
    zipperTapeColor: '#16171B',
    zipperTeethColor: '#7A7F8B',
    zipperPullColor: '#C8CCD4',
    accentStitch: '#5A5D67',
  },
  sand: {
    id: 'sand',
    name: 'Desert Sand',
    subtitle: 'Matte Polycarbonate',
    swatch: '#D8CEBF',
    swatchRing: '#B2A592',
    finishType: 'matte',
    shellColor: '#D8CEBF',
    shellRoughness: 0.46,
    shellMetalness: 0.05,
    shellClearcoat: 0.14,
    shellClearcoatRoughness: 0.45,
    shellEnvIntensity: 0.82,
    grooveShadowColor: '#BFB29F',
    interiorLining: '#E7E1D7',
    interiorTrim: '#CFC5B6',
    dividerMesh: '#D9D0C3',
    strapColor: '#7B7062',
    hardwareColor: '#C6B296',
    hardwareMetalness: 0.85,
    hardwareRoughness: 0.24,
    zipperTapeColor: '#7A6E5F',
    zipperTeethColor: '#D6C4AA',
    zipperPullColor: '#483F36',
    accentStitch: '#A69886',
  },
  pine: {
    id: 'pine',
    name: 'Midnight Pine',
    subtitle: 'Satin Polycarbonate',
    swatch: '#273832',
    swatchRing: '#192622',
    finishType: 'matte',
    shellColor: '#263832',
    shellRoughness: 0.44,
    shellMetalness: 0.07,
    shellClearcoat: 0.16,
    shellClearcoatRoughness: 0.4,
    shellEnvIntensity: 0.78,
    grooveShadowColor: '#1B2823',
    interiorLining: '#D7DBD8',
    interiorTrim: '#B5BDB8',
    dividerMesh: '#C5CBC7',
    strapColor: '#263530',
    hardwareColor: '#B8BEC2',
    hardwareMetalness: 0.88,
    hardwareRoughness: 0.22,
    zipperTapeColor: '#1D2B26',
    zipperTeethColor: '#C7CDD1',
    zipperPullColor: '#CFD4D9',
    accentStitch: '#697B74',
  },
  chalk: {
    id: 'chalk',
    name: 'Alpine Chalk',
    subtitle: 'Ceramic Matte',
    swatch: '#ECECE7',
    swatchRing: '#C9C9C3',
    finishType: 'matte',
    shellColor: '#E5E5DF',
    shellRoughness: 0.4,
    shellMetalness: 0.04,
    shellClearcoat: 0.22,
    shellClearcoatRoughness: 0.34,
    shellEnvIntensity: 0.86,
    grooveShadowColor: '#CECEC8',
    interiorLining: '#E4E3DF',
    interiorTrim: '#CCCAC4',
    dividerMesh: '#D8D6D1',
    strapColor: '#6C6D72',
    hardwareColor: '#BFC2C9',
    hardwareMetalness: 0.88,
    hardwareRoughness: 0.2,
    zipperTapeColor: '#7E8086',
    zipperTeethColor: '#CFD2D8',
    zipperPullColor: '#34363E',
    accentStitch: '#9B9DA3',
  },
};

export const SUITCASE_FINISH_LIST: SuitcaseFinishSpec[] = Object.values(SUITCASE_FINISHES);

export const SUITCASE_SIZES: Record<SuitcaseSizeId, SuitcaseSizeSpec> = {
  weekender: {
    id: 'weekender',
    name: 'Weekender',
    subtitle: 'Compact',
    scale: [0.91, 0.93, 0.91],
  },
  'carry-on': {
    id: 'carry-on',
    name: 'Carry-On',
    subtitle: 'Classic',
    scale: [1, 1, 1],
  },
  'check-in': {
    id: 'check-in',
    name: 'Check-In',
    subtitle: 'Generous',
    scale: [1.09, 1.04, 1.08],
  },
};

export const SUITCASE_SIZE_LIST: SuitcaseSizeSpec[] = Object.values(SUITCASE_SIZES);

/**
 * Canonical suitcase local dimensions (Carry-On baseline, lying flat on back shell).
 * - Width (X): 2.36 (wheels at -X, telescopic handle housing at +X)
 * - Depth (Z): 1.66 (hinge/gusset at -Z, front TSA lock & side carry handle at +Z)
 * - Half-shell height (Y): 0.43 (seam lies at Y = 0.445)
 */
export const SUITCASE_DIMS = {
  width: 2.36,
  depth: 1.66,
  cornerRadius: 0.24,
  wallThickness: 0.068,
  halfHeight: 0.42,
  zipperBandHeight: 0.036,
  rimY: 0.456, // Exact seam height where bottom zipper meets lid zipper
  lidOpenAngle: -1.72, // ~ -98.5 degrees: open invitingly without floor clipping
  cavityWidth: 2.12,
  cavityDepth: 1.42,
  cavityFloorY: 0.088,
} as const;

/**
 * Builds a centered 2D rounded rectangle THREE.Shape in XY plane.
 * When rotated by -Math.PI/2 around X, local X -> world X, local Y -> world -Z.
 */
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

/**
 * Builds a 2D rounded rectangle Path (for holes in extruded walls).
 */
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

/**
 * Parameterizes the 3D rounded-rectangle perimeter around the suitcase seam (XZ plane).
 * t = 0 starts at the back-left hinge corner (-X, -Z) and travels clockwise around the
 * left (-X) -> front (+Z) -> right (+X) -> back-right (-Z) edges where the zipper closes!
 */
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

  // Segments from back-left hinge around left, front, and right to back-right hinge:
  // 0: Left straight edge (z: -hd+r -> +hd-r, x = -hw)
  // 1: Front-left arc (center: -hw+r, +hd-r, angle PI -> PI/2)
  // 2: Front straight edge (x: -hw+r -> +hw-r, z = +hd)
  // 3: Front-right arc (center: +hw-r, +hd-r, angle PI/2 -> 0)
  // 4: Right straight edge (z: +hd-r -> -hd+r, x = +hw)
  const straightZ = Math.max(0.01, depth - 2 * r);
  const straightX = Math.max(0.01, width - 2 * r);
  const arcLen = (Math.PI / 2) * r;

  const totalLen = straightZ + arcLen + straightX + arcLen + straightZ;
  let d = t * totalLen;

  // Segment 0: Left edge going forward (+Z)
  if (d <= straightZ) {
    const z = -hd + r + d;
    return { x: -hw, z, tx: 0, tz: 1, nx: -1, nz: 0 };
  }
  d -= straightZ;

  // Segment 1: Front-left rounded corner
  if (d <= arcLen) {
    const theta = Math.PI - (d / arcLen) * (Math.PI / 2); // PI -> PI/2
    const cx = -hw + r;
    const cz = hd - r;
    const nx = Math.cos(theta);
    const nz = Math.sin(theta);
    // d(cos)/d(u) = +sin(theta), d(sin)/d(u) = -cos(theta) since theta decreases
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

  // Segment 2: Front edge going right (+X)
  if (d <= straightX) {
    const x = -hw + r + d;
    return { x, z: hd, tx: 1, tz: 0, nx: 0, nz: 1 };
  }
  d -= straightX;

  // Segment 3: Front-right rounded corner
  if (d <= arcLen) {
    const theta = Math.PI / 2 - (d / arcLen) * (Math.PI / 2); // PI/2 -> 0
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

  // Segment 4: Right edge going back (-Z)
  const z = hd - r - Math.min(d, straightZ);
  return { x: hw, z, tx: 0, tz: -1, nx: 1, nz: 0 };
}
