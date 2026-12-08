// Optimizes all 9 HD eye-level half-fold horizon backdrops to 1024x768 WebP
// and builds a 3x3 showcase contact sheet.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT, optimizeMap } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

const BIOMES = [
  'jiangnan',
  'mountain',
  'yangtze',
  'north',
  'karst',
  'lingnan',
  'plateau',
  'yellowriver',
  'dongting',
];

function findLatest(prefix) {
  const files = fs.readdirSync(ARTIFACT_DIR)
    .filter(f => f.startsWith(prefix) && (f.endsWith('.jpg') || f.endsWith('.png')))
    .map(f => ({ f, m: fs.statSync(path.join(ARTIFACT_DIR, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  if (!files.length) throw new Error(`Missing artifact for prefix: ${prefix}`);
  return path.join(ARTIFACT_DIR, files[0].f);
}

async function run() {
  const results = [];
  for (const id of BIOMES) {
    const src = findLatest(`${id}_horizon`);
    const info = await optimizeMap(src, `maps/${id}_horizon.webp`, 1024, 768, 86);
    results.push({ id, src: path.basename(src), ...info });
  }
  console.table(results);

  // Build 3x3 showcase contact sheet (1536x1152)
  const cw = 512, ch = 384;
  const composites = [];
  for (let i = 0; i < BIOMES.length; i++) {
    const id = BIOMES[i];
    const buf = await sharp(path.join(ASSET_ROOT, `maps/${id}_horizon.webp`))
      .resize(cw, ch)
      .png()
      .toBuffer();
    composites.push({ input: buf, left: (i % 3) * cw, top: Math.floor(i / 3) * ch });
  }
  const out = path.join(ARTIFACT_DIR, 'showcase_9_horizons_grid.jpg');
  await sharp({ create: { width: cw * 3, height: ch * 3, channels: 3, background: '#141e22' } })
    .composite(composites)
    .jpeg({ quality: 92 })
    .toFile(out);
  console.log('Wrote horizon 3x3 showcase:', out);
}

run().catch(e => { console.error(e); process.exit(1); });
