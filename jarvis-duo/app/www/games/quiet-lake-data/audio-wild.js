// Studio 24kHz Stereo Field Recording, Optional BGM & Wind-Line Fighting Audio Engine for Quiet Lake V0.2.41
// Supports all 19 built-in studio WAV tracks PLUS seamless OTA updates of:
// - Background Music (global bgm or per-map bgmFile / bgmByMap, .wav/.mp3/.m4a/.ogg)
// - Per-map ambient field recordings (map.audioFile, audio.ambience[mapId], or overriding audio/amb_<id>.wav)
// - All foley & fighting SFX (audio.sfx overrides or overriding audio/sfx_*.wav) with live hot-reload!

export function createWildAudio(initialEnabled = true, assets = null) {
  const FLORA_TO_MAP = {
    lotus: 'jiangnan', stream: 'mountain', river: 'yangtze', alpine: 'north',
    karst: 'karst', tropic: 'lingnan', plateau: 'plateau', yellowriver: 'yellowriver', marsh: 'dongting',
  };
  const DEFAULT_SFX = {
    windline: 'audio/sfx_windline_loop.wav',
    waterslice: 'audio/sfx_waterslice_loop.wav',
    cast: 'audio/sfx_cast_swish.wav',
    plop: 'audio/sfx_float_plop.wav',
    oar: 'audio/sfx_oar_stroke.wav',
    bite: 'audio/sfx_big_splash.wav',
    bigSplash: 'audio/sfx_big_splash.wav',
    rodCreak: 'audio/sfx_rod_creak.wav',
    reelClick: 'audio/sfx_reel_click.wav',
    lineSnap: 'audio/sfx_line_snap.wav',
    catchChime: 'audio/sfx_catch_chime.wav',
  };

  class WildAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = !!initialEnabled;
      this.mapId = 'jiangnan';
      this.curAmbRel = 'audio/amb_jiangnan.wav';
      this.curAmbKey = null;
      this.phase = 'day';
      this.buffers = new Map();
      this.loading = new Map();
      // Active crossfading ambient loop
      this.curAmbSrc = null;
      this.curAmbGain = null;
      // Active crossfading optional OTA BGM loop
      this.curBgmRel = null;
      this.curBgmKey = null;
      this.curBgmSrc = null;
      this.curBgmGain = null;
      // OTA audio routing overrides
      this.otaBgm = null;
      this.otaBgmVol = 0.36;
      this.otaBgmByMap = {};
      this.otaAmbByMap = {};
      this.sfxPaths = { ...DEFAULT_SFX };
      // Active continuous fighting loops (Wind-line & Water-slice)
      this.windSrc = null; this.windGain = null;
      this.sliceSrc = null; this.sliceGain = null;
      this.fightLoopsStarted = false;
      this.fightLoopsKey = '';
      this.lastCreakT = 0;
      this.wavLoadedCount = 0;
    }

    sfxRel(key) {
      return this.sfxPaths[key] || DEFAULT_SFX[key];
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.82 : 0.0001;
        this.master.connect(this.ctx.destination);
        this.preloadSfx();
        this.switchAmbience(this.curAmbRel, 'jiangnan');
        if (this.curBgmRel) this.switchBgm(this.curBgmRel);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.enabled ? 0.82 : 0.0001, now, 0.08);
      }
    }

    loadBuffer(rel) {
      if (!this.ctx || !assets || !rel) return Promise.resolve(null);
      const url = assets.url(rel);
      if (this.buffers.has(url)) return Promise.resolve(this.buffers.get(url));
      if (this.loading.has(url)) return this.loading.get(url);
      const p = fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(ab => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then(buf => {
          if (buf) { this.buffers.set(url, buf); this.wavLoadedCount++; }
          this.loading.delete(url);
          return buf;
        })
        .catch(() => { this.loading.delete(url); return null; });
      this.loading.set(url, p);
      return p;
    }

    getBuffer(rel) {
      if (!assets || !rel) return null;
      return this.buffers.get(assets.url(rel)) || null;
    }

    preloadSfx() {
      const unique = new Set(Object.values(this.sfxPaths));
      unique.forEach(f => this.loadBuffer(f));
    }

    // Hot-apply OTA music (BGM), ambient field recordings, and SFX overrides without restarting!
    applyOtaAudio(cfg) {
      if (cfg && typeof cfg === 'object') {
        if (typeof cfg.bgm === 'string') this.otaBgm = cfg.bgm.trim() || null;
        if (Number.isFinite(cfg.bgmVolume)) this.otaBgmVol = Math.max(0.05, Math.min(0.85, cfg.bgmVolume));
        if (cfg.bgmByMap && typeof cfg.bgmByMap === 'object') this.otaBgmByMap = { ...cfg.bgmByMap };
        if (cfg.ambience && typeof cfg.ambience === 'object') this.otaAmbByMap = { ...cfg.ambience };
        if (cfg.sfx && typeof cfg.sfx === 'object') {
          this.sfxPaths = { ...DEFAULT_SFX, ...cfg.sfx };
        }
      }
      if (!this.ctx) return;
      this.preloadSfx();
      // If active ambience or BGM file URL changed (due to SHA bump or new override), smoothly crossfade!
      if (this.curAmbRel) this.switchAmbience(this.curAmbRel, 'jiangnan');
      if (this.curBgmRel || this.otaBgm) this.switchBgm(this.curBgmRel || this.otaBgm);
      // If fighting loop SFX changed, reset loop nodes so next fight picks up the updated WAV!
      const nextFightKey = `${assets?.url(this.sfxRel('windline'))}|${assets?.url(this.sfxRel('waterslice'))}`;
      if (this.fightLoopsStarted && nextFightKey !== this.fightLoopsKey) {
        try { this.windSrc?.stop(); this.windSrc?.disconnect(); } catch (_) {}
        try { this.sliceSrc?.stop(); this.sliceSrc?.disconnect(); } catch (_) {}
        this.windSrc = null; this.windGain = null;
        this.sliceSrc = null; this.sliceGain = null;
        this.fightLoopsStarted = false;
      }
    }

    switchAmbience(relOrMapId, fallbackMapId = 'jiangnan') {
      const targetRel = relOrMapId && relOrMapId.includes('/') ? relOrMapId : `audio/amb_${relOrMapId || 'jiangnan'}.wav`;
      this.curAmbRel = targetRel;
      if (!this.ctx || !this.master || !assets) return;
      const targetKey = assets.url(targetRel);
      if (this.curAmbKey === targetKey && this.curAmbSrc) return;
      this.curAmbKey = targetKey;

      this.loadBuffer(targetRel).then(buf => {
        if (!buf && fallbackMapId) {
          const fbRel = `audio/amb_${fallbackMapId}.wav`;
          if (fbRel !== targetRel) return this.loadBuffer(fbRel);
        }
        return buf;
      }).then(buf => {
        if (!buf || !this.ctx || this.curAmbKey !== targetKey) return;
        const now = this.ctx.currentTime;
        if (this.curAmbGain && this.curAmbSrc) {
          const oldSrc = this.curAmbSrc, oldGain = this.curAmbGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.38);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1400);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = this.ctx.createGain();
        const targetVol = this.phase === 'night' ? 0.56 : 0.68;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(targetVol, now, 0.45);
        src.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.curAmbSrc = src;
        this.curAmbGain = gain;
      });
    }

    switchBgm(bgmRel) {
      this.curBgmRel = bgmRel || null;
      if (!this.ctx || !this.master || !assets) return;
      if (!bgmRel) {
        this.curBgmKey = null;
        if (this.curBgmGain && this.curBgmSrc) {
          const now = this.ctx.currentTime;
          const oldSrc = this.curBgmSrc, oldGain = this.curBgmGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.40);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1500);
          this.curBgmSrc = null; this.curBgmGain = null;
        }
        return;
      }
      const targetKey = assets.url(bgmRel);
      if (this.curBgmKey === targetKey && this.curBgmSrc) return;
      this.curBgmKey = targetKey;

      this.loadBuffer(bgmRel).then(buf => {
        if (!buf || !this.ctx || this.curBgmKey !== targetKey) return;
        const now = this.ctx.currentTime;
        if (this.curBgmGain && this.curBgmSrc) {
          const oldSrc = this.curBgmSrc, oldGain = this.curBgmGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.45);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1600);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(this.otaBgmVol, now, 0.65);
        src.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.curBgmSrc = src;
        this.curBgmGain = gain;
      });
    }

    ensureFightLoops() {
      if (!this.ctx || this.fightLoopsStarted) return;
      const wRel = this.sfxRel('windline');
      const sRel = this.sfxRel('waterslice');
      const wb = this.getBuffer(wRel);
      const sb = this.getBuffer(sRel);
      if (!wb && !sb) {
        this.loadBuffer(wRel);
        this.loadBuffer(sRel);
        return;
      }
      this.fightLoopsStarted = true;
      this.fightLoopsKey = `${assets?.url(wRel)}|${assets?.url(sRel)}`;
      const now = this.ctx.currentTime;
      if (wb) {
        this.windSrc = this.ctx.createBufferSource();
        this.windSrc.buffer = wb;
        this.windSrc.loop = true;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.setValueAtTime(0.0001, now);
        this.windSrc.connect(this.windGain);
        this.windGain.connect(this.master);
        this.windSrc.start(now);
      }
      if (sb) {
        this.sliceSrc = this.ctx.createBufferSource();
        this.sliceSrc.buffer = sb;
        this.sliceSrc.loop = true;
        this.sliceGain = this.ctx.createGain();
        this.sliceGain.gain.setValueAtTime(0.0001, now);
        this.sliceSrc.connect(this.sliceGain);
        this.sliceGain.connect(this.master);
        this.sliceSrc.start(now);
      }
    }

    playOneShot(keyOrRel, vol = 0.72, rate = 1.0, fallbackHz = 0) {
      if (!this.ctx || !this.enabled) return;
      const rel = keyOrRel.includes('/') ? keyOrRel : this.sfxRel(keyOrRel);
      const buf = this.getBuffer(rel);
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = rate;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(g);
        g.connect(this.master);
        src.start();
        return;
      }
      this.loadBuffer(rel);
      if (fallbackHz > 0) {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fallbackHz * rate, now);
        osc.frequency.exponentialRampToValueAtTime(fallbackHz * rate * 0.65, now + 0.14);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.14, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(g); g.connect(this.master);
        osc.start(now); osc.stop(now + 0.2);
      }
    }

    tick(dt, mapOrFlora, phase) {
      this.phase = phase || 'day';
      const isObj = mapOrFlora && typeof mapOrFlora === 'object';
      const mapId = isObj ? mapOrFlora.id : null;
      const floraStyle = isObj ? mapOrFlora.floraStyle : mapOrFlora;
      const fallbackMap = FLORA_TO_MAP[floraStyle] || 'jiangnan';

      // Resolve ambient track: map.audioFile > otaAmbByMap[mapId] > built-in audio/amb_<fallbackMap>.wav
      const customAmb = (isObj && typeof mapOrFlora.audioFile === 'string' && mapOrFlora.audioFile)
        || (mapId && this.otaAmbByMap[mapId])
        || null;
      const targetAmbRel = customAmb || `audio/amb_${fallbackMap}.wav`;
      this.mapId = mapId || fallbackMap;
      if (targetAmbRel !== this.curAmbRel || (this.ctx && assets && assets.url(targetAmbRel) !== this.curAmbKey)) {
        this.switchAmbience(targetAmbRel, fallbackMap);
      }

      // Resolve optional BGM track: map.bgmFile > otaBgmByMap[mapId] > otaBgm
      const targetBgm = (isObj && typeof mapOrFlora.bgmFile === 'string' && mapOrFlora.bgmFile)
        || (mapId && this.otaBgmByMap[mapId])
        || this.otaBgm
        || null;
      if (targetBgm !== this.curBgmRel || (targetBgm && this.ctx && assets && assets.url(targetBgm) !== this.curBgmKey)) {
        this.switchBgm(targetBgm);
      }

      if (this.curAmbGain && this.ctx) {
        const targetVol = this.phase === 'night' ? 0.56 : 0.68;
        this.curAmbGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.5);
      }
    }

    // Real-time Wind-Line Singing (风线啸叫声) & Water-Slicing Hiss modulated by live fighting tension!
    updateFight(active, tension, runDir) {
      if (!this.ctx) return;
      if (active) this.ensureFightLoops();
      const now = this.ctx.currentTime;
      if (this.curBgmGain) {
        const bgmTarget = active ? this.otaBgmVol * 0.52 : this.otaBgmVol;
        this.curBgmGain.gain.setTargetAtTime(bgmTarget, now, 0.25);
      }
      if (this.windGain && this.windSrc) {
        const wantG = active && this.enabled && tension > 0.28
          ? Math.min(0.88, Math.pow((tension - 0.25) / 0.75, 1.25) * 0.85)
          : 0.0001;
        const wantRate = 0.78 + Math.max(0, Math.min(1.1, tension)) * 0.72 + (runDir !== 0 ? 0.08 : 0);
        this.windGain.gain.setTargetAtTime(wantG, now, 0.06);
        this.windSrc.playbackRate.setTargetAtTime(wantRate, now, 0.07);
      }
      if (this.sliceGain && this.sliceSrc) {
        const wantS = active && this.enabled && runDir !== 0
          ? 0.26 + Math.min(0.55, tension * 0.52)
          : (active && this.enabled ? 0.08 : 0.0001);
        this.sliceGain.gain.setTargetAtTime(wantS, now, 0.07);
        this.sliceSrc.playbackRate.setTargetAtTime(0.92 + tension * 0.28, now, 0.08);
      }
      if (active && tension > 0.62 && now - this.lastCreakT > (1.35 - tension * 0.75)) {
        this.lastCreakT = now;
        this.playOneShot('rodCreak', 0.35 + tension * 0.30, 0.92 + tension * 0.20);
      }
    }

    playCast() { this.playOneShot('cast', 0.65, 0.96 + Math.random() * 0.08, 320); }
    playPlop(pitch = 1.0) { this.playOneShot('plop', 0.68, pitch, 520); }
    playOar() { this.playOneShot('oar', 0.56, 0.94 + Math.random() * 0.12, 220); }
    playBite() { this.playOneShot('bite', 0.78, 1.04, 380); }
    playBigSplash() { this.playOneShot('bigSplash', 0.84, 0.88 + Math.random() * 0.22, 260); }
    playReelTick() { this.playOneShot('reelClick', 0.52, 0.95 + Math.random() * 0.12, 880); }
    playSnap() { this.playOneShot('lineSnap', 0.90, 1.0, 180); }
    playCatch(rarity = 0) { this.playOneShot('catchChime', 0.80, 0.96 + Math.min(3, rarity) * 0.05, 660); }
    stats() { return { wavLoaded: this.wavLoadedCount, ambMap: this.curAmbRel, bgm: this.curBgmRel || '' }; }
  }

  return new WildAudio();
}
