// Renders dark-checkerboard contact sheets of sliced fish sprites (e.g., 0..15 or all 0..103)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

async function run() {
  const startId = Number(process.argv[2] ?? 0);
  const endId = Number(process.argv[3] ?? 15);
  const outName = process.argv[4] ?? `audit_fish_${startId}_${endId}.png`;
  const cols = Number(process.argv[5] ?? 4);
  const ids = [];
  for (let i = startId; i <= endId; i++) {
    const p = path.join(ASSET_ROOT, `fish/sp_${String(i).padStart(3, '0')}.webp`);
    if (fs.existsSync(p)) ids.push({ i, p });
  }
  const rows = Math.ceil(ids.length / cols);
  const cw = cols >= 8 ? 220 : 280;
  const ch = cols >= 8 ? 140 : 176;
  const W = cols * cw, H = rows * ch;

  const tiles = [];
  const ts = 20;
  for (let y = 0; y < H; y += ts) {
    for (let x = 0; x < W; x += ts) {
      if (((x / ts) + (y / ts)) % 2 === 0) {
        tiles.push(`<rect x="${x}" y="${y}" width="${ts}" height="${ts}" fill="#1b343b"/>`);
      }
    }
  }
  const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#12262c"/>${tiles.join('')}</svg>`);

  const comps = [];
  for (let idx = 0; idx < ids.length; idx++) {
    const { p } = ids[idx];
    const b = await sharp(p).resize(cw - 20, ch - 20, { fit: 'inside', withoutEnlargement: true }).png().toBuffer();
    const m = await sharp(b).metadata();
    comps.push({
      input: b,
      left: (idx % cols) * cw + Math.round((cw - m.width) / 2),
      top: Math.floor(idx / cols) * ch + Math.round((ch - m.height) / 2),
    });
  }
  const outPath = path.join(ARTIFACT_DIR, outName);
  await sharp(bg).composite(comps).png().toFile(outPath);
  console.log(`Rendered ${ids.length} fish sprites -> ${outPath}`);
}

run().catch(e => { console.error(e); process.exit(1); });
