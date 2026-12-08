// Museum-Grade Naturalist Watercolor Fish Specimen Renderer (All 104 Chinese Freshwater Species)
// Renders transparent WebP specimens (fish/sp_000..103.webp) with:
// - Smooth traveling sine-wave swimming body undulation in live aquariums
// - Authentic dark sepia-ink specimen silhouettes for undiscovered Encyclopedia entries
// - Automatic async repaint hook on static canvases (Encyclopedia, Catch Card, Inspector, Atlas Pill)

const _silCache = new Map();

function getSilhouetteCanvas(img, key) {
  let sc = _silCache.get(key);
  if (sc) return sc;
  sc = document.createElement('canvas');
  sc.width = img.naturalWidth || 256;
  sc.height = img.naturalHeight || 160;
  const sctx = sc.getContext('2d');
  if (sctx) {
    sctx.drawImage(img, 0, 0, sc.width, sc.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#5f5646';
    sctx.fillRect(0, 0, sc.width, sc.height);
  }
  if (_silCache.size > 320) _silCache.clear();
  _silCache.set(key, sc);
  return sc;
}

export function drawAnatomicalFish(g, sp, w, h, opts = {}) {
  if (!g || !sp) return;
  const assets = opts.assets || window._qlAssets;
  const locked = !!opts.locked;
  const swim = opts.swimPhase || 0;
  const swimAmp = opts.swimAmp || 0;
  // All 104 watercolor sprites natively face LEFT (head on left, tail on right).
  // When facing === 1 in aquarium (swimming right), mirror horizontally so head leads cleanly!
  // Static museum plates (facing omitted) show natural left-facing naturalist orientation.
  const flipRight = opts.facing === 1 && swimAmp > 0;
  const flipExplicit = opts.facing === 1 && opts.allowFlip === true;
  const mirrorX = flipRight || flipExplicit;

  const drawFallback = () => {
    const [cBack, cBelly] = locked ? ['#888072', '#a49c8e'] : (sp.c || ['#6b7c6e', '#e3e6dc']);
    g.save();
    g.translate(w * 0.5, h * 0.52);
    if (mirrorX) g.scale(-1, 1);
    const rx = w * 0.34, ry = h * 0.24;
    const grd = g.createLinearGradient(0, -ry, 0, ry);
    grd.addColorStop(0, cBack);
    grd.addColorStop(1, cBelly);
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(rx * 0.85, 0);
    g.lineTo(rx * 1.28, -ry * 0.68);
    g.lineTo(rx * 1.28, ry * 0.68);
    g.closePath();
    g.fill();
    g.restore();
  };

  if (!assets) {
    if (!opts.noClear) g.clearRect(0, 0, w, h);
    drawFallback();
    return;
  }

  // Trigger async repaint once WebP finishes decoding for static canvases (dex cards, catch card, pill)
  const onLoadRepaint = swimAmp > 0 ? null : () => {
    drawAnatomicalFish(g, sp, w, h, { ...opts, _repainted: true });
  };

  const img = assets.fishImg(sp, opts._repainted ? null : onLoadRepaint);
  if (!opts.noClear && swimAmp === 0) g.clearRect(0, 0, w, h);

  if (!img) {
    drawFallback();
    return;
  }

  const iw = img.naturalWidth || 320;
  const ih = img.naturalHeight || 180;
  const padX = w * 0.05;
  const padY = h * 0.06;
  const scale = Math.min((w - padX * 2) / iw, (h - padY * 2) / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const src = locked ? getSilhouetteCanvas(img, `${sp.id}|${img.src}`) : img;

  g.save();
  g.translate(w * 0.5, h * 0.52);
  if (mirrorX) g.scale(-1, 1);
  if (locked) g.globalAlpha = 0.44;

  if (swimAmp > 0.35) {
    // Organic living fish undulation: 7 vertical slices from head (left, rigid) to tail (right, flexing!)
    const slices = 7;
    const sw = iw / slices;
    const dsw = dw / slices;
    for (let i = 0; i < slices; i++) {
      const frac = i / (slices - 1); // 0 = nose, 1 = tail tip
      const flex = Math.sin(swim - frac * 2.55) * swimAmp * (0.12 + frac * frac * 0.88);
      const sx = i * sw;
      const dx = -dw * 0.5 + i * dsw;
      g.drawImage(src, sx, 0, sw + 0.6, ih, dx, -dh * 0.5 + flex, dsw + 0.7, dh);
    }
  } else {
    g.drawImage(src, -dw * 0.5, -dh * 0.5, dw, dh);
  }
  g.restore();
}
