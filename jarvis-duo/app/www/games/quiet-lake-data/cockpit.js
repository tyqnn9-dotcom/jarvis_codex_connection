// Studio Ghibli First-Person Wooden Boat Cockpit Renderer for Quiet Lake V0.2.41
// Zero-crop framing below the slim top console bar, seamless animated dark-emerald flanking lake water,
// unified bow-lantern lighting across cedar deck + tackle box + celadon jar + bamboo rod + woven landing net,
// and live illuminated brass depth dial, bronze tension/stamina slot & tappable 5-spool tackle box!

export function createBoatCockpit(canvas, assets) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { render() {}, hitTest() { return null; } };

  const SPOOL_LABELS = ['0.8', '2.0', '4.0', '6.0', '10'];
  const HOTSPOTS = {
    depthDial: { cx: 0.340, cy: 0.258, r: 0.080 },
    tensionSlot: { x: 0.502, y: 0.218, w: 0.256, h: 0.078 },
    spools: [
      { idx: 0, cx: 0.218, cy: 0.752, r: 0.044, color: '#eef4f8' },
      { idx: 1, cx: 0.264, cy: 0.728, r: 0.044, color: '#78d8b0' },
      { idx: 2, cx: 0.310, cy: 0.702, r: 0.044, color: '#f4c056' },
      { idx: 3, cx: 0.354, cy: 0.678, r: 0.044, color: '#e47448' },
      { idx: 4, cx: 0.398, cy: 0.654, r: 0.044, color: '#f8d864' },
    ],
    chumJar: { cx: 0.476, cy: 0.562, r: 0.076 },
    rodArea: { cx: 0.618, cy: 0.695 },
    netArea: { cx: 0.822, cy: 0.700, r: 0.115 },
  };

  let lastTransform = null;
  let reelAngle = 0;

  function normToCanvas(nx, ny, tr) {
    return { x: tr.ox + nx * tr.drawW, y: tr.oy + ny * tr.drawH };
  }

  function hitTest(clientX, clientY) {
    if (!lastTransform) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const tr = lastTransform;

    for (const sp of HOTSPOTS.spools) {
      const p = normToCanvas(sp.cx, sp.cy, tr);
      if (Math.hypot(x - p.x, y - p.y) <= Math.max(18, sp.r * tr.drawW * 0.96)) {
        return { type: 'line', idx: sp.idx };
      }
    }
    const jar = normToCanvas(HOTSPOTS.chumJar.cx, HOTSPOTS.chumJar.cy, tr);
    if (Math.hypot(x - jar.x, y - jar.y) <= Math.max(26, HOTSPOTS.chumJar.r * tr.drawW)) {
      return { type: 'chum' };
    }
    const dial = normToCanvas(HOTSPOTS.depthDial.cx, HOTSPOTS.depthDial.cy, tr);
    const dialR = Math.max(26, HOTSPOTS.depthDial.r * tr.drawW);
    if (Math.hypot(x - dial.x, y - dial.y) <= dialR) {
      return { type: 'depth', delta: x < dial.x ? -1 : 1 };
    }
    const net = normToCanvas(HOTSPOTS.netArea.cx, HOTSPOTS.netArea.cy, tr);
    if (Math.hypot(x - net.x, y - net.y) <= Math.max(36, HOTSPOTS.netArea.r * tr.drawW)) {
      return { type: 'net' };
    }
    return null;
  }

  function drawFlankingWater(W, H, t, phase) {
    // Rich painted dark-emerald lake water matching the outer edge of cockpit/deck_base.webp!
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (phase === 'night') {
      bg.addColorStop(0, '#0a1824');
      bg.addColorStop(1, '#07111a');
    } else if (phase === 'dusk') {
      bg.addColorStop(0, '#1e3236');
      bg.addColorStop(1, '#122126');
    } else {
      bg.addColorStop(0, '#1c4045');
      bg.addColorStop(1, '#112a2e');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Gentle living water-wave glints softly drifting past both flanks of the wooden hull
    ctx.save();
    ctx.lineCap = 'round';
    const colRGB = phase === 'night' ? '132, 174, 214' : phase === 'dusk' ? '234, 186, 134' : '150, 214, 206';
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? 0.10 : 0.90;
      const fx = ((side + Math.sin(i * 3.7 + t * 0.25) * 0.08 + 1) % 1) * W;
      const fy = (((i * 0.062) + t * 0.022) % 1) * H;
      const len = 24 + (i % 4) * 14;
      const alpha = (0.08 + 0.08 * Math.sin(t * 1.4 + i * 1.9));
      ctx.strokeStyle = `rgba(${colRGB}, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx - len * 0.5, fy);
      ctx.quadraticCurveTo(fx, fy - 3.5 * Math.sin(t * 1.6 + i), fx + len * 0.5, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function render({ dt, t, phase, boat, fishState, lineIdx, deckPtr, depthM = 3.0, maxDepthM = 12.0 }) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(rect.width * dpr), ch = Math.floor(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    ctx.save();
    ctx.scale(dpr, dpr);
    const W = rect.width, H = rect.height;

    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const tension = isFight ? fishState.tension : 0;
    const vibeX = isFight && tension > 0.40 ? (Math.random() - 0.5) * tension * 5.6 : 0;
    const vibeY = isFight && tension > 0.40 ? (Math.random() - 0.5) * tension * 3.6 : 0;
    const swayX = Math.sin(t * 1.05) * 1.6 + (boat.roll || 0) * 10 + vibeX * 0.35;
    const swayY = Math.cos(t * 1.35) * 1.0 + vibeY * 0.35;

    // 1. Living dark-emerald lake water surrounding the boat hull
    drawFlankingWater(W, H, t, phase);

    // 2. ZERO-CROP NATURAL-ASPECT FRAMING MEASURED DYNAMICALLY BELOW .console-bar!
    // Measures actual top bar bottom edge so brass depth dial & bronze tension slot NEVER overlap at ANY screen width!
    const topBarEl = canvas.parentElement?.querySelector('.console-bar');
    const topBarReserve = topBarEl && topBarEl.offsetHeight > 0
      ? Math.ceil(topBarEl.offsetTop + topBarEl.offsetHeight + 3)
      : (W < 560 ? 64 : 44);
    const availH = Math.max(150, H - topBarReserve);
    // Essential cockpit features span y = [0.160 .. 0.915] (span = 0.755) of 1024x1024 deck_base.webp
    const drawH = availH / 0.755;
    // Keep natural hull proportions so circles stay round & wide screens reveal serene flanking lake water!
    const drawW = Math.min(W * 1.02, Math.max(drawH * 1.15, W * 0.62));
    const ox = (W - drawW) * 0.5 + swayX;
    const oy = topBarReserve - 0.160 * drawH + swayY;
    lastTransform = { ox, oy, drawW, drawH, W, H };

    // 3. Hand-Painted Studio Wooden Rowboat Cockpit Deck Base
    const deckImg = assets?.readyImg('cockpit/deck_base.webp');
    if (deckImg) {
      ctx.drawImage(deckImg, ox, oy, drawW, drawH);

      // Softly feather left/right edges into the flanking lake water when hull doesn't touch screen borders!
      if (ox > 4) {
        const edgeCol = phase === 'night' ? '#091520' : phase === 'dusk' ? '#192a2e' : '#17363a';
        const fW = Math.min(44, drawW * 0.08);
        const lg = ctx.createLinearGradient(ox - 2, 0, ox + fW, 0);
        lg.addColorStop(0, edgeCol);
        lg.addColorStop(1, 'rgba(23, 54, 58, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(ox - 2, 0, fW + 2, H);

        const rg = ctx.createLinearGradient(ox + drawW + 2, 0, ox + drawW - fW, 0);
        rg.addColorStop(0, edgeCol);
        rg.addColorStop(1, 'rgba(23, 54, 58, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(ox + drawW - fW, 0, fW + 2, H);
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#4f311b'); g.addColorStop(1, '#2d1a0d');
      ctx.fillStyle = g; ctx.fillRect(ox, 0, drawW, H);
    }

    // 4. LIVE ILLUMINATED ANTIQUE BRASS DEPTH DIAL INSIDE TOP-LEFT THWART BEZEL (Tappable − / +!)
    {
      const dp = normToCanvas(HOTSPOTS.depthDial.cx, HOTSPOTS.depthDial.cy, lastTransform);
      const dr = Math.min(HOTSPOTS.depthDial.r * drawW, HOTSPOTS.depthDial.r * drawH) * 0.72;
      ctx.save();
      ctx.beginPath(); ctx.arc(dp.x, dp.y, dr, 0, Math.PI * 2);
      const dg = ctx.createRadialGradient(dp.x, dp.y - dr * 0.2, 2, dp.x, dp.y, dr);
      dg.addColorStop(0, '#2a3936'); dg.addColorStop(1, '#111918');
      ctx.fillStyle = dg; ctx.fill();

      ctx.strokeStyle = 'rgba(235, 202, 136, 0.56)';
      ctx.lineWidth = 1.2;
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * 0.75 + (k / 8) * Math.PI * 1.5;
        ctx.beginPath();
        ctx.moveTo(dp.x + Math.cos(a) * dr * 0.70, dp.y + Math.sin(a) * dr * 0.70);
        ctx.lineTo(dp.x + Math.cos(a) * dr * 0.90, dp.y + Math.sin(a) * dr * 0.90);
        ctx.stroke();
      }
      const ratio = Math.max(0, Math.min(1, depthM / Math.max(4, maxDepthM)));
      const na = Math.PI * 0.75 + ratio * Math.PI * 1.5;
      ctx.strokeStyle = '#ffd87e';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dp.x, dp.y);
      ctx.lineTo(dp.x + Math.cos(na) * dr * 0.68, dp.y + Math.sin(na) * dr * 0.68);
      ctx.stroke();
      ctx.fillStyle = '#ffd87e';
      ctx.beginPath(); ctx.arc(dp.x, dp.y, 2.5, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#f8efd8';
      ctx.font = `800 ${Math.max(9, Math.round(dr * 0.40))}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${depthM.toFixed(1)}m`, dp.x, dp.y + dr * 0.56);
      ctx.fillStyle = 'rgba(246, 224, 174, 0.65)';
      ctx.font = `700 ${Math.max(9, Math.round(dr * 0.36))}px sans-serif`;
      ctx.fillText('−', dp.x - dr * 0.58, dp.y + 4);
      ctx.fillText('+', dp.x + dr * 0.58, dp.y + 4);
      ctx.restore();
    }

    // 5. LIVE BRONZE TENSION & STAMINA GAUGE INSIDE TOP-RIGHT THWART SLOT!
    {
      const tl = normToCanvas(HOTSPOTS.tensionSlot.x, HOTSPOTS.tensionSlot.y, lastTransform);
      const sw = HOTSPOTS.tensionSlot.w * drawW;
      const sh = HOTSPOTS.tensionSlot.h * drawH;
      const pad = Math.max(4, sh * 0.18);
      const ix = tl.x + pad, iy = tl.y + pad, iw = sw - pad * 2, ih = sh - pad * 2;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 12, 8, 0.78)';
      ctx.fillRect(ix, iy, iw, ih);

      const tPct = isFight ? Math.max(0.04, Math.min(1, tension)) : (fishState.mode === 'waiting' || fishState.mode === 'bite' ? 0.06 : 0);
      const barH = isFight ? ih * 0.54 : ih;
      if (tPct > 0) {
        const tg = ctx.createLinearGradient(ix, 0, ix + iw, 0);
        tg.addColorStop(0, '#6ed8a0');
        tg.addColorStop(0.55, '#f2b844');
        tg.addColorStop(1, '#ef3c2d');
        ctx.fillStyle = tg;
        ctx.fillRect(ix, iy, iw * tPct, barH);
        if (tension > 0.75) {
          ctx.fillStyle = `rgba(255, 110, 88, ${0.26 + Math.sin(t * 22) * 0.22})`;
          ctx.fillRect(ix, iy, iw, barH);
        }
      }
      if (isFight) {
        const stamPct = Math.max(0, Math.min(1, fishState.stamina / Math.max(0.1, fishState.maxStamina)));
        ctx.fillStyle = '#4fb6d4';
        ctx.fillRect(ix, iy + barH + 2, iw * stamPct, Math.max(3, ih - barH - 2));
      }
      ctx.fillStyle = 'rgba(252, 242, 218, 0.94)';
      ctx.font = `800 ${Math.max(9.5, Math.round(ih * 0.44))}px -apple-system, sans-serif`;
      ctx.textAlign = 'right';
      const label = isFight
        ? `张力 ${Math.round(tension * 100)}% · 距 ${fishState.distance.toFixed(1)}m`
        : isNet
          ? '鱼已脱力 · 快抄网！'
          : (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite')
            ? '静候观漂'
            : '线组待命';
      ctx.fillText(label, ix + iw - 6, iy + ih * 0.68);
      ctx.restore();
    }

    // 6. DIEGETIC CARVED TAGS & ACTIVE RING ON ALL 5 LINE SPOOLS + CELADON CHUM JAR
    ctx.save();
    for (let i = 0; i < HOTSPOTS.spools.length; i++) {
      const sp = HOTSPOTS.spools[i];
      const p = normToCanvas(sp.cx, sp.cy, lastTransform);
      const r = Math.min(sp.r * drawW, sp.r * drawH);
      const active = i === lineIdx;
      if (active) {
        ctx.save();
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.96 + Math.sin(t * 4.2) * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = active ? 'rgba(246, 206, 114, 0.95)' : 'rgba(24, 15, 9, 0.76)';
      const tw = 24, th = 13;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(p.x - tw * 0.5, p.y + r * 0.66, tw, th, 4) : ctx.fillRect(p.x - tw * 0.5, p.y + r * 0.66, tw, th);
      ctx.fill();
      ctx.fillStyle = active ? '#241608' : '#efe2c6';
      ctx.font = '800 9px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(SPOOL_LABELS[i], p.x, p.y + r * 0.66 + 9.5);
    }

    {
      const jp = normToCanvas(HOTSPOTS.chumJar.cx, HOTSPOTS.chumJar.cy, lastTransform);
      const jr = Math.min(HOTSPOTS.chumJar.r * drawW, HOTSPOTS.chumJar.r * drawH);
      const chumOn = Date.now() < fishState.chumUntilMs;
      if (chumOn) {
        ctx.strokeStyle = `rgba(250, 218, 122, ${0.65 + Math.sin(t * 5) * 0.25})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(jp.x, jp.y, jr * 0.92, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = chumOn ? 'rgba(232, 182, 74, 0.94)' : 'rgba(24, 16, 10, 0.74)';
      const bw = 34, bh = 15;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(jp.x - bw * 0.5, jp.y + jr * 0.62, bw, bh, 5) : ctx.fillRect(jp.x - bw * 0.5, jp.y + jr * 0.62, bw, bh);
      ctx.fill();
      ctx.fillStyle = chumOn ? '#251708' : '#f0e4cc';
      ctx.font = '800 9.5px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(chumOn ? '诱鱼中' : '打窝', jp.x, jp.y + jr * 0.62 + 11);
    }
    ctx.restore();

    // 7. HAND-PAINTED WOVEN LANDING NET (cockpit/landing_net.webp) GROUNDED ON STARBOARD PLANKS!
    const netImg = assets?.readyImg('cockpit/landing_net.webp');
    if (netImg) {
      const np = normToCanvas(HOTSPOTS.netArea.cx, HOTSPOTS.netArea.cy, lastTransform);
      const netH = drawH * 0.38;
      const netW = netH * (netImg.naturalWidth / Math.max(1, netImg.naturalHeight));
      const netLift = isNet ? -Math.sin(t * 5.2) * 8 - 18 : 0;
      const netRot = isNet ? -0.18 + Math.sin(t * 4.4) * 0.06 : 0.04;

      // Grounded warm contact shadow onto cedar floorboards
      ctx.save();
      ctx.translate(np.x + 5, np.y + 8 + netLift * 0.25);
      ctx.rotate(netRot);
      ctx.fillStyle = 'rgba(20, 10, 4, 0.30)';
      ctx.shadowColor = 'rgba(18, 9, 3, 0.35)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(0, -netH * 0.12, netW * 0.42, netH * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(np.x, np.y + netLift);
      ctx.rotate(netRot);
      if (isNet) {
        ctx.shadowColor = 'rgba(255, 226, 128, 0.92)';
        ctx.shadowBlur = 22;
      } else {
        ctx.shadowColor = 'rgba(18, 9, 3, 0.45)';
        ctx.shadowBlur = 9; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 5;
      }
      ctx.drawImage(netImg, -netW * 0.5, -netH * 0.5, netW, netH);
      ctx.restore();
    }

    // 8. HAND-PAINTED INTERACTIVE BAMBOO FISHING ROD & ANTIQUE BRASS REEL (cockpit/rod_reel.webp)!
    const rodImg = assets?.readyImg('cockpit/rod_reel.webp');
    const rp = normToCanvas(HOTSPOTS.rodArea.cx, HOTSPOTS.rodArea.cy, lastTransform);
    const dragX = deckPtr?.active ? Math.max(-40, Math.min(40, deckPtr.dx * 0.40)) : 0;
    const dragY = deckPtr?.active ? Math.max(-30, Math.min(30, deckPtr.dy * 0.34)) : 0;
    const fightLean = isFight ? fishState.runDir * (0.15 + tension * 0.15) : 0;
    const rodRot = (dragX * 0.0065) + fightLean + Math.sin(t * 1.4) * 0.012;

    if (isFight && fishState.runDir === 0 && deckPtr?.active) reelAngle += dt * 16;
    else if (isFight && fishState.runDir !== 0) reelAngle -= dt * 9 * tension;
    else if (fishState.mode === 'casting') reelAngle += dt * 12;

    if (rodImg) {
      const rodH = drawH * 0.44;
      const rodW = rodH * (rodImg.naturalWidth / Math.max(1, rodImg.naturalHeight));
      ctx.save();
      ctx.translate(rp.x + dragX * 0.68 + vibeX, rp.y + dragY * 0.68 + vibeY);
      ctx.rotate(rodRot);
      if (deckPtr?.active) {
        ctx.shadowColor = 'rgba(255, 224, 134, 0.78)';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = 'rgba(18, 9, 3, 0.52)';
        ctx.shadowBlur = 11; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 6;
      }
      ctx.drawImage(rodImg, -rodW * 0.5, -rodH * 0.50, rodW, rodH);

      if (isFight || fishState.mode === 'casting') {
        const glintA = Math.abs(Math.sin(reelAngle)) * 0.62;
        ctx.fillStyle = `rgba(255, 240, 178, ${glintA.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(rodW * 0.18, -rodH * 0.06, 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 9. UNIFIED BOW-LANTERN WARM RADIANCE & TIME-OF-DAY ATMOSPHERE WASH ACROSS ENTIRE COCKPIT!
    // Applied LAST so cedar deck, tackle box, celadon jar, bamboo rod & woven net share ONE cohesive light source!
    if (phase === 'night' || phase === 'dusk') {
      ctx.save();
      ctx.fillStyle = phase === 'night' ? 'rgba(10, 20, 42, 0.34)' : 'rgba(54, 24, 10, 0.13)';
      ctx.fillRect(0, 0, W, H);
      const lamp = normToCanvas(0.50, 0.10, lastTransform);
      const flicker = 0.88 + Math.sin(t * 7.5) * 0.06 + Math.cos(t * 13.2) * 0.05;
      const lg = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y + drawH * 0.25, drawW * 0.56);
      lg.addColorStop(0, `rgba(255, 214, 124, ${(phase === 'night' ? 0.38 : 0.22) * flicker})`);
      lg.addColorStop(0.55, `rgba(248, 168, 72, ${(phase === 'night' ? 0.13 : 0.07) * flicker})`);
      lg.addColorStop(1, 'rgba(248, 168, 72, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  return { render, hitTest };
}
