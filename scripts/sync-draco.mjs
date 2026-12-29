import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const sourceDir = resolve(rootDir, 'node_modules/three/examples/jsm/libs/draco/gltf');
const targetDir = resolve(rootDir, 'public/draco');

if (!existsSync(sourceDir)) {
  console.warn('[sync-draco] Three.js DRACO source directory not found yet, skipping.');
  process.exit(0);
}

mkdirSync(targetDir, { recursive: true });
for (const file of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
  const src = resolve(sourceDir, file);
  const dst = resolve(targetDir, file);
  if (existsSync(src)) {
    cpSync(src, dst, { force: true });
  }
}

console.log('[sync-draco] Synced offline DRACO decoders to public/draco/');
