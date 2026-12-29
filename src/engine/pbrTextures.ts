import * as THREE from 'three';

export interface ScannedPbrLibrary {
  // Real photogrammetry CC0 Poly Haven scans (pre-filtered 512px for zero WebGL mipmap flicker!)
  leatherDiff: THREE.Texture;
  leatherNor: THREE.Texture;
  leatherRough: THREE.Texture;
  brownLeatherDiff: THREE.Texture;
  brownLeatherNor: THREE.Texture;
  linenDiff: THREE.Texture;
  linenNor: THREE.Texture;
  linenRough: THREE.Texture;
  denimDiff: THREE.Texture;
  denimNor: THREE.Texture;
  suedeNor: THREE.Texture;
  knitNor: THREE.Texture;
  // Soft clean alpha mask for interior mesh pocket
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
  // Trilinear mipmapping + moderate anisotropy eliminates sub-pixel flicker/moiré on retina & mobile GPUs!
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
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
 * Loads & caches real CC0 photogrammetry PBR surface scans (OpenGL tangent-space Normal maps,
 * Roughness maps, and Albedo maps) bundled locally in `public/textures/pbr/`.
 * Replaces noisy high-frequency procedural bump maps to deliver photorealistic surfaces
 * with ZERO specular shimmer or texture flickering on mobile & desktop WebGL.
 */
export function getScannedPbrLibrary(): ScannedPbrLibrary {
  if (cachedLibrary) return cachedLibrary;

  cachedLibrary = {
    leatherDiff: loadPbrMap('leather_diff.jpg', 1.5, 1.5, true),
    leatherNor: loadPbrMap('leather_nor.jpg', 1.5, 1.5, false),
    leatherRough: loadPbrMap('leather_rough.jpg', 1.5, 1.5, false),
    brownLeatherDiff: loadPbrMap('brown_leather_diff.jpg', 1.5, 1.5, true),
    brownLeatherNor: loadPbrMap('brown_leather_nor.jpg', 1.5, 1.5, false),
    linenDiff: loadPbrMap('linen_diff.jpg', 2.0, 2.0, true),
    linenNor: loadPbrMap('linen_nor.jpg', 2.0, 2.0, false),
    linenRough: loadPbrMap('linen_rough.jpg', 2.0, 2.0, false),
    denimDiff: loadPbrMap('denim_diff.jpg', 1.8, 1.8, true),
    denimNor: loadPbrMap('denim_nor.jpg', 1.8, 1.8, false),
    suedeNor: loadPbrMap('suede_nor.jpg', 1.8, 1.8, false),
    knitNor: loadPbrMap('knit_nor.jpg', 1.6, 1.6, false),
    meshDividerAlpha: createSoftMeshAlpha(),
  };

  return cachedLibrary;
}
