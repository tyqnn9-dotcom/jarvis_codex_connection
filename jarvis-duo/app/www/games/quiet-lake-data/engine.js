// 静湖垂钓 v6 — Route A Studio Ghibli Watercolor Edition (Jarvis Duo V0.2.41):
// 9 HD Biome Sailing Maps + 9 Eye-Level Horizon Backdrops, Layered First-Person Wooden Boat Cockpit,
// Macro Waterline-Occluded 7-目 Long-Tail Reed Float, Dramatic C-Curve Fighting Rod + Live Wind-Line Audio,
// All 104 Naturalist Watercolor Chinese Freshwater Fish Specimens & 5 Animated Ecological Aquariums.
import { createAssetLoader } from './asset-loader.js';
import { drawAnatomicalFish } from './fish-art.js';
import { createPondRenderer3D } from './renderer-studio.js';
import { TANK_DEFS, createAquariumController } from './aquarium.js';
import { createWildAudio } from './audio-wild.js';
import { createBoatCockpit } from './cockpit.js';

export function bootQuietLake(MAPS, SPECIES) {
  const C = window.Cartridge || { state: null, profile: null, posture: null, save() {}, saveProfile() {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const angleDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  const RARITY_LABEL = ['常', '珍', '稀', '传奇'];
  const TERRAIN_LABEL = {
    weed: '水草荷塘',
    wood: '倒木栈桩',
    shoal: '沙砾浅滩',
    reef: '青岩礁石',
    grotto: '溶洞暗泉',
    deep: '江心深渊',
  };
  const SIG_INFO = [
    { name: '脆顿1~2目', desc: '轻口吸食，浮漂干脆下顿1~2目稳停' },
    { name: '缓慢顶漂', desc: '微点后浮漂徐徐上顶2~3目送漂' },
    { name: '斜拉黑漂', desc: '沉稳点动后整尾有力斜拉没入水中' },
    { name: '疾速横移', desc: '浮漂倾斜并平稳横向拖走带出细纹' },
    { name: '先顶后黑', desc: '先轻顶1~2目含饵，随即果断黑漂下沉' },
    { name: '连点斜沉', desc: '连续两三下节奏点漂后斜向沉水' },
  ];
  const LINES = [
    { id: 0, label: '0.8号 细丝', maxKg: 2.5,   stealth: 1.00, waitMul: 1.0, thick: 0.008, tip: '灵敏快口 · 易断于大物' },
    { id: 1, label: '2.0号 溪流', maxKg: 6.5,   stealth: 0.78, waitMul: 1.5, thick: 0.011, tip: '均衡常用 · 兼顾鲤鳜' },
    { id: 2, label: '4.0号 湖库', maxKg: 16.0,  stealth: 0.56, waitMul: 2.4, thick: 0.014, tip: '中大物线 · 稳控青草鲇' },
    { id: 3, label: '6.0号 巨物', maxKg: 42.0,  stealth: 0.36, waitMul: 4.2, thick: 0.018, tip: '重型强线 · 搏斗鳡哲罗' },
    { id: 4, label: '10号 锚龙',  maxKg: 120.0, stealth: 0.20, waitMul: 7.5, thick: 0.023, tip: '深渊巨物 · 候鱼漫长极难断' },
  ];

  // ===================== DYNAMIC MAPS / SPECIES / AUDIO OTA REGISTRY =====================
  const speciesById = new Map();
  function rebuildSpeciesIndex() {
    speciesById.clear();
    for (const s of SPECIES) speciesById.set(s.id, s);
  }
  rebuildSpeciesIndex();

  function findSpeciesById(id) {
    return speciesById.get(id) || null;
  }

  function speciesInMap(sp, map) {
    if (!sp || !map) return false;
    if (Array.isArray(map.extraSpecies) && map.extraSpecies.includes(sp.id)) return true;
    if (Array.isArray(sp.maps)) return sp.maps.includes(map.id) || sp.maps.includes(map.idx);
    if (typeof sp.maps === 'number' && map.idx < 30) return (sp.maps & (1 << map.idx)) !== 0;
    return false;
  }

  function speciesInZone(sp, map, zone) {
    if (!speciesInMap(sp, map)) return false;
    if (zone && zone.terrain && Array.isArray(sp.hab) && sp.hab.length > 0) {
      return sp.hab.includes(zone.terrain);
    }
    return true;
  }

  function formatHabText(hab) {
    if (!Array.isArray(hab) || !hab.length) return '全水域地形';
    return hab.map(h => TERRAIN_LABEL[h] || h).join(' · ');
  }

  let otaVersion = 0;
  let otaAudioPending = null;
  const assets = createAssetLoader();
  window._qlAssets = assets;

  function normalizeOtaMap(raw, idx) {
    const id = String(raw.id);
    const maxDepth = Number.isFinite(raw.maxDepth) ? clamp(raw.maxDepth, 3, 40) : 12;
    const zones = Array.isArray(raw.zones) && raw.zones.length
      ? raw.zones
      : [
          { name: `${raw.name}浅湾`, cx: -12, cz: -8, baseDepth: Math.max(1.5, maxDepth * 0.25) },
          { name: `${raw.name}中潭`, cx: 10, cz: -7, baseDepth: maxDepth * 0.55 },
          { name: `${raw.name}深渊`, cx: 8, cz: 9, baseDepth: maxDepth * 0.92 },
        ];
    return {
      id,
      idx,
      name: String(raw.name || id),
      region: String(raw.region || '扩展生态水域'),
      desc: String(raw.desc || '通过 OTA 扩展包新增的淡水垂钓水域。'),
      maxDepth,
      worldW: Number.isFinite(raw.worldW) ? raw.worldW : 58,
      worldH: Number.isFinite(raw.worldH) ? raw.worldH : 46,
      seed: Number.isFinite(raw.seed) ? raw.seed : (idx + 1) * 1337,
      floraStyle: typeof raw.floraStyle === 'string' && raw.floraStyle ? raw.floraStyle : 'lotus',
      causticTint: Array.isArray(raw.causticTint) && raw.causticTint.length >= 3 ? raw.causticTint : undefined,
      audioFile: typeof raw.audioFile === 'string' ? raw.audioFile : undefined,
      bgmFile: typeof raw.bgmFile === 'string' ? raw.bgmFile : undefined,
      extraSpecies: Array.isArray(raw.extraSpecies) ? raw.extraSpecies : undefined,
      zones,
    };
  }

  function normalizeOtaSpecies(raw) {
    const cm = Array.isArray(raw.cm) && raw.cm.length >= 3 ? raw.cm : [15, 38, 55];
    return {
      id: raw.id | 0,
      n: String(raw.n || `鱼种#${raw.id}`),
      fam: String(raw.fam || '淡水鱼'),
      r: clamp(raw.r | 0, 0, 3),
      maps: Array.isArray(raw.maps) ? raw.maps : (typeof raw.maps === 'number' ? raw.maps : []),
      d: Array.isArray(raw.d) && raw.d.length >= 2 ? raw.d : [1, 8],
      cm,
      wt: Number.isFinite(raw.wt) ? raw.wt : 1.2,
      vis: Number.isFinite(raw.vis) ? raw.vis : 0.35,
      f: raw.f ?? 0,
      c: Array.isArray(raw.c) && raw.c.length >= 2 ? raw.c : ['#5e786c', '#e6e8df'],
      p: raw.p ?? 0,
      sig: clamp(raw.sig | 0, 0, SIG_INFO.length - 1),
      hab: Array.isArray(raw.hab) ? raw.hab : [],
      note: String(raw.note || '通过 OTA 扩展包收录的新增淡水鱼种。'),
      art: typeof raw.art === 'string' ? raw.art : undefined,
    };
  }

  function mergeOtaTables(ota) {
    if (!ota || typeof ota !== 'object') return { addedMaps: 0, addedSpecies: 0, filesChanged: false };
    const filesChanged = assets.applyFileVersions(ota.files || {});
    let addedMaps = 0, addedSpecies = 0;
    if (Number.isSafeInteger(ota.version) && ota.version > otaVersion) otaVersion = ota.version;

    if (Array.isArray(ota.maps)) {
      for (const rm of ota.maps) {
        if (!rm || typeof rm.id !== 'string' || !rm.name) continue;
        const existIdx = MAPS.findIndex(m => m.id === rm.id);
        if (existIdx >= 0) {
          MAPS[existIdx] = { ...MAPS[existIdx], ...normalizeOtaMap({ ...MAPS[existIdx], ...rm }, existIdx) };
        } else {
          MAPS.push(normalizeOtaMap(rm, MAPS.length));
          addedMaps++;
        }
      }
    }
    if (Array.isArray(ota.species)) {
      for (const rs of ota.species) {
        if (!rs || !Number.isInteger(rs.id) || !rs.n) continue;
        const norm = normalizeOtaSpecies(rs);
        const existIdx = SPECIES.findIndex(s => s.id === norm.id);
        if (existIdx >= 0) {
          SPECIES[existIdx] = { ...SPECIES[existIdx], ...norm };
        } else {
          SPECIES.push(norm);
          addedSpecies++;
        }
      }
      rebuildSpeciesIndex();
    }
    if (ota.audio && typeof ota.audio === 'object') {
      otaAudioPending = ota.audio;
    }
    return { addedMaps, addedSpecies, filesChanged };
  }

  // Merge offline-cached OTA expansion BEFORE decoding saved profile so OTA map/fish saves restore losslessly!
  if (C.otaContent) mergeOtaTables(C.otaContent);

  // ===================== COMPACT PROFILE CODEC (UP TO 8 KiB FOR 300+ OTA SPECIES!) =====================
  let nextUid = 1;
  function decodeProfile(raw) {
    const base = { v: 3, m: 'auto', s: 1, t: 0, map: 0, line: 1, dep: 3, pace: 0, d: {}, q: [] };
    if (!raw || typeof raw !== 'object') return base;
    if (['auto', 'day', 'dusk', 'night'].includes(raw.m)) base.m = raw.m;
    if (raw.s === 0 || raw.s === 1) base.s = raw.s;
    if (Number.isInteger(raw.t) && raw.t >= 0) base.t = raw.t;
    if (Number.isInteger(raw.map) && raw.map >= 0 && raw.map < MAPS.length) base.map = raw.map;
    if (Number.isInteger(raw.line) && raw.line >= 0 && raw.line < LINES.length) base.line = raw.line;
    if (Number.isFinite(raw.dep)) base.dep = clamp(Math.round(raw.dep * 2) / 2, 1, 40);
    if (raw.pace === 0 || raw.pace === 1) base.pace = raw.pace;

    // v3 packed base36 dex string OR v1/v2 legacy object
    if (typeof raw.ds === 'string' && raw.ds) {
      for (const part of raw.ds.split(',')) {
        const [a, b, c] = part.split(':');
        const id = parseInt(a, 36), cnt = parseInt(b, 36), mm = parseInt(c, 36);
        if (findSpeciesById(id) && cnt > 0) base.d[String(id)] = [cnt, mm || 100];
      }
    } else if (raw.d && typeof raw.d === 'object') {
      for (const k of Object.keys(raw.d)) {
        const e = raw.d[k];
        if (Array.isArray(e) && e.length >= 2 && findSpeciesById(Number(k))) {
          base.d[k] = [Math.max(1, e[0] | 0), Math.max(10, e[1] | 0)];
        }
      }
    }
    // Packed aquarium fish list: "id.mm.tank.feeds"
    if (typeof raw.qs === 'string' && raw.qs) {
      for (const part of raw.qs.split(',')) {
        const [a, b, c, d] = part.split('.');
        const id = parseInt(a, 36), mm = parseInt(b, 36), tIdx = parseInt(c, 36), fc = parseInt(d, 36) || 0;
        if (findSpeciesById(id) && tIdx >= 0 && tIdx < TANK_DEFS.length && mm > 0) {
          base.q.push({ uid: nextUid++, id, mm, t: tIdx, fc });
        }
      }
    }
    return base;
  }

  function encodeProfile(p) {
    const ds = Object.keys(p.d).map(k => {
      const [cnt, mm] = p.d[k];
      return `${Number(k).toString(36)}:${cnt.toString(36)}:${mm.toString(36)}`;
    }).join(',');
    const packQ = arr => arr.map(f => `${f.id.toString(36)}.${Math.round(f.mm).toString(36)}.${f.t.toString(36)}.${f.fc.toString(36)}`).join(',');
    let qSlice = p.q.slice(0, 42);
    let obj = { v: 3, m: p.m, s: p.s, t: p.t, map: p.map, line: p.line, dep: p.dep, pace: p.pace, ds, qs: packQ(qSlice) };
    while (JSON.stringify(obj).length > 7800 && qSlice.length > 0) {
      qSlice = qSlice.slice(1);
      obj.qs = packQ(qSlice);
    }
    return obj;
  }

  const profile = decodeProfile(C.profile);
  const savedSess = C.state && typeof C.state === 'object' ? C.state : null;

  let saveTimer = 0;
  function persistAll(immediate) {
    const run = () => {
      try { C.saveProfile(encodeProfile(profile)); } catch (_) {}
      try {
        C.save({
          v: 3, map: profile.map, bx: Math.round(boat.x * 100) / 100, bz: Math.round(boat.z * 100) / 100,
          ba: Math.round(boat.yaw * 100) / 100, hf: manualHalfFold ? 1 : 0,
        });
      } catch (_) {}
    };
    if (immediate) { clearTimeout(saveTimer); saveTimer = 0; run(); return; }
    if (!saveTimer) saveTimer = setTimeout(() => { saveTimer = 0; run(); }, 350);
  }

  // ===================== STUDIO ASSET PRELOAD & 19-TRACK + OTA AUDIO =====================
  assets.preloadCore(MAPS[profile.map]?.id || 'jiangnan');
  const audio = createWildAudio(profile.s !== 0, assets);
  if (otaAudioPending) audio.applyOtaAudio(otaAudioPending);

  // ===================== DOM STRUCTURE =====================
  const root = document.createElement('div');
  root.className = 'lake-app';
  root.dataset.phase = 'day';
  root.dataset.mode = 'sail';
  root.dataset.posture = 'flat';
  root.innerHTML = `
    <div class="upper-stage">
      <canvas class="lake-canvas"></canvas>

      <div class="hud-top">
        <div class="hud-group">
          <button class="pill-btn" data-act="map" type="button">
            <span class="map-dot"></span>
            <span class="map-label">江南荷塘湿地</span>
          </button>
          <button class="pill-btn" data-act="time" type="button">
            <span class="time-label">流光 · 晴午</span>
          </button>
          <div class="zone-badge">十里荷荡 · 水深 3.0m</div>
        </div>
        <div class="hud-group">
          <button class="pill-btn" data-act="sound" type="button" aria-pressed="true">
            <span class="sound-label">湖声开</span>
          </button>
        </div>
      </div>

      <!-- Focus banner inside Upper Stage during Half-Fold Fishing -->
      <div class="focus-hud" hidden>
        <div class="focus-chip focus-spot">十里荷荡 · 钓深 3.0m</div>
        <div class="focus-chip focus-bobber">浮漂待抛</div>
      </div>

      <!-- Interactive Zone Waypoint Overlay matching the top-right Bathymetry Mini-Map -->
      <div class="minimap-nav" aria-label="生态水域导航"></div>

      <!-- Sailing mode bottom-left rowing pad -->
      <div class="row-pad" role="slider" aria-label="划船舵盘">
        <div class="row-pad-ring"></div>
        <div class="row-knob">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 4.5v4.5M12 15v4.5M4.5 12H9M15 12h4.5M6.7 6.7l3.1 3.1M14.2 14.2l3.1 3.1M17.3 6.7l-3.1 3.1M9.8 14.2l-3.1 3.1"/></svg>
        </div>
        <div class="row-label">拖动划船</div>
      </div>

      <!-- Anchor & Enter Half-Fold Fishing CTA (shows when boat is stopped in Sail Mode) -->
      <button class="anchor-cta" data-act="enter-fish" type="button">
        <span class="anchor-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M5 13a7 7 0 0 0 14 0M3 13h3M18 13h3"/></svg></span>
        <span>停船下竿 · 半折专钓</span>
      </button>

      <div class="whisper">拖动左下划船找深潭 · 停船可开启半折专钓</div>

      <!-- Sailing mode bottom-right pills: Aquariums + 100-Species Atlas -->
      <div class="hud-br">
        <button class="dex-pill tank-pill" data-act="tank" type="button">
          <span class="tank-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#2d746d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10c3-1.5 6 1.5 9 0s6 1.5 9 0"/><circle cx="9" cy="14" r="1.2" fill="#2d746d"/><circle cx="15" cy="13" r="1" fill="#2d746d"/></svg></span>
          <span class="tank-count">鱼缸 0</span>
        </button>
        <button class="dex-pill atlas-pill" data-act="dex" type="button">
          <canvas class="dex-pill-fish" width="40" height="28"></canvas>
          <span class="dex-count">0</span>
          <span class="dex-div"></span>
          <span class="dex-sub">图鉴 0/104</span>
        </button>
      </div>
    </div>

    <!-- Physical / Virtual Half-Fold Hinge -->
    <div class="fold-hinge"></div>

    <!-- LOWER HALF: FIRST-PERSON IN-BOAT WOODEN COCKPIT CONSOLE (船内视角垂钓操作台) -->
    <div class="lower-console">
      <canvas class="cockpit-canvas"></canvas>
      <div class="console-bar">
        <div class="rig-group">
          <span class="rig-lbl">线组</span>
          <div class="line-pills"></div>
        </div>
        <div class="rig-group depth-group">
          <span class="rig-lbl">钓深</span>
          <button class="step-btn" data-dep="-1" type="button">−</button>
          <span class="depth-val">3.0m</span>
          <button class="step-btn" data-dep="1" type="button">+</button>
          <span class="stratum-tag">中层</span>
        </div>
        <div class="rig-group actions-group">
          <button class="mini-btn" data-act="pace" type="button" title="切换真实30分钟悠钓或轻闲节奏">轻闲节奏</button>
          <button class="mini-btn" data-act="chum" type="button">撒窝诱鱼</button>
          <button class="mini-btn" data-act="tank" type="button">鱼缸</button>
          <button class="mini-btn" data-act="dex" type="button">图鉴</button>
          <button class="mini-btn accent" data-act="exit-fish" type="button">起锚划船</button>
        </div>
      </div>

      <div class="console-body">
        <!-- Left live telemetry gauges -->
        <div class="console-gauges">
          <div class="gauge-row">
            <span class="g-lbl">线组张力</span>
            <div class="g-track"><div class="g-fill tension-fill"></div></div>
            <span class="g-num tension-num">0%</span>
          </div>
          <div class="gauge-row">
            <span class="g-lbl">鱼儿体力</span>
            <div class="g-track"><div class="g-fill stam-fill"></div></div>
            <span class="g-num stam-num">—</span>
          </div>
          <div class="gauge-stats">
            <div class="stat-pill"><small>距离</small><b class="dist-val">—</b></div>
            <div class="stat-pill"><small>守漂时长</small><b class="soak-val">00:00</b></div>
            <div class="stat-pill"><small>线组承重</small><b class="line-kg">6.5kg</b></div>
          </div>
        </div>

        <!-- Right Interactive Rod / Pull-Up / Directional Fight / Net Pad -->
        <div class="rod-deck" data-deck="idle">
          <div class="deck-coach">点按「抛竿下钩」或向上轻划入水</div>
          <div class="deck-visual">
            <div class="dir-arrow left">◀ 朝左顺势卸力</div>
            <div class="rod-grip">
              <div class="grip-ring"></div>
              <div class="grip-core">
                <span class="grip-title">抛竿下钩</span>
                <span class="grip-sub">停船周边垂钓</span>
              </div>
            </div>
            <div class="dir-arrow right">朝右顺势卸力 ▶</div>
          </div>
          <div class="pull-meter"><div class="pull-fill"></div></div>
          <button class="net-btn" data-act="net" type="button" hidden>抄网抄鱼入护！</button>
        </div>
      </div>
    </div>

    <!-- Catch Decision Card (Keep in Tank or Release) -->
    <div class="catch-backdrop">
      <div class="catch-card">
        <div class="catch-head">
          <canvas class="catch-art" width="220" height="128"></canvas>
          <div class="catch-meta">
            <div class="catch-cm">32.4 cm</div>
            <span class="catch-tag">初遇 · 珍</span>
            <span class="catch-origin">深水隐匿大物</span>
          </div>
        </div>
        <h2 class="catch-name">鳜鱼</h2>
        <div class="catch-fam">鳜科 · 上限可养至 70 cm</div>
        <p class="catch-line"></p>
        <div class="catch-actions">
          <button class="c-btn primary" data-catch="keep" type="button">放入鱼缸</button>
          <button class="c-btn" data-catch="release" type="button">就地放生</button>
        </div>
      </div>
    </div>

    <!-- Dynamic Ecological Map Selector Modal (9 Built-In + OTA Expansions) -->
    <div class="modal-backdrop map-modal">
      <div class="modal-sheet map-sheet">
        <div class="modal-head">
          <div>
            <h2 class="modal-title">中国淡水生态水域</h2>
            <span class="modal-sub map-modal-sub">9张真实流域大地图 · 104种淡水鱼 · 支持 OTA 扩展</span>
          </div>
          <div class="modal-head-actions">
            <button class="ota-sync-btn" data-act="ota-sync" type="button">检查扩展包</button>
            <button class="modal-close" data-close="map" type="button">收起</button>
          </div>
        </div>
        <div class="map-grid"></div>
      </div>
    </div>

    <!-- 100-Species Authentic Chinese Freshwater Fish Encyclopedia -->
    <div class="modal-backdrop dex-modal">
      <div class="modal-sheet dex-sheet">
        <div class="modal-head">
          <div>
            <h2 class="modal-title">中国淡水鱼图鉴</h2>
            <span class="modal-sub dex-stats">已收录 0 / 104 · 累计 0 尾</span>
          </div>
          <button class="modal-close" data-close="dex" type="button">收起</button>
        </div>
        <div class="dex-filters"></div>
        <div class="dex-grid"></div>
      </div>
    </div>

    <!-- 5 Progressive Unlockable Live Aquariums Modal -->
    <div class="modal-backdrop aq-modal"></div>
  `;
  document.body.appendChild(root);

  const $ = s => root.querySelector(s);
  const canvas = $('.lake-canvas');
  const mapLabel = $('.map-label');
  const timeLabel = $('.time-label');
  const soundBtn = $('[data-act="sound"]');
  const soundLabel = $('.sound-label');
  const zoneBadge = $('.zone-badge');
  const minimapNav = $('.minimap-nav');
  const focusHud = $('.focus-hud');
  const focusSpot = $('.focus-spot');
  const focusBobber = $('.focus-bobber');
  const rowPad = $('.row-pad');
  const rowKnob = $('.row-knob');
  const anchorCta = $('.anchor-cta');
  const whisperEl = $('.whisper');
  const tankCountEl = $('.tank-count');
  const dexCountEl = $('.dex-count');
  const dexSubEl = $('.dex-sub');
  const dexPillFish = $('.dex-pill-fish');
  const linePillsEl = $('.line-pills');
  const depthValEl = $('.depth-val');
  const stratumTagEl = $('.stratum-tag');
  const paceBtn = $('[data-act="pace"]');
  const chumBtn = $('[data-act="chum"]');
  const tensionFill = $('.tension-fill');
  const tensionNum = $('.tension-num');
  const stamFill = $('.stam-fill');
  const stamNum = $('.stam-num');
  const distVal = $('.dist-val');
  const soakValEl = $('.soak-val');
  const lineKgEl = $('.line-kg');
  const rodDeck = $('.rod-deck');
  const deckCoach = $('.deck-coach');
  const rodGrip = $('.rod-grip');
  const gripTitle = $('.grip-title');
  const gripSub = $('.grip-sub');
  const dirLeft = $('.dir-arrow.left');
  const dirRight = $('.dir-arrow.right');
  const pullFill = $('.pull-fill');
  const netBtn = $('.net-btn');
  const catchBackdrop = $('.catch-backdrop');
  const catchArt = $('.catch-art');
  const catchCmEl = $('.catch-cm');
  const catchTagEl = $('.catch-tag');
  const catchOriginEl = $('.catch-origin');
  const catchNameEl = $('.catch-name');
  const catchFamEl = $('.catch-fam');
  const catchLineEl = $('.catch-line');
  const keepBtn = $('[data-catch="keep"]');
  const relCatchBtn = $('[data-catch="release"]');
  const mapModal = $('.map-modal');
  const mapModalSub = $('.map-modal-sub');
  const otaSyncBtn = $('[data-act="ota-sync"]');
  const mapGrid = $('.map-grid');
  const dexModal = $('.dex-modal');
  const dexStatsEl = $('.dex-stats');
  const dexFiltersEl = $('.dex-filters');
  const dexGridEl = $('.dex-grid');
  const aqModal = $('.aq-modal');

  drawAnatomicalFish(dexPillFish.getContext('2d'), SPECIES[5], 40, 28, {});

  // ===================== HD STUDIO RENDERER, LAYERED COCKPIT & GAME STATE =====================
  const renderer = createPondRenderer3D(canvas, MAPS, SPECIES, assets);
  const cockpit = createBoatCockpit($('.cockpit-canvas'), assets);
  if (!renderer) {
    root.innerHTML = '<div style="padding:28px;color:#f6efe0;font-size:15px">当前环境不支持 2D 画布渲染。</div>';
    return;
  }

  const boat = {
    x: Number.isFinite(savedSess?.bx) ? clamp(savedSess.bx, -38, 38) : -14,
    z: Number.isFinite(savedSess?.bz) ? clamp(savedSess.bz, -30, 30) : -8,
    yaw: Number.isFinite(savedSess?.ba) ? savedSess.ba : 0.72,
    vx: 0, vz: 0, speed: 0,
    oarPhase: 0, oarDeploy: 0, oarSideBias: 0,
    lastWakeT: 0, lastOarSound: 0,
    pitch: 0, roll: 0, bobY: 0,
    zoneIdx: 0, zoneName: '', zoneTerrain: 'weed', zoneHorizon: '', spotDepth: 3.0,
    autoTarget: null,
  };
  const duck = { x: boat.x - 3.0, z: boat.z - 1.8, yaw: 0.4, phase: 0, wanderAng: 0.5, lastRip: 0 };
  const ripples = [];
  const splashes = [];
  function addRipple(x, z, maxR = 1.6, dur = 2.1, heavy = false) {
    ripples.push({ x, z, age: 0, dur, maxR: heavy ? -maxR : maxR });
    if (ripples.length > 24) ripples.shift();
  }
  function emitSplash(x, y, z, count, spread = 1.5, lift = 2.4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, spd = (0.35 + Math.random() * 0.85) * spread;
      splashes.push({ x, y, z, vx: Math.cos(a)*spd, vy: lift*(0.55+Math.random()*0.65), vz: Math.sin(a)*spd, age: 0, dur: 0.42+Math.random()*0.35, size: 0.14+Math.random()*0.12 });
    }
    if (splashes.length > 75) splashes.splice(0, splashes.length - 75);
  }

  const fishState = {
    mode: 'idle', // idle | casting | waiting | false_sig | bite | fighting | netting | caught
    timer: 0,
    soakStartMs: 0,
    soakSec: 0,
    hazardAcc: 0,
    chumUntilMs: 0,
    nearbyVisibleSp: null,
    biteWindow: 3.4,
    biteStrikeStart: 0.4,
    biteSig: 0,
    biteGlideDir: 1,
    falseKind: '',
    falseDur: 0.8,
    bobBaseX: 0, bobBaseZ: 0,
    bobX: 0, bobY: 0, bobZ: 0,
    bobTiltX: 0, bobTiltZ: 0,
    startX: 0, startY: 0, startZ: 0,
    targetX: 0, targetZ: 0,
    castDirYaw: 0,
    rodBend: 0,
    lineThickness: 0.011,
    rangeRingAlpha: 0, rangeRingPulse: 0,
    aimActive: false, aimX: 0, aimZ: 0,
    clampedCount: 0,
    emptyPulls: 0,
    // Rolled AT BITE TIME using elapsed soak duration!
    activeSp: null,
    activeCm: 0,
    activeWeightKg: 1,
    activeHidden: false,
    // Fighting physics (realistic big-fish stamina & fine-line snap!)
    tension: 0,
    stamina: 1,
    maxStamina: 1,
    distance: 8,
    runDir: 0,
    phaseTimer: 0,
    secondWindLeft: 0,
    fightX: 0, fightY: -0.05, fightZ: 0, fightYaw: 0,
    lastTickT: 0,
    pendingCatch: null,
    snaps: 0,
  };

  // ===================== HALF-FOLD POSTURE MANAGEMENT =====================
  let hostPosture = C.posture || { posture: 'flat', halfFolded: false };
  let manualHalfFold = savedSess?.hf === 1;

  function isHalfFoldActive() {
    const hwHalf = !!hostPosture?.halfFolded || (hostPosture?.posture === 'half' && hostPosture?.axis === 'horizontal');
    return hwHalf || manualHalfFold;
  }

  function applyLayoutMode() {
    const half = isHalfFoldActive();
    root.dataset.posture = half ? 'half' : 'flat';
    root.dataset.mode = half ? 'fish' : 'sail';
    focusHud.hidden = !half;
    const totalH = root.clientHeight || window.innerHeight;
    const hwHalf = !!hostPosture?.halfFolded || (hostPosture?.posture === 'half' && hostPosture?.axis === 'horizontal');
    if (hwHalf && Number.isFinite(hostPosture.foldStart) && Number.isFinite(hostPosture.foldEnd) && totalH > 320) {
      const upperPx = clamp(Math.round(hostPosture.foldStart), 140, totalH - 190);
      const gapPx = clamp(Math.round(hostPosture.foldEnd - hostPosture.foldStart), 4, 24);
      root.style.setProperty('--upper-h', upperPx + 'px');
      root.style.setProperty('--hinge-h', gapPx + 'px');
    } else if (half) {
      root.style.setProperty('--upper-h', '50%');
      root.style.setProperty('--hinge-h', '5px');
    } else {
      root.style.setProperty('--upper-h', '100%');
      root.style.setProperty('--hinge-h', '0px');
    }
    syncRigUI();
  }

  window.addEventListener('message', ev => {
    const data = ev.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'duo-posture') {
      hostPosture = data;
      if (data.halfFolded) {
        boat.vx = 0; boat.vz = 0;
        manualHalfFold = true;
      }
      applyLayoutMode();
      return;
    }
    if (data.type === 'duo-game-ota-status') {
      if (data.status === 'checking') {
        if (otaSyncBtn) { otaSyncBtn.disabled = true; otaSyncBtn.textContent = '检查中…'; }
      } else if (data.status === 'downloading') {
        if (otaSyncBtn) {
          otaSyncBtn.disabled = true;
          otaSyncBtn.textContent = `同步 ${data.done || 0}/${data.total || 1}…`;
        }
      } else if (data.status === 'updated' && data.content) {
        const res = mergeOtaTables(data.content);
        audio.applyOtaAudio(data.content.audio || null);
        if (res.filesChanged) renderer.loadMap(profile.map);
        syncTopHud();
        if (mapModal.classList.contains('open')) openMapModal();
        if (dexModal.classList.contains('open')) renderDexModal();
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = `OTA v${otaVersion}`; }
        const parts = [];
        if (res.addedMaps > 0) parts.push(`+${res.addedMaps}新水域`);
        if (res.addedSpecies > 0) parts.push(`+${res.addedSpecies}新鱼种`);
        if (data.downloaded > 0) parts.push(`同步${data.downloaded}项资源`);
        showWhisper(`OTA 扩展包已更新${parts.length ? '（' + parts.join(' · ') + '）' : ''}`, 'bite', 3600);
      } else if (data.status === 'uptodate') {
        if (otaSyncBtn) {
          otaSyncBtn.disabled = false;
          otaSyncBtn.textContent = otaVersion > 0 ? `最新 v${otaVersion}` : '已是最新';
        }
        showWhisper('当前地图、鱼种与音乐音效已是最新版本', '', 2200);
      } else if (data.status === 'offline') {
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = '检查扩展包'; }
        showWhisper('当前离线，使用已缓存的本地地图与鱼种资源', '', 2400);
      } else if (data.status === 'error') {
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = '重试更新'; }
        showWhisper(data.message || '扩展包检查失败，请稍后重试', '', 2600);
      }
    }
  });

  // ===================== NON-FIXED STOCHASTIC BITE ENGINE & SOAK-BONUS BIG FISH MODEL =====================
  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // Per-second stochastic bite hazard (NON-FIXED! Varies organically each cast; deeper & thicker line wait much longer, up to ~30m!)
  function biteHazardPerSec(depthM, lineIdx, soakSec) {
    const line = LINES[lineIdx] || LINES[1];
    // Real angling patience: shallow 1m + 0.8号 avg ~18s; deep 24m + 10号 avg ~12–25 min (capped at 30 min = 1800s)
    const meanTrueSec = clamp((14 + Math.pow(Math.max(1, depthM), 1.38) * 11.5) * line.waitMul, 12, 1400);
    // In Relaxed Pace (pace=0) scale mean smoothly into unpredictable ~4s–26s window while still fully stochastic!
    const meanSec = profile.pace === 1 ? meanTrueSec : clamp(3.8 + Math.pow(meanTrueSec, 0.42) * 1.1, 4, 26);
    const chumMul = Date.now() < fishState.chumUntilMs ? 2.35 : 1.0;
    // Slight rising hazard curve so ultra-long waits naturally resolve before 30 min
    const patienceCurve = 0.72 + clamp(soakSec / (meanSec * 1.5), 0, 0.95);
    return clamp((1 / meanSec) * chumMul * patienceCurve, 0.0004, 0.38);
  }

  // Called AT THE MOMENT OF BITE:
  // - Relaxed Pace (pace=0): STRICTLY Common (0) & Choice (1) species only! Rare (2) & Legendary (3) ONLY appear in True Pace (pace=1)!
  // - Longer soak duration steadily elevates big/rare/hidden fish probability!
  function rollFishAtBite(soakSec, nearbyVisibleSp) {
    const map = renderer.getMap();
    const activeZone = (map.zones && map.zones[boat.zoneIdx | 0]) || map.zones?.[0] || null;
    const depth = clamp(profile.dep, 1, boat.spotDepth);
    const allowRare = profile.pace === 1;

    const soakRef = allowRare ? 260 : 14;
    const soakBonus = clamp(soakSec / soakRef, 0, 1.8);

    const eligibleVisible = nearbyVisibleSp && speciesInZone(nearbyVisibleSp, map, activeZone) && (allowRare || nearbyVisibleSp.r <= 1) ? nearbyVisibleSp : null;
    const hiddenProb = clamp(0.46 + (depth / 22) * 0.42 + soakBonus * 0.16 + (eligibleVisible ? 0 : 0.28), 0.46, 0.97);
    const isHidden = Math.random() < hiddenProb || !eligibleVisible;

    let chosen = eligibleVisible;
    if (isHidden) {
      // Strict authentic micro-habitat filtering: habitat-bound species ONLY bite in their real terrain!
      let candidates = SPECIES.filter(s => speciesInZone(s, map, activeZone) && (allowRare || s.r <= 1));
      if (!candidates.length) candidates = SPECIES.filter(s => speciesInZone(s, map, activeZone));
      if (!candidates.length) candidates = SPECIES.filter(s => speciesInMap(s, map) && (allowRare || s.r <= 1));
      if (!candidates.length) candidates = SPECIES.filter(s => speciesInMap(s, map));
      if (!candidates.length) candidates = SPECIES.filter(s => allowRare || s.r <= 1);
      const weights = candidates.map(s => {
        const inDepth = depth >= s.d[0] - 0.5 && depth <= s.d[1] + 1.5;
        const depthDist = depth < s.d[0] ? s.d[0] - depth : depth > s.d[1] ? depth - s.d[1] : 0;
        const depthMatch = inDepth ? 5.0 : Math.max(0.08, 1.5 * Math.exp(-depthDist * 0.35));
        const depthRatio = depth / Math.max(8, map.maxDepth);
        const bigBonus = s.cm[1] >= 60
          ? (1.2 + depthRatio * 3.0 + soakBonus * 3.4)
          : s.cm[1] >= 35
            ? (1.0 + depthRatio * 1.3 + soakBonus * 1.5)
            : Math.max(0.18, 1.15 - depthRatio * 0.55 - soakBonus * 0.42);
        const rBase = s.r === 0
          ? Math.max(2.5, 11 - soakBonus * 4.0)
          : s.r === 1
            ? (6.0 + depthRatio * 3.5 + soakBonus * 2.2)
            : s.r === 2
              ? (2.0 + depthRatio * 5.8 + soakBonus * 4.5)
              : (0.45 + depthRatio * 4.6 + soakBonus * 4.2);
        const stealthBoost = 1.48 - s.vis * 0.65;
        const newBoost = profile.d[String(s.id)] ? 1.0 : 1.32;
        return depthMatch * bigBonus * rBase * stealthBoost * newBoost;
      });
      let sum = weights.reduce((a, b) => a + b, 0), r = Math.random() * sum;
      chosen = candidates[0] || SPECIES[0];
      for (let i = 0; i < candidates.length; i++) { r -= weights[i]; if (r <= 0) { chosen = candidates[i]; break; } }
    }

    const skew = (isHidden ? 0.36 : 0.10) + (depth / 28) * 0.28 + Math.min(0.45, soakBonus * 0.28);
    const u = clamp(Math.pow(Math.random(), Math.max(0.28, 1.42 - skew)), 0, 1);
    const cm = Math.round((chosen.cm[0] + u * (chosen.cm[1] - chosen.cm[0])) * 10) / 10;
    const sizeRatio = cm / Math.max(10, (chosen.cm[0] + chosen.cm[1]) * 0.5);
    const weightKg = Math.max(0.08, chosen.wt * Math.pow(sizeRatio, 2.25));

    return { sp: chosen, cm, weightKg, isHidden, soakBonus };
  }

  // ===================== UI SYNC & MODALS =====================
  function getUnlockedSpeciesCount() { return Object.keys(profile.d).length; }
  function autoPhase() { return ['day', 'dusk', 'night'][Math.floor(autoClock / 60) % 3]; }
  function activePhase() { return profile.m === 'auto' ? autoPhase() : profile.m; }

  let autoClock = 0;
  function syncTopHud() {
    const map = renderer.getMap();
    const ph = activePhase();
    root.dataset.phase = ph;
    mapLabel.textContent = map.name;
    const pName = ph === 'day' ? '晴午' : ph === 'dusk' ? '暮金' : '星夜';
    timeLabel.textContent = profile.m === 'auto' ? `流光 · ${pName}` : pName;
    soundBtn.setAttribute('aria-pressed', String(audio.enabled));
    soundLabel.textContent = audio.enabled ? '湖声开' : '静音';
    const unlocked = getUnlockedSpeciesCount();
    dexCountEl.textContent = String(profile.t);
    dexSubEl.textContent = `图鉴 ${unlocked}/${SPECIES.length}`;
    tankCountEl.textContent = `鱼缸 ${profile.q.length}`;
    dexStatsEl.textContent = `已收录 ${unlocked} / ${SPECIES.length} · 累计 ${profile.t} 尾`;
  }

  function stratumLabel(d) {
    if (d <= 2.5) return '浅表层';
    if (d <= 7) return '中水层';
    if (d <= 15) return '深潭底';
    return '深渊层';
  }

  function syncRigUI() {
    const maxD = Math.max(1, boat.spotDepth);
    profile.dep = clamp(profile.dep, 1, maxD);
    depthValEl.textContent = `${profile.dep.toFixed(1)}m`;
    stratumTagEl.textContent = stratumLabel(profile.dep);
    const line = LINES[profile.line];
    lineKgEl.textContent = `${line.maxKg}kg`;
    soakValEl.textContent = (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite')
      ? formatClock(fishState.soakSec)
      : '00:00';
    paceBtn.textContent = profile.pace === 1 ? '真实·全鱼种' : '轻闲·常/珍';
    paceBtn.classList.toggle('on', profile.pace === 1);
    linePillsEl.querySelectorAll('.line-pill').forEach((b, i) => b.classList.toggle('active', i === profile.line));
    const tLbl = TERRAIN_LABEL[boat.zoneTerrain] || '';
    focusSpot.textContent = `${boat.zoneName || renderer.getMap().name}${tLbl ? ' · ' + tLbl : ''} · 钓深 ${profile.dep.toFixed(1)}m / 水深 ${maxD.toFixed(1)}m`;
  }

  // Build line pills
  LINES.forEach((ln, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'line-pill';
    b.dataset.line = String(idx);
    b.textContent = ln.label.split(' ')[0];
    b.title = `${ln.label}（承重 ${ln.maxKg}kg · ${ln.tip}）`;
    b.addEventListener('click', () => {
      if (fishState.mode === 'fighting' || fishState.mode === 'netting') return;
      audio.unlock();
      profile.line = idx;
      fishState.lineThickness = ln.thick;
      syncRigUI();
      showWhisper(`切换 ${ln.label}（承重 ${ln.maxKg}kg · ${ln.tip}）`, '', 2400);
      persistAll(true);
    });
    linePillsEl.appendChild(b);
  });

  let whisperTimer = 0;
  function showWhisper(text, cls = '', holdMs = 3200) {
    clearTimeout(whisperTimer);
    whisperEl.textContent = text;
    whisperEl.className = 'whisper show' + (cls ? ' ' + cls : '');
    if (holdMs > 0) whisperTimer = setTimeout(() => whisperEl.classList.remove('show'), holdMs);
  }

  // ---- Map Selector Modal (Built-In + OTA Expansion Maps) ----
  function openMapModal() {
    if (mapModalSub) {
      mapModalSub.textContent = `${MAPS.length}张真实流域大地图 · ${SPECIES.length}种淡水鱼${otaVersion > 0 ? ` · OTA v${otaVersion}` : ' · 支持 OTA 扩展'}`;
    }
    mapGrid.innerHTML = '';
    MAPS.forEach(m => {
      const totalInMap = SPECIES.filter(s => speciesInMap(s, m)).length;
      const caughtInMap = SPECIES.filter(s => speciesInMap(s, m) && profile.d[String(s.id)]).length;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'map-card' + (m.idx === profile.map ? ' active' : '');
      card.dataset.mapIdx = String(m.idx);
      const thumbUrl = assets.url('maps/' + m.id + '_horizon.webp');
      card.innerHTML = `
        <div class="mc-thumb"><img src="${thumbUrl}" alt=""></div>
        <div class="mc-top">
          <strong>${m.name}</strong>
          <span class="mc-depth">最深 ${m.maxDepth}m</span>
        </div>
        <div class="mc-region">${m.region}</div>
        <p class="mc-desc">${m.desc}</p>
        <div class="mc-foot">
          <span>图鉴进度 ${caughtInMap} / ${totalInMap}</span>
          <span>${m.idx === profile.map ? '当前水域' : '前往垂钓 →'}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        switchMap(m.idx);
        mapModal.classList.remove('open');
      });
      mapGrid.appendChild(card);
    });
    mapModal.classList.add('open');
  }

  function renderMinimapPins() {
    if (!minimapNav) return;
    const map = renderer.getMap();
    const worldW = map.worldW || 92;
    const worldH = map.worldH || 72;
    minimapNav.innerHTML = '';
    (map.zones || []).forEach((z, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-pin' + (i === (boat.zoneIdx | 0) ? ' active' : '');
      b.dataset.zoneNav = String(i);
      const px = clamp(0.5 + (z.cx / worldW) * 1.15, 0.22, 0.78) * 100;
      const py = clamp(0.5 + (z.cz / worldH) * 1.15, 0.24, 0.76) * 100;
      b.style.left = px.toFixed(1) + '%';
      b.style.top = py.toFixed(1) + '%';
      b.title = `划船前往 ${z.name}（${TERRAIN_LABEL[z.terrain] || ''} · 水深 ${z.baseDepth}m）`;
      b.setAttribute('aria-label', `${z.name} ${Math.round(z.baseDepth)}米`);
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        audio.unlock();
        boat.autoTarget = { x: z.cx, z: z.cz, name: z.name };
        showWhisper(`正在划船前往「${z.name}」· ${TERRAIN_LABEL[z.terrain] || ''}…`, '', 2400);
      });
      minimapNav.appendChild(b);
    });
  }

  function switchMap(idx) {
    if (idx < 0 || idx >= MAPS.length) return;
    resetFishing();
    profile.map = idx;
    renderer.loadMap(idx);
    renderMinimapPins();
    const z0 = renderer.getMap().zones?.[0];
    boat.x = z0 ? z0.cx * 0.72 : -14;
    boat.z = z0 ? z0.cz * 0.72 : -8;
    boat.vx = 0; boat.vz = 0; boat.yaw = 0.72; boat.autoTarget = null;
    duck.x = boat.x - 3.5; duck.z = boat.z - 2.0;
    ripples.length = 0; splashes.length = 0;
    updateBoatZoneAndDepth();
    profile.dep = clamp(profile.dep, 1, boat.spotDepth);
    syncTopHud();
    syncRigUI();
    showWhisper(`已抵达「${renderer.getMap().name}」· 最深 ${renderer.getMap().maxDepth}m`, '', 2800);
    persistAll(true);
  }

  // ---- 100-Species Authentic Encyclopedia Modal ----
  let dexFilter = 'all'; // all | map | caught | r0 | r1 | r2 | r3
  function renderDexModal() {
    const filters = [
      ['all', `全部 (${SPECIES.length})`],
      ['zone', `当前钓点`],
      ['map', `当前水域`],
      ['caught', `已钓获 (${getUnlockedSpeciesCount()})`],
      ['r0', '常'], ['r1', '珍'], ['r2', '稀'], ['r3', '传奇'],
    ];
    dexFiltersEl.innerHTML = '';
    for (const [k, lbl] of filters) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dex-fbtn' + (dexFilter === k ? ' active' : '');
      b.textContent = lbl;
      b.addEventListener('click', () => { dexFilter = k; renderDexModal(); });
      dexFiltersEl.appendChild(b);
    }

    const curMapObj = MAPS[profile.map] || MAPS[0];
    const curZoneObj = (curMapObj.zones && curMapObj.zones[boat.zoneIdx | 0]) || curMapObj.zones?.[0] || null;
    const list = SPECIES.filter(sp => {
      if (dexFilter === 'zone') return speciesInZone(sp, curMapObj, curZoneObj);
      if (dexFilter === 'map') return speciesInMap(sp, curMapObj);
      if (dexFilter === 'caught') return !!profile.d[String(sp.id)];
      if (dexFilter === 'r0') return sp.r === 0;
      if (dexFilter === 'r1') return sp.r === 1;
      if (dexFilter === 'r2') return sp.r === 2;
      if (dexFilter === 'r3') return sp.r === 3;
      return true;
    });

    dexGridEl.innerHTML = '';
    const mapNamesFor = sp => MAPS.filter(m => speciesInMap(sp, m)).map(m => m.name.slice(0, 2)).join('/') || '多水域';
    for (const sp of list) {
      const rec = profile.d[String(sp.id)];
      const locked = !rec;
      const sig = SIG_INFO[sp.sig || 0];
      const item = document.createElement('div');
      item.className = 'dex-item' + (locked ? ' locked' : '');
      item.innerHTML = `
        <div class="dex-item-top">
          <canvas width="192" height="108"></canvas>
          <span class="dex-rarity r${sp.r}">${RARITY_LABEL[sp.r]}</span>
        </div>
        <div class="dex-item-name">${locked ? '？？？' : sp.n} <small>${sp.fam}</small></div>
        <div class="dex-hab">栖息：${formatHabText(sp.hab)}</div>
        <div class="dex-sig">漂相：${sig.name}</div>
        <div class="dex-item-hint">${locked ? `${mapNamesFor(sp)} · ${sp.d[0]}-${sp.d[1]}m · ${sig.desc}` : sp.note}</div>
        <div class="dex-item-foot">
          <span>${locked ? (sp.r >= 2 ? '仅真实模式' : '待发现') : `已钓 ${rec[0]} 尾`}</span>
          <span>${locked ? `${sp.cm[0]}-${sp.cm[1]}cm` : `纪录 ${(rec[1] / 10).toFixed(1)}cm`}</span>
        </div>
      `;
      drawAnatomicalFish(item.querySelector('canvas').getContext('2d'), sp, 192, 108, { locked });
      dexGridEl.appendChild(item);
    }
  }

  // ---- 5 Progressive Unlockable Live Aquariums ----
  function findOpenTank() {
    const spCnt = getUnlockedSpeciesCount();
    for (const td of TANK_DEFS) {
      if (spCnt < td.unlockSpecies) continue;
      const cur = profile.q.filter(f => f.t === td.id).length;
      if (cur < td.cap) return td.id;
    }
    return -1;
  }

  function growFish(f) {
    const sp = findSpeciesById(f.id) || SPECIES[0];
    const capMm = sp.cm[2] * 10;
    if (f.mm >= capMm) return false;
    // Balanced diminishing-returns growth toward authentic ceiling!
    const remain = capMm - f.mm;
    const gain = Math.max(3, Math.round(remain * 0.14 + Math.min(12, sp.cm[2] * 0.25)));
    f.mm = Math.min(capMm, f.mm + gain);
    f.fc += 1;
    // Sync compendium max record if grown fish breaks record? Keep wild record authentic, only update aquarium size!
    return true;
  }

  const aquarium = createAquariumController({
    container: aqModal,
    SPECIES,
    drawFish: drawAnatomicalFish,
    getTanks: () => profile.q,
    getUnlockedSpeciesCount,
    onFeedFish: uid => {
      const f = profile.q.find(x => x.uid === uid);
      if (f && growFish(f)) { audio.playPlop(1.2); persistAll(true); }
    },
    onFeedTank: tIdx => {
      let any = false;
      for (const f of profile.q) if (f.t === tIdx && growFish(f)) any = true;
      if (any) { audio.playPlop(1.1); persistAll(true); }
    },
    onMoveFish: (uid, targetTank) => {
      const f = profile.q.find(x => x.uid === uid);
      const td = TANK_DEFS[targetTank];
      if (!f || !td) return;
      if (getUnlockedSpeciesCount() < td.unlockSpecies) return;
      if (profile.q.filter(x => x.t === targetTank).length >= td.cap) return;
      f.t = targetTank;
      audio.playPlop(1.0);
      persistAll(true);
    },
    onReleaseFish: uid => {
      const idx = profile.q.findIndex(x => x.uid === uid);
      if (idx >= 0) {
        profile.q.splice(idx, 1);
        audio.playPlop(0.85);
        syncTopHud();
        persistAll(true);
      }
    },
    onClose: () => syncTopHud(),
  });

  // ===================== FISHING LIFECYCLE: CAST -> WAIT -> HOLD-PULL HOOKSET -> FIGHT -> NET =====================
  const MIN_CAST_DIST = 2.2, MAX_CAST_DIST = 7.4;

  function resetFishing() {
    fishState.mode = 'idle';
    fishState.timer = 0;
    fishState.rodBend = 0;
    fishState.tension = 0;
    fishState.stamina = 1;
    fishState.runDir = 0;
    fishState.activeSp = null;
    fishState.pendingCatch = null;
    renderer.clearCuriousFish();
    updateConsoleDisplay();
  }

  function clampCastPoint(wx, wz) {
    let dx = wx - boat.x, dz = wz - boat.z;
    let dist = Math.hypot(dx, dz), clamped = false;
    if (dist < 0.01) { dx = Math.sin(boat.yaw); dz = Math.cos(boat.yaw); dist = 1; }
    const ux = dx / dist, uz = dz / dist;
    if (dist > MAX_CAST_DIST) { dist = MAX_CAST_DIST; clamped = true; }
    else if (dist < MIN_CAST_DIST) { dist = MIN_CAST_DIST + 1.0; }
    const hw = renderer.getMap().worldW * 0.43, hh = renderer.getMap().worldH * 0.43;
    return { x: clamp(boat.x + ux * dist, -hw, hw), z: clamp(boat.z + uz * dist, -hh, hh), clamped };
  }

  function startCast(targetX, targetZ, fromBoatFront = false) {
    audio.unlock();
    catchBackdrop.classList.remove('open');
    let tx = targetX, tz = targetZ, clamped = false;
    if (fromBoatFront) {
      const dist = clamp(3.4 + (profile.dep / 24) * 3.4, MIN_CAST_DIST + 0.8, MAX_CAST_DIST - 0.3);
      tx = boat.x + Math.sin(boat.yaw) * dist;
      tz = boat.z + Math.cos(boat.yaw) * dist;
    } else {
      const c = clampCastPoint(targetX, targetZ);
      tx = c.x; tz = c.z; clamped = c.clamped;
    }
    fishState.mode = 'casting';
    fishState.timer = 0;
    fishState.startX = boat.x + Math.sin(boat.yaw) * 0.4;
    fishState.startY = 1.45;
    fishState.startZ = boat.z + Math.cos(boat.yaw) * 0.4;
    fishState.targetX = tx; fishState.targetZ = tz;
    fishState.bobX = fishState.startX; fishState.bobY = fishState.startY; fishState.bobZ = fishState.startZ;
    fishState.castDirYaw = Math.atan2(tx - boat.x, tz - boat.z);
    fishState.rodBend = 0.55;
    fishState.lineThickness = LINES[profile.line].thick;
    fishState.aimActive = false;

    if (clamped) {
      fishState.clampedCount += 1;
      fishState.rangeRingAlpha = 1.0;
      fishState.rangeRingPulse = 1.0;
      root.dataset.clamped = String(fishState.clampedCount);
      showWhisper('已达船周抛竿边界 · 划船靠近更远水域', 'range', 2600);
    } else {
      fishState.rangeRingAlpha = Math.max(fishState.rangeRingAlpha, 0.4);
    }
    audio.playCast();
    updateConsoleDisplay();
  }

  function enterWaiting() {
    fishState.mode = 'waiting';
    fishState.timer = 0;
    fishState.soakStartMs = Date.now();
    fishState.soakSec = 0;
    fishState.hazardAcc = 0;
    fishState.activeSp = null;
    fishState.bobBaseX = fishState.bobX;
    fishState.bobBaseZ = fishState.bobZ;
    fishState.bobTiltX = 0;
    fishState.bobTiltZ = 0;
    addRipple(fishState.bobX, fishState.bobZ, 1.85, 2.0, true);
    emitSplash(fishState.bobX, 0.04, fishState.bobZ, 8, 1.2, 1.8);
    audio.playPlop(0.95);
    fishState.nearbyVisibleSp = renderer.attractNearestVisibleFish(fishState.bobX, fishState.bobZ);
    updateConsoleDisplay();
  }

  // Silent real strike: NO text alert or cheat ring! Player reads the 7-目 long-tail float kinematics!
  function triggerBiteNow() {
    const roll = rollFishAtBite(fishState.soakSec, fishState.nearbyVisibleSp);
    fishState.activeSp = roll.sp;
    fishState.activeCm = roll.cm;
    fishState.activeWeightKg = roll.weightKg;
    fishState.activeHidden = roll.isHidden;
    fishState.biteSig = roll.sp.sig || 0;
    fishState.biteGlideDir = Math.random() > 0.5 ? 1 : -1;
    // Authentic strike timing windows tailored to each float signal
    fishState.biteStrikeStart = fishState.biteSig === 0 ? 0.30 : fishState.biteSig === 1 ? 0.45 : fishState.biteSig === 4 ? 0.80 : fishState.biteSig === 5 ? 0.90 : 0.25;
    fishState.biteWindow = fishState.biteSig === 0 ? 2.85 : 3.55;
    if (roll.isHidden) renderer.clearCuriousFish();
    fishState.mode = 'bite';
    fishState.timer = 0;
    addRipple(fishState.bobX, fishState.bobZ, 1.45, 1.6, false);
    updateConsoleDisplay();
  }

  function triggerEmptyPull(reason) {
    fishState.emptyPulls += 1;
    root.dataset.emptyPulls = String(fishState.emptyPulls);
    audio.playCast();
    emitSplash(fishState.bobX, 0.06, fishState.bobZ, 6, 1.1, 1.5);
    addRipple(fishState.bobX, fishState.bobZ, 1.5, 1.5, false);
    resetFishing();
    showWhisper(reason, 'range', 2600);
  }

  function triggerHooksetSuccess() {
    if (fishState.mode !== 'bite') return;
    const sp = fishState.activeSp || SPECIES[0];
    const line = LINES[profile.line];
    const wt = fishState.activeWeightKg;
    const powerRatio = wt / line.maxKg;

    fishState.mode = 'fighting';
    fishState.timer = 0;
    // Realistic endurance scaling: small fish quick (~5-9s), large & giant fish require prolonged multi-round fighting!
    const massTier = wt < 1.5 ? 0 : wt < 5.5 ? 1 : wt < 18 ? 2 : 3;
    fishState.maxStamina = massTier === 0 ? 1.0 : massTier === 1 ? 2.1 : massTier === 2 ? 4.2 : 7.2;
    fishState.stamina = fishState.maxStamina;
    fishState.distance = clamp(4.8 + profile.dep * 0.28 + Math.pow(wt, 0.45) * 2.4, 4.8, 25.0);
    fishState.secondWindLeft = massTier >= 3 ? 2 : massTier >= 2 ? 1 : 0;
    fishState.tension = clamp(0.28 + powerRatio * 0.34, 0.24, 0.84);
    fishState.runDir = Math.random() > 0.5 ? 1 : -1;
    fishState.phaseTimer = clamp(1.6 + massTier * 0.65 + Math.random() * 1.1, 1.5, 4.2);
    fishState.fightX = fishState.bobX;
    fishState.fightY = -0.10;
    fishState.fightZ = fishState.bobZ;
    fishState.fightYaw = fishState.castDirYaw + Math.PI;
    fishState.rodBend = 0.88;
    addRipple(fishState.bobX, fishState.bobZ, 2.5, 2.2, true);
    emitSplash(fishState.bobX, 0.08, fishState.bobZ, 15, 2.0, 2.9);
    audio.playBite();
    const warn = powerRatio > 1.25
      ? `沉重巨物发力！${line.label} 承受极限，紧绷切线风险极高！`
      : massTier >= 2
        ? '中了大鱼！稳住耐心多回合顺势卸力，等它脱力再往回拉！'
        : '刺鱼成功！紧绷时朝鱼方向卸力，脱力时往回拉！';
    showWhisper(warn, 'bite', 3800);
    updateConsoleDisplay();
  }

  function triggerLineSnap() {
    fishState.snaps += 1;
    root.dataset.snaps = String(fishState.snaps);
    audio.playSnap();
    emitSplash(fishState.fightX, 0.08, fishState.fightZ, 12, 1.8, 2.4);
    const bigHint = fishState.activeWeightKg > LINES[profile.line].maxKg
      ? `水下巨物拉断了 ${LINES[profile.line].label}！建议换更粗线组或顺势卸力`
      : '线组张力过载断线跑鱼！鱼发力时请朝鱼的方向划动卸力';
    resetFishing();
    showWhisper(bigHint, 'range', 4000);
  }

  function triggerNetCatch() {
    if (fishState.mode !== 'netting' || !fishState.activeSp) return;
    const sp = fishState.activeSp;
    const cm = fishState.activeCm;
    const cm10 = Math.round(cm * 10);
    const key = String(sp.id);
    const prev = profile.d[key];
    const isNew = !prev;
    const isRec = !isNew && cm10 > prev[1];

    profile.t += 1;
    profile.d[key] = prev ? [prev[0] + 1, Math.max(prev[1], cm10)] : [1, cm10];
    fishState.pendingCatch = { sp, cm, mm: cm10, isNew, isRec, hidden: fishState.activeHidden };
    fishState.mode = 'caught';
    fishState.rodBend = 0.15;
    addRipple(fishState.fightX, fishState.fightZ, 2.6, 2.2, true);
    emitSplash(fishState.fightX, 0.12, fishState.fightZ, 20, 2.2, 3.4);
    audio.playCatch(sp.r);

    // Populate Catch Decision Card
    drawAnatomicalFish(catchArt.getContext('2d'), sp, catchArt.width, catchArt.height, {});
    catchNameEl.textContent = sp.n;
    catchFamEl.textContent = `${sp.fam} · 鱼缸可养至上限 ${sp.cm[2]} cm`;
    catchCmEl.textContent = `${cm.toFixed(1)} cm`;
    catchLineEl.textContent = sp.note;
    catchOriginEl.textContent = fishState.activeHidden
      ? (cm >= 38 ? '深水隐匿大物' : '水下暗流隐现')
      : '浅水可见鱼群';
    if (isNew) { catchTagEl.textContent = `初遇 · ${RARITY_LABEL[sp.r]}`; catchTagEl.className = 'catch-tag new'; }
    else if (isRec) { catchTagEl.textContent = `新纪录 · ${RARITY_LABEL[sp.r]}`; catchTagEl.className = 'catch-tag new'; }
    else { catchTagEl.textContent = RARITY_LABEL[sp.r]; catchTagEl.className = 'catch-tag' + (sp.r >= 2 ? ' rare' : ''); }

    const openTank = findOpenTank();
    keepBtn.disabled = openTank < 0;
    keepBtn.textContent = openTank >= 0 ? `放入鱼缸（缸${openTank + 1}）` : '全部鱼缸已满';
    catchBackdrop.classList.add('open');

    syncTopHud();
    persistAll(true);
    updateConsoleDisplay();
  }

  // ===================== INTERACTIVE ROD DECK TOUCH GESTURES (HOLD + PULL UP / FOLLOW / REEL) =====================
  const deckPtr = { active: false, id: -1, sx: 0, sy: 0, dx: 0, dy: 0, upProgress: 0 };

  function updateConsoleDisplay() {
    const m = fishState.mode;
    rodDeck.dataset.deck = m;
    netBtn.hidden = m !== 'netting';
    dirLeft.classList.remove('active', 'ok');
    dirRight.classList.remove('active', 'ok');

    if (m === 'idle') {
      focusBobber.textContent = '浮漂待抛';
      deckCoach.textContent = '轻点「抛竿下钩」投入船周设定水深';
      gripTitle.textContent = '抛竿下钩';
      gripSub.textContent = `${LINES[profile.line].label} · ${profile.dep.toFixed(1)}m`;
      pullFill.style.width = '0%';
      tensionFill.style.width = '0%'; tensionNum.textContent = '0%';
      stamFill.style.width = '0%'; stamNum.textContent = '—';
      distVal.textContent = '—';
    } else if (m === 'casting') {
      focusBobber.textContent = '抛竿落水…';
      deckCoach.textContent = '浮漂划过弧线入水…';
      gripTitle.textContent = '抛竿中'; gripSub.textContent = '静候入水';
    } else if (m === 'waiting' || m === 'false_sig' || m === 'bite') {
      // NO SPOILERS! Keep UI completely calm & identical across waiting, false signals, and real bites — read the 7-目 long-tail float!
      focusBobber.textContent = `静心观漂 · ${formatClock(fishState.soakSec)}`;
      deckCoach.textContent = '专注7目浮漂 · 看准顿口/顶漂/黑漂再上拉提竿';
      gripTitle.textContent = '按住上拉';
      gripSub.textContent = '观漂提竿 · 轻点收竿';
      soakValEl.textContent = formatClock(fishState.soakSec);
      if (!deckPtr.active) pullFill.style.width = '0%';
    } else if (m === 'fighting') {
      const tPct = Math.round(fishState.tension * 100);
      const sPct = Math.round((fishState.stamina / Math.max(0.1, fishState.maxStamina)) * 100);
      tensionFill.style.width = tPct + '%';
      tensionFill.dataset.lvl = tPct >= 75 ? 'danger' : tPct >= 48 ? 'warn' : 'safe';
      tensionNum.textContent = tPct + '%';
      stamFill.style.width = sPct + '%';
      stamNum.textContent = sPct + '%';
      distVal.textContent = fishState.distance.toFixed(1) + 'm';

      if (fishState.runDir < 0) {
        focusBobber.textContent = `遛鱼中 · ◀ 向左猛冲 (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = tPct > 65 ? '线绷太紧！快向左划动顺鱼卸力！' : '鱼向左冲！按住向左划动卸力消磨体力';
        gripTitle.textContent = '← 向左顺势';
        gripSub.textContent = '防止断线';
        dirLeft.classList.add('active');
        if (deckPtr.active && deckPtr.dx < -14) dirLeft.classList.add('ok');
      } else if (fishState.runDir > 0) {
        focusBobber.textContent = `遛鱼中 · 向右猛冲 ▶ (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = tPct > 65 ? '线绷太紧！快向右划动顺鱼卸力！' : '鱼向右冲！按住向右划动卸力消磨体力';
        gripTitle.textContent = '向右顺势 →';
        gripSub.textContent = '防止断线';
        dirRight.classList.add('active');
        if (deckPtr.active && deckPtr.dx > 14) dirRight.classList.add('ok');
      } else {
        focusBobber.textContent = `鱼儿脱力！往回拉收线 (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = '鱼已脱力！按住向下/往回拉动迅速收线！';
        gripTitle.textContent = '↓ 往回拉收线';
        gripSub.textContent = `距船 ${fishState.distance.toFixed(1)}m`;
      }
      pullFill.style.width = Math.round(clamp((1 - (fishState.distance - 1.6) / 10) * 100, 0, 100)) + '%';
    } else if (m === 'netting') {
      focusBobber.textContent = '水下脱力近船！快抄网！';
      deckCoach.textContent = '鱼儿筋疲力尽靠近船边，点击下方「抄网抄鱼入护」揭晓渔获！';
      gripTitle.textContent = '可抄鱼';
      gripSub.textContent = '点下方抄网';
      distVal.textContent = fishState.distance.toFixed(1) + 'm';
      stamFill.style.width = '0%'; stamNum.textContent = '脱力';
      pullFill.style.width = '100%';
    }
  }

  rodDeck.addEventListener('click', e => {
    if (e.target.closest('.net-btn')) return;
    if (fishState.mode === 'idle') {
      audio.unlock();
      startCast(0, 0, true);
    }
  });
  rodDeck.addEventListener('pointerdown', e => {
    if (e.target.closest('.net-btn')) return;
    e.preventDefault();
    audio.unlock();
    if (fishState.mode === 'idle') {
      startCast(0, 0, true);
      return;
    }
    deckPtr.active = true;
    deckPtr.id = e.pointerId;
    deckPtr.sx = e.clientX;
    deckPtr.sy = e.clientY;
    deckPtr.dx = 0; deckPtr.dy = 0; deckPtr.upProgress = 0;
    try { rodDeck.setPointerCapture(e.pointerId); } catch (_) {}
    rodGrip.classList.add('held');
  });
  rodDeck.addEventListener('pointermove', e => {
    if (!deckPtr.active || e.pointerId !== deckPtr.id) return;
    e.preventDefault();
    deckPtr.dx = e.clientX - deckPtr.sx;
    deckPtr.dy = e.clientY - deckPtr.sy;
    const tx = clamp(deckPtr.dx * 0.45, -42, 42);
    const ty = clamp(deckPtr.dy * 0.45, -34, 34);
    rodGrip.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;

    if (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') {
      // Anytime Hold & Pull Upward to strike! Real signal -> HOOK; false/no signal -> Empty Hook (空竿)!
      deckPtr.upProgress = clamp(-deckPtr.dy / 34, 0, 1);
      pullFill.style.width = Math.round(deckPtr.upProgress * 100) + '%';
      if (deckPtr.upProgress >= 1) {
        deckPtr.active = false;
        rodGrip.classList.remove('held');
        rodGrip.style.transform = '';
        if (fishState.mode === 'bite' && fishState.timer >= fishState.biteStrikeStart * 0.65) {
          triggerHooksetSuccess();
        } else if (fishState.mode === 'false_sig') {
          triggerEmptyPull(fishState.falseKind === 'brush'
            ? '空竿！方才是鱼身蹭线闪漂，并非实口'
            : '空竿！小杂鱼闹漂乱抖，未真正吞钩');
        } else {
          triggerEmptyPull('空竿！浮漂尚未出现有效实口信号');
        }
      }
    }
  });
  const endDeckPtr = e => {
    if (!deckPtr.active || e.pointerId !== deckPtr.id) return;
    const moved = Math.hypot(deckPtr.dx, deckPtr.dy);
    deckPtr.active = false;
    deckPtr.id = -1;
    deckPtr.dx = 0; deckPtr.dy = 0;
    rodGrip.classList.remove('held');
    rodGrip.style.transform = '';
    if ((fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') && moved < 12) {
      resetFishing();
      showWhisper('轻收鱼线', '', 1600);
    }
  };
  rodDeck.addEventListener('pointerup', endDeckPtr);
  rodDeck.addEventListener('pointercancel', endDeckPtr);

  const lowerConsole = $('.lower-console');
  lowerConsole.addEventListener('click', e => {
    if (e.target.closest('button, .rod-deck')) return;
    const hit = cockpit.hitTest(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.type === 'line') {
      const btn = linePillsEl.querySelector(`.line-pill[data-line="${hit.idx}"]`);
      if (btn) btn.click();
    } else if (hit.type === 'chum') {
      chumBtn.click();
    } else if (hit.type === 'depth') {
      const btn = root.querySelector(`[data-dep="${hit.delta > 0 ? '1' : '-1'}"]`);
      if (btn) btn.click();
    } else if (hit.type === 'net' && fishState.mode === 'netting') {
      triggerNetCatch();
    }
  });

  netBtn.addEventListener('click', () => triggerNetCatch());

  // ===================== SAILING CONTROLS & BOAT-PERIMETER TAP =====================
  const stick = { active: false, id: -1, dx: 0, dy: 0 };
  const keys = { up: false, down: false, left: false, right: false };
  const MAX_KNOB = 28;

  function updateStick(cx, cy) {
    const r = rowPad.getBoundingClientRect();
    let dx = cx - (r.left + r.width * 0.5), dy = cy - (r.top + r.height * 0.5);
    const len = Math.hypot(dx, dy);
    if (len > MAX_KNOB) { dx = (dx / len) * MAX_KNOB; dy = (dy / len) * MAX_KNOB; }
    stick.dx = dx / MAX_KNOB; stick.dy = dy / MAX_KNOB;
    rowKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    if (len > 5 && fishState.mode !== 'idle') resetFishing();
  }
  rowPad.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); audio.unlock();
    stick.active = true; stick.id = e.pointerId; rowPad.classList.add('active');
    try { rowPad.setPointerCapture(e.pointerId); } catch (_) {}
    updateStick(e.clientX, e.clientY);
  });
  rowPad.addEventListener('pointermove', e => { if (stick.active && e.pointerId === stick.id) { e.preventDefault(); updateStick(e.clientX, e.clientY); } });
  const endStick = e => {
    if (e.pointerId !== stick.id) return;
    stick.active = false; stick.id = -1; stick.dx = 0; stick.dy = 0;
    rowPad.classList.remove('active'); rowKnob.style.transform = '';
  };
  rowPad.addEventListener('pointerup', endStick);
  rowPad.addEventListener('pointercancel', endStick);

  // Tapping the top-right bathymetry mini-map smoothly auto-rows the boat to that zone/spot!
  // Tapping open lake water creates ONLY a calm soothing ripple (strictly NO lake-tap casting!).
  canvas.addEventListener('pointerdown', e => {
    if (isHalfFoldActive() || mapModal.classList.contains('open') || dexModal.classList.contains('open') || aquarium.isOpen() || catchBackdrop.classList.contains('open')) return;
    audio.unlock();
    const mmHit = renderer.hitTestMiniMap?.(e.clientX, e.clientY);
    if (mmHit) {
      boat.autoTarget = { x: mmHit.x, z: mmHit.z, name: mmHit.zoneName };
      showWhisper(mmHit.zoneName ? `正在划船前往「${mmHit.zoneName}」…` : '正在划船前往目标水域…', '', 2400);
      return;
    }
    const wp = renderer.screenToWater(e.clientX, e.clientY);
    if (!wp) return;
    addRipple(wp.x, wp.z, 1.4, 1.7, false);
  });
  canvas.addEventListener('click', e => {
    if (isHalfFoldActive() || mapModal.classList.contains('open') || dexModal.classList.contains('open') || aquarium.isOpen() || catchBackdrop.classList.contains('open')) return;
    const mmHit = renderer.hitTestMiniMap?.(e.clientX, e.clientY);
    if (mmHit && !boat.autoTarget) {
      audio.unlock();
      boat.autoTarget = { x: mmHit.x, z: mmHit.z, name: mmHit.zoneName };
      showWhisper(mmHit.zoneName ? `正在划船前往「${mmHit.zoneName}」…` : '正在划船前往目标水域…', '', 2400);
    }
  });

  // Keyboard accessibility
  window.addEventListener('keydown', e => {
    if (e.key === 'w' || e.key === 'ArrowUp') keys.up = true;
    if (e.key === 's' || e.key === 'ArrowDown') keys.down = true;
    if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.right = true;
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'w' || e.key === 'ArrowUp') keys.up = false;
    if (e.key === 's' || e.key === 'ArrowDown') keys.down = false;
    if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.right = false;
  });

  // ===================== BUTTON EVENT BINDINGS =====================
  root.querySelectorAll('[data-act="map"]').forEach(b => b.addEventListener('click', () => { audio.unlock(); openMapModal(); }));
  if (otaSyncBtn) {
    otaSyncBtn.addEventListener('click', () => {
      audio.unlock();
      if (typeof C.checkContentUpdate === 'function') {
        C.checkContentUpdate();
      } else {
        showWhisper('当前环境未连接 OTA 扩展服务', '', 2200);
      }
    });
  }
  root.querySelectorAll('[data-act="time"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock();
    const order = ['auto', 'day', 'dusk', 'night'];
    profile.m = order[(order.indexOf(profile.m) + 1) % order.length];
    syncTopHud(); persistAll(true);
  }));
  soundBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setEnabled(!audio.enabled);
    profile.s = audio.enabled ? 1 : 0;
    syncTopHud(); persistAll(true);
  });
  root.querySelectorAll('[data-act="dex"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock(); renderDexModal(); dexModal.classList.add('open');
  }));
  root.querySelectorAll('[data-act="tank"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock(); aquarium.show();
  }));
  anchorCta.addEventListener('click', () => {
    audio.unlock();
    boat.vx = 0; boat.vz = 0;
    manualHalfFold = true;
    applyLayoutMode();
    showWhisper('已进入半折专钓模式 · 选择线组与水深后抛竿', '', 2600);
    persistAll(true);
  });
  $('[data-act="exit-fish"]').addEventListener('click', () => {
    audio.unlock();
    resetFishing();
    manualHalfFold = false;
    applyLayoutMode();
    showWhisper('起锚返航 · 拖动左下舵盘探索更多深潭', '', 2400);
    persistAll(true);
  });
  root.querySelectorAll('[data-dep]').forEach(b => b.addEventListener('click', () => {
    if (fishState.mode === 'fighting' || fishState.mode === 'netting') return;
    audio.unlock();
    const delta = Number(b.dataset.dep) * (profile.dep >= 10 ? 2 : profile.dep >= 5 ? 1 : 0.5);
    profile.dep = clamp(Math.round((profile.dep + delta) * 2) / 2, 1, boat.spotDepth);
    syncRigUI();
    persistAll(true);
  }));
  paceBtn.addEventListener('click', () => {
    audio.unlock();
    profile.pace = profile.pace === 1 ? 0 : 1;
    syncRigUI();
    showWhisper(profile.pace === 1 ? '已切换真实模式（不定长守漂，可遇稀/传奇鱼种！）' : '已切换轻闲模式（缩短守漂，仅出现常/珍鱼种）', '', 3000);
    persistAll(true);
  });
  chumBtn.addEventListener('click', () => {
    audio.unlock();
    const tx = fishState.mode === 'waiting' ? fishState.bobX : boat.x + Math.sin(boat.yaw) * 4.0;
    const tz = fishState.mode === 'waiting' ? fishState.bobZ : boat.z + Math.cos(boat.yaw) * 4.0;
    addRipple(tx, tz, 2.2, 2.0, false);
    emitSplash(tx, 0.05, tz, 6, 1.1, 1.3);
    audio.playPlop(1.18);
    fishState.chumUntilMs = Date.now() + 45000;
    showWhisper('撒下一把酒米谷饵，附近水域鱼口活跃度提升…', '', 2200);
  });

  keepBtn.addEventListener('click', () => {
    const pc = fishState.pendingCatch;
    const openTank = findOpenTank();
    if (pc && openTank >= 0) {
      profile.q.push({ uid: nextUid++, id: pc.sp.id, mm: pc.mm, t: openTank, fc: 0 });
      showWhisper(`已将 ${pc.sp.n}（${pc.cm.toFixed(1)}cm）放入「${TANK_DEFS[openTank].name}」`, '', 2800);
      persistAll(true);
    }
    catchBackdrop.classList.remove('open');
    resetFishing();
    syncTopHud();
  });
  relCatchBtn.addEventListener('click', () => {
    const pc = fishState.pendingCatch;
    if (pc) showWhisper(`已将 ${pc.sp.n} 轻柔放生回静湖（图鉴已永久收录）`, '', 2600);
    catchBackdrop.classList.remove('open');
    resetFishing();
    syncTopHud();
  });

  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => {
    mapModal.classList.remove('open'); dexModal.classList.remove('open');
  }));
  mapModal.addEventListener('click', e => { if (e.target === mapModal) mapModal.classList.remove('open'); });
  dexModal.addEventListener('click', e => { if (e.target === dexModal) dexModal.classList.remove('open'); });

  // ===================== SIMULATION LOOP =====================
  function updateBoatZoneAndDepth() {
    const map = renderer.getMap();
    let bestIdx = 0, best = map.zones[0], bestD = 9999;
    for (let i = 0; i < map.zones.length; i++) {
      const z = map.zones[i];
      const d = Math.hypot(boat.x - z.cx, boat.z - z.cz);
      if (d < bestD) { bestD = d; best = z; bestIdx = i; }
    }
    const prevZ = boat.zoneName;
    boat.zoneIdx = bestIdx;
    boat.zoneName = best.name;
    boat.zoneTerrain = best.terrain || 'weed';
    boat.zoneHorizon = best.horizon || `maps/${map.id}_horizon.webp`;
    boat.spotDepth = renderer.waterDepthMeters(boat.x, boat.z);
    const tLbl = TERRAIN_LABEL[boat.zoneTerrain] || '';
    zoneBadge.textContent = `${boat.zoneName}${tLbl ? ' · ' + tLbl : ''} · 水深 ${boat.spotDepth.toFixed(1)}m`;
    if (prevZ && prevZ !== boat.zoneName && !isHalfFoldActive()) {
      showWhisper(`行舟至「${boat.zoneName}」· ${tLbl} · 水深 ${boat.spotDepth.toFixed(1)}m`, '', 2600);
    }
  }

  let uiRefreshAcc = 0;
  function step(dt, t) {
    autoClock += dt;
    const map = renderer.getMap();
    const half = isHalfFoldActive();

    // 1. Rowing physics (manual joystick/keyboard OR gentle mini-map tap auto-rowing!)
    let inX = 0, inZ = 0;
    if (!half) {
      inX = stick.dx + (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      inZ = stick.dy + (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (Math.hypot(inX, inZ) > 0.08) {
        boat.autoTarget = null;
      } else if (boat.autoTarget) {
        const dx = boat.autoTarget.x - boat.x;
        const dz = boat.autoTarget.z - boat.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.4) {
          boat.autoTarget = null;
        } else {
          const sp = clamp(d / 6.0, 0.35, 1.0);
          inX = (dx / d) * sp;
          inZ = (dz / d) * sp;
        }
      }
    } else {
      boat.autoTarget = null;
    }
    const mag = Math.min(1, Math.hypot(inX, inZ));
    if (mag > 0.08) {
      const wantYaw = Math.atan2(inX, inZ);
      const diff = angleDiff(boat.yaw, wantYaw);
      boat.yaw += clamp(diff * 3.8, -2.5, 2.5) * dt;
      boat.oarSideBias = clamp(diff * 1.1, -1, 1);
      const accel = 9.8 * mag * Math.max(0.32, Math.cos(diff * 0.7));
      boat.vx += Math.sin(boat.yaw) * accel * dt;
      boat.vz += Math.cos(boat.yaw) * accel * dt;
      boat.oarDeploy = lerp(boat.oarDeploy, 1, 1 - Math.exp(-dt * 7));
      const prevPh = boat.oarPhase;
      boat.oarPhase += dt * (3.2 + mag * 2.2);
      if (Math.floor(prevPh / (Math.PI * 2)) !== Math.floor(boat.oarPhase / (Math.PI * 2))) {
        const cx = Math.cos(boat.yaw), sz = Math.sin(boat.yaw);
        addRipple(boat.x + cx*1.48 - sz*0.25, boat.z - sz*1.48 - cx*0.25, 1.45, 1.8, true);
        addRipple(boat.x - cx*1.48 - sz*0.25, boat.z + sz*1.48 - cx*0.25, 1.45, 1.8, true);
        emitSplash(boat.x + cx*1.45, 0.05, boat.z - sz*1.45, 4, 0.9, 1.4);
        emitSplash(boat.x - cx*1.45, 0.05, boat.z + sz*1.45, 4, 0.9, 1.4);
        if (t - boat.lastOarSound > 0.45) { audio.playOar(); boat.lastOarSound = t; }
      }
    } else {
      boat.oarDeploy = lerp(boat.oarDeploy, 0, 1 - Math.exp(-dt * 4.5));
      boat.oarSideBias = lerp(boat.oarSideBias, 0, 1 - Math.exp(-dt * 5));
    }

    const drag = Math.exp(-dt * 2.0);
    boat.vx *= drag; boat.vz *= drag;
    boat.x += boat.vx * dt; boat.z += boat.vz * dt;
    boat.speed = Math.hypot(boat.vx, boat.vz);

    // Map bounds & rock colliders
    const bound = Math.hypot(boat.x / (map.worldW * 0.39), boat.z / (map.worldH * 0.39));
    if (bound > 1) { boat.x /= bound; boat.z /= bound; boat.vx *= 0.6; boat.vz *= 0.6; }
    for (const col of renderer.getColliders()) {
      const dx = boat.x - col.x, dz = boat.z - col.z, d = Math.hypot(dx, dz), minD = col.r + 0.85;
      if (d < minD && d > 0.001) { const p = (minD - d) / d; boat.x += dx*p; boat.z += dz*p; boat.vx *= 0.72; boat.vz *= 0.72; }
    }

    boat.bobY = Math.sin(t * 1.55 + boat.x * 0.4) * 0.03 + Math.cos(t * 1.15 + boat.z * 0.35) * 0.018;
    boat.pitch = Math.sin(t * 1.35) * 0.025 - clamp(boat.speed * 0.02, 0, 0.05);
    boat.roll = Math.cos(t * 1.18) * 0.03 + boat.oarSideBias * 0.04;
    if (boat.speed > 0.45 && t - boat.lastWakeT > 0.24) {
      boat.lastWakeT = t;
      addRipple(boat.x - Math.sin(boat.yaw) * 1.38, boat.z - Math.cos(boat.yaw) * 1.38, 1.55 + boat.speed * 0.35, 2.2, true);
      persistAll(false);
    }

    // Show "Stop Boat & Fish" CTA warmly whenever boat is anchored/stopped in Sail mode
    anchorCta.classList.toggle('show', !half && boat.speed < 0.45);
    updateBoatZoneAndDepth();

    // 2. Duck companion
    duck.phase += dt * 3.0;
    const ddx = boat.x - 2.7 * Math.cos(boat.yaw) - duck.x, ddz = boat.z + 2.7 * Math.sin(boat.yaw) - duck.z;
    const dDist = Math.hypot(ddx, ddz);
    duck.yaw += angleDiff(duck.yaw, dDist > 4.5 ? Math.atan2(ddx, ddz) : (duck.wanderAng += Math.sin(t * 0.45) * 0.7 * dt)) * dt * 1.2;
    const dSpd = dDist > 5.0 ? 1.35 : 0.50;
    duck.x = clamp(duck.x + Math.sin(duck.yaw) * dSpd * dt, -map.worldW * 0.42, map.worldW * 0.42);
    duck.z = clamp(duck.z + Math.cos(duck.yaw) * dSpd * dt, -map.worldH * 0.42, map.worldH * 0.42);
    if (t - duck.lastRip > 0.78) { duck.lastRip = t; addRipple(duck.x, duck.z, 0.9, 1.5, false); }

    // 3. Range ring fade
    fishState.rangeRingAlpha = Math.max(0, fishState.rangeRingAlpha - dt * 0.55);
    fishState.rangeRingPulse = Math.max(0, fishState.rangeRingPulse - dt * 1.2);

    // 4. Fishing & Fighting State Machine
    fishState.timer += dt;
    const nowMs = Date.now();
    if (fishState.mode === 'casting') {
      const p = clamp(fishState.timer / 0.46, 0, 1);
      fishState.bobX = lerp(fishState.startX, fishState.targetX, p);
      fishState.bobZ = lerp(fishState.startZ, fishState.targetZ, p);
      fishState.bobY = lerp(fishState.startY, 0, p) + Math.sin(p * Math.PI) * 1.55;
      fishState.rodBend = lerp(0.55, 0.08, p);
      if (p >= 1) enterWaiting();
    } else if (fishState.mode === 'waiting') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      fishState.bobX = lerp(fishState.bobX, fishState.bobBaseX, dt * 4);
      fishState.bobZ = lerp(fishState.bobZ, fishState.bobBaseZ, dt * 4);
      fishState.bobY = Math.sin(t * 2.1 + fishState.bobX) * 0.014;
      fishState.bobTiltX = lerp(fishState.bobTiltX, 0, dt * 5);
      fishState.bobTiltZ = lerp(fishState.bobTiltZ, 0, dt * 5);
      fishState.rodBend = lerp(fishState.rodBend, 0.05, dt * 4);
      fishState.hazardAcc += dt;
      if (fishState.hazardAcc >= 0.5) {
        const stepS = fishState.hazardAcc;
        fishState.hazardAcc = 0;
        const pSec = biteHazardPerSec(profile.dep, profile.line, fishState.soakSec);
        const hardCap = profile.pace === 1 ? 1800 : 38;
        if (fishState.soakSec >= hardCap || (fishState.soakSec > 1.8 && Math.random() < 1 - Math.exp(-pSec * stepS))) {
          triggerBiteNow();
        } else if (fishState.soakSec > 1.0 && Math.random() < pSec * stepS * 0.72) {
          // Realistic unhookable FALSE SIGNAL (蹭线 or 小杂鱼闹漂)!
          fishState.mode = 'false_sig';
          fishState.timer = 0;
          fishState.falseKind = Math.random() < 0.52 ? 'brush' : 'nuisance';
          fishState.falseDur = fishState.falseKind === 'brush' ? 0.55 : 1.35;
          addRipple(fishState.bobX, fishState.bobZ, 0.85, 1.1, false);
        }
      }
    } else if (fishState.mode === 'false_sig') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      const ft = fishState.timer;
      if (fishState.falseKind === 'brush') {
        // 蹭线: sudden brief twitch down & immediate bounce back up (never holds!)
        const pulse = ft < 0.24 ? -Math.sin((ft / 0.24) * Math.PI) * 0.24 : Math.sin(((ft - 0.24) / 0.31) * Math.PI) * 0.05;
        fishState.bobY = pulse;
        fishState.bobTiltZ = ft < 0.24 ? 0.18 : 0;
      } else {
        // 小杂鱼闹漂: rapid erratic micro-fluttering in place (< 0.5 目)
        fishState.bobY = Math.sin(ft * 26) * 0.065 + Math.cos(ft * 41) * 0.025;
        fishState.bobTiltX = Math.sin(ft * 22) * 0.08;
        fishState.bobTiltZ = Math.cos(ft * 19) * 0.08;
      }
      if (ft >= fishState.falseDur) {
        fishState.mode = 'waiting';
        fishState.timer = 0;
        fishState.bobTiltX = 0; fishState.bobTiltZ = 0;
      }
    } else if (fishState.mode === 'bite') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      const bt = fishState.timer;
      const sig = fishState.biteSig;
      const sideX = Math.cos(fishState.castDirYaw) * fishState.biteGlideDir;
      const sideZ = -Math.sin(fishState.castDirYaw) * fishState.biteGlideDir;
      // Authentic 7-目 Long-Tail Float Kinematics per fish species! (1 目 = 0.17)
      if (sig === 0) {
        // 脆顿1~2目 (鲫鱼/轻口鱼): brief micro-tremor then crisp decisive 1.5-目 drop & hold!
        const drop = bt < 0.30 ? -0.04 * Math.sin((bt / 0.30) * Math.PI) : -0.26;
        fishState.bobY = lerp(fishState.bobY, drop, dt * 18);
        fishState.bobTiltZ = 0.04;
      } else if (sig === 1) {
        // 缓慢顶漂 (鲤鱼/武昌鱼/胭脂鱼): slight dip then stately +2.2 目 upward lift & gentle tilt!
        const lift = bt < 0.45 ? -0.10 : Math.min(0.40, (bt - 0.45) * 0.28);
        fishState.bobY = lerp(fishState.bobY, lift, dt * 6);
        fishState.bobTiltZ = bt > 0.7 ? Math.min(0.32, (bt - 0.7) * 0.18) : 0;
      } else if (sig === 2) {
        // 斜拉黑漂 (草/青/鲇/黄颡/黑鱼/鲟): heavy nod then decisive plunge clean underwater!
        const sink = bt < 0.55 ? -0.16 : -0.92;
        fishState.bobY = lerp(fishState.bobY, sink, dt * 7);
        fishState.bobTiltZ = bt > 0.55 ? 0.34 * fishState.biteGlideDir : 0.06;
        if (bt > 0.55) { fishState.bobX += sideX * dt * 0.24; fishState.bobZ += sideZ * dt * 0.24; }
      } else if (sig === 3) {
        // 疾速横移 (翘嘴/马口/宽鳍鱲/狗鱼/鲑鳟): pronounced tilt & steady horizontal glide!
        fishState.bobY = lerp(fishState.bobY, -0.18, dt * 8);
        fishState.bobTiltZ = 0.48 * fishState.biteGlideDir;
        fishState.bobX += sideX * dt * 0.52;
        fishState.bobZ += sideZ * dt * 0.52;
        if (Math.random() < dt * 4.5) addRipple(fishState.bobX, fishState.bobZ, 0.95, 1.1, false);
      } else if (sig === 4) {
        // 先顶后黑 (鳜鱼/黑鲈/罗非/沙塘鳢): smooth +1.4目 lift then forceful black plunge!
        const yT = bt < 0.85 ? 0.24 : -0.90;
        fishState.bobY = lerp(fishState.bobY, yT, dt * (bt < 0.85 ? 5 : 10));
        fishState.bobTiltZ = bt >= 0.85 ? 0.24 * fishState.biteGlideDir : 0.08;
      } else {
        // 连点斜沉 (泥鳅/黄鳝/刺鳅/河鲀): rhythmic 2-3 tugs then oblique sink!
        const yT = bt < 0.95 ? -0.20 * Math.abs(Math.sin(bt * 8.5)) : -0.64;
        fishState.bobY = lerp(fishState.bobY, yT, dt * 14);
        fishState.bobTiltZ = bt >= 0.95 ? 0.28 * fishState.biteGlideDir : 0.05;
        if (bt >= 0.95) { fishState.bobX += sideX * dt * 0.26; fishState.bobZ += sideZ * dt * 0.26; }
      }
      fishState.rodBend = 0.14;
      if (bt >= fishState.biteWindow) {
        // Missed real signal silently returns to waiting (keeps your soak patience!)
        fishState.mode = 'waiting';
        fishState.timer = 0;
        fishState.bobTiltX = 0; fishState.bobTiltZ = 0;
        updateConsoleDisplay();
      }
    } else if (fishState.mode === 'fighting') {
      const line = LINES[profile.line];
      const wt = fishState.activeWeightKg;
      const powerRatio = wt / line.maxKg; // >1.25 => fish seriously overmatches thin line!
      const stamRatio = fishState.stamina / Math.max(0.1, fishState.maxStamina);

      fishState.phaseTimer -= dt;
      if (fishState.phaseTimer <= 0) {
        if (fishState.runDir !== 0) {
          // Fish briefly pauses tired after surging
          fishState.runDir = 0;
          fishState.phaseTimer = clamp(1.6 + (1 - stamRatio) * 1.8, 1.4, 3.4);
        } else {
          if (stamRatio > 0.08) {
            fishState.runDir = Math.random() > 0.5 ? 1 : -1;
            fishState.phaseTimer = clamp(1.4 + stamRatio * 1.9 + (wt > 8 ? 0.6 : 0), 1.3, 3.8);
            emitSplash(fishState.fightX, 0.08, fishState.fightZ, 16, 2.0, 2.7);
            audio.playBigSplash();
          } else {
            fishState.phaseTimer = 2.0;
          }
        }
      }

      const followingRun = deckPtr.active && fishState.runDir !== 0 && (deckPtr.dx * fishState.runDir > 12);
      const pullingBack = deckPtr.active && (deckPtr.dy > 12 || (fishState.runDir === 0 && Math.abs(deckPtr.dx) < 22));
      const opposingRun = deckPtr.active && fishState.runDir !== 0 && (deckPtr.dx * fishState.runDir < -10 || deckPtr.dy > 14);

      if (fishState.runDir !== 0) {
        // SURGING! Big fish on thin line (powerRatio > 1.30) is nearly impossible to hold without snapping!
        const overload = Math.max(0, powerRatio - 1.25);
        const baseLoad = 0.22 + clamp(powerRatio * 0.36, 0.04, 0.95);
        if (followingRun) {
          // Yielding smoothly bleeds tension ONLY if line can actually handle the fish; extreme thin-line overload STILL climbs toward snap!
          const netTension = overload > 0.15 ? Math.min(0.45, overload * 0.24) : -0.40;
          fishState.tension = Math.max(0.18, fishState.tension + dt * netTension);
          fishState.stamina = Math.max(0, fishState.stamina - dt * (0.28 + (line.maxKg / Math.max(0.5, wt)) * 0.06));
          fishState.distance = Math.min(28, fishState.distance + dt * (0.55 + overload * 1.8));
        } else if (opposingRun) {
          fishState.tension += dt * (baseLoad + 0.56 + overload * 0.65);
          fishState.stamina = Math.max(0, fishState.stamina - dt * 0.10);
        } else {
          fishState.tension += dt * (baseLoad * 0.62 + overload * 0.45);
          fishState.distance = Math.min(28, fishState.distance + dt * (1.25 + clamp(powerRatio, 0, 2) * 0.85));
        }
      } else {
        // TIRED PAUSE: pull back to reel closer (big fish come in much slower and require endurance!)
        if (pullingBack) {
          const heavyDrag = Math.pow(Math.max(0.6, wt / 2.2), 0.34);
          const reelSpeed = clamp(2.5 / heavyDrag, 0.58, 3.2);
          fishState.distance = Math.max(1.4, fishState.distance - dt * reelSpeed);
          fishState.stamina = Math.max(0, fishState.stamina - dt * 0.20);
          const pullTension = powerRatio > 1.35 ? 0.32 * powerRatio : 0.08 * powerRatio;
          fishState.tension = clamp(fishState.tension + dt * (pullTension - 0.12), 0.16, 1.05);
          if (t - fishState.lastTickT > 0.20) { audio.playReelTick(); fishState.lastTickT = t; }
        } else {
          fishState.tension = Math.max(0.12, fishState.tension - dt * 0.36);
          // Big fish catches breath slightly if left totally slack
          if (wt > 5) fishState.stamina = Math.min(fishState.maxStamina, fishState.stamina + dt * 0.06);
        }
      }

      // Big fish dramatic second wind near boat if still strong!
      if (fishState.distance <= 3.6 && fishState.secondWindLeft > 0 && stamRatio > 0.18) {
        fishState.secondWindLeft -= 1;
        fishState.runDir = Math.random() > 0.5 ? 1 : -1;
        fishState.phaseTimer = 2.4;
        fishState.distance += 3.8;
        emitSplash(fishState.fightX, 0.08, fishState.fightZ, 16, 2.0, 2.6);
        audio.playBite();
        showWhisper('大鱼近船再度发力潜逃！稳住朝鱼方向卸力！', 'bite', 2600);
      }

      fishState.rodBend = clamp(0.35 + fishState.tension * 0.78, 0.3, 1.15);

      const dirX = Math.sin(fishState.castDirYaw), dirZ = Math.cos(fishState.castDirYaw);
      const sideX = dirZ, sideZ = -dirX;
      const lat = fishState.runDir * (0.65 + Math.sin(t * 5) * 0.35);
      const visualDist = clamp(fishState.distance * 0.44, 1.7, 8.2);
      fishState.fightX = lerp(fishState.fightX, boat.x + dirX * visualDist + sideX * lat, 1 - Math.exp(-dt * 4));
      fishState.fightZ = lerp(fishState.fightZ, boat.z + dirZ * visualDist + sideZ * lat, 1 - Math.exp(-dt * 4));
      fishState.fightY = fishState.runDir !== 0 ? -0.18 + Math.sin(t * 14) * 0.10 : -0.05 + Math.sin(t * 7) * 0.04;
      fishState.fightYaw = Math.atan2(fishState.runDir * sideX + dirX * 0.3, fishState.runDir * sideZ + dirZ * 0.3);
      if (Math.random() < dt * (fishState.runDir !== 0 ? 5.5 : 2.0)) {
        addRipple(fishState.fightX, fishState.fightZ, 1.65, 1.4, true);
        emitSplash(fishState.fightX, 0.05, fishState.fightZ, 3, 1.2, 1.5);
      }

      if (fishState.tension >= 1.0) {
        triggerLineSnap();
      } else if (fishState.distance <= 1.8 && stamRatio <= 0.22) {
        fishState.mode = 'netting';
        fishState.tension = 0.2;
        fishState.stamina = 0;
        audio.playPlop(1.25);
        showWhisper('鱼已精疲力竭浮近船边！快点下方「抄网抄鱼」！', 'bite', 4500);
        updateConsoleDisplay();
      } else if (fishState.distance <= 1.8 && stamRatio > 0.22) {
        // Still too lively to net — keep tiring it out!
        fishState.distance = 2.4;
        fishState.runDir = Math.random() > 0.5 ? 1 : -1;
        fishState.phaseTimer = 1.6;
      }
    } else if (fishState.mode === 'netting') {
      fishState.fightY = 0.02 + Math.sin(t * 6) * 0.03;
      if (Math.random() < dt * 2.5) addRipple(fishState.fightX, fishState.fightZ, 1.2, 1.2, false);
    }

    // 5. Ripples & splashes decay
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].age += dt / ripples[i].dur; if (ripples[i].age >= 1) ripples.splice(i, 1); }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i]; s.age += dt; s.x += s.vx*dt; s.y += s.vy*dt; s.z += s.vz*dt; s.vy -= 8.8*dt;
      if (s.age >= s.dur || s.y < -0.1) splashes.splice(i, 1);
    }

    // 6. Update 9+ biome documentary wilderness audio, optional OTA BGM & live wind-line fighting resonance!
    audio.tick(dt, map, activePhase());
    audio.updateFight(fishState.mode === 'fighting', fishState.tension, fishState.runDir);

    uiRefreshAcc += dt;
    if (uiRefreshAcc > 0.10) {
      uiRefreshAcc = 0;
      if (half) updateConsoleDisplay();
      syncTopHud();
      syncRigUI();
    }

    // Expose live diagnostic attributes for verification tests
    root.dataset.state = fishState.mode;
    root.dataset.sig = fishState.mode === 'bite' ? String(fishState.biteSig) : fishState.mode === 'false_sig' ? fishState.falseKind : '';
    root.dataset.boat = `${boat.x.toFixed(2)},${boat.z.toFixed(2)}`;
    root.dataset.map = renderer.getMap().id;
    root.dataset.zone = boat.zoneName || '';
    root.dataset.terrain = boat.zoneTerrain || '';
    root.dataset.horizon = boat.zoneHorizon || '';
    root.dataset.mapCount = String(MAPS.length);
    root.dataset.speciesCount = String(SPECIES.length);
    root.dataset.otaVersion = String(otaVersion);
    root.dataset.depth = profile.dep.toFixed(1);
    root.dataset.line = String(profile.line);
    root.dataset.pace = String(profile.pace);
    root.dataset.soak = String(Math.floor(fishState.soakSec));
    root.dataset.rundir = String(fishState.runDir);
    root.dataset.tension = Math.round(fishState.tension * 100);
    root.dataset.dist = fishState.distance.toFixed(1);
    const as = assets.stats();
    const aud = audio.stats();
    root.dataset.assetsLoaded = String(as.loaded);
    root.dataset.assetsFailed = String(as.failed);
    root.dataset.wavLoaded = String(aud.wavLoaded);
    root.dataset.bgm = aud.bgm || '';
  }

  // ===================== BOOT =====================
  renderer.loadMap(profile.map);
  renderMinimapPins();
  updateBoatZoneAndDepth();
  syncTopHud();
  applyLayoutMode();
  showWhisper('拖动左下划船找深潭 · 停船后进入半折专钓', '', 4200);

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    step(dt, now * 0.001);
    const ph = activePhase();
    const half = isHalfFoldActive();
    renderer.render({
      dt, t: now * 0.001, phase: ph,
      boat, duck, fishState, ripples, splashes,
      halfFoldFocus: half,
    });
    if (half) {
      cockpit.render({
        dt, t: now * 0.001, phase: ph, boat, fishState,
        lineIdx: profile.line, deckPtr,
        depthM: profile.dep, maxDepthM: renderer.getMap().maxDepth,
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
