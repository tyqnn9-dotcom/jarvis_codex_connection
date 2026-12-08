(() => {
  'use strict';
  const side = 9;
  const sectors = [
    { time: 65, reserveFuel: 6, density: .47 },
    { time: 54, reserveFuel: 4, density: .55 },
    { time: 44, reserveFuel: 2, density: .63 },
  ];
  const hitLimit = 2;
  const vectors = { n: [0, -1], w: [-1, 0], s: [0, 1], e: [1, 0] };
  const start = { x: 4, y: side - 1 };
  const marks = { ship: '▲', exit: '★', locked: '◇', beacon: '+', rock: '×', empty: '·', wall: '▧', fog: '?' };
  const root = document.createElement('main');
  document.body.append(root);
  const arcade = typeof createDuoArcade === 'function' ? createDuoArcade('flight') : null;
  let state = Cartridge.state;
  let deadline = state?.status === 'play' ? performance.now() + Math.max(0, state.remaining) : 0;
  let dual = false;
  let radar = '';
  let pointer = null;
  let lastSeconds = -1;

  function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function newSector(level) {
    const { time, reserveFuel, density } = sectors[level];
    const beacon = { x: randomInt(0, 1) * (side - 1), y: randomInt(3, 5) };
    const exit = { x: side - 1 - beacon.x, y: 0 };
    const clear = new Set();
    const reserve = (x, y) => clear.add(y * side + x);
    let x = start.x;
    reserve(x, start.y);
    for (let y = side - 2; y >= 0; y--) {
      const target = y >= beacon.y ? beacon.x : exit.x;
      const next = y === beacon.y || y === 0 ? target : randomInt(Math.max(0, x - 2), Math.min(side - 1, x + 2));
      for (let col = Math.min(x, next); col <= Math.max(x, next); col++) reserve(col, y);
      x = next;
    }
    const rocks = Array.from({ length: side * side }, (_, tile) => !clear.has(tile) && Math.random() < density);
    const fuel = distance(rocks, start, beacon, exit.x) + distance(rocks, beacon, exit) + reserveFuel;
    deadline = performance.now() + time * 1000;
    state = { status: 'play', level, fuel, hits: 0, ...start, exit: exit.x, beacon, scanned: false, rocks, note: '先到信标，再去出口' };
    radar = '';
    save();
    render('enter');
  }

  function secondsLeft() {
    return Math.ceil(Math.max(0, deadline - performance.now()) / 1000);
  }

  function save() {
    if (state.status === 'play') state.remaining = Math.max(0, deadline - performance.now());
    Cartridge.save(state);
  }

  function inside(x, y) {
    return x >= 0 && y >= 0 && x < side && y < side;
  }

  function distance(rocks, from, to, blocked = -1) {
    const queue = [[from.x, from.y, 0]];
    const visited = new Set([from.y * side + from.x]);
    for (const [x, y, length] of queue) {
      if (x === to.x && y === to.y) return length;
      for (const [dx, dy] of Object.values(vectors)) {
        const col = x + dx, row = y + dy;
        const index = row * side + col;
        if (!inside(col, row) || index === blocked || rocks[index] || visited.has(index)) continue;
        visited.add(index);
        queue.push([col, row, length + 1]);
      }
    }
    throw new Error('航段缺少可用航线');
  }

  function tile(x, y) {
    if (!inside(x, y)) return 'wall';
    if (x === state.x && y === state.y) return 'ship';
    if (y === 0 && x === state.exit) return state.scanned ? 'exit' : 'locked';
    if (!state.scanned && x === state.beacon.x && y === state.beacon.y) return 'beacon';
    return state.rocks[y * side + x] ? 'rock' : 'empty';
  }

  function radarImage() {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 420;
    const g = canvas.getContext('2d');
    g.fillStyle = '#111224';
    g.fillRect(0, 0, canvas.width, canvas.height);
    const step = 38, left = 74, top = 40;
    const background = { ship: '#5ef2e0', exit: '#f5c35e', locked: '#584968', beacon: '#99e086', rock: '#713451', empty: '#212440' };
    const foreground = { ship: '#122633', exit: '#191025', locked: '#eed0ff', beacon: '#142815', rock: '#ff9fb2', empty: '#515980' };
    g.font = 'bold 21px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#9d86c9';
    for (let col = 0; col < side; col++) g.fillText('ABCDEFGHI'[col], left + step * col + step / 2, 21);
    for (let row = 0; row < side; row++) {
      g.fillStyle = '#9d86c9';
      g.fillText(String(row + 1), 48, top + step * row + step / 2);
      for (let col = 0; col < side; col++) {
        const cell = tile(col, row);
        const x = left + step * col, y = top + step * row;
        g.fillStyle = background[cell];
        g.fillRect(x, y, step - 3, step - 3);
        g.fillStyle = foreground[cell];
        g.fillText(marks[cell], x + (step - 3) / 2, y + (step - 3) / 2);
      }
    }
    g.font = 'bold 19px system-ui, sans-serif';
    g.fillStyle = '#cfc0e5';
    g.fillText('飞船 ▲　 信标 +　 出口 ◇ / ★　 障碍 ×', canvas.width / 2, 403);
    return canvas.toDataURL('image/jpeg', .8).split(',')[1];
  }

  function textRadar() {
    return Array.from({ length: side }, (_, y) =>
      Array.from({ length: side }, (_, x) => marks[tile(x, y)]).join('')
    ).join('\n');
  }

  function cover() {
    if (!Cartridge.setCover) return;
    if (state?.status !== 'play') {
      const title = state?.status === 'won' ? '飞船已到港' : state?.status === 'lost' ? '航行中止' : '盲飞指挥塔';
      Cartridge.setCover({ title, detail: state?.status === 'next' ? '本段通过，等待下一航段。' : '外屏负责读雷达，内屏负责驾驶。' });
      return;
    }
    if (dual && !radar) radar = radarImage();
    Cartridge.setCover({
      title: '航段 ' + (state.level + 1) + '/3 · ' + secondsLeft() + '秒',
      detail: Cartridge.coverImages ? '燃料 ' + state.fuel + ' · 碰撞 ' + state.hits + '/' + hitLimit : textRadar(),
      image: dual && Cartridge.coverImages ? radar : undefined,
    });
  }

  function finish(status, reason) {
    state.status = status;
    state.reason = reason;
    save();
    arcade?.urgent(false);
    arcade?.cue(status==='lost'?'bad':'good');
    render(status==='lost'?'bad':'good');
  }

  function tick() {
    if (state?.status !== 'play') return;
    const seconds = secondsLeft();
    if (!seconds) { finish('lost', '时间用完了。'); return; }
    if (seconds === lastSeconds) return;
    lastSeconds = seconds;
    const timer = root.querySelector('.timer');
    timer.textContent = seconds + ' 秒';
    timer.classList.toggle('urgent', seconds <= 15);
    arcade?.urgent(seconds <= 15);
    save();
    cover();
  }

  function render(effect) {
    if (state?.status !== 'play') {
      const title = state?.status === 'won' ? '飞船已到港' : state?.status === 'lost' ? '航行中止'
        : state?.status === 'next' ? '航段 ' + (state.level + 1) + ' 通过' : '盲飞指挥塔';
      const prompt = state?.reason || '塔台要规划路线，先引导飞船激活信标，再飞往出口。内屏只能看到近处，后两段还会遇到信号干扰。';
      const action = state?.status === 'next' ? '进入下一航段' : state ? '重新起飞' : '起飞';
      root.innerHTML = '<header><span class="label">JARVIS DUO / CO-OP</span><span class="badge">双人协作</span></header>' +
        '<section class="panel"><h1>' + title + '</h1><p>' + prompt + '</p>' +
        '<p class="muted">顶部开启「双屏相机」后再起飞。移动耗 1 点燃料，碰撞耗 3 点，撞两次即失败。</p>' +
        '<button class="primary" data-start>' + action + '</button></section>';
      arcade?.mount(root.querySelector('header'));
      arcade?.flash(root.querySelector('h1'),effect || 'enter');
      cover();
      return;
    }
    const view = [];
    const labels = { ship: '飞船', exit: '终点', locked: '未解锁出口', beacon: '信标', rock: '障碍', empty: '空位', wall: '边界', fog: '未知' };
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const range = Math.abs(dx) + Math.abs(dy);
        const cell = range > 2 - state.level ? 'fog' : tile(state.x + dx, state.y + dy);
        view.push('<span class="' + cell + '" aria-label="' + labels[cell] + '">' + marks[cell] + '</span>');
      }
    }
    root.innerHTML = '<header><span class="label">航段 / ' + (state.level + 1) + ' / 3</span><strong class="timer"></strong></header>' +
      '<section class="panel"><div class="meter"><h2>飞行座舱</h2><span class="badge">燃料 ' + state.fuel + '</span><span class="badge">碰撞 ' + state.hits + '/' + hitLimit + '</span></div>' +
      '<div class="flight-area"><div class="cockpit" aria-label="座舱视野">' + view.join('') + '</div>' +
      '<div class="controls"><button data-move="n" aria-label="上">▲ 上</button><button data-move="w" aria-label="左">◀ 左</button>' +
      '<button data-move="s" aria-label="下">▼ 下</button><button data-move="e" aria-label="右">右 ▶</button></div></div>' +
      '<p class="muted readout" role="status">' + state.note + '</p></section>';
    lastSeconds = -1;
    arcade?.mount(root.querySelector('header'));
    if (effect) arcade?.flash(root.querySelector(effect==='move'?'.ship':'.cockpit'),effect);
    tick();
  }

  function move(direction) {
    if (state?.status !== 'play') return;
    if (!secondsLeft()) { tick(); return; }
    const [dx, dy] = vectors[direction];
    const x = state.x + dx, y = state.y + dy;
    const target = tile(x, y);
    const collision = target === 'wall' || target === 'rock' || target === 'locked';
    if (collision) {
      state.hits++;
      state.fuel = Math.max(0, state.fuel - 3);
      const obstruction = { wall: '航道边界', rock: '障碍', locked: '未解锁出口' };
      state.note = '撞上' + obstruction[target] + ' · 燃料 −3';
      if (state.hits >= hitLimit) { finish('lost', '碰撞达到两次。'); return; }
    } else {
      state.x = x;
      state.y = y;
      state.fuel--;
      state.note = '移动一格 · 燃料 −1';
      radar = '';
      if (target === 'beacon') {
        state.scanned = true;
        state.note = '信标已激活 · 出口已解锁';
      }
      if (target === 'exit') {
        const complete = state.level === sectors.length - 1;
        finish(complete ? 'won' : 'next', complete ? '三个航段全部完成。交换角色再来？' : '已到达出口，下一航段的时间会更短。');
        return;
      }
    }
    if (state.fuel <= 0) { finish('lost', '燃料用完了。'); return; }
    save();
    if (collision || target === 'beacon') arcade?.cue(collision?'bad':'good');
    render(collision?'bad':target==='beacon'?'good':'move');
  }

  root.addEventListener('click', event => {
    if (event.target.closest('[data-start]')) { newSector(state?.status === 'next' ? state.level + 1 : 0); return; }
    const direction = event.target.closest('[data-move]')?.dataset.move;
    if (direction) move(direction);
  });
  root.addEventListener('pointerdown', event => {
    const cockpit = event.target.closest('.cockpit');
    if (!cockpit || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    cockpit.setPointerCapture(event.pointerId);
  });
  root.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n'));
  });
  for (const eventName of ['pointercancel', 'lostpointercapture']) {
    root.addEventListener(eventName, event => { if (pointer?.id === event.pointerId) pointer = null; });
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'duo-camera-status') return;
    dual = event.data.state === 'dual';
    cover();
  });
  window.addEventListener('pagehide', () => { if (state?.status === 'play') save(); });
  setInterval(tick, 200);
  render();
})();
