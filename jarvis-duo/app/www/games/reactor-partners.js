(() => {
  'use strict';
  const colors = ['青', '橙', '紫'];
  const runes = ['◆', '●', '▲'];
  const names = ['能量路由', '符文对频', '脉冲译码', '符文轮转', '星图寻址'];
  const rules = [
    ['两盏同色 → 左通道', '两盏不同色 → 选未亮起的颜色', '可用颜色为青、橙、紫'],
    ['正相 → 选择末尾的符文', '逆相 → 选择开头的符文'],
    ['两数相等 → 归零', '其他情况先把两个数字相加', '奇数 → 升频 · 偶数 → 降频'],
    ['先把三个符文逐个替换', '◆ → ●，● → ▲，▲ → ◆', '替换后，把最后一个移到最前面', '按新顺序依次输入三个符文'],
    ['1–4 在左上、右上、左下、右下', '奇数：左右镜像（1↔2，3↔4）', '偶数：上下镜像（1↔3，2↔4）', '面板每组为「编号 · 脉冲」', '按脉冲从大到小输入镜像编号'],
  ];
  const roundSeconds = 75;
  const strikeLimit = 2;
  const penalty = 10;
  const moves = ['左通道', '升频', '降频', '归零'];
  const root = document.createElement('main');
  document.body.append(root);
  const arcade = typeof createDuoArcade === 'function' ? createDuoArcade('reactor') : null;

  function drawFrom(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function newModules() {
    const pulse = shuffled([1, 2, 3]);
    const modules = [
      { kind: 0, signal: [drawFrom(colors), drawFrom(colors)] },
      { kind: 1, signal: [drawFrom(runes), drawFrom(runes), drawFrom(runes)], invert: Math.random() < .5 },
      { kind: 2, signal: [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)] },
      { kind: 3, signal: shuffled(runes) },
      { kind: 4, signal: shuffled([1, 2, 3, 4]).slice(0, 3).map((address, index) => [address, pulse[index]]) },
    ];
    return [...shuffled(modules.slice(0, 3)), ...shuffled(modules.slice(3))];
  }

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const next = Math.floor(Math.random() * (i + 1));
      [result[i], result[next]] = [result[next], result[i]];
    }
    return result;
  }

  function choices(module) {
    if (module.kind === 0) return [moves[0], ...colors.map(color => color + '通道')];
    if (module.kind === 1 || module.kind === 3) return runes;
    if (module.kind === 4) return ['1', '2', '3', '4'];
    return moves.slice(1);
  }

  function solution(module) {
    const [a, b, c] = module.signal;
    if (module.kind === 0) return [a === b ? moves[0] : colors.find(color => color !== a && color !== b) + '通道'];
    if (module.kind === 1) return [module.invert ? a : c];
    if (module.kind === 2) return [a === b ? moves[3] : (a + b) % 2 ? moves[1] : moves[2]];
    if (module.kind === 3) return [c, a, b].map(rune => runes[(runes.indexOf(rune) + 1) % runes.length]);
    return [...module.signal].sort((left, right) => right[1] - left[1])
      .map(([address, pulse]) => String(((address - 1) ^ (pulse % 2 ? 1 : 2)) + 1));
  }

  let state = Cartridge.state;
  let deadline = state?.status === 'play' ? performance.now() + Math.max(0, state.remaining) : 0;
  let dual = false;
  let paintedModule = -1;
  let manual = '';
  let lastSeconds = -1;

  function secondsLeft() {
    return Math.ceil(Math.max(0, deadline - performance.now()) / 1000);
  }

  function save() {
    if (state.status === 'play') state.remaining = Math.max(0, deadline - performance.now());
    Cartridge.save(state);
  }

  function manualImage(module) {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    const lines = rules[module.kind];
    canvas.height = Math.max(230, 120 + lines.length * 39);
    const g = canvas.getContext('2d');
    g.fillStyle = '#170f28';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = '#745bb1';
    g.lineWidth = 4;
    g.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
    g.fillStyle = '#5ef2e0';
    g.font = '800 28px system-ui, sans-serif';
    g.fillText(names[module.kind] + ' · 维护手册', 31, 61);
    g.fillStyle = '#fbeacd';
    g.font = '700 26px system-ui, sans-serif';
    lines.forEach((line, index) => g.fillText(line, 31, 105 + index * 39, canvas.width - 62));
    return canvas.toDataURL('image/jpeg', .82).split(',')[1];
  }

  function cover() {
    if (!Cartridge.setCover) return;
    if (state?.status !== 'play') {
      const title = state?.status === 'won' ? '核心已稳定' : state?.status === 'lost' ? '任务失败' : '拆弹搭档';
      Cartridge.setCover({ title, detail: '外屏负责读手册，内屏负责操作。' });
      return;
    }
    const module = state.modules[state.index];
    if (dual && paintedModule !== state.index) {
      manual = manualImage(module);
      paintedModule = state.index;
    }
    Cartridge.setCover({
      title: names[module.kind] + ' · ' + (state.index + 1) + '/' + state.modules.length + ' · ' + secondsLeft() + '秒',
      detail: Cartridge.coverImages ? '误操作 ' + state.strikes + '/' + strikeLimit : rules[module.kind].join('\n'),
      image: dual && Cartridge.coverImages ? manual : undefined,
    });
  }

  function render(effect) {
    if (state?.status !== 'play') {
      const title = state?.status === 'won' ? '核心已稳定' : state?.status === 'lost' ? '任务失败' : '拆弹搭档';
      const description = state?.status === 'won' ? '五个模块全部解除，留了 ' + state.seconds + ' 秒。交换角色再来一局？'
        : state?.status === 'lost' ? '已解除 ' + state.index + '/' + state.modules.length + ' 个模块。' + state.reason
          : '内屏读面板，外屏查手册。75 秒内解除五个模块。第一次失误扣 10 秒，第二次任务失败。';
      root.innerHTML = '<header><span class="label">JARVIS DUO / CO-OP</span><span class="badge">双人协作</span></header>' +
        '<section class="panel"><h1>' + title + '</h1><p>' + description + '</p>' +
        '<p class="muted">开始前，在顶部开启「双屏相机」并等外屏连上。信号只显示在内屏。</p>' +
        '<button class="primary" data-start> ' + (state ? '再来一局' : '开始任务') + '</button></section>';
      arcade?.mount(root.querySelector('header'));
      arcade?.flash(root.querySelector('h1'),effect || 'enter');
      cover();
      return;
    }
    const module = state.modules[state.index];
    const phase = module.kind === 1 ? '<span class="badge">' + (module.invert ? '逆相' : '正相') + '</span>' : '';
    const signal = module.kind === 4 ? module.signal.map(pair => pair.join('·')) : module.signal;
    const sequence = solution(module).length;
    const options = choices(module);
    root.innerHTML = '<header><span class="label">防护单元 / ' + (state.index + 1) + ' / ' + state.modules.length + '</span><strong class="timer"></strong></header>' +
      '<section class="panel"><div class="row"><h2>' + names[module.kind] + '</h2>' + phase + '</div>' +
      '<p class="muted">把面板信号念给外屏搭档，再按他说的操作。</p>' +
      '<div class="signal">' + signal.join('　') + '</div>' +
      (sequence > 1 ? '<p class="badge">有序输入 · ' + state.progress + ' / ' + sequence + '</p>' : '') +
      '<div class="choices' + (options.length === 4 ? ' four' : '') + '">' + options.map((choice, index) => '<button data-choice="' + index + '">' + choice + '</button>').join('') + '</div>' +
      '<p role="status" class="readout ' + (state.strikes ? 'bad' : 'muted') + '">' + state.feedback +
      '　误操作 ' + state.strikes + '/' + strikeLimit + '</p></section>';
    lastSeconds = -1;
    arcade?.mount(root.querySelector('header'));
    if(effect) arcade?.flash(root.querySelector(effect==='enter'?'.signal':'.panel'),effect);
    tick();
  }

  function finish(won, reason) {
    state.status = won ? 'won' : 'lost';
    state.seconds = secondsLeft();
    state.reason = reason;
    save();
    arcade?.urgent(false);
    arcade?.cue(won?'good':'bad');
    render(won?'good':'bad');
  }

  function tick() {
    if (state?.status !== 'play') return;
    const seconds = secondsLeft();
    if (!seconds) { finish(false, '时间用完了。'); return; }
    if (seconds === lastSeconds) return;
    lastSeconds = seconds;
    const timer = root.querySelector('.timer');
    timer.textContent = seconds + ' 秒';
    timer.classList.toggle('urgent', seconds <= 15);
    arcade?.urgent(seconds <= 15);
    save();
    cover();
  }

  root.addEventListener('click', event => {
    if (event.target.closest('[data-start]')) {
      deadline = performance.now() + roundSeconds * 1000;
      state = { status: 'play', modules: newModules(), index: 0, progress: 0, strikes: 0, feedback: '等待操作' };
      paintedModule = -1;
      save();
      render('enter');
      return;
    }
    const button = event.target.closest('[data-choice]');
    if (!button || state?.status !== 'play') return;
    if (!secondsLeft()) { tick(); return; }
    const module = state.modules[state.index];
    const sequence = solution(module);
    const correct = choices(module)[Number(button.dataset.choice)] === sequence[state.progress];
    if (correct) {
      state.progress++;
      state.feedback = '输入正确';
      if (state.progress === sequence.length) {
        state.index++;
        state.progress = 0;
        if (state.index === state.modules.length) { finish(true, ''); return; }
        state.feedback = '上一模块已解除';
      }
    } else {
      state.strikes++;
      state.progress = 0;
      if (state.strikes === strikeLimit) { finish(false, '误操作达到两次。'); return; }
      deadline -= penalty * 1000;
      state.feedback = '操作错误 · 扣除 10 秒';
    }
    save();
    if (state.remaining > 0) arcade?.cue(correct?'next':'bad');
    render(correct?'good':'bad');
  });

  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'duo-camera-status') return;
    dual = event.data.state === 'dual';
    cover();
  });
  window.addEventListener('pagehide', () => { if (state?.status === 'play') save(); });
  setInterval(tick, 200);
  render();
})();
