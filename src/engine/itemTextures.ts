import * as THREE from 'three';

export interface ItemSkinTextures {
  // Passport cover (rich navy pebbled leather + crisp gold foil typography & emblem)
  passportCoverMap: THREE.CanvasTexture;
  passportCoverBump: THREE.CanvasTexture;
  passportCoverRoughness: THREE.CanvasTexture;
  passportCoverMetalness: THREE.CanvasTexture;
  // Pebbled full-grain leather (Dopp kit, watch strap, luggage tag)
  pebbledLeatherMap: THREE.CanvasTexture;
  pebbledLeatherBump: THREE.CanvasTexture;
  pebbledLeatherRoughness: THREE.CanvasTexture;
  // Woven chambray/knit apparel textile (macro warp/weft fibers + soft heather variation)
  fabricWeaveMap: THREE.CanvasTexture;
  fabricWeaveBump: THREE.CanvasTexture;
  fabricWeaveRoughness: THREE.CanvasTexture;
  // Tumbled sneaker leather & fuzzy suede
  tumbledLeatherMap: THREE.CanvasTexture;
  tumbledLeatherBump: THREE.CanvasTexture;
  suedeBump: THREE.CanvasTexture;
  // Knit acoustic headphone mesh
  acousticMeshMap: THREE.CanvasTexture;
  acousticMeshBump: THREE.CanvasTexture;
  // Camera vulcanite grip & realistic optical lens element with aperture blades
  vulcaniteMap: THREE.CanvasTexture;
  vulcaniteBump: THREE.CanvasTexture;
  cameraLensMap: THREE.CanvasTexture;
  // Marbled tortoiseshell acetate (sunglasses)
  tortoiseMap: THREE.CanvasTexture;
  // Fine braided textile cable
  braidedCableBump: THREE.CanvasTexture;
  // Layered paper page edges (passport & journal)
  paperPagesMap: THREE.CanvasTexture;
  // Horology sunburst watch dial with indices
  watchDialMap: THREE.CanvasTexture;
  // Powder-coat bottle micro-texture
  powderCoatBump: THREE.CanvasTexture;
}

let cachedItemTextures: ItemSkinTextures | null = null;

function createCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return [c, ctx];
}

function makeTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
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
 * Generates realistic multi-channel procedural PBR skin textures (albedo, bump, roughness)
 * for every 3D packing item: pebbled full-grain leather, woven chambray textile,
 * tortoiseshell acetate, optical camera lens elements, horology sunburst watch dial,
 * braided USB-C weave, and embossed gold-foil passport cover.
 */
export function getItemSkinTextures(): ItemSkinTextures {
  if (cachedItemTextures) return cachedItemTextures;

  // 1. Pebbled Full-Grain Leather (Voronoi-style organic pebble cells + tonal warmth)
  const [lColorC, lColor] = createCanvas(512);
  const [lBumpC, lBump] = createCanvas(512);
  const [lRoughC, lRough] = createCanvas(512);
  const randL = mulberry32(7711);

  lColor.fillStyle = '#B89D82';
  lColor.fillRect(0, 0, 512, 512);
  lBump.fillStyle = '#404040';
  lBump.fillRect(0, 0, 512, 512);
  lRough.fillStyle = '#C8C8C8';
  lRough.fillRect(0, 0, 512, 512);

  // Draw organic overlapping leather pebble grains (wrapped at edges for seamless tiling)
  for (let i = 0; i < 2400; i++) {
    const cx = randL() * 512;
    const cy = randL() * 512;
    const rx = 4 + randL() * 6.5;
    const ry = 3.5 + randL() * 5.5;
    const rot = randL() * Math.PI;
    const toneShift = Math.round((randL() - 0.5) * 18);

    const drawCell = (ox: number, oy: number) => {
      // Color variation per pebble
      lColor.save();
      lColor.translate(cx + ox, cy + oy);
      lColor.rotate(rot);
      lColor.fillStyle = `rgb(${180 + toneShift}, ${154 + toneShift}, ${126 + toneShift})`;
      lColor.beginPath();
      lColor.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      lColor.fill();
      lColor.strokeStyle = 'rgba(70, 52, 36, 0.22)';
      lColor.lineWidth = 1;
      lColor.stroke();
      lColor.restore();

      // Domed bump height per pebble
      lBump.save();
      lBump.translate(cx + ox, cy + oy);
      lBump.rotate(rot);
      const bGrad = lBump.createRadialGradient(0, 0, 0.5, 0, 0, Math.max(rx, ry));
      bGrad.addColorStop(0, '#EBEBEB');
      bGrad.addColorStop(0.75, '#A8A8A8');
      bGrad.addColorStop(1, '#3A3A3A');
      lBump.fillStyle = bGrad;
      lBump.beginPath();
      lBump.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      lBump.fill();
      lBump.restore();

      // Satin sheen on pebble crowns, matte inside creases
      lRough.save();
      lRough.translate(cx + ox, cy + oy);
      lRough.rotate(rot);
      const rGrad = lRough.createRadialGradient(0, 0, 0.5, 0, 0, Math.max(rx, ry));
      rGrad.addColorStop(0, '#8A8A8A');
      rGrad.addColorStop(0.8, '#B8B8B8');
      rGrad.addColorStop(1, '#E6E6E6');
      lRough.fillStyle = rGrad;
      lRough.beginPath();
      lRough.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      lRough.fill();
      lRough.restore();
    };

    drawCell(0, 0);
    if (cx < 14) drawCell(512, 0);
    if (cx > 498) drawCell(-512, 0);
    if (cy < 14) drawCell(0, 512);
    if (cy > 498) drawCell(0, -512);
  }

  const pebbledLeatherMap = makeTex(lColorC, 2, 2, true);
  const pebbledLeatherBump = makeTex(lBumpC, 2, 2, false);
  const pebbledLeatherRoughness = makeTex(lRoughC, 2, 2, false);

  // 2. Embossed Navy Grained Passport Cover (Crisp gold foil typography + compass emblem + dedicated metalness mask)
  const [pMapC, pMap] = createCanvas(512, 680);
  const [pBumpC, pBump] = createCanvas(512, 680);
  const [pRoughC, pRough] = createCanvas(512, 680);
  const [pMetalC, pMetal] = createCanvas(512, 680);

  // Deep diplomatic navy base (calibrated to stay rich navy under ACES Filmic)
  pMap.fillStyle = '#12203A';
  pMap.fillRect(0, 0, 512, 680);
  pMap.globalAlpha = 0.13;
  pMap.drawImage(lBumpC, 0, 0, 512, 512);
  pMap.drawImage(lBumpC, 0, 512, 512, 512);
  pMap.globalAlpha = 1;

  pBump.drawImage(lBumpC, 0, 0, 512, 512);
  pBump.drawImage(lBumpC, 0, 512, 512, 512);
  pRough.fillStyle = '#B8B8B8';
  pRough.fillRect(0, 0, 512, 680);
  pRough.globalAlpha = 0.35;
  pRough.drawImage(lRoughC, 0, 0, 512, 512);
  pRough.drawImage(lRoughC, 0, 512, 512, 512);
  pRough.globalAlpha = 1;

  // Leather is non-metallic (#050505); only stamped gold foil is metallic (#F2F2F2)
  pMetal.fillStyle = '#050505';
  pMetal.fillRect(0, 0, 512, 680);

  // Delicate blind-debossed inset border & perimeter saddle stitch (kept well inside top edge)
  pMap.strokeStyle = 'rgba(222, 192, 124, 0.28)';
  pMap.lineWidth = 2.5;
  pMap.strokeRect(30, 30, 452, 620);

  const drawPassportEmboss = (
    ctx: CanvasRenderingContext2D,
    color: string,
    lineBoost = 0,
  ) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '600 44px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.fillText('PASSPORT', 256, 138);

    ctx.lineWidth = 3 + lineBoost;
    ctx.beginPath();
    ctx.moveTo(156, 184);
    ctx.lineTo(356, 184);
    ctx.stroke();

    // Minimalist meridian globe crest
    ctx.lineWidth = 4.5 + lineBoost;
    ctx.beginPath();
    ctx.arc(256, 336, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.6 + lineBoost;
    ctx.beginPath();
    ctx.ellipse(256, 336, 38, 76, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(180, 336);
    ctx.lineTo(332, 336);
    ctx.moveTo(192, 298);
    ctx.lineTo(320, 298);
    ctx.moveTo(192, 374);
    ctx.lineTo(320, 374);
    ctx.stroke();

    // Biometric e-passport symbol
    ctx.lineWidth = 3.5 + lineBoost;
    ctx.strokeRect(216, 524, 80, 46);
    ctx.beginPath();
    ctx.moveTo(216, 547);
    ctx.lineTo(240, 547);
    ctx.moveTo(272, 547);
    ctx.lineTo(296, 547);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 547, 13, 0, Math.PI * 2);
    ctx.stroke();
  };

  drawPassportEmboss(pMap, '#E2C37B', 0);
  drawPassportEmboss(pBump, '#222222', 1);
  drawPassportEmboss(pRough, '#2E2E2E', 0);
  drawPassportEmboss(pMetal, '#F2F2F2', 0);

  const passportCoverMap = makeTex(pMapC, 1, 1, true);
  const passportCoverBump = makeTex(pBumpC, 1, 1, false);
  const passportCoverRoughness = makeTex(pRoughC, 1, 1, false);
  const passportCoverMetalness = makeTex(pMetalC, 1, 1, false);

  // 3. Macro-Readable Woven Linen / Chambray Textile (survives mipmapping at camera distance!)
  const [fColorC, fColor] = createCanvas(512);
  const [fBumpC, fBump] = createCanvas(512);
  const [fRoughC, fRough] = createCanvas(512);
  const fColorImg = fColor.createImageData(512, 512);
  const fBumpImg = fBump.createImageData(512, 512);
  const fRoughImg = fRough.createImageData(512, 512);
  const randF = mulberry32(9919);

  // Precompute per-yarn slub thickness/tone streaks for authentic organic linen texture
  const warpTone = Array.from({ length: 64 }, () => (randF() - 0.5) * 28);
  const weftTone = Array.from({ length: 64 }, () => (randF() - 0.5) * 24);

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const idx = (y * 512 + x) * 4;
      const cellX = Math.floor(x / 8);
      const cellY = Math.floor(y / 8);
      const isWarp = (cellX + cellY) % 2 === 0;
      const localU = (x % 8) / 8;
      const localV = (y % 8) / 8;

      const arch = isWarp
        ? Math.sin(localV * Math.PI) * 0.78 + Math.sin(localU * Math.PI) * 0.22
        : Math.sin(localU * Math.PI) * 0.78 + Math.sin(localV * Math.PI) * 0.22;

      const slub = isWarp ? warpTone[cellX & 63] : weftTone[cellY & 63];
      const fuzz = (randF() - 0.5) * 14;
      const heather = isWarp ? 16 : -14;
      // Gentle macro cloth-drape tonal shading across the fold
      const macroFold = Math.sin((x / 512) * Math.PI * 2) * 8 + Math.cos((y / 512) * Math.PI * 2) * 6;

      const baseLum = Math.max(
        155,
        Math.min(252, Math.round(218 + heather + slub * 0.75 + macroFold + fuzz * 0.45)),
      );
      fColorImg.data[idx] = baseLum;
      fColorImg.data[idx + 1] = baseLum;
      fColorImg.data[idx + 2] = Math.min(255, baseLum + 3);
      fColorImg.data[idx + 3] = 255;

      const bVal = Math.max(25, Math.min(248, Math.round(52 + arch * 175 + fuzz)));
      fBumpImg.data[idx] = bVal;
      fBumpImg.data[idx + 1] = bVal;
      fBumpImg.data[idx + 2] = bVal;
      fBumpImg.data[idx + 3] = 255;

      const rVal = Math.max(198, Math.min(252, Math.round(238 - arch * 28 + fuzz * 0.35)));
      fRoughImg.data[idx] = rVal;
      fRoughImg.data[idx + 1] = rVal;
      fRoughImg.data[idx + 2] = rVal;
      fRoughImg.data[idx + 3] = 255;
    }
  }
  fColor.putImageData(fColorImg, 0, 0);
  fBump.putImageData(fBumpImg, 0, 0);
  fRough.putImageData(fRoughImg, 0, 0);

  const fabricWeaveMap = makeTex(fColorC, 1.5, 1.5, true);
  const fabricWeaveBump = makeTex(fBumpC, 1.5, 1.5, false);
  const fabricWeaveRoughness = makeTex(fRoughC, 1.5, 1.5, false);

  // 4. Tumbled Calfskin Leather (albedo + bump) & Napped Suede Bump (Sneakers)
  const [tumbC, tumb] = createCanvas(256);
  const [tumbColC, tumbCol] = createCanvas(256);
  const tumbImg = tumb.createImageData(256, 256);
  const tumbColImg = tumbCol.createImageData(256, 256);
  const randT = mulberry32(4141);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const crease =
        Math.sin(x * 0.12 + Math.cos(y * 0.09) * 2.1) * 22 +
        Math.cos(y * 0.15 + Math.sin(x * 0.11) * 1.8) * 18 +
        (randT() - 0.5) * 18;
      const v = Math.max(40, Math.min(220, Math.round(128 + crease)));
      tumbImg.data[idx] = v;
      tumbImg.data[idx + 1] = v;
      tumbImg.data[idx + 2] = v;
      tumbImg.data[idx + 3] = 255;

      // Subtle warm organic grain variation so tumbled leather reads richly even at distance
      const cTone = Math.max(202, Math.min(248, Math.round(230 + crease * 0.42)));
      tumbColImg.data[idx] = cTone;
      tumbColImg.data[idx + 1] = cTone - 2;
      tumbColImg.data[idx + 2] = cTone - 6;
      tumbColImg.data[idx + 3] = 255;
    }
  }
  tumb.putImageData(tumbImg, 0, 0);
  tumbCol.putImageData(tumbColImg, 0, 0);
  const tumbledLeatherMap = makeTex(tumbColC, 2, 2, true);
  const tumbledLeatherBump = makeTex(tumbC, 2, 2, false);

  const [suedeC, suede] = createCanvas(256);
  const suedeImg = suede.createImageData(256, 256);
  const randS = mulberry32(5252);
  for (let i = 0; i < suedeImg.data.length; i += 4) {
    const v = Math.round(86 + randS() * 82);
    suedeImg.data[i] = v;
    suedeImg.data[i + 1] = v;
    suedeImg.data[i + 2] = v;
    suedeImg.data[i + 3] = 255;
  }
  suede.putImageData(suedeImg, 0, 0);
  const suedeBump = makeTex(suedeC, 5, 5, false);

  // 5. Acoustic Knit Mesh (albedo + bump for AirPods Max earcup cushions & canopy)
  const [acC, ac] = createCanvas(256);
  const [acColC, acCol] = createCanvas(256);
  ac.fillStyle = '#484848';
  ac.fillRect(0, 0, 256, 256);
  ac.strokeStyle = '#DFDFDF';
  ac.lineWidth = 2.6;

  acCol.fillStyle = '#2B2E36';
  acCol.fillRect(0, 0, 256, 256);
  acCol.strokeStyle = '#454954';
  acCol.lineWidth = 2.6;

  for (let y = 0; y < 256; y += 12) {
    for (let x = 0; x < 256; x += 12) {
      const off = (y / 12) % 2 === 0 ? 0 : 6;
      ac.beginPath();
      ac.arc((x + off) % 256, y + 6, 3.8, 0, Math.PI * 2);
      ac.stroke();

      acCol.beginPath();
      acCol.arc((x + off) % 256, y + 6, 3.8, 0, Math.PI * 2);
      acCol.stroke();
    }
  }
  const acousticMeshMap = makeTex(acColC, 3, 3, true);
  const acousticMeshBump = makeTex(acC, 3, 3, false);

  // 6. Camera Vulcanite Leatherette Grip (albedo + macro/micro bump) + Multi-Coated Optical Lens Map
  const [vulcC, vulc] = createCanvas(256);
  const [vulcColC, vulcCol] = createCanvas(256);
  const vulcImg = vulc.createImageData(256, 256);
  const vulcColImg = vulcCol.createImageData(256, 256);
  const randV = mulberry32(6363);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const macro = Math.sin(x * 0.42) * Math.sin(y * 0.42) * 34;
      const micro = (randV() - 0.5) * 46;
      const v = Math.max(25, Math.min(235, Math.round(128 + macro + micro)));
      vulcImg.data[idx] = v;
      vulcImg.data[idx + 1] = v;
      vulcImg.data[idx + 2] = v;
      vulcImg.data[idx + 3] = 255;

      const c = Math.max(24, Math.min(54, Math.round(36 + (macro + micro * 0.4) * 0.2)));
      vulcColImg.data[idx] = c;
      vulcColImg.data[idx + 1] = c + 1;
      vulcColImg.data[idx + 2] = c + 4;
      vulcColImg.data[idx + 3] = 255;
    }
  }
  vulc.putImageData(vulcImg, 0, 0);
  vulcCol.putImageData(vulcColImg, 0, 0);
  const vulcaniteMap = makeTex(vulcColC, 2.5, 2.5, true);
  const vulcaniteBump = makeTex(vulcC, 2.5, 2.5, false);

  const [lensC, lens] = createCanvas(512);
  lens.fillStyle = '#0B0E14';
  lens.fillRect(0, 0, 512, 512);
  // Concentric optical barrel rings + emerald/sapphire AR coating sheen
  const lGrad = lens.createRadialGradient(220, 210, 12, 256, 256, 240);
  lGrad.addColorStop(0, '#2C5C6E');
  lGrad.addColorStop(0.22, '#1A2D46');
  lGrad.addColorStop(0.45, '#0C121D');
  lGrad.addColorStop(0.7, '#1D1833');
  lGrad.addColorStop(0.88, '#090B0F');
  lGrad.addColorStop(1, '#1A1C22');
  lens.fillStyle = lGrad;
  lens.beginPath();
  lens.arc(256, 256, 248, 0, Math.PI * 2);
  lens.fill();

  // Subtle iris aperture blades polygon
  lens.strokeStyle = 'rgba(130, 170, 200, 0.22)';
  lens.lineWidth = 3;
  lens.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = 256 + Math.cos(a) * 102;
    const py = 256 + Math.sin(a) * 102;
    if (i === 0) lens.moveTo(px, py);
    else lens.lineTo(px, py);
  }
  lens.closePath();
  lens.stroke();

  // Soft purple-emerald AR lens glare arcs
  lens.strokeStyle = 'rgba(92, 210, 195, 0.34)';
  lens.lineWidth = 10;
  lens.beginPath();
  lens.arc(256, 256, 154, -Math.PI * 0.82, -Math.PI * 0.45);
  lens.stroke();

  lens.strokeStyle = 'rgba(165, 130, 245, 0.28)';
  lens.lineWidth = 7;
  lens.beginPath();
  lens.arc(256, 256, 188, Math.PI * 0.15, Math.PI * 0.48);
  lens.stroke();

  // Crisp lens spec markings ring
  lens.strokeStyle = 'rgba(220, 224, 230, 0.32)';
  lens.lineWidth = 2;
  lens.beginPath();
  lens.arc(256, 256, 224, 0, Math.PI * 2);
  lens.stroke();
  const cameraLensMap = makeTex(lensC, 1, 1, true);

  // 7. Rich Tortoiseshell Acetate Marble (Sunglasses)
  const [tortC, tort] = createCanvas(256);
  tort.fillStyle = '#24160E';
  tort.fillRect(0, 0, 256, 256);
  const randTo = mulberry32(8181);
  for (let i = 0; i < 120; i++) {
    const x = randTo() * 256;
    const y = randTo() * 256;
    const r = 8 + randTo() * 26;
    const g = tort.createRadialGradient(x, y, 2, x, y, r);
    const amber = randTo() > 0.38;
    g.addColorStop(0, amber ? 'rgba(166, 94, 34, 0.72)' : 'rgba(20, 12, 8, 0.88)');
    g.addColorStop(0.65, amber ? 'rgba(104, 54, 18, 0.38)' : 'rgba(32, 18, 10, 0.5)');
    g.addColorStop(1, 'rgba(36, 22, 14, 0)');
    tort.fillStyle = g;
    tort.beginPath();
    tort.arc(x, y, r, 0, Math.PI * 2);
    tort.fill();
  }
  const tortoiseMap = makeTex(tortC, 2, 2, true);

  // 8. Diagonal Braided Woven USB-C Cable Bump
  const [brC, br] = createCanvas(128);
  const brImg = br.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const idx = (y * 128 + x) * 4;
      const d1 = Math.sin(((x + y) % 12) / 12 * Math.PI * 2);
      const d2 = Math.sin(((x - y + 128) % 12) / 12 * Math.PI * 2);
      const v = Math.round(128 + (d1 + d2) * 48);
      brImg.data[idx] = v;
      brImg.data[idx + 1] = v;
      brImg.data[idx + 2] = v;
      brImg.data[idx + 3] = 255;
    }
  }
  br.putImageData(brImg, 0, 0);
  const braidedCableBump = makeTex(brC, 12, 2, false);

  // 9. Layered Paper Page Edges (fine horizontal page striations)
  const [pgC, pg] = createCanvas(128);
  for (let y = 0; y < 128; y++) {
    const shade = 232 + (y % 4 === 0 ? -16 : y % 2 === 0 ? 6 : 0);
    pg.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
    pg.fillRect(0, y, 128, 1);
  }
  const paperPagesMap = makeTex(pgC, 1, 2, true);

  // 10. Horology Sunburst Watch Dial with Applied Indices & Hands
  const [wC, w] = createCanvas(512);
  const wGrad = w.createRadialGradient(240, 230, 10, 256, 256, 248);
  wGrad.addColorStop(0, '#30394A');
  wGrad.addColorStop(0.55, '#1B2230');
  wGrad.addColorStop(1, '#111620');
  w.fillStyle = wGrad;
  w.fillRect(0, 0, 512, 512);

  // Subtle radial sunburst lines
  w.strokeStyle = 'rgba(255,255,255,0.035)';
  w.lineWidth = 2;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    w.beginPath();
    w.moveTo(256, 256);
    w.lineTo(256 + Math.cos(a) * 245, 256 + Math.sin(a) * 245);
    w.stroke();
  }

  // Crisp applied metallic hour baton indices + minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const rOuter = 224;
    const rInner = isHour ? (i % 15 === 0 ? 174 : 186) : 212;
    w.strokeStyle = isHour ? '#E6E9F0' : 'rgba(220,225,235,0.45)';
    w.lineWidth = isHour ? (i % 15 === 0 ? 9 : 6) : 2.5;
    w.lineCap = 'round';
    w.beginPath();
    w.moveTo(256 + Math.cos(a) * rInner, 256 + Math.sin(a) * rInner);
    w.lineTo(256 + Math.cos(a) * rOuter, 256 + Math.sin(a) * rOuter);
    w.stroke();
  }

  // Classic 10:10 horology display hands
  const drawHand = (angleDeg: number, length: number, width: number, color: string) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    w.strokeStyle = color;
    w.lineWidth = width;
    w.lineCap = 'round';
    w.beginPath();
    w.moveTo(256 - Math.cos(rad) * 22, 256 - Math.sin(rad) * 22);
    w.lineTo(256 + Math.cos(rad) * length, 256 + Math.sin(rad) * length);
    w.stroke();
  };
  drawHand(305, 118, 11, '#EFF2F7');
  drawHand(58, 166, 8, '#EFF2F7');
  drawHand(156, 178, 3, '#D8634B');
  w.fillStyle = '#E6E9F0';
  w.beginPath();
  w.arc(256, 256, 12, 0, Math.PI * 2);
  w.fill();
  const watchDialMap = makeTex(wC, 1, 1, true);

  // 11. Fine Powder-Coat Matte Micro-Texture (Insulated Bottle)
  const [pcC, pc] = createCanvas(256);
  const pcImg = pc.createImageData(256, 256);
  const randP = mulberry32(3131);
  for (let i = 0; i < pcImg.data.length; i += 4) {
    const v = Math.round(108 + randP() * 44);
    pcImg.data[i] = v;
    pcImg.data[i + 1] = v;
    pcImg.data[i + 2] = v;
    pcImg.data[i + 3] = 255;
  }
  pc.putImageData(pcImg, 0, 0);
  const powderCoatBump = makeTex(pcC, 6, 6, false);

  cachedItemTextures = {
    passportCoverMap,
    passportCoverBump,
    passportCoverRoughness,
    passportCoverMetalness,
    pebbledLeatherMap,
    pebbledLeatherBump,
    pebbledLeatherRoughness,
    fabricWeaveMap,
    fabricWeaveBump,
    fabricWeaveRoughness,
    tumbledLeatherMap,
    tumbledLeatherBump,
    suedeBump,
    acousticMeshMap,
    acousticMeshBump,
    vulcaniteMap,
    vulcaniteBump,
    cameraLensMap,
    tortoiseMap,
    braidedCableBump,
    paperPagesMap,
    watchDialMap,
    powderCoatBump,
  };

  return cachedItemTextures;
}
