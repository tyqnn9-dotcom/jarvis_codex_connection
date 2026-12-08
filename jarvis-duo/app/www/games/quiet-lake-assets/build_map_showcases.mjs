// Builds 3x3 showcase contact sheet of all 9 overhead sailing maps (1800x1012)
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

const BIOMES = [
  'jiangnan', 'mountain', 'yangtze',
  'north', 'karst', 'lingnan',
  'plateau', 'yellowriver', 'dongting',
];

async function run() {
  const cw = 560, ch = 315;
  const composites = [];
  for (let i = 0; i < BIOMES.length; i++) {
    const id = BIOMES[i];
    const buf = await sharp(path.join(ASSET_ROOT, `maps/${id}_sail.webp`)).resize(cw, ch).png().toBuffer();
    composites.push({ input: buf, left: (i % 3) * cw, top: Math.floor(i / 3) * ch });
  }
  const out = path.join(ARTIFACT_DIR, 'showcase_9_sail_maps_grid.jpg');
  await sharp({ create: { width: cw * 3, height: ch * 3, channels: 3, background: '#141e22' } })
    .composite(composites)
    .jpeg({ quality: 92 })
    .toFile(out);
  console.log('Wrote sailing 3x3 showcase:', out);
}

run().catch(e => { console.error(e); process.exit(1); });
