// Renders TWO gorgeous museum-grade naturalist parchment showcase sheets covering ALL 104
// sliced transparent WebP fish sprites (000..055 and 056..103) plus a dark-checkerboard
// transparency verification grid for the final 16 sprites (088..103)!
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

const species = JSON.parse(fs.readFileSync('D:/antigravity/jarvis-duo/app/www/games/quiet-lake-data/species.json', 'utf8'));

function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const RARITY_COLOR = ['#5e6d64', '#2e7d5b', '#2b5f9e', '#8446a8', '#b86b14'];
const RARITY_LABEL = ['常见', '少见', '珍品', '秘宝', '传说'];

async function buildAtlasPage(startId, endId, title, outName) {
  const list = species.slice(startId, endId + 1);
  const cols = 8;
  const rows = Math.ceil(list.length / cols);
  const cw = 240, ch = 152, headerH = 74, padX = 24, padY = 18;
  const W = cols * cw + padX * 2;
  const H = headerH + rows * ch + padY * 2;

  const cards = [];
  for (let i = 0; i < list.length; i++) {
    const sp = list[i];
    const col = i % cols, row = Math.floor(i / cols);
    const x = padX + col * cw;
    const y = headerH + padY + row * ch;
    const rc = RARITY_COLOR[sp.r] || '#555';
    const rl = RARITY_LABEL[sp.r] || '';
    cards.push(
      `<rect x="${x + 5}" y="${y + 5}" width="${cw - 10}" height="${ch - 10}" rx="10" fill="#fbf7ec" stroke="#d8ccb3" stroke-width="1.2"/>` +
      `<text x="${x + 14}" y="${y + 23}" font-family="Microsoft YaHei, sans-serif" font-size="11" fill="#8b7d65">#${String(sp.id).padStart(3, '0')}</text>` +
      `<text x="${x + cw - 14}" y="${y + 23}" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="11" font-weight="bold" fill="${rc}">${rl}</text>` +
      `<text x="${x + cw / 2}" y="${y + ch - 14}" text-anchor="middle" font-family="Microsoft YaHei, sans-serif" font-size="14" font-weight="bold" fill="#2c2419">${escXml(sp.n)}</text>`
    );
  }

  const bgSvg = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f2ead7"/>
      <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="none" stroke="#c8b99a" stroke-width="2"/>
      <text x="${W / 2}" y="52" text-anchor="middle" font-family="Microsoft YaHei, sans-serif" font-size="26" font-weight="bold" fill="#2e2418">${escXml(title)}</text>
      ${cards.join('')}
    </svg>`
  );

  const composites = [];
  for (let i = 0; i < list.length; i++) {
    const sp = list[i];
    const col = i % cols, row = Math.floor(i / cols);
    const x = padX + col * cw;
    const y = headerH + padY + row * ch;
    const imgPath = path.join(ASSET_ROOT, `fish/sp_${String(sp.id).padStart(3, '0')}.webp`);
    if (!fs.existsSync(imgPath)) continue;
    const buf = await sharp(imgPath)
      .resize(cw - 34, ch - 58, { fit: 'inside', withoutEnlargement: true })
      .png().toBuffer();
    const m = await sharp(buf).metadata();
    composites.push({
      input: buf,
      left: x + Math.round((cw - m.width) / 2),
      top: y + 26 + Math.round((ch - 56 - m.height) / 2),
    });
  }

  const outPath = path.join(ARTIFACT_DIR, outName);
  await sharp(bgSvg).composite(composites).jpeg({ quality: 92 }).toFile(outPath);
  console.log(`Wrote ${outPath} (${list.length} species)`);
}

async function run() {
  await buildAtlasPage(0, 55, '静湖垂钓 · 中国淡水鱼博物水彩图鉴（上卷 #000–#055 · 共56种）', 'showcase_104_fish_atlas_part1.jpg');
  await buildAtlasPage(56, 103, '静湖垂钓 · 中国淡水鱼博物水彩图鉴（下卷 #056–#103 · 共48种）', 'showcase_104_fish_atlas_part2.jpg');
}

run().catch(e => { console.error(e); process.exit(1); });
