import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const svgPath = resolve(rootDir, 'public/icon.svg');
const outDir = resolve(rootDir, 'public/icons');
mkdirSync(outDir, { recursive: true });

const chromeCandidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const browserBin = chromeCandidates.find((p) => existsSync(p));

if (!browserBin) {
  console.error('[generate-icons] No Chromium/Edge executable found to rasterize icons.');
  process.exit(1);
}

const rawSvg = readFileSync(svgPath, 'utf-8');
const targets = [
  { name: 'icon-192.png', size: 192, padding: 0 },
  { name: 'icon-512.png', size: 512, padding: 0 },
  { name: 'apple-touch-icon.png', size: 180, padding: 0 },
  { name: 'maskable-512.png', size: 512, padding: 52 },
];

for (const target of targets) {
  const htmlPath = resolve(outDir, `_render_${target.size}.html`);
  const pngPath = resolve(outDir, target.name);
  const innerSize = target.size - target.padding * 2;
  const html = `<!doctype html>
<html>
  <head>
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: ${target.size}px;
        height: ${target.size}px;
        background: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      svg {
        width: ${innerSize}px;
        height: ${innerSize}px;
        display: block;
      }
    </style>
  </head>
  <body>${rawSvg}</body>
</html>`;

  writeFileSync(htmlPath, html, 'utf-8');
  execFileSync(
    browserBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      `--window-size=${target.size},${target.size}`,
      `--screenshot=${pngPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: 'ignore' },
  );
  unlinkSync(htmlPath);
  console.log(`[generate-icons] Generated public/icons/${target.name}`);
}
