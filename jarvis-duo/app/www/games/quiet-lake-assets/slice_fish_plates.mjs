// Smart 4x2 watercolor fish plate slicer with white-gutter valley detection + alpha defringing.
// Slices any generated fish_plate_XX*.jpg into 8 crisp transparent WebP sprites fish/sp_NNN.webp
// and generates a dark-checkerboard & parchment audit contact sheet!
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ASSET_ROOT, extractAlphaSprite } from './process_assets.mjs';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));
const ARTIFACT_DIR = process.env.JARVIS_ARTIFACT_DIR;
if (!ARTIFACT_DIR) throw new Error('Set JARVIS_ARTIFACT_DIR to the local artwork directory.');

// Optional per-plate exact file pins (when a newer unused edit attempt exists)
const FILE_PINS = {
  5: 'fish_plate_05_1796550688627.jpg',
  7: 'fish_plate_07_1796550688790.jpg',
};

// Optional per-plate row band overrides (fractions of image height) if a plate rendered extra rows
const ROW_OVERRIDES = {
  3: [[0.00, 0.38], [0.73, 1.00]],
  7: [[0.00, 0.38], [0.44, 0.72]],
};

// Optional per-plate exact 8-cell normalized boxes [x0, y0, x1, y1] (for non-4x2 layouts like 3x4)
const CELL_OVERRIDES = {
  5: [
    [0.00, 0.00, 0.34, 0.27], // 032 中华倒刺鲃 (R1C1)
    [0.34, 0.00, 0.67, 0.27], // 033 齐口裂腹鱼 (R1C2)
    [0.67, 0.00, 1.00, 0.27], // 034 重口裂腹鱼 (R1C3)
    [0.67, 0.27, 1.00, 0.51], // 035 白甲鱼     (R2C3)
    [0.00, 0.50, 0.34, 0.74], // 036 华鲮       (R3C1)
    [0.34, 0.50, 0.67, 0.74], // 037 土鲮       (R3C2 - blue-green diamond patch!)
    [0.67, 0.50, 1.00, 0.74], // 038 卷口鱼     (R3C3)
    [0.67, 0.74, 1.00, 1.00], // 039 抚仙金线鲃 (R4C3 - golden lateral line!)
  ],
  8: [
    [0.00, 0.02, 0.34, 0.36], // 056 罗非鱼
    [0.34, 0.02, 0.66, 0.36], // 057 星洲红鱼
    [0.65, 0.02, 1.00, 0.255], // 058 黄颡鱼
    [0.65, 0.30, 1.00, 0.515], // 059 瓦氏黄颡鱼
    [0.00, 0.44, 0.34, 0.68], // 060 长吻鮠
    [0.34, 0.44, 0.66, 0.68], // 061 乌苏里拟鲿
    [0.34, 0.735, 0.66, 0.93], // 062 斑鳠 (芝麻剑)
    [0.66, 0.72, 1.00, 0.93], // 063 大鳍鳠
  ],
  9: [
    [0.00, 0.00, 0.382, 0.268], // 064 丝尾鳠
    [0.378, 0.00, 0.718, 0.275], // 065 巨魾
    [0.712, 0.03, 1.00, 0.26], // 066 中华纹胸鮡
    [0.59, 0.305, 1.00, 0.49], // 067 大口鲇
    [0.00, 0.50, 0.49, 0.72], // 068 怀头鲇
    [0.00, 0.74, 0.49, 0.95], // 069 胡子鲶
    [0.60, 0.52, 1.00, 0.72], // 070 乌鳢
    [0.62, 0.75, 1.00, 0.95], // 071 斑鳢
  ],
  10: [
    [0.00, 0.02, 0.44, 0.27], // 072 月鳢 (七星鱼)
    [0.00, 0.27, 0.50, 0.51], // 073 白斑狗鱼
    [0.50, 0.02, 1.00, 0.27], // 074 黑斑狗鱼
    [0.55, 0.27, 1.00, 0.51], // 075 哲罗鲑
    [0.00, 0.52, 0.36, 0.74], // 076 细鳞鲑
    [0.35, 0.51, 0.67, 0.75], // 077 黑龙江茴鱼
    [0.67, 0.52, 1.00, 0.74], // 078 大马哈鱼
    [0.67, 0.75, 1.00, 0.99], // 079 虹鳟
  ],
  11: [
    [0.00, 0.00, 0.49, 0.28], // 080 金鳟
    [0.50, 0.02, 1.00, 0.27], // 081 江鳕
    [0.00, 0.28, 0.50, 0.50], // 082 中华鲟
    [0.50, 0.28, 1.00, 0.50], // 083 长江鲟
    [0.00, 0.50, 0.50, 0.75], // 084 达氏鳇
    [0.50, 0.50, 1.00, 0.75], // 085 施氏鲟
    [0.00, 0.76, 0.50, 0.99], // 086 日本鳗鲡
    [0.50, 0.76, 1.00, 0.99], // 087 花鳗鲡
  ],
  12: [
    [0.02, 0.05, 0.49, 0.21], // 088 黄鳝
    [0.52, 0.06, 0.99, 0.21], // 089 中华刺鳅
    [0.02, 0.28, 0.49, 0.43], // 090 大刺鳅
    [0.55, 0.26, 0.99, 0.45], // 091 泥鳅
    [0.02, 0.48, 0.40, 0.67], // 092 中华沙鳅
    [0.02, 0.73, 0.36, 0.92], // 093 沙塘鳢
    [0.36, 0.73, 0.70, 0.92], // 094 大银鱼
    [0.70, 0.72, 0.99, 0.92], // 095 暗纹东方鲀
  ],
  13: [
    [0.01, 0.05, 0.34, 0.36, true], // 096 叉尾斗鱼 (mirror horizontally -> face LEFT!)
    [0.34, 0.05, 0.67, 0.31],       // 097 刀鲚
    [0.69, 0.04, 0.98, 0.22],       // 098 爬岩鳅
    [0.67, 0.215, 0.99, 0.40],      // 099 长薄鳅
    [0.01, 0.45, 0.34, 0.72],       // 100 青海湖裸鲤
    [0.34, 0.45, 0.67, 0.72],       // 101 花斑裸鲤
    [0.67, 0.46, 0.99, 0.72],       // 102 极边扁咽齿鱼
    [0.67, 0.71, 0.99, 0.96],       // 103 北方铜鱼
  ],
};

function findLatestPlate(plateNum) {
  if (FILE_PINS[plateNum]) {
    const pinned = path.join(ARTIFACT_DIR, FILE_PINS[plateNum]);
    if (fs.existsSync(pinned)) return pinned;
  }
  const prefix = `fish_plate_${String(plateNum).padStart(2, '0')}`;
  const files = fs.readdirSync(ARTIFACT_DIR)
    .filter(f => f.startsWith(prefix) && (f.endsWith('.jpg') || f.endsWith('.png')))
    .map(f => ({ f, m: fs.statSync(path.join(ARTIFACT_DIR, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  return files.length ? path.join(ARTIFACT_DIR, files[0].f) : null;
}

// Find the cleanest white-gutter split near targetIdx within +/- searchRadius
function findCleanValley(profile, targetIdx, searchRadius) {
  const lo = Math.max(0, Math.floor(targetIdx - searchRadius));
  const hi = Math.min(profile.length - 1, Math.ceil(targetIdx + searchRadius));
  let bestVal = Infinity;
  let bestIdx = Math.round(targetIdx);
  // Prefer zero-ink valleys closest to targetIdx
  for (let i = lo; i <= hi; i++) {
    const score = profile[i] + Math.abs(i - targetIdx) * 0.0005;
    if (score < bestVal) {
      bestVal = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export async function smartSlicePlate(platePath, startId, plateNum = 0) {
  const { data, info } = await sharp(platePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;

  if (CELL_OVERRIDES[plateNum]) {
    const results = [];
    const boxes = CELL_OVERRIDES[plateNum];
    for (let idx = 0; idx < boxes.length; idx++) {
      const [fx0, fy0, fx1, fy1, doFlop] = boxes[idx];
      const left = Math.round(W * fx0), top = Math.round(H * fy0);
      const width = Math.max(2, Math.round(W * (fx1 - fx0)));
      const height = Math.max(2, Math.round(H * (fy1 - fy0)));
      const id = startId + idx;
      let cellPipeline = sharp(platePath).extract({ left, top, width, height });
      if (doFlop) cellPipeline = cellPipeline.flop();
      const cellBuf = await cellPipeline.png().toBuffer();
      const destRel = `fish/sp_${String(id).padStart(3, '0')}.webp`;
      const dest = path.join(ASSET_ROOT, destRel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const sprite = await extractAlphaSprite(cellBuf, {
        threshold: 234, softRange: 28, maxW: 400, maxH: 256, pad: 6, keepLargestComponent: true,
      });
      const outInfo = await sprite.webp({ quality: 88, alphaQuality: 92, effort: 5 }).toFile(dest);
      results.push({ id, file: destRel, w: outInfo.width, h: outInfo.height, bytes: outInfo.size });
    }
    return results;
  }

  let rowBounds;
  if (ROW_OVERRIDES[plateNum]) {
    rowBounds = ROW_OVERRIDES[plateNum].map(([a, b]) => [Math.round(H * a), Math.round(H * b)]);
  } else {
    // Row ink density profile (count non-white pixels per row)
    const rowInk = new Float64Array(H);
    for (let y = 0; y < H; y++) {
      let cnt = 0;
      const base = y * W * 3;
      for (let x = 0; x < W; x++) {
        const o = base + x * 3;
        if (data[o] < 238 || data[o + 1] < 238 || data[o + 2] < 238) cnt++;
      }
      rowInk[y] = cnt;
    }

    const midY = findCleanValley(rowInk, H * 0.5, H * 0.14);
    rowBounds = [
      [0, midY],
      [midY, H],
    ];
  }

  const results = [];
  for (let r = 0; r < 2; r++) {
    const [y0, y1] = rowBounds[r];
    const colInk = new Float64Array(W);
    for (let x = 0; x < W; x++) {
      let cnt = 0;
      for (let y = y0; y < y1; y++) {
        const o = (y * W + x) * 3;
        if (data[o] < 238 || data[o + 1] < 238 || data[o + 2] < 238) cnt++;
      }
      colInk[x] = cnt;
    }

    const c1 = findCleanValley(colInk, W * 0.25, W * 0.08);
    const c2 = findCleanValley(colInk, W * 0.50, W * 0.08);
    const c3 = findCleanValley(colInk, W * 0.75, W * 0.08);
    const colBounds = [
      [0, c1],
      [c1, c2],
      [c2, c3],
      [c3, W],
    ];

    for (let c = 0; c < 4; c++) {
      const [x0, x1] = colBounds[c];
      const id = startId + r * 4 + c;
      // Trim 6px inside internal boundaries to strip any thin divider lines cleanly
      const insetL = c === 0 ? 2 : 6;
      const insetR = c === 3 ? 2 : 6;
      const insetT = r === 0 ? 2 : 6;
      const insetB = r === 1 ? 2 : 6;
      const left = Math.min(W - 2, x0 + insetL);
      const top = Math.min(H - 2, y0 + insetT);
      const width = Math.max(2, (x1 - insetR) - left);
      const height = Math.max(2, (y1 - insetB) - top);
      const cellBuf = await sharp(platePath)
        .extract({ left, top, width, height })
        .png()
        .toBuffer();

      const destRel = `fish/sp_${String(id).padStart(3, '0')}.webp`;
      const dest = path.join(ASSET_ROOT, destRel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const sprite = await extractAlphaSprite(cellBuf, {
        threshold: 234,
        softRange: 28,
        maxW: 400,
        maxH: 256,
        pad: 6,
        keepLargestComponent: true,
      });
      const outInfo = await sprite.webp({ quality: 88, alphaQuality: 92, effort: 5 }).toFile(dest);
      results.push({ id, file: destRel, w: outInfo.width, h: outInfo.height, bytes: outInfo.size });
    }
  }
  return results;
}

async function run() {
  const args = process.argv.slice(2).map(Number).filter(n => n >= 1 && n <= 13);
  const plates = args.length ? args : Array.from({ length: 13 }, (_, i) => i + 1);
  const all = [];
  for (const p of plates) {
    const src = findLatestPlate(p);
    if (!src) {
      console.log(`Plate ${p}: not yet generated, skipping.`);
      continue;
    }
    const startId = (p - 1) * 8;
    const res = await smartSlicePlate(src, startId, p);
    console.log(`Plate ${String(p).padStart(2, '0')} (${path.basename(src)}) -> sliced ${res.length} sprites (${startId}..${startId + 7})`);
    all.push(...res);
  }
  if (all.length) {
    const totalKB = (all.reduce((a, b) => a + b.bytes, 0) / 1024).toFixed(1);
    console.log(`Total sliced: ${all.length} fish sprites, ${totalKB} KB`);
  }
}

run().catch(e => { console.error(e); process.exit(1); });
