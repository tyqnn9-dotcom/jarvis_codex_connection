// Slices hero sail sprites (v3), cockpit interior base, and cockpit/float/oar sprite sheet
// into production transparent WebP assets and builds a dark-checkerboard visual audit sheet.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT, optimizeMap, extractAlphaSprite } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));

const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

async function cropAndExtract(srcFile, boxPct, destRel, opts = {}) {
  const srcPath = path.join(ARTIFACT_DIR, srcFile);
  const meta = await sharp(srcPath).metadata();
  const left = Math.round(meta.width * boxPct[0]);
  const top = Math.round(meta.height * boxPct[1]);
  const width = Math.min(meta.width - left, Math.round(meta.width * (boxPct[2] - boxPct[0])));
  const height = Math.min(meta.height - top, Math.round(meta.height * (boxPct[3] - boxPct[1])));

  const cropBuf = await sharp(srcPath).extract({ left, top, width, height }).png().toBuffer();
  const dest = path.join(ASSET_ROOT, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const sprite = await extractAlphaSprite(cropBuf, opts);
  const info = await sprite.webp({ quality: 90, alphaQuality: 94, effort: 5 }).toFile(dest);
  return { file: destRel, w: info.width, h: info.height, bytes: info.size };
}

async function run() {
  const results = [];

  // 1. Cockpit interior base (opaque 1024x1024 WebP)
  results.push(await optimizeMap(
    path.join(ARTIFACT_DIR, 'rowboat_cockpit_interior_1796549972671.jpg'),
    'cockpit/deck_base.webp',
    1024, 1024, 90
  ));

  // 2. Cockpit & Float Sheet (fishing_game_sprite_sheet_1796549971349.jpg)
  const S2 = 'fishing_game_sprite_sheet_1796549971349.jpg';
  results.push(await cropAndExtract(S2, [0.00, 0.00, 0.61, 0.49], 'cockpit/bow_overlay.webp', {
    threshold: 234, softRange: 28, maxW: 960, maxH: 540, pad: 4,
    cutInteriorNeutralWhite: true, interiorDist: 16, interiorMaxChroma: 6,
  }));
  results.push(await cropAndExtract(S2, [0.04, 0.50, 0.28, 0.99], 'cockpit/rod_reel.webp', {
    threshold: 234, softRange: 28, maxW: 320, maxH: 560, pad: 6,
    cutInteriorNeutralWhite: true, interiorDist: 22, interiorMaxChroma: 10,
  }));
  results.push(await cropAndExtract(S2, [0.30, 0.49, 0.52, 0.99], 'cockpit/landing_net.webp', {
    threshold: 232, softRange: 26, maxW: 320, maxH: 560, pad: 6,
    cutInteriorNeutralWhite: true, interiorDist: 38, interiorMaxChroma: 20,
  }));
  results.push(await cropAndExtract(S2, [0.64, 0.01, 0.745, 0.99], 'sprites/oar_left.webp', {
    threshold: 234, softRange: 26, maxW: 160, maxH: 640, pad: 6,
  }));
  results.push(await cropAndExtract(S2, [0.745, 0.01, 0.84, 0.99], 'sprites/oar_right.webp', {
    threshold: 234, softRange: 26, maxW: 160, maxH: 640, pad: 6,
  }));
  results.push(await cropAndExtract(S2, [0.84, 0.01, 0.98, 0.99], 'sprites/float_7mu.webp', {
    threshold: 234, softRange: 26, maxW: 160, maxH: 680, pad: 6,
  }));

  // 3. Hero Sail Sheet v3 (fishing_game_sprite_sheet_v3_1796549915926.jpg)
  const S1 = 'fishing_game_sprite_sheet_v3_1796549915926.jpg';
  results.push(await cropAndExtract(S1, [0.00, 0.00, 0.29, 1.00], 'sprites/boat_top.webp', {
    threshold: 234, softRange: 28, maxW: 384, maxH: 768, pad: 6,
    cutInteriorNeutralWhite: true, interiorDist: 16, interiorMaxChroma: 6,
  }));
  results.push(await cropAndExtract(S1, [0.38, 0.03, 0.65, 0.50], 'sprites/angler_top.webp', {
    threshold: 234, softRange: 26, maxW: 360, maxH: 360, pad: 6,
  }));
  results.push(await cropAndExtract(S1, [0.31, 0.51, 0.45, 0.98], 'sprites/otter_swim.webp', {
    threshold: 234, softRange: 26, maxW: 260, maxH: 420, pad: 6,
  }));
  results.push(await cropAndExtract(S1, [0.46, 0.52, 0.67, 0.98], 'sprites/otter_float.webp', {
    threshold: 234, softRange: 26, maxW: 320, maxH: 420, pad: 6,
  }));
  results.push(await cropAndExtract(S1, [0.71, 0.59, 0.855, 0.79], 'sprites/lotus_flower.webp', {
    threshold: 234, softRange: 26, maxW: 256, maxH: 256, pad: 6,
  }));
  results.push(await cropAndExtract(S1, [0.855, 0.60, 0.98, 0.79], 'sprites/lily_pad.webp', {
    threshold: 234, softRange: 26, maxW: 256, maxH: 256, pad: 6,
  }));
  results.push(await cropAndExtract(S1, [0.76, 0.785, 0.93, 0.97], 'sprites/maple_leaves.webp', {
    threshold: 234, softRange: 26, maxW: 256, maxH: 256, pad: 6,
    cutInteriorNeutralWhite: true, interiorDist: 28, interiorMaxChroma: 14,
  }));

  console.table(results);

  // Build dark-teal water audit composite sheet to visually inspect alpha cutouts for zero white halos!
  const alphaFiles = results.filter(r => r.file !== 'cockpit/deck_base.webp');
  const cols = 4, cellW = 340, cellH = 320;
  const rows = Math.ceil(alphaFiles.length / cols);
  const W = cols * cellW, H = rows * cellH;

  // Dark pond-water checkerboard background SVG
  const tiles = [];
  const ts = 24;
  for (let y = 0; y < H; y += ts) {
    for (let x = 0; x < W; x += ts) {
      if (((x / ts) + (y / ts)) % 2 === 0) {
        tiles.push(`<rect x="${x}" y="${y}" width="${ts}" height="${ts}" fill="#1a343b"/>`);
      }
    }
  }
  const bgSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#12262c"/>${tiles.join('')}</svg>`);

  const composites = [];
  for (let i = 0; i < alphaFiles.length; i++) {
    const r = alphaFiles[i];
    const col = i % cols, row = Math.floor(i / cols);
    const buf = await sharp(path.join(ASSET_ROOT, r.file))
      .resize(cellW - 28, cellH - 36, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();
    const m = await sharp(buf).metadata();
    composites.push({
      input: buf,
      left: col * cellW + Math.round((cellW - m.width) / 2),
      top: row * cellH + Math.round((cellH - 20 - m.height) / 2),
    });
  }

  const auditPath = path.join(ARTIFACT_DIR, 'audit_cockpit_and_sprites_alpha.png');
  await sharp(bgSvg).composite(composites).png().toFile(auditPath);
  console.log('Wrote alpha audit contact sheet:', auditPath);
}

run().catch(e => { console.error(e); process.exit(1); });
