/* Each run gets a fresh, opaque-origin frame. The host retains only its JSON snapshot. */
function createDuoGameCartridges({ read, readBytes, saveAsset, online, esc, closeOverlay, onClose, root, camera, ime }) {
  const idPattern = /^[a-z][a-z0-9-]{0,47}$/;
  const snapshots = new Map();
  const cacheStorageKey = 'duo.game-packages';
  const profilePrefix = 'duo.game-profile.';
  const otaPrefix = 'duo.game-ota.';
  const removedStorageKey = 'duo.game-removed';
  const cached = new Map();
  const removed = new Map();
  const assetWaiters = new Map();
  const otaInFlight = new Map();
  let assetReqSeq = 1;
  let catalog = [];
  let selected, frame, pending, key, request;
  let innerScreen = false;
  let posture = 'unknown';
  let halfFolded = false;
  let foldAxis = null;
  let foldStartPx = null;
  let foldEndPx = null;
  let activeSupportsHalfFold = false;
  let appActive = true;
  let cameraRequested = false, coverCamera = false, coverContent, gameTitle;
  const builtInList = [window.duoRouletteCartridge, window.duoQuietLakeCartridge].filter(Boolean);
  const builtInMap = new Map(builtInList.map(item => [item.id, item]));

  function validEntry(entry) {
    return entry && typeof entry.id === 'string' && idPattern.test(entry.id) &&
      typeof entry.title === 'string' && entry.title.length > 0 && entry.title.length <= 40 &&
      Number.isSafeInteger(entry.version) && entry.version > 0 &&
      (entry.halfFold === undefined || typeof entry.halfFold === 'boolean');
  }

  function supportsHalfFold(pack) {
    return !!(pack && (pack.halfFold === true || (typeof pack.js === 'string' && /\/\*\s*duo-half-fold\s*\*\//.test(pack.js))));
  }

  function availableEntries() {
    const items = new Map();
    builtInList.forEach(item => items.set(item.id, item));
    cached.forEach((item, id) => {
      const bi = builtInMap.get(id);
      if (!bi || item.version >= bi.version) items.set(id, item);
    });
    catalog.forEach(item => {
      const cur = items.get(item.id);
      if (!cur || item.version >= cur.version) items.set(item.id, item);
    });
    return [...items.values()];
  }

  function entries() {
    return availableEntries().filter(item => !removed.has(item.id));
  }

  function saveRemoved(next) {
    try {
      localStorage.setItem(removedStorageKey, JSON.stringify([...next]));
    } catch {
      return false;
    }
    removed.clear();
    next.forEach((title, id) => removed.set(id, title));
    return true;
  }

  function remove(id) {
    const item = entries().find(entry => entry.id === id);
    if (!item) return false;
    const next = new Map(removed).set(id, item.title);
    if (!saveRemoved(next)) return false;
    if (selected === id) close(false);
    if (cached.delete(id)) saveCache();
    return true;
  }

  function restore(id) {
    if (!removed.has(id) || !availableEntries().some(item => item.id === id)) return false;
    const next = new Map(removed);
    next.delete(id);
    return saveRemoved(next);
  }

  function cards() {
    return entries().map(item =>
      '<button class="cart" data-act="game-cartridge" data-id="' + item.id + '" style="--c:#5ef2e0">' +
      '<div class="label"><div class="t">' + esc(item.title) + '</div><div class="s">GAME</div></div></button>').join('');
  }

  async function refresh() {
    if (!online()) { catalog = []; return; }
    if (!request) {
      request = read('/api/game-cartridges', AbortSignal.timeout(5000))
        .then(data => { catalog = Array.isArray(data?.items) ? data.items.filter(validEntry).slice(0, 48) : []; })
        .catch(() => {})
        .finally(() => { request = null; });
    }
    await request;
  }

  function removeFrame() {
    stopCamera();
    if (pending) pending.abort();
    pending = null;
    if (frame) frame.remove();
    frame = null;
    coverCamera = false;
    coverContent = null;
    activeSupportsHalfFold = false;
    root.classList.remove('half-fold-cart');
    cameraButton.hidden = true;
  }

  function validPackage(pack, item) {
    const maxSource = builtInMap.has(pack?.id) ? 4194304 : 262144;
    return validEntry(pack) && pack.id === item.id && pack.version === item.version &&
      (pack.coverCamera === undefined || typeof pack.coverCamera === 'boolean') &&
      (pack.halfFold === undefined || typeof pack.halfFold === 'boolean') &&
      typeof pack.js === 'string' && pack.js.length > 0 && !/<\/script/i.test(pack.js) &&
      typeof pack.css === 'string' && !/<\/style/i.test(pack.css) &&
      pack.js.length + pack.css.length <= maxSource;
  }

  function loadProfile(id) {
    try {
      const value = localStorage.getItem(profilePrefix + id);
      if (value?.length <= 8192) return JSON.parse(value);
    } catch { /* The game can still keep a session snapshot. */ }
    return null;
  }

  function loadOtaContent(id) {
    const empty = { version: 0, maps: [], species: [], audio: {}, files: {} };
    try {
      const raw = localStorage.getItem(otaPrefix + id);
      if (!raw || raw.length > 524288) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      return {
        version: Number.isSafeInteger(parsed.version) && parsed.version >= 0 ? parsed.version : 0,
        maps: Array.isArray(parsed.maps) ? parsed.maps : [],
        species: Array.isArray(parsed.species) ? parsed.species : [],
        audio: parsed.audio && typeof parsed.audio === 'object' ? parsed.audio : {},
        files: parsed.files && typeof parsed.files === 'object' ? parsed.files : {},
      };
    } catch {
      return empty;
    }
  }

  function saveOtaContent(id, content) {
    try {
      const serialized = JSON.stringify(content);
      if (serialized.length <= 524288) localStorage.setItem(otaPrefix + id, serialized);
    } catch { /* Keep content in memory if storage quota is tight. */ }
  }

  function bytesToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  function persistNativeAsset(gameId, relPath, arrayBuffer) {
    if (!saveAsset) return Promise.resolve(true);
    const reqId = assetReqSeq++;
    const b64 = bytesToBase64(arrayBuffer);
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        assetWaiters.delete(reqId);
        resolve(false);
      }, 15000);
      assetWaiters.set(reqId, ok => {
        clearTimeout(timer);
        resolve(!!ok);
      });
      try {
        saveAsset(reqId, gameId, relPath, b64);
      } catch {
        clearTimeout(timer);
        assetWaiters.delete(reqId);
        resolve(false);
      }
    });
  }

  function assetSaved(result) {
    const reqId = result?.reqId;
    const cb = assetWaiters.get(reqId);
    if (!cb) return;
    assetWaiters.delete(reqId);
    cb(!!result?.ok);
  }

  function postOtaStatus(gameId, payload) {
    if (selected === gameId && frame?.contentWindow) {
      frame.contentWindow.postMessage({ type: 'duo-game-ota-status', ...payload }, '*');
    }
  }

  async function syncContent(id, { silent = true } = {}) {
    if (!idPattern.test(id)) return null;
    if (otaInFlight.has(id)) return otaInFlight.get(id);
    const run = (async () => {
      const local = loadOtaContent(id);
      if (!online() || !read) {
        if (!silent) postOtaStatus(id, { status: 'offline', content: local });
        return local;
      }
      if (!silent) postOtaStatus(id, { status: 'checking', content: local });
      let manifest;
      try {
        manifest = await read('/api/game-assets/' + id + '/manifest', AbortSignal.timeout(8000));
      } catch {
        if (!silent) postOtaStatus(id, { status: 'error', message: '未连接到扩展包服务', content: local });
        return local;
      }
      if (!manifest || typeof manifest !== 'object' || !Number.isSafeInteger(manifest.version)) {
        if (!silent) postOtaStatus(id, { status: 'uptodate', content: local });
        return local;
      }
      const remoteFiles = manifest.files && typeof manifest.files === 'object' ? manifest.files : {};
      const localFiles = local.files || {};
      const toDownload = [];
      for (const [rel, meta] of Object.entries(remoteFiles)) {
        const sha = typeof meta === 'string' ? meta : meta?.sha256;
        if (sha && localFiles[rel] !== sha) toDownload.push([rel, sha]);
      }
      const metaChanged = manifest.version > local.version ||
        JSON.stringify(manifest.maps || []) !== JSON.stringify(local.maps || []) ||
        JSON.stringify(manifest.species || []) !== JSON.stringify(local.species || []) ||
        JSON.stringify(manifest.audio || {}) !== JSON.stringify(local.audio || {});
      if (!toDownload.length && !metaChanged) {
        if (!silent) postOtaStatus(id, { status: 'uptodate', content: local });
        return local;
      }

      const nextFiles = { ...localFiles };
      let downloaded = 0;
      if (toDownload.length && readBytes) {
        for (const [rel, sha] of toDownload) {
          if (!silent) postOtaStatus(id, { status: 'downloading', done: downloaded, total: toDownload.length, file: rel });
          const buf = await readBytes('/api/game-assets/' + id + '/file/' + rel, AbortSignal.timeout(30000));
          const ok = await persistNativeAsset(id, rel, buf);
          if (!ok) throw new Error('资源写入失败: ' + rel);
          nextFiles[rel] = sha;
          downloaded += 1;
        }
      } else {
        for (const [rel, sha] of toDownload) nextFiles[rel] = sha;
      }

      const nextContent = {
        version: manifest.version,
        maps: Array.isArray(manifest.maps) ? manifest.maps : [],
        species: Array.isArray(manifest.species) ? manifest.species : [],
        audio: manifest.audio && typeof manifest.audio === 'object' ? manifest.audio : {},
        files: nextFiles,
      };
      saveOtaContent(id, nextContent);
      postOtaStatus(id, { status: 'updated', downloaded, content: nextContent });
      return nextContent;
    })().catch(err => {
      if (!silent) postOtaStatus(id, { status: 'error', message: err?.message || '同步失败', content: loadOtaContent(id) });
      return loadOtaContent(id);
    }).finally(() => {
      otaInFlight.delete(id);
    });
    otaInFlight.set(id, run);
    return run;
  }

  try {
    const raw = JSON.parse(localStorage.getItem(removedStorageKey));
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (!Array.isArray(item)) continue;
        const [id, title] = item;
        if (typeof id === 'string' && idPattern.test(id) && typeof title === 'string' && title.length <= 40)
          removed.set(id, title);
      }
    }
  } catch { /* Recover from unavailable or invalid local storage. */ }

  try {
    const raw = localStorage.getItem(cacheStorageKey);
    if (raw && raw.length <= 800000) {
      for (const pack of JSON.parse(raw)) {
        if (validPackage(pack, pack) && !removed.has(pack.id)) cached.set(pack.id, pack);
      }
    }
  } catch { /* Offline cache is optional. */ }

  function remember(pack) {
    cached.delete(pack.id);
    cached.set(pack.id, pack);
    saveCache();
  }

  function saveCache() {
    try {
      let serialized = JSON.stringify([...cached.values()]);
      while (serialized.length > 800000 && cached.size > 1) {
        cached.delete(cached.keys().next().value);
        serialized = JSON.stringify([...cached.values()]);
      }
      if (serialized.length <= 800000) localStorage.setItem(cacheStorageKey, serialized);
    } catch { /* Keep the downloaded package in memory if disk storage is unavailable. */ }
  }

  async function load(id, signal) {
    const onlineItem = catalog.find(item => item.id === id);
    const bi = builtInMap.get(id) || null;
    const cachedPack = cached.get(id) || null;
    const prior = (cachedPack && (!bi || cachedPack.version >= bi.version)) ? cachedPack : bi;
    if (onlineItem && online() && (!prior || onlineItem.version > prior.version)) {
      try {
        const remote = await read('/api/game-cartridges/' + id, signal);
        if (!signal.aborted && !removed.has(id) && validPackage(remote, onlineItem)) {
          remember(remote);
          return remote;
        }
      } catch (error) {
        if (signal.aborted || !prior) throw error;
      }
    }
    if (validPackage(prior, prior)) return prior;
    throw new Error('卡带文件不完整');
  }

  const status = document.createElement('p');
  const heading = document.createElement('strong');
  const header = document.createElement('header');
  const exit = document.createElement('button');
  exit.className = 'pbtn oct';
  exit.textContent = '退出卡带';
  exit.addEventListener('click', () => close(true));
  const cameraButton = document.createElement('button');
  cameraButton.className = 'pbtn oct';
  cameraButton.textContent = '双屏相机';
  cameraButton.hidden = true;
  cameraButton.setAttribute('aria-pressed', 'false');
  const cameraNotice = document.createElement('div');
  cameraNotice.className = 'game-camera-notice';
  cameraNotice.hidden = true;
  cameraNotice.setAttribute('role', 'status');
  cameraButton.addEventListener('click', () => {
    if (!coverCamera || !selected || !frame || !appActive || !innerScreen || posture !== 'flat' || document.hidden) return;
    if (cameraRequested) { stopCamera(); return; }
    cameraRequested = true;
    cameraStatus('starting');
    camera('start', currentCover());
  });
  const controls = document.createElement('div');
  controls.className = 'game-controls';
  controls.append(cameraButton, exit);
  header.append(heading, controls);
  root.append(header, cameraNotice, status);

  function currentCover() {
    return coverContent || { title: gameTitle, detail: '相机双屏模式' };
  }

  function stopCamera() {
    if (cameraRequested) {
      cameraStatus('stopped');
      camera?.('stop');
    }
    cameraRequested = false;
    cameraButton.setAttribute('aria-pressed', 'false');
    cameraButton.textContent = '双屏相机';
    cameraNotice.hidden = true;
  }

  function cameraStatus(state) {
    if (!cameraRequested) return;
    const messages = {
      starting: '正在启动后置相机…',
      camera: '相机预览中 · 等待系统启用外屏',
      dual: '相机预览中 · 外屏已连接',
      denied: '相机权限未开启',
      unsupported: '此设备没有相机双屏接口',
      unfold: '请完全展开并在内屏全屏打开贾维斯',
      error: '相机暂时无法启动',
      stopped: '',
    };
    if (!Object.hasOwn(messages, state)) return;
    cameraRequested = ['starting', 'camera', 'dual'].includes(state);
    cameraButton.setAttribute('aria-pressed', String(cameraRequested));
    cameraButton.textContent = cameraRequested ? '关闭双屏' : '双屏相机';
    cameraNotice.textContent = messages[state];
    cameraNotice.hidden = !messages[state];
    frame?.contentWindow?.postMessage({ type: 'duo-camera-status', state }, '*');
  }

  function computePosturePayload() {
    let localStart = null, localEnd = null;
    if (frame && Number.isFinite(foldStartPx) && Number.isFinite(foldEndPx)) {
      const rect = frame.getBoundingClientRect();
      if (rect.height > 0) {
        localStart = Math.round(foldStartPx - rect.top);
        localEnd = Math.round(foldEndPx - rect.top);
      }
    }
    return {
      posture,
      halfFolded: !!(halfFolded && innerScreen),
      axis: foldAxis,
      foldStart: localStart,
      foldEnd: localEnd,
    };
  }

  function pushPosture() {
    if (!frame || !activeSupportsHalfFold) return;
    root.classList.toggle('half-fold-cart', !!(halfFolded && innerScreen));
    requestAnimationFrame(() => {
      if (!frame) return;
      frame.contentWindow?.postMessage({ type: 'duo-posture', ...computePosturePayload() }, '*');
    });
  }

  function canRunOnCover(id) {
    return !innerScreen && posture === 'closed' && (id === 'memory-pairs' || id === 'quiet-lake');
  }

  function canRunSelected() {
    if (!appActive || document.hidden) return false;
    if (!innerScreen) return canRunOnCover(selected);
    if (posture === 'flat') return true;
    if (posture === 'half' || posture === 'unknown') {
      if (frame) return activeSupportsHalfFold;
      const biKnown = builtInMap.get(selected);
      const prior = cached.get(selected) || biKnown;
      const latest = catalog.find(item => item.id === selected);
      const known = latest && (!prior || latest.version > prior.version) ? latest : prior;
      // Check the fetched package before mounting when the catalog has no declaration.
      return known?.halfFold !== false || supportsHalfFold(known);
    }
    return false;
  }

  async function sync() {
    if (!selected) return;
    if (!canRunSelected()) {
      removeFrame();
      status.hidden = false;
      status.textContent = '完全展开 iPhone Duo 后继续。';
      return;
    }
    if (frame) {
      if (posture !== 'flat' && cameraRequested) stopCamera();
      cameraButton.hidden = !(coverCamera && posture === 'flat');
      pushPosture();
      return;
    }
    if (pending) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const timeout = setTimeout(() => controller.abort(), 8000);
    pending = controller;
    status.hidden = false;
    status.textContent = '正在打开卡带…';
    try {
      const pack = await load(selected, signal);
      if (signal.aborted) return;
      const allowHalf = supportsHalfFold(pack);
      if (!canRunOnCover(pack.id) && !(innerScreen && (posture === 'flat' || allowHalf))) {
        status.hidden = false;
        status.textContent = '完全展开 iPhone Duo 后继续。';
        return;
      }
      activeSupportsHalfFold = allowHalf;
      root.classList.toggle('half-fold-cart', !!(allowHalf && halfFolded && innerScreen));
      key = pack.id + ':' + pack.version;
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
      const state = JSON.stringify(snapshots.get(key) ?? null).replace(/</g, '\\u003c');
      const profile = JSON.stringify(loadProfile(pack.id)).replace(/</g, '\\u003c');
      const initialPosture = JSON.stringify(computePosturePayload()).replace(/</g, '\\u003c');
      coverCamera = !!camera && pack.coverCamera === true;
      const coverAPI = coverCamera ? ',coverImages:true,setCover(state){parent.postMessage({type:"duo-game-cover",state},"*")}' : '';
      const imeAPI = ime
        ? ',imeAvailable:true,imeQuery(buf,id){parent.postMessage({type:"duo-ime-query",buf,id},"*")},imeLearn(buf,word,len){parent.postMessage({type:"duo-ime-learn",buf,word,len},"*")}'
        : '';
      const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
      const assetBase = isHttp
        ? new URL('games/' + pack.id + '-assets/', location.href).href
        : 'duoasset://' + pack.id + '/';
      const assetSrc = isHttp ? location.origin : 'duoasset:';
      const otaContent = JSON.stringify(loadOtaContent(pack.id)).replace(/</g, '\\u003c');
      const script = 'Object.defineProperty(window,"Cartridge",{value:Object.freeze({state:' + state +
        ',profile:' + profile + ',posture:' + initialPosture +
        ',assetBase:' + JSON.stringify(assetBase) +
        ',otaContent:' + otaContent +
        ',checkContentUpdate(){parent.postMessage({type:"duo-game-ota-sync"},"*")},' +
        'save(state){parent.postMessage({type:"duo-game-state",state},"*")},' +
        'saveProfile(state){parent.postMessage({type:"duo-game-profile",state},"*")}' + coverAPI + imeAPI +
        '})});\n' + pack.js;
      const policy = "default-src 'none'; script-src 'nonce-" + nonce + "'; style-src 'unsafe-inline'; " +
        "img-src data: " + assetSrc + "; font-src data:; media-src data: " + assetSrc + "; connect-src " + assetSrc +
        "; frame-src 'none'; base-uri 'none'; form-action 'none'";
      const child = document.createElement('iframe');
      child.title = pack.title;
      child.setAttribute('sandbox', 'allow-scripts');
      child.addEventListener('load', () => {
        if (frame === child) {
          pushPosture();
          if (online()) syncContent(pack.id, { silent: true });
        }
      }, { once: true });
      child.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
        '<meta http-equiv="Content-Security-Policy" content="' + policy + '">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<style>' + pack.css + '</style></head><body><script nonce="' + nonce + '">' +
        script + '</script></body></html>';
      frame = child;
      root.append(child);
      gameTitle = pack.title;
      cameraButton.hidden = !(coverCamera && posture === 'flat');
      status.hidden = true;
    } catch {
      if (pending === controller) status.textContent = '卡带加载失败，退出后可重试。';
    } finally {
      clearTimeout(timeout);
      if (pending === controller) pending = null;
    }
  }

  function open(id) {
    const item = entries().find(entry => entry.id === id);
    if (!item) return;
    removeFrame();
    selected = id;
    heading.textContent = item.title;
    closeOverlay();
    root.hidden = false;
    sync();
  }

  function close(returnToLibrary) {
    removeFrame();
    selected = null;
    root.hidden = true;
    if (returnToLibrary) onClose();
  }

  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null') return;
    const type = event.data?.type;
    if (type === 'duo-ime-query') {
      if (!ime) return;
      const raw = typeof event.data.buf === 'string' ? event.data.buf.toLowerCase().replace(/[^a-z']/g, '').slice(0, 32) : '';
      const id = event.data.id;
      const list = raw && ime.ready ? ime.candidates(raw, 32).slice(0, 32) : [];
      frame.contentWindow?.postMessage({ type: 'duo-ime-result', id, buf: raw, items: list }, '*');
      return;
    }
    if (type === 'duo-ime-learn') {
      if (!ime?.ready) return;
      const buf = typeof event.data.buf === 'string' ? event.data.buf.toLowerCase().replace(/[^a-z']/g, '').slice(0, 32) : '';
      const word = typeof event.data.word === 'string' ? event.data.word.slice(0, 24) : '';
      const len = Number(event.data.len);
      if (buf && word && Number.isInteger(len) && len > 0 && len <= buf.length) {
        try { ime.learn(buf, { word, len }); } catch {}
      }
      return;
    }
    if (type === 'duo-game-cover') {
      if (!coverCamera) return;
      const content = event.data.state;
      const text = (value, size) => typeof value === 'string' ? value.trim().slice(0, size) : '';
      coverContent = { title: text(content?.title, 48) || gameTitle, detail: text(content?.detail, 140) };
      if (cameraRequested && typeof content?.image === 'string' && content.image.length <= 90000) coverContent.image = content.image;
      if (cameraRequested) camera?.('content', coverContent);
      return;
    }
    if (type === 'duo-game-ota-sync') {
      if (selected) syncContent(selected, { silent: false });
      return;
    }
    if (type !== 'duo-game-state' && type !== 'duo-game-profile') return;
    try {
      const state = JSON.stringify(event.data.state);
      const limit = type === 'duo-game-profile' ? 8192 : 65536;
      if (state == null || state.length > limit || new TextEncoder().encode(state).length > limit) return;
      if (type === 'duo-game-profile') localStorage.setItem(profilePrefix + selected, state);
      else {
        if (!snapshots.has(key) && snapshots.size >= 48) snapshots.delete(snapshots.keys().next().value);
        snapshots.set(key, JSON.parse(state));
      }
    } catch { /* The game may submit only JSON-serializable data. */ }
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', removeFrame);
  window.addEventListener('pageshow', sync);

  return {
    open, close, active: () => !!selected, cards, refresh, cameraStatus, entries, remove, restore,
    assetSaved, syncContent,
    removedEntries: () => {
      const available = new Set(availableEntries().map(item => item.id));
      return [...removed].map(([id, title]) => ({ id, title, available: available.has(id) }));
    },
    setActive(value) {
      appActive = value;
      sync();
    },
    setUnfolded(value) {
      const nextInner = !!value;
      const nextPosture = nextInner ? 'flat' : 'closed';
      if (innerScreen === nextInner && posture === nextPosture && !halfFolded) return;
      innerScreen = nextInner;
      posture = nextPosture;
      halfFolded = false;
      foldAxis = null;
      foldStartPx = null;
      foldEndPx = null;
      sync();
    },
    setPosture(info) {
      const nextInner = !!info?.inner;
      const nextPosture = info?.posture || (nextInner ? 'flat' : 'closed');
      const nextHalf = !!info?.halfFolded;
      const nextAxis = info?.axis || null;
      const nextStart = Number.isFinite(info?.foldStart) ? info.foldStart : null;
      const nextEnd = Number.isFinite(info?.foldEnd) ? info.foldEnd : null;
      const changed = nextInner !== innerScreen || nextPosture !== posture ||
        nextHalf !== halfFolded || nextAxis !== foldAxis ||
        nextStart !== foldStartPx || nextEnd !== foldEndPx;
      innerScreen = nextInner;
      posture = nextPosture;
      halfFolded = nextHalf;
      foldAxis = nextAxis;
      foldStartPx = nextStart;
      foldEndPx = nextEnd;
      if (changed) sync();
    },
  };
}
