/* The paper scene is sampled by hinge position. Only the full-open flutter runs on a clock. */
function createDuoPopBook({ api, prepareImage, chooseNativePhotos, Native, esc, toast, context, onClose, onGallery, onDismiss }) {
  const root = document.querySelector('#popbook');
  const picker = document.querySelector('#popbook-picker');
  const sample = { id: 'campsite', title: '山坡露营' };
  const idPattern = /^[a-f0-9]{32}$/;
  const stored = (() => {
    try { return JSON.parse(localStorage.getItem('duo.popbook') || '{}'); } catch { return {}; }
  })() || {};
  let sampleHidden = stored.sampleHidden === true;
  if (typeof stored.sampleTitle === 'string' && stored.sampleTitle.trim()) sample.title = stored.sampleTitle;
  const books = [...(sampleHidden ? [] : [sample]), ...(Array.isArray(stored.books) ? stored.books.filter(book => idPattern.test(book?.id)) : [])];
  let selected = books.find(book => book.id === stored.selected) || null;
  const jobs = (Array.isArray(stored.jobs) ? stored.jobs : [stored.job]).filter(job => idPattern.test(job?.id));
  const unconfirmed = new Map();
  const maxPhotos = 4;
  let view = '', sources = [], receiving = false, savePending = null, sending = false, loadingPhoto = false, error = '';
  let editing = null, deleting = null, lastSaved = null, savedCount = 0;
  let posture = 'unknown', ratio = null, canvas = null, atlas = null, frame = 0, displayed = 0;
  let lastTime = 0, nextFlutter = 0, flutterAt = 0, paintKey = '', pollTimer = 0;
  let stageObserver = null, division = null, screenRole = null;
  let angleChangedAt = -Infinity, closingFromFlat = false;
  let lastAngle = null, firstClosingSample = null, closingEstimate = null;
  const coverHandoff = .51, closeLeadIn = .55;
  let paper = null, pageOrder = [], pageIndex = 0, galleryScroll = 0;
  const turnHint = '上滑上一页 · 下滑下一页';
  const modelRequests = new Map(), prefetched = new Map();
  let warmedAtlas = null, warmedPaper = null;
  const palettes = {
    campsite: ['#e2d8b7','#77573c','#263d34'],
  };
  function palette(book) {
    const colors = palettes[book.id];
    if (!colors) return;
    const [paper, ink, background] = colors;
    return { paper, ink, background };
  }
  const newPaperCue = () => ({ position: 0, travel: 0, direction: 0, playedDirection: 0, playedAt: -Infinity });
  let hingeSound = newPaperCue();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const store = () => localStorage.setItem('duo.popbook', JSON.stringify({
    books: books.filter(book => book !== sample), sampleTitle: sample.title, sampleHidden, selected: selected?.id, jobs,
  }));
  const resume = () => { if (jobs.length && !sending && !receiving && !document.hidden) schedulePoll(0); };
  const cover = book => book === sample ? 'popbook/campsite.jpg' : assetURL(book, 'cover.jpg');
  const atlasURL = book => book === sample ? 'popbook/campsite.webp' : assetURL(book, 'atlas.webp');
  const assetURL = (book, name) => Native.has ? `duopopbook://${book.id}/${name}` : `popbook/${book.id}/${name}`;
  const hasModel = book => book === sample || book?.model === true;
  const outer = () => {
    if (screenRole) return screenRole === 'cover';
    const geo = context();
    return geo.posture === 'closed' || (!['half', 'flat'].includes(geo.posture) && geo.layout === 'outer');
  };
  const button = (action, name, color = 'cyan') =>
    `<button class="pbtn oct" data-pop="${action}" style="--c:var(--${color})">${name}</button>`;
  const header = (title, back) => `<header class="pop-header">${button(back, '‹ 返回', 'p3')}
    <h2>${esc(title)}</h2><span class="pop-wordmark">PAPERCRAFT</span></header>`;

  function render(next = view) {
    const list = root.querySelector('.pop-gallery-content');
    if (list) galleryScroll = list.scrollTop;
    stopPaper();
    stageObserver?.disconnect();
    stageObserver = null;
    if ((view === 'viewer') !== (next === 'viewer')) Native.post({ cmd: 'popViewer', open: next === 'viewer' });
    view = next;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas = null;
    atlas = null;
    root.hidden = !view;
    root.classList.toggle('pop-viewer', view === 'viewer');
    document.body.classList.toggle('pop-open', !!view);
    if (!view) { root.innerHTML = ''; return; }
    if (view === 'viewer') { showScene(); return; }
    let title, html, back = 'modes';
    if (view === 'modes') {
      title = '立体书'; back = 'exit';
      html = `<button class="pbtn oct pop-mode" data-pop="upload"><strong>生成立体书</strong><small>选择照片，每张生成一件纸模</small></button>
        <button class="pbtn oct pop-mode" data-pop="gallery" style="--c:var(--cyan)"><strong>查看立体相册</strong><small>在外屏选作品，再展开 iPhone</small></button>`;
      if (jobs.length) html += button('working', '查看生成进度', 'purple');
    } else if (view === 'upload') {
      title = '发送给 Codex';
      html = `${sources.length ? `<div class="pop-source">${sources.map((photo, index) =>
        `<img src="${photo.preview}" alt="第 ${index + 1} 张待发送照片">`).join('')}<p>已选 ${sources.length} 张照片</p></div>` : ''}
        ${button('pick', sources.length ? '更换照片' : '从相册选择照片', 'cyan')}
        ${sources.length ? `<div class="box pop-message">每张照片生成一件独立纸模，完成后分别保存到相册。</div>
          ${button('send', '发送给 Codex', 'amber')}` : ''}`;
    } else if (view === 'working') {
      title = sending ? '正在发给 Codex' : '正在生成';
      html = `<div class="box pop-message">${sending ? '正在逐张上传照片…' : `还有 ${jobs.length} 件作品待处理，完成一件就会保存一件。`}</div>
        ${button('gallery', '查看已完成作品')}`;
      if (!jobs.length && !sending) html += button('upload', '返回照片');
    } else if (view === 'ready') {
      title = '作品已带回';
      html = `<div class="box pop-message">${savedCount > 1 ? `已将 ${savedCount} 件纸模保存到立体相册。` : `《${esc(lastSaved.title)}》已保存到立体相册。`}</div>
        <img class="pop-poster" src="${cover(lastSaved)}" alt="">
        ${button('gallery', '去立体相册')}
        ${sources.length ? button('upload', '返回未发送的照片', 'amber') : ''}`;
    } else if (view === 'edit') {
      title = '编辑标题'; back = 'gallery';
      html = `<form class="pop-edit"><label for="pop-title">作品标题</label>
        <input id="pop-title" name="title" maxlength="40" required value="${esc(editing.title)}">
        <button type="submit" class="pbtn oct" style="--c:var(--cyan)">保存</button></form>`;
    } else if (view === 'delete') {
      title = '删除作品'; back = 'gallery';
      html = `<div class="box pop-message">从本机立体相册删除《${esc(editing.title)}》？</div>
        ${deleting ? '<p class="meta">正在删除…</p>' : button('confirm-delete', '删除作品', 'red')}`;
    } else {
      title = '立体相册';
      html = `<div class="pop-grid">${books.map(book => `<article class="box pop-tile${selected === book ? ' on' : ''}">
        <button class="pop-pick-tile" data-pop="select" data-id="${book.id}" aria-pressed="${selected === book}">
          <img src="${cover(book)}" alt="" loading="lazy" decoding="async"><strong>${esc(book.title)}</strong>
          <small${book === selected ? '' : ' hidden'}>已选中 · 展开查看</small></button>
        <div class="pop-tile-actions"><button data-pop="edit" data-id="${book.id}">改标题</button>
        ${book !== sample ? `<button data-pop="upgrade" data-id="${book.id}">更新作品</button>` : ''}
        <button data-pop="delete" data-id="${book.id}">删除</button></div></article>`).join('')}</div>
        ${!Native.has && books.length ? button('preview-open', '展开预览') : ''}
        <p class="meta pop-gallery-hint">${books.length ? (selected ? '展开 iPhone，纸模会随屏幕立起。' : '选中作品后展开 iPhone。') : '相册还没有作品，可以从卡带生成一张。'}</p>`;
    }
    const gallery = view === 'gallery';
    root.innerHTML = header(title, back) + `<div class="pop-content${gallery ? ' pop-gallery-content' : ''}">${html}${error ? `<p role="status" class="pop-error">${esc(error)}</p>` : ''}</div>`;
    if (gallery) {
      root.querySelector('.pop-gallery-content').scrollTop = galleryScroll;
      preloadPages();
    }
  }

  function updateGallerySelection() {
    for (const button of root.querySelectorAll('.pop-pick-tile')) {
      const active = button.dataset.id === selected?.id;
      button.setAttribute('aria-pressed', String(active));
      button.closest('.pop-tile').classList.toggle('on', active);
      button.querySelector('small').hidden = !active;
    }
    root.querySelector('.pop-gallery-hint').textContent = '展开 iPhone，纸模会随屏幕立起。';
  }

  function photoDialog(book) {
    return `<dialog class="pop-original" aria-label="原始照片">
      <div class="pop-photo-card"><header><strong>${esc(book.title)} · 原始照片</strong>
        <button class="pbtn oct" data-pop="close-photo" aria-label="关闭原图" style="--c:var(--p3)">×</button></header>
        <img src="${cover(book)}" alt="${esc(book.title)}的原始照片"></div>
      </dialog>`;
  }

  function startPageOrder() {
    const remaining = books.filter(book => book !== selected && hasModel(book));
    for (let index = remaining.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [remaining[index], remaining[other]] = [remaining[other], remaining[index]];
    }
    pageOrder = hasModel(selected) ? [selected, ...remaining] : [];
    pageIndex = 0;
  }

  function neighbor(direction) {
    const length = pageOrder.length;
    return length > 1 ? pageOrder[(pageIndex + direction + length) % length] : null;
  }

  function preloadPages() {
    const adjacent = new Set([neighbor(-1), neighbor(1)]);
    for (const book of prefetched.keys()) {
      if (book !== selected && !adjacent.has(book)) prefetched.delete(book);
    }
    if (selected && view === 'gallery') {
      const book = selected;
      loadAtlas(book).catch(() => {});
      if (hasModel(book)) {
        preloadModel(book);
        requestAnimationFrame(() => setTimeout(() => {
          if (view === 'gallery' && selected === book) warmPaper(book);
        }, 0));
      }
      else clearWarmPaper();
    }
    for (const book of adjacent) if (book) preloadModel(book);
  }

  function preparePages(stage) {
    for (const direction of [-1, 1]) {
      const book = neighbor(direction);
      if (!book) continue;
      preloadModel(book)
        .then(buffer => paper === stage && neighbor(direction) === book &&
          stage.rig.queuePage(direction, book.id, buffer, palette(book)))
        .then(ready => {
          if (paper !== stage || !ready) return;
          root.querySelector('[data-pop-turn-label]').textContent = turnHint;
        })
        .catch(() => {
          if (paper === stage && neighbor(direction) === book) toast('相邻作品暂时无法读取');
        });
    }
  }

  function finishPage(stage, direction) {
    if (view !== 'viewer' || paper !== stage || !neighbor(direction)) return;
    pageIndex = (pageIndex + direction + pageOrder.length) % pageOrder.length;
    selected = pageOrder[pageIndex];
    store();
    root.querySelector('.pop-header h2').textContent = selected.title;
    root.querySelector('.pop-original').outerHTML = photoDialog(selected);
    preloadPages();
    preparePages(stage);
  }

  function showScene() {
    const preview = !Native.has;
    const live = hasModel(selected);
    if (live && pageOrder[pageIndex] !== selected) startPageOrder();
    preloadPages();
    root.innerHTML = header(selected.title, 'exit') +
      `<div class="pop-scene"><div class="pop-stage"><canvas aria-label="${esc(selected.title)}立体纸模"></canvas>${live ? '<div class="pop-model"></div>' : ''}</div>
      <p class="pop-scene-message" role="status">正在载入纸模…</p></div>
      <div class="pop-footer"><span data-pop-turn-label>立体书</span>
        ${button('photo', '看原图')}
        ${preview ? '<input aria-label="模拟展开幅度" type="range" min="0" max="1000" value="0">' : ''}
        <div class="pop-progress" aria-hidden="true"><i></i></div><output aria-label="展开进度"></output></div>${photoDialog(selected)}`;
    canvas = root.querySelector('.pop-stage > canvas');
    displayed = ratio ?? 0;
    hingeSound = newPaperCue();
    lastTime = 0;
    nextFlutter = performance.now() + 1600;
    flutterAt = 0;
    paintKey = '';
    stageObserver = new ResizeObserver(alignStage);
    stageObserver.observe(root.querySelector('.pop-scene'));
    alignStage();
    const current = canvas;
    loadAtlas(selected).then(image => {
      if (canvas !== current) return;
      atlas = image;
      root.querySelector('.pop-scene-message').hidden = true;
    }).catch(() => {
      if (canvas === current && !live) root.querySelector('.pop-scene-message').textContent = '无法读取这件作品的纸模。';
    });
    if (live) startPaper();
    frame = requestAnimationFrame(draw);
    root.querySelector('input')?.addEventListener('input', event => {
      ratio = Number(event.target.value) / 1000;
      posture = ratio === 1 ? 'flat' : 'half';
    });
  }

  function model(result) {
    const request = modelRequests.get(result.id);
    if (!request) return;
    modelRequests.delete(result.id);
    if (!result.data) { request.reject(new Error('作品没有 3D 模型')); return; }
    request.resolve(Uint8Array.from(atob(result.data), c => c.charCodeAt(0)).buffer);
  }

  function readModel(book) {
    if (book === sample) return fetch('popbook/campsite.glb').then(response => {
      if (!response.ok) throw new Error('无法读取 3D 模型');
      return response.arrayBuffer();
    });
    if (!Native.has) return fetch(assetURL(book, 'scene.glb')).then(response => {
      if (!response.ok) throw new Error('无法读取 3D 模型');
      return response.arrayBuffer();
    });
    const existing = modelRequests.get(book.id);
    if (existing) return existing.promise;
    const request = {};
    request.promise = new Promise((resolve, reject) => Object.assign(request, { resolve, reject }));
    modelRequests.set(book.id, request);
    Native.post({ cmd: 'popLoadModel', id: book.id });
    return request.promise;
  }

  function forgetModel(book) {
    if (book) { prefetched.delete(book); return; }
    pageOrder = [];
    prefetched.clear();
    for (const request of modelRequests.values()) request.reject(new Error('Album closed'));
    modelRequests.clear();
  }

  function preloadModel(book) {
    let promise = prefetched.get(book);
    if (promise) return promise;
    promise = readModel(book);
    prefetched.set(book, promise);
    promise.catch(() => { if (prefetched.get(book) === promise) prefetched.delete(book); });
    return promise;
  }

  function stopPaper() {
    if (!paper) return;
    const state = paper;
    paper = null;
    stopPageSound(state);
    if (state.motionEnabled) Native.post({ cmd: 'popMotion', enabled: false });
    // Let the new layout paint before releasing the previous renderer's GPU resources.
    state.rig?.pause();
    if (state.rig) requestAnimationFrame(() => setTimeout(() => state.rig.dispose(), 0));
  }

  function startPaper() {
    const stage = { host: root.querySelector('.pop-model'), rig: null, motionEnabled: false, turnProgress: null };
    paper = stage;
    const book = selected;
    const warm = warmPaper(book);
    warmedPaper = null;
    warm.handle.take().then(async prepared => {
      // A decoded atlas can paint while the first WebGL frame is being prepared.
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (paper !== stage) { window.DuoPaper3D.disposePrepared(prepared); return null; }
      return window.DuoPaper3D.create(stage.host, prepared, displayed, {
        prepared: true, pageId: book.id, onPage: direction => finishPage(stage, direction),
        onPageProgress: value => {
          if (paper !== stage) return;
          if (value === null) stopPageSound(stage);
          else updatePageSound(stage, value);
          stage.turnProgress = value;
        },
        onPartTouch: () => { if (paper === stage && !document.hidden) Native.beep('paperTap'); },
      });
    })
      .then(rig => {
        if (!rig) return;
        if (paper !== stage) { rig.dispose(); return; }
        stage.rig = rig;
        rig.progress(displayed);
        stage.host.classList.add('on');
        root.querySelector('.pop-scene-message').hidden = true;
      }).catch(() => {
        if (paper === stage && !atlas) root.querySelector('.pop-scene-message').textContent = '无法读取这件作品的 3D 模型。';
      });
  }

  function motion(x, y, orientation) { paper?.rig?.motion(x, y, orientation); }

  function stopPageSound(stage) {
    if (stage.turnSound?.playing) Native.post({ cmd: 'popPageSound', level: 0 });
    stage.turnSound = null;
  }

  function updatePageSound(stage, progress) {
    if (document.hidden) return;
    const now = performance.now();
    const cue = stage.turnSound ??= { progress: 0, time: now - 16, playing: false };
    const travel = Math.abs(progress - cue.progress);
    const elapsed = now - cue.time;
    if (travel < .002 || (cue.playing && elapsed < 55)) return;
    const speed = travel * 1000 / Math.max(16, Math.min(elapsed, 100));
    Native.post({ cmd: 'popPageSound', level: Math.min(.78, .24 + speed * .24) });
    cue.progress = progress;
    cue.time = now;
    cue.playing = true;
  }

  function paperMovement(cue, position, time, forward, backward) {
    if (document.hidden) return;
    const change = position - cue.position;
    if (Math.abs(change) < .001) return;
    const direction = Math.sign(change);
    cue.position = position;
    if (cue.direction !== direction) { cue.direction = direction; cue.travel = 0; }
    cue.travel += Math.abs(change);
    // Accumulate small hinge samples and let each rustle finish before repeating it.
    if (cue.travel < .025 || time - cue.playedAt < (direction === cue.playedDirection ? 330 : 140)) return;
    cue.travel = 0;
    cue.playedDirection = direction;
    cue.playedAt = time;
    Native.beep(direction > 0 ? forward : backward);
  }

  function draw(time) {
    if (view !== 'viewer') return;
    frame = requestAnimationFrame(draw);
    if (document.hidden) { lastTime = 0; return; }
    const elapsed = lastTime ? Math.min(32, time - lastTime) : 16;
    lastTime = time;
    const target = ratio ?? (posture === 'flat' ? 1 : 0);
    // Finish the closing animation while the inner display still receives hinge angles.
    const estimate = closingEstimate;
    let openingPose = target;
    if (estimate) {
      const travel = closeLeadIn - coverHandoff;
      const progress = Math.max(0, Math.min(1, (closeLeadIn - target) / travel));
      const lead = Math.max(0, time - angleChangedAt) + 8 * progress;
      const remaining = Math.max(0, 1 - progress - estimate.speed * lead / travel);
      openingPose = Math.min(displayed, estimate.pose * remaining * (.84 + .16 * remaining));
    }
    displayed += (openingPose - displayed) * (1 - Math.exp(-elapsed / (estimate ? 20 : 12)));
    if (Math.abs(openingPose - displayed) < .002 || (estimate && target <= coverHandoff)) displayed = openingPose;
    paperMovement(hingeSound, displayed, time, 'paperOpen', 'paperClose');
    const turn = paper?.turnProgress;
    const percent = Math.round((turn ?? displayed) * 100);
    const output = root.querySelector('output');
    const isTurning = turn != null;
    const progressLabel = isTurning ? '翻页进度' : '展开进度';
    if (output.getAttribute('aria-label') !== progressLabel) {
      output.setAttribute('aria-label', progressLabel);
      root.querySelector('[data-pop-turn-label]').textContent = isTurning ? '翻页' :
        paper?.rig?.canTurn() ? turnHint : '立体书';
    }
    const value = `${percent}%`;
    if (output.value !== value) {
      output.value = value;
      root.querySelector('.pop-progress i').style.width = value;
    }
    if (paper?.rig) {
      paper.rig.progress(displayed);
      const enabled = view === 'viewer' && posture === 'flat' && displayed === 1;
      if (displayed === 1 && !paper.preparingNext) {
        paper.preparingNext = true;
        const stage = paper;
        requestAnimationFrame(() => setTimeout(() => { if (paper === stage) preparePages(stage); }, 0));
      }
      if (enabled !== paper.motionEnabled) {
        paper.motionEnabled = enabled;
        Native.post({ cmd: 'popMotion', enabled });
      }
    }
    if (!canvas || !atlas || paper?.host.classList.contains('on')) return;
    let pose = displayed * 32;
    if (displayed === 1 && target === 1 && !reduceMotion.matches) {
      if (time >= nextFlutter && !flutterAt) flutterAt = time;
      if (flutterAt) {
        const phase = (time - flutterAt) / 1300;
        if (phase >= 1) { flutterAt = 0; nextFlutter = time + 4500; }
        else pose = 32 + phase * 8;
      }
    } else { flutterAt = 0; nextFlutter = time + 1600; }
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    const h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 2));
    if (!w || !h) return;
    const key = `${w}:${h}:${Math.round(pose * 100)}:${percent}`;
    if (key === paintKey) return;
    paintKey = key;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    const tw = atlas.naturalWidth / 8, th = atlas.naturalHeight / 5;
    // The atlas has a shared tight crop, so the art can fill this area without losing paper edges.
    const scale = Math.min(w * .98 / tw, h * .98 / th);
    const dw = tw * scale, dh = th * scale, dx = (w - dw) / 2, dy = (h - dh) / 2;
    const drawTile = (i, opacity) => {
      if (!opacity) return;
      if (i === 40) i = 32;
      ctx.globalAlpha = opacity;
      ctx.drawImage(atlas, i % 8 * tw, Math.floor(i / 8) * th, tw, th, dx, dy, dw, dh);
    };
    ctx.clearRect(0, 0, w, h);
    const lo = Math.floor(pose), blend = pose - lo;
    drawTile(lo, 1 - blend);
    ctx.globalCompositeOperation = 'lighter';
    drawTile(lo + 1, blend);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function loadAtlas(book) {
    if (warmedAtlas?.book === book) return warmedAtlas.promise;
    const image = new Image();
    image.src = atlasURL(book);
    const promise = image.decode().then(() => {
      if (image.naturalWidth % 8 || image.naturalHeight % 5) throw new Error('尺寸无效');
      return image;
    });
    warmedAtlas = { book, promise };
    return promise;
  }

  function clearWarmPaper() {
    warmedPaper?.handle.dispose();
    warmedPaper = null;
  }

  function warmPaper(book) {
    if (warmedPaper?.book === book) return warmedPaper;
    clearWarmPaper();
    const handle = window.DuoPaper3D.warm(preloadModel(book), palette(book));
    return warmedPaper = { book, handle };
  }

  function alignStage() {
    const stage = root.querySelector('.pop-stage');
    if (!stage) return;
    const rect = stage.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const bounds = root.getBoundingClientRect();
    const axis = division?.axis;
    const horizontal = axis === 'horizontal';
    const fraction = division ? (division.start + division.end) / 2 : .5;
    const x = horizontal ? rect.width / 2 : bounds.left + bounds.width * fraction - rect.left;
    const y = horizontal ? bounds.top + bounds.height * fraction - rect.top : rect.height / 2;
    const width = 2 * Math.min(x, rect.width - x);
    const height = 2 * Math.min(y, rect.height - y);
    if (width <= 0 || height <= 0) return;
    stage.dataset.spine = horizontal ? 'horizontal' : 'vertical';
    Object.assign(stage.style, {
      left: x + 'px', top: y + 'px',
      width: (horizontal ? height : width) + 'px', height: (horizontal ? width : height) + 'px',
    });
  }

  function showGalleryOnCover() {
    posture = 'closed';
    ratio = 0;
    closingFromFlat = false;
    firstClosingSample = closingEstimate = null;
    if (view === 'viewer') {
      // The cover can take over before the hinge delivers its final closing samples.
      if (!document.hidden && displayed > .025 &&
          (hingeSound.playedDirection !== -1 || performance.now() - hingeSound.playedAt >= 330)) Native.beep('paperClose');
      render('gallery');
    }
  }

  function viewport(fold) {
    if (division === fold) return;
    division = fold;
    alignStage();
  }

  function screen(role) {
    if (!Native.has || role === screenRole) return;
    screenRole = role;
    if (role === 'cover') showGalleryOnCover();
    else if (role === 'inner' && selected && view === 'gallery') {
      if (posture === 'closed' || posture === 'unknown') { posture = 'half'; ratio = 0; }
      render('viewer');
    }
  }

  function hinge(state) {
    const next = Number.isFinite(state.ratio) ? Math.max(0, Math.min(1, state.ratio)) : null;
    if (state.posture === 'closed') {
      lastAngle = 0;
      return;
    }
    if (!['half', 'flat'].includes(state.posture) || next === null) return;
    const previous = lastAngle;
    const delta = previous === null ? 0 : next - previous;
    const crossedCloseLeadIn = previous !== null && previous >= closeLeadIn && next < closeLeadIn;
    if (previous === null || Math.abs(delta) >= .002 || crossedCloseLeadIn) {
      angleChangedAt = performance.now();
      lastAngle = next;
    }
    if (next === 1 || delta > .004 || (closingEstimate && next >= closeLeadIn)) {
      closingFromFlat = next === 1;
      firstClosingSample = closingEstimate = null;
    } else if (closingFromFlat && (delta < -.002 || crossedCloseLeadIn)) {
      if (!firstClosingSample) firstClosingSample = { angle: next, time: angleChangedAt };
      if (!closingEstimate && next < closeLeadIn) {
        const sampleTime = angleChangedAt - firstClosingSample.time;
        const speed = sampleTime > 0 ? (firstClosingSample.angle - next) / sampleTime : 0;
        closingEstimate = {
          pose: Math.min(displayed, closeLeadIn),
          speed: Math.min(.012, Math.max(.00022, speed || .0014)),
        };
      }
    }
    posture = state.posture;
    ratio = next;
  }

  async function choosePhotos(files, failed = 0) {
    if (view !== 'upload') return;
    if (!files.length) { if (failed) toast('无法读取所选照片'); return; }
    loadingPhoto = true;
    const prepared = [];
    for (const file of files.slice(0, maxPhotos)) {
      try { prepared.push(await prepareImage(file)); }
      catch { failed++; }
    }
    if (prepared.length) sources = prepared;
    error = failed ? `有 ${failed} 张照片无法读取。` : '';
    loadingPhoto = false;
    if (view === 'upload') render();
  }

  function schedulePoll(delay = 3500) {
    clearTimeout(pollTimer);
    pollTimer = setTimeout(poll, delay);
  }

  async function send() {
    if (!sources.length || sending || jobs.length || loadingPhoto) return;
    if (!Native.has) { toast('请在 iPhone 贾维斯中提交照片'); return; }
    const conn = context();
    if (!conn.token || !conn.base) { toast('请先连接 HOME-PC'); return; }
    const chosen = sources;
    sources = [];
    savedCount = 0;
    lastSaved = null;
    error = '';
    sending = true;
    render('working');
    for (const photo of chosen) {
      const current = context();
      if (current.base !== conn.base || current.token !== conn.token) {
        sources.push(photo);
        error = '连接已切换，剩余照片仍在待发送列表。';
        continue;
      }
      const id = photo.id || Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
      const pending = { id, base: conn.base };
      jobs.push(pending);
      store();
      try {
        await api('/api/popbook', { json: { id, image: photo.data, threadId: conn.threadId, format: 'live3d' },
          signal: AbortSignal.timeout(38000) });
      } catch (failure) {
        if (failure instanceof TypeError || failure.name === 'TimeoutError') {
          unconfirmed.set(id, { ...photo, id });
          error = '连接中断，正在检查哪些照片已经送达。';
        } else {
          sources.push(photo);
          removeJob(pending);
          error = failure.message === 'not found' ? '电脑端桥接需要更新后才能生成立体书。' : failure.message;
        }
      }
      if (view === 'working') render();
    }
    sending = false;
    if (view === 'working') render(jobs.length ? 'working' : 'upload');
    if (jobs.length) schedulePoll(0);
  }

  const base64 = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result.split(',', 2)[1]);
    reader.readAsDataURL(blob);
  });
  function removeJob(job) {
    const index = jobs.indexOf(job);
    if (index !== -1) jobs.splice(index, 1);
    unconfirmed.delete(job.id);
    store();
  }

  async function checkJob(pending, conn) {
    try {
      const path = `/api/popbook/${pending.id}`;
      const state = await api(path, { signal: AbortSignal.timeout(15000) });
      const retained = unconfirmed.get(pending.id);
      unconfirmed.delete(pending.id);
      if (pending.upgrade && state.state === 'ready' && !state.model) {
        removeJob(pending);
        toast('这件作品还没有可下载的 3D 版');
      } else if (state.state === 'failed') {
        if (retained) sources.push(retained);
        removeJob(pending);
        error = state.error || '生成失败，可以重新提交照片。';
      } else if (state.state === 'ready' && Native.has) {
        const read = async (part, max) => {
          const res = await fetch(conn.base + path + '/' + part, {
            headers: { Authorization: 'Bearer ' + conn.token }, redirect: 'error',
            signal: AbortSignal.timeout(25000),
          });
          if (!res.ok) throw new Error('无法读取作品素材');
          const blob = await res.blob();
          if (blob.size > max || !blob.size) throw new Error('作品素材大小不正确');
          return base64(blob);
        };
        const [image, art, scene] = await Promise.all([
          read('cover', 1572864), state.atlas === false ? Promise.resolve('') : read('atlas', 8388608),
          state.model ? read('model', 12582912) : Promise.resolve(''),
        ]);
        pending.title = state.title;
        pending.model = !!scene;
        savePending = pending;
        Native.post({ cmd: 'popSave', id: pending.id, cover: image, atlas: art, model: scene });
        clearTimeout(pollTimer);
        pollTimer = setTimeout(() => {
          if (savePending !== pending) return;
          savePending = null;
          receiving = false;
          pending.retryAfter = Date.now() + 8000;
          poll();
        }, 60000);
      }
    } catch (failure) {
      if ((failure.message === '作品不存在' || failure.message === 'not found') && conn.base === pending.base) {
        const retained = unconfirmed.get(pending.id);
        if (retained) sources.push(retained);
        removeJob(pending);
        error = '有一张照片没有生成记录，可以重新发送。';
      } else {
        pending.retryAfter = Date.now() + 8000;
        error = '暂时读不到生成进度，连接恢复后会重试。';
      }
    }
  }

  async function poll() {
    const conn = context();
    if (!jobs.length || sending || receiving || document.hidden || !conn.token || !conn.base) return;
    receiving = true;
    for (const job of [...jobs]) {
      if ((job.retryAfter || 0) > Date.now()) continue;
      await checkJob(job, conn);
      if (savePending) return;
    }
    receiving = false;
    if (view === 'working') render(jobs.length ? 'working' : lastSaved ? 'ready' : 'upload');
    if (jobs.length) schedulePoll();
  }

  function saved(result) {
    const job = savePending;
    if (result.id !== job?.id) return;
    savePending = null;
    receiving = false;
    clearTimeout(pollTimer);
    if (!result.ok) {
      error = '保存到 iPhone 失败，正在重试。';
      job.retryAfter = Date.now() + 8000;
      if (view === 'working') render();
      schedulePoll(0);
      return;
    }
    const existing = books.find(book => book.id === job.id);
    if (existing) {
      existing.model = job.model === true;
      forgetModel(existing);
      if (warmedAtlas?.book === existing) warmedAtlas = null;
      if (warmedPaper?.book === existing) clearWarmPaper();
    } else {
      lastSaved = { id: job.id, title: job.title || '新立体书', model: job.model === true };
      books.splice(sampleHidden ? 0 : 1, 0, lastSaved);
      savedCount++;
    }
    removeJob(job);
    if (view === 'working') render(jobs.length ? 'working' : lastSaved ? 'ready' : outer() ? 'gallery' : 'modes');
    else if (view === 'gallery') render();
    toast(job.upgrade ? '立体书已更新' : '立体书已保存');
    if (jobs.length) schedulePoll(0);
  }
  function close() {
    if (!view) return;
    Native.post({ cmd: 'popWatch', enabled: false });
    posture = 'unknown';
    ratio = null;
    angleChangedAt = -Infinity;
    lastAngle = null;
    closingFromFlat = false;
    firstClosingSample = closingEstimate = null;
    clearWarmPaper();
    warmedAtlas = null;
    forgetModel();
    render('');
    onDismiss?.();
  }
  function deleted(result) {
    if (deleting?.id !== result.id) return;
    const book = deleting;
    deleting = null;
    if (!result.ok) {
      error = '暂时无法删除，请重试。';
      if (view === 'delete') render();
      return;
    }
    const index = books.indexOf(book);
    if (index >= 0) books.splice(index, 1);
    if (book === sample) sampleHidden = true;
    if (book === selected) selected = null;
    pageOrder = [];
    forgetModel(book);
    if (warmedAtlas?.book === book) warmedAtlas = null;
    if (warmedPaper?.book === book) clearWarmPaper();
    if (book === lastSaved) lastSaved = null;
    store();
    if (view === 'delete' || view === 'gallery') render('gallery');
    toast('已从立体相册删除');
  }
  root.addEventListener('submit', event => {
    if (!event.target.matches('.pop-edit') || !editing) return;
    event.preventDefault();
    const title = new FormData(event.target).get('title').trim();
    if (!title) { toast('标题不能为空'); return; }
    editing.title = title.slice(0, 40);
    store();
    render('gallery');
  });
  root.addEventListener('click', event => {
    const control = event.target.closest('[data-pop]');
    if (!control) return;
    Native.beep('click');
    switch (control.dataset.pop) {
      case 'exit': close(); onClose(); break;
      case 'modes': error = ''; render('modes'); break;
      case 'upload': error = ''; render(jobs.length || sending ? 'working' : 'upload'); break;
      case 'working': render('working'); resume(); break;
      case 'pick':
        if (loadingPhoto) return;
        if (!Native.has) { picker.click(); return; }
        loadingPhoto = true;
        chooseNativePhotos(maxPhotos).then(({ files, failed }) => {
          loadingPhoto = false;
          choosePhotos(files, failed);
        });
        break;
      case 'send': send(); break;
      case 'preview-open':
        if (!Native.has && selected) { ratio = 1; posture = 'flat'; render('viewer'); }
        break;
      case 'photo':
        if (paper?.turnProgress == null && view === 'viewer') root.querySelector('.pop-original')?.showModal();
        break;
      case 'close-photo': root.querySelector('.pop-original')?.close(); break;
      case 'gallery':
        if (!outer() && Native.has && !['delete','edit'].includes(view)) { toast('请合上 iPhone，在外屏打开立体相册'); return; }
        if (Native.has && outer()) onGallery?.();
        error = ''; render('gallery'); break;
      case 'edit':
      case 'delete':
        editing = books.find(book => book.id === control.dataset.id);
        if (control.dataset.pop === 'delete' && jobs.some(job => job.id === editing?.id)) {
          toast('作品正在更新，请稍后再删除');
          return;
        }
        if (editing) { error = ''; render(control.dataset.pop); }
        break;
      case 'upgrade': {
        const conn = context();
        const book = books.find(entry => entry.id === control.dataset.id);
        if (!Native.has || !conn.token || !conn.base || !book) { toast('请先连接 HOME-PC'); return; }
        if (jobs.some(job => job.id === book.id)) { toast('这件作品正在更新'); return; }
        jobs.push({ id: book.id, base: conn.base, upgrade: true });
        store();
        toast('正在下载作品');
        resume();
        break;
      }
      case 'confirm-delete':
        if (!editing || deleting) return;
        deleting = editing;
        if (editing === sample || !Native.has) deleted({ id: editing.id, ok: true });
        else { Native.post({ cmd: 'popDelete', id: editing.id }); render(); }
        break;
      case 'select': {
        const book = books.find(entry => entry.id === control.dataset.id);
        if (!book) return;
        selected = book;
        store();
        if (pageOrder[pageIndex] !== book) startPageOrder();
        preloadPages();
        updateGallerySelection();
        break;
      }
    }
  });
  picker.addEventListener('change', () => {
    const files = [...picker.files];
    picker.value = '';
    choosePhotos(files);
  });
  return {
    card: () => '<button class="cart shadow" data-act="popbook"><div class="label" style="--c:var(--cyan)">' +
      Sprites.icon('camera', 3) + '<div><div class="t">立体书</div><div class="s">PAPERCRAFT</div></div></div></button>',
    open() { error = ''; render('modes'); Native.post({ cmd: 'popWatch', enabled: true }); resume(); },
    active: () => !!view, close, hinge, viewport, screen, saved, deleted, resume, motion, model,
  };
}
