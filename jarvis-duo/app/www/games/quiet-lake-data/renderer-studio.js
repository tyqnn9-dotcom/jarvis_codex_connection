// Studio Ghibli HD Expansive Multi-Zone Living Renderer for Quiet Lake V0.2.41
// Features:
// - Expansive ~6x navigable lake area with real-time GPU bathymetric depth shading (shallow sunlit shoals -> deep trenches)
// - Cohesive painterly zone-specific underwater terrain features (weed beds, sunken timber/pilings, pebble shoals, mossy reefs, grotto springs, abyss contours)
// - Habitat-accurate visible underwater fish patrolling their native terrain zones
// - Translucent antique parchment-jade ecological bathymetry mini-map in Sailing Mode
// - Dynamic per-zone Studio Ghibli eye-level horizons + smooth position/heading panoramic panning in Half-Fold Mode!

import { createWaterFX } from './water-fx.js';

export function createPondRenderer3D(canvas, MAPS, SPECIES, assets) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const waterFX = createWaterFX();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const CAUSTIC_TINT = {
    jiangnan:    [0.88, 0.98, 0.84],
    mountain:    [0.72, 1.00, 0.92],
    yangtze:     [0.82, 0.92, 0.98],
    north:       [0.72, 0.92, 1.00],
    karst:       [0.64, 1.00, 0.92],
    lingnan:     [0.92, 0.98, 0.72],
    plateau:     [0.74, 0.96, 1.00],
    yellowriver: [1.00, 0.88, 0.62],
    dongting:    [0.96, 0.90, 0.84],
  };

  const DEEP_TINT = {
    jiangnan:    [0.05, 0.22, 0.24],
    mountain:    [0.04, 0.21, 0.27],
    yangtze:     [0.05, 0.16, 0.24],
    north:       [0.03, 0.13, 0.28],
    karst:       [0.03, 0.24, 0.28],
    lingnan:     [0.07, 0.20, 0.18],
    plateau:     [0.02, 0.14, 0.34],
    yellowriver: [0.16, 0.20, 0.14],
    dongting:    [0.05, 0.20, 0.22],
  };

  const TERRAIN_DOT = {
    weed: '#6ed48a',
    wood: '#d9a45e',
    shoal: '#f0d788',
    reef: '#88b4b8',
    grotto: '#5ae6e0',
    deep: '#4d8ce0',
  };

  let curMap = MAPS[0];
  let colliders = [];
  let zoneFeatures = [];
  let visibleFish = [];
  let ambientMotes = [];
  let birds = [];
  let curiousFish = null;
  let boatTrail = [];
  let otterTrail = [];
  let trailAcc = 0;

  const entityCanvas = document.createElement('canvas');
  const entityCtx = entityCanvas.getContext('2d');

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function speciesMatchesZone(sp, map, zone) {
    const mapBit = map.idx < 30 ? (1 << map.idx) : 0;
    const inM = Array.isArray(sp.maps)
      ? (sp.maps.includes(map.id) || sp.maps.includes(map.idx))
      : (mapBit !== 0 && ((sp.maps & mapBit) !== 0));
    const inExtra = Array.isArray(map.extraSpecies) && map.extraSpecies.includes(sp.id);
    if (!inM && !inExtra) return false;
    if (zone && zone.terrain && Array.isArray(sp.hab) && sp.hab.length > 0) {
      return sp.hab.includes(zone.terrain);
    }
    return true;
  }

  function waterDepthMeters(wx, wz) {
    const map = curMap;
    let num = 0, den = 0;
    for (const z of map.zones) {
      const d2 = (wx - z.cx) * (wx - z.cx) + (wz - z.cz) * (wz - z.cz) + 42;
      const w = 1 / d2;
      num += z.baseDepth * w;
      den += w;
    }
    const base = den > 0 ? num / den : map.maxDepth * 0.45;
    const edgeR = Math.hypot(wx / (map.worldW * 0.49), wz / (map.worldH * 0.49));
    const shoreShallow = clamp(1 - Math.max(0, edgeR - 0.66) * 1.45, 0.25, 1.0);
    return clamp(Math.round(base * shoreShallow * 2) / 2, 1.0, map.maxDepth);
  }

  function loadMap(idx) {
    curMap = MAPS[clamp(idx | 0, 0, MAPS.length - 1)];
    assets?.preloadMap(curMap);

    const rng = mulberry32(curMap.seed || (idx + 1) * 997);
    const hw = curMap.worldW * 0.44;
    const hh = curMap.worldH * 0.44;

    colliders = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + rng() * 0.35;
      colliders.push({
        x: Math.cos(ang) * hw * (0.88 + rng() * 0.12),
        z: Math.sin(ang) * hh * (0.88 + rng() * 0.12),
        r: 2.0 + rng() * 1.6,
      });
    }

    // Generate cohesive painterly underwater terrain structures anchored to each zone's real micro-habitat!
    zoneFeatures = [];
    for (const z of curMap.zones) {
      const terrain = z.terrain || (z.baseDepth >= curMap.maxDepth * 0.72 ? 'deep' : 'weed');
      const items = [];
      const count = terrain === 'deep' ? 2 : terrain === 'grotto' ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rng() * 0.85;
        const dist = (terrain === 'deep' ? 2.5 : 3.2) + rng() * 9.5;
        items.push({
          x: clamp(z.cx + Math.cos(ang) * dist, -hw * 0.92, hw * 0.92),
          z: clamp(z.cz + Math.sin(ang) * dist, -hh * 0.92, hh * 0.92),
          rot: rng() * Math.PI * 2,
          scale: 0.75 + rng() * 0.65,
          ph: rng() * Math.PI * 2,
        });
      }
      zoneFeatures.push({ zone: z, terrain, items });
    }

    // Spawn 24 habitat-accurate visible underwater fish patrolling around their native terrain zones!
    visibleFish = [];
    const zones = curMap.zones || [];
    const perZone = Math.max(4, Math.floor(24 / Math.max(1, zones.length)));
    for (const z of zones) {
      let pool = SPECIES.filter(s => speciesMatchesZone(s, curMap, z) && s.vis >= 0.32);
      if (!pool.length) pool = SPECIES.filter(s => speciesMatchesZone(s, curMap, z));
      if (!pool.length) pool = [SPECIES[0]];
      for (let i = 0; i < perZone; i++) {
        const sp = pool[Math.floor(rng() * pool.length)];
        const ang = rng() * Math.PI * 2;
        const rad = 2.0 + rng() * 13.0;
        visibleFish.push({
          sp,
          homeX: z.cx,
          homeZ: z.cz,
          x: clamp(z.cx + Math.cos(ang) * rad, -hw * 0.9, hw * 0.9),
          z: clamp(z.cz + Math.sin(ang) * rad, -hh * 0.9, hh * 0.9),
          yaw: rng() * Math.PI * 2,
          spd: 0.45 + rng() * 0.65,
          len: clamp(0.62 + (sp.cm[0] + sp.cm[1]) * 0.011, 0.62, 1.50),
          phase: rng() * Math.PI * 2,
          turnT: 1.8 + rng() * 3.8,
          targetX: null,
          targetZ: null,
        });
      }
    }
    curiousFish = null;
    boatTrail = [];
    otterTrail = [];

    ambientMotes = Array.from({ length: 24 }, () => ({
      u: rng(), v: rng(),
      r: 1.1 + rng() * 2.0,
      spd: 0.010 + rng() * 0.020,
      ph: rng() * Math.PI * 2,
    }));

    birds = Array.from({ length: 3 }, (_, i) => ({
      x: rng(), y: 0.10 + rng() * 0.22,
      vx: (0.016 + rng() * 0.012) * (i % 2 === 0 ? 1 : -1),
      wingPh: rng() * Math.PI * 2,
      size: 6 + rng() * 4.2,
    }));
  }

  function attractNearestVisibleFish(bx, bz) {
    let best = null, bestD = 12.0;
    for (const f of visibleFish) {
      const d = Math.hypot(f.x - bx, f.z - bz);
      if (d < bestD) { bestD = d; best = f; }
    }
    curiousFish = best;
    if (best) { best.targetX = bx; best.targetZ = bz; }
    return best ? best.sp : null;
  }

  function clearCuriousFish() {
    if (curiousFish) { curiousFish.targetX = null; curiousFish.targetZ = null; }
    curiousFish = null;
  }

  const cam = { x: 0, z: 0, ppm: 28, W: 800, H: 600 };

  function worldToScreen(wx, wz) {
    return {
      x: cam.W * 0.5 + (wx - cam.x) * cam.ppm,
      y: cam.H * 0.5 + (wz - cam.z) * cam.ppm,
    };
  }

  function screenToWater(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: cam.x + (sx - cam.W * 0.5) / cam.ppm,
      z: cam.z + (sy - cam.H * 0.5) / cam.ppm,
    };
  }

  // Cohesive painterly submerged terrain structures anchored to each ecological zone (drawn UNDER surface water!)
  function drawZoneTerrains(W, H, t, phase) {
    const nightMul = phase === 'night' ? 0.52 : phase === 'dusk' ? 0.80 : 1.0;
    const ppm = cam.ppm;
    ctx.save();
    for (const zf of zoneFeatures) {
      const z = zf.zone;
      const zp = worldToScreen(z.cx, z.cz);
      const bigR = ppm * 11.5;

      // Subtle zone-center submerged depth/habitat tint basin
      if (zp.x > -bigR && zp.x < W + bigR && zp.y > -bigR && zp.y < H + bigR) {
        if (zf.terrain === 'deep') {
          // Concentric soft bathymetric abyssal contour rings + faint deep current swirl
          ctx.save();
          for (let r = 1; r <= 3; r++) {
            const rad = ppm * (4.2 + r * 3.1);
            ctx.strokeStyle = `rgba(120, 200, 224, ${(0.075 * nightMul / r).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([12, 10]);
            ctx.beginPath();
            ctx.ellipse(zp.x, zp.y, rad * 1.12, rad * 0.88, Math.sin(t * 0.12) * 0.08, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (zf.terrain === 'grotto') {
          // Luminous subterranean spring well upwelling rings
          ctx.save();
          const g = ctx.createRadialGradient(zp.x, zp.y, ppm * 0.8, zp.x, zp.y, ppm * 8.5);
          g.addColorStop(0, `rgba(74, 232, 224, ${(0.18 * nightMul).toFixed(2)})`);
          g.addColorStop(0.55, `rgba(26, 128, 138, ${(0.10 * nightMul).toFixed(2)})`);
          g.addColorStop(1, 'rgba(26, 128, 138, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(zp.x, zp.y, ppm * 8.5, 0, Math.PI * 2); ctx.fill();
          const pulse = (t * 0.42) % 1;
          ctx.strokeStyle = `rgba(182, 250, 244, ${((1 - pulse) * 0.28 * nightMul).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(zp.x, zp.y, ppm * (1.2 + pulse * 5.2), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (zf.terrain === 'shoal') {
          // Warm sunlit shallow gravel/sandbar glow beneath crystal water
          ctx.save();
          const g = ctx.createRadialGradient(zp.x, zp.y, ppm * 1.0, zp.x, zp.y, ppm * 10.2);
          g.addColorStop(0, `rgba(246, 224, 152, ${(0.15 * nightMul).toFixed(2)})`);
          g.addColorStop(0.65, `rgba(224, 198, 124, ${(0.06 * nightMul).toFixed(2)})`);
          g.addColorStop(1, 'rgba(224, 198, 124, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(zp.x, zp.y, ppm * 10.5, ppm * 7.8, 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Individual painterly terrain landmarks per zone (strictly subtle submerged waterbed cues — zero overlap on shoreline docks/rocks!)
      for (const it of zf.items) {
        const p = worldToScreen(it.x, it.z);
        if (p.x < -120 || p.x > W + 120 || p.y < -120 || p.y > H + 120) continue;
        // Keep subtle underwater landmarks inside open interior water (away from painted shoreline docks/rocks!)
        if (Math.hypot(it.x / (curMap.worldW * 0.42), it.z / (curMap.worldH * 0.42)) > 0.78) continue;
        const sc = ppm * it.scale;

        if (zf.terrain === 'wood') {
          // Subtle submerged timber shadow & gentle piling waterline ring
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(it.rot);
          ctx.fillStyle = `rgba(38, 28, 18, ${(0.26 * nightMul).toFixed(2)})`;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-sc * 1.2, -sc * 0.16, sc * 2.4, sc * 0.32, sc * 0.16) : ctx.fillRect(-sc * 1.2, -sc * 0.16, sc * 2.4, sc * 0.32);
          ctx.fill();
          ctx.strokeStyle = `rgba(225, 246, 234, ${(0.24 * nightMul).toFixed(2)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(sc * 0.85, 0, sc * 0.30 + Math.sin(t * 1.8 + it.ph) * 1.4, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (zf.terrain === 'reef') {
          // Soft submerged limestone/granite reef turquoise halo
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(it.rot);
          ctx.fillStyle = `rgba(64, 178, 174, ${(0.12 * nightMul).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(0, 0, sc * 1.35, sc * 0.96, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = phase === 'night' ? 'rgba(20, 38, 46, 0.36)' : 'rgba(38, 68, 64, 0.28)';
          ctx.beginPath(); ctx.ellipse(2, 2, sc * 0.88, sc * 0.62, 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (zf.terrain === 'deep') {
          // Occasional mysterious giant deep-water silhouette slowly patrolling the abyssal trench!
          const driftX = p.x + Math.cos(t * 0.22 + it.ph) * sc * 2.2;
          const driftY = p.y + Math.sin(t * 0.18 + it.ph) * sc * 1.5;
          const headAng = Math.atan2(-Math.sin(t * 0.22 + it.ph), Math.cos(t * 0.18 + it.ph));
          ctx.save();
          ctx.translate(driftX, driftY);
          ctx.rotate(headAng);
          ctx.fillStyle = `rgba(4, 16, 26, ${(0.22 * nightMul).toFixed(2)})`;
          ctx.shadowColor = 'rgba(4, 16, 26, 0.26)';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(0, 0, sc * 1.45, sc * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // Sleek translucent parchment-jade Bathymetry & Terrain Mini-Map in Flat Sailing Mode (with click-to-row hit-testing!)
  let lastMiniMap = null;

  function hitTestMiniMap(clientX, clientY) {
    if (!lastMiniMap) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const m = lastMiniMap;
    if (x < m.mx || x > m.mx + m.mw || y < m.my || y > m.my + m.mh) return null;
    // Snap to closest zone pin if tapped near one, else navigate directly to tapped water coordinate!
    let bestZ = null, bestD = 26;
    for (const zp of m.pins) {
      const d = Math.hypot(x - zp.x, y - zp.y);
      if (d < bestD) { bestD = d; bestZ = zp; }
    }
    if (bestZ) return { x: bestZ.wx, z: bestZ.wz, zoneName: bestZ.name };
    const nx = clamp((x - m.mx) / m.mw - 0.5, -0.44, 0.44) / 0.90;
    const nz = clamp((y - m.my) / m.mh - 0.5, -0.44, 0.44) / 0.88;
    return { x: nx * m.worldW, z: nz * m.worldH, zoneName: '' };
  }

  function drawMiniMap(W, H, boat, phase) {
    const mw = W < 480 ? 116 : 138;
    const mh = W < 480 ? 86 : 100;
    const mx = W - mw - 12;
    const my = 48;
    const worldW = curMap.worldW || 92;
    const worldH = curMap.worldH || 72;
    const pins = [];

    ctx.save();
    ctx.fillStyle = phase === 'night' ? 'rgba(10, 22, 36, 0.72)' : 'rgba(16, 36, 40, 0.60)';
    ctx.strokeStyle = 'rgba(246, 226, 178, 0.44)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(mx, my, mw, mh, 11) : ctx.fillRect(mx, my, mw, mh);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(164, 222, 214, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(mx + mw * 0.5, my + mh * 0.5, mw * 0.43, mh * 0.41, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Spread zone markers clearly across quadrants so labels never collide
    const zones = curMap.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const zx = mx + mw * clamp(0.5 + (z.cx / worldW) * 1.15, 0.18, 0.82);
      const zy = my + mh * clamp(0.5 + (z.cz / worldH) * 1.15, 0.20, 0.80);
      pins.push({ x: zx, y: zy, wx: z.cx, wz: z.cz, name: z.name });
      const isCur = i === (boat.zoneIdx | 0);
      const dotCol = TERRAIN_DOT[z.terrain] || '#9ee2d4';
      const dRatio = clamp(z.baseDepth / Math.max(6, curMap.maxDepth), 0, 1);

      const rg = ctx.createRadialGradient(zx, zy, 2, zx, zy, 20);
      rg.addColorStop(0, dRatio > 0.65 ? 'rgba(32, 92, 168, 0.46)' : 'rgba(92, 206, 188, 0.30)');
      rg.addColorStop(1, 'rgba(32, 92, 168, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(zx, zy, 20, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = dotCol;
      ctx.beginPath(); ctx.arc(zx, zy, isCur ? 3.5 : 2.6, 0, Math.PI * 2); ctx.fill();
      if (isCur) {
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(zx, zy, 5.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = isCur ? '#fff4d2' : 'rgba(232, 244, 240, 0.86)';
      ctx.font = `${isCur ? '800' : '600'} 8.5px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      const shortN = z.name.slice(0, 2);
      ctx.fillText(`${shortN}${Math.round(z.baseDepth)}m`, zx, zy + (zy > my + mh * 0.52 ? 12 : -7));
    }

    // Destination beacon ring when auto-rowing to a tapped zone!
    if (boat.autoTarget) {
      const tx = mx + mw * clamp(0.5 + (boat.autoTarget.x / worldW) * 1.15, 0.14, 0.86);
      const ty = my + mh * clamp(0.5 + (boat.autoTarget.z / worldH) * 1.15, 0.16, 0.84);
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.arc(tx, ty, 7.5, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Live player boat marker + heading arrow
    const bx = mx + mw * clamp(0.5 + (boat.x / worldW) * 1.15, 0.10, 0.90);
    const by = my + mh * clamp(0.5 + (boat.z / worldH) * 1.15, 0.12, 0.88);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.PI - boat.yaw);
    ctx.fillStyle = '#ffd978';
    ctx.strokeStyle = '#2a1a08';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(3.8, 4.2);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-3.8, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    lastMiniMap = { mx, my, mw, mh, worldW, worldH, pins };
  }

  function drawSubmergedFish(f, sp, ppm, phase) {
    const L = f.len * ppm * 0.88;
    const w = L * 0.185;
    const ph = f.phase;
    const sway1 = Math.sin(ph) * w * 0.34;
    const sway2 = Math.sin(ph - 1.15) * w * 0.72;
    const sway3 = Math.sin(ph - 2.30) * w * 1.18;

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(-f.yaw + Math.PI);

    ctx.shadowColor = phase === 'night' ? 'rgba(6, 18, 34, 0.36)' : 'rgba(6, 38, 42, 0.34)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = phase === 'night' ? 'rgba(8, 22, 40, 0.34)' : 'rgba(10, 46, 48, 0.30)';

    ctx.beginPath();
    ctx.moveTo(0, -L * 0.46);
    ctx.quadraticCurveTo(w * 0.95 + sway1 * 0.3, -L * 0.16, w * 0.62 + sway1, L * 0.12);
    ctx.quadraticCurveTo(w * 0.25 + sway2, L * 0.32, sway3 + w * 0.62, L * 0.56);
    ctx.quadraticCurveTo(sway3, L * 0.45, sway3 - w * 0.62, L * 0.56);
    ctx.quadraticCurveTo(-w * 0.25 + sway2, L * 0.32, -w * 0.62 + sway1, L * 0.12);
    ctx.quadraticCurveTo(-w * 0.95 + sway1 * 0.3, -L * 0.16, 0, -L * 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(-w * 0.85 + sway1 * 0.2, -L * 0.08, w * 0.58, w * 0.22, -0.55 + Math.sin(ph) * 0.16, 0, Math.PI * 2);
    ctx.ellipse(w * 0.85 + sway1 * 0.2, -L * 0.08, w * 0.58, w * 0.22, 0.55 - Math.sin(ph) * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWakeTrail(trail, baseWidthPx, phase) {
    if (trail.length < 3) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const colRGB = phase === 'night' ? '168, 204, 232' : phase === 'dusk' ? '255, 224, 178' : '244, 252, 245';

    for (let side = -1; side <= 1; side += 2) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        const life = i / trail.length;
        const alpha = life * life * (phase === 'night' ? 0.24 : 0.34);
        if (alpha < 0.015) continue;
        const spreadA = (1 - (i - 1) / trail.length) * baseWidthPx * 1.45 + baseWidthPx * 0.25;
        const spreadB = (1 - life) * baseWidthPx * 1.45 + baseWidthPx * 0.25;
        const pa = worldToScreen(a.x + Math.cos(a.yaw) * (side * spreadA / cam.ppm), a.z - Math.sin(a.yaw) * (side * spreadA / cam.ppm));
        const pb = worldToScreen(b.x + Math.cos(b.yaw) * (side * spreadB / cam.ppm), b.z - Math.sin(b.yaw) * (side * spreadB / cam.ppm));
        ctx.strokeStyle = `rgba(${colRGB}, ${alpha.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.0, (1.2 + life * 2.4));
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGlidingBirds(W, H, dt, t, phase, maxYFrac, withShadow) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const b of birds) {
      b.x = (b.x + b.vx * dt + 1.2) % 1.2;
      b.wingPh += dt * 4.8;
      const px = (b.x - 0.1) * W;
      const py = (b.y * maxYFrac + Math.sin(t * 0.75 + b.wingPh * 0.2) * 0.014) * H;
      const flap = Math.sin(b.wingPh) * b.size * 0.46;

      if (withShadow && phase !== 'night') {
        ctx.strokeStyle = 'rgba(10, 32, 34, 0.14)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px + 26 - b.size, py + 32 + flap);
        ctx.quadraticCurveTo(px + 26 - b.size * 0.4, py + 32 - b.size * 0.32, px + 26, py + 32);
        ctx.quadraticCurveTo(px + 26 + b.size * 0.4, py + 32 - b.size * 0.32, px + 26 + b.size, py + 32 + flap);
        ctx.stroke();
      }

      ctx.strokeStyle = phase === 'night'
        ? 'rgba(205, 224, 248, 0.34)'
        : phase === 'dusk'
          ? 'rgba(84, 46, 36, 0.48)'
          : 'rgba(255, 253, 246, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(px - b.size, py + flap);
      ctx.quadraticCurveTo(px - b.size * 0.4, py - b.size * 0.35, px, py);
      ctx.quadraticCurveTo(px + b.size * 0.4, py - b.size * 0.35, px + b.size, py + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAtmosphereMotes(W, H, phase, t, gpuGraded) {
    if (!gpuGraded) {
      if (phase === 'dusk') {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(248, 152, 78, 0.16)');
        g.addColorStop(1, 'rgba(38, 22, 46, 0.22)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      } else if (phase === 'night') {
        ctx.fillStyle = 'rgba(10, 22, 48, 0.44)';
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.save();
    for (const m of ambientMotes) {
      const x = ((m.u + t * m.spd * 0.42) % 1) * W;
      const y = ((m.v + Math.sin(t * 0.78 + m.ph) * 0.028 + 1) % 1) * H;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * (phase === 'night' ? 2.3 : 1.05) + m.ph));
      if (phase === 'night' || phase === 'dusk') {
        ctx.fillStyle = `rgba(255, 228, 128, ${(0.56 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x, y, m.r * (phase === 'night' ? 1.35 : 0.95), 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255, 250, 232, ${(0.26 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x, y, m.r * 0.80, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGradedEntity(drawFn, cx, cy, boxW, boxH, phase, t, isWarmLit) {
    const bw = Math.max(64, Math.ceil(boxW));
    const bh = Math.max(64, Math.ceil(boxH));
    if (entityCanvas.width < bw || entityCanvas.height < bh) {
      entityCanvas.width = Math.max(entityCanvas.width, bw);
      entityCanvas.height = Math.max(entityCanvas.height, bh);
    }
    entityCtx.clearRect(0, 0, bw, bh);
    entityCtx.save();
    entityCtx.translate(bw * 0.5, bh * 0.5);
    drawFn(entityCtx);
    entityCtx.restore();

    if (phase === 'dusk' || phase === 'night') {
      entityCtx.save();
      entityCtx.globalCompositeOperation = 'source-atop';
      entityCtx.fillStyle = phase === 'night'
        ? (isWarmLit ? 'rgba(26, 46, 86, 0.38)' : 'rgba(20, 40, 78, 0.50)')
        : 'rgba(232, 134, 52, 0.16)';
      entityCtx.fillRect(0, 0, bw, bh);
      entityCtx.restore();
    } else {
      entityCtx.save();
      entityCtx.globalCompositeOperation = 'source-atop';
      entityCtx.fillStyle = 'rgba(248, 240, 210, 0.06)';
      entityCtx.fillRect(0, 0, bw, bh);
      entityCtx.restore();
    }

    ctx.drawImage(entityCanvas, 0, 0, bw, bh, cx - bw * 0.5, cy - bh * 0.5, bw, bh);
  }

  // ===================== VIEW A: EXPANSIVE MULTI-ZONE SAILING MODE =====================
  function renderSail({ dt, t, phase, boat, duck, fishState, ripples, splashes }, W, H) {
    const worldW = curMap.worldW || 92;
    const worldH = curMap.worldH || 72;
    // Expansive exploration zoom (~2.45x x 2.35x = ~5.8x screen area!) so rowing across distinct terrain zones feels genuinely vast!
    const ppm = Math.max((W * 2.45) / worldW, (H * 2.35) / worldH, 24);
    const mapPxW = worldW * ppm;
    const mapPxH = worldH * ppm;
    const maxCamX = Math.max(0, (mapPxW - W) * 0.5 / ppm);
    const maxCamZ = Math.max(0, (mapPxH - H) * 0.5 / ppm);
    const targetCamX = clamp(boat.x + boat.vx * 0.42, -maxCamX, maxCamX);
    const targetCamZ = clamp(boat.z + boat.vz * 0.42, -maxCamZ, maxCamZ);
    cam.x = lerp(cam.x, targetCamX, 1 - Math.exp(-dt * 4.8));
    cam.z = lerp(cam.z, targetCamZ, 1 - Math.exp(-dt * 4.8));
    cam.ppm = ppm; cam.W = W; cam.H = H;

    trailAcc += dt;
    if (trailAcc >= 0.08) {
      trailAcc = 0;
      if (boat.speed > 0.25) {
        const sternX = boat.x - Math.sin(boat.yaw) * 2.1;
        const sternZ = boat.z - Math.cos(boat.yaw) * 2.1;
        boatTrail.push({ x: sternX, z: sternZ, yaw: boat.yaw });
        if (boatTrail.length > 24) boatTrail.shift();
      } else if (boatTrail.length > 0) {
        boatTrail.shift();
      }
      otterTrail.push({ x: duck.x, z: duck.z, yaw: duck.yaw });
      if (otterTrail.length > 12) otterTrail.shift();
    }

    // 1. Studio HD Overhead Map + GPU Real-Time Bathymetry, Shallow/Deep Water Absorption & Living Caustics!
    const mapImg = assets?.readyImg(`maps/${curMap.id}_sail.webp`);
    const tl = worldToScreen(-worldW * 0.5, -worldH * 0.5);
    const u0 = clamp(-tl.x / mapPxW, 0, 1);
    const v0 = clamp(-tl.y / mapPxH, 0, 1);
    const uSpan = clamp(W / mapPxW, 0.05, 1);
    const vSpan = clamp(H / mapPxH, 0.05, 1);

    const gpuRipples = [];
    for (let i = ripples.length - 1; i >= 0 && gpuRipples.length < 12; i--) {
      const r = ripples[i];
      const sp = worldToScreen(r.x, r.z);
      gpuRipples.push([sp.x / W, sp.y / H, r.age, Math.abs(r.maxR) * ppm / Math.max(W, H) * 1.05]);
    }

    const gpuZones = (curMap.zones || []).slice(0, 4).map(z => [
      clamp(0.5 + z.cx / worldW, 0.05, 0.95),
      clamp(0.5 + z.cz / worldH, 0.05, 0.95),
      clamp(z.baseDepth / Math.max(6, curMap.maxDepth), 0, 1),
    ]);

    let gpuUsed = false;
    if (waterFX && mapImg) {
      gpuUsed = waterFX.renderTo(ctx, mapImg, {
        W, H, t, mode: 0.0, phase,
        uvRect: [u0, v0, uSpan, vSpan],
        ripples: gpuRipples,
        zones: gpuZones,
        causticCol: Array.isArray(curMap.causticTint) ? curMap.causticTint : (CAUSTIC_TINT[curMap.id] || [0.85, 0.98, 0.92]),
        deepCol: DEEP_TINT[curMap.id] || [0.05, 0.22, 0.28],
      });
    }
    if (!gpuUsed) {
      if (mapImg) {
        ctx.drawImage(mapImg, tl.x, tl.y, mapPxW, mapPxH);
      } else {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
        g.addColorStop(0, '#2a7c78'); g.addColorStop(1, '#123a40');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    }

    // 2. Cohesive Painterly Zone-Specific Submerged Terrain Features!
    drawZoneTerrains(W, H, t, phase);

    // 3. Habitat-Accurate Undulating Submerged Fish Shadows patrolling their native terrain zones!
    const hw = worldW * 0.42, hh = worldH * 0.42;
    for (const f of visibleFish) {
      f.phase += dt * (4.0 + f.spd * 2.6);
      if (f.targetX != null) {
        const dx = f.targetX - f.x, dz = f.targetZ - f.z;
        if (Math.hypot(dx, dz) > 0.7) {
          const want = Math.atan2(dx, dz);
          let df = (want - f.yaw) % (Math.PI * 2);
          if (df > Math.PI) df -= Math.PI * 2;
          if (df < -Math.PI) df += Math.PI * 2;
          f.yaw += clamp(df * 2.2, -2.0, 2.0) * dt;
        }
      } else {
        f.turnT -= dt;
        const hdx = f.homeX - f.x, hdz = f.homeZ - f.z;
        if (Math.hypot(hdx, hdz) > 15.0) {
          // Gently steer back toward native habitat terrain
          const want = Math.atan2(hdx, hdz);
          let df = (want - f.yaw) % (Math.PI * 2);
          if (df > Math.PI) df -= Math.PI * 2;
          if (df < -Math.PI) df += Math.PI * 2;
          f.yaw += clamp(df * 1.4, -1.5, 1.5) * dt;
        } else if (f.turnT <= 0) {
          f.turnT = 2.0 + Math.random() * 4.0;
          f.yaw += (Math.random() - 0.5) * 1.5;
        }
        const bdx = f.x - boat.x, bdz = f.z - boat.z;
        if (Math.hypot(bdx, bdz) < 4.2 && boat.speed > 0.6) f.yaw = Math.atan2(bdx, bdz);
      }
      f.x = clamp(f.x + Math.sin(f.yaw) * f.spd * dt, -hw, hw);
      f.z = clamp(f.z + Math.cos(f.yaw) * f.spd * dt, -hh, hh);
      const sp = worldToScreen(f.x, f.z);
      if (sp.x < -50 || sp.x > W + 50 || sp.y < -50 || sp.y > H + 50) continue;
      drawSubmergedFish(f, sp, ppm, phase);
    }

    // 4. Silky V-Wake Ribbons & Crisp Translucent Surface Ripples
    drawWakeTrail(boatTrail, ppm * 0.95, phase);
    drawWakeTrail(otterTrail, ppm * 0.35, phase);

    ctx.save();
    for (const r of ripples) {
      const p = worldToScreen(r.x, r.z);
      const rad = Math.abs(r.maxR) * r.age * ppm * 0.86;
      const alpha = (1 - r.age) * (1 - r.age) * (r.maxR < 0 ? 0.38 : 0.24);
      if (alpha < 0.015) continue;
      ctx.strokeStyle = phase === 'night'
        ? `rgba(186, 214, 240, ${(alpha * 0.8).toFixed(2)})`
        : `rgba(246, 252, 242, ${alpha.toFixed(2)})`;
      ctx.lineWidth = r.maxR < 0 ? 1.6 : 1.05;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, rad), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Playful Companion Otter
    {
      const op = worldToScreen(duck.x, duck.z);
      const isRelaxing = Math.sin(t * 0.35) > 0.38;
      const oImg = assets?.readyImg(isRelaxing ? 'sprites/otter_float.webp' : 'sprites/otter_swim.webp');
      if (oImg) {
        const oh = ppm * 2.20;
        const ow = oh * (oImg.naturalWidth / Math.max(1, oImg.naturalHeight));
        const rot = Math.PI - duck.yaw + Math.sin(duck.phase * 1.4) * 0.06;
        const oy = op.y + Math.sin(duck.phase) * 1.8;

        ctx.save();
        ctx.translate(op.x, oy);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(6, 28, 32, 0.26)';
        ctx.shadowColor = 'rgba(6, 28, 32, 0.32)';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.ellipse(3, 5, ow * 0.34, oh * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(240, 252, 246, 0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, ow * 0.42, oh * 0.47, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawGradedEntity(ectx => {
          ectx.rotate(rot);
          ectx.drawImage(oImg, -ow * 0.5, -oh * 0.5, ow, oh);
        }, op.x, oy, Math.max(ow, oh) * 1.5, Math.max(ow, oh) * 1.5, phase, t, false);
      }
    }

    // 6. Hero Wooden Rowboat + Graceful Feathered Oars + Straw-Hat Angler
    {
      const bp = worldToScreen(boat.x, boat.z);
      const boatImg = assets?.readyImg('sprites/boat_top.webp');
      const anglerImg = assets?.readyImg('sprites/angler_top.webp');
      const oarLImg = assets?.readyImg('sprites/oar_left.webp');
      const oarRImg = assets?.readyImg('sprites/oar_right.webp');
      const boatH = ppm * 5.20;
      const boatW = boatImg ? boatH * (boatImg.naturalWidth / Math.max(1, boatImg.naturalHeight)) : ppm * 2.28;
      const rot = Math.PI - boat.yaw + boat.roll * 0.32;
      const by = bp.y + boat.bobY * ppm * 0.75;

      ctx.save();
      ctx.translate(bp.x, by);
      ctx.rotate(rot);

      ctx.save();
      ctx.fillStyle = phase === 'night' ? 'rgba(4, 14, 24, 0.42)' : 'rgba(6, 30, 34, 0.32)';
      ctx.shadowColor = 'rgba(4, 22, 26, 0.38)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(7, 9, boatW * 0.48, boatH * 0.47, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const collarPulse = 1 + Math.sin(t * 2.2) * 0.025;
      ctx.strokeStyle = phase === 'night'
        ? 'rgba(176, 208, 236, 0.24)'
        : phase === 'dusk'
          ? 'rgba(255, 224, 174, 0.34)'
          : 'rgba(244, 254, 248, 0.38)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, boatW * 0.51 * collarPulse, boatH * 0.49 * collarPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const sweep = Math.sin(boat.oarPhase) * 0.46 * boat.oarDeploy;
      const restAngle = lerp(0.18, 1.18, boat.oarDeploy);
      const oarH = boatH * 0.56;
      const box = Math.max(boatW, boatH) * 2.0;

      drawGradedEntity(ectx => {
        ectx.rotate(rot);
        if (oarLImg) {
          const ow = oarH * (oarLImg.naturalWidth / Math.max(1, oarLImg.naturalHeight));
          ectx.save();
          ectx.translate(-boatW * 0.42, boatH * 0.02);
          ectx.rotate(restAngle + sweep + boat.oarSideBias * 0.14);
          ectx.globalAlpha = 0.94;
          ectx.drawImage(oarLImg, -ow * 0.5, -oarH * 0.16, ow, oarH);
          ectx.restore();
        }
        if (oarRImg) {
          const ow = oarH * (oarRImg.naturalWidth / Math.max(1, oarRImg.naturalHeight));
          ectx.save();
          ectx.translate(boatW * 0.42, boatH * 0.02);
          ectx.rotate(-(restAngle + sweep - boat.oarSideBias * 0.14));
          ectx.globalAlpha = 0.94;
          ectx.drawImage(oarRImg, -ow * 0.5, -oarH * 0.16, ow, oarH);
          ectx.restore();
        }
        if (boatImg) {
          ectx.drawImage(boatImg, -boatW * 0.5, -boatH * 0.5, boatW, boatH);
        }
        if (anglerImg) {
          const aw = boatW * 0.82;
          const ah = aw * (anglerImg.naturalHeight / Math.max(1, anglerImg.naturalWidth));
          ectx.save();
          ectx.translate(0, boatH * 0.04 + Math.sin(boat.oarPhase) * 3.0 * boat.oarDeploy);
          ectx.drawImage(anglerImg, -aw * 0.5, -ah * 0.5, aw, ah);
          ectx.restore();
        }
      }, bp.x, by, box, box, phase, t, true);

      const lanternAlpha = phase === 'night' ? 0.82 : phase === 'dusk' ? 0.50 : 0.22;
      const flicker = 0.90 + Math.sin(t * 7.8) * 0.06 + Math.cos(t * 14.1) * 0.04;
      ctx.save();
      ctx.translate(bp.x, by);
      ctx.rotate(rot);
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(boatW * 0.14, -boatH * 0.42, 2, boatW * 0.14, -boatH * 0.42, boatW * 1.65);
      lg.addColorStop(0, `rgba(255, 228, 138, ${(lanternAlpha * flicker).toFixed(2)})`);
      lg.addColorStop(0.45, `rgba(250, 172, 74, ${(lanternAlpha * 0.36 * flicker).toFixed(2)})`);
      lg.addColorStop(1, 'rgba(250, 172, 74, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(boatW * 0.14, -boatH * 0.42, boatW * 1.65, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 7. Spray Droplets, Gliding Egrets, Motes & Corner Ecological Bathymetry Mini-Map!
    ctx.save();
    for (const s of splashes) {
      const p = worldToScreen(s.x, s.z);
      const a = Math.max(0, 1 - s.age / s.dur);
      ctx.fillStyle = `rgba(244, 252, 248, ${(a * 0.84).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - s.y * ppm * 0.7, Math.max(1.5, s.size * ppm * 0.40 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawGlidingBirds(W, H, dt, t, phase, 0.88, true);
    drawAtmosphereMotes(W, H, phase, t, gpuUsed);
    drawMiniMap(W, H, boat, phase);
  }

  // ===================== VIEW B: HALF-FOLD DYNAMIC PER-ZONE HORIZON & FIGHTING =====================
  function renderHalfFold({ dt, t, phase, boat, fishState, ripples }, W, H) {
    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const isWatch = fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite';
    const isCast = fishState.mode === 'casting';
    const tension = isFight ? fishState.tension : 0;

    const shakeAmp = isFight && tension > 0.50 ? (tension - 0.50) * 11.0 * (fishState.runDir !== 0 ? 1.45 : 0.55) : 0;
    const shakeX = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp * 0.75 : 0;
    const swayX = Math.sin(t * 0.95) * 3.6 + shakeX;
    const swayY = Math.cos(t * 1.25) * 1.8 + shakeY;

    const waterBaseX = W * 0.525;
    const waterBaseY = H * 0.585;
    const activeTargetX = (isFight || isNet)
      ? clamp(W * 0.52 + fishState.runDir * W * 0.19 + Math.sin(t * 4.5) * W * 0.045, W * 0.14, W * 0.86)
      : waterBaseX + (fishState.bobX - fishState.bobBaseX) * 52;
    const activeTargetY = (isFight || isNet)
      ? lerp(H * 0.49, H * 0.70, clamp(1 - (fishState.distance - 1.6) / 14, 0, 1))
      : waterBaseY;

    // 1. Dynamic Per-Zone Studio Ghibli Horizon + Position/Yaw Panoramic Pan + Depth-Graded Living Water!
    const activeZone = (curMap.zones && curMap.zones[boat.zoneIdx | 0]) || null;
    const zoneHorizonRel = (activeZone && activeZone.horizon) || `maps/${curMap.id}_horizon.webp`;
    const horImg = assets?.readyImg(zoneHorizonRel) || assets?.readyImg(`maps/${curMap.id}_horizon.webp`);

    const worldW = curMap.worldW || 92;
    const worldH = curMap.worldH || 72;
    // Smooth horizontal panoramic pan driven by boat heading (yaw) & anchor position!
    const panNorm = clamp(0.5 + Math.sin(boat.yaw) * 0.34 + (boat.x / worldW) * 0.30, 0.05, 0.95);
    const tiltNorm = clamp(0.5 + (boat.z / worldH) * 0.16, 0.35, 0.65);
    const depthNorm = clamp((boat.spotDepth || 3) / Math.max(8, curMap.maxDepth), 0, 1);

    let gpuUsed = false;
    if (waterFX && horImg) {
      const iw = horImg.naturalWidth || 1024, ih = horImg.naturalHeight || 768;
      // Overscan width by 1.18x so boat heading & anchor coordinates pan genuinely across the painted shoreline!
      const scale = Math.max((W * 1.18 + 24) / iw, (H * 1.06 + 20) / ih);
      const dw = iw * scale, dh = ih * scale;
      const offX = clamp((dw - W) * panNorm - swayX * 0.45, 0, Math.max(0, dw - W));
      const offY = clamp((dh - H) * tiltNorm - swayY * 0.45, 0, Math.max(0, dh - H));
      const fightIntensity = isFight ? clamp(0.45 + tension * 0.85, 0, 1.25) : isNet ? 0.35 : (fishState.mode === 'bite' ? 0.35 : 0.0);
      gpuUsed = waterFX.renderTo(ctx, horImg, {
        W, H, t, mode: 1.0, phase,
        uvRect: [clamp(offX / dw, 0, 0.45), clamp(offY / dh, 0, 0.45), clamp(W / dw, 0.2, 1), clamp(H / dh, 0.2, 1)],
        focal: [activeTargetX / W, activeTargetY / H, fightIntensity, depthNorm],
        causticCol: Array.isArray(curMap.causticTint) ? curMap.causticTint : (CAUSTIC_TINT[curMap.id] || [0.95, 0.96, 0.88]),
        deepCol: DEEP_TINT[curMap.id] || [0.05, 0.22, 0.28],
      });
    }
    if (!gpuUsed) {
      if (horImg) {
        const iw = horImg.naturalWidth || 1024, ih = horImg.naturalHeight || 768;
        const scale = Math.max((W * 1.18 + 24) / iw, (H * 1.06 + 20) / ih);
        const dw = iw * scale, dh = ih * scale;
        ctx.drawImage(horImg, -(dw - W) * panNorm + swayX * 0.45, -(dh - H) * tiltNorm + swayY * 0.45, dw, dh);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#c8d8cf'); bg.addColorStop(0.46, '#e8cfa0'); bg.addColorStop(1, '#346862');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      }
    }

    drawGlidingBirds(W, H, dt, t, phase, 0.34, false);

    // 2. Crisp Concentric Surface Ripples around Float / Fish
    ctx.save();
    for (const r of ripples) {
      const a = (1 - r.age) * (1 - r.age) * 0.54;
      if (a < 0.02) continue;
      const rx = 12 + r.age * Math.abs(r.maxR) * 46;
      const ry = rx * 0.23;
      ctx.strokeStyle = `rgba(250, 253, 242, ${a.toFixed(2)})`;
      ctx.lineWidth = r.maxR < 0 ? 2.0 : 1.35;
      ctx.beginPath();
      ctx.ellipse(activeTargetX, activeTargetY + 4, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. MYSTERIOUS UNDERWATER TURBULENCE, DIRECTIONAL WAKE & FOAM BOIL (NO FISH REVEAL UNTIL NETTED!)
    if ((isFight || isNet) && fishState.activeSp) {
      const fx = activeTargetX;
      const fy = activeTargetY;
      const distNorm = clamp(1 - (fishState.distance - 1.6) / 16, 0, 1);
      const boilScale = (78 + distNorm * 88) * clamp(Math.pow(fishState.activeWeightKg, 0.20), 0.76, 1.56);

      // 3a. Directional high-tension surface wake during runs
      if (isFight && fishState.runDir !== 0) {
        ctx.save();
        const trailLen = 88 + tension * 98;
        const tx0 = fx - fishState.runDir * trailLen;
        const wg = ctx.createLinearGradient(tx0, fy, fx, fy);
        wg.addColorStop(0, 'rgba(245, 252, 255, 0)');
        wg.addColorStop(0.62, 'rgba(245, 252, 255, 0.36)');
        wg.addColorStop(1, 'rgba(255, 255, 255, 0.80)');
        ctx.strokeStyle = wg;
        ctx.lineWidth = 10 + tension * 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx0, fy + 4);
        ctx.quadraticCurveTo((tx0 + fx) * 0.5, fy + Math.sin(t * 16) * 8, fx, fy + 3);
        ctx.stroke();
        ctx.restore();
      }

      // 3b. Mysterious dark submerged vortex/boil beneath the water (strictly no fish body/colors visible!)
      ctx.save();
      const swirlR = boilScale * (0.44 + distNorm * 0.14 + Math.sin(t * 11) * 0.04);
      const sg = ctx.createRadialGradient(fx, fy + 8, 2, fx, fy + 8, swirlR);
      sg.addColorStop(0, phase === 'night' ? 'rgba(4, 14, 24, 0.56)' : 'rgba(8, 30, 34, 0.44)');
      sg.addColorStop(0.55, phase === 'night' ? 'rgba(8, 24, 38, 0.24)' : 'rgba(14, 46, 48, 0.20)');
      sg.addColorStop(1, 'rgba(8, 30, 34, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(fx + Math.sin(t * 9.5) * 4, fy + 8, swirlR, swirlR * 0.32, Math.sin(t * 4.2) * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Churning circular water eddy rings around taut line entry
      const ringN = isFight ? 3 : 2;
      for (let k = 0; k < ringN; k++) {
        const ph = (t * (isFight ? 2.4 : 1.1) + k / ringN) % 1;
        const rx = boilScale * (0.24 + ph * 0.56);
        const ry = rx * 0.28;
        const alpha = (1 - ph) * (isFight ? 0.58 : 0.42);
        ctx.strokeStyle = `rgba(244, 253, 250, ${alpha.toFixed(2)})`;
        ctx.lineWidth = isFight ? 2.2 - ph * 1.1 : 1.5 - ph * 0.7;
        ctx.beginPath();
        ctx.ellipse(fx, fy + 4, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3c. Thick churning white surface foam boil
      ctx.save();
      const foamR = boilScale * (0.48 + (fishState.runDir !== 0 ? 0.22 : 0.08) + Math.sin(t * 14) * 0.05);
      const fg = ctx.createRadialGradient(fx, fy + 4, 4, fx, fy + 4, foamR);
      fg.addColorStop(0, 'rgba(255, 255, 252, 0.84)');
      fg.addColorStop(0.50, 'rgba(235, 250, 248, 0.42)');
      fg.addColorStop(1, 'rgba(235, 250, 248, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 4, foamR, foamR * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3d. Dynamic water spray plumes bursting from the unseen struggle
      ctx.save();
      const sprayN = isFight && fishState.runDir !== 0 ? 26 : (isFight ? 14 : 9);
      for (let i = 0; i < sprayN; i++) {
        const ph = (t * (isFight ? 4.0 : 1.8) + i * 0.37) % 1;
        const spread = ((i % 9) - 4) * (isFight ? 17 : 11) * ph - fishState.runDir * 14 * ph;
        const lift = Math.sin(ph * Math.PI) * (isFight ? 48 + (i % 5) * 14 : 18);
        const a = (1 - ph) * 0.88;
        ctx.fillStyle = `rgba(252, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx + spread, fy - lift, 1.8 + (1 - ph) * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. MACRO WATERLINE-OCCLUDED 7-目 LONG-TAIL CHINESE REED FLOAT
    let lineEndX = activeTargetX;
    let lineEndY = activeTargetY;
    if (isWatch || isCast) {
      const floatImg = assets?.readyImg('sprites/float_7mu.webp');
      const floatH = clamp(H * 0.38, 128, 224);
      const floatW = floatImg ? floatH * (floatImg.naturalWidth / Math.max(1, floatImg.naturalHeight)) : 16;

      const castP = clamp(fishState.timer / 0.46, 0, 1);
      const castArcY = isCast ? -Math.sin(castP * Math.PI) * H * 0.24 : 0;
      const fX = isCast ? lerp(W * 0.72, waterBaseX, castP) : activeTargetX;
      const muPx = floatH * 0.48;
      const dyPx = -fishState.bobY * muPx + castArcY;
      const floatTopY = waterBaseY - floatH * 0.35 + dyPx;
      const tiltRad = clamp(fishState.bobTiltZ * 0.85 + Math.sin(t * 1.9) * 0.018, -0.65, 0.65);

      lineEndX = fX + Math.sin(tiltRad) * (floatH * 0.22);
      lineEndY = Math.min(waterBaseY + 2, floatTopY + floatH * 0.06);

      if (!isCast) {
        const ringPulse = 1 + Math.sin(t * 2.8) * 0.14;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 252, 232, 0.68)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(fX, waterBaseY + 1, 14 * ringPulse, 3.4 * ringPulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 248, 215, 0.30)';
        ctx.beginPath(); ctx.ellipse(fX, waterBaseY + 1, 30 * ringPulse, 7.0 * ringPulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      if (floatImg) {
        if (!isCast) {
          ctx.save();
          ctx.beginPath(); ctx.rect(0, waterBaseY, W, H - waterBaseY); ctx.clip();
          ctx.globalAlpha = 0.34;
          ctx.translate(fX + Math.sin(t * 3.6) * 1.2, waterBaseY);
          ctx.rotate(tiltRad * 0.85);
          ctx.drawImage(floatImg, -floatW * 0.5, floatTopY - waterBaseY, floatW, floatH);
          ctx.restore();
        }
        ctx.save();
        if (!isCast) { ctx.beginPath(); ctx.rect(0, 0, W, waterBaseY + 1); ctx.clip(); }
        ctx.translate(fX, waterBaseY);
        ctx.rotate(tiltRad);
        ctx.shadowColor = 'rgba(18, 28, 24, 0.38)';
        ctx.shadowBlur = 4;
        ctx.drawImage(floatImg, -floatW * 0.5, floatTopY - waterBaseY, floatW, floatH);
        ctx.restore();
      }
    }

    // 5. FOREGROUND HAND-PAINTED WOODEN BOAT BOW (coiled rope, brass lantern & sleeping ginger cat!)
    const bowImg = assets?.readyImg('cockpit/bow_overlay.webp');
    if (bowImg) {
      const bowH = Math.min(H * 0.42, W * 0.44);
      const bowW = bowH * (bowImg.naturalWidth / Math.max(1, bowImg.naturalHeight));
      const bx = (W - bowW) * 0.5 + swayX;
      const by = H - bowH + Math.round(bowH * 0.02) + swayY;

      drawGradedEntity(ectx => {
        ectx.drawImage(bowImg, -bowW * 0.5, -bowH * 0.5, bowW, bowH);
      }, bx + bowW * 0.5, by + bowH * 0.5, bowW + 8, bowH + 8, phase, t, true);

      const lx = bx + bowW * 0.562;
      const ly = by + bowH * 0.54;
      const flick = 0.88 + Math.sin(t * 8.2) * 0.07 + Math.cos(t * 13.7) * 0.05;
      const lAlpha = phase === 'night' ? 0.72 : phase === 'dusk' ? 0.46 : 0.25;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, bowW * 0.26);
      lg.addColorStop(0, `rgba(255, 228, 145, ${(lAlpha * flick).toFixed(2)})`);
      lg.addColorStop(0.5, `rgba(248, 168, 72, ${(lAlpha * 0.36 * flick).toFixed(2)})`);
      lg.addColorStop(1, 'rgba(248, 168, 72, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, bowW * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 6. DRAMATIC NONLINEAR C-CURVE FLEXING BAMBOO ROD & ACOUSTIC WIND-LINE TREMOR WAVES
    if (fishState.mode !== 'idle') {
      const bend = clamp(fishState.rodBend || 0.08, 0.04, 1.18);
      const rodRootX = W * 0.74 + swayX * 0.8;
      const rodRootY = H + 26;
      const leanX = isFight ? fishState.runDir * W * (0.14 + tension * 0.11) : 0;
      const tipVibeX = isFight && tension > 0.32 ? Math.sin(t * 62) * tension * 5.8 : 0;
      const tipVibeY = isFight && tension > 0.32 ? Math.cos(t * 49) * tension * 4.5 : 0;

      const p0x = rodRootX, p0y = rodRootY;
      const p1x = W * 0.70 + leanX * 0.26;
      const p1y = H * (0.46 - bend * 0.17);
      const p2x = W * 0.62 + leanX * 0.74 - bend * W * 0.07;
      const p2y = H * (0.12 + bend * 0.07);
      const tipX = lerp(W * 0.57, activeTargetX, clamp(bend * 0.54, 0.12, 0.64)) + leanX * 0.35 + tipVibeX;
      const tipY = H * (0.18 + bend * 0.26) + tipVibeY;

      ctx.save();
      ctx.lineCap = 'round';
      const segs = 20;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, mu = 1 - u;
        pts.push({
          x: mu * mu * mu * p0x + 3 * mu * mu * u * p1x + 3 * mu * u * u * p2x + u * u * u * tipX,
          y: mu * mu * mu * p0y + 3 * mu * mu * u * p1y + 3 * mu * u * u * p2y + u * u * u * tipY,
          u,
        });
      }
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i + 1];
        const wSeg = lerp(14.5, 2.6, Math.pow(a.u, 0.72));
        ctx.strokeStyle = '#261409';
        ctx.lineWidth = wSeg + 2.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i + 1];
        const wSeg = lerp(13.0, 2.0, Math.pow(a.u, 0.72));
        ctx.strokeStyle = i % 3 === 0 ? '#9c642b' : '#d29a4e';
        ctx.lineWidth = wSeg;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 238, 188, 0.48)';
        ctx.lineWidth = Math.max(0.8, wSeg * 0.28);
        ctx.beginPath(); ctx.moveTo(a.x - 1, a.y - 1); ctx.lineTo(b.x - 1, b.y - 1); ctx.stroke();
        if (i === 4 || i === 8 || i === 12 || i === 16) {
          ctx.fillStyle = '#482814';
          ctx.beginPath(); ctx.arc(b.x, b.y, wSeg * 0.56, 0, Math.PI * 2); ctx.fill();
        }
      }

      const slack = isFight ? 0 : isCast ? 24 : 18;
      const lineMidX = (tipX + lineEndX) * 0.5;
      const lineMidY = (tipY + lineEndY) * 0.5 + slack;
      const linePx = clamp((fishState.lineThickness || 0.011) * 145, 1.3, 3.2);

      if (isFight && tension > 0.48) {
        const intensity = clamp((tension - 0.48) / 0.52, 0, 1);
        for (let k = -2; k <= 2; k++) {
          if (k === 0) continue;
          ctx.strokeStyle = tension > 0.78
            ? `rgba(255, 118, 82, ${(0.34 * intensity / Math.abs(k)).toFixed(2)})`
            : `rgba(255, 246, 206, ${(0.34 * intensity / Math.abs(k)).toFixed(2)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          const waveOff = k * (3.5 + intensity * 7.5) * Math.sin(t * 78 + k * 1.4);
          ctx.quadraticCurveTo(lineMidX + waveOff, lineMidY - waveOff * 0.35, lineEndX, lineEndY);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = isFight && tension > 0.80
        ? 'rgba(255, 224, 196, 0.96)'
        : 'rgba(248, 252, 242, 0.86)';
      ctx.lineWidth = linePx;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(lineMidX, lineMidY, lineEndX, lineEndY);
      ctx.stroke();
      ctx.restore();
    }

    drawAtmosphereMotes(W, H, phase, t, gpuUsed);
  }

  function render(state) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(rect.width * dpr);
    const ch = Math.floor(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    ctx.save();
    ctx.scale(dpr, dpr);
    if (state.halfFoldFocus) {
      renderHalfFold(state, rect.width, rect.height);
    } else {
      renderSail(state, rect.width, rect.height);
    }
    ctx.restore();
  }

  return {
    loadMap,
    getMap: () => curMap,
    getColliders: () => colliders,
    waterDepthMeters,
    screenToWater,
    hitTestMiniMap,
    attractNearestVisibleFish,
    clearCuriousFish,
    render,
  };
}
