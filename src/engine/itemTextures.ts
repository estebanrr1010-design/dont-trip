import * as THREE from 'three';

export interface ItemArtworkTextures {
  // Crisp 2D graphic artwork maps (zero high-frequency bump noise -> zero WebGL flicker!)
  passportCoverMap: THREE.CanvasTexture;
  passportCoverMetalness: THREE.CanvasTexture;
  cameraLensMap: THREE.CanvasTexture;
  tortoiseMap: THREE.CanvasTexture;
  paperPagesMap: THREE.CanvasTexture;
  watchDialMap: THREE.CanvasTexture;
  tabletScreenMap: THREE.CanvasTexture;
  sunscreenLabelMap: THREE.CanvasTexture;
}

let cachedArtwork: ItemArtworkTextures | null = null;

function createCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return [c, ctx];
}

function makeArtTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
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
 * Generates crisp, trilinearly-mipmapped 2D graphic artwork maps (Passport gold foil,
 * multi-coated camera iris, tortoiseshell acetate, 10:10 watch dial, tablet cover, sunscreen label).
 * Surface micro-relief comes exclusively from real photogrammetry CC0 OpenGL normal maps
 * in `pbrTextures.ts` — eliminating all bump-map noise shimmer & flickering!
 */
export function getItemArtworkTextures(): ItemArtworkTextures {
  if (cachedArtwork) return cachedArtwork;

  // 1. Deep Royal Navy & 24k Gold Foil Passport Cover (true-to-life luxury contrast!)
  const [pMapC, pMap] = createCanvas(512, 680);
  const [pMetalC, pMetal] = createCanvas(512, 680);

  const pBg = pMap.createLinearGradient(0, 0, 512, 680);
  pBg.addColorStop(0, '#0C235C');
  pBg.addColorStop(0.55, '#071740');
  pBg.addColorStop(1, '#040D26');
  pMap.fillStyle = pBg;
  pMap.fillRect(0, 0, 512, 680);

  pMetal.fillStyle = '#060606';
  pMetal.fillRect(0, 0, 512, 680);

  pMap.strokeStyle = 'rgba(255, 212, 102, 0.48)';
  pMap.lineWidth = 3.5;
  pMap.strokeRect(32, 32, 448, 616);

  const drawFoil = (ctx: CanvasRenderingContext2D, color: string) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.fillText('PASSPORT', 256, 138);

    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(152, 184);
    ctx.lineTo(360, 184);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 336, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 3;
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

    ctx.lineWidth = 4;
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

  drawFoil(pMap, '#FFD666');
  drawFoil(pMetal, '#FFFFFF');

  const passportCoverMap = makeArtTex(pMapC, 1, 1, true);
  const passportCoverMetalness = makeArtTex(pMetalC, 1, 1, false);

  // 2. Multi-Coated Emerald/Sapphire Optical Camera Lens
  const [lensC, lens] = createCanvas(512);
  lens.fillStyle = '#090D15';
  lens.fillRect(0, 0, 512, 512);
  const lGrad = lens.createRadialGradient(215, 205, 10, 256, 256, 240);
  lGrad.addColorStop(0, '#22B8A6');
  lGrad.addColorStop(0.24, '#134E5E');
  lGrad.addColorStop(0.46, '#0C1726');
  lGrad.addColorStop(0.7, '#2A1D4E');
  lGrad.addColorStop(0.88, '#090B11');
  lGrad.addColorStop(1, '#1A1C22');
  lens.fillStyle = lGrad;
  lens.beginPath();
  lens.arc(256, 256, 248, 0, Math.PI * 2);
  lens.fill();

  lens.strokeStyle = 'rgba(130, 220, 210, 0.28)';
  lens.lineWidth = 3.5;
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

  lens.strokeStyle = 'rgba(72, 232, 210, 0.48)';
  lens.lineWidth = 12;
  lens.beginPath();
  lens.arc(256, 256, 154, -Math.PI * 0.82, -Math.PI * 0.42);
  lens.stroke();

  lens.strokeStyle = 'rgba(168, 128, 252, 0.36)';
  lens.lineWidth = 8;
  lens.beginPath();
  lens.arc(256, 256, 188, Math.PI * 0.14, Math.PI * 0.48);
  lens.stroke();
  const cameraLensMap = makeArtTex(lensC, 1, 1, true);

  // 3. Rich Amber Tortoiseshell Acetate Marble
  const [tortC, tort] = createCanvas(256);
  tort.fillStyle = '#3B1E0D';
  tort.fillRect(0, 0, 256, 256);
  const randTo = mulberry32(8181);
  for (let i = 0; i < 110; i++) {
    const x = randTo() * 256;
    const y = randTo() * 256;
    const r = 10 + randTo() * 26;
    const g = tort.createRadialGradient(x, y, 2, x, y, r);
    const amber = randTo() > 0.34;
    g.addColorStop(0, amber ? 'rgba(218, 122, 36, 0.85)' : 'rgba(26, 14, 8, 0.9)');
    g.addColorStop(0.65, amber ? 'rgba(145, 72, 20, 0.45)' : 'rgba(42, 22, 10, 0.5)');
    g.addColorStop(1, 'rgba(59, 30, 13, 0)');
    tort.fillStyle = g;
    tort.beginPath();
    tort.arc(x, y, r, 0, Math.PI * 2);
    tort.fill();
  }
  const tortoiseMap = makeArtTex(tortC, 2, 2, true);

  // 4. Soft Cream Layered Paper Edges (smooth, gentle contrast — zero moiré!)
  const [pgC, pg] = createCanvas(128);
  for (let y = 0; y < 128; y++) {
    const shade = 238 + (y % 8 === 0 ? -12 : y % 4 === 0 ? 4 : 0);
    pg.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
    pg.fillRect(0, y, 128, 1);
  }
  const paperPagesMap = makeArtTex(pgC, 1, 1, true);

  // 5. Royal Blue Sunburst Horology Watch Dial (10:10 with Coral Seconds Hand)
  const [wC, w] = createCanvas(512);
  const wGrad = w.createRadialGradient(236, 226, 12, 256, 256, 248);
  wGrad.addColorStop(0, '#2957A8');
  wGrad.addColorStop(0.55, '#193770');
  wGrad.addColorStop(1, '#0E1F44');
  w.fillStyle = wGrad;
  w.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isQuarter = i % 3 === 0;
    const rOuter = 222;
    const rInner = isQuarter ? 168 : 182;
    w.strokeStyle = '#F2F5FA';
    w.lineWidth = isQuarter ? 11 : 7;
    w.lineCap = 'round';
    w.beginPath();
    w.moveTo(256 + Math.cos(a) * rInner, 256 + Math.sin(a) * rInner);
    w.lineTo(256 + Math.cos(a) * rOuter, 256 + Math.sin(a) * rOuter);
    w.stroke();
  }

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
  drawHand(305, 118, 12, '#FFFFFF');
  drawHand(58, 168, 9, '#FFFFFF');
  drawHand(156, 182, 4.5, '#F97316');
  w.fillStyle = '#FFFFFF';
  w.beginPath();
  w.arc(256, 256, 13, 0, Math.PI * 2);
  w.fill();
  const watchDialMap = makeArtTex(wC, 1, 1, true);

  // 6. Rich Deep OLED Glass Tablet Display (vivid cobalt/violet/magenta ribbons — zero baby-blue pastel!)
  const [tbC, tb] = createCanvas(384, 512);
  const tbBg = tb.createLinearGradient(0, 0, 384, 512);
  tbBg.addColorStop(0, '#070B1E');
  tbBg.addColorStop(0.42, '#11256E');
  tbBg.addColorStop(0.75, '#4C1D95');
  tbBg.addColorStop(1, '#9D174D');
  tb.fillStyle = tbBg;
  tb.fillRect(0, 0, 384, 512);

  // Luminous OLED silk light wave
  const wave1 = tb.createRadialGradient(260, 175, 16, 250, 190, 210);
  wave1.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
  wave1.addColorStop(0.45, 'rgba(37, 99, 235, 0.55)');
  wave1.addColorStop(1, 'rgba(15, 23, 42, 0)');
  tb.fillStyle = wave1;
  tb.fillRect(0, 0, 384, 512);

  const wave2 = tb.createRadialGradient(115, 365, 12, 130, 355, 190);
  wave2.addColorStop(0, 'rgba(249, 115, 22, 0.9)');
  wave2.addColorStop(0.45, 'rgba(219, 39, 119, 0.6)');
  wave2.addColorStop(1, 'rgba(15, 23, 42, 0)');
  tb.fillStyle = wave2;
  tb.fillRect(0, 0, 384, 512);

  // Sleek OLED clock typography
  tb.fillStyle = 'rgba(255,255,255,0.92)';
  tb.textAlign = 'center';
  tb.font = '700 62px -apple-system, BlinkMacSystemFont, sans-serif';
  tb.fillText('9:41', 192, 126);
  // Dark glass edge bezel
  tb.strokeStyle = '#05070E';
  tb.lineWidth = 18;
  tb.strokeRect(9, 9, 366, 494);
  const tabletScreenMap = makeArtTex(tbC, 1, 1, true);

  // 7. Rich Vivid Tangerine & Deep Navy SPF 50 Sunscreen Label
  const [ssC, ss] = createCanvas(256, 384);
  const ssBg = ss.createLinearGradient(0, 0, 0, 384);
  ssBg.addColorStop(0, '#EA580C');
  ssBg.addColorStop(1, '#C2410C');
  ss.fillStyle = ssBg;
  ss.fillRect(0, 0, 256, 384);
  ss.fillStyle = '#FACC15';
  ss.beginPath();
  ss.arc(128, 148, 52, 0, Math.PI * 2);
  ss.fill();
  ss.fillStyle = '#FFFFFF';
  ss.font = '800 48px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.textAlign = 'center';
  ss.textBaseline = 'middle';
  ss.fillText('SPF 50', 128, 268);
  ss.fillStyle = '#FFF7ED';
  ss.font = '600 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('BROAD SPECTRUM', 128, 316);
  const sunscreenLabelMap = makeArtTex(ssC, 1, 1, true);

  cachedArtwork = {
    passportCoverMap,
    passportCoverMetalness,
    cameraLensMap,
    tortoiseMap,
    paperPagesMap,
    watchDialMap,
    tabletScreenMap,
    sunscreenLabelMap,
  };

  return cachedArtwork;
}
