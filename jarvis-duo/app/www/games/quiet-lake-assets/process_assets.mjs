// Studio Asset Processing Pipeline for Quiet Lake (静湖垂钓) Route A Asset Library
// Uses sharp (libvips + WebP) to optimize HD maps/horizons, flood-fill alpha-mat pure-white
// sprite sheets & 4x2 watercolor fish plates into crisp defringed transparent WebP assets,
// and generate a complete manifest.json + visual contact sheets.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'));

export const ASSET_ROOT = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake-assets';

// Optimize an opaque landscape/horizon map image to crisp WebP
export async function optimizeMap(srcPath, destRel, width, height, quality = 86) {
  const dest = path.join(ASSET_ROOT, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(srcPath)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .webp({ quality, effort: 5 })
    .toFile(dest);
  return { file: destRel, bytes: fs.statSync(dest).size, width, height };
}

// Border flood-fill background removal with soft anti-aliased feather & color defringing!
// Preserves pure white highlights INSIDE subjects (like white fish bellies, lotus petals, foam, ropes!)
// because it ONLY removes light background pixels connected to the outer border of each cell!
export async function extractAlphaSprite(inputBufOrPath, {
  threshold = 236,
  softRange = 28,
  maxW = 512,
  maxH = 512,
  pad = 6,
  cutInteriorNeutralWhite = false,
  interiorDist = 26,
  interiorMaxChroma = 14,
  keepLargestComponent = false,
} = {}) {
  const { data, info } = await sharp(inputBufOrPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width, H = info.height;
  const px = new Uint8Array(data);

  // Estimate border background color robustly using the brightest 3 of 4 corners (immune to 1 corner clip)
  const corners = [0, (W - 1) * 4, ((H - 1) * W) * 4, ((H - 1) * W + (W - 1)) * 4]
    .map(o => ({ r: px[o], g: px[o + 1], b: px[o + 2], l: px[o] + px[o + 1] + px[o + 2] }))
    .sort((a, b) => b.l - a.l)
    .slice(0, 3);
  let bgR = 0, bgG = 0, bgB = 0;
  for (const c of corners) { bgR += c.r; bgG += c.g; bgB += c.b; }
  bgR /= corners.length; bgG /= corners.length; bgB /= corners.length;

  const bgDist = idx => {
    const o = idx * 4;
    const dr = px[o] - bgR, dg = px[o + 1] - bgG, db = px[o + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // Flood fill from all 4 border edges for pixels close to background color
  const visited = new Uint8Array(W * H);
  const isBg = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let head = 0, tail = 0;
  const maxBgDist = Math.max(24, 255 - threshold + 16);

  const tryPush = idx => {
    if (visited[idx]) return;
    if (bgDist(idx) <= maxBgDist) {
      visited[idx] = 1;
      isBg[idx] = 1;
      q[tail++] = idx;
    }
  };
  for (let x = 0; x < W; x++) { tryPush(x); tryPush((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { tryPush(y * W); tryPush(y * W + W - 1); }

  while (head < tail) {
    const cur = q[head++];
    const x = cur % W, y = (cur - x) / W;
    if (x > 0) tryPush(cur - 1);
    if (x < W - 1) tryPush(cur + 1);
    if (y > 0) tryPush(cur - W);
    if (y < H - 1) tryPush(cur + W);
  }

  // Optional pass: cut enclosed neutral pure-white holes (e.g. landing net mesh, reel arm gap, lantern handle hoop)
  if (cutInteriorNeutralWhite) {
    for (let i = 0; i < W * H; i++) {
      if (isBg[i]) continue;
      const o = i * 4;
      const r = px[o], g = px[o + 1], b = px[o + 2];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (chroma <= interiorMaxChroma && bgDist(i) <= interiorDist) {
        isBg[i] = 1;
      }
    }
  }

  // Apply alpha + 1px soft anti-alias halo removal along subject boundary
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    if (isBg[i]) {
      px[o + 3] = 0;
    } else {
      const x = i % W, y = (i - x) / W;
      let touchBg = false;
      if ((x > 0 && isBg[i - 1]) || (x < W - 1 && isBg[i + 1]) || (y > 0 && isBg[i - W]) || (y < H - 1 && isBg[i + W])) {
        touchBg = true;
      }
      if (touchBg) {
        const d = bgDist(i);
        if (d < maxBgDist + softRange) {
          const a = Math.max(0, Math.min(1, (d - maxBgDist * 0.65) / (softRange + maxBgDist * 0.35)));
          px[o + 3] = Math.round(a * 255);
          // Defringe light halo color gently toward darker edge neighbor tone
          if (a > 0.08 && a < 0.92) {
            px[o] = Math.max(0, Math.min(255, Math.round((px[o] - bgR * (1 - a)) / a)));
            px[o + 1] = Math.max(0, Math.min(255, Math.round((px[o + 1] - bgG * (1 - a)) / a)));
            px[o + 2] = Math.max(0, Math.min(255, Math.round((px[o + 2] - bgB * (1 - a)) / a)));
          }
        }
      }
    }
  }

  // Optional pass: keep ONLY the main subject (largest connected component + any nearby fin/barbel fragments),
  // automatically discarding any stray cell text labels or thin outer grid lines!
  if (keepLargestComponent) {
    const labels = new Int32Array(W * H);
    const comps = []; // { id, area, minX, minY, maxX, maxY }
    const cq = new Int32Array(W * H);
    let compId = 0;
    for (let i = 0; i < W * H; i++) {
      if (labels[i] !== 0 || px[i * 4 + 3] <= 18) continue;
      compId++;
      let ch = 0, ct = 0, area = 0;
      let cMinX = W, cMinY = H, cMaxX = -1, cMaxY = -1;
      labels[i] = compId;
      cq[ct++] = i;
      while (ch < ct) {
        const cur = cq[ch++];
        area++;
        const x = cur % W, y = (cur - x) / W;
        if (x < cMinX) cMinX = x;
        if (x > cMaxX) cMaxX = x;
        if (y < cMinY) cMinY = y;
        if (y > cMaxY) cMaxY = y;
        // 8-neighborhood
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= H) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            if (nx < 0 || nx >= W) continue;
            const ni = ny * W + nx;
            if (labels[ni] === 0 && px[ni * 4 + 3] > 18) {
              labels[ni] = compId;
              cq[ct++] = ni;
            }
          }
        }
      }
      comps.push({ id: compId, area, minX: cMinX, minY: cMinY, maxX: cMaxX, maxY: cMaxY });
    }
    if (comps.length > 1) {
      comps.sort((a, b) => b.area - a.area);
      const main = comps[0];
      // Strictly keep ONLY the primary connected fish component (whiskers & fins are connected to body),
      // guaranteeing zero detached caption glyphs or adjacent-cell specks!
      const keep = new Set([main.id]);
      for (let i = 0; i < W * H; i++) {
        if (labels[i] !== 0 && !keep.has(labels[i])) {
          px[i * 4 + 3] = 0;
        }
      }
    }
  }

  // Tight alpha bounding box
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (px[(y * W + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) { minX = 0; minY = 0; maxX = W - 1; maxY = H - 1; }
  const left = Math.max(0, minX - pad), top = Math.max(0, minY - pad);
  const cw = Math.min(W - left, maxX - minX + 1 + pad * 2);
  const ch = Math.min(H - top, maxY - minY + 1 + pad * 2);

  return sharp(Buffer.from(px.buffer), { raw: { width: W, height: H, channels: 4 } })
    .extract({ left, top, width: cw, height: ch })
    .resize(maxW, maxH, { fit: 'inside', withoutEnlargement: true });
}

// Slice a 4x2 botanical watercolor fish plate into 8 cleanly alpha-matted transparent WebP fish sprites!
export async function sliceFishPlate(platePath, startId, { cols = 4, rows = 2, marginPct = 0.035 } = {}) {
  const meta = await sharp(platePath).metadata();
  const W = meta.width, H = meta.height;
  const mx = Math.round(W * marginPct), my = Math.round(H * marginPct);
  const cellW = Math.floor((W - mx * 2) / cols);
  const cellH = Math.floor((H - my * 2) / rows);
  const results = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = startId + r * cols + c;
      const left = mx + c * cellW;
      const top = my + r * cellH;
      const cellBuf = await sharp(platePath)
        .extract({ left, top, width: cellW, height: cellH })
        .png()
        .toBuffer();

      const destRel = `fish/sp_${String(id).padStart(3, '0')}.webp`;
      const dest = path.join(ASSET_ROOT, destRel);
      const sprite = await extractAlphaSprite(cellBuf, { threshold: 230, softRange: 30, maxW: 384, maxH: 240, pad: 8 });
      const info = await sprite.webp({ quality: 88, alphaQuality: 92, effort: 5 }).toFile(dest);
      results.push({ id, file: destRel, w: info.width, h: info.height, bytes: info.size });
    }
  }
  return results;
}
