import * as THREE from 'three';

export interface ItemArtworkTextures {
  passportCoverMap: THREE.CanvasTexture;
  passportCoverMetalness: THREE.CanvasTexture;
  cameraLensMap: THREE.CanvasTexture;
  lensBarrelMap: THREE.CanvasTexture;
  tortoiseMap: THREE.CanvasTexture;
  paperPagesMap: THREE.CanvasTexture;
  watchDialMap: THREE.CanvasTexture;
  tabletScreenMap: THREE.CanvasTexture;
  sunscreenLabelMap: THREE.CanvasTexture;
  creditCardMap: THREE.CanvasTexture;
  walletStitchMap: THREE.CanvasTexture;
  clothFoldNor: THREE.CanvasTexture;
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
 * Generates ultra-crisp, true-to-life real-world item artwork maps (authentic serif passport
 * bookcloth & 24k crest, engraved camera lens focal/aperture barrel ring, Swiss guilloché
 * mechanical watch dial with date window, minimalist apothecary skincare tube typography,
 * saddle-stitched leather borders, credit card EMV chip, OLED iPadOS lock screen, and smooth
 * natural cloth fold normal relief).
 */
export function getItemArtworkTextures(): ItemArtworkTextures {
  if (cachedArtwork) return cachedArtwork;

  // 1. Authentic Slim Royal-Navy Bookcloth Passport Cover (768x1080 fine typography & heraldic globe!)
  const [pMapC, pMap] = createCanvas(768, 1080);
  const [pMetalC, pMetal] = createCanvas(768, 1080);

  const pBg = pMap.createLinearGradient(0, 0, 768, 1080);
  pBg.addColorStop(0, '#0D2152');
  pBg.addColorStop(0.5, '#091840');
  pBg.addColorStop(1, '#05102E');
  pMap.fillStyle = pBg;
  pMap.fillRect(0, 0, 768, 1080);

  // Subtle vertical spine crease shading on left edge
  const spineGrad = pMap.createLinearGradient(0, 0, 76, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  spineGrad.addColorStop(0.45, 'rgba(0,0,0,0.16)');
  spineGrad.addColorStop(0.68, 'rgba(255,255,255,0.06)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pMap.fillStyle = spineGrad;
  pMap.fillRect(0, 0, 76, 1080);

  pMetal.fillStyle = '#040404';
  pMetal.fillRect(0, 0, 768, 1080);

  const drawFoil = (ctx: CanvasRenderingContext2D, color: string, isMetal: boolean) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Delicate fine double hairline border inset
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = isMetal ? 0.7 : 0.42;
    ctx.strokeRect(42, 42, 684, 996);
    ctx.globalAlpha = 1;

    // Fine tracked serif header (authentic real-life passport proportions!)
    ctx.font = '600 50px Georgia, "Times New Roman", serif';
    ctx.fillText('P A S S P O R T', 392, 205);

    ctx.font = '500 22px Georgia, "Times New Roman", serif';
    ctx.globalAlpha = isMetal ? 0.85 : 0.78;
    ctx.fillText('INTERNATIONAL TRAVEL DOCUMENT', 392, 265);
    ctx.globalAlpha = 1;

    // Refined fine-line coat of arms / meridian globe crest with olive wreath arcs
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

    // Latitude parallels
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

    // Delicate wreath laurel arcs flanking globe
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 134, Math.PI * 0.65, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 134, -Math.PI * 0.28, Math.PI * 0.35);
    ctx.stroke();

    // Authentic ICAO biometric e-Passport chip mark at bottom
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

  drawFoil(pMap, '#E8C56E', false);
  drawFoil(pMetal, '#FFFFFF', true);

  const passportCoverMap = makeArtTex(pMapC, 1, 1, true);
  const passportCoverMetalness = makeArtTex(pMetalC, 1, 1, false);

  // 2. Multi-Element Coated Optical Camera Lens (deep curved reflection + 9-blade iris)
  const [lensC, lens] = createCanvas(512);
  lens.fillStyle = '#06080E';
  lens.fillRect(0, 0, 512, 512);
  const lGrad = lens.createRadialGradient(210, 200, 12, 256, 256, 244);
  lGrad.addColorStop(0, '#0D131F');
  lGrad.addColorStop(0.22, '#0A2C3C');
  lGrad.addColorStop(0.42, '#090E18');
  lGrad.addColorStop(0.62, '#1C1436');
  lGrad.addColorStop(0.8, '#081822');
  lGrad.addColorStop(0.92, '#090B10');
  lGrad.addColorStop(1, '#1C2029');
  lens.fillStyle = lGrad;
  lens.beginPath();
  lens.arc(256, 256, 250, 0, Math.PI * 2);
  lens.fill();

  // Inner concentric lens baffle rings
  for (const r of [224, 194, 152, 114]) {
    lens.strokeStyle = 'rgba(255,255,255,0.08)';
    lens.lineWidth = 2;
    lens.beginPath();
    lens.arc(256, 256, r, 0, Math.PI * 2);
    lens.stroke();
  }

  // 9-blade precision aperture diaphragm
  lens.strokeStyle = 'rgba(120, 210, 205, 0.22)';
  lens.lineWidth = 2.8;
  lens.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const px = 256 + Math.cos(a) * 86;
    const py = 256 + Math.sin(a) * 86;
    if (i === 0) lens.moveTo(px, py);
    else lens.lineTo(px, py);
  }
  lens.closePath();
  lens.stroke();

  // Subtle emerald & magenta Zeiss/Leica anti-reflective lens coatings
  lens.strokeStyle = 'rgba(45, 212, 191, 0.42)';
  lens.lineWidth = 10;
  lens.beginPath();
  lens.arc(256, 256, 148, -Math.PI * 0.8, -Math.PI * 0.44);
  lens.stroke();

  lens.strokeStyle = 'rgba(167, 139, 250, 0.32)';
  lens.lineWidth = 7;
  lens.beginPath();
  lens.arc(256, 256, 178, Math.PI * 0.14, Math.PI * 0.44);
  lens.stroke();
  const cameraLensMap = makeArtTex(lensC, 1, 1, true);

  // 3. Engraved Anodized Camera Lens Barrel Ring (knurled ribs + crisp f-stop & distance scale!)
  const [lbC, lb] = createCanvas(1024, 256);
  lb.fillStyle = '#14161D';
  lb.fillRect(0, 0, 1024, 256);
  // Subtle machined knurled focus ring stripes along middle band
  for (let x = 0; x < 1024; x += 8) {
    lb.fillStyle = x % 16 === 0 ? '#1E212B' : '#0E1016';
    lb.fillRect(x, 82, 4, 86);
  }
  // Fine white engraved aperture markings
  lb.fillStyle = '#E5E7EB';
  lb.font = '600 22px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
  lb.textAlign = 'center';
  const stops = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '35mm', 'ASPH'];
  stops.forEach((txt, i) => {
    const x = 60 + i * 96;
    lb.fillText(txt, x, 44);
    lb.fillRect(x - 1, 56, 2, 14);
  });
  // Subtle red alignment dot & white depth-of-field ticks
  lb.fillStyle = '#DC2626';
  lb.beginPath();
  lb.arc(512, 210, 7, 0, Math.PI * 2);
  lb.fill();
  lb.fillStyle = '#9CA3AF';
  lb.font = '500 18px -apple-system, sans-serif';
  lb.fillText('0.7m     1m     1.5m     3m     ∞', 280, 216);
  const lensBarrelMap = makeArtTex(lbC, 1, 1, true);

  // 4. Rich Havana Tortoiseshell Acetate
  const [tortC, tort] = createCanvas(256);
  tort.fillStyle = '#2B1408';
  tort.fillRect(0, 0, 256, 256);
  const randTo = mulberry32(8181);
  for (let i = 0; i < 120; i++) {
    const x = randTo() * 256;
    const y = randTo() * 256;
    const r = 8 + randTo() * 24;
    const g = tort.createRadialGradient(x, y, 2, x, y, r);
    const amber = randTo() > 0.38;
    g.addColorStop(0, amber ? 'rgba(196, 102, 24, 0.85)' : 'rgba(18, 9, 4, 0.92)');
    g.addColorStop(0.65, amber ? 'rgba(128, 58, 14, 0.45)' : 'rgba(32, 16, 7, 0.5)');
    g.addColorStop(1, 'rgba(43, 20, 8, 0)');
    tort.fillStyle = g;
    tort.beginPath();
    tort.arc(x, y, r, 0, Math.PI * 2);
    tort.fill();
  }
  const tortoiseMap = makeArtTex(tortC, 2, 2, true);

  // 5. Fine Cream Layered Paper Edges
  const [pgC, pg] = createCanvas(128);
  for (let y = 0; y < 128; y++) {
    const shade = 236 + (y % 6 === 0 ? -10 : y % 3 === 0 ? 4 : 0);
    pg.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
    pg.fillRect(0, y, 128, 1);
  }
  const paperPagesMap = makeArtTex(pgC, 1, 1, true);

  // 6. Authentic Swiss Mechanical Guilloché Watch Dial (midnight sunburst + minute track + date window!)
  const [wC, w] = createCanvas(512);
  const wGrad = w.createRadialGradient(236, 224, 14, 256, 256, 250);
  wGrad.addColorStop(0, '#1B3A75');
  wGrad.addColorStop(0.55, '#10244D');
  wGrad.addColorStop(1, '#08132B');
  w.fillStyle = wGrad;
  w.fillRect(0, 0, 512, 512);

  // Crisp outer 60-minute railway track
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    const isFive = m % 5 === 0;
    w.strokeStyle = isFive ? '#E2E8F0' : 'rgba(226, 232, 240, 0.45)';
    w.lineWidth = isFive ? 3 : 1.5;
    w.beginPath();
    w.moveTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
    w.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    w.stroke();
  }

  // Faceted applied silver baton hour indices (skip 3 o'clock for date window)
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue;
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isTwelve = i === 0;
    const rOuter = 214;
    const rInner = isTwelve ? 156 : 168;
    w.strokeStyle = '#F8FAFC';
    w.lineWidth = isTwelve ? 12 : 7;
    w.lineCap = 'butt';
    w.beginPath();
    w.moveTo(256 + Math.cos(a) * rInner, 256 + Math.sin(a) * rInner);
    w.lineTo(256 + Math.cos(a) * rOuter, 256 + Math.sin(a) * rOuter);
    w.stroke();
  }

  // Framed 3 o'clock date aperture ("30")
  w.fillStyle = '#F8FAFC';
  w.fillRect(354, 238, 46, 36);
  w.strokeStyle = '#CBD5E1';
  w.lineWidth = 3;
  w.strokeRect(354, 238, 46, 36);
  w.fillStyle = '#0F172A';
  w.font = '700 22px -apple-system, sans-serif';
  w.textAlign = 'center';
  w.textBaseline = 'middle';
  w.fillText('30', 377, 257);

  // Subtle dial typography
  w.fillStyle = 'rgba(241, 245, 249, 0.78)';
  w.font = '600 18px Georgia, serif';
  w.fillText('CHRONOMÈTRE', 256, 174);
  w.font = '500 14px -apple-system, sans-serif';
  w.fillStyle = 'rgba(203, 213, 225, 0.65)';
  w.fillText('AUTOMATIC', 256, 344);

  const drawHand = (angleDeg: number, length: number, width: number, color: string) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    w.strokeStyle = color;
    w.lineWidth = width;
    w.lineCap = 'round';
    w.beginPath();
    w.moveTo(256 - Math.cos(rad) * 26, 256 - Math.sin(rad) * 26);
    w.lineTo(256 + Math.cos(rad) * length, 256 + Math.sin(rad) * length);
    w.stroke();
  };
  drawHand(304, 122, 10, '#F8FAFC');
  drawHand(58, 176, 7, '#F8FAFC');
  drawHand(156, 192, 3, '#E11D48');
  w.fillStyle = '#F8FAFC';
  w.beginPath();
  w.arc(256, 256, 11, 0, Math.PI * 2);
  w.fill();
  const watchDialMap = makeArtTex(wC, 1, 1, true);

  // 7. Realistic iPad Pro Lock Screen (thin dark OLED glass bezel + atmospheric twilight horizon + crisp typography!)
  const [tbC, tb] = createCanvas(512, 684);
  // Edge-to-edge obsidian glass bezel
  tb.fillStyle = '#05060A';
  tb.fillRect(0, 0, 512, 684);

  // Active OLED screen area inset by authentic narrow uniform bezel (20px)
  tb.save();
  const r = 18;
  tb.beginPath();
  tb.roundRect(20, 20, 472, 644, r);
  tb.clip();

  const sky = tb.createLinearGradient(0, 20, 0, 664);
  sky.addColorStop(0, '#070E24');
  sky.addColorStop(0.32, '#132A60');
  sky.addColorStop(0.6, '#3B4287');
  sky.addColorStop(0.82, '#9A4870');
  sky.addColorStop(1, '#1A1C2C');
  tb.fillStyle = sky;
  tb.fillRect(20, 20, 472, 644);

  // Subtle glowing dusk horizon & dark mountain ridge silhouettes
  const glow = tb.createRadialGradient(256, 470, 24, 256, 470, 260);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
  glow.addColorStop(0.5, 'rgba(219, 39, 119, 0.32)');
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  tb.fillStyle = glow;
  tb.fillRect(20, 20, 472, 644);

  tb.fillStyle = '#11162B';
  tb.beginPath();
  tb.moveTo(20, 535);
  tb.lineTo(135, 455);
  tb.lineTo(230, 505);
  tb.lineTo(355, 430);
  tb.lineTo(492, 510);
  tb.lineTo(492, 664);
  tb.lineTo(20, 664);
  tb.closePath();
  tb.fill();

  tb.fillStyle = '#090C18';
  tb.beginPath();
  tb.moveTo(20, 580);
  tb.lineTo(175, 510);
  tb.lineTo(310, 565);
  tb.lineTo(492, 495);
  tb.lineTo(492, 664);
  tb.lineTo(20, 664);
  tb.closePath();
  tb.fill();

  // Authentic iPadOS Lock Screen clock & date
  tb.fillStyle = 'rgba(255, 255, 255, 0.85)';
  tb.textAlign = 'center';
  tb.font = '500 20px -apple-system, BlinkMacSystemFont, sans-serif';
  tb.fillText('Tuesday, December 30', 256, 118);
  tb.fillStyle = 'rgba(255, 255, 255, 0.96)';
  tb.font = '700 84px -apple-system, BlinkMacSystemFont, sans-serif';
  tb.fillText('9:41', 256, 198);

  // Thin bottom home indicator pill
  tb.fillStyle = 'rgba(255, 255, 255, 0.72)';
  tb.beginPath();
  tb.roundRect(182, 646, 148, 5, 3);
  tb.fill();
  tb.restore();

  const tabletScreenMap = makeArtTex(tbC, 1, 1, true);

  // 8. Minimalist Editorial Real-World Skincare Sunscreen Tube Label (La Roche-Posay / Aesop style — ZERO cartoon sun!)
  const [ssC, ss] = createCanvas(512, 512);
  // Crisp warm alabaster & vibrant terracotta-orange top band (like real luxury European SPF tubes!)
  ss.fillStyle = '#F7F4EE';
  ss.fillRect(0, 0, 512, 512);
  // Iconic vivid orange SPF brand bar
  ss.fillStyle = '#EA580C';
  ss.fillRect(0, 88, 512, 74);
  // Fine charcoal editorial hairlines & clean Swiss typography
  ss.fillStyle = '#18181B';
  ss.textAlign = 'center';
  ss.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('SOLAIRE', 256, 56);
  ss.fillStyle = '#FFFFFF';
  ss.font = '800 44px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('SPF 50+', 256, 138);
  ss.fillStyle = '#27272A';
  ss.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('INVISIBLE FLUID', 256, 224);
  ss.fillStyle = '#71717A';
  ss.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('UVA · UVB BROAD SPECTRUM', 256, 264);
  ss.fillStyle = '#D4D4D8';
  ss.fillRect(116, 304, 280, 2);
  ss.fillStyle = '#3F3F46';
  ss.font = '600 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ss.fillText('WATER RESISTANT · 100 mL', 256, 344);
  const sunscreenLabelMap = makeArtTex(ssC, 1, 1, true);

  // 9. Realistic Metallic Payment Card (obsidian/cobalt metal card with gold EMV chip!)
  const [ccC, cc] = createCanvas(384, 240);
  const ccGrad = cc.createLinearGradient(0, 0, 384, 240);
  ccGrad.addColorStop(0, '#0F2557');
  ccGrad.addColorStop(0.6, '#09183B');
  ccGrad.addColorStop(1, '#1E3A8A');
  cc.fillStyle = ccGrad;
  cc.fillRect(0, 0, 384, 240);
  // Metallic gold EMV chip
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
  // Subtle brand mark & embossed digits line
  cc.fillStyle = 'rgba(255,255,255,0.75)';
  cc.font = '600 18px -apple-system, sans-serif';
  cc.fillText('RESERVE', 268, 42);
  cc.fillStyle = 'rgba(255,255,255,0.5)';
  cc.font = '500 16px monospace';
  cc.fillText('••••  ••••  ••••  4821', 42, 166);
  const creditCardMap = makeArtTex(ccC, 1, 1, true);

  // 10. Saddle-Stitched Leather Perimeter Map (fine cream thread stitch dashes along borders!)
  const [wsC, ws] = createCanvas(512, 384);
  ws.fillStyle = '#F2ECE4';
  ws.fillRect(0, 0, 512, 384);
  // Subtle darker burnished leather edges
  ws.strokeStyle = 'rgba(40, 20, 8, 0.25)';
  ws.lineWidth = 14;
  ws.strokeRect(7, 7, 498, 370);
  // Fine perimeter saddle stitching dashes
  ws.strokeStyle = '#FFF7EB';
  ws.lineWidth = 3.2;
  ws.setLineDash([10, 7]);
  ws.strokeRect(20, 20, 472, 344);
  ws.setLineDash([]);
  // Subtle center fold shadow line
  const foldG = ws.createLinearGradient(236, 0, 276, 0);
  foldG.addColorStop(0, 'rgba(0,0,0,0)');
  foldG.addColorStop(0.5, 'rgba(25,12,4,0.22)');
  foldG.addColorStop(1, 'rgba(0,0,0,0)');
  ws.fillStyle = foldG;
  ws.fillRect(236, 0, 40, 384);
  const walletStitchMap = makeArtTex(wsC, 1, 1, true);

  // 11. Subtle Natural Cloth-Fold Normal Map (gentle soft textile tension ripples — zero harsh noise!)
  const [cfC, cf] = createCanvas(256, 256);
  const cfImg = cf.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      // Soft diagonal folded fabric creases + fine weave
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
  const clothFoldNor = makeArtTex(cfC, 1, 1, false);

  cachedArtwork = {
    passportCoverMap,
    passportCoverMetalness,
    cameraLensMap,
    lensBarrelMap,
    tortoiseMap,
    paperPagesMap,
    watchDialMap,
    tabletScreenMap,
    sunscreenLabelMap,
    creditCardMap,
    walletStitchMap,
    clothFoldNor,
  };

  return cachedArtwork;
}
