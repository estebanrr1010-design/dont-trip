import * as THREE from 'three';

export interface ProceduralTextureSet {
  polycarbonateBump: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  twillFabricBump: THREE.CanvasTexture;
  twillFabricRoughness: THREE.CanvasTexture;
  meshDividerAlpha: THREE.CanvasTexture;
  ballisticNylonBump: THREE.CanvasTexture;
  leatherGrainBump: THREE.CanvasTexture;
}

let cachedTextures: ProceduralTextureSet | null = null;

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D context for procedural textures');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic fast PRNG for clean repeatable surface micro-grain */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates and caches seamless, 100%-offline procedural PBR textures
 * for satin polycarbonate, brushed anodized aluminum, twill fabric lining,
 * ballistic nylon webbing, and zippered mesh dividers.
 */
export function getProceduralTextures(): ProceduralTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Satin Polycarbonate micro-pebble grain
  const [polyCanvas, polyCtx] = makeCanvas(256);
  const polyImg = polyCtx.createImageData(256, 256);
  const rand1 = mulberry32(10101);
  for (let i = 0; i < polyImg.data.length; i += 4) {
    const v = Math.floor(118 + rand1() * 24);
    polyImg.data[i] = v;
    polyImg.data[i + 1] = v;
    polyImg.data[i + 2] = v;
    polyImg.data[i + 3] = 255;
  }
  polyCtx.putImageData(polyImg, 0, 0);
  const polycarbonateBump = finalizeTexture(polyCanvas, 8, 8);

  // 2. Fine Satin Anodized Aluminum micro-grain (isotropic soft sheen with ultra-subtle brushing,
  // avoiding harsh 1px UV aliasing/zebra bars across curved ExtrudeGeometry corner bevels)
  const [metalCanvas, metalCtx] = makeCanvas(256);
  const [metalRoughCanvas, metalRoughCtx] = makeCanvas(256);
  const metalImg = metalCtx.createImageData(256, 256);
  const metalRoughImg = metalRoughCtx.createImageData(256, 256);
  const rand2 = mulberry32(20202);

  for (let y = 0; y < 256; y++) {
    const rowDrift = (rand2() - 0.5) * 6;
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const micro = (rand2() - 0.5) * 14 + rowDrift;
      const bVal = Math.max(108, Math.min(148, Math.round(128 + micro)));
      metalImg.data[idx] = bVal;
      metalImg.data[idx + 1] = bVal;
      metalImg.data[idx + 2] = bVal;
      metalImg.data[idx + 3] = 255;

      const rVal = Math.max(66, Math.min(92, Math.round(78 + micro * 0.45)));
      metalRoughImg.data[idx] = rVal;
      metalRoughImg.data[idx + 1] = rVal;
      metalRoughImg.data[idx + 2] = rVal;
      metalRoughImg.data[idx + 3] = 255;
    }
  }
  metalCtx.putImageData(metalImg, 0, 0);
  metalRoughCtx.putImageData(metalRoughImg, 0, 0);
  const brushedMetalBump = finalizeTexture(metalCanvas, 6, 6);
  const brushedMetalRoughness = finalizeTexture(metalRoughCanvas, 6, 6);

  // 3. Woven Twill Interior Fabric Lining
  const [twillCanvas, twillCtx] = makeCanvas(256);
  const [twillRoughCanvas, twillRoughCtx] = makeCanvas(256);
  const twillImg = twillCtx.createImageData(256, 256);
  const twillRoughImg = twillRoughCtx.createImageData(256, 256);
  const rand3 = mulberry32(30303);

  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const diag = ((x + y) % 8) / 8;
      const weave = Math.sin(diag * Math.PI * 2) * 18 + Math.sin((x % 4) * Math.PI * 0.5) * 6;
      const grain = (rand3() - 0.5) * 10;
      const val = Math.max(0, Math.min(255, Math.round(128 + weave + grain)));
      twillImg.data[idx] = val;
      twillImg.data[idx + 1] = val;
      twillImg.data[idx + 2] = val;
      twillImg.data[idx + 3] = 255;

      const rVal = Math.max(185, Math.min(248, Math.round(218 - weave * 0.5 + grain)));
      twillRoughImg.data[idx] = rVal;
      twillRoughImg.data[idx + 1] = rVal;
      twillRoughImg.data[idx + 2] = rVal;
      twillRoughImg.data[idx + 3] = 255;
    }
  }
  twillCtx.putImageData(twillImg, 0, 0);
  twillRoughCtx.putImageData(twillRoughImg, 0, 0);
  const twillFabricBump = finalizeTexture(twillCanvas, 12, 10);
  const twillFabricRoughness = finalizeTexture(twillRoughCanvas, 12, 10);

  // 4. Fine Knitted Mesh Divider Alpha Map
  const [meshCanvas, meshCtx] = makeCanvas(128);
  meshCtx.fillStyle = '#EAEAEA';
  meshCtx.fillRect(0, 0, 128, 128);
  meshCtx.fillStyle = '#555555';
  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const offsetX = (y / step) % 2 === 0 ? 0 : step / 2;
      meshCtx.beginPath();
      meshCtx.arc((x + offsetX) % 128, y + step / 2, 4.2, 0, Math.PI * 2);
      meshCtx.fill();
    }
  }
  const meshDividerAlpha = finalizeTexture(meshCanvas, 14, 10);

  // 5. Ballistic Nylon Webbing (Zipper tape & compression straps)
  const [nylonCanvas, nylonCtx] = makeCanvas(128);
  const nylonImg = nylonCtx.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const idx = (y * 128 + x) * 4;
      const rib = Math.sin((y % 6) * (Math.PI / 3)) * 22 + Math.cos((x % 4) * (Math.PI / 2)) * 8;
      const v = Math.max(0, Math.min(255, Math.round(128 + rib)));
      nylonImg.data[idx] = v;
      nylonImg.data[idx + 1] = v;
      nylonImg.data[idx + 2] = v;
      nylonImg.data[idx + 3] = 255;
    }
  }
  nylonCtx.putImageData(nylonImg, 0, 0);
  const ballisticNylonBump = finalizeTexture(nylonCanvas, 16, 4);

  // 6. Soft Fine Leather / Matte Tag Grain (for Passport, Dopp Kit, Ceramic items)
  const [leatherCanvas, leatherCtx] = makeCanvas(128);
  const leatherImg = leatherCtx.createImageData(128, 128);
  const rand4 = mulberry32(40404);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const idx = (y * 128 + x) * 4;
      const cell = Math.sin(x * 0.45) * Math.cos(y * 0.45) * 14 + (rand4() - 0.5) * 18;
      const v = Math.max(0, Math.min(255, Math.round(128 + cell)));
      leatherImg.data[idx] = v;
      leatherImg.data[idx + 1] = v;
      leatherImg.data[idx + 2] = v;
      leatherImg.data[idx + 3] = 255;
    }
  }
  leatherCtx.putImageData(leatherImg, 0, 0);
  const leatherGrainBump = finalizeTexture(leatherCanvas, 4, 4);

  cachedTextures = {
    polycarbonateBump,
    brushedMetalBump,
    brushedMetalRoughness,
    twillFabricBump,
    twillFabricRoughness,
    meshDividerAlpha,
    ballisticNylonBump,
    leatherGrainBump,
  };

  return cachedTextures;
}
