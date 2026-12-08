// Procedural Hand-Painted PBR Texture & Smooth Normal-Map Array (8 layers x 256x256 WebGL2 TEXTURE_2D_ARRAY)
// Pre-bakes smooth Sobel tangent normals (zero 2x2 dFdx pixelation!) + roughness + soft AO for Slackwater-grade art!

export function createPaintedAtlas(gl) {
  const TS = 256, LAYERS = 8;
  const albAll = new Uint8Array(TS * TS * 4 * LAYERS);
  const nrmAll = new Uint8Array(TS * TS * 4 * LAYERS);

  const cA = document.createElement('canvas'); cA.width = TS; cA.height = TS;
  const cH = document.createElement('canvas'); cH.width = TS; cH.height = TS;
  const gA = cA.getContext('2d', { willReadFrequently: true });
  const gH = cH.getContext('2d', { willReadFrequently: true });

  let seed = 918273645;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const hash = (ix, iy, p) => {
    const x = ((ix % p) + p) % p, y = ((iy % p) + p) % p;
    const h = Math.sin(x * 127.1 + y * 311.7 + p * 17.3) * 43758.5453;
    return h - Math.floor(h);
  };
  const tileNoise = (u, v, freq) => {
    const x = u * freq, y = v * freq;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, freq), b = hash(ix + 1, iy, freq);
    const c = hash(ix, iy + 1, freq), d = hash(ix + 1, iy + 1, freq);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };
  const tileFbm = (u, v, bf) =>
    tileNoise(u, v, bf) * 0.54 + tileNoise(u, v, bf * 2) * 0.28 +
    tileNoise(u, v, bf * 4) * 0.12 + tileNoise(u, v, bf * 8) * 0.06;

  function bakeLayer(layerIdx, fn, overlayFn = null, bumpStrength = 2.0) {
    const imgA = gA.createImageData(TS, TS);
    const imgH = gH.createImageData(TS, TS);
    const dA = imgA.data, dH = imgH.data;
    const roughArr = new Float32Array(TS * TS);
    for (let y = 0; y < TS; y++) {
      const v = y / TS;
      for (let x = 0; x < TS; x++) {
        const u = x / TS;
        const [r, g, b, h, rough] = fn(u, v);
        const idx = y * TS + x, i = idx * 4;
        dA[i] = Math.max(0, Math.min(255, r * 255)) | 0;
        dA[i + 1] = Math.max(0, Math.min(255, g * 255)) | 0;
        dA[i + 2] = Math.max(0, Math.min(255, b * 255)) | 0;
        dA[i + 3] = 255;
        const hv = Math.max(0, Math.min(255, h * 255)) | 0;
        dH[i] = hv; dH[i + 1] = hv; dH[i + 2] = hv; dH[i + 3] = 255;
        roughArr[idx] = rough;
      }
    }
    gA.putImageData(imgA, 0, 0);
    gH.putImageData(imgH, 0, 0);
    if (overlayFn) overlayFn(gA, gH);

    const aPix = gA.getImageData(0, 0, TS, TS).data;
    const hPix = gH.getImageData(0, 0, TS, TS).data;
    const off = layerIdx * TS * TS * 4;
    albAll.set(aPix, off);

    // Smooth 3x3 Sobel filter on wrapped height map -> silky smooth tangent-space normals (zero pixel quad artifacts!)
    const hAt = (x, y) => hPix[(((y + TS) & 255) * TS + ((x + TS) & 255)) * 4] / 255;
    for (let y = 0; y < TS; y++) {
      for (let x = 0; x < TS; x++) {
        const tl = hAt(x-1, y-1), tc = hAt(x, y-1), tr = hAt(x+1, y-1);
        const ml = hAt(x-1, y),   mc = hAt(x, y),   mr = hAt(x+1, y);
        const bl = hAt(x-1, y+1), bc = hAt(x, y+1), br = hAt(x+1, y+1);
        const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * bumpStrength;
        const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * bumpStrength;
        const inv = 1 / Math.hypot(dx, dy, 1);
        const nx = (-dx * inv) * 0.5 + 0.5;
        const ny = (-dy * inv) * 0.5 + 0.5;
        const idx = y * TS + x, o = off + idx * 4;
        nrmAll[o] = Math.max(0, Math.min(255, nx * 255)) | 0;
        nrmAll[o + 1] = Math.max(0, Math.min(255, ny * 255)) | 0;
        nrmAll[o + 2] = Math.max(0, Math.min(255, roughArr[idx] * 255)) | 0;
        nrmAll[o + 3] = Math.max(0, Math.min(255, (0.76 + mc * 0.24) * 255)) | 0;
      }
    }
  }

  // Layer 0: Smooth Warm Hand-Painted Cedar Boat Planks (soft woodgrain & gentle caulked plank seams!)
  bakeLayer(0, (u, v) => {
    const py = v * 5, pIdx = Math.floor(py), pf = py - pIdx;
    const seam = Math.min(1, Math.min(pf, 1 - pf) / 0.055);
    const pTone = 0.90 + hash(pIdx, 3, 16) * 0.16;
    const warp = tileFbm(u * 0.5, v * 1.5, 4) * 0.28;
    const rings = Math.sin((v * 18 + warp * 10 + pIdx * 1.4) * Math.PI) * 0.5 + 0.5;
    const grain = tileFbm(u * 1.5, v * 0.5, 6);
    const gm = rings * 0.40 + grain * 0.60;
    const c = (0.82 + gm * 0.18) * pTone * (0.68 + 0.32 * seam);
    return [c * 1.03, c * 0.96, c * 0.87, 0.35 + seam * (0.35 + gm * 0.25), 0.52 + (1 - seam) * 0.32];
  }, null, 1.4);

  // Layer 1: Smooth Watercolor Painterly Granite/Stone & Velvety Moss (NO harsh black contour cracks!)
  bakeLayer(1, (u, v) => {
    const n1 = tileFbm(u, v, 4), n2 = tileFbm(u + 0.37, v + 0.61, 8);
    const strata = Math.sin((v * 4 + n1 * 1.8) * Math.PI) * 0.5 + 0.5;
    const softDip = tileFbm(u + 0.13, v + 0.41, 4);
    const mossFleck = Math.max(0, n2 - 0.62) * 0.85;
    const base = 0.78 + n1 * 0.18 + strata * 0.08 + (softDip - 0.5) * 0.12;
    return [base + mossFleck * 0.04, base + mossFleck * 0.11, base * 0.96, 0.30 + n1 * 0.45 + n2 * 0.25, 0.78];
  }, null, 1.8);

  // Layer 2: Soft Rippled Lakebed Sand + Smooth Painted River Pebbles
  bakeLayer(2, (u, v) => {
    const n = tileFbm(u, v, 4), fine = tileFbm(u, v, 12);
    const ripple = Math.sin((u * 5 + v * 2 + n * 2.0) * Math.PI * 2) * 0.5 + 0.5;
    const base = 0.78 + ripple * 0.12 + (n - 0.5) * 0.18 + (fine - 0.5) * 0.06;
    return [base * 1.02, base * 0.99, base * 0.92, 0.42 + ripple * 0.20 + fine * 0.12, 0.86];
  }, (ga, gh) => {
    for (let i = 0; i < 150; i++) {
      const px = rnd() * TS, py = rnd() * TS;
      const rx = 3.2 + rnd() * 9.5, ry = rx * (0.58 + rnd() * 0.38), rot = rnd() * Math.PI;
      const v = 148 + Math.floor(rnd() * 74), w = Math.floor((rnd() - 0.35) * 26);
      const colA = `rgba(${Math.min(244, v + w)},${Math.min(240, v + Math.floor(w * 0.5))},${Math.max(104, v - w)},0.78)`;
      for (const dx of [-TS, 0, TS]) for (const dy of [-TS, 0, TS]) {
        const cx = px + dx, cy = py + dy;
        if (cx < -14 || cx > TS + 14 || cy < -14 || cy > TS + 14) continue;
        ga.save(); ga.translate(cx, cy); ga.rotate(rot);
        ga.fillStyle = 'rgba(38,34,26,0.22)'; ga.beginPath(); ga.ellipse(1.5, 2, rx, ry, 0, 0, Math.PI * 2); ga.fill();
        ga.fillStyle = colA; ga.beginPath(); ga.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ga.fill();
        ga.restore();
        gh.save(); gh.translate(cx, cy); gh.rotate(rot);
        const hg = gh.createRadialGradient(0, 0, 1, 0, 0, rx);
        hg.addColorStop(0, 'rgba(235,235,235,0.8)'); hg.addColorStop(1, 'rgba(130,130,130,0)');
        gh.fillStyle = hg; gh.beginPath(); gh.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); gh.fill();
        gh.restore();
      }
    }
  }, 1.3);

  // Layer 3: Silky Veined Lotus / Lily Pad (u=radius 0..1, v=angle 0..1)
  bakeLayer(3, (u, v) => {
    const r = u;
    const vein = Math.pow(Math.abs(Math.sin(v * Math.PI * 14)), 12);
    const subVein = Math.pow(Math.abs(Math.sin((v * 28 + r * 2.0) * Math.PI)), 10) * 0.38;
    const mottle = tileFbm(u * 2, v * 2, 4);
    const rim = Math.max(0, (r - 0.85) / 0.15);
    const ctr = Math.max(0, 1 - r * 3.0);
    return [
      0.80 + ctr * 0.20 + (vein + subVein) * 0.14 + rim * 0.10 + (mottle - 0.5) * 0.12,
      0.92 + ctr * 0.08 + (vein + subVein) * 0.10 - rim * 0.05 + (mottle - 0.5) * 0.10,
      0.74 + (vein + subVein) * 0.05 - rim * 0.08 + (mottle - 0.5) * 0.08,
      0.52 + vein * 0.22 + subVein * 0.10 + rim * 0.14,
      0.38,
    ];
  }, null, 1.1);

  // Layer 4: Fine Hand-Woven Straw Hat & Bamboo Basket Weave
  bakeLayer(4, (u, v) => {
    const strand = 0.5 + 0.5 * Math.cos(u * Math.PI * 22) * Math.cos(v * Math.PI * 22);
    const n = tileFbm(u, v, 6);
    const val = 0.82 + strand * 0.16 + (n - 0.5) * 0.10;
    return [val * 1.03, val * 0.98, val * 0.88, 0.42 + strand * 0.38, 0.74];
  }, null, 1.2);

  // Layer 5: Soft Painterly Ghibli Brushstroke Foliage (smooth organic leaf clouds, ZERO blocky noise!)
  bakeLayer(5, (u, v) => {
    const n1 = tileFbm(u, v, 4), n2 = tileFbm(u, v, 8);
    const base = 0.76 + n1 * 0.20 + (n2 - 0.5) * 0.12;
    return [base * 0.96, base * 1.04, base * 0.93, 0.40 + n1 * 0.38 + n2 * 0.16, 0.76];
  }, (ga, gh) => {
    for (let i = 0; i < 180; i++) {
      const px = rnd() * TS, py = rnd() * TS;
      const len = 10 + rnd() * 16, wid = 6 + rnd() * 9, rot = rnd() * Math.PI * 2;
      const sh = 168 + Math.floor(rnd() * 76);
      for (const dx of [-TS, 0, TS]) for (const dy of [-TS, 0, TS]) {
        const cx = px + dx, cy = py + dy;
        if (cx < -22 || cx > TS + 22 || cy < -22 || cy > TS + 22) continue;
        ga.save(); ga.translate(cx, cy); ga.rotate(rot);
        const lg = ga.createRadialGradient(-len * 0.2, -wid * 0.2, 1, 0, 0, len);
        lg.addColorStop(0, `rgba(${Math.floor(sh * 0.92)},${Math.min(255, Math.floor(sh * 1.08))},${Math.floor(sh * 0.86)},0.65)`);
        lg.addColorStop(1, `rgba(${Math.floor(sh * 0.72)},${Math.floor(sh * 0.90)},${Math.floor(sh * 0.68)},0)`);
        ga.fillStyle = lg; ga.beginPath(); ga.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2); ga.fill();
        ga.restore();
        gh.save(); gh.translate(cx, cy); gh.rotate(rot);
        const hg = gh.createRadialGradient(0, 0, 1, 0, 0, len);
        hg.addColorStop(0, 'rgba(225,225,225,0.55)'); hg.addColorStop(1, 'rgba(130,130,130,0)');
        gh.fillStyle = hg; gh.beginPath(); gh.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2); gh.fill();
        gh.restore();
      }
    }
  }, 1.4);

  // Layer 6: Silky Subtle Fish Scale Shimmer (smooth pearl-iridescence, NO noisy dark lines!)
  bakeLayer(6, (u, v) => {
    const row = Math.floor(v * 12), fx = (u * 16 + (row % 2) * 0.5) % 1, fy = (v * 12) % 1;
    const d = Math.hypot(fx - 0.5, (fy - 0.25) * 0.9);
    const body = Math.max(0, 1 - d * 1.45);
    const val = 0.90 + body * 0.12;
    return [val, val * 1.01, val * 1.02, 0.52 + body * 0.22, 0.28];
  }, null, 0.8);

  // Layer 7: Soft Bark / Linen Cloth / Paper Lantern Texture
  bakeLayer(7, (u, v) => {
    const f1 = tileFbm(u * 2.0, v * 0.5, 5), f2 = tileFbm(u * 0.6, v * 2.0, 5);
    const ridges = Math.sin((u * 12 + f1 * 4) * Math.PI) * 0.5 + 0.5;
    const val = 0.80 + ridges * 0.14 + (f2 - 0.5) * 0.14;
    return [val * 1.01, val * 0.98, val * 0.94, 0.40 + ridges * 0.32 + f2 * 0.14, 0.82];
  }, null, 1.3);

  function uploadArray(pixels) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, TS, TS, LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return tex;
  }

  return {
    albedo: uploadArray(albAll),
    bump: uploadArray(nrmAll),
  };
}
