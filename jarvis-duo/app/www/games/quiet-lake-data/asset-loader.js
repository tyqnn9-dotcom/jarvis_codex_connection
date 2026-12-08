// Studio Asset Loader for Quiet Lake (静湖垂钓) — Built-in + Incremental OTA Overlay Support
// Resolves bundled & OTA-downloaded assets via Cartridge.assetBase (duoasset://quiet-lake/ on iOS V0.2.41
// or same-origin /games/quiet-lake-assets/ in HTTP preview), with automatic SHA cache-busting on OTA updates!

export function createAssetLoader() {
  const C = window.Cartridge || {};
  let base = typeof C.assetBase === 'string' && C.assetBase
    ? C.assetBase
    : './quiet-lake-assets/';
  if (!base.endsWith('/')) base += '/';

  const imgCache = new Map();
  const waiters = new Map();
  const fileVersions = new Map();
  let loadedCount = 0;
  let failedCount = 0;

  function normalizeRel(rel) {
    return String(rel || '').replace(/^\/+/, '');
  }

  function url(rel) {
    const clean = normalizeRel(rel);
    const ver = fileVersions.get(clean);
    return base + clean + (ver ? `?v=${encodeURIComponent(ver)}` : '');
  }

  function applyFileVersions(filesMap) {
    if (!filesMap || typeof filesMap !== 'object') return false;
    let changed = false;
    for (const [rawRel, meta] of Object.entries(filesMap)) {
      const rel = normalizeRel(rawRel);
      const sha = typeof meta === 'string' ? meta : meta?.sha256;
      if (!rel || !sha) continue;
      const tag = String(sha).slice(0, 10);
      if (fileVersions.get(rel) !== tag) {
        fileVersions.set(rel, tag);
        imgCache.delete(rel);
        changed = true;
      }
    }
    return changed;
  }

  function img(rel, onReady) {
    const clean = normalizeRel(rel);
    let rec = imgCache.get(clean);
    if (!rec) {
      const el = new Image();
      el.decoding = 'async';
      el.crossOrigin = 'anonymous';
      rec = { el, state: 'loading', rel: clean };
      imgCache.set(clean, rec);
      el.onload = () => {
        rec.state = 'ready';
        loadedCount++;
        const list = waiters.get(clean);
        if (list) {
          waiters.delete(clean);
          for (const fn of list) { try { fn(el); } catch (_) {} }
        }
      };
      el.onerror = () => {
        rec.state = 'error';
        failedCount++;
        waiters.delete(clean);
      };
      el.src = url(clean);
    }
    if (rec.state === 'ready') {
      if (onReady) { try { onReady(rec.el); } catch (_) {} }
      return rec.el;
    }
    if (onReady && rec.state === 'loading') {
      let list = waiters.get(clean);
      if (!list) { list = []; waiters.set(clean, list); }
      list.push(onReady);
    }
    return null;
  }

  function readyImg(rel, onReady) {
    return img(rel, onReady);
  }

  function fishRel(spOrId) {
    if (spOrId && typeof spOrId === 'object') {
      if (typeof spOrId.art === 'string' && spOrId.art) return normalizeRel(spOrId.art);
      return `fish/sp_${String(spOrId.id).padStart(3, '0')}.webp`;
    }
    return `fish/sp_${String(spOrId).padStart(3, '0')}.webp`;
  }

  function fishImg(spOrId, onReady) {
    return img(fishRel(spOrId), onReady);
  }

  function preloadCore(mapId) {
    const core = [
      'cockpit/deck_base.webp',
      'cockpit/bow_overlay.webp',
      'cockpit/rod_reel.webp',
      'cockpit/landing_net.webp',
      'sprites/boat_top.webp',
      'sprites/angler_top.webp',
      'sprites/oar_left.webp',
      'sprites/oar_right.webp',
      'sprites/float_7mu.webp',
      'sprites/otter_swim.webp',
      'sprites/otter_float.webp',
      'fish/sp_005.webp',
    ];
    if (mapId) {
      core.unshift(`maps/${mapId}_sail.webp`, `maps/${mapId}_horizon.webp`);
    }
    for (const rel of core) img(rel);
  }

  function preloadMap(mapOrId) {
    if (!mapOrId) return;
    const mapId = typeof mapOrId === 'string' ? mapOrId : mapOrId.id;
    if (!mapId) return;
    img(`maps/${mapId}_sail.webp`);
    img(`maps/${mapId}_horizon.webp`);
    if (typeof mapOrId === 'object' && Array.isArray(mapOrId.zones)) {
      const seen = new Set([`maps/${mapId}_horizon.webp`]);
      for (const z of mapOrId.zones) {
        if (z && typeof z.horizon === 'string' && z.horizon && !seen.has(z.horizon)) {
          seen.add(z.horizon);
          img(z.horizon);
        }
      }
    }
  }

  return {
    base,
    url,
    applyFileVersions,
    img,
    readyImg,
    fishRel,
    fishImg,
    preloadCore,
    preloadMap,
    stats: () => ({ requested: imgCache.size, loaded: loadedCount, failed: failedCount }),
  };
}
