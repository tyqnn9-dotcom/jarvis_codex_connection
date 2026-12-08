// Builds manifest.json for D:/antigravity/jarvis-duo/app/www/games/quiet-lake-assets
// indexing all 9 sailing maps, 9 horizon backdrops, cockpit layers + interactive hitbox coords,
// hero sprites, all 104 naturalist watercolor fish sprites, and all 19 studio stereo WAV tracks.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));

const BIOMES = [
  'jiangnan', 'mountain', 'yangtze', 'north', 'karst',
  'lingnan', 'plateau', 'yellowriver', 'dongting',
];

async function imgMeta(rel) {
  const full = path.join(ASSET_ROOT, rel);
  if (!fs.existsSync(full)) return null;
  const m = await sharp(full).metadata();
  return { file: rel, width: m.width, height: m.height, bytes: fs.statSync(full).size };
}

function fileMeta(rel) {
  const full = path.join(ASSET_ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return { file: rel, bytes: fs.statSync(full).size };
}

async function run() {
  const manifest = {
    schema: 'quiet-lake-assets/v1',
    generatedAt: new Date().toISOString(),
    artDirection: 'Studio Ghibli / Slackwater Hand-Painted Watercolor & Gouache',
    maps: {},
    cockpit: {
      layers: {},
      // Normalized [0..1] interactive hit zones on cockpit/deck_base.webp (1024x1024)
      hotspots: {
        depthDial: { cx: 0.34, cy: 0.258, r: 0.082, label: '调深黄铜表盘' },
        tensionBar: { x: 0.502, y: 0.218, w: 0.256, h: 0.080, label: '张力仪表槽' },
        tackleBox: { x: 0.10, y: 0.45, w: 0.39, h: 0.42, label: '钓线与浮漂工具箱' },
        lineSpools: [
          { idx: 0, lineNo: 0.8, cx: 0.218, cy: 0.752, r: 0.042, color: '#e2e6ea' },
          { idx: 1, lineNo: 1.5, cx: 0.264, cy: 0.728, r: 0.042, color: '#6cb89c' },
          { idx: 2, lineNo: 3.0, cx: 0.310, cy: 0.702, r: 0.042, color: '#e4a342' },
          { idx: 3, lineNo: 6.0, cx: 0.354, cy: 0.678, r: 0.042, color: '#c45b35' },
          { idx: 4, lineNo: 10.0, cx: 0.398, cy: 0.654, r: 0.042, color: '#d8b44c' },
        ],
        chumJar: { cx: 0.476, cy: 0.562, r: 0.078, label: '青瓷小米打窝罐' },
        rodDeckZone: { x: 0.52, y: 0.40, w: 0.34, h: 0.55, label: '鱼竿持握/提竿/遛鱼区' },
        landingNetZone: { x: 0.76, y: 0.50, w: 0.20, h: 0.42, label: '抄网上鱼区' },
      },
    },
    sprites: {},
    fish: [],
    audio: {
      ambience: {},
      sfx: {},
    },
    totals: {},
  };

  let totalBytes = 0;
  let totalFiles = 0;
  const track = obj => {
    if (!obj) return;
    totalBytes += obj.bytes || 0;
    totalFiles++;
  };

  for (const id of BIOMES) {
    const sail = await imgMeta(`maps/${id}_sail.webp`);
    const horizon = await imgMeta(`maps/${id}_horizon.webp`);
    track(sail); track(horizon);
    manifest.maps[id] = { sail, horizon };
  }

  for (const name of ['deck_base', 'bow_overlay', 'rod_reel', 'landing_net']) {
    const info = await imgMeta(`cockpit/${name}.webp`);
    track(info);
    manifest.cockpit.layers[name] = info;
  }

  for (const name of [
    'boat_top', 'angler_top', 'oar_left', 'oar_right', 'float_7mu',
    'otter_swim', 'otter_float', 'lotus_flower', 'lily_pad', 'maple_leaves',
  ]) {
    const info = await imgMeta(`sprites/${name}.webp`);
    track(info);
    manifest.sprites[name] = info;
  }

  const species = JSON.parse(fs.readFileSync('D:/antigravity/jarvis-duo/app/www/games/quiet-lake-data/species.json', 'utf8'));
  for (const sp of species) {
    const rel = `fish/sp_${String(sp.id).padStart(3, '0')}.webp`;
    const info = await imgMeta(rel);
    track(info);
    manifest.fish.push({ id: sp.id, name: sp.n, family: sp.fam, rarity: sp.r, ...info });
  }

  for (const id of BIOMES) {
    const info = fileMeta(`audio/amb_${id}.wav`);
    track(info);
    manifest.audio.ambience[id] = info;
  }
  for (const sfx of [
    'windline_loop', 'waterslice_loop', 'big_splash', 'rod_creak',
    'reel_click', 'cast_swish', 'float_plop', 'oar_stroke', 'line_snap', 'catch_chime',
  ]) {
    const info = fileMeta(`audio/sfx_${sfx}.wav`);
    track(info);
    manifest.audio.sfx[sfx] = info;
  }

  manifest.totals = {
    files: totalFiles,
    bytes: totalBytes,
    megabytes: +(totalBytes / (1024 * 1024)).toFixed(2),
    fishReady: manifest.fish.filter(f => !!f.file).length,
    fishTotal: species.length,
  };

  const outPath = path.join(ASSET_ROOT, 'manifest.json');
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2));
  console.log('Manifest written:', outPath);
  console.log('Totals:', manifest.totals);
}

run().catch(e => { console.error(e); process.exit(1); });
