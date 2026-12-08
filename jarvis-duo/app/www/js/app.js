/* JARVIS // DUO — iPhone Duo client for the desktop Codex "贾维斯 · 手机语音" thread. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SP = window.Sprites;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now() / 1000;

  /* ------------------------------------------------------------------ native bridge */
  const Native = {
    has: !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.duo),
    post(m) { if (this.has) try { window.webkit.messageHandlers.duo.postMessage(m); } catch (e) { /* ignore */ } },
    beep(style) { if (S.sound) this.post({ cmd: 'beep', style }); },
    haptic(style) { this.post({ cmd: 'haptic', style: style || 'light' }); },
    open(url) { if (this.has) this.post({ cmd: 'open', url }); else window.open(url, '_blank', 'noopener'); },
  };

  /* ------------------------------------------------------------------ state */
  const cfg = (() => { try { return JSON.parse(localStorage.getItem('duo.cfg') || '{}'); } catch { return {}; } })();
  const servedByBridge = /^https?:$/.test(location.protocol) && !location.search.includes('setup');
  const S = {
    base: servedByBridge ? location.origin : (fullHost(cfg.base || '') || fullHost(window.duoDefaultHost || '')),
    token: cfg.token || '',
    sound: !!cfg.sound,
    selectedThread: typeof cfg.threadId === 'string' ? cfg.threadId : '',
    thread: null, threadReady: false,
    turns: [], quota: {}, relay: false, error: '', cards: [], party: [], threads: [],
    link: 'off', pending: [], layout: '', geometry: null, halfOpen: false, forceArcade: !!cfg.arcade,
    canExpandStage: false, stageExpanded: false,
    tab: 'chat', expanded: new Set(), deckOpen: false, zh: true, sym: false, py: '', candPage: 0,
    composer: '', target: null, rec: null, stopArm: 0, seenCards: new Set(cfg.seenCards || []),
  };
  const saveCfg = () => localStorage.setItem('duo.cfg', JSON.stringify({
    base: S.base, token: S.token, arcade: S.forceArcade, sound: S.sound, threadId: S.selectedThread,
    seenCards: [...S.seenCards].slice(-80),
  }));

  // Input targets: the composer, or a field inside an overlay / setup screen.
  const composerTarget = {
    id: 'composer', get: () => S.composer, set: v => { S.composer = v; renderInputbar(); }, max: 4000,
  };
  S.target = composerTarget;
  const threadDrafts = new Map();
  const draftImages = new Map();
  const currentImages = () => draftImages.get(S.selectedThread) || [];
  const MAX_IMAGES = 4;
  const threadQuery = () => S.selectedThread ? 'threadId=' + encodeURIComponent(S.selectedThread) : '';

  function switchThread(id) {
    if (S.rec) { toast('请先完成录音'); return; }
    flushPy();
    if (overlayKind) closeOverlay();
    S.tab = 'chat';
    if (S.selectedThread !== id) {
      threadDrafts.set(S.selectedThread, { composer: S.composer, caret: composerTarget.caret, pending: S.pending });
      const draft = threadDrafts.get(id);
      S.selectedThread = id;
      S.thread = S.threads.find(t => !id ? t.jarvis : t.id === id) || null;
      S.turns = []; S.expanded.clear(); S.relay = false; S.threadReady = false; S.error = ''; S.stopArm = 0;
      S.composer = draft?.composer || '';
      composerTarget.caret = draft?.caret;
      S.pending = draft?.pending || [];
      replyHistoryLoaded = false;
      saveCfg();
      renderAll();
      scrollChatBottom();
      connect();
    } else {
      renderTabs(); renderChat(true);
    }
  }

  /* ------------------------------------------------------------------ api */
  async function api(path, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    if (S.token) headers.Authorization = 'Bearer ' + S.token;
    let body = opts.body;
    if (opts.json !== undefined) { body = JSON.stringify(opts.json); headers['Content-Type'] = 'application/json'; }
    const res = await fetch(S.base + path, { method: opts.method || (body ? 'POST' : 'GET'), headers, body, redirect: 'error', signal: opts.signal });
    let data = null;
    try { data = await res.json(); } catch { /* empty */ }
    if (res.status === 401 && data?.error === '需要重新配对' && !path.startsWith('/api/pair')) { openSetup(data.error); throw new Error('unauthorized'); }
    if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status));
    return data;
  }

  let pollGen = 0, pollRequest = null;
  async function readBridge(url, options = {}, timeout = 8000, ctl = new AbortController()) {
    const timer = setTimeout(() => ctl.abort(), timeout);
    try {
      const res = await fetch(url, { ...options, signal: ctl.signal, redirect: 'error' });
      const data = await res.json().catch(() => null);
      return { res, data };
    } finally { clearTimeout(timer); }
  }
  async function reachable(base) {
    try {
      const { res, data } = await readBridge(base + '/api/hello');
      return res.ok && data?.name === 'JARVIS DUO';
    } catch { return false; }
  }
  // Transport: long polling (/api/wait) — works through the Cloudflare tunnel, unlike SSE.
  function connect() {
    pollRequest?.abort();
    if (!S.base || !S.token) { openSetup(); return; }
    const gen = ++pollGen;
    if (location.hash.includes('poll=1')) {  // screenshot/test mode: one-shot state
      S.link = 'ok';
      api('/api/state?' + threadQuery()).then(state => { if (gen === pollGen) applyState(state); }).catch(() => {});
      refreshThreads();
      return;
    }
    S.link = S.link === 'ok' ? 'ok' : 'wait'; renderHUD();
    let rev = 0, stamp = '', fails = 0;
    const loop = async () => {
      while (gen === pollGen) {
        const ctl = new AbortController();
        pollRequest = ctl;
        try {
          const { res, data } = await readBridge(`${S.base}/api/wait?rev=${rev}&timeout=25&${threadQuery()}&snapshot=${encodeURIComponent(stamp)}`,
            { headers: { Authorization: 'Bearer ' + S.token } }, S.link === 'wait' ? 10000 : 35000, ctl);
          if (gen !== pollGen) return;
          if (res.status === 401 && data?.error === '需要重新配对') { openSetup(data.error); return; }
          if (S.selectedThread && data?.code === 'thread_not_found') {
            switchThread('');
            if (S.selectedThread) throw new Error(data.error);
            toast('原会话不可用，已回到贾维斯');
            return;
          }
          if (!res.ok || !Number.isInteger(data?.rev)) throw new Error('HTTP ' + res.status);
          fails = 0;
          if (S.link !== 'ok') { S.link = 'ok'; renderHUD(); renderHero(); renderSide(); renderChat(true); refreshThreads(); }
          if (data.state) {
            const hadCards = JSON.stringify(S.cards);
            applyState(data.state);
            if (overlayKind === 'carts' && hadCards !== JSON.stringify(S.cards)) showCartsOverlay();
          }
          rev = data.rev;
          stamp = data.snapshot || '';
          syncWidget();
        } catch (e) {
          if (gen !== pollGen) return;
          fails++;
          if (S.link !== 'bad') { S.link = 'bad'; renderHUD(); renderHero(); renderSide(); syncWidget(); }
          // Network errors leave the saved address and pairing in place.
          await new Promise(r => setTimeout(r, Math.min(8000, 1000 * fails)));
        } finally {
          if (pollRequest === ctl) pollRequest = null;
        }
      }
    };
    loop();
  }
  async function refreshThreads() {
    try {
      const threads = await api('/api/threads');
      if (!Array.isArray(threads)) return;
      S.threads = threads;
      renderHUD(); renderSide(); renderChat();
      if (overlayKind === 'slots') showSlotsOverlay(false);
    } catch { /* A temporary list failure does not interrupt the active chat. */ }
  }
  let replyHistoryLoaded = false;
  const heardReplies = new Set();
  const speechLimit = 65;
  function shortReplySpeech(reply) {
    const text = reply
      .replace(/^\s*(```|~~~)[^\n]*\n[\s\S]*?(?:^\1[^\n]*(?:\n|$)|(?![\s\S]))/gm, '')
      .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
      .replace(/^ {0,3}\[[^\]\n]+\]:[^\n]*/gm, '')
      .replace(/!\[[^\]\n]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]\n]+)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]\n]+)\]\[[^\]\n]*\]/g, '$1')
      .replace(/(?:[a-z][a-z\d+.-]*:\/\/|mailto:|www\.)[^\s<>。，、；：！？【】（）]+/gi, '')
      .replace(/\b(?:[\w-]+\.)+(?:com|net|org|dev|cn|io|app|ai)\b(?:[/?#][^\s。，、；：！？]*)?/gi, '')
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b(?::\d{1,5})?(?:[/?#][^\s。，、；：！？]*)?/g, '')
      .replace(/(?:[a-z]:[\\/]|\/(?:Users|home|mnt|tmp|workspace)\/)[^\s<>。，、；：！？【】（）]+/gi, '')
      .replace(/^\s*(?:[#>*+-]+\s+|\d+[.)]\s+)/gm, '')
      .replace(/[`*_~#|\[\]<>]/g, '');
    const phrases = text.match(/[^。！？!?；;\n]+[。！？!?；;]?/g) || [];
    let speech = '';
    for (const phrase of phrases) {
      const part = phrase.trim().replace(/^[，、：:.]+|[，、：:.]+$/g, '');
      if (!/[\p{L}\p{N}]/u.test(part)) continue;
      const punctuated = /[。！？!?；;]$/.test(part) ? part : part + '。';
      const available = speechLimit - Array.from(speech).length;
      if (Array.from(punctuated).length > available) {
        if (!speech) {
          const head = Array.from(part).slice(0, available - 1).join('');
          const breakAt = Math.max(head.lastIndexOf('，'), head.lastIndexOf('、'), head.lastIndexOf(' '));
          speech = (breakAt >= head.length / 2 ? head.slice(0, breakAt) : head).trimEnd() + '。';
        }
        break;
      }
      const first = !speech;
      speech += punctuated;
      if (!first) break;
    }
    return speech || '请查看文字回复。';
  }
  function speakNewReplies(turns) {
    for (const turn of [...turns].reverse()) {
      if (turn.state === 'working' || !turn.reply || heardReplies.has(turn.id)) continue;
      heardReplies.add(turn.id);
      if (!replyHistoryLoaded || !S.sound || document.hidden) continue;
      const text = shortReplySpeech(turn.speech || turn.reply);
      Native.post({ cmd: 'speak', text });
    }
    replyHistoryLoaded = true;
  }
  function applyState(st) {
    if (S.selectedThread && st.thread?.id !== S.selectedThread) {
      S.threadReady = false;
      S.error = '桥接服务需要更新后才能打开这个会话';
      renderAll();
      return;
    }
    S.threadReady = true;
    S.thread = st.thread || S.thread;
    S.turns = st.turns || []; S.quota = st.quota || {}; S.relay = !!st.relay; S.error = st.error || '';
    publishDockQuota();
    S.cards = st.cards || []; S.party = st.party || [];
    S.cards.forEach(c => { if (c.source !== 'jarvis') S.seenCards.add(c.id); });
    speakNewReplies(S.turns); reconcilePending(); renderAll(); toastNewCards();
  }
  let dockQuotaKey = '';
  function publishDockQuota() {
    const window = [S.quota.primary, S.quota.secondary].find(quota => Number.isFinite(quota?.remaining));
    const data = { percent: window ? Math.max(0, Math.min(100, Math.round(window.remaining))) : null,
      window: window?.label || '' };
    const key = JSON.stringify(data);
    if (key === dockQuotaKey) return;
    dockQuotaKey = key;
    Native.post({ cmd: 'toolbarQuota', ...data });
  }
  function toastNewCards() {
    const fresh = S.cards.filter(c => c.source === 'jarvis' && !S.seenCards.has(c.id));
    if (fresh.length) toast(`贾维斯推送了卡带：${fresh.map(c => c.title).join('、')}`);
  }

  /* ------------------------------------------------------------------ helpers */
  const currentTurn = () => S.turns.find(t => t.state === 'working') || null;
  const lastTurn = () => S.turns[0] || null;
  let widgetFingerprint = '', widgetTime = 0, widgetConnection = null;
  function widgetExcerpt(text, fallback, limit) {
    const line = (text || '').replace(/\`\`\`[\s\S]*?\`\`\`|!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '')
      .replace(/[\`*#>]/g, '').replace(/\s+/g, ' ').trim();
    return (line.length > limit ? line.slice(0, limit).trimEnd() + '…' : line) || fallback;
  }
  function syncWidget() {
    if (!Native.has || !window.duoWidgetAvailable || !S.token || !S.threadReady || !S.thread) return;
    const t = currentTurn(), last = lastTurn();
    const offline = S.link !== 'ok' || !!S.error;
    const state = offline ? 'offline' : t ? 'working' : last?.reply ? 'done' : 'idle';
    const line = { offline: '连不上 HOME-PC', working: widgetExcerpt(t?.user, '正在执行当前回合', 40),
      done: widgetExcerpt(last?.reply, '已收到贾维斯回复', 72), idle: '待命中，有什么吩咐？' }[state];
    const summary = { title: S.thread.title, state, line };
    if (state === 'working') {
      summary.startedAt = t.startedAt || 0;
      summary.step = [...t.steps].reverse().find(s => s.label)?.label || '思考中…';
    }
    const fingerprint = JSON.stringify([S.selectedThread, summary]);
    if (fingerprint !== widgetFingerprint || now() - widgetTime >= 300) {
      widgetFingerprint = fingerprint; widgetTime = now();
      Native.post({ cmd: 'widgetSnapshot', data: { ...summary, updatedAt: Math.floor(widgetTime) } });
    }
    if (offline) return;
    const base = S.base, token = S.token, threadId = S.selectedThread;
    if (widgetConnection?.base === base && widgetConnection.token === token) {
      if (widgetConnection.key && widgetConnection.threadId !== threadId) {
        widgetConnection.threadId = threadId;
        Native.post({ cmd: 'widgetAccess', data: { base, key: widgetConnection.key, threadId } });
      }
      return;
    }
    const connection = { base, token, threadId: null };
    widgetConnection = connection;
    readBridge(base + '/api/widget/key', { headers: { Authorization: 'Bearer ' + token } })
      .then(({ res, data }) => {
        if (widgetConnection !== connection) return;
        if (res.ok && data?.key) { connection.key = data.key; syncWidget(); }
        else widgetConnection = null;
      })
      .catch(() => { if (widgetConnection === connection) widgetConnection = null; });
  }
  function reconcilePending() {
    S.pending = S.pending.filter(p => !S.turns.some(t => t.user.trim() === p.text.trim() &&
      (t.startedAt || now()) >= p.at - 120 && (!p.images?.length ||
        (p.imageIds && p.imageIds.join(',') === (t.inputImages || []).join(',')))));
  }
  function ago(ts) {
    if (!ts) return '';
    const d = Math.max(0, now() - ts);
    if (d < 60) return `${Math.floor(d)} 秒前`;
    if (d < 3600) return `${Math.floor(d / 60)} 分钟前`;
    if (d < 86400) return `${Math.floor(d / 3600)} 小时前`;
    return `${Math.floor(d / 86400)} 天前`;
  }
  function dur(t) {
    const end = t.completedAt || now(), s = Math.max(0, Math.round(end - (t.startedAt || end)));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  let toastTimer = 0;
  function toast(msg, ms) {
    const el = $('#toast');
    el.innerHTML = `<div class="box shadow">${esc(msg)}</div>`;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), ms || 2600);
  }
  const seg = (pct, n, c) => {
    const on = pct == null ? 0 : Math.round(pct / 100 * n);
    return `<span class="seg" style="--c:${c}">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? '' : 'off'}"></i>`).join('')}</span>`;
  };
  const sig = n => `<span class="sig">${[4, 6, 9, 12].map((h, i) => `<i style="height:${h}px" class="${i < n ? '' : 'off'}"></i>`).join('')}</span>`;

  /* ------------------------------------------------------------------ markdown-lite */
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
    s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a data-href="$2">$1</a>');
    s = s.replace(/(^|[\s(（])(https?:\/\/[^\s<>()（）]+)/g, '$1<a data-href="$2">$2</a>');
    return s;
  }
  function md(src) {
    const lines = String(src || '').replace(/\r/g, '').split('\n');
    let out = '', i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (/^```/.test(l)) {
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++; out += `<pre class="sel">${esc(buf.join('\n'))}</pre>`; continue;
      }
      if (/^\s*$/.test(l)) { i++; continue; }
      let m;
      if ((m = l.match(/^(#{1,4})\s+(.*)/))) { out += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
      if (/^\s*([-*_])\1\1+\s*$/.test(l)) { out += '<hr>'; i++; continue; }
      if (/^\s*>/.test(l)) {
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
        out += `<blockquote>${inline(buf.join(' '))}</blockquote>`; continue;
      }
      if (/^\s*\|.*\|\s*$/.test(l)) {
        const rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
        out += '<table>' + rows.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r)).map(r =>
          '<tr>' + r.trim().slice(1, -1).split('|').map(c => `<td>${inline(c.trim())}</td>`).join('') + '</tr>').join('') + '</table>';
        continue;
      }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        const ordered = /^\s*\d/.test(l), buf = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, ''));
        out += `<${ordered ? 'ol' : 'ul'}>${buf.map(b => `<li>${inline(b)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`; continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*>|\s*([-*+]|\d+[.)])\s+|\s*\|)/.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) { buf.push(lines[i++]); }
      out += `<p>${buf.map(inline).join('<br>')}</p>`;
    }
    return out;
  }
  function blobUrl(c) { return c.blob ? `${S.base}/api/blob/${c.blob}?t=${encodeURIComponent(S.token)}` : c.url; }
  function richCards(cards) {
    if (!cards || !cards.length) return '';
    return `<div class="rcards">${cards.map(c => c.kind === 'image'
      ? `<button class="imgcard" data-href="${esc(blobUrl(c))}"><img src="${esc(blobUrl(c))}" alt="" loading="lazy"><div class="cap">${esc(c.title)}</div></button>`
      : `<button class="webcard" data-href="${esc(c.url)}">${SP.icon('chat', 2)}<span>${esc(c.title)}</span></button>`).join('')}</div>`;
  }

  /* ------------------------------------------------------------------ layout */
  function createDuoDisplayTracker() {
    let role = null, posture = 'unknown', angle = null, closing = false;
    let actual = null, cover = null, inside = null, pending = null, innerPosture = 'unknown';
    const dimensions = (w, h) => [Math.min(w,h), Math.max(w,h)];
    const same = (a, b, tolerance = .065) => !!a && !!b && a.every((size, i) =>
      Math.abs(size - b[i]) <= Math.max(3,b[i] * tolerance));
    const area = size => size[0] * size[1];
    function classify(size) {
      if (same(size,cover)) return 'cover';
      if (same(size,inside)) return 'inner';
      if (cover && area(size) > area(cover) * 1.16 && size[0] >= cover[0] * .9) return 'inner';
      if (inside && area(size) < area(inside) * .86) return 'cover';
      return null;
    }
    function setRole(next) {
      if (!next || next === role) return false;
      role = next;
      if (next === 'cover') posture = 'closed';
      else if (posture === 'closed') posture = 'unknown';
      return true;
    }
    function remember(size, next) {
      if (next === 'cover') cover = size;
      else if (next === 'inner') inside = size;
    }
    return {
      get role() { return role; },
      get posture() { return posture; },
      confirmCover() {
        if (actual) remember(actual,'cover');
        if (angle === null) angle = 0;
        setRole('cover');
      },
      transition(width, height) {
        if (width <= 0 || height <= 0) return false;
        const size = dimensions(width,height);
        if (same(size,actual,.006)) return false;
        const next = classify(size);
        if (!next) return false;
        pending = { size, role: next, origin: actual };
        return setRole(next);
      },
      viewport(width, height, geometry, restoring = false) {
        const size = dimensions(width,height);
        const changed = !same(size,actual,.035);
        if (changed) actual = size;
        if (restoring) {
          pending = null;
          closing = false;
          const native = geometry.posture;
          const knownInner = same(size,inside) && !same(size,cover);
          const knownCover = !!inside && same(size,cover) && !same(size,inside);
          if (native === 'half' || native === 'flat' || geometry.division?.active === false) {
            if (knownCover && !geometry.division) setRole('cover');
            else {
              setRole('inner');
              posture = native === 'half' ? 'half' : 'flat';
              innerPosture = posture;
              remember(size,'inner');
              if (same(size,cover)) cover = null;
            }
          } else if (knownInner || (native === 'unknown' && geometry.division?.active)) {
            setRole('inner');
            posture = geometry.division?.active ? 'half' : innerPosture;
          } else if (knownCover || native === 'closed') setRole('cover');
          else setRole(classify(size));
          angle = posture === 'flat' ? 1 : posture === 'closed' ? 0 : null;
          return role;
        }
        if (pending) {
          if (!same(size,pending.size,.035) &&
              (same(size,pending.origin,.035) || classify(size) !== pending.role)) return role;
          actual = size;
          remember(size,pending.role);
          pending = null;
          return role;
        }
        const matched = classify(size);
        const native = geometry?.posture;
        const reported = native === 'closed' ? 'cover' :
          native === 'half' || native === 'flat' || geometry?.division ? 'inner' : null;
        // A duplicate layout can carry the old hinge status while WebKit swaps displays.
        const next = changed ? matched ?? reported : role ?? matched ?? reported;
        if (next && (changed || !role)) {
          setRole(next);
          if (matched || next === reported) remember(size,next);
        } else if (next === 'cover' && !cover && reported === 'cover' && matched !== 'inner') {
          remember(size,next);
        } else if (next === 'inner' && !inside && geometry?.division && matched !== 'cover') {
          remember(size,next);
        }
        if (posture === 'unknown' && next === reported && native === 'flat') posture = native;
        if (posture === 'unknown' && next === reported && native === 'half') posture = native;
        if (role === 'inner' && posture !== 'unknown') innerPosture = posture;
        return role;
      },
      hinge(state) {
        const prior = posture;
        if (state.posture === 'closed') {
          closing = false;
          angle = 0;
          const changed = setRole('cover');
          return changed || prior !== posture;
        }
        if (state.posture !== 'half' && state.posture !== 'flat') {
          if (state.attached === false && closing && angle <= .56) return setRole('cover');
          return false;
        }
        const next = Number.isFinite(state.ratio) ? state.ratio : null;
        const rising = angle === 0 || (next !== null && angle !== null && next > angle + .003);
        if (next !== null && angle !== null && Math.abs(next-angle) > .003) closing = next < angle;
        angle = next ?? angle;
        if (role === 'cover' && (pending?.role === 'cover' || (!rising && (closing || state.posture !== 'flat')))) return false;
        const changed = setRole('inner');
        posture = state.posture;
        innerPosture = posture;
        return changed || prior !== posture;
      },
    };
  }

  let layoutKey = '', layoutRedrawPending = false;
  let displayRestorePending = false, restoreDisplayTimer = 0, resumeGamesAfterDisplay = false;
  const display = createDuoDisplayTracker();
  function computeLayout() {
    const app = $('#app'), w = app.clientWidth, h = app.clientHeight;
    if (!w || !h) return;
    const geometry = S.geometry;
    // A WebKit resize and the UIKit layout callback can arrive in either order.
    const current = geometry && Math.abs(geometry.width - w) < 3 && Math.abs(geometry.height - h) < 3;
    if (displayRestorePending && !current) return;
    const restoring = displayRestorePending;
    displayRestorePending = false;
    if (restoring) clearTimeout(restoreDisplayTimer);
    const role = display.viewport(w, h, current ? geometry : null, restoring);
    const division = current && role !== 'cover' ? geometry.division : null;
    const posture = role === 'cover' ? 'closed' : display.posture;
    const wide = w > h;
    const inner = role === 'inner' || (role !== 'cover' && posture !== 'closed' && (posture === 'flat' || posture === 'half' || !!division ||
      Math.max(w, h) / Math.min(w, h) < 1.65));
    const horizontal = division?.axis === 'horizontal' ? division : null;
    const vertical = division?.axis === 'vertical' ? division : null;
    const halfOpen = posture === 'half' || (posture === 'unknown' && division?.active);
    const manualArcade = posture === 'unknown' && S.forceArcade;
    const folded = (halfOpen && !!horizontal) || ((halfOpen || manualArcade) && inner && !wide && !vertical);
    games.setPosture({
      inner: !Native.has || role === 'inner',
      posture: !Native.has ? (folded ? 'half' : 'flat') : (folded && posture === 'unknown' ? 'half' : posture),
      halfFolded: folded,
      axis: horizontal ? 'horizontal' : vertical ? 'vertical' : (folded ? 'horizontal' : null),
      foldStart: (horizontal?.start ?? 0.49) * h,
      foldEnd: (horizontal?.end ?? 0.51) * h,
    });
    if (resumeGamesAfterDisplay) {
      resumeGamesAfterDisplay = false;
      games.setActive(true);
    }
    const split = wide || (halfOpen && !!vertical);
    const L = folded ? 'fold' : inner ? (split ? 'landscape' : 'portrait') : 'outer';
    const canExpandStage = role === 'inner' && posture === 'flat' && wide;
    const expansionChanged = S.canExpandStage !== canExpandStage;
    S.canExpandStage = canExpandStage;
    document.body.classList.toggle('stage-expanded', canExpandStage && S.stageExpanded);
    const key = JSON.stringify([w, h, L, halfOpen, horizontal, vertical, current ? geometry.insets : null]);
    if (key !== layoutKey) {
      release();
      caretColumn = null;
      layoutKey = key;
    }
    const root = document.documentElement.style;
    for (const [name, side] of [['sat', 'top'], ['sar', 'right'], ['sab', 'bottom'], ['sal', 'left']]) {
      if (current) root.setProperty('--' + name, `${geometry.insets[side]}px`);
      else root.removeProperty('--' + name);
    }
    if (current && (L === 'outer' || L === 'landscape')) {
      const right = (geometry.occlusions || []).reduce((inset, region) =>
        region.right >= w - geometry.insets.right - 12 && region.left > w / 2
          ? Math.max(inset, w - region.left) : inset, geometry.insets.right);
      root.setProperty('--screen-safe-right', `${right}px`);
    } else root.removeProperty('--screen-safe-right');
    root.setProperty('--fold-start', `${(horizontal?.start ?? 0.5) * h}px`);
    root.setProperty('--fold-end', `${(horizontal?.end ?? 0.5) * h}px`);
    root.setProperty('--split-start', `${(vertical?.start ?? 0.5) * w}px`);
    root.setProperty('--split-end', `${(vertical?.end ?? 0.5) * w}px`);
    popbook.viewport(division);
    if (restoring && posture === 'flat') popbook.hinge({ posture, ratio: 1 });
    popbook.screen(role);
    document.body.classList.toggle('wide', split);
    S.halfOpen = !!halfOpen;
    if (L !== S.layout) {
      document.body.classList.remove('L-outer', 'L-portrait', 'L-landscape', 'L-fold');
      document.body.classList.add('L-' + L);
      S.layout = L;
      if (L === 'landscape' && !['chat', 'quest', 'media'].includes(S.tab)) S.tab = 'chat';
      if (L === 'portrait' && S.tab === 'media') S.tab = 'chat';
      if (popbook.active()) layoutRedrawPending = true;
      else renderAll();
    } else if (expansionChanged) renderTabs();
    if (!popbook.active()) { layoutDeck(); renderDeckState(); }
  }
  function layoutDeck() {
    const app = $('#app'), deck = $('#deck'), wrap = $('#deckwrap'), root = document.documentElement.style;
    const body = document.body, h = app.clientHeight, fold = S.layout === 'fold';
    const setup = body.classList.contains('setup-on');
    const expanded = body.classList.contains('stage-expanded') && !setup;
    const side = !fold && ((S.layout === 'landscape' && !expanded) || (setup && body.classList.contains('wide')));
    const coverWide = S.layout === 'outer' && body.classList.contains('wide') && !setup;
    body.classList.toggle('deck-side', side);
    body.classList.toggle('deck-wide', coverWide || expanded);
    body.classList.toggle('deck-cover-wide', coverWide);
    const open = S.deckOpen || setup || S.halfOpen;
    body.classList.toggle('deck-open', open && !fold);
    body.classList.toggle('fold-open', open && fold);
    const style = getComputedStyle(wrap);
    const left = parseFloat(style.paddingLeft), right = parseFloat(style.paddingRight);
    const bottom = parseFloat(style.paddingBottom);
    const availableWidth = wrap.clientWidth - left - right;
    body.classList.toggle('deck-cover-compact', coverWide && availableWidth < 440);
    if (expanded) {
      const height = deck.offsetHeight;
      const top = parseFloat(getComputedStyle($('#main')).paddingTop);
      const reserve = overlayKind === 'edit' ? Math.min(160, h * 0.4) : 0;
      const availableHeight = Math.min(h * 0.65, h - top - 90 - reserve) - bottom;
      const scale = Math.max(0, Math.min(1, availableHeight / height));
      deck.style.transform = scale === 1 ? '' : `scaleY(${scale})`;
      root.setProperty('--deck-h', `${Math.ceil(height * scale + bottom)}px`);
      return;
    }
    if (coverWide) {
      const height = deck.offsetHeight;
      const top = parseFloat(getComputedStyle($('#main')).paddingTop);
      const reserve = overlayKind === 'edit' ? Math.min(160, h * 0.48) : 0;
      const scale = Math.max(0, Math.min(1, (h - top - bottom - reserve) / height));
      const x = Math.max(0, availableWidth * (1 - scale) / 2);
      deck.style.transform = scale === 1 ? '' : `translateX(${x}px) scale(${scale})`;
      root.setProperty('--deck-h', `${Math.ceil(height * scale + bottom)}px`);
      return;
    }
    const availableHeight = (fold && open ? wrap.clientHeight : side ? h * 0.9 : h * 0.54) - bottom;
    const scale = Math.max(0, Math.min(availableWidth / 626, availableHeight / 445, 1.25));
    const deckHeight = Math.ceil(445 * scale + bottom);
    const top = fold ? Math.max(0, (availableHeight - 445 * scale) / 2) : 0;
    deck.style.transform = `translate(${left + (availableWidth - 626 * scale) / 2}px,${top}px) scale(${scale})`;
    root.setProperty('--deck-h', `${deckHeight}px`);
  }
  function openDeck(open) {
    S.deckOpen = open; layoutDeck(); renderDeckState();
    if (open) setTimeout(() => { if (stick) scrollChatBottom(); }, 200);
  }

  /* ------------------------------------------------------------------ render: HUD / hero / side */
  function renderHUD() {
    const q = S.quota || {}, p = q.primary, s2 = q.secondary;
    const mini = S.layout === 'outer';
    const linkOk = S.link === 'ok';
    const showArcadeBtn = (S.layout === 'portrait' || S.layout === 'fold') && (!S.geometry || S.geometry.posture === 'unknown');
    $('#hud').innerHTML = `
      <button class="logo" data-act="slots" aria-label="切换会话" title="切换会话">${mini ? '' : SP.logo()}JARVIS<em>${mini ? '' : '.DUO'}</em></button>
      <div class="link ${linkOk ? '' : 'bad'}">${sig(linkOk ? 4 : S.link === 'wait' ? 2 : 0)}${linkOk ? (mini ? 'LINK' : 'LINK ▸ HOME-PC') : S.link === 'wait' ? '...' : 'OFFLINE'}</div>
      <div class="grow"></div>
      ${S.selectedThread && S.thread ? `<button class="current-slot" data-act="slots" title="切换会话">${esc(S.thread.title)}</button>` : ''}
      ${!(S.layout === 'landscape') ? `<div class="energy">${p ? `${p.label} ${seg(p.remaining, mini ? 6 : 8, '#ffc94d')}` : ''}${s2 && !(mini && p) ? ` ${s2.label} ${seg(s2.remaining, mini ? 6 : 8, '#ff5e8a')}` : ''}</div>` : ''}
      ${showArcadeBtn ? `<button class="hudbtn ${S.forceArcade ? 'on' : ''}" data-act="arcade" title="街机模式">${SP.icon('coin', 2)}</button>` : ''}
      <button class="hudbtn" data-act="settings" aria-label="设置" title="设置">${SP.icon('bolt', 2)}</button>`;
  }
  function statusLine() {
    const t = currentTurn();
    if (S.error) return { mood: 'err', head: 'STATUS · ERROR', line: S.error, meta: '桥接服务正在重试' };
    if (S.link !== 'ok') return { mood: 'err', head: 'STATUS · OFFLINE', line: '连不上 HOME-PC', meta: '检查 Cloudflare 隧道和桥接服务' };
    if (t) {
      const note = [...t.steps].reverse().find(x => x.kind === 'note'), last = t.steps[t.steps.length - 1];
      const line = last && last.kind === 'tool' ? `${last.label} · ${note ? note.text : last.text}` : note ? note.text : '思考中…';
      return { mood: 'work', head: 'STATUS · WORKING', line, meta: `${t.user.slice(0, 18)} · 已用 ${dur(t)}` };
    }
    const l = lastTurn();
    return { mood: 'idle', head: 'STATUS · READY', line: '待命中，有什么吩咐？', meta: l ? `上一轮 ${ago(l.completedAt || l.startedAt)}` : '' };
  }
  function renderHero() {
    if (S.layout !== 'outer') return;
    const st = statusLine();
    $('#hero').className = st.mood === 'work' ? 'working' : '';
    $('#hero').innerHTML = `<div class="float">${SP.robot(3, st.mood)}</div>
      <div class="box bubble shadow"><div class="status-row"><div class="meta f8">${st.head}</div>
      ${st.meta ? `<div class="meta" title="${esc(st.meta)}">${esc(st.meta)}</div>` : ''}</div>
      <div class="line" title="${esc(st.line)}">${esc(st.line)}${st.mood === 'work' ? ' <span class="blink">…</span>' : ''}</div></div>`;
  }
  function slotsHtml(limit) {
    const all = S.threads.length ? S.threads : [{ id: '', title: '贾维斯 · 手机语音', jarvis: true }];
    const rows = limit ? all.slice(0, limit) : all;
    return rows.map((t, i) => {
      const id = t.jarvis ? '' : t.id;
      const active = S.selectedThread === id;
      return `<button class="box slot ${active ? 'on' : ''}" data-act="slot" data-id="${esc(id)}">
      <span class="no">${String(i + 1).padStart(2, '0')}</span>
      <div style="min-width:0;flex:1"><div class="t">${esc(t.title)}</div>
      <div class="m">${active ? (currentTurn() ? '进行中' : '当前会话') : (t.updated ? ago(t.updated / (t.updated > 1e12 ? 1000 : 1)) : '')}</div></div>
      ${active ? '<span class="led"></span>' : ''}</button>`;
    }).join('');
  }
  function partyHtml() {
    const members = S.party.length ? S.party : [{ name: 'HOME-PC', icon: 'pc', state: S.link === 'ok' ? 'online' : 'idle', label: S.link === 'ok' ? '在线' : '离线' }];
    return `<div class="party">${members.map(m => `<div class="box mem">${SP.device(m.icon, 4)}<div class="n">${esc(m.name)}</div>
      <div class="meta"><span class="led ${m.state === 'online' ? '' : 'off'}"></span> ${esc(m.label)}</div></div>`).join('')}</div>`;
  }
  function quotaHtml() {
    const q = S.quota || {};
    const row = (w, c) => w ? `<div class="row">${w.label} ${seg(w.remaining, 14, c)}<b>${w.remaining}%</b></div>` : '';
    const body = row(q.primary, '#ffc94d') + row(q.secondary, '#ff5e8a');
    return `<div class="box quota">${body || '<div class="meta">额度读取中…</div>'}</div>`;
  }
  function renderSide() {
    if (S.layout !== 'landscape') { $('#side').innerHTML = ''; return; }
    const st = statusLine();
    $('#side').innerHTML = `${''}
      <div class="sidebody">
        <div style="display:flex;gap:16px;align-items:center" class="${st.mood === 'work' ? 'working' : ''}">
          <div class="float">${SP.robot(5, st.mood)}</div>
          <div style="min-width:0;flex:1"><div class="f8" style="font-size:16px;color:var(--cyan)">${st.head.replace('STATUS · ', 'JARVIS · ')}</div>
            <div style="font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(st.line)}</div>
            <div class="meta">${esc(st.meta)}</div></div>
        </div>
        <div><div class="panel-h">SAVE SLOTS · 会话</div>${slotsHtml(3)}</div>
        <div><div class="panel-h">PARTY · 设备</div>${partyHtml()}</div>
        <div><div class="panel-h">ENERGY · Codex 额度</div>${quotaHtml()}</div>
      </div>`;
    // the HUD lives at the top of the side column in landscape
  }

  /* ------------------------------------------------------------------ render: tabs + chat */
  function renderTabs() {
    const n = S.turns.filter(t => t.state === 'working').length + S.pending.length;
    const tabs = S.layout === 'landscape'
      ? [['chat', '对话'], ['quest', '任务', n], ['media', '素材']]
      : [['chat', '对话'], ['quest', '任务', n], ['party', '设备'], ['slots', '存档']];
    $('#tabs').innerHTML = tabs.map(([id, label, badge]) =>
      `<button class="tab ${S.tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}">${label}${badge ? `<span class="n">${badge}</span>` : ''}</button>`).join('')
      + '<span class="grow"></span>' + (S.canExpandStage ?
        `<button class="tab stage-size" data-act="stage-size" aria-controls="body" aria-pressed="${S.stageExpanded}">${S.stageExpanded ? '恢复双栏' : '展开右栏'}</button>` : '');
  }

  function toggleStageWidth(button) {
    if (!S.canExpandStage) return;
    const focused = document.activeElement === button;
    S.stageExpanded = !S.stageExpanded;
    document.body.classList.toggle('stage-expanded', S.stageExpanded);
    renderTabs();
    if (focused) $('#tabs [data-act="stage-size"]').focus({ preventScroll: true });
    layoutDeck();
  }
  function questHtml(t, open) {
    const working = t.state === 'working';
    if (!t.steps.length && !working) return '';
    if (!open && !working) {
      return `<button class="box quest mini shadow" data-act="expand" data-id="${t.id}" style="text-align:left">
        <div class="qsum"><span class="tag" style="--c:var(--purple);color:#fff">QUEST</span>${t.steps.length} 步 · 用时 ${dur(t)} · 点开回放</div></button>`;
    }
    const all = t.steps.length ? t.steps : [{ kind: 'note', text: '思考中', done: false }];
    const limit = open && !working ? all.length : (S.tab === 'quest' && S.layout !== 'fold' && S.layout !== 'outer') ? 40 : 4;
    const steps = all.slice(-limit), hidden = all.length - steps.length;
    return `<div class="box quest shadow" ${working ? '' : `data-act="expand" data-id="${t.id}"`}>
      <span class="tag qt" style="--c:var(--purple)">QUEST · ${working ? '进行中 ' + dur(t) : '回放'}</span>
      ${hidden > 0 ? `<div class="qsum" style="padding:2px 0 4px">… 已完成 ${hidden} 步</div>` : ''}
      ${steps.map((s, i) => {
        const now = working && i === steps.length - 1;
        const cls = now ? 'now' : 'done';
        return `<div class="qline ${cls} ${s.kind}"><span class="cb">${now ? '' : SP.check()}</span>
          <span class="tx">${s.kind === 'tool' ? `<span class="chip">⚙ ${esc(s.label)} · ${esc(s.text)}</span>` : esc(s.text)}${now ? '<span class="blink">_</span>' : ''}</span></div>`;
      }).join('')}</div>`;
  }
  const SRC = { duo: ['DUO', 'var(--cyan)'], voice: ['VOICE', 'var(--green)'], desktop: ['PC', 'var(--mute)'] };
  function turnHtml(t) {
    const src = SRC[t.source] || SRC.desktop;
    const images = (t.inputImages || []).filter(id => /^[a-f0-9]{32}$/.test(id));
    const previews = images.length ? `<div class="rcards">${images.map(id => `<button class="imgcard" data-act="preview-image" data-id="${id}" aria-label="查看附图"><img src="${esc(attachmentUrl(id))}" alt="附图" loading="lazy"></button>`).join('')}</div>` : '';
    let h = `<div class="msg me"><div class="box shadow sel"><span class="tag src" style="--c:${src[1]}">${src[0]}</span>${esc(t.user)}${previews}</div></div>`;
    t.steers.forEach(s => { h += `<div class="msg me steer"><div class="box shadow sel"><span class="tag src" style="--c:var(--amber)">补充</span>${esc(s)}</div></div>`; });
    const open = S.expanded.has(t.id);
    h += questHtml(t, open);
    if (t.reply || t.cards.length || t.state !== 'working') {
      const body = t.reply ? md(t.reply) : t.state === 'stopped' ? '<p>这一轮已停止。</p>' : t.state === 'error' ? '<p>这一轮没有完成。</p>' : t.state === 'working' ? '' : '<p>（没有文字回复）</p>';
      h += `<div class="msg jv"><div class="box portrait shadow">${SP.robot(3, t.state === 'error' ? 'err' : t.state === 'working' ? 'work' : 'idle')}</div>
        <div class="box say shadow"><span class="tag name" style="--c:${t.state === 'error' || t.state === 'stopped' ? 'var(--red)' : 'var(--cyan)'}">JARVIS${t.state === 'working' ? ' · …' : ''}</span>
        <div class="md sel">${body}</div>${richCards(t.cards)}${t.error ? `<div class="notice">${esc(t.error)}</div>` : ''}
        ${t.state === 'done' ? '<span class="more blink">▼</span>' : ''}</div></div>`;
    }
    return h;
  }
  let chatSig = '', stick = true;
  function scrollChatBottom() { const c = $('#chat'); c.scrollTop = c.scrollHeight; stick = true; }
  function renderChat(force) {
    const c = $('#chat');
    const pendingState = S.pending.map(p => [p.id, p.state, p.imageIds]);
    const sigNow = JSON.stringify([S.tab, S.layout, S.turns, pendingState, [...S.expanded], S.party, S.tab === 'slots' ? S.threads : null, S.quota, S.error]);
    if (!force && sigNow === chatSig) return;
    chatSig = sigNow;
    const nearBottom = stick || c.scrollHeight - c.scrollTop - c.clientHeight < 120;
    let h = '';
    if (S.tab === 'chat' || S.layout === 'fold' || S.layout === 'outer') {
      const turns = [...S.turns].reverse();
      if (!turns.length && !S.pending.length) {
        h = `<div class="empty">${SP.robot(6)}<div>${S.link === 'ok' ? '按 A 发送第一条指令' : 'INSERT COIN · 正在连接 HOME-PC'}</div></div>`;
      } else {
        h = '<div class="spacer"></div>' + turns.map(turnHtml).join('');
        h += S.pending.map(p => `<div class="msg me pending"><div class="box shadow"><span class="tag src" style="--c:var(--cyan)">DUO · ${p.state === 'fail' ? '失败' : '排队中'}</span>${esc(p.text)}${p.images?.length ? `<div class="pending-images">${p.images.map(image => `<img src="${esc(image.preview)}" alt="附图">`).join('')}</div>` : ''}</div></div>`).join('');
      }
    } else if (S.tab === 'quest') {
      const turns = S.turns.filter(t => t.steps.length || t.state === 'working').slice(0, 8);
      h = turns.length ? turns.map(t => `<div class="meta">${esc(t.user.slice(0, 40))} · ${ago(t.startedAt)}</div>${questHtml(t, true)}`).join('') : '<div class="empty">没有任务记录</div>';
    } else if (S.tab === 'party') {
      h = `<div><div class="panel-h">PARTY · 设备</div>${partyHtml()}</div><div><div class="panel-h">ENERGY · Codex 额度</div>${quotaHtml()}</div>
        <div class="meta">桥接 ${S.link === 'ok' ? '在线' : '离线'} · 补充/停止通道 ${S.relay ? '就绪' : '未就绪'}</div>`;
    } else if (S.tab === 'slots') {
      h = `<div class="panel-h">SAVE SLOTS · 会话</div>${slotsHtml()}`;
    } else if (S.tab === 'media') {
      const all = S.turns.flatMap(t => t.cards || []);
      h = all.length ? richCards(all) : '<div class="empty">回复里的图片和网页会收集在这里</div>';
    }
    c.innerHTML = h;
    if (nearBottom || force) { scrollChatBottom(); setTimeout(() => stick && scrollChatBottom(), 300); setTimeout(() => stick && scrollChatBottom(), 1200); }
  }

  /* ------------------------------------------------------------------ render: carts + input */
  let cartsSig = '';
  function cartHtml(c) {
    const isNew = c.source === 'jarvis' && !S.seenCards.has(c.id);
    return `<button class="cart shadow" data-act="cart" data-id="${esc(c.id)}">${isNew ? '<span class="newb">NEW</span>' : ''}
      <div class="label" style="--c:${esc(c.color)}">${SP.icon(c.icon, 3)}<div><div class="t">${esc(c.title)}</div><div class="s">${esc(c.sub || '')}</div></div></div></button>`;
  }
  function renderCarts() {
    const n = 4;
    const list = S.cards.slice(0, n);
    const sigNow = JSON.stringify([S.layout, list, [...S.seenCards].length]);
    if (sigNow === cartsSig) return;
    cartsSig = sigNow;
    $('#carts').innerHTML = list.map(cartHtml).join('') + (list.length < n ? `<button class="cart add" data-act="cart-new"><div class="label"><div class="t">+ 卡带</div></div></button>` : '');
  }
  function draftImagesHtml(images) {
    return images.map((image, i) => `<button class="draft-image" data-act="remove-image" data-index="${i}" aria-label="移除第 ${i + 1} 张图"><img src="${esc(image.preview)}" alt=""><span aria-hidden="true">×</span></button>`).join('');
  }
  function attachmentUrl(id) { return `${S.base}/api/attachment/${id}?t=${encodeURIComponent(S.token)}`; }
  async function copyInput() {
    if (!S.composer) return;
    try {
      if (Native.has) Native.post({ cmd: 'copyInput', text: S.composer });
      else await navigator.clipboard.writeText(S.composer);
      toast('已复制输入');
    } catch { toast('复制失败'); }
  }
  const imagePicker = $('#image-picker');
  let pickerThread = '', preparingImages = false;
  let pasteId = 0, pendingPaste = null;
  let photoId = 0, photoRequest = null;
  const photoBlobs = images => images.map(data =>
    new Blob([Uint8Array.from(atob(data), char => char.charCodeAt(0))], { type: 'image/jpeg' }));
  function chooseNativePhotos(limit) {
    if (photoRequest) return Promise.resolve({ files: [], failed: 0 });
    return new Promise(resolve => {
      photoRequest = { id: ++photoId, resolve };
      Native.post({ cmd: 'pickPhotos', id: photoId, limit });
    });
  }
  const acceptsPaste = () => S.target === composerTarget && !S.rec && !overlayKind && !document.body.classList.contains('setup-on');

  function applyPaste(thread, text, files, hasImages = files.length > 0) {
    if (thread !== S.selectedThread || !acceptsPaste()) return;
    if (text) { flushPy(); insertText(text.replace(/\r\n?/g, '\n')); }
    if (files.length) return addDraftImages(thread, files);
    if (!text) toast(hasImages && currentImages().length >= MAX_IMAGES ? '每条消息最多 4 张图' : '剪贴板里没有可粘贴的文字或图片');
  }
  async function pasteInput() {
    if (!acceptsPaste()) return;
    const thread = S.selectedThread;
    if (Native.has) {
      pendingPaste = { id: ++pasteId, thread };
      Native.post({ cmd: 'pasteInput', id: pasteId, limit: Math.max(0, MAX_IMAGES - currentImages().length) });
      return;
    }
    try {
      if (!navigator.clipboard?.read) return applyPaste(thread, await navigator.clipboard.readText(), []);
      const entries = await navigator.clipboard.read();
      const files = [];
      const text = [];
      for (const item of entries) {
        const type = item.types.find(value => value.startsWith('image/'));
        if (type && files.length < MAX_IMAGES) files.push(await item.getType(type));
        if (item.types.includes('text/plain')) text.push(await (await item.getType('text/plain')).text());
      }
      return applyPaste(thread, text.join('\n'), files);
    } catch { toast('无法读取剪贴板，可用系统粘贴快捷键试试'); }
  }
  async function pickImage() {
    if (preparingImages) return;
    const limit = MAX_IMAGES - currentImages().length;
    if (limit <= 0) { toast('每条消息最多 4 张图'); return; }
    if (Native.has) {
      const thread = S.selectedThread;
      const { files, failed } = await chooseNativePhotos(limit);
      await addDraftImages(thread, files);
      if (failed) toast(`有 ${failed} 张照片无法读取`);
      return;
    }
    pickerThread = S.selectedThread;
    imagePicker.click();
  }
  async function prepareImage(file) {
    if (file.size > 25 * 1024 * 1024) throw new Error('原图超过 25 MB');
    const url = URL.createObjectURL(file);
    try {
      const input = new Image();
      input.src = url;
      await input.decode();
      const ratio = Math.min(1, 1600 / Math.max(input.naturalWidth, input.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(input.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(input.naturalHeight * ratio));
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(input, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL('image/jpeg', 0.82);
      const [, data] = jpeg.split(',', 2);
      if (!jpeg.startsWith('data:image/jpeg;base64,') || !data || data.length > 2097152) throw new Error('无法处理这张图片');
      const thumb = document.createElement('canvas');
      const scale = Math.min(1, 100 / Math.max(canvas.width, canvas.height));
      thumb.width = Math.max(1, Math.round(canvas.width * scale));
      thumb.height = Math.max(1, Math.round(canvas.height * scale));
      thumb.getContext('2d').drawImage(canvas, 0, 0, thumb.width, thumb.height);
      return { data, preview: thumb.toDataURL('image/jpeg', 0.7) };
    } finally { URL.revokeObjectURL(url); }
  }
  async function addDraftImages(thread, files) {
    if (!files.length) return;
    if (preparingImages) { toast('正在载入前一批图片'); return; }
    preparingImages = true;
    let added = 0, failed = 0;
    try {
      for (const file of files) {
        if ((draftImages.get(thread) || []).length >= MAX_IMAGES) break;
        try {
          const image = await prepareImage(file);
          const images = draftImages.get(thread) || [];
          if (images.length >= MAX_IMAGES) break;
          draftImages.set(thread, [...images, image]); added++;
        } catch { failed++; }
      }
    } finally { preparingImages = false; }
    if (thread === S.selectedThread) { renderInputbar(); renderDeckState(); }
    if (failed) toast(`有 ${failed} 张图片无法读取`);
    else if (added < files.length) toast('每条消息最多 4 张图');
  }
  imagePicker.addEventListener('change', () => {
    const files = [...imagePicker.files];
    imagePicker.value = '';
    addDraftImages(pickerThread, files);
  });
  function renderInputbar() {
    const t = S.composer, images = currentImages();
    $('#draft-images').innerHTML = draftImagesHtml(images);
    $('#inputbar').innerHTML = `<span class="prompt">&gt;</span><button class="txt ${t ? 'on' : ''}" data-act="compose" style="text-align:left">${t ? esc(t) : (currentTurn() ? '补充或排队下一条…' : '说点什么…')}</button>
      <button class="input-tool oct" data-act="pick-image" aria-label="添加图片">${SP.icon('camera', 2)}</button>
      ${currentTurn() && !S.selectedThread ? `<button class="pbtn oct" data-act="steer" style="--c:var(--amber)" ${t && S.relay && !images.length ? '' : 'disabled'}><span class="k">B</span>补充</button>` : ''}
      <button class="pbtn oct" data-act="send" style="--c:var(--red);color:#fff" ${t || images.length ? '' : 'disabled'}><span class="k" style="color:var(--red)">A</span>发送</button>`;
    if (S.target === composerTarget) renderLCD();
  }
  function renderAll() {
    renderHUD(); renderHero(); renderSide(); renderTabs(); renderChat(); renderCarts(); renderInputbar(); renderDeckState();
  }

  /* ------------------------------------------------------------------ deck */
  const LAYOUTS = {
    abc: [[...'QWERTYUIOP'], ['#123', ...'ASDFGHJKL'], ['#lang', ...'ZXCVBNM', '#del']],
    sym: [[...'1234567890'], ['#abc', '.', ',', '-', '/', ':', ';', '(', ')', '@'], ['#lang', '，', '。', '？', '！', '、', '“', '”', '#del']],
  };
  function keyHtml(k) {
    if (k === '#123') return `<span class="key fn" data-k="#123">123</span>`;
    if (k === '#abc') return `<span class="key fn" data-k="#abc">ABC</span>`;
    if (k === '#lang') return `<span class="key fn w ${S.zh ? 'mode-on' : ''}" data-k="#lang">${S.zh ? '中' : '英'}/${S.zh ? '英' : '中'}</span>`;
    if (k === '#del') return `<span class="key fn w" data-k="#del">⌫</span>`;
    return `<span class="key ${/[^\x00-\x7f]/.test(k) ? 'zh' : ''}" data-k="${esc(k)}">${esc(k)}</span>`;
  }
  function renderDeck() {
    const rows = LAYOUTS[S.sym ? 'sym' : 'abc'];
    $('#deck').innerHTML = `
      <span class="screw" style="left:10px;top:18px"></span><span class="screw" style="right:10px;top:18px"></span>
      <div class="brand"><span class="nm">JARVIS ARCADE</span><span class="stripe"></span><span class="sub">DUO-01</span>
        <button class="clear-key" id="copyInput" data-act="copy-input">复制</button>
        <button class="clear-key" id="pasteInput" data-act="paste-input">粘贴</button>
        <button class="clear-key" id="pickImage" data-act="pick-image">图片</button>
        <button class="clear-key" data-act="clear-input">清空</button>
        <button class="close" data-act="deck-close" id="deckClose">收起</button><span class="grill">${'<i></i>'.repeat(12)}</span></div>
      <div class="lcd" id="lcd"></div>
      <div class="keys">${rows.map(r => `<div class="krow">${r.map(keyHtml).join('')}</div>`).join('')}</div>
      <div class="ctrl">
        <div class="stick" id="stick"><div class="base"></div><div class="gate"></div><div class="ball" id="ball">${SP.ball(6)}</div>
          <span class="lb" style="left:-4px;top:-16px">↕ ↔ 光标</span></div>
        <div class="mid">
          <div class="pills"><button class="pill" data-act="select"><i></i><span><span class="pill-en">SELECT · </span>卡带</span></button><button class="pill" data-act="start"><i></i><span><span class="pill-en">START · </span>存档</span></button></div>
          <span class="space" data-k="#space" id="spaceKey">空 格</span>
          <div class="coin" id="coin">INSERT COIN</div>
        </div>
        <div class="abxy">
          <span class="ab" id="abX" data-ab="X" data-label="停止" style="--c:#3d7bd9;left:52px;top:0">X</span>
          <span class="ab" id="abY" data-ab="Y" data-label="按住说" style="--c:#38a85a;left:0;top:40px">Y</span>
          <span class="ab" id="abA" data-ab="A" data-label="发送" style="--c:#e0303f;left:104px;top:40px">A</span>
          <span class="ab" id="abB" data-ab="B" data-label="补充" style="--c:#e9b21e;left:52px;top:80px;color:#2a1d1f">B</span>
          <span class="abl" style="left:110px;top:-2px">停止</span><span class="abl" style="left:-6px;top:4px">按住说</span>
          <span class="abl" style="left:112px;top:98px">发送</span><span class="abl" style="left:0;top:106px">补充 ▸</span>
        </div>
      </div>`;
    renderDeckState();
  }
  function cands() {
    if (!S.py) return [];
    return IME.candidates(S.py);
  }
  let lcdTargetId = '', lcdTextKey = '', lcdScrollTop = 0, caretColumn = null;
  function renderLCD() {
    const lcd = $('#lcd');
    if (!lcd) return;
    if (S.rec) {
      const secs = Math.floor((Date.now() - S.rec.started) / 1000);
      lcd.innerHTML = `<div class="l1 rec"><span class="dot"></span><span>${S.rec.busy ? '转写中…' : `录音中 0:${String(secs).padStart(2, '0')}`}</span>
        <span class="lv">${(S.rec.levels || []).slice(-14).map(v => `<i style="height:${Math.max(2, Math.round(v * 18))}px"></i>`).join('')}</span>
        <span class="hint">${S.rec.busy ? 'STT' : '松开 Y 结束'}</span></div><div class="l2"><span class="ph">贾维斯同款转写 · 结果会填进来</span></div>`;
      return;
    }
    const t = S.target.get(), ph = S.target.placeholder || (currentTurn() ? '输入补充，按 B 插入本轮' : '输入指令，按 A 发送');
    const work = currentTurn();
    const hint = S.target !== composerTarget ? (S.target.label || 'EDIT') : S.stopArm > Date.now() ? '再按 X 停止' :
      work ? (S.selectedThread ? 'A ▸ 排队' : 'B ▸ 本轮 · A ▸ 排队') : 'A ▸ 发送';
    const list = cands(), per = 6, page = Math.min(S.candPage, Math.max(0, Math.ceil(list.length / per) - 1));
    S.candPage = page;
    const shown = list.slice(page * per, page * per + per);
    const pos = caretOffset(S.target, t);
    const prev = page > 0 ? '<button class="cand-nav" data-page="-1" aria-label="上一页候选词">◂</button>' : '';
    const next = list.length > (page + 1) * per ? '<button class="cand-nav" data-page="1" aria-label="下一页候选词">▸</button>' : '';
    lcd.innerHTML = `<div class="l1"><span class="txt"><span class="before"></span>${S.py ? `<span class="py">${esc(S.py)}</span>` : ''}<span class="cur"></span><span class="after"></span>${t || S.py ? '' : `<span class="ph">${esc(ph)}</span>`}</span><span class="hint">${esc(hint)}</span></div>
      <div class="l2">${S.py ? prev + shown.map((c, i) => `<button class="${i === 0 && page === 0 ? 'on' : ''}" data-cand="${page * per + i}"><i>${i + 1}</i>${esc(c.word)}</button>`).join('') + next
        : S.target === composerTarget && currentImages().length ? `<div class="draft-images">${draftImagesHtml(currentImages())}</div>`
        : `<span class="ph">${S.zh ? '拼音 · 空格选第一个' : 'ENGLISH'}${S.target === composerTarget && t ? ` · ${t.length} 字` : ''}</span>`}</div>`;
    const input = lcd.querySelector('.txt');
    input.querySelector('.before').textContent = t.slice(0, pos);
    input.querySelector('.after').textContent = t.slice(pos);
    const key = JSON.stringify([S.target.id, t, pos, S.py]);
    if (S.target.id !== lcdTargetId) caretColumn = null;
    input.scrollTop = S.target.id === lcdTargetId ? lcdScrollTop : 0;
    if (key !== lcdTextKey && input.clientHeight) {
      const bounds = input.getBoundingClientRect();
      const cursor = input.querySelector('.cur').getBoundingClientRect();
      const scale = bounds.height / input.clientHeight;
      if (scale && cursor.top < bounds.top) input.scrollTop -= Math.ceil((bounds.top - cursor.top) / scale);
      else if (scale && cursor.bottom > bounds.bottom) input.scrollTop += Math.ceil((cursor.bottom - bounds.bottom) / scale);
    }
    lcdTargetId = S.target.id;
    lcdTextKey = key;
    lcdScrollTop = input.scrollTop;
    input.addEventListener('scroll', () => {
      if (input.isConnected) lcdScrollTop = input.scrollTop;
    }, { passive: true });
  }
  function renderDeckState() {
    renderLCD();
    const work = currentTurn(), hasText = !!S.target.get();
    const set = (id, on, live) => { const el = document.getElementById(id); if (el) { el.classList.toggle('off', !on); el.classList.toggle('live', !!live); } };
    const composing = S.target === composerTarget;
    const pictures = composing && currentImages().length;
    set('abA', hasText || S.py || pictures || !composing, false);
    set('abB', composing && work && S.relay && (hasText || S.py) && !pictures, false);
    set('abX', composing && work && S.relay, S.stopArm > Date.now());
    set('abY', true, !!S.rec);
    const coin = $('#coin');
    if (coin) {
      const q = S.quota.primary || S.quota.secondary;
      coin.textContent = work ? `QUEST ${dur(work)} ◆ ${S.relay ? 'B/X 就绪' : 'B/X 未就绪'}` : `INSERT COIN${q ? ` ◆ ${q.label} ${q.remaining}%` : ''}`;
    }
    const close = $('#deckClose');
    if (close) close.hidden = S.halfOpen || document.body.classList.contains('setup-on');
    const copy = $('#copyInput');
    if (copy) { copy.hidden = !composing; copy.disabled = !hasText; }
    if ($('#pasteInput')) $('#pasteInput').hidden = !composing;
    if ($('#pickImage')) $('#pickImage').hidden = !composing;
  }

  /* ---- text editing ---- */
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const caretOffset = (target, text) => Math.min(target.caret ?? text.length, text.length);
  function setCaret(target, pos) {
    target.caret = pos;
    caretColumn = null;
  }
  function insertText(s) {
    const target = S.target, text = target.get(), pos = caretOffset(target, text);
    const limit = target.max - text.length, value = target.filter ? target.filter(s) : s;
    let end = 0;
    for (const { index, segment } of segmenter.segment(value)) {
      if (index + segment.length > limit) break;
      end = index + segment.length;
    }
    setCaret(target, pos + end);
    target.set(text.slice(0, pos) + value.slice(0, end) + text.slice(pos));
    renderDeckState();
  }
  function commitCand(idx) {
    const list = cands(), c = list[idx];
    if (!c) return;
    IME.learn(S.py, c);
    S.py = S.py.slice(c.len); S.candPage = 0;
    insertText(c.word);
  }
  function backspace() {
    if (S.py) { S.py = S.py.slice(0, -1); S.candPage = 0; renderLCD(); renderDeckState(); return; }
    const target = S.target, text = target.get(), pos = caretOffset(target, text);
    if (!pos) return;
    const start = segmenter.segment(text).containing(pos - 1).index;
    setCaret(target, start);
    target.set(text.slice(0, start) + text.slice(pos));
    renderDeckState();
  }
  function pressKey(k) {
    Native.beep('key');
    Native.haptic('light');
    if (k === '#123') { S.sym = true; renderDeck(); return; }
    if (k === '#abc') { S.sym = false; renderDeck(); return; }
    if (k === '#lang') { if (S.py) insertRawPinyin(); S.zh = !S.zh; S.sym = false; renderDeck(); return; }
    if (k === '#del') { backspace(); return; }
    if (k === '#space') { if (S.py) commitCand(S.candPage * 6); else insertText(S.target.spaceAs ?? ' '); return; }
    if (/^[A-Z]$/.test(k)) {
      if (S.zh && S.target.ime !== false) { if (S.py.length < 30) { S.py += k.toLowerCase(); S.candPage = 0; } renderLCD(); renderDeckState(); }
      else insertText(S.target.upper ? k : k.toLowerCase());
      return;
    }
    insertText(k);
  }
  function insertRawPinyin() {
    const text = S.py;
    S.py = ''; S.candPage = 0;
    insertText(text);
  }
  function flushPy() { if (S.py) { const c = cands()[0]; if (c && c.len === S.py.length) commitCand(0); else insertRawPinyin(); } }

  function moveCaret(direction) {
    if (S.rec) return;
    flushPy();
    const target = S.target, text = target.get(), pos = caretOffset(target, text);
    if (direction === 'L' || direction === 'R') {
      const adjacent = segmenter.segment(text).containing(direction === 'L' ? pos - 1 : pos);
      if (adjacent) setCaret(target, direction === 'L' ? adjacent.index : adjacent.index + adjacent.segment.length);
    } else {
      target.caret = adjacentLineOffset(text, pos, direction === 'U' ? -1 : 1);
    }
    renderLCD();
  }

  function adjacentLineOffset(text, pos, direction) {
    const input = $('#lcd .txt'), cursor = input?.querySelector('.cur');
    if (!text || !cursor || !input.clientHeight) return pos;
    const rect = cursor.getBoundingClientRect();
    const lineHeight = parseFloat(getComputedStyle(input).lineHeight) * input.getBoundingClientRect().height / input.clientHeight;
    if (!lineHeight) return pos;
    const mid = box => (box.top + box.bottom) / 2;
    const y = mid(rect);
    const x = caretColumn ??= rect.left;
    const before = input.querySelector('.before').firstChild, after = input.querySelector('.after').firstChild;
    const segments = segmenter.segment(text), range = document.createRange();
    let offset = pos, best = pos, distance = Infinity;
    while (direction < 0 ? offset > 0 : offset < text.length) {
      const segment = segments.containing(direction < 0 ? offset - 1 : offset);
      offset = direction < 0 ? segment.index : segment.index + segment.segment.length;
      const node = direction < 0 ? before : after;
      const local = direction < 0 ? offset : offset - pos;
      range.setStart(node, local);
      range.collapse(true);
      const box = range.getBoundingClientRect();
      const row = Math.round((mid(box) - y) / lineHeight) * direction;
      if (row > 1) break;
      if (row === 1 && Math.abs(box.left - x) < distance) {
        best = offset;
        distance = Math.abs(box.left - x);
      }
    }
    return best;
  }

  /* ---- actions ---- */
  async function sendComposer() {
    if (S.py) { commitCand(0); return; }
    if (S.target !== composerTarget) { S.target.submit && S.target.submit(); return; }
    const images = currentImages(), original = S.composer.trim();
    if (!original && !images.length) return;
    if (preparingImages) { toast('图片正在载入'); return; }
    if (images.length > MAX_IMAGES) { toast('每条消息最多 4 张图，请移除多余图片'); return; }
    const text = original || '请看我附上的图片。';
    const threadId = S.selectedThread;
    if (threadId && !S.threadReady) { toast('正在打开会话，请稍后发送'); return; }
    const p = { id: Math.random().toString(36).slice(2), text, images, at: now(), state: 'sending' };
    if (images.length) S.pending = S.pending.filter(item => item.state !== 'fail' || item.text !== text ||
      item.images?.length !== images.length || !item.images.every((image, i) => image === images[i]));
    draftImages.delete(threadId);
    S.pending.push(p); setCaret(composerTarget, undefined); S.composer = ''; renderInputbar(); renderChat(true); renderDeckState();
    Native.haptic('medium');
    try {
      if (images.length) {
        const result = await api('/api/send-images', { json: { text: original, threadId, images: images.map(image => image.data) } });
        p.imageIds = result.imageIds;
        if (S.selectedThread === threadId) reconcilePending();
      } else await api('/api/send', { json: { text, threadId } });
      p.state = 'queued'; toast(currentTurn() ? '已排队，当前这轮结束后执行' : '已发送给贾维斯');
    } catch (e) {
      p.state = 'fail';
      if (images.length) draftImages.set(threadId, [...images, ...(draftImages.get(threadId) || [])]);
      if (S.selectedThread === threadId) { S.composer ||= original; renderInputbar(); renderDeckState(); }
      else {
        const draft = threadDrafts.get(threadId);
        if (draft) draft.composer ||= original;
      }
      toast(images.length && e.message === 'not found' ? '电脑桥接需要更新后才能发送图片' : '发送失败：' + e.message, 4000);
    }
    renderChat(true);
  }
  async function steerComposer() {
    if (S.selectedThread) { toast('本轮补充可在贾维斯会话使用'); return; }
    if (currentImages().length) { toast('附图请按 A 发送'); return; }
    flushPy();
    const t = currentTurn(), text = S.composer.trim();
    if (!t || !text) { toast(t ? '先输入要补充的话' : '现在没有进行中的任务'); return; }
    if (!S.relay) { toast('补充通道未就绪（Codex 桌面需由贾维斯启动器打开）', 4000); return; }
    Native.haptic('medium');
    setCaret(composerTarget, undefined); S.composer = ''; renderInputbar();
    try {
      const r = await api('/api/steer', { json: { turnId: t.id, text } });
      toast({ accepted: '已补充到本轮', rejected: '本轮已结束，没插进去' }[r.result] || '尚未确认送达，请看会话');
      if (r.result !== 'accepted') restoreJarvisDraft(text);
    } catch (e) { restoreJarvisDraft(text); toast('补充失败：' + e.message, 4000); }
  }
  function restoreJarvisDraft(text) {
    if (!S.selectedThread) { S.composer ||= text; renderInputbar(); }
    else {
      const draft = threadDrafts.get('');
      if (draft) draft.composer ||= text;
    }
  }
  async function stopTurn() {
    if (S.selectedThread) { toast('停止可在贾维斯会话使用'); return; }
    const t = currentTurn();
    if (!t) { toast('现在没有进行中的任务'); return; }
    if (S.stopArm < Date.now()) { S.stopArm = Date.now() + 2500; Native.haptic('heavy'); renderDeckState(); setTimeout(renderDeckState, 2600); toast('再按一次 X 停止本轮'); return; }
    S.stopArm = 0; renderDeckState();
    try {
      const r = await api('/api/interrupt', { json: { turnId: t.id } });
      toast({ accepted: '已停止本轮', rejected: '本轮已经结束', restart: '停止功能需重启 Codex 桌面后生效', unsupported: '桥接不支持停止' }[r.result] || '尚未确认停止', 3500);
    } catch (e) { toast('停止失败：' + e.message, 4000); }
  }

  /* ---- voice (Y) ---- */
  const Rec = {
    warmBase: '',
    warming: false,
    async warm() {
      if (!S.token || S.link !== 'ok' || this.warming || this.warmBase === S.base) return;
      const base = S.base;
      this.warming = true;
      try {
        // A short, silent PCM block warms even bridges that predate startup preloading.
        const { res, data } = await readBridge(base + '/api/stt', {
          method: 'POST', body: new Uint8Array(6400),
          headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/octet-stream' },
        });
        if (res.ok && typeof data?.text === 'string') this.warmBase = base;
      } catch { /* A warm-up failure does not block recording. */ }
      finally { this.warming = false; }
    },
    async start() {
      if (S.rec) return;
      S.rec = { started: Date.now(), levels: [], busy: false };
      Native.haptic('medium'); renderDeckState();
      S.recTimer = setInterval(renderLCD, 250);
      this.warm();
      if (Native.has) { Native.post({ cmd: 'recStart' }); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const src = ctx.createMediaStreamSource(stream), node = ctx.createScriptProcessor(4096, 1, 1);
        const chunks = [];
        node.onaudioprocess = e => {
          const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d));
          let m = 0; for (let i = 0; i < d.length; i += 64) m = Math.max(m, Math.abs(d[i]));
          S.rec && S.rec.levels.push(Math.min(1, m * 2));
        };
        src.connect(node); node.connect(ctx.destination);
        Object.assign(S.rec, { stream, ctx, node, chunks });
      } catch (e) { this.fail('无法使用麦克风：' + e.message); }
    },
    async stop() {
      if (!S.rec || S.rec.busy) return;
      S.rec.busy = true; renderLCD();
      if (Native.has) { Native.post({ cmd: 'recStop' }); return; }
      const r = S.rec;
      try { r.node && r.node.disconnect(); r.stream && r.stream.getTracks().forEach(t => t.stop()); } catch { /* */ }
      const rate = r.ctx ? r.ctx.sampleRate : 48000;
      r.ctx && r.ctx.close();
      const all = new Float32Array((r.chunks || []).reduce((n, c) => n + c.length, 0));
      let o = 0; (r.chunks || []).forEach(c => { all.set(c, o); o += c.length; });
      const ratio = rate / 16000, out = new Int16Array(Math.floor(all.length / ratio));
      for (let i = 0; i < out.length; i++) { const v = all[Math.floor(i * ratio)]; out[i] = Math.max(-1, Math.min(1, v)) * 32767; }
      this.upload(out.buffer);
    },
    async upload(buf) {
      try {
        if (buf.byteLength < 6400) { this.fail('说话时间太短'); return; }
        const r = await api('/api/stt', { body: buf, headers: { 'Content-Type': 'application/octet-stream' } });
        this.warmBase = S.base;
        this.done(r.text);
      } catch (e) { this.fail('转写失败：' + e.message); }
    },
    done(text) {
      clearInterval(S.recTimer); S.rec = null;
      if (text) { flushPy(); insertText(text); Native.haptic('success'); } else toast('没听清，再试一次');
      renderDeckState();
    },
    fail(msg) { clearInterval(S.recTimer); S.rec = null; toast(msg, 3500); renderDeckState(); },
  };
  window.duoNative = {
    geometry(geometry, restoring = false) {
      S.geometry = geometry;
      if (restoring) {
        displayRestorePending = true;
        clearTimeout(restoreDisplayTimer);
        restoreDisplayTimer = setTimeout(() => {
          displayRestorePending = false;
          computeLayout();
        }, 450);
      }
      computeLayout();
    },
    popHinge(state) {
      const changed = display.hinge(state);
      if (display.role === 'inner' || state.posture === 'closed') popbook.hinge(state);
      if (changed) computeLayout();
    },
    popViewport(width, height) {
      if (display.transition(width, height)) computeLayout();
    },
    popSaved(result) { popbook.saved(result); },
    popDeleted(result) { popbook.deleted(result); },
    gameAssetSaved(result) { games.assetSaved(result); },
    photos(result) {
      if (photoRequest?.id !== result.id) return;
      const { resolve } = photoRequest;
      photoRequest = null;
      resolve({ files: photoBlobs(result.images || []), failed: result.failed || 0 });
    },
    popMotion(x, y, orientation) { popbook.motion(x, y, orientation); },
    popModel(result) { popbook.model(result); },
    audioInputs(result) {
      audioInputs = result;
      if (overlayKind === 'audio-inputs') showAudioInputs();
    },
    paste(result) {
      if (pendingPaste?.id !== result?.id) return;
      const { thread } = pendingPaste;
      pendingPaste = null;
      if (thread !== S.selectedThread || !acceptsPaste()) return;
      const images = photoBlobs((result.images || []).slice(0, MAX_IMAGES));
      return applyPaste(thread, result.text || '', images, result.hasImages);
    },
    level(v) { if (S.rec) S.rec.levels.push(Math.max(0, Math.min(1, v))); },
    rec(r) {
      if (!S.rec) return;
      if (r.error) { Rec.fail(r.error); return; }
      const bin = atob(r.b64 || ''), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      Rec.upload(buf.buffer);
    },
    resume() {
      if (displayRestorePending) resumeGamesAfterDisplay = true;
      else games.setActive(true);
      resumeConnection();
    },
    pauseGames() {
      displayRestorePending = false;
      clearTimeout(restoreDisplayTimer);
      resumeGamesAfterDisplay = false;
      games.setActive(false);
    },
    cameraStatus(state) { games.cameraStatus(state); },
    toolbarAction(action) {
      if (document.body.classList.contains('setup-on') || overlayKind === 'edit') return;
      if (games.active()) {
        if (action === 'cartridges') games.close(true);
        return;
      }
      if (popbook.active()) {
        if (action === 'cartridges') { popbook.close(); showCartsOverlay(); }
        return;
      }
      if (action === 'slots') showSlotsOverlay();
      else if (action === 'settings') showSettings();
      else if (action === 'cartridges') showCartsOverlay();
      else if (action === 'quota') showOverlay('quota', `<div class="box sheet shadow"><h3>Codex 剩余额度</h3>${quotaHtml()}
        <div class="row"><span class="grow"></span><button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">关闭</button></div></div>`);
    },
  };
  function resumeConnection() {
    popbook.resume();
    if (overlayKind === 'audio-inputs') Native.post({ cmd: 'audioInputs' });
    if (S.link === 'bad' && S.token && !document.body.classList.contains('setup-on')) connect();
  }

  /* ------------------------------------------------------------------ overlays */
  let overlayKind = '';
  function closeOverlay() {
    const restoreDeck = overlayKind === 'edit' && editCard.ctx;
    overlayKind = ''; $('#overlay').classList.remove('on'); $('#overlay').innerHTML = '';
    S.target = composerTarget; S.py = ''; renderDeckState();
    if (restoreDeck) {
      editCard.ctx = null;
      openDeck(restoreDeck.deckWasOpen);
    }
  }
  function showOverlay(kind, html) {
    overlayKind = kind; const ov = $('#overlay'); ov.innerHTML = html; ov.classList.add('on'); layoutDeck();
  }
  function showCartsOverlay() {
    S.cards.forEach(c => S.seenCards.add(c.id)); saveCfg(); renderCarts();
    showOverlay('carts', `<div class="box sheet shadow"><h3>SELECT · 卡带库</h3>
      <div class="carts" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px">${popbook.card()}<div data-game-cards style="display:contents">${games.cards()}</div>${S.cards.map(cartHtml).join('')}
      <button class="cart add" data-act="cart-new"><div class="label"><div class="t">+ 新卡带</div></div></button></div>
      <div class="meta">点按填入指令，长按编辑。</div>
      <div class="row"><button class="pbtn oct" data-act="games-manage" style="--c:var(--p3);color:var(--ink)">管理游戏</button><span class="grow"></span><button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">关闭</button></div></div>`);
    const gameCards = $('[data-game-cards]');
    games.refresh().then(() => { if (gameCards.isConnected) gameCards.innerHTML = games.cards(); });
  }
  function gameManagementRows() {
    const row = (item, action, label, disabled = false) => `<div class="row game-manage-row">
      <span>${esc(item.title)}</span><button class="pbtn oct" data-act="${action}" data-id="${esc(item.id)}"
      style="--c:${action === 'game-remove' ? 'var(--pink)' : 'var(--cyan)'}"${disabled ? ' disabled' : ''}>${label}</button></div>`;
    const visible = games.entries().map(item => row(item, 'game-remove', '删除')).join('');
    const removed = games.removedEntries().map(item =>
      row(item, 'game-restore', item.available ? '恢复' : '联网后恢复', !item.available)).join('');
    return (visible || '<p class="meta">暂无游戏卡带。</p>') + (removed ? '<h3>已删除</h3>' + removed : '');
  }
  function showGameManagement(refresh = true) {
    showOverlay('games-manage', `<div class="box sheet shadow"><div class="row"><h3>管理游戏</h3><span class="grow"></span>
      <button class="pbtn oct" data-act="games-back" style="--c:var(--p3);color:var(--ink)">返回卡带库</button></div>
      <div class="game-manage-list">${gameManagementRows()}</div></div>`);
    if (!refresh) return;
    const list = $('.game-manage-list');
    games.refresh().then(() => { if (list.isConnected) list.innerHTML = gameManagementRows(); });
  }
  function confirmGameRemoval(id) {
    const game = games.entries().find(item => item.id === id);
    if (!game) return;
    showOverlay('game-remove', `<div class="box sheet shadow"><h3>删除游戏卡带？</h3>
      <p>将从本机卡带库移除「${esc(game.title)}」，并清理已下载的卡带。以后可在「管理游戏」中恢复。</p>
      <div class="row"><button class="pbtn oct" data-act="games-manage" style="--c:var(--p3);color:var(--ink)">取消</button>
      <button class="pbtn oct" data-act="game-remove-confirm" data-id="${esc(id)}" style="--c:var(--pink)">确认删除</button></div></div>`);
  }
  function showSlotsOverlay(refresh = true) {
    showOverlay('slots', `<div class="box sheet shadow slots-sheet"><div class="row slots-head"><h3>START · 存档</h3><span class="grow"></span>
      <button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">关闭</button></div>
      <div class="slots-list">${slotsHtml()}</div></div>`);
    if (refresh) refreshThreads();
  }
  const COLORS = ['#ffc94d', '#5ef2e0', '#ff8a3d', '#ff5e8a', '#9b6bff', '#7cf27c', '#4da3ff', '#f4ecd8'];
  function editCard(card) {
    const draft = Object.assign({ id: '', title: '', sub: '', icon: 'star', color: '#9b6bff', prompt: '' }, card || {}, { fill: true });
    const deckWasOpen = S.deckOpen;
    const fields = {
      title: { label: '名称（≤12）', max: 12 }, sub: { label: '角标（英文 ≤6）', max: 6, upper: true, ime: false }, prompt: { label: '指令内容', max: 500 },
    };
    let focus = 'title';
    const draw = () => {
      showOverlay('edit', `<div class="box sheet edit-sheet shadow"><header class="edit-head"><h3>${card ? 'EDIT' : 'NEW'} · 卡带</h3>
        <button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">关闭</button></header>
        <div class="edit-fields">
        ${Object.entries(fields).map(([k, f]) => `<div class="field"><label>${f.label}</label><button class="finput ${focus === k ? 'focus' : ''}" data-act="field" data-f="${k}" style="text-align:left">${draft[k] ? esc(draft[k]) : '<span class="ph">点这里，用街机键盘输入</span>'}</button></div>`).join('')}
        <div class="field"><label>图标</label><div class="icons">${SP.iconNames.map(n => `<button class="ic ${draft.icon === n ? 'on' : ''}" data-act="icon" data-v="${n}">${SP.icon(n, 3)}</button>`).join('')}</div></div>
        <div class="field"><label>颜色</label><div class="swatches">${COLORS.map(c => `<button class="sw ${draft.color === c ? 'on' : ''}" data-act="color" data-v="${c}" style="background:${c}"></button>`).join('')}</div></div>
        <div class="row">${card ? '<button class="pbtn oct" data-act="card-del" style="--c:var(--red);color:#fff">删除</button>' : ''}<span class="grow"></span>
          <button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">取消</button>
          <button class="pbtn oct" data-act="card-save" style="--c:var(--green)">保存</button></div></div></div>`);
      const f = fields[focus];
      S.target = { id: focus, get: () => draft[focus] || '', set: v => { draft[focus] = v.slice(0, f.max); const el = document.querySelector(`[data-f="${focus}"]`); if (el) el.innerHTML = draft[focus] ? esc(draft[focus]) : '<span class="ph">点这里，用街机键盘输入</span>'; }, max: f.max, upper: f.upper, ime: f.ime, label: 'EDIT ▸ ' + f.label.split('（')[0], placeholder: f.label, submit: save };
      renderDeckState();
    };
    const save = async () => {
      flushPy();
      if (!draft.title.trim() || !draft.prompt.trim()) { toast('名称和指令内容不能为空'); return; }
      const list = S.cards.filter(c => c.id !== draft.id);
      if (!draft.id) draft.id = 'u' + Date.now().toString(36);
      const idx = S.cards.findIndex(c => c.id === draft.id);
      if (idx >= 0) list.splice(idx, 0, draft); else list.push(draft);
      try { S.cards = await api('/api/cards', { method: 'PUT', json: list }); renderCarts(); closeOverlay(); toast('卡带已保存'); } catch (e) { toast('保存失败：' + e.message); }
    };
    editCard.ctx = {
      draft, draw, save, deckWasOpen,
      focus: k => { flushPy(); focus = k; draw(); },
      del: async () => { try { S.cards = await api('/api/cards', { method: 'PUT', json: S.cards.filter(c => c.id !== draft.id) }); renderCarts(); closeOverlay(); toast('已删除'); } catch (e) { toast(e.message); } },
    };
    openDeck(true); draw();
  }
  let audioInputs = null;
  function showAudioInputs() {
    const preferred = audioInputs?.preferred || {};
    const devices = audioInputs?.devices || [];
    const choices = [{ uid: '', name: '自动选择' }, ...devices];
    const note = !audioInputs ? '正在读取麦克风…'
      : audioInputs.error || (preferred.uid && !devices.some(device => device.uid === preferred.uid)
        ? `${preferred.name}未连接，下次录音将自动选择。`
        : '选择后，下次录音生效。');
    showOverlay('audio-inputs', `<div class="box sheet shadow"><h3>音频输入设备</h3>
      ${audioInputs ? `<div>${choices.map(device => {
        const selected = (preferred.uid || '') === device.uid;
        return `<button class="box slot ${selected ? 'on' : ''}" data-act="audio-input-select" data-uid="${esc(device.uid)}" aria-pressed="${selected}">
          <div class="grow" style="min-width:0"><div class="t">${esc(device.name)}</div>${device.bluetooth ? '<div class="m">蓝牙麦克风</div>' : ''}</div>
          ${selected ? '<span class="led"></span>' : ''}</button>`;
      }).join('')}</div>` : ''}
      <div class="meta" role="status">${esc(note)}</div>
      <div class="row"><button class="pbtn oct" data-act="audio-inputs" style="--c:var(--cyan)">刷新设备</button><span class="grow"></span>
      <button class="pbtn oct" data-act="settings" style="--c:var(--p3);color:var(--ink)">返回设置</button></div></div>`);
  }
  function showSettings() {
    const posture = { closed: '外屏', flat: '已展开', half: '半折' }[display.posture];
    showOverlay('settings', `<div class="box sheet shadow"><h3>SETTINGS · 设置</h3>
      <div class="field"><label>HOME-PC 地址</label><div class="finput">${esc(S.base || '未设置')}</div></div>
      <button class="toggle ${S.sound ? 'on' : ''}" data-act="sound" aria-pressed="${S.sound}"><i></i>声音 · 音效和回复播报</button>
      ${Native.has ? '<div class="row"><button class="pbtn oct" data-act="audio-inputs" style="--c:var(--cyan)">音频输入设备</button></div>' : ''}
      <div class="meta">版本 0.2.43 · 连接 ${S.link === 'ok' ? '正常' : '断开'} · 补充/停止通道 ${S.relay ? '就绪' : '未就绪'}<br>
      折叠检测：${posture || (S.halfOpen ? '半折' : '可用硬币键手动切换街机布局')}</div>
      <div class="row"><button class="pbtn oct" data-act="repair" style="--c:var(--amber)">重新配对</button>
      <button class="pbtn oct" data-act="reload" style="--c:var(--cyan)">重新连接</button><span class="grow"></span>
      <button class="pbtn oct" data-act="close" style="--c:var(--p3);color:var(--ink)">关闭</button></div></div>`);
  }

  /* ---- setup / pairing ---- */
  function shortHost(base) {
    return (base || '').replace(/^https?:\/\//, '').replace(/\.trycloudflare\.com\/?$/, '');
  }
  function fullHost(h) {
    const match = h.trim().toLowerCase().match(/^(?:https:\/\/)?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.trycloudflare\.com)?\/?$/);
    return match ? `https://${match[1]}.trycloudflare.com` : '';
  }
  const setup = { host: '', code: '', focus: 'host', msg: '', pending: false };
  function openSetup(msg, focus) {
    popbook.close();
    games.close(false);
    pollRequest?.abort();
    pollGen++;
    S.link = 'off';
    setup.msg = msg || '';
    setup.host = shortHost(S.base);
    setup.focus = focus || (servedByBridge || setup.host ? 'code' : 'host');
    document.body.classList.add('setup-on');
    Native.post({ cmd: 'toolbar', enabled: false });
    $('#setup').classList.add('on');
    S.zh = false; S.sym = setup.focus === 'code'; renderDeck(); drawSetup(); openDeck(true);
  }
  function drawSetup() {
    $('#setup').innerHTML = `<div class="coinbox">
      <div class="float" style="align-self:center">${SP.robot(6)}</div>
      <h1>JARVIS // DUO</h1><div class="ins blink">INSERT COIN</div>
      ${servedByBridge ? '' : `<div class="field"><label>电脑地址（双击电脑上的 Pair-Duo.cmd 查看，空格键输入 -）</label>
        <div class="row setup-host"><button class="finput ${setup.focus === 'host' ? 'focus' : ''}" data-act="sfield" data-f="host">${setup.host ? esc(setup.host) : '<span class="ph">例如 lazy-cat-blue-moon</span>'}</button>
        <button class="pbtn oct" data-act="clear-host" aria-label="清空电脑地址">清空</button></div></div>`}
      <div class="field"><label>配对码（${S.token ? '已配对过，换地址时可留空' : '在电脑上双击 Pair-Duo.cmd 查看'}）</label>
        <button class="finput ${setup.focus === 'code' ? 'focus' : ''}" data-act="sfield" data-f="code" style="text-align:left;letter-spacing:6px">${setup.code ? esc(setup.code) : '<span class="ph" style="letter-spacing:0">6 位数字</span>'}</button></div>
      ${setup.msg ? `<div class="notice">${esc(setup.msg)}</div>` : ''}
      <button class="pbtn oct" data-act="pair" style="--c:var(--red);color:#fff;align-self:center"><span class="k" style="color:var(--red)">A</span>连接</button></div>`;
    const k = setup.focus;
    S.target = { id: 's-' + k, get: () => setup[k], set: v => { setup[k] = v; drawSetupField(k); },
      max: k === 'code' ? 6 : 80, filter: k === 'code' ? v => v.replace(/\D/g, '') : v => v.replace(/\s/g, ''),
      ime: false, spaceAs: k === 'host' ? '-' : '', label: k === 'code' ? 'CODE' : 'HOST', placeholder: k === 'code' ? '6 位配对码' : '空格 = -', submit: doPair };
    renderDeckState();
  }
  function drawSetupField(k) { const el = document.querySelector(`[data-f="${k}"]`); if (el) el.innerHTML = setup[k] ? esc(setup[k]) : '<span class="ph">…</span>'; renderLCD(); }
  async function doPair() {
    if (setup.pending) return;
    const code = setup.code;
    let base = S.base;
    if (!servedByBridge) {
      let h = setup.host.trim();
      if (!h) { setup.msg = '先填 HOME-PC 地址'; drawSetup(); return; }
      base = fullHost(h);
      if (!base) { setup.msg = '请输入 Pair-Duo 显示的 Cloudflare 地址'; drawSetup(); return; }
    }
    if (!code && S.token) {
      // Same pairing, new address: check the saved token against it.
      setup.pending = true;
      setup.msg = '连接中…'; drawSetup();
      try {
        if (!(await reachable(base))) throw new Error('bridge unreachable');
        const { res, data } = await readBridge(base + '/api/state', { headers: { Authorization: 'Bearer ' + S.token } });
        if (res.status === 401) { setup.msg = '这台电脑需要重新配对，请输入配对码'; setup.focus = 'code'; S.sym = true; renderDeck(); drawSetup(); return; }
        if (!res.ok || !Array.isArray(data?.turns)) throw new Error('HTTP ' + res.status);
        S.base = base; saveCfg(); finishSetup('已重新连上 HOME-PC');
      } catch (e) {
        setup.msg = '连不上这个地址：核对 Pair-Duo 显示的地址，确认电脑上的桥接服务在运行'; drawSetup();
      } finally { setup.pending = false; }
      return;
    }
    if (code.length !== 6) { setup.msg = '配对码是 6 位数字'; drawSetup(); return; }
    setup.pending = true;
    setup.msg = '连接中…'; drawSetup();
    try {
      if (!(await reachable(base))) throw new Error('Load failed');
      const { res, data } = await readBridge(base + '/api/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, name: 'iPhone Duo' }) });
      if (!res.ok || typeof data?.token !== 'string' || !data.token) throw new Error(data?.error || 'HTTP ' + res.status);
      S.base = base; S.token = data.token; saveCfg();
      finishSetup('配对成功，欢迎回来');
    } catch (e) {
      setup.msg = (e.message === 'Failed to fetch' || e.message === 'Load failed') ? '连不上这个地址：核对 Pair-Duo 显示的地址，确认电脑上的桥接服务在运行' : '配对失败：' + e.message;
      drawSetup();
    } finally { setup.pending = false; }
  }
  function finishSetup(msg) {
    setup.host = shortHost(S.base); setup.code = ''; setup.msg = '';
    document.body.classList.remove('setup-on'); $('#setup').classList.remove('on');
    Native.post({ cmd: 'toolbar', enabled: true });
    S.target = composerTarget; S.zh = true; S.sym = false; renderDeck();
    openDeck(false); Native.haptic('success'); toast(msg);
    connect();
  }

  /* ------------------------------------------------------------------ events */
  function cardById(id) { return S.cards.find(c => c.id === id); }
  function runCard(c) {
    S.seenCards.add(c.id); saveCfg(); renderCarts();
    flushPy();
    closeOverlay();
    if (!S.composer.startsWith(c.prompt)) {
      const combined = S.composer ? `${c.prompt} ${S.composer}` : c.prompt;
      setCaret(composerTarget, undefined);
      composerTarget.set(combined.slice(0, composerTarget.max));
      if (combined.length > composerTarget.max) toast('草稿达到字数上限');
    }
    openDeck(true);
  }
  let pressTimer = 0, longFired = false;
  document.addEventListener('pointerdown', e => {
    const cart = e.target.closest('[data-act="cart"]');
    longFired = false;
    if (cart) pressTimer = setTimeout(() => { longFired = true; Native.haptic('heavy'); editCard(cardById(cart.dataset.id)); }, 550);
  });
  document.addEventListener('pointerup', () => clearTimeout(pressTimer));
  document.addEventListener('pointercancel', () => clearTimeout(pressTimer));
  document.addEventListener('click', e => {
    const href = e.target.closest('[data-href]');
    if (href) { Native.beep('click'); Native.open(href.dataset.href); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act !== 'sound') Native.beep('click');
    switch (act) {
      case 'popbook': closeOverlay(); popbook.open(); break;
      case 'compose': openDeck(true); break;
      case 'copy-input': copyInput(); break;
      case 'paste-input': pasteInput(); break;
      case 'pick-image': pickImage(); break;
      case 'preview-image':
        if (/^[a-f0-9]{32}$/.test(el.dataset.id)) showOverlay('image', `<div class="box sheet shadow"><img class="attachment-preview" src="${esc(attachmentUrl(el.dataset.id))}" alt="附图"><button class="pbtn oct" data-act="close">关闭</button></div>`);
        break;
      case 'remove-image':
        draftImages.set(S.selectedThread, currentImages().filter((_, i) => i !== Number(el.dataset.index)));
        renderInputbar(); renderDeckState(); break;
      case 'deck-close': flushPy(); openDeck(false); break;
      case 'clear-input': S.py = ''; S.candPage = 0; setCaret(S.target, undefined); S.target.set(''); renderDeckState(); break;
      case 'send': sendComposer(); break;
      case 'steer': steerComposer(); break;
      case 'tab': S.tab = el.dataset.tab; renderTabs(); renderChat(true); break;
      case 'stage-size': toggleStageWidth(el); break;
      case 'expand': { const id = el.dataset.id; S.expanded.has(id) ? S.expanded.delete(id) : S.expanded.add(id); renderChat(); break; }
      case 'cart': if (!longFired) { const c = cardById(el.dataset.id); if (c) runCard(c); } break;
      case 'cart-new': editCard(null); break;
      case 'game-cartridge': games.open(el.dataset.id); break;
      case 'games-manage': showGameManagement(); break;
      case 'games-back': showCartsOverlay(); break;
      case 'game-remove': confirmGameRemoval(el.dataset.id); break;
      case 'game-remove-confirm':
        if (!games.remove(el.dataset.id)) toast('未能删除游戏卡带');
        showGameManagement(false);
        break;
      case 'game-restore':
        if (!games.restore(el.dataset.id)) toast('未能恢复游戏卡带');
        showGameManagement(false);
        break;
      case 'select': if (!document.body.classList.contains('setup-on')) { Native.haptic(); overlayKind === 'carts' ? closeOverlay() : showCartsOverlay(); } break;
      case 'start': if (!document.body.classList.contains('setup-on')) { Native.haptic(); overlayKind === 'slots' ? closeOverlay() : showSlotsOverlay(); } break;
      case 'slots': showSlotsOverlay(); break;
      case 'slot': switchThread(el.dataset.id); break;
      case 'close': closeOverlay(); break;
      case 'field': editCard.ctx && editCard.ctx.focus(el.dataset.f); break;
      case 'icon': editCard.ctx.draft.icon = el.dataset.v; editCard.ctx.draw(); break;
      case 'color': editCard.ctx.draft.color = el.dataset.v; editCard.ctx.draw(); break;
      case 'card-save': editCard.ctx.save(); break;
      case 'card-del': editCard.ctx.del(); break;
      case 'settings': showSettings(); break;
      case 'audio-inputs':
        showAudioInputs();
        Native.post({ cmd: 'audioInputs' });
        break;
      case 'audio-input-select':
        if (overlayKind === 'audio-inputs') Native.post({ cmd: 'audioInputSelect', uid: el.dataset.uid });
        break;
      case 'sound':
        S.sound = !S.sound; saveCfg();
        Native.post({ cmd: 'sound', enabled: S.sound }); Native.beep('click');
        showSettings();
        break;
      case 'repair': closeOverlay(); openSetup(); break;
      case 'reload': closeOverlay(); connect(); break;
      case 'arcade': S.forceArcade = !S.forceArcade; saveCfg(); if (!S.forceArcade) S.deckOpen = false; S.layout = ''; computeLayout(); break;
      case 'sfield': flushPy(); setup.focus = el.dataset.f; S.sym = setup.focus === 'code'; renderDeck(); drawSetup(); break;
      case 'clear-host': if (!setup.pending) { setup.host = ''; setup.focus = 'host'; S.sym = false; renderDeck(); drawSetup(); } break;
      case 'pair': doPair(); break;
    }
  });
  // deck: keys, buttons, joystick (pointer events for instant response)
  const deckEl = $('#deck');
  deckEl.addEventListener('pointerdown', e => {
    const page = e.target.closest('[data-page]');
    if (page) { e.preventDefault(); Native.beep('key'); S.candPage += Number(page.dataset.page); renderLCD(); return; }
    const cand = e.target.closest('[data-cand]');
    if (cand) { e.preventDefault(); Native.haptic(); Native.beep('key'); commitCand(+cand.dataset.cand); return; }
    const key = e.target.closest('[data-k]');
    if (key) {
      e.preventDefault(); key.classList.add('down');
      pressKey(key.dataset.k);
      if (key.dataset.k === '#del') { key._rep = setTimeout(function rep() { backspace(); key._rep = setTimeout(rep, 70); }, 420); }
      return;
    }
    const ab = e.target.closest('[data-ab]');
    if (ab) {
      e.preventDefault(); ab.classList.add('down'); Native.haptic('medium'); Native.beep('click');
      const b = ab.dataset.ab;
      if (b === 'A') sendComposer();
      else if (b === 'B') { if (S.target === composerTarget) steerComposer(); }
      else if (b === 'X') { if (S.target === composerTarget) stopTurn(); else if (overlayKind) closeOverlay(); }
      else if (b === 'Y' && !document.body.classList.contains('setup-on')) Rec.start();
      return;
    }
    const stick = e.target.closest('#stick');
    if (stick && stickPointer === null) {
      e.preventDefault();
      stickPointer = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      stickMove(e, stick);
    }
  });
  deckEl.addEventListener('pointermove', e => {
    if (e.pointerId === stickPointer) stickMove(e, e.target.closest('#stick'));
  });
  deckEl.addEventListener('lostpointercapture', e => {
    if (e.pointerId === stickPointer) stickEnd();
  });
  const release = e => {
    document.querySelectorAll('#deck .down').forEach(k => { k.classList.remove('down'); clearTimeout(k._rep); });
    if (S.rec && !S.rec.busy) Rec.stop();
    if (!e || e.pointerId === stickPointer) stickEnd();
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  let stickTimer = 0, stickDir = '', stickPointer = null;
  function stickMove(e, control) {
    if (!control) return;
    const r = control.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const next = Math.hypot(dx, dy) < r.width * 0.12 ? '' :
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
    if (next === stickDir) return;
    clearInterval(stickTimer);
    stickDir = next;
    if (!next) { $('#ball').style.transform = ''; return; }
    const off = { U: [0, -14], D: [0, 14], L: [-14, 0], R: [14, 0] }[stickDir];
    $('#ball').style.transform = `translate(calc(-50% + ${off[0]}px), calc(-62% + ${off[1]}px))`;
    const step = () => {
      Native.haptic('light');
      moveCaret(stickDir);
    };
    step();
    stickTimer = setInterval(step, 260);
  }
  function stickEnd() {
    clearInterval(stickTimer);
    stickDir = ''; stickPointer = null;
    const ball = $('#ball');
    if (ball) ball.style.transform = '';
  }

  // hardware keyboard (handy for desktop testing)
  window.addEventListener('keydown', e => {
    if (popbook.active() || games.active()) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.startsWith('Arrow') && (S.deckOpen || S.halfOpen || document.body.classList.contains('setup-on'))) {
      moveCaret(e.key[5]); e.preventDefault();
    }
    else if (/^[a-z]$/i.test(e.key)) { pressKey(e.key.toUpperCase()); e.preventDefault(); }
    else if (e.key === 'Backspace') { pressKey('#del'); e.preventDefault(); }
    else if (e.key === ' ') { pressKey('#space'); e.preventDefault(); }
    else if (e.key === 'Enter') { e.shiftKey ? steerComposer() : sendComposer(); e.preventDefault(); }
    else if (/^[1-6]$/.test(e.key) && S.py) { commitCand(S.candPage * 6 + (+e.key - 1)); e.preventDefault(); }
    else if (e.key.length === 1) { Native.beep('key'); insertText(e.key); e.preventDefault(); }
  });

  document.addEventListener('paste', e => {
    if (!e.clipboardData || !acceptsPaste()) return;
    const text = e.clipboardData.getData('text/plain');
    const files = [...e.clipboardData.files].filter(file => file.type.startsWith('image/'));
    if (!text && !files.length) return;
    e.preventDefault();
    applyPaste(S.selectedThread, text, files);
  });
  window.addEventListener('resize', computeLayout);
  new ResizeObserver(computeLayout).observe($('#app'));
  let userScrollAt = 0;
  ['touchstart', 'touchmove', 'wheel'].forEach(ev => $('#chat').addEventListener(ev, () => { userScrollAt = Date.now(); }, { passive: true }));
  $('#chat').addEventListener('scroll', () => {
    if (Date.now() - userScrollAt > 1200) return;  // ignore programmatic / layout-driven scrolls
    const c = $('#chat'); stick = c.scrollHeight - c.scrollTop - c.clientHeight < 40;
  }, { passive: true });
  new ResizeObserver(() => { if (stick && S.tab === 'chat') { const c = $('#chat'); c.scrollTop = c.scrollHeight; } }).observe($('#chat'));
  new MutationObserver(() => { if (stick) { const c = $('#chat'); requestAnimationFrame(() => { c.scrollTop = c.scrollHeight; }); } }).observe($('#chat'), { childList: true, subtree: true });
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && stick) scrollChatBottom(); }, true);
  if (document.fonts) document.fonts.ready.then(() => { if (stick) scrollChatBottom(); });
  window.addEventListener('orientationchange', computeLayout);
  window.addEventListener('online', resumeConnection);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeConnection(); });
  setInterval(() => { if (currentTurn()) { renderHero(); renderSide(); renderDeckState(); } }, 1000);

  /* ------------------------------------------------------------------ boot */
  const popbook = createDuoPopBook({
    api, prepareImage, chooseNativePhotos, Native, esc, toast,
    context: () => ({ base: S.base, token: S.token, threadId: S.selectedThread,
      posture: display.posture, layout: S.layout }),
    onGallery: () => display.confirmCover(),
    onDismiss: () => {
      if (layoutRedrawPending) { layoutRedrawPending = false; renderAll(); }
      computeLayout();
    },
    onClose: showCartsOverlay,
  });
  const games = createDuoGameCartridges({
    read: async (path, signal) => {
      const response = await fetch(S.base + path, { headers: { Authorization: 'Bearer ' + S.token }, redirect: 'error', signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    },
    readBytes: async (path, signal) => {
      const response = await fetch(S.base + path, { headers: { Authorization: 'Bearer ' + S.token }, redirect: 'error', signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.arrayBuffer();
    },
    saveAsset: Native.has ? (reqId, game, path, b64) => Native.post({ cmd: 'gameAssetSave', reqId, game, path, b64 }) : null,
    online: () => !!(S.base && S.token),
    camera: Native.has ? (action, content) => Native.post({ cmd: 'gameCamera', action, ...content }) : null,
    ime: window.IME,
    esc, closeOverlay, onClose: showCartsOverlay, root: $('#game-cartridge'),
  });
  const hashArgs = new URLSearchParams(location.hash.slice(1));
  if (hashArgs.get('t')) { S.token = hashArgs.get('t'); saveCfg(); }
  if (hashArgs.has('arcade')) S.forceArcade = hashArgs.get('arcade') === '1';
  if (hashArgs.has('deck')) S.deckOpen = true;
  renderDeck();
  computeLayout();
  renderAll();
  IME.load('dict/pinyin.txt').then(renderLCD).catch(() => toast('拼音词库加载失败'));
  Native.post({ cmd: 'ready', sound: S.sound, toolbar: !!(S.base && S.token) });
  popbook.resume();
  if (S.base && S.token) connect(); else openSetup();
})();
