(() => {
  'use strict';
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const suits = [
    {mark:'♠',name:'黑桃',color:'black'}, {mark:'♣',name:'梅花',color:'black'},
    {mark:'♥',name:'红桃',color:'red'}, {mark:'♦',name:'方块',color:'red'},
  ];
  const colors = ['#69f0ce','#ffcb72','#ff86a6','#a7a0ff','#9ce479','#76bfff'];
  const levels = {13:'标准',26:'进阶'};
  const root = document.createElement('main');
  document.body.append(root);
  const arcade = createDuoArcade('draw');
  const labels = i => '玩家 ' + (i + 1);
  let state = Cartridge.state || {players:2,pairs:13,round:null};
  let timer;
  const find = selector => root.querySelector(selector);
  const save = () => Cartridge.save(state);

  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i],copy[j]] = [copy[j],copy[i]];
    }
    return copy;
  }

  function start() {
    const deck = ranks.flatMap((_,rank) => suits.slice(0,state.pairs===13?2:4).map((_,suit) => ({rank,suit})));
    state.round = {
      cards:shuffled(deck), owner:Array(deck.length).fill(null),
      scores:Array(state.players).fill(0), turn:0, open:[], deadline:0, message:'',
    };
    save();
    renderGame();
  }

  function showSetup() {
    root.innerHTML = '<section class="lobby"><header><span class="suit" aria-hidden="true">♠</span><div><h1>记忆翻牌</h1><p>同屏轮流，找出最多对子。</p></div></header>' +
      '<div class="settings"><label>玩家人数<select data-setting="players">' +
      [2,3,4,5,6].map(n => '<option value="'+n+'"'+(n===state.players?' selected':'')+'>'+n+' 人</option>').join('') +
      '</select></label><label>难度<select data-setting="pairs">' +
      [13,26].map(n => '<option value="'+n+'"'+(n===state.pairs?' selected':'')+'>'+levels[n]+' · '+n+' 对</option>').join('') +
      '</select></label></div><p class="rules">点数和颜色都相同才算一对。配对得 1 分并继续翻牌，配不成就换下一位。</p>' +
      '<button class="primary" type="button" data-act="start">洗牌开局</button></section>';
    arcade.mount(find('.lobby header'));
  }

  function renderGame() {
    const r = state.round;
    root.innerHTML = '<header class="game-head"><strong>记忆翻牌</strong><div class="tools"><button type="button" data-act="lobby">回到设置</button></div></header>' +
      '<div class="scoreboard" aria-label="计分板"></div><div class="round-line"><strong class="turn"></strong><span class="left"></span></div>' +
      '<div class="board" data-pairs="'+state.pairs+'" aria-label="记忆卡牌">' +
      r.cards.map(({rank,suit},i) => '<button type="button" class="tile" data-card="'+i+'"><span class="layers" aria-hidden="true">' +
      '<span class="back">✧</span><span class="face '+suits[suit].color+'"><b>'+ranks[rank]+'</b><span>'+suits[suit].mark+'</span></span></span></button>').join('') +
      '</div><p class="message" role="status" aria-live="polite"></p><div class="results" hidden></div>';
    arcade.mount(find('.tools'));
    if (r.deadline && r.deadline <= Date.now()) passTurn();
    else update();
    if (r.deadline) schedule();
  }

  function update() {
    const r = state.round;
    const matched = r.scores.reduce((a,b) => a+b,0);
    const finished = matched === state.pairs;
    find('.scoreboard').innerHTML = r.scores.map((score,i) =>
      '<div class="score'+(!finished && i===r.turn?' current':'')+'" style="--player:'+colors[i]+'">'+
      '<span>'+labels(i)+'</span><b>'+score+' 对</b></div>').join('');
    find('.turn').textContent = finished ? '本局结束' : '轮到 '+labels(r.turn);
    find('.turn').style.color = finished ? '' : colors[r.turn];
    find('.left').textContent = '剩余 '+(state.pairs-matched)+' 对';
    find('.message').textContent = r.message || '翻开两张牌，找出同点数、同颜色的对子。';
    for (const [i,tile] of [...root.querySelectorAll('[data-card]')].entries()) {
      const owner = r.owner[i], open = r.open.includes(i), revealed = open || owner !== null;
      tile.classList.toggle('revealed',revealed);
      tile.classList.toggle('matched',owner !== null);
      if (owner !== null) tile.style.setProperty('--owner',colors[owner]);
      const {rank,suit} = r.cards[i];
      tile.setAttribute('aria-label','第 '+(i+1)+' 张'+(revealed?'，'+suits[suit].name+ranks[rank]+(owner!==null?'，'+labels(owner)+'已配对':''):'，盖着'));
      tile.setAttribute('aria-disabled',String(revealed || !!r.deadline || finished));
    }
    if (finished) showResult();
  }

  function showResult() {
    const scores = state.round.scores;
    const max = Math.max(...scores);
    const leaders = scores.flatMap((score,i) => score===max?[labels(i)]:[]);
    const result = find('.results');
    result.hidden = false;
    result.innerHTML = '<strong>'+leaders.join('、')+(leaders.length>1?' 并列第一':' 获胜')+' · '+max+' 对</strong>' +
      '<button type="button" class="primary" data-act="start">再来一局</button>';
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(passTurn,Math.max(0,state.round.deadline-Date.now()));
  }

  function passTurn() {
    const r = state.round;
    if (!r?.deadline) return;
    r.open = [];
    r.deadline = 0;
    r.turn = (r.turn+1)%state.players;
    r.message = '配对未成功，换 '+labels(r.turn)+'。';
    save();
    update();
  }

  function flip(index) {
    const r = state.round;
    if (r.deadline || r.owner[index]!==null || r.open.includes(index)) return;
    r.open.push(index);
    if (r.open.length===2) {
      const [a,b] = r.open;
      const first = r.cards[a], second = r.cards[b];
      if (first.rank === second.rank && suits[first.suit].color === suits[second.suit].color) {
        r.owner[a]=r.owner[b]=r.turn;
        r.open=[];
        r.scores[r.turn]++;
        const finished=r.scores.reduce((total,score)=>total+score,0)===state.pairs;
        r.message=finished?'所有对子已找到。':labels(r.turn)+' 配对成功，再翻两张。';
        arcade.cue(finished?'good':'next');
      } else {
        r.deadline=Date.now()+950;
        r.message='没有配对，记住牌的位置。';
        schedule();
      }
    } else r.message='再翻一张。';
    save();
    update();
  }

  root.addEventListener('change',event=>{
    const {setting}=event.target.dataset;
    const n=Number(event.target.value);
    if (setting==='players' && n>=2 && n<=6) state.players=n;
    else if(setting==='pairs' && Object.hasOwn(levels,n)) state.pairs=n;
    else return;
    save();
  });
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.act==='start') {start();return;}
    if (button.dataset.act==='lobby') {
      const r=state.round;
      const finished=r.scores.reduce((total,score)=>total+score,0)===state.pairs;
      if (finished || (!r.scores.some(Boolean) && !r.open.length)) leave();
      else {
        find('.results').hidden=false;
        find('.results').innerHTML='<strong>结束这局，回到设置？</strong><button type="button" data-act="cancel">取消</button><button type="button" class="primary" data-act="leave">结束本局</button>';
      }
      return;
    }
    if (button.dataset.act==='cancel') {find('.results').hidden=true;return;}
    if (button.dataset.act==='leave') {leave();return;}
    if (button.dataset.card!==undefined && find('.results').hidden) flip(Number(button.dataset.card));
  });

  function leave() {
    clearTimeout(timer);
    state.round=null;
    save();
    showSetup();
  }

  if (state.round) renderGame();
  else showSetup();
})();
