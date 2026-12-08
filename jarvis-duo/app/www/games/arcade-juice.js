function createDuoArcade(theme) {
  'use strict';
  const themes = {
    roulette: {beat:.23, wave:'triangle', bass:[43,43,46,41,43,48,46,45],
      melody:[67,null,70,74,null,72,70,null,65,null,67,70,null,74,72,null,67,null,70,74,75,null,72,70,70,null,74,77,76,null,73,null]},
    draw: {beat:.21, wave:'triangle', bass:[48,53,55,48,53,52,50,55],
      melody:[72,76,null,79,77,null,74,null,76,79,null,81,79,null,76,74,77,81,null,84,83,null,79,null,77,81,79,null,74,76,71,null]},
    reactor: {beat:.22, wave:'sine', bass:[45,45,41,43,45,48,41,40],
      melody:[69,null,72,null,68,69,null,64,65,null,69,null,67,62,null,64,69,null,72,76,75,null,72,null,69,null,65,67,68,null,64,null]},
    flight: {beat:.25, wave:'triangle', bass:[42,38,45,40,42,38,47,40],
      melody:[66,null,69,73,null,71,null,69,64,null,66,69,null,71,null,null,73,null,76,78,null,76,null,74,71,null,69,66,68,null,64,null]},
  };
  const track = themes[theme];
  const profile = {...(Cartridge.profile || {})};
  let enabled = profile.music !== false;
  let audio, bus, timer, playback = null;
  let step = 0, next = 0, playing = false, urgent = false, retired = false;
  const voices = new Set();
  const animations = new WeakMap();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'duo-music';
  const syncControl = () => {
    control.textContent = enabled ? '音乐：开' : '音乐：关';
    control.setAttribute('aria-pressed', String(enabled));
  };
  syncControl();

  function note(pitch, start, duration, volume, waveform) {
    if (pitch == null) return;
    const voice = audio.createOscillator(), envelope = audio.createGain();
    voice.type = waveform;
    voice.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + .020);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    voice.connect(envelope);
    envelope.connect(bus);
    voice.addEventListener('ended', () => {
      voices.delete(voice);
      voice.disconnect();
      envelope.disconnect();
    }, {once:true});
    voices.add(voice);
    voice.start(start);
    voice.stop(start + duration + .012);
  }

  function schedule() {
    if (!playing || audio.state !== 'running') return;
    if (next < audio.currentTime) next = audio.currentTime + .022;
    while (next < audio.currentTime + .13) {
      const tick = step++ % track.melody.length;
      const bass = track.bass[Math.floor(tick / 4)];
      const interval = track.beat * (urgent ? .85 : 1);
      if (tick % 4 === 0) note(bass,.002+next,interval*2.4,.042,'triangle');
      if (tick % 4 === 2) note(bass+7,.002+next,interval*1.4,.017,'sine');
      note(track.melody[tick],next,interval*.92,.028,track.wave);
      next += interval;
    }
  }

  function stop() {
    playing = false;
    clearInterval(timer);
    for (const voice of voices) voice.stop();
    if (audio?.state === 'running') audio.suspend().catch(() => {});
  }

  function start() {
    if (!enabled || document.hidden || retired || playback || (playing && audio?.state === 'running')) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audio) {
        audio = new Audio();
        bus = audio.createGain();
        bus.gain.value = .64;
        bus.connect(audio.destination);
      }
      playback = audio.resume().then(() => {
        if (!enabled || document.hidden || retired) { stop(); return; }
        clearInterval(timer);
        playing = true;
        next = audio.currentTime + .03;
        schedule();
        timer = setInterval(schedule, 52);
      }).catch(() => {}).finally(() => { playback = null; });
    } catch { /* Audio is optional; gameplay stays available. */ }
  }

  function saveProfile(values) {
    Object.assign(profile, values);
    Cartridge.saveProfile?.({...profile});
  }

  control.addEventListener('click', event => {
    event.stopPropagation();
    enabled = !enabled;
    saveProfile({music:enabled});
    syncControl();
    if (enabled) start();
    else stop();
  });
  document.addEventListener('click', event => {
    if (event.target !== control && event.isTrusted) start();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (audio) start();
  });
  window.addEventListener('pagehide', () => {
    retired = true;
    stop();
    audio?.close().catch(() => {});
  }, {once:true});

  function flash(node, kind) {
    if (!node || reducedMotion.matches || !node.animate) return;
    animations.get(node)?.cancel();
    const success = 'inset 0 0 0 2px #5ef2e0, inset 0 0 22px #5ef2e044';
    const warning = 'inset 0 0 0 2px #ff7894, inset 0 0 22px #ff789455';
    const frames = {
      enter: [{opacity:.52, transform:'translateY(6px)'}, {opacity:1, transform:'none'}],
      good: [{boxShadow:success, filter:'brightness(1.23)'}, {boxShadow:'', filter:'none'}],
      bad: [{transform:'translateX(0)', boxShadow:warning}, {transform:'translateX(-4px)'}, {transform:'translateX(4px)'}, {transform:'none', boxShadow:''}],
      move: [{filter:'brightness(1.65)', opacity:.70}, {filter:'none', opacity:1}],
      hint: [{backgroundColor:'#ffd76c66', opacity:.65}, {backgroundColor:'transparent', opacity:1}],
    };
    animations.set(node,node.animate(frames[kind],{duration:kind==='good'?580:260,easing:'ease-out'}));
  }

  function cue(kind) {
    if (!playing || audio.state !== 'running') return;
    const tones = { good:[72,76,79], bad:[57,50], next:[67,72] }[kind];
    tones?.forEach((pitch,index)=>note(pitch,audio.currentTime+.02+index*.083,.20,.072,'triangle'));
  }

  return Object.freeze({
    mount(container) { if (container && control.parentElement !== container) container.append(control); },
    saveProfile, flash, cue,
    urgent(value) { urgent = value; },
  });
}
