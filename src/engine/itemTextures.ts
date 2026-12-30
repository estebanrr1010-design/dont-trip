import * as THREE from 'three';

export interface ItemArtworkTextures {
  passportCoverMap: THREE.CanvasTexture;
  passportCoverMetalness: THREE.CanvasTexture;
  passportCoverRoughness: THREE.CanvasTexture;
  cameraLensMap: THREE.CanvasTexture;
  lensBarrelMap: THREE.CanvasTexture;
  tortoiseMap: THREE.CanvasTexture;
  paperPagesMap: THREE.CanvasTexture;
  watchDialMap: THREE.CanvasTexture;
  tabletScreenMap: THREE.CanvasTexture;
  sunscreenLabelMap: THREE.CanvasTexture;
  crimpNormalMap: THREE.CanvasTexture;
  creditCardMap: THREE.CanvasTexture;
  walletStitchMap: THREE.CanvasTexture;
  keyFobMap: THREE.CanvasTexture;
  clothFoldNor: THREE.CanvasTexture;
  firstAidCoverMap: THREE.CanvasTexture;
  luggageCardMap: THREE.CanvasTexture;
  sockKnitMap: THREE.CanvasTexture;
  shirtFoldMap: THREE.CanvasTexture;
  denimStitchMap: THREE.CanvasTexture;
  powerBankMap: THREE.CanvasTexture;
  corkMap: THREE.CanvasTexture;
  corkNor: THREE.CanvasTexture;
  brassZipperMap: THREE.CanvasTexture;
  blackZipperMap: THREE.CanvasTexture;
  capBrimMap: THREE.CanvasTexture;
  knurlNor: THREE.CanvasTexture;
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
  forceRepeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = forceRepeat || repeatX !== 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = forceRepeat || repeatY !== 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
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
 * Generates high-resolution, real-world reference artwork, transparent decals, and micro-detail
 * textures audited against actual product references across all 29 items.
 */
export function getItemArtworkTextures(): ItemArtworkTextures {
  if (cachedArtwork) return cachedArtwork;

  // 1. Authentic Slim Royal-Navy Bookcloth Passport Cover (matte cloth + glossy 24k gold foil roughness map!)
  const [pMapC, pMap] = createCanvas(768, 1080);
  const [pMetalC, pMetal] = createCanvas(768, 1080);
  const [pRoughC, pRough] = createCanvas(768, 1080);

  const pBg = pMap.createLinearGradient(0, 0, 768, 1080);
  pBg.addColorStop(0, '#0E2456');
  pBg.addColorStop(0.5, '#0A1B46');
  pBg.addColorStop(1, '#061334');
  pMap.fillStyle = pBg;
  pMap.fillRect(0, 0, 768, 1080);

  // Subtle fine woven buckram grain on cover
  const rP = mulberry32(1019);
  for (let i = 0; i < 2200; i++) {
    pMap.fillStyle = rP() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
    pMap.fillRect(rP() * 768, rP() * 1080, 2, 2);
  }

  const spineGrad = pMap.createLinearGradient(0, 0, 72, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0.44)');
  spineGrad.addColorStop(0.42, 'rgba(0,0,0,0.16)');
  spineGrad.addColorStop(0.68, 'rgba(255,255,255,0.05)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pMap.fillStyle = spineGrad;
  pMap.fillRect(0, 0, 72, 1080);

  pMetal.fillStyle = '#030303';
  pMetal.fillRect(0, 0, 768, 1080);
  // Matte bookcloth base roughness (~0.88) so ONLY the gold foil catches specular sheen!
  pRough.fillStyle = '#E0E0E0';
  pRough.fillRect(0, 0, 768, 1080);

  const drawFoil = (ctx: CanvasRenderingContext2D, color: string, isMask: boolean) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Rounded-right inner filigree border matching the physical cover contour!
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = isMask ? 0.8 : 0.45;
    ctx.beginPath();
    ctx.roundRect(44, 44, 680, 992, [4, 34, 34, 4]);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.font = '600 50px Georgia, "Times New Roman", serif';
    ctx.fillText('P A S S P O R T', 392, 205);

    ctx.font = '500 22px Georgia, "Times New Roman", serif';
    ctx.globalAlpha = isMask ? 0.9 : 0.82;
    ctx.fillText('INTERNATIONAL TRAVEL DOCUMENT', 392, 265);
    ctx.globalAlpha = 1;

    const cx = 392;
    const cy = 530;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 104, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 104, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 84, 104, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (const dy of [-52, 0, 52]) {
      const halfSpan = Math.sqrt(Math.max(0, 104 * 104 - dy * dy));
      ctx.beginPath();
      ctx.moveTo(cx - halfSpan, cy + dy);
      ctx.lineTo(cx + halfSpan, cy + dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy - 104);
    ctx.lineTo(cx, cy + 104);
    ctx.stroke();

    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 134, Math.PI * 0.65, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 134, -Math.PI * 0.28, Math.PI * 0.35);
    ctx.stroke();

    ctx.lineWidth = 3.2;
    ctx.strokeRect(344, 868, 96, 54);
    ctx.beginPath();
    ctx.moveTo(344, 895);
    ctx.lineTo(374, 895);
    ctx.moveTo(410, 895);
    ctx.lineTo(440, 895);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(392, 895, 16, 0, Math.PI * 2);
    ctx.stroke();
  };

  drawFoil(pMap, '#ECC870', false);
  drawFoil(pMetal, '#FFFFFF', true);
  drawFoil(pRough, '#303030', true); // Glossy satin gold foil (~0.19 roughness)

  const passportCoverMap = makeArtTex(pMapC, 1, 1, true);
  const passportCoverMetalness = makeArtTex(pMetalC, 1, 1, false);
  const passportCoverRoughness = makeArtTex(pRoughC, 1, 1, false);

  // 2. Multi-Element Coated Optical Camera Lens + Engraved Front Filter Ring
  const [lensC, lens] = createCanvas(512);
  lens.fillStyle = '#06080E';
  lens.fillRect(0, 0, 512, 512);
  const lGrad = lens.createRadialGradient(210, 200, 12, 256, 256, 244);
  lGrad.addColorStop(0, '#0D131F');
  lGrad.addColorStop(0.22, '#0A2E40');
  lGrad.addColorStop(0.42, '#090E18');
  lGrad.addColorStop(0.62, '#1E153A');
  lGrad.addColorStop(0.78, '#081822');
  lGrad.addColorStop(0.86, '#12151C');
  lGrad.addColorStop(1, '#1E222B');
  lens.fillStyle = lGrad;
  lens.beginPath();
  lens.arc(256, 256, 250, 0, Math.PI * 2);
  lens.fill();

  for (const r of [234, 204, 152, 114]) {
    lens.strokeStyle = 'rgba(255,255,255,0.1)';
    lens.lineWidth = 2;
    lens.beginPath();
    lens.arc(256, 256, r, 0, Math.PI * 2);
    lens.stroke();
  }

  // Crisp 9-blade iris aperture
  lens.strokeStyle = 'rgba(130, 220, 215, 0.28)';
  lens.lineWidth = 3;
  lens.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const px = 256 + Math.cos(a) * 84;
    const py = 256 + Math.sin(a) * 84;
    if (i === 0) lens.moveTo(px, py);
    else lens.lineTo(px, py);
  }
  lens.closePath();
  lens.stroke();

  // Subtle emerald & violet optical anti-reflective coating arcs
  lens.strokeStyle = 'rgba(45, 212, 191, 0.5)';
  lens.lineWidth = 11;
  lens.beginPath();
  lens.arc(256, 256, 146, -Math.PI * 0.82, -Math.PI * 0.42);
  lens.stroke();

  lens.strokeStyle = 'rgba(167, 139, 250, 0.38)';
  lens.lineWidth = 8;
  lens.beginPath();
  lens.arc(256, 256, 174, Math.PI * 0.14, Math.PI * 0.46);
  lens.stroke();

  // Crisp engraved white front lens bezel legend ("SUMMILUX-M 1:1.4/35 ASPH.")
  const ringText = 'SUMMILUX-M  1:1.4/35  ASPH.   ·   E46   ·   ';
  lens.save();
  lens.translate(256, 256);
  lens.fillStyle = 'rgba(226, 232, 240, 0.72)';
  lens.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
  lens.textAlign = 'center';
  lens.textBaseline = 'middle';
  for (let i = 0; i < ringText.length; i++) {
    const ang = -Math.PI * 0.88 + i * 0.088;
    lens.save();
    lens.rotate(ang);
    lens.fillText(ringText[i], 0, -219);
    lens.restore();
  }
  lens.restore();
  const cameraLensMap = makeArtTex(lensC, 1, 1, true);

  // 3. Engraved Anodized Camera Lens Barrel Ring (rotated so aperture stops face top +Y!)
  const [lbC, lb] = createCanvas(1024, 256);
  lb.fillStyle = '#14161D';
  lb.fillRect(0, 0, 1024, 256);
  for (let x = 0; x < 1024; x += 6) {
    lb.fillStyle = x % 12 === 0 ? '#20242E' : '#0D0F14';
    lb.fillRect(x, 86, 3, 84);
  }
  lb.fillStyle = '#F1F5F9';
  lb.font = '600 22px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
  lb.textAlign = 'center';
  const stops = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '35mm', 'ASPH'];
  stops.forEach((txt, i) => {
    const x = 62 + i * 96;
    lb.fillText(txt, x, 44);
    lb.fillRect(x - 1, 56, 2, 16);
  });
  lb.fillStyle = '#E11D48';
  lb.beginPath();
  lb.arc(512, 212, 7, 0, Math.PI * 2);
  lb.fill();
  lb.fillStyle = '#CBD5E1';
  lb.font = '500 18px -apple-system, sans-serif';
  lb.fillText('0.7m    1m    1.5m    3m    ∞', 310, 216);
  const lensBarrelMap = makeArtTex(lbC, 1, 1, true);

  // 4. Rich Havana Tortoiseshell Acetate (tileable, normalized grain for frames & ribbon temples)
  const [tortC, tort] = createCanvas(256);
  tort.fillStyle = '#2A1307';
  tort.fillRect(0, 0, 256, 256);
  const randTo = mulberry32(8181);
  for (let i = 0; i < 140; i++) {
    const x = randTo() * 256;
    const y = randTo() * 256;
    const r = 7 + randTo() * 22;
    const amber = randTo() > 0.36;
    for (const ox of [-256, 0, 256]) {
      for (const oy of [-256, 0, 256]) {
        const g = tort.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, r);
        g.addColorStop(0, amber ? 'rgba(204, 108, 26, 0.88)' : 'rgba(16, 8, 3, 0.94)');
        g.addColorStop(0.62, amber ? 'rgba(132, 60, 14, 0.45)' : 'rgba(28, 14, 6, 0.5)');
        g.addColorStop(1, 'rgba(42, 19, 7, 0)');
        tort.fillStyle = g;
        tort.beginPath();
        tort.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        tort.fill();
      }
    }
  }
  const tortoiseMap = makeArtTex(tortC, 1, 1, true, true);

  // 5. Fine Cream Layered Paper Sheet Edges (crisp NVIDIA-SimReady-grade horizontal striations!)
  const [pgC, pg] = createCanvas(256, 256);
  pg.fillStyle = '#EDE6D6';
  pg.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const mod = y % 5;
    const shade = mod === 0 ? 196 : mod === 2 ? 242 : mod === 3 ? 228 : 236;
    pg.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 15})`;
    pg.fillRect(0, y, 256, 1);
  }
  const paperPagesMap = makeArtTex(pgC, 1, 1, true, true);

  // 6. 1024x1024 Swiss Mechanical Guilloché Watch Dial (NO 2D painted hands — real 3D metallic hands mounted in mesh!)
  const [wC, w] = createCanvas(1024);
  const wGrad = w.createRadialGradient(484, 464, 24, 512, 512, 504);
  wGrad.addColorStop(0, '#22498F');
  wGrad.addColorStop(0.52, '#112A5C');
  wGrad.addColorStop(1, '#07142E');
  w.fillStyle = wGrad;
  w.fillRect(0, 0, 1024, 1024);

  // Subtle horizontal Aqua-Terra teak/sunburst lines
  w.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  w.lineWidth = 2;
  for (let y = 12; y < 1024; y += 22) {
    w.beginPath();
    w.moveTo(0, y);
    w.lineTo(1024, y);
    w.stroke();
  }

  // Outer precision 60-minute railroad track
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    const isFive = m % 5 === 0;
    w.strokeStyle = isFive ? '#F1F5F9' : 'rgba(226, 232, 240, 0.48)';
    w.lineWidth = isFive ? 6 : 2.5;
    w.beginPath();
    w.moveTo(512 + Math.cos(a) * 448, 512 + Math.sin(a) * 448);
    w.lineTo(512 + Math.cos(a) * 476, 512 + Math.sin(a) * 476);
    w.stroke();
  }

  // Applied beveled baton hour indices with crisp Super-LumiNova center strips
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue;
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isTwelve = i === 0;
    const rOuter = 430;
    const rInner = isTwelve ? 314 : 338;
    w.strokeStyle = '#E2E8F0';
    w.lineWidth = isTwelve ? 24 : 15;
    w.lineCap = 'butt';
    w.beginPath();
    w.moveTo(512 + Math.cos(a) * rInner, 512 + Math.sin(a) * rInner);
    w.lineTo(512 + Math.cos(a) * rOuter, 512 + Math.sin(a) * rOuter);
    w.stroke();

    w.strokeStyle = '#FFFFFF';
    w.lineWidth = isTwelve ? 10 : 6;
    w.beginPath();
    w.moveTo(512 + Math.cos(a) * (rInner + 12), 512 + Math.sin(a) * (rInner + 12));
    w.lineTo(512 + Math.cos(a) * (rOuter - 12), 512 + Math.sin(a) * (rOuter - 12));
    w.stroke();
  }

  // Framed 3 o'clock date aperture
  w.fillStyle = '#F8FAFC';
  w.fillRect(712, 476, 92, 72);
  w.strokeStyle = '#CBD5E1';
  w.lineWidth = 6;
  w.strokeRect(712, 476, 92, 72);
  w.fillStyle = '#0F172A';
  w.font = '700 44px -apple-system, sans-serif';
  w.textAlign = 'center';
  w.textBaseline = 'middle';
  w.fillText('30', 758, 514);

  // Razor-sharp Swiss dial typography
  w.fillStyle = 'rgba(248, 250, 252, 0.88)';
  w.font = '600 34px Georgia, serif';
  w.fillText('CHRONOMÈTRE', 512, 344);
  w.font = '600 24px -apple-system, sans-serif';
  w.fillStyle = 'rgba(203, 213, 225, 0.74)';
  w.fillText('AUTOMATIC', 512, 690);
  w.font = '500 18px -apple-system, sans-serif';
  w.fillStyle = 'rgba(203, 213, 225, 0.56)';
  w.fillText('SWISS MADE', 512, 868);
  const watchDialMap = makeArtTex(wC, 1, 1, true);

  // 7. 768x1024 Modern iPad Pro M4 Lock Screen (Fluid Silk Light-Wave OLED Wallpaper + Status Bar + Lock Icon!)
  const [tbC, tb] = createCanvas(768, 1024);
  tb.fillStyle = '#05060A';
  tb.fillRect(0, 0, 768, 1024);
  // Subtle front FaceID optical lens dot in top bezel
  tb.fillStyle = '#18243E';
  tb.beginPath();
  tb.arc(384, 15, 5.5, 0, Math.PI * 2);
  tb.fill();
  tb.fillStyle = '#0A0F1D';
  tb.beginPath();
  tb.arc(384, 15, 2.5, 0, Math.PI * 2);
  tb.fill();

  tb.save();
  tb.beginPath();
  tb.roundRect(28, 28, 712, 968, 30);
  tb.clip();

  // Deep obsidian-indigo OLED backdrop
  const bgT = tb.createLinearGradient(0, 28, 768, 996);
  bgT.addColorStop(0, '#040814');
  bgT.addColorStop(0.45, '#0A1430');
  bgT.addColorStop(1, '#040710');
  tb.fillStyle = bgT;
  tb.fillRect(28, 28, 712, 968);

  // Luminous iPad Pro organic sweeping glass-silk light waves
  const drawWave = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    c0: string,
    c1: string,
  ) => {
    tb.save();
    tb.translate(cx, cy);
    tb.rotate(rot);
    tb.scale(1, ry / rx);
    const g = tb.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, c0);
    g.addColorStop(0.55, c1);
    g.addColorStop(1, 'rgba(4, 8, 20, 0)');
    tb.fillStyle = g;
    tb.beginPath();
    tb.arc(0, 0, rx, 0, Math.PI * 2);
    tb.fill();
    tb.restore();
  };

  drawWave(190, 620, 460, 240, -0.45, 'rgba(56, 189, 248, 0.72)', 'rgba(37, 99, 235, 0.34)');
  drawWave(560, 690, 440, 220, 0.38, 'rgba(244, 114, 182, 0.76)', 'rgba(124, 58, 237, 0.36)');
  drawWave(370, 770, 380, 175, -0.18, 'rgba(251, 146, 60, 0.65)', 'rgba(225, 29, 72, 0.25)');
  drawWave(430, 520, 340, 120, -0.52, 'rgba(129, 140, 248, 0.45)', 'rgba(30, 64, 175, 0.14)');

  // Delicate luminous folded silk ribbon crest curve
  tb.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  tb.lineWidth = 3;
  tb.beginPath();
  tb.moveTo(28, 760);
  tb.bezierCurveTo(220, 560, 480, 840, 740, 540);
  tb.stroke();

  // Minimal iPadOS status bar (top right Wi-Fi & battery)
  tb.fillStyle = 'rgba(255,255,255,0.82)';
  tb.strokeStyle = 'rgba(255,255,255,0.82)';
  tb.lineWidth = 2.5;
  tb.beginPath();
  tb.roundRect(664, 50, 38, 18, 4);
  tb.stroke();
  tb.fillRect(668, 54, 28, 10);
  tb.fillRect(704, 55, 3, 8);
  // Subtle Wi-Fi arcs
  tb.beginPath();
  tb.arc(642, 66, 12, -Math.PI * 0.78, -Math.PI * 0.22);
  tb.stroke();
  tb.beginPath();
  tb.arc(642, 66, 6, -Math.PI * 0.78, -Math.PI * 0.22);
  tb.stroke();

  // Subtle lock glyph centered above date
  tb.strokeStyle = 'rgba(255,255,255,0.86)';
  tb.lineWidth = 3;
  tb.beginPath();
  tb.arc(384, 118, 9, Math.PI, 0);
  tb.stroke();
  tb.fillStyle = 'rgba(255,255,255,0.88)';
  tb.beginPath();
  tb.roundRect(372, 118, 24, 19, 4);
  tb.fill();

  tb.fillStyle = 'rgba(255, 255, 255, 0.88)';
  tb.textAlign = 'center';
  tb.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
  tb.fillText('Tuesday, December 30', 384, 186);
  tb.fillStyle = 'rgba(255, 255, 255, 0.96)';
  tb.font = '700 124px -apple-system, BlinkMacSystemFont, sans-serif';
  tb.fillText('9:41', 384, 304);

  // Crisp Home Indicator pill
  tb.fillStyle = 'rgba(255, 255, 255, 0.78)';
  tb.beginPath();
  tb.roundRect(272, 968, 224, 7, 4);
  tb.fill();
  tb.restore();

  const tabletScreenMap = makeArtTex(tbC, 1, 1, true);

  // 8. 768x768 Minimalist Editorial Real-World Skincare Sunscreen Tube Label (tightened & darker crisp lower text!)
  const [ssC, ss] = createCanvas(768, 768);
  ss.fillStyle = '#F7F4EE';
  ss.fillRect(0, 0, 768, 768);
  ss.fillStyle = '#EA580C';
  ss.fillRect(0, 134, 768, 108);
  ss.fillStyle = '#18181B';
  ss.textAlign = 'center';
  ss.font = '700 38px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('SOLAIRE', 384, 86);
  ss.fillStyle = '#FFFFFF';
  ss.font = '800 66px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('SPF 50+', 384, 208);
  ss.fillStyle = '#27272A';
  ss.font = '600 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('INVISIBLE FLUID', 384, 336);
  ss.fillStyle = '#4A4A52';
  ss.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('UVA · UVB BROAD SPECTRUM', 384, 392);
  ss.fillStyle = '#C4C4CC';
  ss.fillRect(204, 444, 360, 3);
  ss.fillStyle = '#38383E';
  ss.font = '600 25px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('WATER RESISTANT · 100 mL', 384, 502);
  const sunscreenLabelMap = makeArtTex(ssC, 1, 1, true);

  // 8b. Fine Vertical Heat-Seal Crimp Serrations Normal Map (for Sunscreen Tube Top Seal!)
  const [crC, cr] = createCanvas(256, 64);
  const crImg = cr.createImageData(256, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 256; x++) {
      const phase = (x / 256) * Math.PI * 2 * 36;
      const dx = Math.cos(phase) * 0.65;
      const dy = 0;
      const nz = Math.sqrt(Math.max(0.01, 1 - dx * dx));
      const idx = (y * 256 + x) * 4;
      crImg.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      crImg.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      crImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      crImg.data[idx + 3] = 255;
    }
  }
  cr.putImageData(crImg, 0, 0);
  const crimpNormalMap = makeArtTex(crC, 1, 1, false, true);

  // 9. Realistic Metallic Payment Card
  const [ccC, cc] = createCanvas(384, 240);
  const ccGrad = cc.createLinearGradient(0, 0, 384, 240);
  ccGrad.addColorStop(0, '#0F2557');
  ccGrad.addColorStop(0.6, '#09183B');
  ccGrad.addColorStop(1, '#1E3A8A');
  cc.fillStyle = ccGrad;
  cc.fillRect(0, 0, 384, 240);
  cc.fillStyle = '#EAB308';
  cc.beginPath();
  cc.roundRect(42, 74, 58, 44, 6);
  cc.fill();
  cc.strokeStyle = '#854D0E';
  cc.lineWidth = 2;
  cc.strokeRect(56, 74, 30, 44);
  cc.beginPath();
  cc.moveTo(42, 96);
  cc.lineTo(100, 96);
  cc.stroke();
  cc.fillStyle = 'rgba(255,255,255,0.78)';
  cc.font = '600 18px -apple-system, sans-serif';
  cc.fillText('RESERVE', 268, 42);
  cc.fillStyle = 'rgba(255,255,255,0.5)';
  cc.font = '500 16px monospace';
  cc.fillText('••••  ••••  ••••  4821', 42, 166);
  const creditCardMap = makeArtTex(ccC, 1, 1, true);

  // 10. Transparent Saddle-Stitch & Edge-Burnish Overlay for Bi-Fold Leather Wallet (ZERO rectangular sticker glare!)
  const [wsC, ws] = createCanvas(512, 384);
  ws.clearRect(0, 0, 512, 384);
  // Subtle dark burnished outer edge bevel shading
  ws.strokeStyle = 'rgba(24, 10, 3, 0.34)';
  ws.lineWidth = 12;
  ws.beginPath();
  ws.roundRect(6, 6, 500, 372, 14);
  ws.stroke();
  // Recessed stitch groove shadow line
  ws.strokeStyle = 'rgba(20, 8, 2, 0.55)';
  ws.lineWidth = 4.5;
  ws.beginPath();
  ws.roundRect(22, 22, 468, 340, 10);
  ws.stroke();
  // Crisp warm waxed linen golden-tan perimeter saddle-stitch dashes (NO exterior printed text!)
  ws.strokeStyle = '#D2A26A';
  ws.lineWidth = 3.2;
  ws.setLineDash([10, 7]);
  ws.beginPath();
  ws.roundRect(22, 22, 468, 340, 10);
  ws.stroke();
  ws.setLineDash([]);
  const walletStitchMap = makeArtTex(wsC, 1, 1, true);

  // 10b. Modern 3-Button Car Proximity Smart Key Fob Artwork (Lock / Unlock / Trunk / Red Panic!)
  const [kfC, kf] = createCanvas(512, 256);
  kf.fillStyle = '#151820';
  kf.fillRect(0, 0, 512, 256);

  const drawFobKey = (x: number, w: number) => {
    kf.fillStyle = '#1E222D';
    kf.beginPath();
    kf.roundRect(x, 38, w, 180, 18);
    kf.fill();
    kf.strokeStyle = '#0B0D12';
    kf.lineWidth = 5;
    kf.stroke();
  };
  drawFobKey(42, 126);
  drawFobKey(188, 126);
  drawFobKey(334, 126);

  kf.strokeStyle = '#D1D5DB';
  kf.fillStyle = '#D1D5DB';
  kf.lineWidth = 5;
  kf.lineCap = 'round';
  kf.lineJoin = 'round';

  // Key 1: Closed Lock padlock glyph
  kf.beginPath();
  kf.arc(105, 114, 16, Math.PI, 0);
  kf.stroke();
  kf.beginPath();
  kf.roundRect(84, 116, 42, 34, 6);
  kf.fill();

  // Key 2: Open Unlock padlock glyph
  kf.beginPath();
  kf.arc(260, 108, 16, Math.PI, -0.3);
  kf.stroke();
  kf.beginPath();
  kf.roundRect(230, 116, 42, 34, 6);
  kf.fill();

  // Key 3: Car Trunk Open icon
  kf.beginPath();
  kf.moveTo(366, 146);
  kf.lineTo(426, 146);
  kf.lineTo(426, 128);
  kf.lineTo(404, 128);
  kf.lineTo(392, 112);
  kf.lineTo(374, 112);
  kf.lineTo(366, 128);
  kf.closePath();
  kf.stroke();
  kf.beginPath();
  kf.moveTo(408, 124);
  kf.lineTo(426, 106);
  kf.stroke();
  // Subtle red panic pill dot at far left edge
  kf.fillStyle = '#DC2626';
  kf.beginPath();
  kf.roundRect(14, 96, 14, 64, 6);
  kf.fill();
  const keyFobMap = makeArtTex(kfC, 1, 1, true);

  // 11. Subtle Natural Cloth-Fold Normal Map
  const [cfC, cf] = createCanvas(256, 256);
  const cfImg = cf.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 2 + v * 1.5) * 0.14 +
        Math.sin(u * 4 - v * 2) * 0.06 +
        Math.cos(u * 32) * 0.04;
      const dy =
        Math.sin(v * 2.5 + u * 1.0) * 0.14 +
        Math.cos(v * 5 + u * 2) * 0.05 +
        Math.sin(v * 32) * 0.04;
      const nz = Math.sqrt(Math.max(0.01, 1 - dx * dx - dy * dy));
      const idx = (y * 256 + x) * 4;
      cfImg.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      cfImg.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      cfImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      cfImg.data[idx + 3] = 255;
    }
  }
  cf.putImageData(cfImg, 0, 0);
  const clothFoldNor = makeArtTex(cfC, 1, 1, false, true);

  // 12. Transparent-Background Molded EVA First-Aid Print Decal (ZERO rectangular plane border or sticker glare!)
  const [faC, fa] = createCanvas(512, 360);
  fa.clearRect(0, 0, 512, 360);
  fa.strokeStyle = 'rgba(248, 246, 242, 0.94)';
  fa.lineWidth = 11;
  fa.beginPath();
  fa.arc(256, 148, 76, 0, Math.PI * 2);
  fa.stroke();
  fa.fillStyle = 'rgba(248, 246, 242, 0.96)';
  fa.fillRect(238, 96, 36, 104);
  fa.fillRect(204, 130, 104, 36);
  fa.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
  fa.textAlign = 'center';
  fa.textBaseline = 'middle';
  fa.fillText('FIRST AID KIT', 256, 278);
  const firstAidCoverMap = makeArtTex(faC, 1, 1, true);

  // 13. High-Contrast Printed Luggage Address Card ("NAME / ADDRESS / PHONE")
  const [lcC, lc] = createCanvas(512, 320);
  lc.fillStyle = '#F6F1E6';
  lc.fillRect(0, 0, 512, 320);
  lc.strokeStyle = '#94A3B8';
  lc.lineWidth = 5;
  lc.strokeRect(12, 12, 488, 296);
  const cardRows = [
    { lbl: 'NAME', y: 82 },
    { lbl: 'ADDRESS', y: 164 },
    { lbl: 'PHONE', y: 246 },
  ];
  for (const r of cardRows) {
    lc.fillStyle = '#1E293B';
    lc.font = '700 22px -apple-system, sans-serif';
    lc.fillText(r.lbl, 34, r.y);
    lc.fillStyle = '#64748B';
    lc.fillRect(34, r.y + 18, 444, 3);
  }
  const luggageCardMap = makeArtTex(lcC, 1, 1, true);

  // 14. Marled Ribbed Merino Crew Sock Knit Texture (anatomical UV: u=width, v=0 cuff -> 0.55 ankle/heel -> 1.0 toe!)
  const [skC, sk] = createCanvas(512, 512);
  sk.fillStyle = '#2F3542';
  sk.fillRect(0, 0, 512, 512);
  // Crisp vertical rib-knit wales running down the sock length
  for (let x = 0; x < 512; x += 8) {
    sk.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(8,10,16,0.22)';
    sk.fillRect(x, 0, 4, 512);
  }
  // Fine heather merino wool marling
  const rSk = mulberry32(7711);
  for (let i = 0; i < 4200; i++) {
    sk.fillStyle = rSk() > 0.45 ? 'rgba(232,236,242,0.16)' : 'rgba(12,14,20,0.18)';
    sk.fillRect(rSk() * 512, rSk() * 512, 2, 5);
  }
  // Authentic varsity crew cuff stripes near the top rib band (v = 0.08..0.24!)
  sk.fillStyle = '#EFECE4';
  sk.fillRect(0, 44, 512, 24);
  sk.fillStyle = '#A81D2B';
  sk.fillRect(0, 78, 512, 22);
  sk.fillStyle = '#EFECE4';
  sk.fillRect(0, 110, 512, 16);
  // Subtle dark slate reinforced knitted heel pocket & toe cap zones
  const toeGrad = sk.createLinearGradient(0, 420, 0, 512);
  toeGrad.addColorStop(0, 'rgba(18, 22, 30, 0)');
  toeGrad.addColorStop(0.25, 'rgba(18, 22, 30, 0.48)');
  toeGrad.addColorStop(1, 'rgba(18, 22, 30, 0.56)');
  sk.fillStyle = toeGrad;
  sk.fillRect(0, 420, 512, 92);
  const sockKnitMap = makeArtTex(skC, 1, 1, true);

  // 15. Tailored Chambray / Mediterranean Linen Shirt Fabric Texture (slub weave + fold shading!)
  const [shC, sh] = createCanvas(512, 640);
  sh.fillStyle = '#345B96';
  sh.fillRect(0, 0, 512, 640);
  const rSh = mulberry32(4401);
  // Natural woven linen slub yarn variation
  for (let y = 0; y < 640; y += 3) {
    sh.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(8,20,48,0.045)';
    sh.fillRect(0, y, 512, 1.5);
  }
  for (let x = 0; x < 512; x += 3) {
    sh.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(8,20,48,0.04)';
    sh.fillRect(x, 0, 1.5, 640);
  }
  for (let i = 0; i < 600; i++) {
    sh.fillStyle = rSh() > 0.5 ? 'rgba(235,244,255,0.07)' : 'rgba(10,24,58,0.07)';
    sh.fillRect(rSh() * 512, rSh() * 640, 10 + rSh() * 24, 1.5);
  }
  const leftCrease = sh.createLinearGradient(0, 0, 54, 0);
  leftCrease.addColorStop(0, 'rgba(6, 16, 42, 0.34)');
  leftCrease.addColorStop(1, 'rgba(6, 16, 42, 0)');
  sh.fillStyle = leftCrease;
  sh.fillRect(0, 0, 54, 640);
  const rightCrease = sh.createLinearGradient(458, 0, 512, 0);
  rightCrease.addColorStop(0, 'rgba(6, 16, 42, 0)');
  rightCrease.addColorStop(1, 'rgba(6, 16, 42, 0.34)');
  sh.fillStyle = rightCrease;
  sh.fillRect(458, 0, 54, 640);
  const shirtFoldMap = makeArtTex(shC, 1, 1, true);

  // 16. Deep Indigo Selvedge Denim Back-Facing Fold Map (rich indigo twill + V-yoke + flat-felled seam — 3D pentagonal pocket sits on top!)
  const [dnC, dn] = createCanvas(512, 640);
  dn.fillStyle = '#1E3660';
  dn.fillRect(0, 0, 512, 640);
  // Crisp 3x1 diagonal selvedge twill lines + natural yarn slub
  dn.strokeStyle = 'rgba(205, 224, 255, 0.065)';
  dn.lineWidth = 1.5;
  for (let i = -640; i < 640; i += 5) {
    dn.beginPath();
    dn.moveTo(i, 0);
    dn.lineTo(i + 640, 640);
    dn.stroke();
  }
  const rDn = mulberry32(6109);
  for (let i = 0; i < 900; i++) {
    dn.fillStyle = rDn() > 0.5 ? 'rgba(180,208,248,0.055)' : 'rgba(6,14,32,0.08)';
    dn.fillRect(rDn() * 512, rDn() * 640, 2, 14 + rDn() * 20);
  }
  // Subtle indigo edge roping along outer fold sides
  const ropL = dn.createLinearGradient(0, 0, 32, 0);
  ropL.addColorStop(0, 'rgba(140,175,230,0.18)');
  ropL.addColorStop(1, 'rgba(140,175,230,0)');
  dn.fillStyle = ropL;
  dn.fillRect(0, 0, 32, 640);

  // Authentic golden-ochre double-needle denim topstitching: rear V-yoke & flat-felled center-back seam!
  dn.strokeStyle = '#D99432';
  dn.lineWidth = 2.8;
  dn.setLineDash([8, 5]);
  // Double-stitched angled rear yoke V-seam
  dn.beginPath();
  dn.moveTo(10, 96);
  dn.lineTo(256, 138);
  dn.lineTo(502, 96);
  dn.moveTo(10, 104);
  dn.lineTo(256, 146);
  dn.lineTo(502, 104);
  // Twin flat-felled vertical rear seat/leg seam
  dn.moveTo(252, 140);
  dn.lineTo(252, 626);
  dn.moveTo(260, 140);
  dn.lineTo(260, 626);
  dn.stroke();
  dn.setLineDash([]);
  const denimStitchMap = makeArtTex(dnC, 1, 1, true);

  // 17. Transparent Laser-Etched Anodized Power Bank Spec Decal (ZERO background border or glare!)
  const [pbC, pb] = createCanvas(384, 720);
  pb.clearRect(0, 0, 384, 720);
  pb.fillStyle = 'rgba(226, 238, 234, 0.56)';
  pb.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  pb.textAlign = 'center';
  pb.fillText('20,000 mAh · 65W PD', 192, 608);
  pb.fillStyle = 'rgba(210, 226, 220, 0.34)';
  pb.font = '600 15px -apple-system, sans-serif';
  pb.fillText('POWERCORE SERIES', 192, 642);
  const powerBankMap = makeArtTex(pbC, 1, 1, true);

  // 18. Photorealistic Granular Natural Cork Map + Normal Map (for Birkenstock Sandals!)
  const [ckC, ck] = createCanvas(512, 512);
  const [ckNC, ckN] = createCanvas(512, 512);
  ck.fillStyle = '#B8844C';
  ck.fillRect(0, 0, 512, 512);
  ckN.fillStyle = 'rgb(128, 128, 255)';
  ckN.fillRect(0, 0, 512, 512);
  const rCk = mulberry32(9021);
  const corkTones = ['#C99862', '#A6723B', '#8C5B2C', '#D4A874', '#754922', '#BA864E'];
  for (let i = 0; i < 3600; i++) {
    const x = rCk() * 512;
    const y = rCk() * 512;
    const wF = 3 + rCk() * 11;
    const hF = 2.5 + rCk() * 9;
    const rot = rCk() * Math.PI;
    const col = corkTones[Math.floor(rCk() * corkTones.length)];
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        if (x + ox < -16 || x + ox > 528 || y + oy < -16 || y + oy > 528) continue;
        ck.save();
        ck.translate(x + ox, y + oy);
        ck.rotate(rot);
        ck.fillStyle = col;
        ck.beginPath();
        ck.roundRect(-wF / 2, -hF / 2, wF, hF, 1.5);
        ck.fill();
        ck.strokeStyle = 'rgba(54, 30, 10, 0.32)';
        ck.lineWidth = 0.8;
        ck.stroke();
        ck.restore();

        ckN.save();
        ckN.translate(x + ox, y + oy);
        ckN.rotate(rot);
        const nx = Math.round(104 + rCk() * 48);
        const ny = Math.round(104 + rCk() * 48);
        ckN.fillStyle = `rgb(${nx}, ${ny}, 235)`;
        ckN.fillRect(-wF / 2, -hF / 2, wF, hF);
        ckN.restore();
      }
    }
  }
  const corkMap = makeArtTex(ckC, 1, 1, true, true);
  const corkNor = makeArtTex(ckNC, 1, 1, false, true);

  // 19. Crisp Interlocking YKK Zipper Teeth Strips (Brass for Dopp Kit + Charcoal Nylon for First-Aid Case!)
  const makeZipperStrip = (tapeCol: string, toothLight: string, toothDark: string) => {
    const [zC, z] = createCanvas(512, 64);
    z.fillStyle = tapeCol;
    z.fillRect(0, 0, 512, 64);
    // Subtle woven herringbone zipper tape
    z.strokeStyle = 'rgba(255,255,255,0.06)';
    z.lineWidth = 1;
    for (let x = 0; x < 512; x += 6) {
      z.beginPath();
      z.moveTo(x, 0);
      z.lineTo(x + 6, 20);
      z.moveTo(x, 64);
      z.lineTo(x + 6, 44);
      z.stroke();
    }
    // Center recessed zipper track
    z.fillStyle = '#090A0E';
    z.fillRect(0, 22, 512, 20);
    // Staggered interlocking metallic teeth
    for (let x = 0; x < 512; x += 8) {
      z.fillStyle = toothLight;
      z.fillRect(x, 22, 5, 11);
      z.fillStyle = toothDark;
      z.fillRect(x + 5, 22, 3, 11);

      z.fillStyle = toothLight;
      z.fillRect(x + 4, 31, 5, 11);
      z.fillStyle = toothDark;
      z.fillRect(x + 1, 31, 3, 11);
    }
    return makeArtTex(zC, 1, 1, true, true);
  };
  const brassZipperMap = makeZipperStrip('#1E130B', '#F0C962', '#8A6418');
  const blackZipperMap = makeZipperStrip('#1A1D24', '#383E4A', '#0D0F14');

  // 20. Baseball Cap Visor Bill Concentric Stitched Rows Texture
  const [cbC, cb] = createCanvas(512, 512);
  cb.fillStyle = '#0E285E';
  cb.fillRect(0, 0, 512, 512);
  // Subtle diagonal cotton twill weave
  cb.strokeStyle = 'rgba(255,255,255,0.04)';
  cb.lineWidth = 1.5;
  for (let i = -512; i < 512; i += 6) {
    cb.beginPath();
    cb.moveTo(i, 0);
    cb.lineTo(i + 512, 512);
    cb.stroke();
  }
  // 5 authentic concentric topstitch reinforcement rows along the visor arc (u = angle, v = radius!)
  cb.strokeStyle = 'rgba(120, 158, 225, 0.34)';
  cb.lineWidth = 2.4;
  cb.setLineDash([8, 6]);
  for (const vy of [165, 235, 305, 375, 445]) {
    cb.beginPath();
    cb.moveTo(0, vy);
    cb.lineTo(512, vy);
    cb.stroke();
  }
  cb.setLineDash([]);
  const capBrimMap = makeArtTex(cbC, 1, 1, true);

  // 21. Precision Fine Knurled Metal Normal Map (Camera Dials, Watch Crown & Bottle Cap!)
  const [knC, kn] = createCanvas(256, 64);
  const knImg = kn.createImageData(256, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = Math.cos((x / 256) * Math.PI * 2 * 48) * 0.72;
      const nz = Math.sqrt(Math.max(0.01, 1 - dx * dx));
      const idx = (y * 256 + x) * 4;
      knImg.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      knImg.data[idx + 1] = 128;
      knImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      knImg.data[idx + 3] = 255;
    }
  }
  kn.putImageData(knImg, 0, 0);
  const knurlNor = makeArtTex(knC, 1, 1, false, true);

  cachedArtwork = {
    passportCoverMap,
    passportCoverMetalness,
    passportCoverRoughness,
    cameraLensMap,
    lensBarrelMap,
    tortoiseMap,
    paperPagesMap,
    watchDialMap,
    tabletScreenMap,
    sunscreenLabelMap,
    crimpNormalMap,
    creditCardMap,
    walletStitchMap,
    keyFobMap,
    clothFoldNor,
    firstAidCoverMap,
    luggageCardMap,
    sockKnitMap,
    shirtFoldMap,
    denimStitchMap,
    powerBankMap,
    corkMap,
    corkNor,
    brassZipperMap,
    blackZipperMap,
    capBrimMap,
    knurlNor,
  };

  return cachedArtwork;
}
