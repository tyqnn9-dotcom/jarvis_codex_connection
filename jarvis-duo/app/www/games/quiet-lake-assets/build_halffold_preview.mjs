// Composites our ACTUAL production WebP assets into a 9:16 Half-Fold iPhone Duo preview
// proving exact layer registration (horizon + bow overlay + 7-mu float | deck base + rod/reel + net).
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

async function run() {
  const W = 780, H_TOP = 640, H_HINGE = 24, H_BOT = 640;
  const TOTAL_H = H_TOP + H_HINGE + H_BOT;

  // Upper half: Jiangnan horizon + 7-mu float + foreground wooden bow overlay
  const horizonBuf = await sharp(path.join(ASSET_ROOT, 'maps/jiangnan_horizon.webp'))
    .resize(W, H_TOP, { fit: 'cover', position: 'centre' })
    .png().toBuffer();
  const floatBuf = await sharp(path.join(ASSET_ROOT, 'sprites/float_7mu.webp'))
    .resize({ height: 185 })
    .png().toBuffer();
  const floatMeta = await sharp(floatBuf).metadata();
  const bowBuf = await sharp(path.join(ASSET_ROOT, 'cockpit/bow_overlay.webp'))
    .resize({ width: Math.round(W * 0.92) })
    .png().toBuffer();
  const bowMeta = await sharp(bowBuf).metadata();

  // Lower half: Cockpit deck base + rod/reel + landing net resting on cedar planks
  const deckBuf = await sharp(path.join(ASSET_ROOT, 'cockpit/deck_base.webp'))
    .resize(W, H_BOT, { fit: 'cover', position: 'centre' })
    .png().toBuffer();
  const rodBuf = await sharp(path.join(ASSET_ROOT, 'cockpit/rod_reel.webp'))
    .resize({ height: 320 })
    .png().toBuffer();
  const netBuf = await sharp(path.join(ASSET_ROOT, 'cockpit/landing_net.webp'))
    .resize({ height: 270 })
    .png().toBuffer();

  // Subtle metallic hinge divider SVG
  const hingeSvg = Buffer.from(
    `<svg width="${W}" height="${H_HINGE}" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1a1612"/>
        <stop offset="50%" stop-color="#3c3329"/>
        <stop offset="100%" stop-color="#120f0c"/>
      </linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
      <rect x="${Math.round(W * 0.42)}" y="9" width="${Math.round(W * 0.16)}" height="6" rx="3" fill="#6b5c4a"/>
    </svg>`
  );

  // Subtle concentric water ripples around float
  const rippleSvg = Buffer.from(
    `<svg width="160" height="48" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="24" rx="58" ry="13" fill="none" stroke="rgba(255,248,220,0.45)" stroke-width="2"/>
      <ellipse cx="80" cy="24" rx="34" ry="7.5" fill="none" stroke="rgba(255,252,235,0.68)" stroke-width="2"/>
      <ellipse cx="80" cy="24" rx="14" ry="3.5" fill="none" stroke="rgba(255,255,245,0.85)" stroke-width="2"/>
    </svg>`
  );

  const outPath = path.join(ARTIFACT_DIR, 'showcase_halffold_asset_assembly.jpg');
  await sharp({ create: { width: W, height: TOTAL_H, channels: 4, background: '#141210' } })
    .composite([
      { input: horizonBuf, left: 0, top: 0 },
      { input: rippleSvg, left: Math.round(W * 0.56 - 80), top: 342 },
      { input: floatBuf, left: Math.round(W * 0.56 - floatMeta.width / 2), top: 224 },
      { input: bowBuf, left: Math.round((W - bowMeta.width) / 2), top: H_TOP - bowMeta.height + 28 },
      { input: hingeSvg, left: 0, top: H_TOP },
      { input: deckBuf, left: 0, top: H_TOP + H_HINGE },
      { input: rodBuf, left: Math.round(W * 0.54), top: H_TOP + H_HINGE + 275 },
      { input: netBuf, left: Math.round(W * 0.76), top: H_TOP + H_HINGE + 310 },
    ])
    .jpeg({ quality: 92 })
    .toFile(outPath);
  console.log('Wrote half-fold live asset assembly preview:', outPath);
}

run().catch(e => { console.error(e); process.exit(1); });
