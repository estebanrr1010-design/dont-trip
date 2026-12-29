import * as THREE from 'three';

export interface ScannedPbrLibrary {
  // Real 768px 3-channel CC0 photogrammetry Poly Haven scans (Albedo + OpenGL Normal + Roughness)
  leatherDiff: THREE.Texture;
  leatherNor: THREE.Texture;
  leatherRough: THREE.Texture;
  brownLeatherDiff: THREE.Texture;
  brownLeatherNor: THREE.Texture;
  brownLeatherRough: THREE.Texture;
  linenDiff: THREE.Texture;
  linenNor: THREE.Texture;
  linenRough: THREE.Texture;
  denimDiff: THREE.Texture;
  denimNor: THREE.Texture;
  denimRough: THREE.Texture;
  suedeDiff: THREE.Texture;
  suedeNor: THREE.Texture;
  knitDiff: THREE.Texture;
  knitNor: THREE.Texture;

  // Suitcase-scale tiled weave maps for ballistic Soft Duffel & woven interior cavities
  ballisticDiff: THREE.Texture;
  ballisticNor: THREE.Texture;
  ballisticRough: THREE.Texture;
  liningDiff: THREE.Texture;
  liningNor: THREE.Texture;
  liningRough: THREE.Texture;

  // Brushed anodized aluminum / brass hardware micro-grain & polycarbonate micro-roughness
  brushedMetalNor: THREE.CanvasTexture;
  brushedMetalRough: THREE.CanvasTexture;
  polyMicroRough: THREE.CanvasTexture;

  meshDividerAlpha: THREE.CanvasTexture;
}

let cachedLibrary: ScannedPbrLibrary | null = null;
const loader = new THREE.TextureLoader();

function loadPbrMap(
  filename: string,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.Texture {
  const url = `${import.meta.env.BASE_URL}textures/pbr/${filename}`;
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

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
 * Generates silky-smooth, aliasing-free directional brushed anodized metal normal & roughness maps
 * (3-pass smoothed horizontal brush profile -> ZERO stipple or striping moiré on curved corners!).
 */
function createBrushedMetalMaps(): {
  brushedMetalNor: THREE.CanvasTexture;
  brushedMetalRough: THREE.CanvasTexture;
} {
  const size = 256;
  const rand = mulberry32(4207);

  // Smooth multi-octave low-pass-filtered brush profile (silky machined aluminum, zero pixel noise!)
  const raw = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    raw[y] = (rand() - 0.5) * 0.45 + Math.sin((y / size) * Math.PI * 12) * 0.14;
  }
  const rowProfile = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    rowProfile[y] =
      raw[(y - 2 + size) % size] * 0.15 +
      raw[(y - 1 + size) % size] * 0.22 +
      raw[y] * 0.26 +
      raw[(y + 1) % size] * 0.22 +
      raw[(y + 2) % size] * 0.15;
  }

  const norC = document.createElement('canvas');
  norC.width = size;
  norC.height = size;
  const norCtx = norC.getContext('2d')!;
  const norData = norCtx.createImageData(size, size);

  const rghC = document.createElement('canvas');
  rghC.width = size;
  rghC.height = size;
  const rghCtx = rghC.getContext('2d')!;
  const rghData = rghCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const prevY = (y - 1 + size) % size;
    const nextY = (y + 1) % size;
    const dy = (rowProfile[nextY] - rowProfile[prevY]) * 0.22;
    const baseRough = 0.26 + rowProfile[y] * 0.14;

    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const streak = Math.sin((x / size) * Math.PI * 2 + y * 0.12) * 0.015;

      const nx = streak;
      const ny = dy;
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));
      norData.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      norData.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      norData.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      norData.data[idx + 3] = 255;

      // Silky satin anodized metal roughness band (0.20..0.35 -> 52..90)
      const rv = Math.max(50, Math.min(96, Math.round((baseRough + streak) * 255)));
      rghData.data[idx] = rv;
      rghData.data[idx + 1] = rv;
      rghData.data[idx + 2] = rv;
      rghData.data[idx + 3] = 255;
    }
  }

  norCtx.putImageData(norData, 0, 0);
  rghCtx.putImageData(rghData, 0, 0);

  const setup = (c: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.5, 2.5);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    brushedMetalNor: setup(norC),
    brushedMetalRough: setup(rghC),
  };
}

/**
 * Generates an ultra-subtle pearlescent micro-roughness map for lacquered polycarbonate &
 * satin anodized aluminum Hard-Shell panels so reflections break up organically like real luggage.
 */
function createPolyMicroRough(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(9913);

  for (let i = 0; i < size * size; i++) {
    // Tight band around 0.88..1.0 so material.roughness controls exact gloss while adding fine satin micro-grain
    const v = Math.round(220 + rand() * 35);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftMeshAlpha(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E6E6E6';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#707070';
  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const off = (y / step) % 2 === 0 ? 0 : step / 2;
      ctx.beginPath();
      ctx.arc((x + off) % 128, y + step / 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads & caches full 3-channel 768px CC0 photogrammetry PBR surface scans
 * (Albedo + OpenGL tangent-space Normal + Roughness) plus brushed anodized metal &
 * suitcase-scale ballistic/lining weave maps for hyper-realistic, flicker-free rendering.
 */
export function getScannedPbrLibrary(): ScannedPbrLibrary {
  if (cachedLibrary) return cachedLibrary;

  const { brushedMetalNor, brushedMetalRough } = createBrushedMetalMaps();

  cachedLibrary = {
    leatherDiff: loadPbrMap('leather_diff.jpg', 1.6, 1.6, true),
    leatherNor: loadPbrMap('leather_nor.jpg', 1.6, 1.6, false),
    leatherRough: loadPbrMap('leather_rough.jpg', 1.6, 1.6, false),
    brownLeatherDiff: loadPbrMap('brown_leather_diff.jpg', 1.5, 1.5, true),
    brownLeatherNor: loadPbrMap('brown_leather_nor.jpg', 1.5, 1.5, false),
    brownLeatherRough: loadPbrMap('brown_leather_rough.jpg', 1.5, 1.5, false),
    linenDiff: loadPbrMap('linen_diff.jpg', 1.8, 1.8, true),
    linenNor: loadPbrMap('linen_nor.jpg', 1.8, 1.8, false),
    linenRough: loadPbrMap('linen_rough.jpg', 1.8, 1.8, false),
    denimDiff: loadPbrMap('denim_diff.jpg', 1.6, 1.6, true),
    denimNor: loadPbrMap('denim_nor.jpg', 1.6, 1.6, false),
    denimRough: loadPbrMap('denim_rough.jpg', 1.6, 1.6, false),
    suedeDiff: loadPbrMap('suede_diff.jpg', 2.0, 2.0, true),
    suedeNor: loadPbrMap('suede_nor.jpg', 2.0, 2.0, false),
    knitDiff: loadPbrMap('knit_diff.jpg', 2.0, 2.0, true),
    knitNor: loadPbrMap('knit_nor.jpg', 2.0, 2.0, false),

    // Fine suitcase-scale weave maps (avoid oversized coarse cloth look on large shells!)
    ballisticDiff: loadPbrMap('linen_diff.jpg', 3.4, 3.4, true),
    ballisticNor: loadPbrMap('linen_nor.jpg', 3.4, 3.4, false),
    ballisticRough: loadPbrMap('linen_rough.jpg', 3.4, 3.4, false),
    liningDiff: loadPbrMap('linen_diff.jpg', 4.2, 4.2, true),
    liningNor: loadPbrMap('linen_nor.jpg', 4.2, 4.2, false),
    liningRough: loadPbrMap('linen_rough.jpg', 4.2, 4.2, false),

    brushedMetalNor,
    brushedMetalRough,
    polyMicroRough: createPolyMicroRough(),

    meshDividerAlpha: createSoftMeshAlpha(),
  };

  return cachedLibrary;
}
