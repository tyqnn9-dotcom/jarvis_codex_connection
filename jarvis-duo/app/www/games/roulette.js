/* The function is code for the sandbox. App startup only registers its source. */
window.duoRouletteCartridge = {
  id: 'roulette',
  title: '实体轮盘',
  version: 3,
  css: `
    *{box-sizing:border-box}
    html{color-scheme:dark}
    html,body,body *{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
    body{margin:0;background:#110e22;color:#f2ebdd;font:13px ui-monospace,monospace;
      background-image:repeating-linear-gradient(#ffffff04 0 1px,transparent 1px 4px)}
    main{padding:4px;max-width:1050px;margin:auto;display:grid;gap:7px}
    button,select{font:inherit;color:inherit;background:#251d41;border:2px solid #615186;
      border-radius:0;min-height:36px;padding:4px 8px}
    button:enabled{cursor:pointer}
    button:disabled{opacity:.48}
    button:focus-visible,select:focus-visible{outline:2px solid #5ef2e0;outline-offset:1px}
    h1,h2,p{margin:0}
    h1{font-size:19px;color:#5ef2e0}
    h2{font-size:13px}
    .box{border:2px solid #4e416b;padding:7px;background:#1a152d;display:grid;gap:6px;min-width:0}
    .row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .spread{justify-content:space-between}
    .setup{max-width:480px;width:100%;margin:clamp(4px,6vh,46px) auto 0}
    .setup label,.report-row{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px}
    .primary{border-color:#5ef2e0;background:#204b4d;color:#bafff5}
    .warn,.red{color:#ff7894}
    .soft{color:#c2b3dd;font-size:12px}
    .game-table{min-height:100vh;grid-template-rows:auto 1fr}
    .game-table.shared{grid-template-rows:1fr auto 1fr}
    .players{align-self:center;display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:5px}
    .dealer-table{min-width:0;display:grid;gap:5px}
    .player.settling{outline:2px solid var(--player);outline-offset:-2px}
    .settle-won{color:#a7ed73}
    .settle-loss{color:#ff7894}
    [data-settle-status]{min-height:1.35em}
    .player{border-top-color:var(--player);padding:5px;gap:4px}
    .player strong,.denoms{color:var(--player)}
    .denoms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
    .denoms button{touch-action:none;user-select:none;padding:2px;min-width:0;min-height:clamp(36px,7.7vh,48px);color:inherit}
    .denoms button[aria-pressed=true]{border-color:var(--player);background:#2e2949}
    .table{display:grid;gap:4px}
    .numbers,.lanes{display:grid;gap:4px}
    .numbers{grid-template-columns:repeat(var(--number-cols),minmax(0,1fr))}
    .lanes{grid-template-columns:repeat(var(--lanes),minmax(0,1fr))}
    .cell{border:1px solid #527573;background:#193535;min-width:0;min-height:clamp(36px,7.7vh,48px);padding:3px;
      text-align:center;display:flex;flex-direction:column;justify-content:center;gap:2px;user-select:none}
    .cell[data-bet^="n"]{background:#2e2249;border-color:#615186}
    .cell.over,.cell.hit{outline:2px solid #5ef2e0;outline-offset:-2px;background:#265663}
    .stack{display:flex;gap:2px;align-items:center;justify-content:center;flex-wrap:wrap}
    .pile{display:inline-flex;align-items:center;gap:1px;color:var(--player);font-size:9px;font-variant-numeric:tabular-nums}
    .chip{display:inline-block;width:8px;height:8px;border:1px solid #110e22;background:var(--player);border-radius:2px;box-shadow:inset 0 -2px #0004}
    .fly{position:fixed;pointer-events:none;z-index:10;transform:translate(-50%,-50%);color:#110e22;
      background:var(--player);padding:4px;border:2px solid #211a36;font-weight:bold;box-shadow:2px 2px #0008}
    .bank{color:#ffc94d}
    .roll-dialog{margin:auto;width:min(92%,570px);max-width:none;max-height:94%;padding:16px;
      background:#211835;color:inherit;border:3px solid #5ef2e0;box-shadow:5px 5px #100c23}
    .roll-dialog::backdrop{background:#0a0718c9}
    .roll-dialog>*+*{margin-top:10px}
    .ball-picker,.roll-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .roll-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
    .roll-grid button{font-size:clamp(16px,4vh,24px);min-height:clamp(39px,9vh,62px)}
    .roll-grid button[aria-pressed=true],.ball-picker button[aria-pressed=true]{border-color:#5ef2e0;background:#204b4d}
    .ball-picker .red[aria-pressed=true],.roll-grid.red button[aria-pressed=true]{border-color:#ff7894;background:#512138}
    [hidden]{display:none!important}
    @media(max-width:470px){.player .row{column-gap:3px;font-size:11px}.player .soft{font-size:10px}}
  `,
  js: '(' + (function roulette() {
    'use strict';
    // The bundled offline copy also protects its controls before the first OTA download.
    for (const type of ['contextmenu','selectstart','copy','cut']) {
      document.addEventListener(type,event => event.preventDefault(),true);
    }
    const unit = 500;
    const buy = 40;
    const denominations = [1, 2, 4];
    const colors = ['#5ef2e0', '#ff8d64', '#a7ed73', '#e6a6ff', '#ffd76e', '#90b8ff'];
    const money = count => String(count * unit);
    const root = document.createElement('main');
    document.body.append(root);
    const arcade = typeof createDuoArcade === 'function' ? createDuoArcade('roulette') : null;
    let state = Cartridge.state || { phase: 'setup', count: 2, limit: 16, balls: 1 };
    let rollSlot = state.roll?.[0] && state.balls === 2 && !state.roll[1] ? 1 : 0;
    let settlement = null, audio;
    const drags = new Map();
    const save = () => Cartridge.save(state);
    const q = selector => root.querySelector(selector);
    const qa = selector => Array.from(root.querySelectorAll(selector));
    const label = player => '闲家 ' + (player + 1);

    function unlockSound() {
      if (state.muted) return;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ??= new Audio();
        if (audio.state !== 'running') audio.resume().catch(() => {});
      } catch { /* Gameplay still works when playback is unavailable. */ }
    }

    const tunes = {
      chip: [740, 1047], lock: [392, 523], number: [660], win: [523, 659, 784, 1047],
      loss: [392, 294, 196], even: [440, 440], done: [523, 784],
    };
    function playSound(kind) {
      if (state.muted || audio?.state !== 'running') return;
      const start = audio.currentTime + .008;
      const quick = kind === 'chip' || kind === 'number';
      tunes[kind].forEach((frequency, index) => {
        const time = start + index * (quick ? .045 : .092);
        const note = audio.createOscillator(), envelope = audio.createGain();
        note.type = quick ? 'triangle' : 'square';
        note.frequency.value = frequency;
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(quick ? .075 : .035, time + .008);
        envelope.gain.exponentialRampToValueAtTime(.0001, time + (quick ? .07 : .12));
        note.connect(envelope).connect(audio.destination);
        note.start(time);
        note.stop(time + (quick ? .074 : .124));
      });
    }
    const button = (action, name, css = '') =>
      '<button type="button" class="' + css + '" data-action="' + action + '">' + name + '</button>';
    const options = (values, current, format = String) => values.map(value =>
      '<option value="' + value + '"' + (current === value ? ' selected' : '') + '>' + format(value) + '</option>').join('');
    const range = count => Array.from({ length: count }, (_, i) => i + 1);
    const gameSize = () => Array.from({ length: state.limit }, (_, i) => ['n' + (i + 1), i + 1]);
    function sides() {
      return state.balls === 1 ? [
        ['odd', '单'], ['even', '双'], ['high', '大'], ['low', '小'],
      ] : [
        ['odd', '双单'], ['even', '双双'], ['parity', '一单一双'],
        ['high', '双大'], ['low', '双小'], ['size', '一大一小'],
      ];
    }

    function winners(values) {
      const odd = values.filter(value => value % 2 === 1).length;
      const high = values.filter(value => value > state.limit / 2).length;
      const sameOdds = values.length === 2 ? 3 : 1;
      return {
        ['n' + values[0]]: state.limit - 1,
        [odd === 0 ? 'even' : odd === values.length ? 'odd' : 'parity']: odd === 1 && values.length === 2 ? 1 : sameOdds,
        [high === 0 ? 'low' : high === values.length ? 'high' : 'size']: high === 1 && values.length === 2 ? 1 : sameOdds,
      };
    }

    function drawSetup() {
      root.innerHTML = '<section class="setup box"><h1>实体轮盘</h1>' +
        '<label>闲家人数 <select data-setting="count">' + options(range(6), state.count) + '</select></label>' +
        '<label>轮盘数字 <select data-setting="limit">' + options([12, 16], state.limit, n => '1–' + n) + '</select></label>' +
        '<label>轮盘球数 <select data-setting="balls">' + options([1, 2], state.balls, n => n === 1 ? '单球' : '双球') + '</select></label>' +
        '<p class="soft">由庄家手动录入实体轮盘结果。每次买入 20,000 筹码。</p>' +
        button('sound', state.muted ? '音效：关' : '音效：开') +
        button('new', '开桌', 'primary') + '</section>';
    }

    function cell([id, name]) {
      return '<div class="cell" data-bet="' + id + '"><b>' + name + '</b><div class="stack"></div></div>';
    }

    function drawTable() {
      const players = state.players.map((player, index) =>
        '<section class="box player" data-player="' + index + '" style="--player:' + colors[index] + '">' +
        '<div class="row spread"><strong>' + label(index) + '</strong><span data-balance></span></div>' +
        '<div class="denoms">' + denominations.map(amount =>
          '<button type="button" data-unit="' + amount + '">' + money(amount) + '</button>').join('') + '</div>' +
        '<div class="row spread"><span class="soft" data-buy-history></span>' + button('rebuy', '买入') + '</div></section>');
      const seats = (list, side) => '<section class="players" data-side="' + side +
        '" style="--columns:' + list.length + '">' + list.join('') + '</section>';
      const upper = state.count > 1 ? Math.ceil(state.count / 2) : 0;
      root.className = upper ? 'game-table shared' : 'game-table';
      root.innerHTML = (upper ? seats(players.slice(0, upper), 'upper') : '') +
        '<div class="dealer-table"><section class="box"><div class="row spread"><h1 data-round></h1><span class="bank" data-bank>◆ 庄家</span></div>' +
        '<div class="row spread"><span class="soft">数字 ' + (state.limit - 1) + ':1 · ' +
        (state.balls === 1 ? '单双／大小 1:1' : '同类 3:1 · 混合 1:1 · 红球结算数字') + '</span>' +
        '<div class="row">' + button('sound', state.muted ? '音效：关' : '音效：开') +
        button('start', '开始', 'primary') + button('end', '结束', 'warn') + '</div></div>' +
        '<p class="soft" data-notice aria-live="polite"></p></section>' +
        '<section class="box table" aria-label="下注桌面"><div class="numbers" style="--number-cols:' +
        state.limit / 2 + '">' + gameSize().map(cell).join('') +
        '</div><div class="lanes" style="--lanes:' + sides().length + '">' + sides().map(cell).join('') + '</div></section></div>' +
        seats(players.slice(upper), 'lower') +
        '<dialog class="roll-dialog" aria-labelledby="roll-title" data-entry></dialog>';
      q('[data-entry]').addEventListener('cancel', event => event.preventDefault());
      updateRound();
      updateBets();
    }

    function updateRound() {
      q('[data-round]').textContent = '第 ' + state.round + ' 轮 · ' + (state.phase === 'result' ? '已封盘' : '下注中');
      q('[data-action=start]').hidden = state.phase !== 'bets';
      updateEntry();
      q('[data-notice]').textContent = state.phase === 'result' ? '录入轮盘实际开出的数字。' :
        state.last ? '上一轮 ' + state.last.values.join(' / ') + ' · ' +
          state.last.changes.map((delta, i) => label(i) + ' ' + (delta > 0 ? '+' : '') + money(delta)).join('　') :
          '从自己的筹码区按住面额，拖到桌面下注。支持多人同时拖动。';
    }

    function updateEntry() {
      const dialog = q('[data-entry]');
      if (state.phase !== 'result') {
        if (dialog.open) dialog.close();
        arcade?.mount(q('[data-action=sound]').parentElement);
        return;
      }
      const focus = dialog.contains(document.activeElement) ? document.activeElement.dataset : null;
      dialog.innerHTML = '<h1 id="roll-title">庄家录入 · 第 ' + state.round + ' 轮</h1>' +
        (state.balls === 2 ? '<div class="ball-picker">' + ['红球', '普通球'].map((name, index) =>
          '<button type="button" class="' + (index === 0 ? 'red' : '') + '" data-ball="' + index +
          '" aria-pressed="' + (index === rollSlot) + '">' + name + ' · ' + (state.roll[index] || '待填') + '</button>'
        ).join('') + '</div>' : '<p>开出数字 · ' + (state.roll[0] || '待填') + '</p>') +
        '<div class="roll-grid' + (state.balls === 2 && rollSlot === 0 ? ' red' : '') + '">' +
        range(state.limit).map(n => '<button type="button" data-number="' + n +
          '" aria-pressed="' + (state.roll[rollSlot] === n) + '">' + n + '</button>').join('') + '</div>' +
        '<div class="row spread">' + button('back-bets', '返回下注') + button('settle', '确认结算', 'primary') + '</div>';
      q('[data-action=settle]').disabled = state.roll.filter(Boolean).length !== state.balls;
      arcade?.mount(dialog.querySelector('.row'));
      if (!dialog.open) {
        dialog.showModal();
        arcade?.flash(dialog.querySelector('h1'),'enter');
      }
      else if (focus?.ball !== undefined) q('[data-ball="' + focus.ball + '"]').focus();
      else if (focus?.number) q('[data-number="' + focus.number + '"]').focus();
    }

    function updateBets() {
      qa('[data-player]').forEach((element, index) => {
        const player = (settlement?.players || state.players)[index];
        const staked = total(player);
        element.querySelector('[data-balance]').textContent = money(player.balance);
        element.querySelector('[data-buy-history]').textContent = '买入 ' + player.buys + ' 次 · 已押 ' + money(staked);
        element.querySelector('[data-action=rebuy]').hidden = !!settlement || player.balance !== 0 || staked !== 0 || state.phase !== 'bets';
        element.querySelectorAll('[data-unit]').forEach(chip => {
          chip.disabled = !!settlement || state.phase !== 'bets' || player.balance < Number(chip.dataset.unit);
          chip.setAttribute('aria-pressed', String(player.selected === Number(chip.dataset.unit)));
        });
      });
      qa('[data-bet]').forEach(element => {
        element.classList.toggle('hit', state.phase === 'bets' && !!state.last?.hits.includes(element.dataset.bet));
        element.querySelector('.stack').innerHTML = (settlement?.players || state.players).map((player, index) => {
          const count = player.bets[element.dataset.bet];
          return count ? '<span class="pile" style="--player:' + colors[index] + '" aria-label="' +
            label(index) + ' ' + money(count) + '">' + '<i class="chip"></i>'.repeat(Math.min(count, 4)) +
            (count > 4 ? '×' + count + ' · ' : ' ') + money(count) + '</span>' : '';
        }).join('');
      });
      const start = q('[data-action=start]');
      start.disabled = !!settlement || !state.players.some(total);
      q('[data-action=end]').disabled = !!settlement;
    }

    function drawReport() {
      root.innerHTML = '<section class="box setup"><h1>输赢结算</h1><p class="soft">已结算 ' +
        (state.round - 1) + ' 轮 · 净输赢为余额减累计买入</p>' +
        state.players.map((player, index) => {
          const delta = player.balance - buy * player.buys;
          return '<div class="report-row"><div><strong style="color:' + colors[index] + '">' + label(index) +
            '</strong><br><span class="soft">买入 ' + player.buys + ' 次 · ' + money(buy * player.buys) +
            '　余额 ' + money(player.balance) + '</span></div><strong>' +
            (delta > 0 ? '+' : '') + money(delta) + '</strong></div>';
        }).join('') + button('reset', '新一桌', 'primary') + '</section>';
    }

    function draw() {
      root.className = '';
      if (state.phase === 'setup') drawSetup();
      else if (state.phase === 'finished') drawReport();
      else drawTable();
      if (state.phase === 'setup' || state.phase === 'finished') {
        arcade?.mount(q('section'));
        arcade?.flash(q('h1'),'enter');
      }
    }

    function total(player) {
      return Object.values(player.bets).reduce((sum, amount) => sum + amount, 0);
    }

    function applyBet(id, playerNumber, amount) {
      const player = state.players[playerNumber];
      if (settlement || state.phase !== 'bets' || player.balance < amount) return;
      player.bets[id] = (player.bets[id] || 0) + amount;
      player.balance -= amount;
      save();
      updateBets();
      playSound('chip');
      arcade?.flash(q('[data-bet="' + id + '"]'),'move');
    }

    function token(player, text) {
      const ghost = document.createElement('span');
      ghost.className = 'fly';
      ghost.style.setProperty('--player', colors[player]);
      ghost.textContent = text;
      ghost.setAttribute('aria-hidden', 'true');
      document.body.append(ghost);
      return ghost;
    }

    function dropTarget(event) {
      return document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-bet]');
    }

    function highlight() {
      qa('.cell.over').forEach(cell => cell.classList.remove('over'));
      drags.forEach(drag => drag.cell?.classList.add('over'));
    }

    function moveDrag(event, drag) {
      drag.ghost.style.left = event.clientX + 'px';
      drag.ghost.style.top = event.clientY + 'px';
      drag.cell = dropTarget(event);
      highlight();
    }

    function stopDrag(pointer) {
      const drag = drags.get(pointer);
      if (!drag) return;
      drags.delete(pointer);
      drag.ghost.remove();
      highlight();
    }

    root.addEventListener('pointerdown', event => {
      unlockSound();
      const chip = event.target.closest('[data-unit]');
      if (!chip || chip.disabled || state.phase !== 'bets' || event.button !== 0) return;
      const index = Number(chip.closest('[data-player]').dataset.player);
      const amount = Number(chip.dataset.unit);
      state.players[index].selected = amount;
      save();
      updateBets();
      chip.setPointerCapture(event.pointerId);
      const drag = { index, amount, ghost: token(index, money(amount)), cell: null };
      drags.set(event.pointerId, drag);
      moveDrag(event, drag);
    });
    root.addEventListener('pointermove', event => {
      const drag = drags.get(event.pointerId);
      if (drag) moveDrag(event, drag);
    });
    root.addEventListener('pointerup', event => {
      const drag = drags.get(event.pointerId);
      if (!drag) return;
      const cell = dropTarget(event);
      stopDrag(event.pointerId);
      if (cell) applyBet(cell.dataset.bet, drag.index, drag.amount);
    });
    for (const name of ['pointercancel', 'lostpointercapture']) {
      root.addEventListener(name, event => stopDrag(event.pointerId));
    }

    function animateTransfer({ index, id, won, amount, delay }) {
      const center = selector => {
        const rect = q(selector).getBoundingClientRect();
        return [rect.left + rect.width / 2, rect.top + rect.height / 2];
      };
      const [x, y] = center('[data-bet="' + id + '"]');
      const [tx, ty] = center(won ? '[data-player="' + index + '"]' : '[data-bank]');
      const chip = token(index, (won ? '+' : '−') + money(amount));
      chip.style.left = x + 'px';
      chip.style.top = y + 'px';
      const animation = chip.animate([
        { transform: 'translate(-50%,-50%)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (tx - x) + 'px),calc(-50% + ' + (ty - y) + 'px))', opacity: 0.25 },
      ], { duration: 880, delay, easing: 'ease-in-out', fill: 'both' });
      return animation.finished.catch(() => {}).finally(() => chip.remove());
    }

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    async function playSettlement(round, groups) {
      const softMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      updateEntry();
      updateBets();
      q('[data-action=start]').hidden = true;
      q('[data-round]').textContent = '第 ' + round + ' 轮 · 结算中';
      const notice = q('[data-notice]');
      notice.setAttribute('data-settle-status', '');
      const players = qa('[data-player]');
      for (const [index, transfers] of groups.entries()) {
        const delta = state.last.changes[index];
        const player = players[index];
        const result = !transfers.length ? '未下注' : delta > 0 ? '赢 +' + money(delta) :
          delta < 0 ? '输 ' + money(-delta) : '打平';
        player.classList.add('settling');
        notice.classList.toggle('settle-won', delta > 0);
        notice.classList.toggle('settle-loss', delta < 0);
        notice.textContent = label(index) + ' · ' + result;
        if (delta) arcade?.flash(player,delta>0?'good':'bad');
        if (transfers.length) playSound(delta > 0 ? 'win' : delta < 0 ? 'loss' : 'even');
        if (!softMotion && transfers.length) {
          await Promise.all(transfers.map(animateTransfer));
          await wait(320);
        } else await wait(transfers.length ? 520 : 250);
        settlement.players[index] = state.players[index];
        updateBets();
        player.classList.remove('settling');
      }
      notice.classList.remove('settle-won', 'settle-loss');
      notice.removeAttribute('data-settle-status');
      playSound('done');
    }

    async function settle() {
      if (state.phase !== 'result' || state.roll.filter(Boolean).length !== state.balls) return;
      const round = state.round;
      const hits = winners(state.roll);
      settlement = { players: state.players.map(player => ({ ...player, bets: { ...player.bets } })) };
      const groups = state.players.map(() => []);
      const changes = state.players.map((player, index) => {
        let delta = -total(player);
        const transfers = groups[index];
        Object.entries(player.bets).forEach(([id, amount]) => {
          const won = Object.hasOwn(hits, id);
          const paid = won ? amount * (hits[id] + 1) : 0;
          player.balance += paid;
          delta += paid;
          transfers.push({ index, id, won, amount: won ? paid : amount, delay: Math.min(transfers.length, 5) * 65 });
        });
        player.bets = {};
        return delta;
      });
      state.last = { values: state.roll, hits: Object.keys(hits), changes };
      state.phase = 'bets';
      state.round++;
      save();
      // Commit the ledger before animations so leaving the cartridge cannot replay a payout.
      try {
        await playSettlement(round, groups);
      } finally {
        settlement = null;
        updateRound();
        updateBets();
      }
    }

    root.addEventListener('change', event => {
      const { setting } = event.target.dataset;
      if (!setting || state.phase !== 'setup') return;
      state[setting] = Number(event.target.value);
      save();
    });
    root.addEventListener('click', event => {
      const control = event.target.closest('button');
      if (!control) return;
      const { action, ball, number } = control.dataset;
      unlockSound();
      if (state.phase === 'result' && ball !== undefined) {
        rollSlot = Number(ball);
        updateEntry();
        return;
      }
      if (state.phase === 'result' && number) {
        state.roll[rollSlot] = Number(number);
        if (state.balls === 2 && !state.roll[1]) rollSlot = 1;
        save();
        updateEntry();
        playSound('number');
        return;
      }
      if (action === 'sound') {
        state.muted = !state.muted;
        control.textContent = state.muted ? '音效：关' : '音效：开';
        if (!state.muted) unlockSound();
        save();
        return;
      }
      if (settlement) return;
      if (action === 'settle') { settle(); return; }
      if (action === 'new' && state.phase === 'setup') {
        state.players = range(state.count).map(() => ({ balance: buy, buys: 1, bets: {}, selected: 1 }));
        state.phase = 'bets';
        state.round = 1;
      } else if (action === 'start' && state.phase === 'bets' && state.players.some(total)) {
        drags.forEach((_, pointer) => stopDrag(pointer));
        state.phase = 'result';
        rollSlot = 0;
        state.roll = Array(state.balls).fill(0);
        save();
        updateRound();
        updateBets();
        playSound('lock');
        return;
      } else if (action === 'back-bets' && state.phase === 'result') {
        state.phase = 'bets';
        save();
        updateRound();
        updateBets();
        return;
      } else if (action === 'rebuy' && state.phase === 'bets') {
        const player = state.players[Number(control.closest('[data-player]').dataset.player)];
        if (player.balance || total(player)) return;
        player.balance = buy;
        player.buys++;
        save();
        updateBets();
        return;
      } else if ((action === 'end' || action === 'confirm-end') && ['bets', 'result'].includes(state.phase)) {
        if (action === 'end' && state.players.some(total)) {
          q('[data-notice]').textContent = '本轮尚未结算。结束会退回本轮所有下注。';
          q('[data-notice]').append(document.createTextNode(' '));
          q('[data-notice]').insertAdjacentHTML('beforeend', button('confirm-end', '退回并结束', 'warn'));
          return;
        }
        drags.forEach((_, pointer) => stopDrag(pointer));
        state.players.forEach(player => { player.balance += total(player); player.bets = {}; });
        state.phase = 'finished';
      } else if (action === 'reset' && state.phase === 'finished') {
        state = { phase: 'setup', count: state.count, limit: state.limit, balls: state.balls, muted: state.muted };
      } else return;
      save();
      draw();
    });
    draw();
  }).toString() + ')();',
};
