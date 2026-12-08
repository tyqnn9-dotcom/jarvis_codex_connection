// 5 Progressive Unlockable Live Animated Ecological Aquariums (我的鱼缸)
export const TANK_DEFS = [
  { id: 0, name: '青苔溪流缸', unlockSpecies: 0,  cap: 6, bgMap: 'mountain', bgTop: '#245d63', bgBot: '#0f2d34', sand: '#8b7f5e', plant: '#3f7c54', desc: '初始解锁 · 清浅鹅卵石溪缸' },
  { id: 1, name: '翠竹莲影缸', unlockSpecies: 5,  cap: 6, bgMap: 'jiangnan', bgTop: '#1f5e56', bgBot: '#0d2c2b', sand: '#7a7858', plant: '#4d8c4a', desc: '收录 5 种鱼解锁 · 江南浮莲原生缸' },
  { id: 2, name: '沉木深潭缸', unlockSpecies: 14, cap: 7, bgMap: 'yangtze',  bgTop: '#1c4a58', bgBot: '#0c202c', sand: '#6c5c44', plant: '#3b6d4e', desc: '收录 14 种鱼解锁 · 古木乱石造景缸' },
  { id: 3, name: '喀斯特碧缸', unlockSpecies: 28, cap: 7, bgMap: 'karst',    bgTop: '#1b6b6e', bgBot: '#0c3038', sand: '#a09880', plant: '#378260', desc: '收录 28 种鱼解锁 · 溶洞灰岩清泉缸' },
  { id: 4, name: '巨物生态大缸', unlockSpecies: 45, cap: 8, bgMap: 'north',    bgTop: '#143b5a', bgBot: '#08182b', sand: '#5a6368', plant: '#2f655c', desc: '收录 45 种鱼解锁 · 深渊全景大缸' },
];

export function createAquariumController({ container, SPECIES, drawFish, getTanks, getUnlockedSpeciesCount, onFeedFish, onFeedTank, onMoveFish, onReleaseFish, onClose }) {
  let activeTank = 0;
  let selectedUid = null;
  let releaseArmedUid = null;
  let open = false;
  let rafId = 0;
  let lastTs = 0;

  // Live swimming physics per fish uid
  const swimmers = new Map();
  const pellets = [];
  const bubbles = Array.from({ length: 22 }, (_, i) => ({
    x: (i * 47 + 19) % 100 / 100,
    y: (i * 31) % 100 / 100,
    r: 1.5 + (i % 4) * 0.9,
    vy: 0.06 + (i % 5) * 0.02,
    ph: i * 1.1,
  }));

  container.innerHTML = `
    <div class="aq-sheet">
      <div class="aq-head">
        <div class="aq-title-wrap">
          <h2 class="aq-title">我的鱼缸</h2>
          <span class="aq-sub">点击鱼儿可喂食成长、转移鱼缸或放生</span>
        </div>
        <button class="aq-close" type="button">返回湖面</button>
      </div>
      <div class="aq-tabs"></div>
      <div class="aq-stage-wrap">
        <canvas class="aq-canvas" width="600" height="270"></canvas>
        <div class="aq-empty" hidden>这座鱼缸还是空的，去垂钓并选择「放入鱼缸」吧。</div>
        <div class="aq-top-actions">
          <button class="aq-feed-all" type="button">撒一把鱼粮</button>
        </div>
      </div>
      <div class="aq-roster"></div>
      <div class="aq-inspector" hidden>
        <div class="aq-ins-left">
          <canvas class="aq-ins-art" width="128" height="72"></canvas>
          <div class="aq-ins-info">
            <div class="aq-ins-name"></div>
            <div class="aq-ins-meta"></div>
            <div class="aq-grow-bar"><div class="aq-grow-fill"></div></div>
          </div>
        </div>
        <div class="aq-ins-btns">
          <button class="aq-btn primary" data-aq="feed" type="button">喂食成长</button>
          <button class="aq-btn" data-aq="move" type="button">移缸</button>
          <button class="aq-btn danger" data-aq="release" type="button">放生</button>
        </div>
      </div>
      <div class="aq-move-bar" hidden></div>
    </div>
  `;

  const closeBtn = container.querySelector('.aq-close');
  const tabsEl = container.querySelector('.aq-tabs');
  const canvas = container.querySelector('.aq-canvas');
  const ctx = canvas.getContext('2d');
  const emptyEl = container.querySelector('.aq-empty');
  const feedAllBtn = container.querySelector('.aq-feed-all');
  const rosterEl = container.querySelector('.aq-roster');
  const insEl = container.querySelector('.aq-inspector');
  const insArt = container.querySelector('.aq-ins-art');
  const insName = container.querySelector('.aq-ins-name');
  const insMeta = container.querySelector('.aq-ins-meta');
  const growFill = container.querySelector('.aq-grow-fill');
  const feedBtn = container.querySelector('[data-aq="feed"]');
  const moveBtn = container.querySelector('[data-aq="move"]');
  const relBtn = container.querySelector('[data-aq="release"]');
  const moveBar = container.querySelector('.aq-move-bar');

  const findSpecies = id => SPECIES.find(x => x.id === id) || SPECIES[0];
  const isTankUnlocked = idx => getUnlockedSpeciesCount() >= TANK_DEFS[idx].unlockSpecies;
  const fishInTank = idx => getTanks().filter(f => f.t === idx);

  function renderTabs() {
    tabsEl.innerHTML = '';
    const spCount = getUnlockedSpeciesCount();
    TANK_DEFS.forEach((td, i) => {
      const unlocked = spCount >= td.unlockSpecies;
      const cnt = fishInTank(i).length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aq-tab' + (i === activeTank ? ' active' : '') + (unlocked ? '' : ' locked');
      b.textContent = unlocked ? `${i + 1}·${td.name} (${cnt}/${td.cap})` : `缸${i + 1} · ${td.unlockSpecies}种解锁`;
      b.disabled = !unlocked;
      b.addEventListener('click', () => {
        activeTank = i;
        selectedUid = null;
        releaseArmedUid = null;
        moveBar.hidden = true;
        refresh();
      });
      tabsEl.appendChild(b);
    });
  }

  function renderRoster() {
    const list = fishInTank(activeTank);
    emptyEl.hidden = list.length > 0;
    rosterEl.innerHTML = '';
    for (const f of list) {
      const sp = findSpecies(f.id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'aq-chip' + (f.uid === selectedUid ? ' active' : '');
      chip.dataset.uid = String(f.uid);
      chip.textContent = `${sp.n} ${(f.mm / 10).toFixed(1)}cm`;
      chip.addEventListener('click', () => selectFish(f.uid));
      rosterEl.appendChild(chip);
    }
    if (selectedUid && !list.some(f => f.uid === selectedUid)) {
      selectedUid = null;
    }
    renderInspector();
  }

  function selectFish(uid) {
    selectedUid = uid;
    releaseArmedUid = null;
    moveBar.hidden = true;
    renderRoster();
  }

  function renderInspector() {
    const f = getTanks().find(x => x.uid === selectedUid && x.t === activeTank);
    if (!f) {
      insEl.hidden = true;
      moveBar.hidden = true;
      return;
    }
    const sp = findSpecies(f.id);
    const curCm = f.mm / 10;
    const capCm = sp.cm[2];
    const pct = Math.min(100, Math.round((curCm / capCm) * 100));
    insEl.hidden = false;
    drawFish(insArt.getContext('2d'), sp, insArt.width, insArt.height, {});
    insName.textContent = `${sp.n} · ${sp.fam}`;
    const atCap = curCm >= capCm - 0.05;
    insMeta.textContent = `当前 ${curCm.toFixed(1)} cm / 上限 ${capCm.toFixed(0)} cm · 已喂 ${f.fc} 次${atCap ? '（已达体长上限）' : ''}`;
    growFill.style.width = pct + '%';
    feedBtn.disabled = atCap;
    feedBtn.textContent = atCap ? '已达上限' : '喂食成长';
    relBtn.textContent = releaseArmedUid === f.uid ? '再点确认放生' : '放生';
  }

  function dropPellets(count, targetX) {
    for (let i = 0; i < count; i++) {
      pellets.push({
        x: targetX != null ? Math.max(0.1, Math.min(0.9, targetX + (Math.random() - 0.5) * 0.14)) : 0.18 + Math.random() * 0.64,
        y: 0.08 + Math.random() * 0.05,
        vy: 0.055 + Math.random() * 0.035,
        eaten: false,
      });
    }
  }

  function ensureSwimmers() {
    const list = fishInTank(activeTank);
    const keep = new Set();
    for (const f of list) {
      keep.add(f.uid);
      if (!swimmers.has(f.uid)) {
        const sp = findSpecies(f.id);
        const depthBias = sp.d[0] >= 5 ? 0.68 : sp.d[1] <= 4 ? 0.30 : 0.50;
        swimmers.set(f.uid, {
          x: 0.18 + Math.random() * 0.64,
          y: Math.max(0.20, Math.min(0.80, depthBias + (Math.random() - 0.5) * 0.22)),
          vx: (Math.random() > 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.045),
          vy: (Math.random() - 0.5) * 0.015,
          facing: 1,
          phase: Math.random() * Math.PI * 2,
          turnT: 1.5 + Math.random() * 3.0,
          pulse: 0,
        });
      }
    }
    for (const k of swimmers.keys()) if (!keep.has(k)) swimmers.delete(k);
  }

  function drawTank(ts) {
    if (!open) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const t = ts * 0.001;
    const td = TANK_DEFS[activeTank];
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Water gradient backdrop + subtle studio biome ecology backdrop glaze!
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, td.bgTop);
    bg.addColorStop(1, td.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const bgImg = window._qlAssets?.readyImg(`maps/${td.bgMap}_horizon.webp`);
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.drawImage(bgImg, 0, 0, w, h);
      ctx.restore();
    }

    // Sunlit caustic shafts from top surface
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const sx = w * (0.12 + i * 0.20) + Math.sin(t * 0.6 + i) * 18;
      const g = ctx.createLinearGradient(sx, 0, sx + 32, h * 0.78);
      g.addColorStop(0, 'rgba(220, 250, 240, 0.14)');
      g.addColorStop(1, 'rgba(220, 250, 240, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx - 24, 0); ctx.lineTo(sx + 24, 0);
      ctx.lineTo(sx + 62, h * 0.82); ctx.lineTo(sx - 4, h * 0.82);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Background aquatic plants & scape rocks
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const px = w * (0.06 + i * 0.11);
      const ph = h * (0.34 + (i % 3) * 0.14);
      const sway = Math.sin(t * 1.4 + i * 0.9) * 10;
      ctx.strokeStyle = td.plant;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 6 - (i % 2) * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, h - 18);
      ctx.quadraticCurveTo(px + sway * 0.5, h - ph * 0.55, px + sway, h - ph);
      ctx.stroke();
    }
    ctx.restore();

    // Sandy gravel substrate & stones
    const sub = ctx.createLinearGradient(0, h - 34, 0, h);
    sub.addColorStop(0, td.sand);
    sub.addColorStop(1, '#3b3528');
    ctx.fillStyle = sub;
    ctx.beginPath();
    ctx.moveTo(0, h - 22);
    ctx.quadraticCurveTo(w * 0.25, h - 30, w * 0.52, h - 22);
    ctx.quadraticCurveTo(w * 0.78, h - 16, w, h - 26);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

    // Rising bubbles
    ctx.fillStyle = 'rgba(225, 248, 252, 0.32)';
    for (const b of bubbles) {
      b.y -= b.vy * dt;
      if (b.y < 0.04) b.y = 0.92;
      const bx = b.x * w + Math.sin(t * 2 + b.ph) * 4;
      ctx.beginPath(); ctx.arc(bx, b.y * h, b.r, 0, Math.PI * 2); ctx.fill();
    }

    // Feed pellets falling slowly
    for (let i = pellets.length - 1; i >= 0; i--) {
      const p = pellets[i];
      p.y += p.vy * dt;
      ctx.fillStyle = '#e8b454';
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 3.2, 0, Math.PI * 2); ctx.fill();
      if (p.eaten || p.y > 0.88) pellets.splice(i, 1);
    }

    // Live swimming fish in tank (scaled proportionally to real cm!)
    ensureSwimmers();
    const list = fishInTank(activeTank);
    for (const f of list) {
      const sp = findSpecies(f.id);
      const sw = swimmers.get(f.uid);
      if (!sw) continue;

      // Chase nearest feed pellet if available!
      let targetPellet = null, bestPD = 0.35;
      for (const p of pellets) {
        if (p.eaten) continue;
        const d = Math.hypot(p.x - sw.x, p.y - sw.y);
        if (d < bestPD) { bestPD = d; targetPellet = p; }
      }
      if (targetPellet) {
        const dx = targetPellet.x - sw.x, dy = targetPellet.y - sw.y;
        const d = Math.hypot(dx, dy) || 0.01;
        sw.vx += (dx / d) * 0.25 * dt;
        sw.vy += (dy / d) * 0.25 * dt;
        if (d < 0.045) { targetPellet.eaten = true; sw.pulse = 1.0; }
      } else {
        sw.turnT -= dt;
        if (sw.turnT <= 0) {
          sw.turnT = 2.0 + Math.random() * 3.5;
          sw.vx = (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.055);
          sw.vy = (Math.random() - 0.5) * 0.025;
        }
      }
      const maxV = targetPellet ? 0.16 : 0.095;
      const v = Math.hypot(sw.vx, sw.vy);
      if (v > maxV) { sw.vx = (sw.vx / v) * maxV; sw.vy = (sw.vy / v) * maxV; }
      sw.x += sw.vx * dt; sw.y += sw.vy * dt;
      if (sw.x < 0.11) { sw.x = 0.11; sw.vx = Math.abs(sw.vx); }
      if (sw.x > 0.89) { sw.x = 0.89; sw.vx = -Math.abs(sw.vx); }
      if (sw.y < 0.18) { sw.y = 0.18; sw.vy = Math.abs(sw.vy); }
      if (sw.y > 0.80) { sw.y = 0.80; sw.vy = -Math.abs(sw.vy); }
      if (Math.abs(sw.vx) > 0.006) sw.facing = sw.vx >= 0 ? 1 : -1;
      sw.phase += dt * (4.5 + v * 48);
      sw.pulse = Math.max(0, sw.pulse - dt * 1.6);

      // Visual pixel size grows noticeably with real cm (log-sqrt scale so 6cm minnows and 180cm sturgeons both look great!)
      const cm = f.mm / 10;
      const drawW = Math.round(52 + Math.pow(Math.min(cm, 240), 0.58) * 5.8);
      const drawH = Math.round(drawW * 0.58);
      const cx = sw.x * w, cy = sw.y * h;
      sw.hitX = cx; sw.hitY = cy; sw.hitR = Math.max(26, drawW * 0.48);

      if (f.uid === selectedUid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 232, 152, 0.88)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, drawW * 0.52, drawH * 0.54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (sw.pulse > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 238, 168, ${(sw.pulse * 0.8).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + (1 - sw.pulse) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(cx - drawW * 0.5, cy - drawH * 0.5);
      drawFish(ctx, sp, drawW, drawH, { swimPhase: sw.phase, swimAmp: drawH * 0.075, facing: sw.facing });
      ctx.restore();
    }

    // Top surface waterline highlight
    ctx.fillStyle = 'rgba(225, 250, 248, 0.22)';
    ctx.fillRect(0, 0, w, 4);

    rafId = requestAnimationFrame(drawTank);
  }

  // Click directly on a swimming fish in the aquarium!
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    let best = null, bestD = 999;
    for (const f of fishInTank(activeTank)) {
      const sw = swimmers.get(f.uid);
      if (!sw) continue;
      const d = Math.hypot(x - sw.hitX, y - sw.hitY);
      if (d < sw.hitR && d < bestD) { bestD = d; best = f; }
    }
    if (best) selectFish(best.uid);
  });

  feedAllBtn.addEventListener('click', () => {
    if (!fishInTank(activeTank).length) return;
    dropPellets(7, null);
    onFeedTank(activeTank);
    refresh();
  });
  feedBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    const sw = swimmers.get(selectedUid);
    dropPellets(3, sw ? sw.x : 0.5);
    if (sw) sw.pulse = 1.0;
    onFeedFish(selectedUid);
    refresh();
  });
  moveBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    moveBar.hidden = !moveBar.hidden;
    if (!moveBar.hidden) {
      moveBar.innerHTML = '<span class="aq-move-lbl">移入鱼缸：</span>';
      TANK_DEFS.forEach((td, i) => {
        if (i === activeTank) return;
        const unlocked = isTankUnlocked(i);
        const cnt = fishInTank(i).length;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'aq-btn';
        b.disabled = !unlocked || cnt >= td.cap;
        b.textContent = !unlocked ? `缸${i + 1}未解锁` : cnt >= td.cap ? `缸${i + 1}已满` : `缸${i + 1}·${td.name} (${cnt}/${td.cap})`;
        b.addEventListener('click', () => {
          onMoveFish(selectedUid, i);
          activeTank = i;
          moveBar.hidden = true;
          refresh();
        });
        moveBar.appendChild(b);
      });
    }
  });
  relBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    if (releaseArmedUid !== selectedUid) {
      releaseArmedUid = selectedUid;
      renderInspector();
      return;
    }
    const uid = selectedUid;
    selectedUid = null;
    releaseArmedUid = null;
    onReleaseFish(uid);
    refresh();
  });
  closeBtn.addEventListener('click', () => hide());
  container.addEventListener('click', e => { if (e.target === container) hide(); });

  function refresh() {
    renderTabs();
    renderRoster();
  }
  function show(targetTank) {
    if (typeof targetTank === 'number' && isTankUnlocked(targetTank)) activeTank = targetTank;
    open = true;
    container.classList.add('open');
    refresh();
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(drawTank);
  }
  function hide() {
    open = false;
    container.classList.remove('open');
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    onClose?.();
  }

  return { show, hide, refresh, isOpen: () => open };
}
