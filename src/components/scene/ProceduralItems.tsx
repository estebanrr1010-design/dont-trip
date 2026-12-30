import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CleanRoundedBox as RoundedBox } from './CleanRoundedBox';
import { getScannedPbrLibrary, type ScannedPbrLibrary } from '../../engine/pbrTextures';
import { getItemArtworkTextures, type ItemArtworkTextures } from '../../engine/itemTextures';
import type { AssetCategory } from '../../types';

interface ProceduralItemMeshProps {
  category: AssetCategory;
  label: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

const _norMetal = new THREE.Vector2(0.12, 0.12);
const _norSoft = new THREE.Vector2(0.42, 0.42);
const _norRich = new THREE.Vector2(0.78, 0.78);
const _norDeep = new THREE.Vector2(1.05, 1.05);
const _norCrimp = new THREE.Vector2(0.95, 0.95);
const _norKnurl = new THREE.Vector2(0.85, 0.85);

interface ItemRenderProps {
  art: ItemArtworkTextures;
  pbr: ScannedPbrLibrary;
  seed: number;
}

/** Scales raw world-space ExtrudeGeometry UVs so scanned grain/mottling maps at true physical density. */
function scaleGeoUVs(geo: THREE.BufferGeometry, su: number, sv = su): THREE.BufferGeometry {
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/** Normalizes horizontal planar UVs [0..1] across a mesh's XZ footprint (for rotated-flat ExtrudeGeometries). */
function normalizePlanarXZUVs(geo: THREE.BufferGeometry, w: number, d: number): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      const u = THREE.MathUtils.clamp((pos.getX(i) + w * 0.5) / w, 0, 1);
      const v = THREE.MathUtils.clamp(1 - (pos.getZ(i) + d * 0.5) / d, 0, 1);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/**
 * Helper 1: True plan-view rounded-corner CNC aluminum slab (fixes CleanRoundedBox's thin-height
 * maxR clamp so MacBook & iPad have authentic generous ~12mm plan-view corner radii!).
 */
function createRoundedSlabGeometry(
  w: number,
  d: number,
  h: number,
  cornerR: number,
  bevel = 0.0014,
): THREE.BufferGeometry {
  const hw = w / 2 - bevel;
  const hd = d / 2 - bevel;
  const r = Math.min(cornerR, hw * 0.8, hd * 0.8);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  s.closePath();

  const innerDepth = Math.max(0.0006, h - bevel * 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -innerDepth / 2, 0);
  normalizePlanarXZUVs(g, w, d);
  return g;
}

/**
 * Helper 2: Flat ShapeGeometry with exact left/right corner radii and normalized [0..1] UVs
 * (matches rounded passport cover & iPad Pro OLED glass with ZERO protruding 90° plane corners!).
 */
function createRoundedRectShapeGeometry(
  w: number,
  d: number,
  rLeft: number,
  rRight: number,
): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const rl = Math.max(0, Math.min(rLeft, hw * 0.8, hd * 0.8));
  const rr = Math.max(0, Math.min(rRight, hw * 0.8, hd * 0.8));

  const s = new THREE.Shape();
  s.moveTo(-hw + rl, -hd);
  s.lineTo(hw - rr, -hd);
  if (rr > 0) s.quadraticCurveTo(hw, -hd, hw, -hd + rr);
  s.lineTo(hw, hd - rr);
  if (rr > 0) s.quadraticCurveTo(hw, hd, hw - rr, hd);
  s.lineTo(-hw + rl, hd);
  if (rl > 0) s.quadraticCurveTo(-hw, hd, -hw, hd - rl);
  s.lineTo(-hw, -hd + rl);
  if (rl > 0) s.quadraticCurveTo(-hw, -hd, -hw + rl, -hd);
  s.closePath();

  const g = new THREE.ShapeGeometry(s, 14);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / w, (pos.getY(i) + hd) / d);
  }
  uv.needsUpdate = true;
  return g;
}

/**
 * Helper 3: Softly pillowed folded-garment BufferGeometry built from RoundedBoxGeometry
 * (plump folded edges, gentle organic crown & subtle cloth fold undulations — ZERO rigid foam boards!).
 */
function createPillowedGarmentGeometry(
  w: number,
  h: number,
  d: number,
  radius: number,
  crown = 0.0055,
  creaseAmp = 0.0016,
  seed = 1,
): THREE.BufferGeometry {
  const r = Math.min(radius, h * 0.45);
  const geo = new RoundedBoxGeometry(w, h, d, 10, r);
  const pos = geo.attributes.position;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const hh = h * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    const falloff = Math.max(0, 1 - nx * nx * 0.92) * Math.max(0, 1 - nz * nz * 0.92);
    const crease =
      Math.sin(nx * 4.2 + nz * 2.6 + seed * 1.7) * 0.6 +
      Math.cos(nx * 2.4 - nz * 4.8 + seed) * 0.4;
    if (y > 0) {
      const yWeight = THREE.MathUtils.clamp(y / hh, 0, 1);
      pos.setY(i, y + (crown * falloff + crease * creaseAmp * falloff) * yWeight);
    } else if (y < 0) {
      const yWeight = THREE.MathUtils.clamp(-y / hh, 0, 1);
      pos.setY(i, y - crown * 0.25 * falloff * yWeight);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper 4: Rounded-right-corner book cover & normalized fore-edge page-block ExtrudeGeometry
 * (vertical thickness UVs span [0..pageRepeats] so NVIDIA-grade layered paper striations appear crisply!).
 */
function createRoundedBookCoverGeometry(
  w: number,
  d: number,
  thick: number,
  r = 0.012,
  bevel = 0.0008,
): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw, hd);
  s.closePath();

  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 14,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -thick / 2, 0);
  return g;
}

function createBookPagesGeometry(
  w: number,
  d: number,
  thick: number,
  r = 0.01,
  pageRepeats = 2.6,
): THREE.BufferGeometry {
  const g = createRoundedBookCoverGeometry(w, d, thick, r, 0.0003);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const vThick = ((y + thick * 0.5) / thick) * pageRepeats;
    uv.setXY(i, (x + z) * 4.5, vThick);
  }
  uv.needsUpdate = true;
  return g;
}

/**
 * Helper 5: Realistic lofted skincare squeeze-tube BufferGeometry with forward-facing UVs.
 */
function createSqueezeTubeGeometry(): THREE.BufferGeometry {
  const rings = 24;
  const segs = 32;
  const totalH = 0.245;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const y = (v - 0.5) * totalH;

    let rx: number;
    let rz: number;
    if (v < 0.14) {
      const t = v / 0.14;
      const ease = Math.sin((t * Math.PI) / 2);
      rx = 0.025 + ease * 0.033;
      rz = 0.025 + ease * 0.024;
    } else {
      const t = (v - 0.14) / 0.86;
      rx = 0.058 + t * 0.021;
      rz = 0.049 * Math.pow(1 - t, 1.15) + 0.0044;
    }

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = (0.5 - u) * Math.PI * 2 + Math.PI / 2;
      positions.push(Math.cos(theta) * rx, y, Math.sin(theta) * rz);
      uvs.push(u * 2 - 0.5, v);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (segs + 1) + s;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper 6: Ergonomic contoured memory-foam travel neck pillow with VERIFIED OUTWARD NORMALS,
 * circumferential piping seam cord, rear zipper coordinate, and exact front tip anchor coordinates!
 */
function createContouredNeckPillowData(): {
  geometry: THREE.BufferGeometry;
  seamGeo: THREE.BufferGeometry;
  leftTip: [number, number, number];
  rightTip: [number, number, number];
  rearMid: [number, number, number];
} {
  const pathSteps = 56;
  const radialSteps = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const seamPts: THREE.Vector3[] = [];

  const arcSpan = Math.PI * 1.44;
  const startAngle = -Math.PI / 2 + (Math.PI * 2 - arcSpan) / 2;
  const R = 0.122;

  const sampleCenter = (t: number): [number, number] => {
    const angle = startAngle + t * arcSpan;
    return [Math.cos(angle) * R * 1.02, -Math.sin(angle) * R * 1.06];
  };

  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps;
    const angle = startAngle + t * arcSpan;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const [cx, cz] = sampleCenter(t);

    const capZone = 0.085;
    let endScale = 1;
    if (t < capZone) {
      const u = 1 - t / capZone;
      endScale = Math.sqrt(Math.max(0.002, 1 - u * u));
    } else if (t > 1 - capZone) {
      const u = 1 - (1 - t) / capZone;
      endScale = Math.sqrt(Math.max(0.002, 1 - u * u));
    }

    const cheekBoost =
      Math.exp(-Math.pow((t - 0.27) / 0.17, 2)) + Math.exp(-Math.pow((t - 0.73) / 0.17, 2));
    const backSlim = 1 - 0.22 * Math.exp(-Math.pow((t - 0.5) / 0.18, 2));

    const radH = (0.043 + cheekBoost * 0.017) * backSlim * endScale;
    const radW = (0.046 + cheekBoost * 0.008) * backSlim * endScale;

    const nx = cosA;
    const nz = -sinA;

    if (t >= 0.04 && t <= 0.96) {
      seamPts.push(new THREE.Vector3(cx + nx * (radW + 0.0005), 0.001, cz + nz * (radW + 0.0005)));
    }

    for (let j = 0; j <= radialSteps; j++) {
      const v = j / radialSteps;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const yOffset = sinP < 0 ? sinP * radH * 0.84 : sinP * radH * 1.1;
      const rOffset = cosP * radW;

      positions.push(cx + nx * rOffset, yOffset, cz + nz * rOffset);
      uvs.push(t * 2.6, v * 1.2);
    }
  }

  // OUTWARD winding: (c-a) x (b-a) points along +O (verified mathematically!)
  for (let i = 0; i < pathSteps; i++) {
    for (let j = 0; j < radialSteps; j++) {
      const a = i * (radialSteps + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (radialSteps + 1) + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const seamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts), 48, 0.0022, 8, false);
  const [rx, rz] = sampleCenter(0.052);
  const [lx, lz] = sampleCenter(0.948);
  const [bx, bz] = sampleCenter(0.5);
  return {
    geometry,
    seamGeo,
    rightTip: [rx, -0.003, rz],
    leftTip: [lx, -0.003, lz],
    rearMid: [bx, 0.002, bz - 0.036],
  };
}

/**
 * Helper 7: Elliptical polar convex duckbill baseball cap visor brim (ZERO concave front notch!)
 * with polar radial UVs so concentric topstitch rows follow the curved front bill!
 */
function createCurvedCapBrimGeometry(): THREE.BufferGeometry {
  const segT = 28;
  const segR = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const maxTheta = Math.PI * 0.475;
  const crownRX = 0.136;
  const crownRZ = 0.148;

  for (let ir = 0; ir <= segR; ir++) {
    const r = ir / segR; // 0 = anchored flush inside front crown seam, 1 = convex duckbill tip
    for (let it = 0; it <= segT; it++) {
      const ut = it / segT;
      const theta = (ut * 2 - 1) * maxTheta;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Root follows the exact front half of the elliptical 6-panel crown -> tapers seamlessly to zero at both temples!
      const xRoot = sinT * crownRX * 0.96;
      const zRoot = cosT * crownRZ * 0.92;
      const reach = 0.118 * Math.pow(Math.max(0, cosT), 0.65);
      const x = xRoot + sinT * r * 0.014;
      const z = zRoot + r * reach;
      const xNorm = x / crownRX;
      const archY = -0.022 * xNorm * xNorm * (0.25 + r * 0.9) - r * 0.016 * Math.max(0, cosT);
      positions.push(x, archY, z);
      uvs.push(ut, 1 - r);
    }
  }

  const halfVerts = (segR + 1) * (segT + 1);
  const thick = 0.0048;
  for (let k = 0; k < halfVerts; k++) {
    positions.push(positions[k * 3], positions[k * 3 + 1] - thick, positions[k * 3 + 2]);
    uvs.push(uvs[k * 2], uvs[k * 2 + 1]);
  }

  const row = segT + 1;
  for (let ir = 0; ir < segR; ir++) {
    for (let it = 0; it < segT; it++) {
      const a = ir * row + it;
      const b = a + 1;
      const c = (ir + 1) * row + it;
      const d = c + 1;
      // Top surface (+Y outward)
      indices.push(a, c, b);
      indices.push(b, c, d);
      // Bottom surface (-Y outward)
      const ab = halfVerts + a;
      const bb = halfVerts + b;
      const cb = halfVerts + c;
      const db = halfVerts + d;
      indices.push(ab, bb, cb);
      indices.push(bb, db, cb);
    }
  }

  // Front curved lip seam
  for (let it = 0; it < segT; it++) {
    const tA = segR * row + it;
    const tB = tA + 1;
    indices.push(tA, halfVerts + tA, tB);
    indices.push(tB, halfVerts + tA, halfVerts + tB);
  }
  // Left & right side seams
  for (let ir = 0; ir < segR; ir++) {
    const lA = ir * row;
    const lB = (ir + 1) * row;
    indices.push(lA, halfVerts + lA, lB);
    indices.push(lB, halfVerts + lA, halfVerts + lB);

    const rA = ir * row + segT;
    const rB = (ir + 1) * row + segT;
    indices.push(rA, rB, halfVerts + rA);
    indices.push(rB, halfVerts + rB, halfVerts + rA);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper 8: Anatomical low-top Samba/Killshot sneaker surface sampler & geometry builder
 * - VERIFIED OUTWARD NORMALS (fixes inside-out backface culling bug!)
 * - True left/right footSide vertex mirroring (ZERO negative scale!)
 * - Built-in hollow recessed ankle collar cavity + surface-hugging suede T-toe, heel mustache & 3 stripes!
 */
function sampleSneakerSurface(
  t: number,
  s: number,
  footSide: -1 | 1,
  outwardBoost = 0,
): [number, number, number] {
  const x = -0.156 + t * 0.334;

  let halfW: number;
  let centerZ = 0;
  if (t < 0.08) {
    const u = 1 - t / 0.08;
    halfW = 0.041 * Math.sqrt(Math.max(0.015, 1 - u * u));
  } else if (t > 0.83) {
    const u = (t - 0.83) / 0.17;
    halfW = 0.052 * Math.sqrt(Math.max(0.012, 1 - u * u));
    centerZ = 0.008 * u;
  } else {
    const midT = (t - 0.08) / 0.75;
    const archDip = -0.0065 * Math.exp(-Math.pow((midT - 0.38) / 0.2, 2));
    const ballSwell = 0.0135 * Math.exp(-Math.pow((midT - 0.78) / 0.24, 2));
    halfW = 0.041 + archDip + ballSwell;
    centerZ = 0.0055 * Math.sin(midT * Math.PI);
  }
  centerZ *= footSide;

  // Authentic court trainer profile: sculpted Achilles heel -> dipped ankle -> curved vamp -> low sleek toe
  let height: number;
  if (t < 0.09) {
    height = 0.082 * Math.sin((t / 0.09) * (Math.PI / 2)) + 0.008;
  } else if (t < 0.36) {
    const u = (t - 0.09) / 0.27;
    height = 0.088 - 0.018 * Math.sin(u * Math.PI);
  } else if (t < 0.68) {
    const u = (t - 0.36) / 0.32;
    height = 0.082 - u * 0.042;
  } else {
    const u = (t - 0.68) / 0.32;
    height = 0.04 * Math.sqrt(Math.max(0.01, 1 - u * u));
  }

  const ang = s * Math.PI;
  const cz = -Math.cos(ang); // -1 -> +1
  const sy = Math.sin(ang); // 0 -> 1 -> 0
  const widthPow = Math.sign(cz) * Math.pow(Math.abs(cz), 0.76);
  const z = centerZ + widthPow * (halfW + outwardBoost);

  // Genuine recessed concave hollow ankle opening cavity (t in 0.11..0.38, central s in 0.20..0.80)
  let collarDip = 0;
  if (t > 0.11 && t < 0.38 && outwardBoost <= 0.0001) {
    const tc = Math.sin(((t - 0.11) / 0.27) * Math.PI);
    const sc = Math.max(0, 1 - Math.pow((s - 0.5) / 0.29, 2));
    collarDip = tc * Math.pow(sc, 1.5) * 0.062;
  }

  const y = Math.max(0.003, Math.pow(sy, 0.7) * (height + outwardBoost) - collarDip);
  return [x, y, z];
}

function buildSneakerPatchGeometry(
  footSide: -1 | 1,
  tMin: number,
  tMax: number,
  sMin: number,
  sMax: number,
  slices: number,
  ringPts: number,
  outwardBoost = 0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= slices; i++) {
    const u = i / slices;
    const t = tMin + u * (tMax - tMin);
    for (let j = 0; j <= ringPts; j++) {
      const v = j / ringPts;
      const s = sMin + v * (sMax - sMin);
      const [x, y, z] = sampleSneakerSurface(t, s, footSide, outwardBoost);
      positions.push(x, y, z);
      uvs.push(t * 1.5, s);
    }
  }

  const row = ringPts + 1;
  // VERIFIED OUTWARD WINDING: (b-a) x (c-a) = (+Z) x (+X) = +Y outward!
  for (let i = 0; i < slices; i++) {
    for (let j = 0; j < ringPts; j++) {
      const a = i * row + j;
      const b = a + 1;
      const c = (i + 1) * row + j;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper 9: Plump folded quilted down puffer jacket built from RoundedBoxGeometry
 * (thick softly rounded folded edges — ZERO razor-thin ravioli skirt!) with exact height sampler
 * so the waterproof center zipper & hand-warmer pocket welts hug every baffle cleanly!
 */
const PUFFER_W = 0.34;
const PUFFER_H = 0.056;
const PUFFER_D = 0.37;

function pufferQuiltDelta(ux: number, uz: number): number {
  const edgeX = Math.min(1, Math.min(ux, 1 - ux) / 0.11);
  const edgeZ = Math.min(1, Math.min(uz, 1 - uz) / 0.08);
  const fade = Math.sin(edgeX * (Math.PI / 2)) * Math.sin(edgeZ * (Math.PI / 2));
  const baffle = (Math.pow(Math.abs(Math.sin(uz * 5 * Math.PI)), 0.48) - 0.34) * 0.0135 * fade;
  const centerChannel = Math.exp(-Math.pow((ux - 0.5) / 0.038, 2)) * 0.0052 * fade;
  return baffle - centerChannel;
}

function samplePufferTopY(x: number, z: number): number {
  const ux = THREE.MathUtils.clamp(x / PUFFER_W + 0.5, 0, 1);
  const uz = THREE.MathUtils.clamp(z / PUFFER_D + 0.5, 0, 1);
  return PUFFER_H * 0.5 + pufferQuiltDelta(ux, uz);
}

function createQuiltedPufferGeometry(): THREE.BufferGeometry {
  // Dense subdivided BoxGeometry rounded via exact SDF fillet -> EVERY top/bottom face has 28x36 vertices for crisp plush horizontal baffles + thick softly rounded folded edges!
  const geo = new THREE.BoxGeometry(PUFFER_W, PUFFER_H, PUFFER_D, 28, 8, 36);
  const pos = geo.attributes.position;
  const r = 0.019;
  const bx = PUFFER_W * 0.5 - r;
  const by = PUFFER_H * 0.5 - r;
  const bz = PUFFER_D * 0.5 - r;
  const hh = PUFFER_H * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const cx = THREE.MathUtils.clamp(x, -bx, bx);
    const cy = THREE.MathUtils.clamp(y, -by, by);
    const cz = THREE.MathUtils.clamp(z, -bz, bz);
    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      x = cx + (dx / len) * r;
      y = cy + (dy / len) * r;
      z = cz + (dz / len) * r;
    }

    const ux = THREE.MathUtils.clamp(x / PUFFER_W + 0.5, 0, 1);
    const uz = THREE.MathUtils.clamp(z / PUFFER_D + 0.5, 0, 1);
    const delta = pufferQuiltDelta(ux, uz);
    if (y > 0.002) {
      const w = THREE.MathUtils.clamp(y / hh, 0, 1);
      y += delta * w;
    } else if (y < -0.002) {
      const w = THREE.MathUtils.clamp(-y / hh, 0, 1);
      y -= delta * 0.25 * w;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Photorealistic, reference-audited 3D travel items across all 29 categories (V7 Final Reiteration).
 */
export function ProceduralItemMesh({
  category,
  label,
  castShadow = false,
  receiveShadow = false,
}: ProceduralItemMeshProps) {
  const pbr = useMemo(() => getScannedPbrLibrary(), []);
  const art = useMemo(() => getItemArtworkTextures(), []);
  const groupRef = useRef<THREE.Group>(null);

  const hash = useMemo(() => {
    let h = 0;
    for (let i = 0; i < label.length; i++) {
      h = (h * 31 + label.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }, [label]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = castShadow;
        obj.receiveShadow = receiveShadow;
      }
    });
  }, [castShadow, receiveShadow, category]);

  const props: ItemRenderProps = { art, pbr, seed: hash };

  const content = (() => {
    switch (category) {
      case 'passport':
        return <PassportMesh {...props} />;
      case 'wallet':
        return <WalletMesh {...props} />;
      case 'keys':
        return <KeysMesh {...props} />;
      case 'pillow':
        return <TravelPillowMesh {...props} />;
      case 'headphones':
        return <HeadphonesMesh {...props} />;
      case 'laptop':
        return <LaptopMesh {...props} />;
      case 'tablet':
        return <TabletMesh {...props} />;
      case 'camera':
        return <CameraMesh {...props} />;
      case 'charger':
        return <ChargerMesh {...props} />;
      case 'powerbank':
        return <PowerBankMesh {...props} />;
      case 'apparel':
        return <FoldedApparelMesh {...props} />;
      case 'hoodie':
        return <HoodieMesh {...props} />;
      case 'jeans':
        return <DenimJeansMesh {...props} />;
      case 'tshirt':
        return <TShirtMesh {...props} />;
      case 'jacket':
        return <JacketMesh {...props} />;
      case 'swimwear':
        return <SwimwearMesh {...props} />;
      case 'socks':
        return <SocksMesh {...props} />;
      case 'hat':
        return <CapMesh {...props} />;
      case 'shoes':
        return <SneakerMesh {...props} />;
      case 'sandals':
        return <SandalsMesh {...props} />;
      case 'sunglasses':
        return <SunglassesMesh {...props} />;
      case 'watch':
        return <WatchMesh {...props} />;
      case 'umbrella':
        return <UmbrellaMesh {...props} />;
      case 'toiletries':
        return <DoppKitMesh {...props} />;
      case 'sunscreen':
        return <SunscreenMesh {...props} />;
      case 'bottle':
        return <WaterBottleMesh {...props} />;
      case 'book':
        return <JournalMesh {...props} />;
      case 'meds':
        return <MedsCaseMesh {...props} />;
      case 'token':
      default:
        return <LeatherLuggageTagMesh {...props} />;
    }
  })();

  return <group ref={groupRef}>{content}</group>;
}

/** 01. Slim 88×125mm Passport Booklet (Rounded-Right Cover Panel, Matte Buckram + Glossy Gold Foil Roughness Map, Layered Visa Pages!) */
function PassportMesh({ art, pbr }: ItemRenderProps) {
  const { coverGeo, pagesGeo, foilPanelGeo } = useMemo(() => {
    return {
      coverGeo: createRoundedBookCoverGeometry(0.244, 0.346, 0.0028, 0.014, 0.0007),
      pagesGeo: createBookPagesGeometry(0.236, 0.334, 0.0086, 0.011, 2.2),
      foilPanelGeo: createRoundedRectShapeGeometry(0.242, 0.344, 0, 0.013),
    };
  }, []);

  useEffect(() => {
    return () => {
      coverGeo.dispose();
      pagesGeo.dispose();
      foilPanelGeo.dispose();
    };
  }, [coverGeo, pagesGeo, foilPanelGeo]);

  return (
    <group rotation={[0.16, -0.14, 0.04]}>
      <mesh geometry={coverGeo} position={[0, -0.0058, 0]}>
        <meshPhysicalMaterial color="#081A46" map={pbr.leatherDiff} normalMap={pbr.leatherNor} normalScale={_norSoft} roughness={0.86} clearcoat={0} />
      </mesh>
      {/* Normalized fore-edge layered cream visa pages */}
      <mesh geometry={pagesGeo} position={[0.001, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} metalness={0.01} />
      </mesh>
      <mesh geometry={coverGeo} position={[0, 0.0058, 0]}>
        <meshPhysicalMaterial color="#0A1E50" map={pbr.leatherDiff} normalMap={pbr.leatherNor} normalScale={_norSoft} roughness={0.86} clearcoat={0} />
      </mesh>
      {/* Matching rounded-right bookcloth cover + satin 24k gold foil (matte cloth roughness, shiny foil ONLY!) */}
      <mesh geometry={foilPanelGeo} position={[0, 0.0081, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial
          map={art.passportCoverMap}
          normalMap={pbr.linenNor}
          normalScale={_norSoft}
          metalnessMap={art.passportCoverMetalness}
          roughnessMap={art.passportCoverRoughness}
          roughness={1}
          metalness={0.95}
          clearcoat={0}
          envMapIntensity={1.15}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <mesh position={[-0.122, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0076, 0.0076, 0.344, 14, 1, false, Math.PI, Math.PI]} />
        <meshPhysicalMaterial color="#07163B" normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.86} />
      </mesh>
    </group>
  );
}

/** 02. Slim Burnished Cognac Full-Grain Bi-Fold Wallet (Zero Sticker Glare, Matte Saddle Stitch Overlay, Closed Pocket Interior & Banknotes!) */
function WalletMesh({ art, pbr }: ItemRenderProps) {
  const { leafGeo, stitchPanelGeo } = useMemo(() => {
    return {
      leafGeo: createRoundedSlabGeometry(0.268, 0.194, 0.0072, 0.008, 0.0018),
      stitchPanelGeo: createRoundedRectShapeGeometry(0.264, 0.19, 0.007, 0.007),
    };
  }, []);

  useEffect(() => {
    return () => {
      leafGeo.dispose();
      stitchPanelGeo.dispose();
    };
  }, [leafGeo, stitchPanelGeo]);

  return (
    <group rotation={[0.16, -0.16, 0.03]}>
      {/* Lower burnished cognac full-grain leather leaf */}
      <mesh geometry={leafGeo} position={[0, -0.0068, 0]}>
        <meshPhysicalMaterial color="#6C3B1C" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughnessMap={pbr.brownLeatherRough} roughness={0.74} clearcoat={0.04} />
      </mesh>
      {/* Recessed dark leather inner lining core + crisp folded cream banknote leaves closing the slab gap! */}
      <RoundedBox args={[0.256, 0.0085, 0.184]} radius={0.0025} smoothness={2} position={[-0.003, 0, 0.001]}>
        <meshStandardMaterial color="#2D170A" roughness={0.88} />
      </RoundedBox>
      <RoundedBox args={[0.228, 0.0024, 0.152]} radius={0.0008} smoothness={2} position={[0.008, 0.0016, -0.02]}>
        <meshStandardMaterial color="#DCE4D5" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.224, 0.0022, 0.148]} radius={0.0008} smoothness={2} position={[0.012, -0.0018, -0.022]}>
        <meshStandardMaterial color="#E8E4D6" roughness={0.9} />
      </RoundedBox>
      {/* Tucked navy Reserve payment card peeking subtly at the top slot */}
      <RoundedBox args={[0.176, 0.002, 0.112]} radius={0.001} smoothness={2} position={[-0.024, 0.0026, -0.056]} rotation={[0, 0.025, 0]}>
        <meshPhysicalMaterial map={art.creditCardMap} roughness={0.22} metalness={0.44} clearcoat={0.75} envMapIntensity={1.5} />
      </RoundedBox>
      {/* Upper burnished cognac full-grain leather leaf */}
      <mesh geometry={leafGeo} position={[0, 0.0068, 0]}>
        <meshPhysicalMaterial color="#733F1E" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughnessMap={pbr.brownLeatherRough} roughness={0.74} clearcoat={0.04} />
      </mesh>
      {/* Transparent waxed saddle-stitching & edge burnish overlay (ZERO opaque rectangular sticker glare!) */}
      <mesh geometry={stitchPanelGeo} position={[0, 0.0108, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial
          map={art.walletStitchMap}
          transparent
          roughness={0.84}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      {/* Seamless curved bi-fold leather spine along left (-X) edge */}
      <mesh position={[-0.132, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0106, 0.0106, 0.188, 16, 1, false, Math.PI, Math.PI]} />
        <meshPhysicalMaterial color="#6A3A1B" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughness={0.74} clearcoat={0.04} />
      </mesh>
    </group>
  );
}

/** 03. Milled Nickel & Brass House Keys Threaded Cleanly THROUGH Double-Coil Split Ring + Smart Proximity Key Fob! */
function KeysMesh({ art, pbr }: ItemRenderProps) {
  const { keyGeo, splitRingGeo } = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.048, -0.022);
    s.lineTo(-0.048, 0.022);
    s.lineTo(-0.024, 0.036);
    s.lineTo(0.004, 0.022);
    s.lineTo(0.004, 0.01);
    s.lineTo(0.036, 0.01);
    s.lineTo(0.044, 0.003);
    s.lineTo(0.056, 0.011);
    s.lineTo(0.068, 0.004);
    s.lineTo(0.08, 0.011);
    s.lineTo(0.094, 0.002);
    s.lineTo(0.112, 0.01);
    s.lineTo(0.124, 0.002);
    s.lineTo(0.128, -0.008);
    s.lineTo(0.004, -0.009);
    s.lineTo(0.004, -0.022);
    s.lineTo(-0.024, -0.036);
    s.closePath();

    const hole = new THREE.Path();
    hole.absarc(-0.031, 0, 0.0105, 0, Math.PI * 2, true);
    s.holes.push(hole);

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.0042,
      bevelEnabled: true,
      bevelThickness: 0.0009,
      bevelSize: 0.0009,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.0021, 0);

    // Real double-turn helical steel split keyring (1.85 turns centered at origin in XZ plane, R = 0.040)
    const rPts: THREE.Vector3[] = [];
    const steps = 64;
    const turns = 1.85;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const r = 0.04;
      rPts.push(new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * 0.0052, Math.sin(a) * r));
    }
    const ring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 72, 0.0034, 10, false);

    return { keyGeo: g, splitRingGeo: ring };
  }, []);

  useEffect(() => {
    return () => {
      keyGeo.dispose();
      splitRingGeo.dispose();
    };
  }, [keyGeo, splitRingGeo]);

  return (
    <group rotation={[0.24, 0.16, 0]}>
      {/* Authentic double-coil helical steel split ring centered at [-0.044, 0, 0] */}
      <mesh geometry={splitRingGeo} position={[-0.044, 0, 0]}>
        <meshPhysicalMaterial color="#EAEFF6" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </mesh>

      {/* Modern automotive smart proximity key fob with real Lock/Unlock/Trunk glyphs & flush chrome trim */}
      <group position={[-0.144, 0, 0.056]} rotation={[0, 0.44, 0]}>
        <RoundedBox args={[0.142, 0.024, 0.068]} radius={0.011} smoothness={4}>
          <meshPhysicalMaterial color="#161922" roughness={0.38} metalness={0.12} clearcoat={0.32} />
        </RoundedBox>
        {/* Flush recessed satin-chrome side accent rails */}
        {[-0.031, 0.031].map((sz, i) => (
          <RoundedBox key={i} args={[0.114, 0.012, 0.004]} radius={0.0018} smoothness={2} position={[0, 0, sz]}>
            <meshPhysicalMaterial color="#DCE3EE" metalness={0.95} roughness={0.2} envMapIntensity={1.9} />
          </RoundedBox>
        ))}
        {/* Crisp Lock / Unlock / Trunk / Panic tactile button faceplate */}
        <mesh position={[0, 0.0124, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.118, 0.052]} />
          <meshPhysicalMaterial map={art.keyFobMap} roughness={0.44} clearcoat={0.12} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        {/* Metal attachment bail looped physically into the split ring! */}
        <mesh position={[0.072, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.012, 0.0032, 10, 20]} />
          <meshPhysicalMaterial color="#EAEFF6" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
        </mesh>
      </group>

      {/* Milled nickel-silver house key — bow hole mathematically centered ON the split ring wire! */}
      <group position={[0.0236, 0.0022, -0.0057]} rotation={[0.06, -0.26, -0.05]}>
        <mesh geometry={keyGeo}>
          <meshPhysicalMaterial color="#EAEFF7" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} roughnessMap={pbr.brushedMetalRough} metalness={0.9} roughness={0.28} envMapIntensity={1.9} />
        </mesh>
        {/* Milled longitudinal keyway ridge along blade */}
        <RoundedBox args={[0.112, 0.0066, 0.0042]} radius={0.0012} smoothness={2} position={[0.062, 0, -0.0015]}>
          <meshPhysicalMaterial color="#D5DCE6" metalness={0.9} roughness={0.3} />
        </RoundedBox>
      </group>

      {/* Milled satin-brass house key — bow hole mathematically centered ON the split ring wire! */}
      <group position={[0.02, -0.0035, 0.0066]} rotation={[-0.07, 0.34, 0.05]} scale={[0.94, 1, 0.94]}>
        <mesh geometry={keyGeo}>
          <meshPhysicalMaterial color="#F2CC66" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} roughnessMap={pbr.brushedMetalRough} metalness={0.88} roughness={0.28} envMapIntensity={1.95} />
        </mesh>
        <RoundedBox args={[0.112, 0.0066, 0.0042]} radius={0.0012} smoothness={2} position={[0.062, 0, -0.0015]}>
          <meshPhysicalMaterial color="#D9AE42" metalness={0.88} roughness={0.3} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 04. Ergonomic Contoured Memory-Foam Travel Pillow (OUTWARD NORMALS FIXED! Piping Seam, Anchor Webbing Tabs & 2-Piece Side-Release Buckle!) */
function TravelPillowMesh({ pbr }: ItemRenderProps) {
  const { geometry, seamGeo, leftTip, rightTip, rearMid, strapGeo } = useMemo(() => {
    const data = createContouredNeckPillowData();
    const midZ = Math.max(data.leftTip[2], data.rightTip[2]) + 0.022;
    const strapPts = [
      new THREE.Vector3(data.leftTip[0], data.leftTip[1], data.leftTip[2] - 0.008),
      new THREE.Vector3(data.leftTip[0] * 0.56, data.leftTip[1], midZ),
      new THREE.Vector3(0, data.leftTip[1], midZ + 0.005),
      new THREE.Vector3(data.rightTip[0] * 0.56, data.rightTip[1], midZ),
      new THREE.Vector3(data.rightTip[0], data.rightTip[1], data.rightTip[2] - 0.008),
    ];
    const sGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapPts), 24, 0.0068, 8, false);
    sGeo.scale(1, 0.36, 1);
    return { ...data, strapGeo: sGeo };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      seamGeo.dispose();
      strapGeo.dispose();
    };
  }, [geometry, seamGeo, strapGeo]);

  const buckleZ = Math.max(leftTip[2], rightTip[2]) + 0.026;

  return (
    <group rotation={[0.52, 0.14, 0]}>
      {/* Outward-wound contoured memory-foam plush velour neck pillow */}
      <mesh geometry={geometry}>
        <meshPhysicalMaterial
          color="#8C2236"
          map={pbr.suedeDiff}
          normalMap={pbr.suedeNor}
          normalScale={_norRich}
          roughness={0.92}
          sheen={0.78}
          sheenRoughness={0.45}
          sheenColor="#D45B72"
          envMapIntensity={0.85}
        />
      </mesh>
      {/* Circumferential stitched piping seam cord around outer equator */}
      <mesh geometry={seamGeo}>
        <meshStandardMaterial color="#681626" roughness={0.92} />
      </mesh>
      {/* Subtle hidden rear cover zipper pull at rear neck */}
      <RoundedBox args={[0.012, 0.004, 0.008]} radius={0.0012} smoothness={2} position={rearMid}>
        <meshStandardMaterial color="#4A101B" metalness={0.5} roughness={0.5} />
      </RoundedBox>
      {/* Stitched black nylon webbing anchor tabs where strap joins both tips */}
      {[leftTip, rightTip].map((tip, i) => (
        <RoundedBox
          key={i}
          args={[0.016, 0.008, 0.018]}
          radius={0.0025}
          smoothness={2}
          position={[tip[0] * 0.96, tip[1], tip[2] + 0.002]}
          rotation={[0, i === 0 ? -0.45 : 0.45, 0]}
        >
          <meshStandardMaterial color="#181A22" normalMap={pbr.denimNor} roughness={0.86} />
        </RoundedBox>
      ))}
      {/* Flat woven nylon closure strap anchored physically into both pillow tips */}
      <mesh geometry={strapGeo}>
        <meshStandardMaterial color="#1B1E28" normalMap={pbr.denimNor} normalScale={_norSoft} roughness={0.84} />
      </mesh>
      {/* Contoured 2-piece matte acetal side-release buckle (female shell + pinched male clasp prongs) */}
      <group position={[0, -0.003, buckleZ]}>
        <RoundedBox args={[0.022, 0.0095, 0.022]} radius={0.0028} smoothness={2} position={[-0.008, 0, 0]}>
          <meshPhysicalMaterial color="#1B1E27" roughness={0.42} clearcoat={0.14} />
        </RoundedBox>
        <RoundedBox args={[0.016, 0.0085, 0.019]} radius={0.0025} smoothness={2} position={[0.01, 0, 0]}>
          <meshPhysicalMaterial color="#252934" roughness={0.44} clearcoat={0.12} />
        </RoundedBox>
        {/* Twin side-release squeeze tabs */}
        {[-0.011, 0.011].map((tz, i) => (
          <RoundedBox key={i} args={[0.009, 0.007, 0.004]} radius={0.0012} smoothness={2} position={[0.002, 0, tz]}>
            <meshStandardMaterial color="#2E3340" roughness={0.48} />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/** 05. Studio Over-Ear Headphones (ALIGNED OVAL EARCUPS & PADS = ZERO CLIPPING! Smooth Parabolic Arch, Tapered Ferrules, Satin Anodized Aluminum!) */
function HeadphonesMesh({ pbr }: ItemRenderProps) {
  const { leftRailGeo, rightRailGeo, canopyGeo, cupGeo } = useMemo(() => {
    // Smooth 9-point parabolic studio headband arch (no staple-bent shoulders!)
    const makeArchCurve = (zOff: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const u = (i / 8) * 2 - 1; // -1 .. +1
        const ang = u * Math.PI * 0.48;
        pts.push(new THREE.Vector3(Math.sin(ang) * 0.142, 0.072 + Math.cos(ang) * 0.164, zOff));
      }
      return new THREE.CatmullRomCurve3(pts);
    };

    const canopyPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = (i / 8) * 2 - 1;
      const ang = u * Math.PI * 0.44;
      canopyPts.push(new THREE.Vector3(Math.sin(ang) * 0.14, 0.074 + Math.cos(ang) * 0.162, 0));
    }

    const lathePts = [
      new THREE.Vector2(0.001, 0.022),
      new THREE.Vector2(0.042, 0.021),
      new THREE.Vector2(0.068, 0.015),
      new THREE.Vector2(0.077, 0.002),
      new THREE.Vector2(0.078, -0.015),
      new THREE.Vector2(0.072, -0.022),
      new THREE.Vector2(0.001, -0.022),
    ];

    return {
      leftRailGeo: new THREE.TubeGeometry(makeArchCurve(-0.019), 44, 0.0055, 12, false),
      rightRailGeo: new THREE.TubeGeometry(makeArchCurve(0.019), 44, 0.0055, 12, false),
      canopyGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(canopyPts), 40, 0.0155, 14, false),
      cupGeo: new THREE.LatheGeometry(lathePts, 36),
    };
  }, []);

  useEffect(() => {
    return () => {
      leftRailGeo.dispose();
      rightRailGeo.dispose();
      canopyGeo.dispose();
      cupGeo.dispose();
    };
  }, [leftRailGeo, rightRailGeo, canopyGeo, cupGeo]);

  return (
    <group position={[0, -0.048, 0]} rotation={[0.14, 0.24, -0.04]}>
      <mesh geometry={leftRailGeo}>
        <meshPhysicalMaterial color="#E6EBF4" metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
      </mesh>
      <mesh geometry={rightRailGeo}>
        <meshPhysicalMaterial color="#E6EBF4" metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
      </mesh>
      {/* Breathable knit canopy stretched smoothly between the dual steel rails */}
      <mesh geometry={canopyGeo} scale={[1, 1, 1.18]}>
        <meshPhysicalMaterial
          color="#162A56"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norRich}
          roughness={0.88}
          sheen={0.32}
          sheenColor="#3B5EA8"
        />
      </mesh>
      {/* Molded satin-stainless headband end-ferrules terminating both canopy ends cleanly! */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={`ferrule-${side}`}
          args={[0.018, 0.026, 0.044]}
          radius={0.007}
          smoothness={3}
          position={[side * 0.14, 0.095, 0]}
          rotation={[0, 0, side * 0.12]}
        >
          <meshPhysicalMaterial color="#DDE3EC" metalness={0.94} roughness={0.2} envMapIntensity={1.9} />
        </RoundedBox>
      ))}

      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.138, -0.015, 0]} rotation={[0, 0, side * 0.08]}>
          {/* Telescoping stainless stem + swivel yoke hinge */}
          <mesh position={[side * 0.005, 0.068, 0]}>
            <cylinderGeometry args={[0.007, 0.0075, 0.074, 16]} />
            <meshPhysicalMaterial color="#E6EBF4" metalness={0.96} roughness={0.14} envMapIntensity={2.1} />
          </mesh>
          <mesh position={[side * 0.006, 0.038, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.016, 16]} />
            <meshPhysicalMaterial color="#D8DFE8" metalness={0.94} roughness={0.18} envMapIntensity={1.95} />
          </mesh>
          {/* Satin anodized aluminum oval earcup — scale=[1.22, 1, 0.90] BEFORE Z-rotation -> Y=1.22, Z=0.90 (EXACT match to earpad, ZERO clipping!) */}
          <mesh
            geometry={cupGeo}
            position={[side * 0.008, -0.008, 0]}
            rotation={[0, 0, side * -Math.PI / 2]}
            scale={[1.22, 1, 0.9]}
          >
            <meshPhysicalMaterial
              color="#1A3570"
              roughnessMap={pbr.polyMicroRough}
              metalness={0.84}
              roughness={0.34}
              clearcoat={0.06}
              envMapIntensity={1.55}
            />
          </mesh>
          {/* Plush acoustic memory-foam knit ear cushion aligned flush with outer cup */}
          <mesh position={[-side * 0.024, -0.008, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.9, 1.22, 1.05]}>
            <torusGeometry args={[0.056, 0.021, 18, 32]} />
            <meshPhysicalMaterial color="#161B26" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.92} sheen={0.32} sheenColor="#343E54" />
          </mesh>
          {/* Recessed inner acoustic mesh scrim */}
          <mesh position={[-side * 0.014, -0.008, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.18, 1, 0.86]}>
            <cylinderGeometry args={[0.048, 0.048, 0.006, 22]} />
            <meshStandardMaterial color="#0A0D14" roughness={0.96} />
          </mesh>
          {/* Right earcup upper-rear Digital Crown + noise-control pill button seated directly on aluminum shell */}
          {side === 1 && (
            <>
              <mesh position={[0.016, 0.064, -0.032]} rotation={[0.45, 0, -0.22]}>
                <cylinderGeometry args={[0.0082, 0.0082, 0.011, 18]} />
                <meshPhysicalMaterial color="#E6EBF4" metalness={0.96} roughness={0.18} envMapIntensity={2.1} />
              </mesh>
              <RoundedBox args={[0.006, 0.014, 0.006]} radius={0.0025} smoothness={2} position={[0.019, 0.042, -0.056]} rotation={[0.42, 0, 0]}>
                <meshPhysicalMaterial color="#D8DFE8" metalness={0.94} roughness={0.22} />
              </RoundedBox>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

/** 06. CNC MacBook Pro 14" (True r=0.018 Rounded Plan-View Corners, Centered Dark-Mirror Emblem, Visible Right & Left Ports + Thumb Scoop!) */
function LaptopMesh({ pbr }: ItemRenderProps) {
  const { lowerGeo, gasketGeo, lidGeo } = useMemo(() => {
    return {
      lowerGeo: createRoundedSlabGeometry(0.455, 0.318, 0.0095, 0.018, 0.0018),
      gasketGeo: createRoundedSlabGeometry(0.448, 0.311, 0.0018, 0.016, 0.0004),
      lidGeo: createRoundedSlabGeometry(0.455, 0.318, 0.0056, 0.018, 0.0014),
    };
  }, []);

  useEffect(() => {
    return () => {
      lowerGeo.dispose();
      gasketGeo.dispose();
      lidGeo.dispose();
    };
  }, [lowerGeo, gasketGeo, lidGeo]);

  return (
    <group rotation={[0.36, 0.22, -0.04]}>
      <mesh geometry={lowerGeo} position={[0, -0.0052, 0]}>
        <meshPhysicalMaterial
          color="#545D6D"
          roughnessMap={pbr.polyMicroRough}
          metalness={0.86}
          roughness={0.32}
          clearcoat={0.06}
          envMapIntensity={1.55}
        />
      </mesh>
      <mesh geometry={gasketGeo} position={[0, 0.0004, 0]}>
        <meshStandardMaterial color="#0D0F14" roughness={0.88} />
      </mesh>
      <mesh geometry={lidGeo} position={[0, 0.0044, 0]}>
        <meshPhysicalMaterial
          color="#6A7486"
          roughnessMap={pbr.polyMicroRough}
          metalness={0.86}
          roughness={0.3}
          clearcoat={0.08}
          envMapIntensity={1.65}
        />
      </mesh>
      {/* Subtle flush centered dark-mirror geometric lid emblem */}
      <mesh position={[0, 0.0074, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.021, 32]} />
        <meshPhysicalMaterial color="#252A36" metalness={0.96} roughness={0.05} clearcoat={0.9} envMapIntensity={2.3} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* Left-edge MagSafe 3 + 2x Thunderbolt USB-C + 3.5mm Audio Jack */}
      <RoundedBox args={[0.003, 0.0038, 0.022]} radius={0.001} smoothness={2} position={[-0.2275, -0.0052, -0.088]}>
        <meshStandardMaterial color="#12141A" roughness={0.6} />
      </RoundedBox>
      {[-0.052, -0.024].map((pz, i) => (
        <RoundedBox key={i} args={[0.003, 0.0032, 0.015]} radius={0.001} smoothness={2} position={[-0.2275, -0.0052, pz]}>
          <meshStandardMaterial color="#0C0E14" roughness={0.65} />
        </RoundedBox>
      ))}
      <mesh position={[-0.2275, -0.0052, 0.006]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0026, 0.0026, 0.003, 10]} />
        <meshStandardMaterial color="#0C0E14" roughness={0.6} />
      </mesh>
      {/* Visible right-edge HDMI + Thunderbolt USB-C + SDXC Card Slot! */}
      <RoundedBox args={[0.003, 0.0042, 0.024]} radius={0.001} smoothness={2} position={[0.2275, -0.0052, -0.082]}>
        <meshStandardMaterial color="#0C0E14" roughness={0.65} />
      </RoundedBox>
      <RoundedBox args={[0.003, 0.0032, 0.015]} radius={0.001} smoothness={2} position={[0.2275, -0.0052, -0.048]}>
        <meshStandardMaterial color="#0C0E14" roughness={0.65} />
      </RoundedBox>
      <RoundedBox args={[0.003, 0.0026, 0.032]} radius={0.0008} smoothness={2} position={[0.2275, -0.0052, -0.008]}>
        <meshStandardMaterial color="#0C0E14" roughness={0.65} />
      </RoundedBox>
      {/* Matte-black rear display hinge clutch bar */}
      <RoundedBox args={[0.31, 0.0068, 0.014]} radius={0.0025} smoothness={2} position={[0, 0.0008, -0.153]}>
        <meshStandardMaterial color="#0E1016" roughness={0.54} metalness={0.25} />
      </RoundedBox>
      {/* Crisp recessed front CNC thumb-opening scoop */}
      <RoundedBox args={[0.078, 0.0054, 0.007]} radius={0.002} smoothness={2} position={[0, -0.0014, 0.1575]}>
        <meshStandardMaterial color="#181C26" metalness={0.75} roughness={0.38} />
      </RoundedBox>
      {/* Four matte rubber underside feet */}
      {[-0.165, 0.165].map((fx) =>
        [-0.108, 0.108].map((fz) => (
          <mesh key={`${fx}-${fz}`} position={[fx, -0.0104, fz]}>
            <cylinderGeometry args={[0.014, 0.014, 0.0022, 14]} />
            <meshStandardMaterial color="#12141A" roughness={0.88} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** 07. Ultra-Thin iPad Pro 11" (True r=0.018 Rounded CNC Frame + Matching Rounded OLED Glass + Fluid Light-Wave Lock Screen!) */
function TabletMesh({ art, pbr }: ItemRenderProps) {
  const { bodyGeo, glassGeo } = useMemo(() => {
    return {
      bodyGeo: createRoundedSlabGeometry(0.292, 0.402, 0.0084, 0.018, 0.0012),
      glassGeo: createRoundedRectShapeGeometry(0.285, 0.395, 0.0155, 0.0155),
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      glassGeo.dispose();
    };
  }, [bodyGeo, glassGeo]);

  return (
    <group rotation={[0.2, -0.16, 0.03]}>
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color="#252B3A"
          roughnessMap={pbr.polyMicroRough}
          metalness={0.88}
          roughness={0.3}
          clearcoat={0.08}
          envMapIntensity={1.65}
        />
      </mesh>
      {[-0.145, -0.115].map((bz, idx) => (
        <RoundedBox key={idx} args={[0.003, 0.0035, 0.022]} radius={0.001} smoothness={2} position={[0.147, 0, bz]}>
          <meshPhysicalMaterial color="#3A4254" metalness={0.94} roughness={0.22} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.024, 0.0035, 0.003]} radius={0.001} smoothness={2} position={[0.105, 0, -0.202]}>
        <meshPhysicalMaterial color="#3A4254" metalness={0.94} roughness={0.22} />
      </RoundedBox>
      <RoundedBox args={[0.018, 0.003, 0.003]} radius={0.001} smoothness={2} position={[0, 0, 0.2015]}>
        <meshStandardMaterial color="#0A0C10" roughness={0.7} />
      </RoundedBox>
      {/* Matching rounded-corner edge-to-edge OLED glass (ZERO 90° sharp corner mismatch!) */}
      <mesh geometry={glassGeo} position={[0, 0.0046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial
          map={art.tabletScreenMap}
          roughness={0.03}
          metalness={0.03}
          clearcoat={0.96}
          clearcoatRoughness={0.02}
          envMapIntensity={1.3}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 08. Leica M11 Rangefinder Camera (Fixed Red-Dot Depth, Slim Knurled Dials, Chrome Hot-Shoe C-Rails, Recessed Viewfinder Bezels!) */
function CameraMesh({ art, pbr }: ItemRenderProps) {
  const { bodyGeo, topDeckGeo, basePlateGeo, lensOuterGeo } = useMemo(() => {
    const makeCapsule = (w: number, d: number, height: number, bevel = 0.004) => {
      const r = d / 2;
      const straight = w / 2 - r;
      const s = new THREE.Shape();
      s.absarc(-straight, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
      s.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 24,
      });
      g.rotateX(-Math.PI / 2);
      return scaleGeoUVs(g, 2.8, 2.8);
    };

    const lPts = [
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.068, 0.016),
      new THREE.Vector2(0.062, 0.02),
      new THREE.Vector2(0.062, 0.056),
      new THREE.Vector2(0.058, 0.062),
      new THREE.Vector2(0.058, 0.082),
      new THREE.Vector2(0.051, 0.084),
      new THREE.Vector2(0.048, 0.072),
    ];

    return {
      bodyGeo: makeCapsule(0.31, 0.076, 0.104, 0.003),
      topDeckGeo: makeCapsule(0.312, 0.078, 0.032, 0.004),
      basePlateGeo: makeCapsule(0.312, 0.078, 0.014, 0.003),
      lensOuterGeo: new THREE.LatheGeometry(lPts, 36),
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      topDeckGeo.dispose();
      basePlateGeo.dispose();
      lensOuterGeo.dispose();
    };
  }, [bodyGeo, topDeckGeo, basePlateGeo, lensOuterGeo]);

  return (
    <group rotation={[0.14, -0.24, 0]}>
      <mesh geometry={basePlateGeo} position={[0, -0.078, 0]}>
        <meshPhysicalMaterial color="#DCE2EC" roughnessMap={pbr.polyMicroRough} metalness={0.94} roughness={0.22} envMapIntensity={1.9} />
      </mesh>
      <mesh geometry={bodyGeo} position={[0, -0.061, 0]}>
        <meshPhysicalMaterial color="#15171F" map={pbr.leatherDiff} normalMap={pbr.leatherNor} normalScale={_norRich} roughnessMap={pbr.leatherRough} roughness={0.74} clearcoat={0.05} />
      </mesh>
      <mesh geometry={topDeckGeo} position={[0, 0.046, 0]}>
        <meshPhysicalMaterial color="#E2E8F2" roughnessMap={pbr.polyMicroRough} metalness={0.94} roughness={0.2} clearcoat={0.14} envMapIntensity={1.95} />
      </mesh>
      {/* Left & Right machined stainless neck-strap eyelet lugs */}
      {[-0.16, 0.16].map((lx, i) => (
        <mesh key={i} position={[lx, 0.038, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.009, 0.0028, 10, 18]} />
          <meshPhysicalMaterial color="#E6EBF4" metalness={0.96} roughness={0.16} envMapIntensity={2.05} />
        </mesh>
      ))}
      {/* Authentic Hot-Shoe with twin chrome C-rail brackets & center brass sync contact pin! */}
      <group position={[-0.005, 0.084, -0.004]}>
        <RoundedBox args={[0.044, 0.004, 0.042]} radius={0.0012} smoothness={2}>
          <meshPhysicalMaterial color="#CBD3DF" metalness={0.96} roughness={0.2} envMapIntensity={1.95} />
        </RoundedBox>
        <RoundedBox args={[0.032, 0.002, 0.032]} radius={0.0008} smoothness={2} position={[0, 0.0022, 0]}>
          <meshStandardMaterial color="#161920" roughness={0.62} />
        </RoundedBox>
        {[-0.019, 0.019].map((hx, i) => (
          <RoundedBox key={i} args={[0.007, 0.0042, 0.038]} radius={0.001} smoothness={2} position={[hx, 0.0038, 0]}>
            <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
          </RoundedBox>
        ))}
        <mesh position={[0, 0.0038, 0]}>
          <cylinderGeometry args={[0.0035, 0.0035, 0.002, 12]} />
          <meshPhysicalMaterial color="#E8BE4F" metalness={0.96} roughness={0.18} />
        </mesh>
      </group>
      {/* Slim knurled shutter-speed dial + sleek low-profile release collar & red soft-release button */}
      <mesh position={[0.095, 0.086, 0.002]}>
        <cylinderGeometry args={[0.022, 0.023, 0.0095, 28]} />
        <meshPhysicalMaterial color="#1A1D26" normalMap={art.knurlNor} normalScale={_norKnurl} metalness={0.82} roughness={0.32} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0.095, 0.094, 0.002]}>
        <cylinderGeometry args={[0.0095, 0.0105, 0.006, 18]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.15} envMapIntensity={2.05} />
      </mesh>
      <mesh position={[0.095, 0.098, 0.002]}>
        <cylinderGeometry args={[0.0065, 0.0068, 0.0032, 16]} />
        <meshPhysicalMaterial color="#C8102E" metalness={0.35} roughness={0.22} clearcoat={0.7} />
      </mesh>
      {/* Knurled left ISO dial */}
      <mesh position={[-0.095, 0.086, -0.002]}>
        <cylinderGeometry args={[0.018, 0.019, 0.0095, 26]} />
        <meshPhysicalMaterial color="#DCE2EC" normalMap={art.knurlNor} normalScale={_norKnurl} metalness={0.94} roughness={0.22} envMapIntensity={1.95} />
      </mesh>
      {/* Recessed optical viewfinder & rangefinder windows inside thin dark-gunmetal bezels */}
      <group position={[-0.092, 0.062, 0.0432]}>
        <RoundedBox args={[0.042, 0.025, 0.004]} radius={0.0025} smoothness={2}>
          <meshStandardMaterial color="#181C24" metalness={0.75} roughness={0.34} />
        </RoundedBox>
        <RoundedBox args={[0.036, 0.019, 0.0045]} radius={0.002} smoothness={2} position={[0, 0, 0.0006]}>
          <meshPhysicalMaterial color="#0A192F" metalness={0.3} roughness={0.02} clearcoat={1} envMapIntensity={2.4} />
        </RoundedBox>
      </group>
      <group position={[-0.045, 0.062, 0.0432]}>
        <RoundedBox args={[0.023, 0.021, 0.004]} radius={0.002} smoothness={2}>
          <meshStandardMaterial color="#181C24" metalness={0.75} roughness={0.34} />
        </RoundedBox>
        <RoundedBox args={[0.017, 0.015, 0.0045]} radius={0.0015} smoothness={2} position={[0, 0, 0.0006]}>
          <meshPhysicalMaterial color="#CBD5E1" metalness={0.22} roughness={0.06} clearcoat={1} envMapIntensity={2.0} />
        </RoundedBox>
      </group>
      {/* Iconic red rangefinder badge pushed cleanly proud at z=0.0438 (ZERO Z-fighting!) */}
      <mesh position={[0.088, 0.062, 0.0438]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0088, 0.0088, 0.0032, 20]} />
        <meshPhysicalMaterial color="#D40829" roughness={0.2} clearcoat={0.72} />
      </mesh>
      <group position={[0.006, -0.01, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.072, 0.073, 0.009, 32]} />
          <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.15} envMapIntensity={2.1} />
        </mesh>
        <mesh geometry={lensOuterGeo}>
          <meshPhysicalMaterial color="#13151C" metalness={0.76} roughness={0.3} envMapIntensity={1.5} />
        </mesh>
        {/* Aperture scale rotated cleanly upward (+Y) */}
        <mesh position={[0, 0.042, 0]} rotation={[0, -Math.PI * 0.5, 0]}>
          <cylinderGeometry args={[0.063, 0.063, 0.036, 36, 1, true]} />
          <meshPhysicalMaterial map={art.lensBarrelMap} metalness={0.62} roughness={0.32} envMapIntensity={1.5} />
        </mesh>
        <mesh position={[0, 0.081, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.054, 0.0042, 12, 32]} />
          <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.15} envMapIntensity={2.05} />
        </mesh>
        <mesh position={[0, 0.074, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.049, 32]} />
          <meshPhysicalMaterial map={art.cameraLensMap} roughness={0.04} metalness={0.18} clearcoat={1} envMapIntensity={2.1} />
        </mesh>
        <mesh position={[0, 0.064, 0]} scale={[1, 0.3, 1]}>
          <sphereGeometry args={[0.047, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshPhysicalMaterial color="#0B192C" transparent opacity={0.18} roughness={0.01} metalness={0.08} clearcoat={1} clearcoatRoughness={0.01} envMapIntensity={2.8} />
        </mesh>
      </group>
    </group>
  );
}

/** 09. Compact Dual-Port GaN Charger (Slim Holed US Prongs, Recessed Metallic-Bezel Ports, Dual Visible Offset USB-C Plugs & Slim Leather Snap-Tie!) */
function ChargerMesh({ pbr }: ItemRenderProps) {
  const { cableCoilGeo, prongGeo, leatherTieGeo } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 2.78; // Offset ends so BOTH USB-C plugs & strain-relief boots show cleanly!
    const steps = 84;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const r = 0.074 + Math.sin(t * Math.PI) * 0.005;
      pts.push(new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * 0.032, Math.sin(a) * r * 1.15));
    }

    // Authentic slim NEMA 1-15 US prong blade with rounded tip & circular locking hole!
    const ps = new THREE.Shape();
    ps.moveTo(0, -0.0075);
    ps.lineTo(0.034, -0.0075);
    ps.quadraticCurveTo(0.041, -0.0075, 0.041, 0);
    ps.quadraticCurveTo(0.041, 0.0075, 0.034, 0.0075);
    ps.lineTo(0, 0.0075);
    ps.closePath();
    const pHole = new THREE.Path();
    pHole.absarc(0.028, 0, 0.0026, 0, Math.PI * 2, true);
    ps.holes.push(pHole);
    const pGeo = new THREE.ExtrudeGeometry(ps, { depth: 0.0024, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1 });
    pGeo.rotateX(-Math.PI / 2);
    pGeo.translate(-0.04, -0.0012, 0);

    // Slim hollow wrap-around leather cable tie band
    const ts = new THREE.Shape();
    ts.absarc(0, 0, 0.024, 0, Math.PI * 2, false);
    const tHole = new THREE.Path();
    tHole.absarc(0, 0, 0.019, 0, Math.PI * 2, true);
    ts.holes.push(tHole);
    const tie = new THREE.ExtrudeGeometry(ts, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 20 });
    tie.rotateX(Math.PI / 2);
    tie.translate(0, 0.008, 0);
    tie.scale(0.82, 1.0, 1.15);

    return {
      cableCoilGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0064, 12, false),
      prongGeo: pGeo,
      leatherTieGeo: tie,
    };
  }, []);

  useEffect(() => {
    return () => {
      cableCoilGeo.dispose();
      prongGeo.dispose();
      leatherTieGeo.dispose();
    };
  }, [cableCoilGeo, prongGeo, leatherTieGeo]);

  // Exact start & end plug coordinates matching turns = 2.78
  const endAng = 2.78 * Math.PI * 2;
  const endX = Math.cos(endAng) * 0.074;
  const endZ = Math.sin(endAng) * 0.074 * 1.15;

  return (
    <group rotation={[0.16, 0.22, 0]}>
      <group position={[-0.098, 0, 0]}>
        <RoundedBox args={[0.118, 0.072, 0.112]} radius={0.013} smoothness={4}>
          <meshPhysicalMaterial color="#242731" roughnessMap={pbr.polyMicroRough} roughness={0.38} metalness={0.38} clearcoat={0.08} envMapIntensity={1.5} />
        </RoundedBox>
        {/* Flush satin anodized faceplate with two recessed metallic-rimmed USB-C sockets */}
        <RoundedBox args={[0.003, 0.056, 0.094]} radius={0.0015} smoothness={2} position={[0.0585, 0, 0]}>
          <meshPhysicalMaterial color="#C8D0DC" metalness={0.9} roughness={0.28} envMapIntensity={1.8} />
        </RoundedBox>
        {[-0.015, 0.015].map((py, idx) => (
          <group key={idx} position={[0.0598, py, 0]}>
            <RoundedBox args={[0.0024, 0.0095, 0.024]} radius={0.0018} smoothness={2}>
              <meshPhysicalMaterial color="#94A3B8" metalness={0.92} roughness={0.24} />
            </RoundedBox>
            <RoundedBox args={[0.0026, 0.0068, 0.0205]} radius={0.0014} smoothness={2} position={[0.0005, 0, 0]}>
              <meshStandardMaterial color="#07090D" roughness={0.9} />
            </RoundedBox>
            <mesh position={[0.0008, 0, 0]}>
              <boxGeometry args={[0.0015, 0.0014, 0.014]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Slim beveled holed NEMA 1-15 US prongs */}
        {[-0.022, 0.022].map((pz, idx) => (
          <mesh key={idx} geometry={prongGeo} position={[-0.058, 0, pz]} rotation={[Math.PI / 2, 0, 0]}>
            <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
          </mesh>
        ))}
      </group>

      <group position={[0.098, 0, 0.004]}>
        <mesh geometry={cableCoilGeo}>
          <meshPhysicalMaterial color="#363C4A" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.8} sheen={0.3} sheenColor="#64748B" />
        </mesh>
        {/* Two cleanly offset USB-C connectors with tapered ribbed strain-relief boots! */}
        {[
          { pos: [0.074, -0.016, 0.012] as [number, number, number], ry: 0.04 },
          { pos: [endX, 0.016, endZ] as [number, number, number], ry: -endAng + Math.PI * 0.5 },
        ].map((plug, i) => (
          <group key={i} position={plug.pos} rotation={[0, plug.ry, 0]}>
            {/* Tapered matte rubber strain-relief boot */}
            <mesh position={[0, 0, -0.019]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.007, 0.0085, 0.014, 12]} />
              <meshStandardMaterial color="#1E222B" roughness={0.78} />
            </mesh>
            <RoundedBox args={[0.018, 0.0105, 0.026]} radius={0.0038} smoothness={2}>
              <meshPhysicalMaterial color="#181B22" metalness={0.58} roughness={0.34} />
            </RoundedBox>
            <RoundedBox args={[0.012, 0.005, 0.015]} radius={0.0018} smoothness={2} position={[0, 0, 0.019]}>
              <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.16} envMapIntensity={2.0} />
            </RoundedBox>
          </group>
        ))}
        {/* Slim wrapped full-grain leather snap-tie with tiny brushed brass snap stud! */}
        <group position={[-0.074, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={leatherTieGeo}>
            <meshPhysicalMaterial color="#965D30" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.72} clearcoat={0.04} />
          </mesh>
          <mesh position={[-0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0048, 0.0048, 0.003, 14]} />
            <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** 10. Bead-Blasted Anodized Aluminum Power Bank (Satin Matte Finish, Transparent Laser Etching, Recessed Female USB-C/A Sockets, Side Button!) */
function PowerBankMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.18, 0]}>
      {/* Satin bead-blasted dark-emerald anodized aluminum shell (NO bowling-ball clearcoat!) */}
      <RoundedBox args={[0.162, 0.024, 0.305]} radius={0.0085} smoothness={4}>
        <meshPhysicalMaterial color="#0A543E" roughnessMap={pbr.polyMicroRough} roughness={0.4} metalness={0.82} clearcoat={0.04} envMapIntensity={1.45} />
      </RoundedBox>
      {/* Transparent laser-etched spec typography (ZERO background border or glare!) */}
      <mesh position={[0, 0.0124, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.148, 0.288]} />
        <meshStandardMaterial map={art.powerBankMap} transparent roughness={0.46} metalness={0.5} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* Flush dark port fascia with 2x recessed female USB-C + 1x recessed USB-A sockets! */}
      <RoundedBox args={[0.132, 0.016, 0.003]} radius={0.0015} smoothness={2} position={[0, 0, 0.1516]}>
        <meshStandardMaterial color="#101218" roughness={0.64} />
      </RoundedBox>
      {[-0.036, -0.006].map((px, i) => (
        <group key={i} position={[px, 0, 0.1526]}>
          <RoundedBox args={[0.022, 0.0076, 0.002]} radius={0.0022} smoothness={2}>
            <meshPhysicalMaterial color="#9AA4B4" metalness={0.92} roughness={0.26} />
          </RoundedBox>
          <RoundedBox args={[0.0185, 0.0052, 0.0022]} radius={0.0015} smoothness={2} position={[0, 0, 0.0004]}>
            <meshStandardMaterial color="#06080C" roughness={0.92} />
          </RoundedBox>
          <mesh position={[0, 0, 0.0007]}>
            <boxGeometry args={[0.013, 0.0012, 0.0012]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* Recessed USB-A female port on right */}
      <group position={[0.034, 0, 0.1526]}>
        <RoundedBox args={[0.028, 0.0105, 0.002]} radius={0.0014} smoothness={2}>
          <meshPhysicalMaterial color="#9AA4B4" metalness={0.92} roughness={0.26} />
        </RoundedBox>
        <RoundedBox args={[0.024, 0.008, 0.0022]} radius={0.001} smoothness={2} position={[0, 0, 0.0004]}>
          <meshStandardMaterial color="#06080C" roughness={0.92} />
        </RoundedBox>
        <mesh position={[0, 0.002, 0.0007]}>
          <boxGeometry args={[0.021, 0.0024, 0.0012]} />
          <meshStandardMaterial color="#10B981" roughness={0.5} />
        </mesh>
      </group>
      {/* Flush smoked-glass 4-LED battery status strip */}
      <RoundedBox args={[0.064, 0.0014, 0.018]} radius={0.0006} smoothness={2} position={[0, 0.0124, -0.094]}>
        <meshPhysicalMaterial color="#070A10" roughness={0.08} clearcoat={0.75} envMapIntensity={1.6} />
      </RoundedBox>
      {[-0.019, -0.0063, 0.0063, 0.019].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.0134, -0.094]}>
          <cylinderGeometry args={[0.0026, 0.0026, 0.0008, 12]} />
          <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.5} />
        </mesh>
      ))}
      {/* Tactile machined side power-check button on right flank */}
      <RoundedBox args={[0.0032, 0.007, 0.024]} radius={0.0014} smoothness={2} position={[0.0815, 0, -0.082]}>
        <meshPhysicalMaterial color="#166D52" metalness={0.84} roughness={0.34} />
      </RoundedBox>
    </group>
  );
}

/** 11. Retail-Folded Chambray Linen Button-Down Shirt (Pillowed Folded Torso, Seamless Pointed Collar, Raised 3D Placket & Chest Pocket!) */
function FoldedApparelMesh({ art, pbr }: ItemRenderProps) {
  const { sleevesGeo, torsoGeo, collarBandGeo, leftLeafGeo, rightLeafGeo } = useMemo(() => {
    // Curved thin standing collar band arc
    const cb = new THREE.Shape();
    cb.absarc(0, 0, 0.058, -Math.PI * 0.14, Math.PI * 1.14, false);
    cb.absarc(0, 0, 0.049, Math.PI * 1.14, -Math.PI * 0.14, true);
    cb.closePath();
    const band = new THREE.ExtrudeGeometry(cb, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 22 });
    band.rotateX(-Math.PI / 2);

    // Tailored pointed collar leaves (crisp trapezoidal collar tips meeting at center button!)
    const makeLeaf = (side: -1 | 1) => {
      const lf = new THREE.Shape();
      lf.moveTo(0, 0.002);
      lf.lineTo(side * 0.056, -0.024);
      lf.lineTo(side * 0.072, 0.022);
      lf.lineTo(side * 0.022, 0.044);
      lf.closePath();
      const g = new THREE.ExtrudeGeometry(lf, { depth: 0.0032, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0008, bevelSegments: 2 });
      g.rotateX(-Math.PI / 2);
      return g;
    };

    return {
      sleevesGeo: createPillowedGarmentGeometry(0.318, 0.014, 0.37, 0.0065, 0.002, 0.0008, 11),
      torsoGeo: createPillowedGarmentGeometry(0.304, 0.024, 0.388, 0.011, 0.0055, 0.0016, 12),
      collarBandGeo: band,
      leftLeafGeo: makeLeaf(-1),
      rightLeafGeo: makeLeaf(1),
    };
  }, []);

  useEffect(() => {
    return () => {
      sleevesGeo.dispose();
      torsoGeo.dispose();
      collarBandGeo.dispose();
      leftLeafGeo.dispose();
      rightLeafGeo.dispose();
    };
  }, [sleevesGeo, torsoGeo, collarBandGeo, leftLeafGeo, rightLeafGeo]);

  return (
    <group rotation={[0.14, 0.12, 0]}>
      {/* Folded sleeves tucked behind torso flanks */}
      <mesh geometry={sleevesGeo} position={[0, -0.011, 0.004]}>
        <meshPhysicalMaterial color="#27477A" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.92} />
      </mesh>
      {/* Softly pillowed chambray-linen folded torso */}
      <mesh geometry={torsoGeo} position={[0, 0.006, 0]}>
        <meshPhysicalMaterial map={art.shirtFoldMap} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.91} sheen={0.14} sheenColor="#6B8DC4" />
      </mesh>
      {/* Real thin 3D stitched center placket strip */}
      <RoundedBox args={[0.028, 0.0032, 0.285]} radius={0.0012} smoothness={2} position={[0, 0.0226, 0.044]}>
        <meshPhysicalMaterial color="#38619E" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.91} />
      </RoundedBox>
      {/* Real thin 3D stitched left chest pocket patch */}
      <RoundedBox args={[0.068, 0.0028, 0.076]} radius={0.0014} smoothness={2} position={[0.076, 0.0222, -0.022]}>
        <meshPhysicalMaterial color="#355D99" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.91} />
      </RoundedBox>
      {/* Seamless tailored standing collar + pointed collar leaves meeting at top collar button! */}
      <group position={[0, 0.021, -0.122]}>
        <mesh position={[0, 0.0015, -0.004]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.049, 24]} />
          <meshStandardMaterial color="#162C52" roughness={0.96} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        <mesh position={[0, 0.0022, -0.026]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.032, 0.011]} />
          <meshStandardMaterial color="#EDE8DF" roughness={0.92} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
        <mesh geometry={collarBandGeo} position={[0, 0.001, 0]}>
          <meshPhysicalMaterial color="#365F9C" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
        </mesh>
        <mesh geometry={leftLeafGeo} position={[-0.004, 0.0145, 0.018]} rotation={[0.14, 0, 0.06]}>
          <meshPhysicalMaterial color="#3D69AB" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
        </mesh>
        <mesh geometry={rightLeafGeo} position={[0.004, 0.0145, 0.018]} rotation={[0.14, 0, -0.06]}>
          <meshPhysicalMaterial color="#3D69AB" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
        </mesh>
        {/* Top collar button locking both pointed tips cleanly */}
        <mesh position={[0, 0.017, 0.018]}>
          <cylinderGeometry args={[0.0048, 0.0048, 0.0022, 16]} />
          <meshPhysicalMaterial color="#F2EFE8" roughness={0.18} clearcoat={0.75} />
        </mesh>
      </group>
      {/* Four mother-of-pearl buttons with subtle stitched dark center eyes along raised placket */}
      {[-0.056, 0.004, 0.064, 0.124].map((bz, idx) => (
        <group key={idx} position={[0, 0.025, bz]}>
          <mesh>
            <cylinderGeometry args={[0.0054, 0.0054, 0.0024, 16]} />
            <meshPhysicalMaterial color="#F4F1EA" roughness={0.16} clearcoat={0.8} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0, 0.0014, 0]}>
            <cylinderGeometry args={[0.002, 0.002, 0.0006, 10]} />
            <meshStandardMaterial color="#B8C2D4" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 12. Folded Heavyweight French-Terry Hoodie (Flat-Draped Cloth Hood, VISIBLE Eyelets on Hood Hem, Kangaroo Pocket Welt & Ribbed Hem!) */
function HoodieMesh({ pbr }: ItemRenderProps) {
  const { bodyGeo, sleevesGeo, hoodDrapedGeo, hoodRimGeo, leftCordGeo, rightCordGeo } = useMemo(() => {
    // Soft flat-draped 2-layer cloth hood folded naturally over upper chest (NOT a thick turtle shell!)
    const h = new THREE.Shape();
    h.moveTo(-0.095, -0.058);
    h.quadraticCurveTo(0, -0.072, 0.095, -0.058);
    h.quadraticCurveTo(0.114, 0.008, 0.068, 0.062);
    h.quadraticCurveTo(0, 0.076, -0.068, 0.062);
    h.quadraticCurveTo(-0.114, 0.008, -0.095, -0.058);
    h.closePath();

    const hGeo = new THREE.ExtrudeGeometry(h, {
      depth: 0.0085,
      bevelEnabled: true,
      bevelThickness: 0.0045,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 22,
    });
    hGeo.rotateX(-Math.PI / 2);

    // Raised curved stitched hood-opening hem arch framing the recessed dark neckline!
    const rimPts = [
      new THREE.Vector3(-0.062, 0.036, -0.088),
      new THREE.Vector3(-0.046, 0.038, -0.052),
      new THREE.Vector3(0, 0.036, -0.038),
      new THREE.Vector3(0.046, 0.038, -0.052),
      new THREE.Vector3(0.062, 0.036, -0.088),
    ];
    const rGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts), 24, 0.0065, 10, false);

    // Braided cream cotton drawstrings emerging RIGHT FROM THE VISIBLE EYELETS at y=0.041, z=-0.048!
    const lPts = [
      new THREE.Vector3(-0.024, 0.041, -0.048),
      new THREE.Vector3(-0.032, 0.032, -0.008),
      new THREE.Vector3(-0.022, 0.0295, 0.046),
      new THREE.Vector3(-0.03, 0.029, 0.096),
    ];
    const rPts = [
      new THREE.Vector3(0.024, 0.041, -0.048),
      new THREE.Vector3(0.034, 0.032, -0.004),
      new THREE.Vector3(0.024, 0.0295, 0.05),
      new THREE.Vector3(0.034, 0.029, 0.094),
    ];

    return {
      bodyGeo: createPillowedGarmentGeometry(0.335, 0.044, 0.375, 0.018, 0.006, 0.0018, 22),
      sleevesGeo: createPillowedGarmentGeometry(0.348, 0.018, 0.335, 0.008, 0.002, 0.0008, 23),
      hoodDrapedGeo: hGeo,
      hoodRimGeo: rGeo,
      leftCordGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lPts), 24, 0.0036, 10, false),
      rightCordGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 24, 0.0036, 10, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      sleevesGeo.dispose();
      hoodDrapedGeo.dispose();
      hoodRimGeo.dispose();
      leftCordGeo.dispose();
      rightCordGeo.dispose();
    };
  }, [bodyGeo, sleevesGeo, hoodDrapedGeo, hoodRimGeo, leftCordGeo, rightCordGeo]);

  return (
    <group rotation={[0.14, -0.1, 0]}>
      {/* Tucked folded fleece sleeves underneath */}
      <mesh geometry={sleevesGeo} position={[0, -0.017, 0.006]}>
        <meshPhysicalMaterial color="#08452B" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.94} />
      </mesh>
      {/* Plump heavyweight French-terry folded body */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial color="#0D5C3B" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.93} sheen={0.3} sheenColor="#258F62" />
      </mesh>
      {/* Distinct ribbed knit bottom hem band */}
      <RoundedBox args={[0.332, 0.038, 0.042]} radius={0.012} smoothness={3} position={[0, -0.002, 0.172]}>
        <meshPhysicalMaterial color="#08462C" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.95} />
      </RoundedBox>
      {/* Subtle stitched kangaroo pocket upper seam lip */}
      <RoundedBox args={[0.21, 0.0032, 0.088]} radius={0.0014} smoothness={2} position={[0, 0.0272, 0.105]}>
        <meshPhysicalMaterial color="#0B5234" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.94} />
      </RoundedBox>
      {/* Soft flat-draped 2-layer cloth hood */}
      <mesh geometry={hoodDrapedGeo} position={[0, 0.027, -0.106]} rotation={[0.03, 0, 0]}>
        <meshPhysicalMaterial color="#0A4F32" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.93} sheen={0.28} sheenColor="#248C60" />
      </mesh>
      {/* Recessed dark hood interior neckline shadow nestled UNDER the hood hem */}
      <mesh position={[0, 0.0398, -0.086]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 0.62, 1]}>
        <circleGeometry args={[0.036, 22]} />
        <meshStandardMaterial color="#031D11" roughness={0.98} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* Curved stitched hood-opening edge roll */}
      <mesh geometry={hoodRimGeo}>
        <meshPhysicalMaterial color="#0D5E3C" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.93} />
      </mesh>
      {/* Twin clearly VISIBLE brushed stainless drawstring grommets seated RIGHT ON TOP of the hood hem! */}
      {[-0.024, 0.024].map((gx, i) => (
        <mesh key={i} position={[gx, 0.0432, -0.048]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.0032, 0.0068, 16]} />
          <meshPhysicalMaterial color="#E2E8F0" metalness={0.95} roughness={0.2} envMapIntensity={1.9} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
      ))}
      <mesh geometry={leftCordGeo}>
        <meshStandardMaterial color="#EFEADF" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.88} />
      </mesh>
      <mesh geometry={rightCordGeo}>
        <meshStandardMaterial color="#EFEADF" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.88} />
      </mesh>
      {/* Sleek slim brushed-metal drawstring aglets */}
      <mesh position={[-0.031, 0.029, 0.103]} rotation={[Math.PI / 2, 0, 0.14]}>
        <cylinderGeometry args={[0.0038, 0.0038, 0.014, 12]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} envMapIntensity={1.9} />
      </mesh>
      <mesh position={[0.035, 0.029, 0.101]} rotation={[Math.PI / 2, 0, -0.14]}>
        <cylinderGeometry args={[0.0038, 0.0038, 0.014, 12]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} envMapIntensity={1.9} />
      </mesh>
    </group>
  );
}

/** 13. Folded Raw Selvedge Indigo Jeans (Pure Back-Facing Retail Fold! ZERO Belt-Loop/Patch Clipping, 3D 5-Sided Pentagonal Pocket & Selvedge Cuff!) */
function DenimJeansMesh({ art, pbr }: ItemRenderProps) {
  const { lowerLegGeo, upperLegGeo, pocketGeo } = useMemo(() => {
    // Classic 5-sided pentagonal jeans back pocket tapering to a clean bottom point!
    const pk = new THREE.Shape();
    pk.moveTo(-0.044, 0.05);
    pk.lineTo(0.044, 0.05);
    pk.lineTo(0.041, -0.022);
    pk.lineTo(0, -0.05);
    pk.lineTo(-0.041, -0.022);
    pk.closePath();
    const pkGeo = new THREE.ExtrudeGeometry(pk, {
      depth: 0.0024,
      bevelEnabled: true,
      bevelThickness: 0.0008,
      bevelSize: 0.0008,
      bevelSegments: 2,
    });
    pkGeo.rotateX(-Math.PI / 2);

    return {
      lowerLegGeo: createPillowedGarmentGeometry(0.295, 0.022, 0.37, 0.01, 0.0025, 0.0008, 31),
      upperLegGeo: createPillowedGarmentGeometry(0.298, 0.022, 0.365, 0.01, 0.0045, 0.0014, 32),
      pocketGeo: pkGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      lowerLegGeo.dispose();
      upperLegGeo.dispose();
      pocketGeo.dispose();
    };
  }, [lowerLegGeo, upperLegGeo, pocketGeo]);

  return (
    <group rotation={[0.14, 0.14, 0]}>
      {/* Lower folded leg layer + authentic turned-up red-line selvedge hem reveal at bottom */}
      <mesh geometry={lowerLegGeo} position={[0, -0.012, 0.004]}>
        <meshPhysicalMaterial color="#1A3056" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norDeep} roughnessMap={pbr.denimRough} roughness={0.92} />
      </mesh>
      <RoundedBox args={[0.29, 0.004, 0.016]} radius={0.0015} smoothness={2} position={[0, -0.001, 0.184]}>
        <meshStandardMaterial color="#E6DFD1" roughness={0.9} />
      </RoundedBox>
      {/* Upper folded raw-rinsed indigo denim layer */}
      <mesh geometry={upperLegGeo} position={[0, 0.011, 0]}>
        <meshPhysicalMaterial map={art.denimStitchMap} normalMap={pbr.denimNor} normalScale={_norDeep} roughnessMap={pbr.denimRough} roughness={0.9} sheen={0.18} sheenColor="#4A6EA8" />
      </mesh>
      {/* Thick double-layered back waistband */}
      <RoundedBox args={[0.296, 0.01, 0.048]} radius={0.004} smoothness={3} position={[0, 0.0265, -0.156]}>
        <meshPhysicalMaterial color="#1B3259" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norRich} roughness={0.91} />
      </RoundedBox>
      {/* Rear belt loops spaced cleanly OUTSIDE the Jacron leather patch (ZERO clipping!) */}
      {[-0.124, -0.064, -0.004, 0.124].map((bx, i) => (
        <RoundedBox key={i} args={[0.013, 0.006, 0.052]} radius={0.002} smoothness={2} position={[bx, 0.0315, -0.156]}>
          <meshStandardMaterial color="#182C4F" map={pbr.denimDiff} normalMap={pbr.denimNor} roughness={0.92} />
        </RoundedBox>
      ))}
      {/* Embossed tan-cognac leather rear Jacron waist patch nestled cleanly between loops (-0.004..0.124) */}
      <RoundedBox args={[0.064, 0.0038, 0.04]} radius={0.0015} smoothness={2} position={[0.062, 0.0322, -0.156]}>
        <meshPhysicalMaterial color="#A86E3E" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.72} clearcoat={0.04} />
      </RoundedBox>
      {/* Authentic 3D 5-sided pentagonal back pocket + twin bar-tacks + iconic tiny woven crimson tab! */}
      <group position={[-0.072, 0.0252, -0.034]}>
        <mesh geometry={pocketGeo}>
          <meshPhysicalMaterial color="#213C6B" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norDeep} roughness={0.91} />
        </mesh>
        {/* Subtle ochre arcuate wave stitch across pentagonal pocket */}
        <mesh position={[-0.016, 0.0036, 0.002]} rotation={[0, 0.34, 0]}>
          <boxGeometry args={[0.038, 0.0012, 0.0028]} />
          <meshStandardMaterial color="#D99432" roughness={0.85} />
        </mesh>
        <mesh position={[0.016, 0.0036, 0.002]} rotation={[0, -0.34, 0]}>
          <boxGeometry args={[0.038, 0.0012, 0.0028]} />
          <meshStandardMaterial color="#D99432" roughness={0.85} />
        </mesh>
        {/* Tiny signature woven red pocket side tab */}
        <RoundedBox args={[0.006, 0.0025, 0.014]} radius={0.0008} smoothness={1} position={[0.045, 0.002, -0.024]}>
          <meshStandardMaterial color="#B91C1C" roughness={0.86} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 14. Softly Folded Heavyweight Cotton Crewneck T-Shirt Stack (Flat Crescent Rib Collar Inside Shoulder Edge — ZERO Protruding Horns!) */
function TShirtMesh({ pbr }: ItemRenderProps) {
  const { lowerTeeGeo, sleevesGeo, topTeeGeo, collarBandGeo } = useMemo(() => {
    // Authentic flat beveled U-shaped ribbed crewneck collar band seated completely INSIDE top edge!
    const cs = new THREE.Shape();
    cs.absarc(0, 0, 0.068, Math.PI, Math.PI * 2, false);
    cs.absarc(0, 0, 0.052, Math.PI * 2, Math.PI, true);
    cs.closePath();
    const cbGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 0.0032,
      bevelEnabled: true,
      bevelThickness: 0.001,
      bevelSize: 0.001,
      bevelSegments: 2,
      curveSegments: 24,
    });
    // rotateX(-PI/2) sends local -Y -> world +Z (curving DOWNWARD into the chest inside the shoulder edge!)
    cbGeo.rotateX(-Math.PI / 2);

    return {
      lowerTeeGeo: createPillowedGarmentGeometry(0.312, 0.018, 0.372, 0.009, 0.003, 0.001, 41),
      sleevesGeo: createPillowedGarmentGeometry(0.316, 0.012, 0.345, 0.006, 0.002, 0.0008, 42),
      topTeeGeo: createPillowedGarmentGeometry(0.298, 0.019, 0.365, 0.009, 0.005, 0.0015, 43),
      collarBandGeo: cbGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      lowerTeeGeo.dispose();
      sleevesGeo.dispose();
      topTeeGeo.dispose();
      collarBandGeo.dispose();
    };
  }, [lowerTeeGeo, sleevesGeo, topTeeGeo, collarBandGeo]);

  return (
    <group rotation={[0.14, -0.12, 0]}>
      {/* Second folded heather-oatmeal cotton tee offset cleanly beneath (ZERO bright cheese look!) */}
      <mesh geometry={lowerTeeGeo} position={[-0.008, -0.013, 0.01]} rotation={[0, -0.035, 0]}>
        <meshPhysicalMaterial color="#D9CEBC" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.93} sheen={0.14} />
      </mesh>
      {/* Tucked terracotta folded sleeves */}
      <mesh geometry={sleevesGeo} position={[0, -0.001, 0.004]}>
        <meshPhysicalMaterial color="#963316" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.93} />
      </mesh>
      {/* Softly pillowed terracotta heavyweight combed-cotton tee */}
      <mesh geometry={topTeeGeo} position={[0, 0.01, 0]}>
        <meshPhysicalMaterial color="#B84220" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.92} sheen={0.16} sheenColor="#E06D4A" />
      </mesh>
      {/* Recessed inner back-collar U-opening + cream woven size label (curving DOWNWARD into chest!) */}
      <mesh position={[0, 0.0218, -0.174]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.054, 24, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#6B200C" roughness={0.96} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh position={[0, 0.0226, -0.154]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.03, 0.011]} />
        <meshStandardMaterial color="#F1ECE1" roughness={0.92} polygonOffset polygonOffsetFactor={-3} />
      </mesh>
      {/* Flat beveled crescent rib-knit crewneck collar band curving cleanly DOWNWARD inside top shoulder! */}
      <mesh geometry={collarBandGeo} position={[0, 0.0214, -0.174]}>
        <meshPhysicalMaterial color="#9E3618" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.93} />
      </mesh>
    </group>
  );
}

/** 15. Folded Technical Down Puffer Jacket (Plump Rounded Folded Edges — ZERO Ravioli Skirt! Surface-Hugging Center & Hand-Warmer Zippers!) */
function JacketMesh({ art, pbr }: ItemRenderProps) {
  const { pufferGeo, collarGeo, centerZipGeo, leftPocketGeo, rightPocketGeo } = useMemo(() => {
    // Curved quilted U-collar arch wrapping tightly around rear neck & opening cleanly forward (+Z) at the zipper!
    const cs = new THREE.Shape();
    cs.absarc(0, 0, 0.064, -Math.PI * 0.25, Math.PI * 1.25, false);
    cs.absarc(0, 0, 0.042, Math.PI * 1.25, -Math.PI * 0.25, true);
    cs.closePath();
    const cGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.0045,
      bevelSegments: 3,
      curveSegments: 22,
    });
    cGeo.rotateX(-Math.PI / 2);

    // Sample exact quilted puffer surface heights so center zipper & angled pockets NEVER submerge!
    const czPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = -0.145 + (i / 24) * 0.305;
      czPts.push(new THREE.Vector3(0, samplePufferTopY(0, z) + 0.0018, z));
    }

    const makePocketWelt = (side: -1 | 1) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const z = 0.02 + u * 0.092;
        const x = side * (0.088 + u * 0.018);
        pts.push(new THREE.Vector3(x, samplePufferTopY(x, z) + 0.0022, z));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0028, 8, false);
    };

    return {
      pufferGeo: createQuiltedPufferGeometry(),
      collarGeo: cGeo,
      centerZipGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(czPts), 36, 0.0034, 8, false),
      leftPocketGeo: makePocketWelt(-1),
      rightPocketGeo: makePocketWelt(1),
    };
  }, []);

  useEffect(() => {
    return () => {
      pufferGeo.dispose();
      collarGeo.dispose();
      centerZipGeo.dispose();
      leftPocketGeo.dispose();
      rightPocketGeo.dispose();
    };
  }, [pufferGeo, collarGeo, centerZipGeo, leftPocketGeo, rightPocketGeo]);

  return (
    <group rotation={[0.14, 0.14, 0]}>
      {/* Plump continuously quilted matte-satin navy ripstop down puffer */}
      <mesh geometry={pufferGeo}>
        <meshPhysicalMaterial
          color="#132B59"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norSoft}
          roughnessMap={pbr.polyMicroRough}
          roughness={0.56}
          metalness={0.04}
          clearcoat={0.08}
          clearcoatRoughness={0.48}
          sheen={0.22}
          sheenColor="#3A62A8"
          envMapIntensity={0.92}
        />
      </mesh>
      {/* Continuous curved quilted standing collar with soft dark microfleece interior */}
      <group position={[0, 0.02, -0.142]}>
        <mesh geometry={collarGeo}>
          <meshPhysicalMaterial color="#0F234A" normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.58} clearcoat={0.06} />
        </mesh>
        <mesh position={[0, 0.013, 0.002]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.042, 22]} />
          <meshStandardMaterial color="#070E1F" roughness={0.96} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
      {/* Surface-hugging waterproof center coil zipper + dark gunmetal YKK corded slider pull */}
      <mesh geometry={centerZipGeo} scale={[1.4, 0.65, 1]}>
        <meshStandardMaterial map={art.blackZipperMap} roughness={0.76} />
      </mesh>
      <RoundedBox args={[0.009, 0.0045, 0.022]} radius={0.0018} smoothness={2} position={[0, samplePufferTopY(0, -0.12) + 0.005, -0.12]}>
        <meshPhysicalMaterial color="#2A303D" metalness={0.85} roughness={0.32} envMapIntensity={1.6} />
      </RoundedBox>
      {/* Surface-hugging angled hand-warmer pocket welts (ZERO submerged black dots!) */}
      <mesh geometry={leftPocketGeo} scale={[1.2, 0.6, 1]}>
        <meshStandardMaterial color="#0A1426" roughness={0.8} />
      </mesh>
      <mesh geometry={rightPocketGeo} scale={[1.2, 0.6, 1]}>
        <meshStandardMaterial color="#0A1426" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** 16. Folded Tailored Swim Trunks (Unified Hip + Lower V-Inseam Split — ZERO Soap-Bar Tiles! Ruched Elastic Waistband & 2-Loop Bow Knot!) */
function SwimwearMesh({ pbr }: ItemRenderProps) {
  const { shortsGeo, leftBowGeo, rightBowGeo, leftTailGeo, rightTailGeo } = useMemo(() => {
    // Unified tailored swim-short silhouette: continuous hip/rise tapering into authentic lower 38% leg split!
    const s = new THREE.Shape();
    s.moveTo(-0.144, 0.145);
    s.lineTo(0.144, 0.145);
    s.lineTo(0.152, -0.135);
    s.quadraticCurveTo(0.152, -0.15, 0.136, -0.15);
    s.lineTo(0.022, -0.15);
    s.quadraticCurveTo(0.01, -0.15, 0.008, -0.132);
    s.lineTo(0, -0.028); // Authentic lower inseam crotch rise!
    s.lineTo(-0.008, -0.132);
    s.quadraticCurveTo(-0.01, -0.15, -0.022, -0.15);
    s.lineTo(-0.136, -0.15);
    s.quadraticCurveTo(-0.152, -0.15, -0.152, -0.135);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 16,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.01, 0);
    scaleGeoUVs(g, 2.2, 2.2);

    // Sculpted two-loop bow knot + natural draping cotton cord tails!
    const lLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.025, -0.122),
      new THREE.Vector3(-0.028, 0.028, -0.132),
      new THREE.Vector3(-0.036, 0.025, -0.114),
      new THREE.Vector3(-0.022, 0.024, -0.104),
      new THREE.Vector3(0, 0.025, -0.122),
    ]);
    const rLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.025, -0.122),
      new THREE.Vector3(0.028, 0.028, -0.132),
      new THREE.Vector3(0.036, 0.025, -0.114),
      new THREE.Vector3(0.022, 0.024, -0.104),
      new THREE.Vector3(0, 0.025, -0.122),
    ]);
    const lTail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.004, 0.024, -0.12),
      new THREE.Vector3(-0.018, 0.02, -0.088),
      new THREE.Vector3(-0.014, 0.019, -0.048),
    ]);
    const rTail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.004, 0.024, -0.12),
      new THREE.Vector3(0.02, 0.02, -0.084),
      new THREE.Vector3(0.024, 0.019, -0.045),
    ]);

    return {
      shortsGeo: g,
      leftBowGeo: new THREE.TubeGeometry(lLoop, 22, 0.0032, 8, false),
      rightBowGeo: new THREE.TubeGeometry(rLoop, 22, 0.0032, 8, false),
      leftTailGeo: new THREE.TubeGeometry(lTail, 16, 0.0032, 8, false),
      rightTailGeo: new THREE.TubeGeometry(rTail, 16, 0.0032, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      shortsGeo.dispose();
      leftBowGeo.dispose();
      rightBowGeo.dispose();
      leftTailGeo.dispose();
      rightTailGeo.dispose();
    };
  }, [shortsGeo, leftBowGeo, rightBowGeo, leftTailGeo, rightTailGeo]);

  return (
    <group rotation={[0.14, -0.14, 0]}>
      {/* Unified continuous peach-skin quick-dry nylon swim trunks */}
      <mesh geometry={shortsGeo}>
        <meshPhysicalMaterial color="#0C6A7B" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughnessMap={pbr.linenRough} roughness={0.84} sheen={0.16} sheenColor="#2C99AD" />
      </mesh>
      {/* Ruched elasticated gathered waistband with subtle vertical gather ribs */}
      <RoundedBox args={[0.296, 0.032, 0.054]} radius={0.011} smoothness={3} position={[0, 0.003, -0.128]}>
        <meshPhysicalMaterial color="#095665" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.88} />
      </RoundedBox>
      {/* Twin clearly visible brushed stainless drawstring eyelets */}
      {[-0.02, 0.02].map((ex, i) => (
        <mesh key={i} position={[ex, 0.0198, -0.124]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.0028, 0.0056, 14]} />
          <meshPhysicalMaterial color="#E2E7F0" metalness={0.95} roughness={0.2} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {/* Sculpted two-loop bow knot + cotton tails + tiny brushed-steel aglets */}
      <mesh position={[0, 0.025, -0.122]} scale={[1.25, 0.85, 0.9]}>
        <sphereGeometry args={[0.0054, 12, 10]} />
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </mesh>
      <mesh geometry={leftBowGeo}>
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </mesh>
      <mesh geometry={rightBowGeo}>
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </mesh>
      <mesh geometry={leftTailGeo}>
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </mesh>
      <mesh geometry={rightTailGeo}>
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </mesh>
      <mesh position={[-0.014, 0.019, -0.044]} rotation={[Math.PI / 2, 0, 0.08]}>
        <cylinderGeometry args={[0.0034, 0.0034, 0.009, 10]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} />
      </mesh>
      <mesh position={[0.024, 0.019, -0.041]} rotation={[Math.PI / 2, 0, -0.1]}>
        <cylinderGeometry args={[0.0034, 0.0034, 0.009, 10]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
}

/** 17. Paired Folded Ribbed Merino Crew Socks (ANATOMICAL UV REMAP FIXED! Crisp Cream/Crimson Varsity Cuff Stripes & Plush Pillowed Knit!) */
function SocksMesh({ art, pbr }: ItemRenderProps) {
  const sockGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.044, 0.142);
    s.quadraticCurveTo(-0.044, 0.148, -0.036, 0.148);
    s.lineTo(0.028, 0.148);
    s.quadraticCurveTo(0.036, 0.148, 0.036, 0.142);
    s.lineTo(0.038, 0.022);
    s.quadraticCurveTo(0.042, -0.012, 0.072, -0.022);
    s.lineTo(0.132, -0.04);
    s.quadraticCurveTo(0.168, -0.052, 0.162, -0.088);
    s.quadraticCurveTo(0.156, -0.118, 0.112, -0.118);
    s.lineTo(-0.018, -0.112);
    s.quadraticCurveTo(-0.062, -0.108, -0.058, -0.058);
    s.lineTo(-0.044, 0.142);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 4,
      curveSegments: 22,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(-0.042, -0.01, 0);

    // ANATOMICAL UV REMAP + PLUSH KNIT PILLOWING!
    // After rotateX(-PI/2): cuff top is at z ≈ -0.148, heel corner at (x ≈ -0.09, z ≈ +0.09), toe tip at (x ≈ +0.125, z ≈ +0.075)
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      let u: number;
      let vPath: number;
      if (z < 0.015) {
        // Vertical ribbed cuff & ankle leg shaft (vPath = 0 at cuff top -> 0.54 at ankle bend)
        vPath = THREE.MathUtils.clamp((z + 0.155) / 0.315, 0, 0.54);
        u = THREE.MathUtils.clamp((x + 0.095) / 0.092, 0, 1);
      } else {
        // Curved heel pocket -> midfoot -> rounded toe (vPath = 0.54 -> 1.0)
        const footT = THREE.MathUtils.clamp((x + 0.092) / 0.222, 0, 1);
        vPath = 0.54 + footT * 0.46;
        u = THREE.MathUtils.clamp((z - 0.01) / 0.115, 0, 1);
      }
      // Flip Y so canvas top (varsity cuff stripes y=44..126) lands squarely on cuff top (vPath=0.08..0.25)!
      uv.setXY(i, u, 1 - vPath);

      // Soft plush merino knit crowning toward centerline (eliminates cookie-cutter flat slab look!)
      const centerSoft = Math.sin(u * Math.PI);
      if (Math.abs(y) > 0.005) {
        pos.setY(i, y + Math.sign(y) * 0.0055 * centerSoft);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => sockGeo.dispose(), [sockGeo]);

  return (
    <group rotation={[0.2, 0.16, 0]}>
      <mesh geometry={sockGeo} position={[-0.018, -0.014, 0.016]} rotation={[0, -0.14, 0]}>
        <meshPhysicalMaterial map={art.sockKnitMap} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.95} sheen={0.34} sheenColor="#7B8494" />
      </mesh>
      <mesh geometry={sockGeo} position={[0.016, 0.016, -0.012]} rotation={[0, 0.06, 0]}>
        <meshPhysicalMaterial map={art.sockKnitMap} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.95} sheen={0.34} sheenColor="#7B8494" />
      </mesh>
    </group>
  );
}

/** 18. Structured 6-Panel Cotton Twill Baseball Cap (Convex Elliptical Duckbill Brim — ZERO Bite Notch! Recessed Sweatband, Eyelets & Concentric Visor Stitches!) */
function CapMesh({ art, pbr }: ItemRenderProps) {
  const { brimGeo, seamGeos, eyeletPositions } = useMemo(() => {
    const bGeo = createCurvedCapBrimGeometry();
    const seams: THREE.BufferGeometry[] = [];
    const eyelets: { pos: [number, number, number]; rot: [number, number, number] }[] = [];

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const pts: THREE.Vector3[] = [];
      for (let step = 0; step <= 14; step++) {
        const phi = (step / 14) * Math.PI * 0.5;
        const r = 0.1444;
        pts.push(
          new THREE.Vector3(
            Math.sin(phi) * Math.cos(a) * r * 0.96,
            Math.cos(phi) * r * 0.92,
            Math.sin(phi) * Math.sin(a) * r * 1.08,
          ),
        );
      }
      seams.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0009, 6, false));

      // Subtle embroidered top-panel ventilation eyelets centered in each of the 6 panels
      const ea = a + Math.PI / 6;
      const ePhi = 0.44;
      const er = 0.1446;
      const ex = Math.sin(ePhi) * Math.cos(ea) * er * 0.96;
      const ey = Math.cos(ePhi) * er * 0.92;
      const ez = Math.sin(ePhi) * Math.sin(ea) * er * 1.08;
      const nVec = new THREE.Vector3(ex / (0.96 * 0.96), ey / (0.92 * 0.92), ez / (1.08 * 1.08)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nVec);
      const eul = new THREE.Euler().setFromQuaternion(q);
      eyelets.push({ pos: [ex, ey, ez], rot: [eul.x, eul.y, eul.z] });
    }
    return { brimGeo: bGeo, seamGeos: seams, eyeletPositions: eyelets };
  }, []);

  useEffect(() => {
    return () => {
      brimGeo.dispose();
      seamGeos.forEach((g) => g.dispose());
    };
  }, [brimGeo, seamGeos]);

  return (
    <group rotation={[0.3, -0.52, 0.04]} position={[0, -0.025, 0]}>
      {/* Structured 6-panel twill dome crown */}
      <mesh scale={[0.96, 0.92, 1.08]}>
        <sphereGeometry args={[0.144, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshPhysicalMaterial color="#12306E" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.88} sheen={0.18} sheenColor="#365CB0" />
      </mesh>
      {/* 6 fine tonal stitched panel seams */}
      {seamGeos.map((sg, idx) => (
        <mesh key={idx} geometry={sg}>
          <meshStandardMaterial color="#0C2252" roughness={0.92} />
        </mesh>
      ))}
      {/* 6 subtle stitched crown ventilation eyelets */}
      {eyeletPositions.map((ey, i) => (
        <mesh key={i} position={ey.pos} rotation={ey.rot}>
          <ringGeometry args={[0.0022, 0.0052, 14]} />
          <meshStandardMaterial color="#1C408A" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* Matching fabric-wrapped top squatchee button */}
      <mesh position={[0, 0.134, 0]} scale={[1, 0.55, 1]}>
        <sphereGeometry args={[0.0125, 16, 12]} />
        <meshPhysicalMaterial color="#1A3D85" map={pbr.linenDiff} normalMap={pbr.linenNor} roughness={0.86} />
      </mesh>
      {/* Interior recessed sweatband ring (r=0.128 strictly interior — ZERO black dash clipping through crown!) */}
      <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 1.07, 1]}>
        <torusGeometry args={[0.128, 0.0055, 10, 28]} />
        <meshStandardMaterial color="#091836" roughness={0.94} />
      </mesh>
      {/* Smooth convex elliptical duckbill visor brim with 5 concentric stitched arcs */}
      <mesh geometry={brimGeo} position={[0, 0.005, 0]}>
        <meshPhysicalMaterial map={art.capBrimMap} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} sheen={0.16} />
      </mesh>
      {/* Rear cloth adjustment strap + tiny brushed brass slide buckle */}
      <RoundedBox args={[0.076, 0.015, 0.007]} radius={0.003} smoothness={2} position={[0, 0.022, -0.153]}>
        <meshStandardMaterial color="#0C2252" map={pbr.linenDiff} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.021, 0.019, 0.01]} radius={0.0025} smoothness={2} position={[0, 0.022, -0.155]}>
        <meshPhysicalMaterial color="#E6BE54" metalness={0.95} roughness={0.2} envMapIntensity={2.0} />
      </RoundedBox>
      {/* Subtle miniature stitched front twill emblem */}
      <group position={[0, 0.064, 0.145]} rotation={[-0.44, 0, 0]}>
        <mesh>
          <circleGeometry args={[0.014, 20]} />
          <meshStandardMaterial color="#EFE8D8" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0, 0.0006]}>
          <ringGeometry args={[0.006, 0.0095, 16]} />
          <meshStandardMaterial color="#12306E" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/** 19. True Low-Top Leather Court Sneakers (OUTWARD NORMALS FIXED! Mirrored Left/Right Lasts, Real Hollow Ankle Cavity, Surface-Conforming T-Toe, Stripes & Heel Mustache!) */
function SneakerMesh({ pbr }: ItemRenderProps) {
  const pairGeos = useMemo(() => {
    const buildShoe = (footSide: -1 | 1) => {
      const sole = new THREE.Shape();
      sole.moveTo(-0.155, -0.041 * footSide);
      sole.quadraticCurveTo(-0.18, 0, -0.155, 0.042 * footSide);
      sole.quadraticCurveTo(-0.06, 0.048 * footSide, 0.01, 0.056 * footSide);
      sole.quadraticCurveTo(0.14, 0.063 * footSide, 0.186, 0.012 * footSide);
      sole.quadraticCurveTo(0.192, -0.028 * footSide, 0.142, -0.048 * footSide);
      sole.quadraticCurveTo(0.04, -0.051 * footSide, -0.04, -0.036 * footSide);
      sole.quadraticCurveTo(-0.1, -0.038 * footSide, -0.155, -0.041 * footSide);
      sole.closePath();

      const soleGeo = new THREE.ExtrudeGeometry(sole, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.0028,
        bevelSize: 0.0028,
        bevelSegments: 2,
        curveSegments: 24,
      });
      soleGeo.rotateX(-Math.PI / 2);

      // Full outward-wound tumbled-leather anatomical upper (with concave recessed ankle collar!)
      const upperGeo = buildSneakerPatchGeometry(footSide, 0, 1, 0, 1, 32, 26, 0);
      // Conforming dark breathable mesh lining nestled smoothly inside the hollow ankle opening!
      const liningGeo = buildSneakerPatchGeometry(footSide, 0.11, 0.37, 0.24, 0.76, 12, 12, 0.0014);
      // Conforming forest-teal suede T-toe wrap sampled directly on toebox surface (ZERO floating gumdrop!)
      const toeCapGeo = buildSneakerPatchGeometry(footSide, 0.72, 0.99, 0.02, 0.98, 12, 18, 0.0026);
      // Conforming ruby-crimson suede rear Achilles heel mustache (ZERO rigid vertical red Chiclet!)
      const heelTabGeo = buildSneakerPatchGeometry(footSide, 0.005, 0.115, 0.22, 0.78, 8, 12, 0.0028);

      // 3 conforming slanted heritage suede side stripes on BOTH flanks!
      const stripeGeos: THREE.BufferGeometry[] = [];
      for (const flank of [0, 1]) {
        const s0 = flank === 0 ? 0.05 : 0.73;
        const s1 = flank === 0 ? 0.27 : 0.95;
        for (const tBase of [0.37, 0.44, 0.51]) {
          const pts: THREE.Vector3[] = [];
          for (let k = 0; k <= 8; k++) {
            const u = k / 8;
            const s = s0 + u * (s1 - s0);
            const t = tBase + (flank === 0 ? u : 1 - u) * 0.048;
            const [px, py, pz] = sampleSneakerSurface(t, s, footSide, 0.0028);
            pts.push(new THREE.Vector3(px, py, pz));
          }
          const stGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.0042, 6, false);
          stripeGeos.push(stGeo);
        }
      }

      // 5 softly arched woven flat cotton criss-cross laces conforming cleanly across the vamp!
      const laceGeos: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 5; k++) {
        const tA = 0.42 + k * 0.052;
        const tB = tA + 0.036;
        const makeCross = (sStart: number, sEnd: number) => {
          const p0 = sampleSneakerSurface(tA, sStart, footSide, 0.0042);
          const pMid = sampleSneakerSurface((tA + tB) * 0.5, 0.5, footSide, 0.0078);
          const p1 = sampleSneakerSurface(tB, sEnd, footSide, 0.0042);
          return new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([new THREE.Vector3(...p0), new THREE.Vector3(...pMid), new THREE.Vector3(...p1)]),
            10,
            0.0028,
            6,
            false,
          );
        };
        laceGeos.push(makeCross(0.32, 0.68), makeCross(0.68, 0.32));
      }

      return { soleGeo, upperGeo, liningGeo, toeCapGeo, heelTabGeo, stripeGeos, laceGeos };
    };

    return [buildShoe(-1), buildShoe(1)];
  }, []);

  useEffect(() => {
    return () => {
      pairGeos.forEach((g) => {
        g.soleGeo.dispose();
        g.upperGeo.dispose();
        g.liningGeo.dispose();
        g.toeCapGeo.dispose();
        g.heelTabGeo.dispose();
        g.stripeGeos.forEach((s) => s.dispose());
        g.laceGeos.forEach((l) => l.dispose());
      });
    };
  }, [pairGeos]);

  return (
    <group rotation={[0.24, 0.44, 0]} scale={0.96}>
      {pairGeos.map((shoe, idx) => {
        const footSide = idx === 0 ? -1 : 1;
        return (
          <group
            key={idx}
            position={[idx === 0 ? -0.02 : 0.022, -0.024, footSide * 0.092]}
            rotation={[0, idx === 0 ? 0.14 : Math.PI + 0.14, 0]}
          >
            {/* Honey-gum rubber outsole */}
            <mesh geometry={shoe.soleGeo} position={[0, -0.011, 0]} scale={[1.008, 0.46, 1.008]}>
              <meshStandardMaterial color="#8A4D12" roughness={0.78} />
            </mesh>
            {/* Vintage cream rubber cupsole */}
            <mesh geometry={shoe.soleGeo} position={[0, -0.002, 0]}>
              <meshStandardMaterial color="#DFD8CA" roughness={0.62} />
            </mesh>
            {/* Outward-wound tumbled cream leather anatomical sneaker upper */}
            <mesh geometry={shoe.upperGeo} position={[0, 0.017, 0]}>
              <meshPhysicalMaterial color="#ECE6DC" map={pbr.leatherDiff} normalMap={pbr.leatherNor} normalScale={_norSoft} roughnessMap={pbr.leatherRough} roughness={0.62} clearcoat={0.06} />
            </mesh>
            {/* Recessed dark breathable textile ankle collar lining inside real hollow cavity */}
            <mesh geometry={shoe.liningGeo} position={[0, 0.017, 0]}>
              <meshStandardMaterial color="#181C26" roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            {/* Conforming forest-teal suede T-toe wrap */}
            <mesh geometry={shoe.toeCapGeo} position={[0, 0.017, 0]}>
              <meshPhysicalMaterial color="#0A695E" map={pbr.suedeDiff} normalMap={pbr.suedeNor} normalScale={_norRich} roughness={0.92} sheen={0.48} sheenColor="#25A899" />
            </mesh>
            {/* Conforming ruby-crimson suede Achilles heel mustache */}
            <mesh geometry={shoe.heelTabGeo} position={[0, 0.017, 0]}>
              <meshPhysicalMaterial color="#A8142C" map={pbr.suedeDiff} normalMap={pbr.suedeNor} normalScale={_norRich} roughness={0.92} sheen={0.48} />
            </mesh>
            {/* Padded curved leather tongue peeking naturally above top lace */}
            <RoundedBox args={[0.044, 0.011, 0.042]} radius={0.005} smoothness={3} position={[-0.022, 0.094, 0.002 * footSide]} rotation={[0, 0, -0.62]}>
              <meshPhysicalMaterial color="#E5DEC9" map={pbr.leatherDiff} normalMap={pbr.leatherNor} roughness={0.64} />
            </RoundedBox>
            {/* 3 conforming heritage suede side stripes on both flanks */}
            {shoe.stripeGeos.map((sg, sIdx) => (
              <mesh key={sIdx} geometry={sg} position={[0, 0.017, 0]}>
                <meshPhysicalMaterial color="#0A695E" map={pbr.suedeDiff} normalMap={pbr.suedeNor} roughness={0.92} />
              </mesh>
            ))}
            {/* Gently arched woven flat cotton criss-cross laces */}
            {shoe.laceGeos.map((lg, lIdx) => (
              <mesh key={lIdx} geometry={lg} position={[0, 0.017, 0]}>
                <meshStandardMaterial color="#F8F7F4" roughness={0.88} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

/** 20. Contoured Birkenstock-Style Two-Strap Sandals (True Granular Natural Cork, Rounded Heel, Width-Matched Flat Nubuck Straps & Rectangular Brass Pin Buckles!) */
function SandalsMesh({ art, pbr }: ItemRenderProps) {
  const pairGeos = useMemo(() => {
    const buildSandal = (side: -1 | 1) => {
      const makeFootShape = (scale = 1) => {
        const fb = new THREE.Shape();
        fb.moveTo(-0.156 * scale, -0.041 * scale * side);
        fb.bezierCurveTo(-0.184 * scale, -0.032 * scale * side, -0.184 * scale, 0.034 * scale * side, -0.156 * scale, 0.043 * scale * side);
        fb.quadraticCurveTo(-0.04 * scale, 0.052 * scale * side, 0.04 * scale, 0.062 * scale * side);
        fb.quadraticCurveTo(0.155 * scale, 0.065 * scale * side, 0.178 * scale, 0.008 * scale * side);
        fb.quadraticCurveTo(0.18 * scale, -0.038 * scale * side, 0.128 * scale, -0.052 * scale * side);
        fb.quadraticCurveTo(0.02 * scale, -0.054 * scale * side, -0.05 * scale, -0.039 * scale * side);
        fb.closePath();
        return fb;
      };

      const footbedGeo = new THREE.ExtrudeGeometry(makeFootShape(1), {
        depth: 0.017,
        bevelEnabled: true,
        bevelThickness: 0.0032,
        bevelSize: 0.0028,
        bevelSegments: 3,
        curveSegments: 24,
      });
      footbedGeo.rotateX(-Math.PI / 2);
      scaleGeoUVs(footbedGeo, 5.5, 5.5);

      const rimShape = makeFootShape(1.012);
      const innerHole = new THREE.Path(makeFootShape(0.88).getPoints(28));
      rimShape.holes.push(innerHole);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: 0.009,
        bevelEnabled: true,
        bevelThickness: 0.0024,
        bevelSize: 0.002,
        bevelSegments: 2,
        curveSegments: 24,
      });
      rimGeo.rotateX(-Math.PI / 2);
      scaleGeoUVs(rimGeo, 5.5, 5.5);

      // Flat 3mm arched oiled-nubuck strap ribbons matched to exact local footbed width (ZERO rim clipping!)
      const makeFlatStrap = (zMin: number, zMax: number, archH: number, widthX: number) => {
        const s = new THREE.Shape();
        const segs = 20;
        const thick = 0.0042;
        const span = zMax - zMin;
        const zMid = (zMin + zMax) * 0.5;
        // Outer arch profile
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const z = zMin + u * span;
          const y = Math.sin(u * Math.PI) * archH;
          if (i === 0) s.moveTo(z, y);
          else s.lineTo(z, y);
        }
        // Inner arch profile
        for (let i = segs; i >= 0; i--) {
          const u = i / segs;
          const z = zMin + u * span;
          const y = Math.sin(u * Math.PI) * Math.max(0.002, archH - thick);
          const inset = (z - zMid) * 0.94;
          s.lineTo(zMid + inset, y - thick * 0.45);
        }
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, {
          depth: widthX,
          bevelEnabled: true,
          bevelThickness: 0.0012,
          bevelSize: 0.001,
          bevelSegments: 2,
        });
        g.rotateY(-Math.PI / 2);
        g.translate(widthX * 0.5, 0, 0);
        return scaleGeoUVs(g, 5.0, 5.0);
      };

      const rearStrapGeo = makeFlatStrap(side > 0 ? -0.044 : -0.055, side > 0 ? 0.055 : 0.044, 0.04, 0.042);
      const frontStrapGeo = makeFlatStrap(side > 0 ? -0.05 : -0.062, side > 0 ? 0.062 : 0.05, 0.036, 0.04);

      return { footbedGeo, rimGeo, rearStrapGeo, frontStrapGeo, side };
    };

    return [buildSandal(-1), buildSandal(1)];
  }, []);

  useEffect(() => {
    return () => {
      pairGeos.forEach((g) => {
        g.footbedGeo.dispose();
        g.rimGeo.dispose();
        g.rearStrapGeo.dispose();
        g.frontStrapGeo.dispose();
      });
    };
  }, [pairGeos]);

  return (
    <group rotation={[0.16, 0.22, 0]} scale={0.96}>
      {pairGeos.map((sandal, idx) => (
        <group key={idx} position={[0, -0.01, sandal.side * 0.09]} rotation={[0, sandal.side * 0.05, 0]}>
          {/* Dark textured EVA tread outsole */}
          <mesh geometry={sandal.footbedGeo} position={[0, -0.01, 0]} scale={[1.005, 0.42, 1.005]}>
            <meshStandardMaterial color="#161820" roughness={0.88} />
          </mesh>
          {/* True granular speckled natural cork footbed */}
          <mesh geometry={sandal.footbedGeo} position={[0, 0, 0]}>
            <meshStandardMaterial map={art.corkMap} normalMap={art.corkNor} normalScale={_norRich} roughness={0.92} />
          </mesh>
          {/* Contoured raised natural cork lip */}
          <mesh geometry={sandal.rimGeo} position={[0, 0.016, 0]}>
            <meshStandardMaterial map={art.corkMap} normalMap={art.corkNor} normalScale={_norRich} roughness={0.92} />
          </mesh>
          {/* Soft dark-tan anatomical suede footbed liner */}
          <mesh geometry={sandal.footbedGeo} position={[0, 0.0166, 0]} scale={[0.88, 0.12, 0.88]}>
            <meshPhysicalMaterial color="#9E7348" map={pbr.suedeDiff} normalMap={pbr.suedeNor} roughness={0.95} sheen={0.28} />
          </mesh>
          {/* Twin flat oiled-nubuck straps + rectangular antique-bronze pin buckles on lateral flank! */}
          {[
            { geo: sandal.rearStrapGeo, x: -0.022, bz: sandal.side * 0.036 },
            { geo: sandal.frontStrapGeo, x: 0.062, bz: sandal.side * 0.042 },
          ].map((st, sIdx) => (
            <group key={sIdx} position={[st.x, 0.016, 0]}>
              <mesh geometry={st.geo}>
                <meshPhysicalMaterial color="#7C4A28" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughnessMap={pbr.brownLeatherRough} roughness={0.84} clearcoat={0} />
              </mesh>
              {/* Rectangular open-frame matte antique-brass pin buckle seated cleanly on outer slope */}
              <group position={[0, 0.027, st.bz]} rotation={[sandal.side * 0.72, 0, 0]}>
                <RoundedBox args={[0.028, 0.0032, 0.0034]} radius={0.0008} smoothness={1} position={[0, 0, -0.009]}>
                  <meshPhysicalMaterial color="#B8903D" metalness={0.9} roughness={0.34} envMapIntensity={1.7} />
                </RoundedBox>
                <RoundedBox args={[0.028, 0.0032, 0.0034]} radius={0.0008} smoothness={1} position={[0, 0, 0.009]}>
                  <meshPhysicalMaterial color="#B8903D" metalness={0.9} roughness={0.34} envMapIntensity={1.7} />
                </RoundedBox>
                <RoundedBox args={[0.0034, 0.0032, 0.021]} radius={0.0008} smoothness={1} position={[-0.013, 0, 0]}>
                  <meshPhysicalMaterial color="#B8903D" metalness={0.9} roughness={0.34} envMapIntensity={1.7} />
                </RoundedBox>
                <RoundedBox args={[0.0034, 0.0032, 0.021]} radius={0.0008} smoothness={1} position={[0.013, 0, 0]}>
                  <meshPhysicalMaterial color="#B8903D" metalness={0.9} roughness={0.34} envMapIntensity={1.7} />
                </RoundedBox>
                {/* Center buckle tongue pin */}
                <mesh position={[0, 0.0008, 0]}>
                  <boxGeometry args={[0.0024, 0.0024, 0.018]} />
                  <meshPhysicalMaterial color="#C89E48" metalness={0.9} roughness={0.32} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 21. Havana Tortoiseshell Sunglasses (Exact Aperture-Matched Optical Lenses = ZERO Air Gap! Sculpted Flat Tapered Acetate Temples!) */
function SunglassesMesh({ art }: ItemRenderProps) {
  const { frameGeo, leftLensGeo, rightLensGeo, leftTempleGeo, rightTempleGeo } = useMemo(() => {
    const f = new THREE.Shape();
    f.moveTo(-0.148, 0.044);
    f.quadraticCurveTo(-0.08, 0.052, -0.018, 0.036);
    f.quadraticCurveTo(0, 0.03, 0.018, 0.036);
    f.quadraticCurveTo(0.08, 0.052, 0.148, 0.044);
    f.quadraticCurveTo(0.156, 0.036, 0.144, -0.014);
    f.quadraticCurveTo(0.132, -0.048, 0.08, -0.048);
    f.quadraticCurveTo(0.032, -0.046, 0.019, 0.002);
    f.quadraticCurveTo(0, 0.014, -0.019, 0.002);
    f.quadraticCurveTo(-0.032, -0.046, -0.08, -0.048);
    f.quadraticCurveTo(-0.132, -0.048, -0.144, -0.014);
    f.quadraticCurveTo(-0.156, 0.036, -0.148, 0.044);
    f.closePath();

    // Shared exact aperture contour so frame hole and optical lens seat 100% flush with ZERO air gap!
    const makeLensOutline = (side: -1 | 1, expand: number) => {
      const cx = side * 0.08;
      const p = new THREE.Shape();
      p.moveTo(cx - (0.048 + expand), 0.028 + expand);
      p.quadraticCurveTo(cx, 0.034 + expand, cx + (0.048 + expand), 0.028 + expand);
      p.quadraticCurveTo(cx + (0.052 + expand), -(0.032 + expand), cx, -(0.036 + expand));
      p.quadraticCurveTo(cx - (0.052 + expand), -(0.032 + expand), cx - (0.048 + expand), 0.028 + expand);
      p.closePath();
      return p;
    };

    for (const side of [-1, 1] as const) {
      const holeShape = makeLensOutline(side, 0);
      const holePath = new THREE.Path(holeShape.getPoints(24));
      f.holes.push(holePath);
    }

    const fGeo = new THREE.ExtrudeGeometry(f, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0028,
      bevelSize: 0.0025,
      bevelSegments: 3,
      curveSegments: 22,
    });
    scaleGeoUVs(fGeo, 4.5, 4.5);

    // Slightly oversized (+0.0032) domed G-15 optical lenses seated inside the acetate groove!
    const makeDomedLens = (side: -1 | 1) => {
      const lGeo = new THREE.ShapeGeometry(makeLensOutline(side, 0.0032), 20);
      const pos = lGeo.attributes.position;
      const cx = side * 0.08;
      for (let i = 0; i < pos.count; i++) {
        const dx = (pos.getX(i) - cx) / 0.055;
        const dy = pos.getY(i) / 0.038;
        const domeZ = Math.max(0, 1 - dx * dx - dy * dy) * 0.004;
        pos.setZ(i, domeZ);
      }
      pos.needsUpdate = true;
      lGeo.computeVertexNormals();
      return lGeo;
    };

    // Sculpted flat-section tapered acetate ribbon temple (faithful to NVIDIA SimReady misc_eyeGlasses_a01!)
    const makeFlatTemple = (side: -1 | 1) => {
      const ts = new THREE.Shape();
      // Profile in YZ plane: horizontal z from hinge (+0.068) back to ear bend (-0.115) & curved ear-tip paddle (-0.152)
      ts.moveTo(0.068, 0.035);
      ts.lineTo(-0.02, 0.032);
      ts.lineTo(-0.102, 0.028);
      ts.quadraticCurveTo(-0.125, 0.025, -0.142, -0.004);
      ts.lineTo(-0.156, -0.034);
      ts.quadraticCurveTo(-0.158, -0.044, -0.148, -0.041);
      ts.lineTo(-0.132, -0.01);
      ts.quadraticCurveTo(-0.116, 0.016, -0.098, 0.018);
      ts.lineTo(-0.02, 0.022);
      ts.lineTo(0.068, 0.021);
      ts.closePath();

      const tGeo = new THREE.ExtrudeGeometry(ts, {
        depth: 0.0036,
        bevelEnabled: true,
        bevelThickness: 0.001,
        bevelSize: 0.0008,
        bevelSegments: 2,
        curveSegments: 16,
      });
      // Rotate -PI/2 around Y -> local +X (+0.068 hinge) maps to world +Z (+0.068) & ear tip (-0.156) sweeps BACKWARD (-0.156)!
      tGeo.rotateY(-Math.PI / 2);
      tGeo.translate(side * 0.143 + 0.0018, 0, 0);
      return scaleGeoUVs(tGeo, 4.5, 4.5);
    };

    return {
      frameGeo: fGeo,
      leftLensGeo: makeDomedLens(-1),
      rightLensGeo: makeDomedLens(1),
      leftTempleGeo: makeFlatTemple(-1),
      rightTempleGeo: makeFlatTemple(1),
    };
  }, []);

  useEffect(() => {
    return () => {
      frameGeo.dispose();
      leftLensGeo.dispose();
      rightLensGeo.dispose();
      leftTempleGeo.dispose();
      rightTempleGeo.dispose();
    };
  }, [frameGeo, leftLensGeo, rightLensGeo, leftTempleGeo, rightTempleGeo]);

  return (
    <group rotation={[0.24, -0.16, 0.04]}>
      <mesh geometry={frameGeo} position={[0, 0, 0.068]}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.08} clearcoat={0.95} clearcoatRoughness={0.05} envMapIntensity={1.85} />
      </mesh>
      {/* Aperture-exact G-15 dark-green polarized optical glass lenses (ZERO white corner air gaps!) */}
      <mesh geometry={leftLensGeo} position={[0, 0, 0.0725]}>
        <meshPhysicalMaterial color="#0D2824" roughness={0.02} metalness={0.12} clearcoat={1} clearcoatRoughness={0.01} transparent opacity={0.92} envMapIntensity={2.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightLensGeo} position={[0, 0, 0.0725]}>
        <meshPhysicalMaterial color="#0D2824" roughness={0.02} metalness={0.12} clearcoat={1} clearcoatRoughness={0.01} transparent opacity={0.92} envMapIntensity={2.3} side={THREE.DoubleSide} />
      </mesh>
      {/* Signature twin gold brow rivets & cleanly seated silver 5-barrel inner hinge barrels */}
      {[-1, 1].map((side, idx) => (
        <group key={idx}>
          <mesh position={[side * 0.132, 0.03, 0.08]}>
            <boxGeometry args={[0.011, 0.003, 0.0018]} />
            <meshPhysicalMaterial color="#EBC14E" metalness={0.96} roughness={0.16} envMapIntensity={2.0} />
          </mesh>
          <mesh position={[side * 0.137, 0.028, 0.065]}>
            <cylinderGeometry args={[0.0034, 0.0034, 0.011, 12]} />
            <meshPhysicalMaterial color="#DCE3EE" metalness={0.96} roughness={0.16} envMapIntensity={2.0} />
          </mesh>
        </group>
      ))}
      {/* Sculpted flat-section tapered Havana tortoiseshell acetate ribbon temples */}
      <mesh geometry={leftTempleGeo}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.08} clearcoat={0.95} clearcoatRoughness={0.05} envMapIntensity={1.85} />
      </mesh>
      <mesh geometry={rightTempleGeo}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.08} clearcoat={0.95} clearcoatRoughness={0.05} envMapIntensity={1.85} />
      </mesh>
    </group>
  );
}

/** 22. Mechanical Swiss Chronometer Watch (PHYSICAL SPRING-BAR STRAP CONNECTION — ZERO Detached Lug Gap! Tapered Curved Lugs & Real 3D Metallic Hands!) */
function WatchMesh({ art, pbr }: ItemRenderProps) {
  const { strapGeo, lugGeo } = useMemo(() => {
    // Realistic oval calfskin leather wrist loop whose upper ends rise directly to wrap BOTH spring bars at z = ±0.063, y = -0.005!
    const s = new THREE.Shape();
    const segs = 40;
    const rxOut = 0.072; // Along Z (matches spring bars at ±0.063 + strap wrap!)
    const ryOut = 0.094; // Along Y (centered at y = -0.092 -> top edge at y = +0.002!)
    const thick = 0.0082;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const px = Math.cos(a) * rxOut;
      const py = Math.sin(a) * ryOut;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    const hole = new THREE.Path();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const px = Math.cos(a) * (rxOut - thick);
      const py = Math.sin(a) * (ryOut - thick);
      if (i === 0) hole.moveTo(px, py);
      else hole.lineTo(px, py);
    }
    s.holes.push(hole);

    const stGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.0018,
      bevelSegments: 2,
      curveSegments: 28,
    });
    stGeo.rotateY(Math.PI / 2);
    stGeo.translate(-0.022, -0.094, 0);
    scaleGeoUVs(stGeo, 5.2, 5.2);

    // Sleek tapered downward-curving stainless lug profile
    const ls = new THREE.Shape();
    ls.moveTo(0, 0.008);
    ls.lineTo(0.026, 0.002);
    ls.quadraticCurveTo(0.032, -0.001, 0.031, -0.008);
    ls.lineTo(0.024, -0.012);
    ls.lineTo(0, -0.009);
    ls.closePath();
    const lGeo = new THREE.ExtrudeGeometry(ls, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2 });
    lGeo.rotateY(Math.PI / 2);
    lGeo.translate(-0.005, 0, 0);

    return { strapGeo: stGeo, lugGeo: lGeo };
  }, []);

  useEffect(() => {
    return () => {
      strapGeo.dispose();
      lugGeo.dispose();
    };
  }, [strapGeo, lugGeo]);

  return (
    <group rotation={[0.76, 0.22, -0.06]}>
      {/* Continuous stitched dark-espresso calfskin strap physically seated onto both spring bars! */}
      <mesh geometry={strapGeo}>
        <meshPhysicalMaterial color="#6D3F1E" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughnessMap={pbr.brownLeatherRough} roughness={0.72} clearcoat={0.05} />
      </mesh>
      {/* Brushed stainless tang buckle + stitched leather keeper loop at bottom */}
      <RoundedBox args={[0.052, 0.007, 0.018]} radius={0.0018} smoothness={2} position={[0, -0.189, 0]}>
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.16} envMapIntensity={2.05} />
      </RoundedBox>
      <RoundedBox args={[0.05, 0.012, 0.014]} radius={0.002} smoothness={2} position={[0, -0.183, 0.024]} rotation={[0.35, 0, 0]}>
        <meshPhysicalMaterial color="#5E3518" map={pbr.brownLeatherDiff} roughness={0.76} />
      </RoundedBox>
      {/* Twin horizontal stainless spring bars physically connecting lug pairs through the strap ends! */}
      {[-0.064, 0.064].map((sz, i) => (
        <mesh key={i} position={[0, -0.006, sz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0032, 0.0032, 0.054, 12]} />
          <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.16} />
        </mesh>
      ))}
      {/* Four sleek tapered downward-curving stainless lugs flowing seamlessly from the round case */}
      {[-0.027, 0.027].map((lx) =>
        [-1, 1].map((zDir) => (
          <mesh key={`${lx}-${zDir}`} geometry={lugGeo} position={[lx, 0, zDir * 0.044]} rotation={[0, zDir > 0 ? Math.PI : 0, 0]}>
            <meshPhysicalMaterial color="#DCE2EC" roughnessMap={pbr.polyMicroRough} metalness={0.96} roughness={0.18} envMapIntensity={2.1} />
          </mesh>
        )),
      )}
      {/* Brushed stainless 40mm chronometer case + polished chamfered bezel */}
      <mesh>
        <cylinderGeometry args={[0.06, 0.057, 0.021, 40]} />
        <meshPhysicalMaterial color="#DCE2EC" roughnessMap={pbr.polyMicroRough} metalness={0.96} roughness={0.18} envMapIntensity={2.1} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.055, 0.0052, 14, 40]} />
        <meshPhysicalMaterial color="#F1F5F9" metalness={0.99} roughness={0.07} envMapIntensity={2.35} />
      </mesh>
      {/* 1024x1024 crisp navy sunburst dial (NO flat painted hands!) */}
      <mesh position={[0, 0.0128, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.0515, 40]} />
        <meshPhysicalMaterial map={art.watchDialMap} roughness={0.14} metalness={0.24} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* REAL 3D METALLIC WATCH HANDS (10:10 iconic horology pose + sweeping crimson second hand!) */}
      <group position={[0, 0.0144, 0]}>
        {/* Rhodium Baton Hour Hand (~10 o'clock) */}
        <group rotation={[0, (55 * Math.PI) / 180, 0]}>
          <mesh position={[0, 0, -0.013]}>
            <boxGeometry args={[0.0034, 0.001, 0.032]} />
            <meshPhysicalMaterial color="#F8FAFC" metalness={0.98} roughness={0.1} envMapIntensity={2.2} />
          </mesh>
        </group>
        {/* Rhodium Baton Minute Hand (~2 o'clock) */}
        <group position={[0, 0.0012, 0]} rotation={[0, (-58 * Math.PI) / 180, 0]}>
          <mesh position={[0, 0, -0.019]}>
            <boxGeometry args={[0.0024, 0.0009, 0.044]} />
            <meshPhysicalMaterial color="#F8FAFC" metalness={0.98} roughness={0.1} envMapIntensity={2.2} />
          </mesh>
        </group>
        {/* Ultra-slim sweeping crimson second hand */}
        <group position={[0, 0.0022, 0]} rotation={[0, (-152 * Math.PI) / 180, 0]}>
          <mesh position={[0, 0, -0.016]}>
            <boxGeometry args={[0.0011, 0.0007, 0.048]} />
            <meshPhysicalMaterial color="#E11D48" metalness={0.3} roughness={0.25} />
          </mesh>
        </group>
        {/* Polished center pinion cap */}
        <mesh position={[0, 0.0026, 0]}>
          <cylinderGeometry args={[0.0032, 0.0032, 0.0018, 16]} />
          <meshPhysicalMaterial color="#F8FAFC" metalness={0.98} roughness={0.08} />
        </mesh>
      </group>
      {/* Subtle domed anti-reflective sapphire crystal */}
      <mesh position={[0, 0.0085, 0]} scale={[1, 0.21, 1]}>
        <sphereGeometry args={[0.052, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
        <meshPhysicalMaterial color="#FFFFFF" transparent opacity={0.16} roughness={0.01} metalness={0.04} clearcoat={1} clearcoatRoughness={0.01} envMapIntensity={2.8} />
      </mesh>
      {/* Knurled fluted stainless winding crown */}
      <mesh position={[0.065, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0088, 0.0088, 0.011, 22]} />
        <meshPhysicalMaterial color="#E6EBF4" normalMap={art.knurlNor} normalScale={_norKnurl} metalness={0.97} roughness={0.16} envMapIntensity={2.1} />
      </mesh>
    </group>
  );
}

/** 23. Compact Folding Travel Umbrella (Subtle 8-Rib Pleated Matte Pongee Canopy — ZERO Glossy Plastic Glare! Stitched Snap-Tab & Matte Walnut Handle!) */
function UmbrellaMesh({ pbr }: ItemRenderProps) {
  const { sleeveGeo, lanyardGeo } = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.002, 0.205),
      new THREE.Vector2(0.014, 0.202),
      new THREE.Vector2(0.024, 0.188),
      new THREE.Vector2(0.027, 0.12),
      new THREE.Vector2(0.031, -0.02),
      new THREE.Vector2(0.028, -0.088),
      new THREE.Vector2(0.018, -0.095),
    ];
    const g = new THREE.LatheGeometry(pts, 48);
    // Modulate 8 authentic subtle umbrella rib pleats fading smoothly at top & bottom!
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.012 && y < 0.19 && y > -0.085) {
        const theta = Math.atan2(z, x);
        const yFade = Math.sin(THREE.MathUtils.clamp((y + 0.085) / 0.275, 0, 1) * Math.PI);
        const pleat = 1 + 0.036 * Math.cos(theta * 8) * yFade;
        pos.setX(i, x * pleat);
        pos.setZ(i, z * pleat);
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();

    const lPts = [
      new THREE.Vector3(0, -0.192, 0),
      new THREE.Vector3(0.021, -0.228, 0.008),
      new THREE.Vector3(0.012, -0.254, -0.004),
      new THREE.Vector3(-0.013, -0.25, -0.006),
      new THREE.Vector3(-0.017, -0.222, 0.004),
      new THREE.Vector3(0, -0.192, 0),
    ];
    return {
      sleeveGeo: g,
      lanyardGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lPts), 28, 0.003, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      sleeveGeo.dispose();
      lanyardGeo.dispose();
    };
  }, [sleeveGeo, lanyardGeo]);

  return (
    <group rotation={[0.14, 0.22, Math.PI / 2 - 0.14]}>
      {/* Matte 8-rib pleated midnight-navy waterproof pongee canopy (ZERO plastic lacquer glare!) */}
      <mesh geometry={sleeveGeo}>
        <meshPhysicalMaterial color="#182F5E" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.82} clearcoat={0.02} sheen={0.28} sheenColor="#456DB5" />
      </mesh>
      <mesh position={[0, 0.206, 0]}>
        <cylinderGeometry args={[0.008, 0.01, 0.006, 16]} />
        <meshPhysicalMaterial color="#2D3340" metalness={0.86} roughness={0.28} envMapIntensity={1.7} />
      </mesh>
      {/* Wrapped burnished cognac leather tie strap + overlapping tab & brushed brass snap stud! */}
      <mesh position={[0, -0.005, 0]}>
        <cylinderGeometry args={[0.0322, 0.0322, 0.024, 32]} />
        <meshPhysicalMaterial color="#8E582B" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.74} clearcoat={0.04} />
      </mesh>
      <RoundedBox args={[0.012, 0.022, 0.006]} radius={0.002} smoothness={2} position={[0.012, -0.005, 0.032]} rotation={[0, 0.35, 0]}>
        <meshPhysicalMaterial color="#9A6132" map={pbr.brownLeatherDiff} roughness={0.74} />
      </RoundedBox>
      <mesh position={[0.014, -0.005, 0.0355]} rotation={[Math.PI / 2, 0, -0.35]}>
        <cylinderGeometry args={[0.0045, 0.0045, 0.0025, 14]} />
        <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} />
      </mesh>
      {/* Brushed stainless shaft collar */}
      <mesh position={[0, -0.098, 0]}>
        <cylinderGeometry args={[0.017, 0.016, 0.022, 18]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} envMapIntensity={1.95} />
      </mesh>
      {/* Contoured matte-walnut / soft-touch handle with rounded base cap & recessed auto-open button */}
      <mesh position={[0, -0.148, 0]}>
        <cylinderGeometry args={[0.0185, 0.02, 0.082, 24]} />
        <meshPhysicalMaterial color="#462412" normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.58} clearcoat={0.08} />
      </mesh>
      <mesh position={[0, -0.189, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.02, 20, 12]} />
        <meshPhysicalMaterial color="#3B1E0E" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.128, 0.019]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0072, 0.0072, 0.003, 16]} />
        <meshStandardMaterial color="#181A22" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.128, 0.0204]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0052, 0.0052, 0.0035, 14]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </mesh>
      {/* Metal lanyard eyelet ring at base */}
      <mesh position={[0, -0.194, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.004, 12]} />
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.94} roughness={0.22} />
      </mesh>
      <mesh geometry={lanyardGeo}>
        <meshStandardMaterial color="#181A22" roughness={0.88} />
      </mesh>
    </group>
  );
}

/** 24. Structured Trapezoid Full-Grain Saddle-Leather Dopp Kit (3.2x Fine Grain UVs, Matte-Satin Leather, YKK Brass Zipper Teeth, Welted Piping & Visible Flat Side Grab Loop!) */
function DoppKitMesh({ art, pbr }: ItemRenderProps) {
  const { doppGeo, pipingGeo, grabHandleGeo } = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.092, -0.064);
    s.lineTo(0.092, -0.064);
    s.quadraticCurveTo(0.104, -0.062, 0.098, -0.04);
    s.lineTo(0.066, 0.056);
    s.quadraticCurveTo(0.06, 0.068, 0.044, 0.068);
    s.lineTo(-0.044, 0.068);
    s.quadraticCurveTo(-0.06, 0.068, -0.066, 0.056);
    s.lineTo(-0.098, -0.04);
    s.quadraticCurveTo(-0.104, -0.062, -0.092, -0.064);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.305,
      bevelEnabled: true,
      bevelThickness: 0.013,
      bevelSize: 0.011,
      bevelSegments: 4,
      curveSegments: 16,
    });
    g.rotateY(Math.PI / 2);
    g.translate(-0.1525, 0, 0);
    scaleGeoUVs(g, 3.4, 3.4);

    // Welted leather piping bead tracing the trapezoidal end gussets
    const pPts = s.getPoints(36).map((p) => new THREE.Vector3(0, p.y * 1.12, p.x * 1.09));
    pPts.push(pPts[0].clone());
    const pGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pPts, true), 48, 0.0036, 8, true);

    // Flat stitched leather grab strap loop mounted cleanly on the visible +X end!
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.162, 0.008, -0.038),
      new THREE.Vector3(0.184, 0.008, -0.022),
      new THREE.Vector3(0.188, 0.008, 0),
      new THREE.Vector3(0.184, 0.008, 0.022),
      new THREE.Vector3(0.162, 0.008, 0.038),
    ]);
    const hGeo = new THREE.TubeGeometry(hCurve, 20, 0.0052, 8, false);
    hGeo.scale(1, 0.55, 1);

    return { doppGeo: g, pipingGeo: pGeo, grabHandleGeo: hGeo };
  }, []);

  useEffect(() => {
    return () => {
      doppGeo.dispose();
      pipingGeo.dispose();
      grabHandleGeo.dispose();
    };
  }, [doppGeo, pipingGeo, grabHandleGeo]);

  return (
    <group rotation={[0.1, -0.14, 0]}>
      {/* Fine-grain matte-satin full-grain saddle leather body (ZERO wet chocolate glaze!) */}
      <mesh geometry={doppGeo}>
        <meshPhysicalMaterial color="#8E542B" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughnessMap={pbr.brownLeatherRough} roughness={0.68} clearcoat={0.05} envMapIntensity={1.1} />
      </mesh>
      {/* Welted leather piping frames along both trapezoidal gusset ends */}
      {[-0.152, 0.152].map((px, i) => (
        <mesh key={i} geometry={pipingGeo} position={[px, 0, 0]}>
          <meshPhysicalMaterial color="#6D3D1C" normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.72} />
        </mesh>
      ))}
      {/* Crisp interlocking YKK brass zipper teeth & dark herringbone zipper tape */}
      <RoundedBox args={[0.296, 0.009, 0.026]} radius={0.003} smoothness={2} position={[0, 0.08, 0]}>
        <meshStandardMaterial map={art.brassZipperMap} roughness={0.48} metalness={0.42} />
      </RoundedBox>
      {/* Brass YKK slider body + draped leather zipper pull tab resting against sloped +X end! */}
      <RoundedBox args={[0.022, 0.01, 0.015]} radius={0.0028} smoothness={2} position={[0.132, 0.088, 0]}>
        <meshPhysicalMaterial color="#E5BE52" metalness={0.95} roughness={0.2} envMapIntensity={2.0} />
      </RoundedBox>
      <RoundedBox args={[0.04, 0.0055, 0.013]} radius={0.002} smoothness={2} position={[0.158, 0.072, 0]} rotation={[0, 0, -0.78]}>
        <meshPhysicalMaterial color="#7C4722" map={pbr.brownLeatherDiff} roughness={0.72} />
      </RoundedBox>
      {/* Flat stitched leather side grab handle + twin brass anchor rivets on visible +X end */}
      <mesh geometry={grabHandleGeo}>
        <meshPhysicalMaterial color="#7C4722" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.72} />
      </mesh>
      {[-0.036, 0.036].map((rz, i) => (
        <mesh key={i} position={[0.165, 0.008, rz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.004, 0.004, 0.003, 12]} />
          <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

/** 25. Minimalist Skincare Sunscreen Squeeze Tube (Vertical Heat-Seal Crimp Serrations, Semi-Matte PE & Hairline Flip-Top Cap Seam!) */
function SunscreenMesh({ art }: ItemRenderProps) {
  const tubeGeo = useMemo(() => createSqueezeTubeGeometry(), []);
  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  return (
    <group rotation={[0.18, -0.18, 0.08]} position={[0, 0.015, 0]}>
      <mesh geometry={tubeGeo}>
        <meshPhysicalMaterial map={art.sunscreenLabelMap} roughness={0.4} clearcoat={0.18} clearcoatRoughness={0.28} envMapIntensity={1.2} />
      </mesh>
      {/* Flush serrated vertical heat-seal crimp tail bar */}
      <RoundedBox args={[0.156, 0.013, 0.0088]} radius={0.0018} smoothness={2} position={[0, 0.1245, 0]}>
        <meshPhysicalMaterial color="#F4F0E8" normalMap={art.crimpNormalMap} normalScale={_norCrimp} roughness={0.44} clearcoat={0.14} />
      </RoundedBox>
      {/* Flip-top PE dispenser cap + crisp dark hairline lid parting groove + thumb-lift scoop */}
      <mesh position={[0, -0.146, 0]}>
        <cylinderGeometry args={[0.032, 0.033, 0.046, 28]} />
        <meshPhysicalMaterial color="#F8F7F4" roughness={0.24} clearcoat={0.55} clearcoatRoughness={0.14} envMapIntensity={1.35} />
      </mesh>
      <mesh position={[0, -0.152, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0326, 0.001, 8, 28]} />
        <meshStandardMaterial color="#B8B8C0" roughness={0.6} />
      </mesh>
      <RoundedBox args={[0.022, 0.007, 0.005]} radius={0.002} smoothness={2} position={[0, -0.161, 0.0315]}>
        <meshStandardMaterial color="#CFCFD6" roughness={0.48} />
      </RoundedBox>
    </group>
  );
}

/** 26. Insulated Stainless Water Flask (NVIDIA-SimReady Tactile Matte Powder-Coat Finish, Flush Base Ring, Knurled Cap & Wide Flex-Strap with Steel Pivot Pins!) */
function WaterBottleMesh({ art, pbr, seed }: ItemRenderProps) {
  const { bodyGeo, neckGeo, flexStrapGeo } = useMemo(() => {
    const bPts = [
      new THREE.Vector2(0.002, -0.165),
      new THREE.Vector2(0.048, -0.165),
      new THREE.Vector2(0.055, -0.156),
      new THREE.Vector2(0.056, -0.146),
      new THREE.Vector2(0.056, 0.088),
      new THREE.Vector2(0.051, 0.114),
      new THREE.Vector2(0.038, 0.138),
      new THREE.Vector2(0.035, 0.145),
    ];
    const nPts = [
      new THREE.Vector2(0.035, 0.144),
      new THREE.Vector2(0.035, 0.164),
      new THREE.Vector2(0.033, 0.168),
    ];

    // Wide flat ergonomic Hydro Flask Flex-Strap carry handle anchored at the twin side pivot pins!
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.039, 0.188, 0),
      new THREE.Vector3(-0.042, 0.214, 0.008),
      new THREE.Vector3(0, 0.236, 0.014),
      new THREE.Vector3(0.042, 0.214, 0.008),
      new THREE.Vector3(0.039, 0.188, 0),
    ]);
    const fGeo = new THREE.TubeGeometry(fCurve, 28, 0.0052, 8, false);
    fGeo.scale(1, 1, 1.55);

    return {
      bodyGeo: new THREE.LatheGeometry(bPts, 36),
      neckGeo: new THREE.LatheGeometry(nPts, 28),
      flexStrapGeo: fGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      neckGeo.dispose();
      flexStrapGeo.dispose();
    };
  }, [bodyGeo, neckGeo, flexStrapGeo]);

  const colors = ['#0D4E7A', '#0A5E46', '#9E1A2E', '#242E3D'];
  const bodyColor = colors[seed % colors.length];

  return (
    <group rotation={[0.14, 0.24, Math.PI / 2 - 0.16]}>
      {/* Tactile matte powder-coated finish matching NVIDIA SimReady dishware_thermos_a01! */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial color={bodyColor} roughnessMap={pbr.polyMicroRough} roughness={0.68} metalness={0.06} clearcoat={0.04} envMapIntensity={1.0} />
      </mesh>
      {/* Flush tapered brushed stainless base trim */}
      <mesh position={[0, -0.161, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0525, 0.0028, 10, 32]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.94} roughness={0.22} envMapIntensity={1.9} />
      </mesh>
      {/* Brushed stainless insulated neck collar */}
      <mesh geometry={neckGeo}>
        <meshPhysicalMaterial color="#E2E7F0" roughnessMap={pbr.polyMicroRough} metalness={0.96} roughness={0.18} envMapIntensity={2.05} />
      </mesh>
      {/* Knurled grip matte-black insulated screw cap + chamfered lip */}
      <mesh position={[0, 0.186, 0]}>
        <cylinderGeometry args={[0.0365, 0.037, 0.036, 32]} />
        <meshPhysicalMaterial color="#161920" normalMap={art.knurlNor} normalScale={_norSoft} roughness={0.56} clearcoat={0.06} />
      </mesh>
      <mesh position={[0, 0.204, 0]}>
        <cylinderGeometry args={[0.034, 0.0365, 0.005, 32]} />
        <meshPhysicalMaterial color="#1C2029" roughness={0.52} />
      </mesh>
      {/* Twin brushed-steel pivot bosses anchoring the wide flat Flex-Strap handle! */}
      {[-0.0375, 0.0375].map((px, i) => (
        <mesh key={i} position={[px, 0.188, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0062, 0.0062, 0.005, 16]} />
          <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
        </mesh>
      ))}
      <mesh geometry={flexStrapGeo}>
        <meshStandardMaterial color="#1E222B" roughness={0.62} />
      </mesh>
    </group>
  );
}

/** 27. Hardcover Linen Moleskine Journal (100% SEALED SPINE GAP! Normalized NVIDIA-Grade Layered Page Striations & Flat V-Notched Silk Ribbon!) */
function JournalMesh({ art, pbr }: ItemRenderProps) {
  const { coverGeo, pagesGeo, ribbonGeo } = useMemo(() => {
    // Thin flat silk bookmark ribbon draped softly out the bottom fore-edge with crisp V-notched swallowtail!
    const rs = new THREE.Shape();
    rs.moveTo(-0.0042, 0);
    rs.lineTo(0.0042, 0);
    rs.lineTo(0.0048, -0.058);
    rs.lineTo(0, -0.048); // Swallowtail V-notch!
    rs.lineTo(-0.0048, -0.058);
    rs.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rs, { depth: 0.001, bevelEnabled: false });
    rGeo.rotateX(-Math.PI / 2);

    return {
      coverGeo: createRoundedBookCoverGeometry(0.22, 0.332, 0.004, 0.012, 0.0007),
      // Width 0.214 shifted to x=-0.001 -> left edge reaches x=-0.108 tucked tightly into the curved spine (ZERO hollow white gap!)
      pagesGeo: createBookPagesGeometry(0.214, 0.32, 0.021, 0.009, 3.2),
      ribbonGeo: rGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      coverGeo.dispose();
      pagesGeo.dispose();
      ribbonGeo.dispose();
    };
  }, [coverGeo, pagesGeo, ribbonGeo]);

  return (
    <group rotation={[0.12, -0.14, 0]}>
      {/* Sealed recessed cream page block with NVIDIA-SimReady horizontal paper-sheet striations */}
      <mesh geometry={pagesGeo} position={[-0.001, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} />
      </mesh>
      {/* Woven green/gold silk head & tail spine endbands closing top/bottom spine seams completely */}
      {[-0.16, 0.16].map((ez, i) => (
        <mesh key={i} position={[-0.104, 0, ez]}>
          <boxGeometry args={[0.014, 0.022, 0.005]} />
          <meshStandardMaterial color="#0A4A26" roughness={0.92} />
        </mesh>
      ))}
      <mesh geometry={coverGeo} position={[0, 0.0122, 0]}>
        <meshPhysicalMaterial color="#0C582E" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.89} sheen={0.18} />
      </mesh>
      <mesh geometry={coverGeo} position={[0, -0.0122, 0]}>
        <meshPhysicalMaterial color="#0C582E" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughnessMap={pbr.linenRough} roughness={0.89} sheen={0.18} />
      </mesh>
      {/* Crisp debossed vertical spine hinge groove (matching NVIDIA SimReady misc_notebook_a01!) */}
      <mesh position={[-0.092, 0.0147, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.0048, 0.328]} />
        <meshStandardMaterial color="#05361B" roughness={0.95} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh position={[-0.11, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0148, 0.0148, 0.33, 18, 1, false, Math.PI, Math.PI]} />
        <meshPhysicalMaterial color="#084523" normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.89} />
      </mesh>
      {/* Snug black woven elastic closure strap */}
      <RoundedBox args={[0.014, 0.0294, 0.336]} radius={0.0018} smoothness={2} position={[0.072, 0, 0]}>
        <meshStandardMaterial color="#14161E" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.88} />
      </RoundedBox>
      {/* Flat draped gold satin bookmark ribbon with swallowtail V-cut */}
      <mesh geometry={ribbonGeo} position={[-0.012, -0.004, 0.158]} rotation={[0.14, 0.16, 0]}>
        <meshPhysicalMaterial color="#D9A320" roughness={0.38} metalness={0.25} sheen={0.55} />
      </mesh>
    </group>
  );
}

/** 28. Molded EVA Zippered First-Aid Travel Kit (NVIDIA SimReady `safety_firstAidKit_case_soft_a01` Match! Matte Terracotta EVA, Transparent Print Decal & 5-Slot Rubber Handle!) */
function MedsCaseMesh({ art, pbr }: ItemRenderProps) {
  const gripHandleGeo = useMemo(() => {
    // Faithful NVIDIA SimReady ergonomic rubber carry handle bar with 5 recessed oval grip holes!
    const hs = new THREE.Shape();
    hs.moveTo(-0.056, -0.0085);
    hs.lineTo(0.056, -0.0085);
    hs.quadraticCurveTo(0.064, -0.0085, 0.064, 0);
    hs.quadraticCurveTo(0.064, 0.0085, 0.056, 0.0085);
    hs.lineTo(-0.056, 0.0085);
    hs.quadraticCurveTo(-0.064, 0.0085, -0.064, 0);
    hs.quadraticCurveTo(-0.064, -0.0085, -0.056, -0.0085);
    hs.closePath();

    for (let k = -2; k <= 2; k++) {
      const cx = k * 0.021;
      const hole = new THREE.Path();
      hole.absellipse(cx, 0, 0.0062, 0.0042, 0, Math.PI * 2, true, 0);
      hs.holes.push(hole);
    }

    const g = new THREE.ExtrudeGeometry(hs, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -0.0055);
    return g;
  }, []);

  useEffect(() => () => gripHandleGeo.dispose(), [gripHandleGeo]);

  return (
    <group rotation={[0.16, 0.18, 0]}>
      {/* Lower molded matte-satin terracotta-crimson EVA clamshell (fine EVA micro-stipple, ZERO wet coral clearcoat!) */}
      <RoundedBox args={[0.268, 0.034, 0.186]} radius={0.016} smoothness={4} position={[0, -0.022, 0]}>
        <meshPhysicalMaterial color="#B53B2A" roughnessMap={pbr.polyMicroRough} roughness={0.66} metalness={0.02} clearcoat={0.04} envMapIntensity={0.95} />
      </RoundedBox>
      {/* Recessed woven charcoal perimeter zipper track with real interlocking zipper teeth */}
      <RoundedBox args={[0.262, 0.014, 0.18]} radius={0.006} smoothness={3} position={[0, 0, 0]}>
        <meshStandardMaterial map={art.blackZipperMap} roughness={0.86} />
      </RoundedBox>
      {/* Twin sleek matte-black folded zipper pulls tucked neatly along right-front corner */}
      {[0.03, 0.056].map((pz, i) => (
        <RoundedBox key={i} args={[0.01, 0.0055, 0.016]} radius={0.0018} smoothness={2} position={[0.134, 0, pz]} rotation={[0, i === 0 ? -0.25 : 0.25, 0]}>
          <meshPhysicalMaterial color="#1E222B" metalness={0.65} roughness={0.38} />
        </RoundedBox>
      ))}
      {/* Upper molded matte-satin terracotta-crimson EVA clamshell */}
      <RoundedBox args={[0.268, 0.034, 0.186]} radius={0.016} smoothness={4} position={[0, 0.022, 0]}>
        <meshPhysicalMaterial color="#B53B2A" roughnessMap={pbr.polyMicroRough} roughness={0.66} metalness={0.02} clearcoat={0.04} envMapIntensity={0.95} />
      </RoundedBox>
      {/* TRANSPARENT off-white circle-cross + "FIRST AID KIT" print decal (ZERO rectangular plane border or sticker glare!) */}
      <mesh position={[0, 0.0394, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.215, 0.15]} />
        <meshStandardMaterial map={art.firstAidCoverMap} transparent roughness={0.72} metalness={0.02} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* NVIDIA-SimReady-faithful front carry handle: woven dark-grey webbing end straps + 5-slot ergonomic rubber grip! */}
      {[-0.072, 0.072].map((wx, i) => (
        <RoundedBox key={i} args={[0.022, 0.013, 0.018]} radius={0.0025} smoothness={2} position={[wx, 0, 0.097]} rotation={[0, i === 0 ? 0.28 : -0.28, 0]}>
          <meshStandardMaterial color="#272B34" normalMap={pbr.denimNor} normalScale={_norSoft} roughness={0.88} />
        </RoundedBox>
      ))}
      <mesh geometry={gripHandleGeo} position={[0, 0, 0.106]}>
        <meshPhysicalMaterial color="#14171E" roughness={0.7} clearcoat={0.04} />
      </mesh>
    </group>
  );
}

/** 29. Full-Grain Saddle-Leather Luggage Tag (REAL Punched Grommet Hole, Physically Threaded Strap Loop, Open Brass Roller Buckle & Recessed Window Frame!) */
function LeatherLuggageTagMesh({ art, pbr }: ItemRenderProps) {
  const { tagGeo, windowFrameGeo, strapGeo } = useMemo(() => {
    const makeTagOutline = () => {
      const s = new THREE.Shape();
      s.moveTo(-0.132, -0.044);
      s.lineTo(-0.088, -0.078);
      s.lineTo(0.118, -0.078);
      s.quadraticCurveTo(0.134, -0.078, 0.134, -0.062);
      s.lineTo(0.134, 0.062);
      s.quadraticCurveTo(0.134, 0.078, 0.118, 0.078);
      s.lineTo(-0.088, 0.078);
      s.lineTo(-0.132, 0.044);
      s.closePath();
      return s;
    };

    // Main leather tag body with REAL circular punched through-hole at (-0.096, 0)!
    const baseShape = makeTagOutline();
    const eyeletHole = new THREE.Path();
    eyeletHole.absarc(-0.096, 0, 0.0115, 0, Math.PI * 2, true);
    baseShape.holes.push(eyeletHole);

    const tGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.0072,
      bevelEnabled: true,
      bevelThickness: 0.0018,
      bevelSize: 0.0018,
      bevelSegments: 3,
      curveSegments: 16,
    });
    tGeo.rotateX(-Math.PI / 2);
    tGeo.translate(0, -0.0036, 0);
    scaleGeoUVs(tGeo, 3.8, 3.8);

    // Thin stitched top leather window-frame layer (with BOTH grommet hole AND rounded-rect ID window aperture!)
    const frameShape = makeTagOutline();
    const fEyelet = new THREE.Path();
    fEyelet.absarc(-0.096, 0, 0.0115, 0, Math.PI * 2, true);
    frameShape.holes.push(fEyelet);

    const win = new THREE.Path();
    const wx0 = -0.056;
    const wx1 = 0.112;
    const wy0 = -0.054;
    const wy1 = 0.054;
    const wr = 0.009;
    win.moveTo(wx0 + wr, wy0);
    win.lineTo(wx1 - wr, wy0);
    win.quadraticCurveTo(wx1, wy0, wx1, wy0 + wr);
    win.lineTo(wx1, wy1 - wr);
    win.quadraticCurveTo(wx1, wy1, wx1 - wr, wy1);
    win.lineTo(wx0 + wr, wy1);
    win.quadraticCurveTo(wx0, wy1, wx0, wy1 - wr);
    win.lineTo(wx0, wy0 + wr);
    win.quadraticCurveTo(wx0, wy0, wx0 + wr, wy0);
    frameShape.holes.push(win);

    const wfGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.0024,
      bevelEnabled: true,
      bevelThickness: 0.0008,
      bevelSize: 0.0008,
      bevelSegments: 2,
      curveSegments: 16,
    });
    wfGeo.rotateX(-Math.PI / 2);
    scaleGeoUVs(wfGeo, 3.8, 3.8);

    // Flat leather buckle strap threading PHYSICALLY THROUGH the punched brass grommet hole at x=-0.096!
    const sPts = [
      new THREE.Vector3(-0.096, 0.006, 0),
      new THREE.Vector3(-0.118, 0.011, 0),
      new THREE.Vector3(-0.168, 0.012, 0.012),
      new THREE.Vector3(-0.218, 0.002, 0.016),
      new THREE.Vector3(-0.226, -0.004, 0),
      new THREE.Vector3(-0.218, -0.008, -0.016),
      new THREE.Vector3(-0.168, -0.009, -0.012),
      new THREE.Vector3(-0.118, -0.009, 0),
      new THREE.Vector3(-0.096, -0.006, 0),
    ];
    const stGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts, true), 48, 0.0052, 8, true);
    stGeo.scale(1, 0.55, 1.35);

    return { tagGeo: tGeo, windowFrameGeo: wfGeo, strapGeo: stGeo };
  }, []);

  useEffect(() => {
    return () => {
      tagGeo.dispose();
      windowFrameGeo.dispose();
      strapGeo.dispose();
    };
  }, [tagGeo, windowFrameGeo, strapGeo]);

  return (
    <group rotation={[0.24, -0.14, 0.05]}>
      {/* Fine-grain matte-satin espresso saddle-leather base body with REAL punched grommet hole */}
      <mesh geometry={tagGeo}>
        <meshPhysicalMaterial color="#6D3F1E" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughnessMap={pbr.brownLeatherRough} roughness={0.68} clearcoat={0.05} />
      </mesh>
      {/* Recessed crisp high-contrast cream NAME / ADDRESS / PHONE card nestled inside window pocket */}
      <mesh position={[0.028, 0.0058, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.174, 0.114]} />
        <meshStandardMaterial map={art.luggageCardMap} roughness={0.82} />
      </mesh>
      {/* Subtle glossy clear acetate protective window cover over address card */}
      <mesh position={[0.028, 0.0066, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.17, 0.11]} />
        <meshPhysicalMaterial color="#FFFFFF" transparent opacity={0.14} roughness={0.04} clearcoat={1} envMapIntensity={2.0} />
      </mesh>
      {/* Raised stitched top leather window-frame bezel framing the recessed card cleanly! */}
      <mesh geometry={windowFrameGeo} position={[0, 0.0058, 0]}>
        <meshPhysicalMaterial color="#754421" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughnessMap={pbr.brownLeatherRough} roughness={0.68} clearcoat={0.05} />
      </mesh>
      {/* True 3D beveled brushed-brass grommet collar lining the punched through-hole */}
      <mesh position={[-0.096, 0.0085, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.013, 0.0034, 12, 24]} />
        <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} envMapIntensity={1.95} />
      </mesh>
      {/* Flat leather buckle strap threaded PHYSICALLY THROUGH the brass grommet hole! */}
      <mesh geometry={strapGeo}>
        <meshPhysicalMaterial color="#653A1B" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norSoft} roughness={0.7} clearcoat={0.04} />
      </mesh>
      {/* Genuine open rectangular brass roller buckle + center pin + leather keeper loop on the strap! */}
      <group position={[-0.168, 0.003, 0.016]} rotation={[0.22, 0.08, 0]}>
        <RoundedBox args={[0.022, 0.0034, 0.0034]} radius={0.0008} smoothness={1} position={[0, 0, -0.01]}>
          <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} envMapIntensity={1.95} />
        </RoundedBox>
        <RoundedBox args={[0.022, 0.0034, 0.0034]} radius={0.0008} smoothness={1} position={[0, 0, 0.01]}>
          <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} envMapIntensity={1.95} />
        </RoundedBox>
        <RoundedBox args={[0.0034, 0.0034, 0.023]} radius={0.0008} smoothness={1} position={[-0.01, 0, 0]}>
          <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} envMapIntensity={1.95} />
        </RoundedBox>
        <RoundedBox args={[0.0034, 0.0034, 0.023]} radius={0.0008} smoothness={1} position={[0.01, 0, 0]}>
          <meshPhysicalMaterial color="#DFB854" metalness={0.95} roughness={0.22} envMapIntensity={1.95} />
        </RoundedBox>
        {/* Buckle tongue pin */}
        <mesh position={[0, 0.001, 0]}>
          <boxGeometry args={[0.018, 0.0022, 0.0022]} />
          <meshPhysicalMaterial color="#E8C25E" metalness={0.95} roughness={0.2} />
        </mesh>
        {/* Stitched leather keeper loop right beside the brass buckle */}
        <RoundedBox args={[0.011, 0.012, 0.024]} radius={0.002} smoothness={2} position={[-0.022, -0.002, 0]}>
          <meshPhysicalMaterial color="#5E3518" map={pbr.brownLeatherDiff} roughness={0.74} />
        </RoundedBox>
      </group>
    </group>
  );
}
