window.duoDrawAndGuessCartridge = {
  id: 'draw-and-guess',
  title: '你画我猜',
  version: 7,
  coverCamera: true,
  css: `
    *{box-sizing:border-box}
    html{color-scheme:dark}
    body{margin:0;background:#100d20;color:#f4eddb;font:14px ui-monospace,monospace}
    button{font:inherit;color:inherit;background:#28213f;border:2px solid #605285;border-radius:0;
      cursor:pointer;min-height:42px;padding:4px 10px}
    button:focus-visible{outline:2px solid #5ef2e0;outline-offset:2px}
    button[aria-pressed=true]{border-color:#5ef2e0;background:#244b4a}
    button:disabled{opacity:.45;cursor:default}
    h1,p{margin:0}
    h1{font-size:clamp(24px,5vw,37px);color:#5ef2e0}
    main{min-height:100dvh;padding:5px;display:grid}
    .intro{align-self:center;justify-self:center;width:min(100%,490px);display:grid;gap:14px;
      padding:clamp(14px,4vw,28px);border:3px solid #635293;background:#201833;box-shadow:4px 4px #0a0716}
    .intro p{line-height:1.65}
    .record{color:#ffd76c}
    .record-form{display:grid;gap:8px}
    .record-form input{width:100%;min-height:42px;padding:6px 8px;background:#131022;color:#fff4d6;border:2px solid #695a91;font:inherit}
    .sub{color:#c2b3dd}
    .primary{border-color:#68e9d8;background:#234847;color:#caffe9}
    .round{display:grid;grid-template-rows:auto minmax(180px,1fr) auto auto;gap:5px}
    .status{background:#211931;border:2px solid #514368;padding:5px 8px;display:grid;gap:4px}
    .line,.actions{display:flex;align-items:center;justify-content:space-between;gap:6px}
    .time{font-size:23px;color:#5ef2e0;font-variant-numeric:tabular-nums;line-height:1.1}
    .time.urgent{color:#ff7894}
    .bar{height:4px;background:#110d21}
    .bar i{height:100%;display:block;background:#5ef2e0;transform-origin:left}
    .hint{font-size:12px;line-height:1.35;color:#ffd76c}
    .artist-word{color:#ffd76c;font-weight:bold;overflow-wrap:anywhere}
    .board{border:3px solid #534676;position:relative;min-height:0;background:#fff4d6;
      box-shadow:inset 0 0 0 1px #deb98c}
    canvas{display:block;width:100%;height:100%;position:absolute;inset:0;touch-action:none;cursor:crosshair}
    .tools{display:flex;flex-wrap:wrap;gap:5px;justify-content:space-between;align-items:center}
    .set{display:flex;gap:3px;align-items:center}
    .tools button{padding:3px 6px;min-width:32px;min-height:38px}
    .color i{display:block;width:17px;height:17px;background:var(--swatch);border:1px solid #f4eddb55}
    .width i{display:block;width:20px;height:var(--preview);background:#f4eddb}
    .actions button{flex:1;font-weight:bold}
    .word{width:min(500px,92%);max-width:none;max-height:90%;background:#211831;color:inherit;
      padding:clamp(14px,4vw,24px);border:3px solid #5ef2e0;box-shadow:5px 5px #090715}
    .word::backdrop{background:#090617eb}
    .word>*+*{margin-top:12px}
    .answer{font-size:clamp(26px,7vw,46px);color:#ffda73;font-weight:bold}
    .word button{width:100%}
    .word .actions button{width:auto}
    [hidden]{display:none!important}
    @media(max-height:460px){button{min-height:36px}.tools button{min-height:30px}.round{grid-template-rows:auto minmax(140px,1fr) auto auto}}
  `,
  js: '(' + (function drawAndGuess() {
    'use strict';
    const categories = [
      ['成语 · 动物', '画蛇添足 亡羊补牢 守株待兔 狐假虎威 狗急跳墙 指鹿为马 井底之蛙 对牛弹琴 闻鸡起舞 鸡飞狗跳 狼吞虎咽 马到成功 盲人摸象 打草惊蛇 兔死狐悲 画龙点睛 飞蛾扑火 羊入虎口 如鱼得水 虎头蛇尾 螳臂当车 狗尾续貂 如虎添翼 鹤立鸡群 狼狈为奸 蛛丝马迹 鸡犬升天 龙飞凤舞 马不停蹄 走马观花 鸦雀无声 猫哭老鼠 鼠目寸光 金蝉脱壳 放虎归山'],
      ['成语 · 典故', '掩耳盗铃 刻舟求剑 拔苗助长 叶公好龙 望梅止渴 杯弓蛇影 精卫填海 愚公移山 夸父追日 女娲补天 后羿射日 火眼金睛 水中捞月 铁杵磨针 三顾茅庐 草船借箭 四面楚歌 破釜沉舟 卧薪尝胆 负荆请罪 闻风丧胆 自相矛盾 滥竽充数 纸上谈兵 入木三分 画饼充饥 釜底抽薪 班门弄斧 完璧归赵 东施效颦'],
      ['成语 · 动作或画面', '手舞足蹈 落井下石 拖泥带水 张牙舞爪 七手八脚 挤眉弄眼 摇头晃脑 眉开眼笑 捧腹大笑 泪流满面 抓耳挠腮 抱头鼠窜 大摇大摆 捶胸顿足 目瞪口呆 手忙脚乱 人仰马翻 五体投地 伸手不见五指 一手遮天 两袖清风 目不转睛 垂头丧气 大眼瞪小眼 雪中送炭 锦上添花 火烧眉毛 大海捞针 海底捞月 一箭双雕 一叶障目 百步穿杨 半途而废 隔岸观火 拔刀相助 井井有条 摸石头过河 开门见山 瓜田李下 敲山震虎 冰天雪地 风和日丽 电闪雷鸣 海阔天空 天女散花 枪林弹雨 漫山遍野 高山流水 山清水秀 风吹草动'],
      ['电影 · 华语', '功夫 少林足球 大话西游 喜剧之王 食神 九品芝麻官 唐伯虎点秋香 东成西就 倩女幽魂 霸王别姬 花样年华 重庆森林 甜蜜蜜 一代宗师 无间道 英雄 十面埋伏 卧虎藏龙 让子弹飞 疯狂的石头 疯狂的赛车 我和我的祖国 中国机长 流浪地球 我不是药神 你好，李焕英 夏洛特烦恼 西虹市首富 唐人街探案 红海行动 长津湖 我的少女时代 那些年，我们一起追的女孩 阳光灿烂的日子 一出好戏 飞驰人生 满江红 孤注一掷 热辣滚烫 年会不能停！'],
      ['电影 · 海外', '泰坦尼克号 阿甘正传 肖申克的救赎 教父 罗马假日 乱世佳人 楚门的世界 美丽人生 这个杀手不太冷 盗梦空间 星际穿越 蝙蝠侠 阿凡达 终结者 侏罗纪公园 加勒比海盗 哈利·波特与魔法石 指环王 黑客帝国 蜘蛛侠 钢铁侠 复仇者联盟 速度与激情 变形金刚 碟中谍 上帝也疯狂 小鬼当家 玩命快递 末路狂花 独立日 绿皮书 贫民窟的百万富翁 当幸福来敲门 海上钢琴师 音乐之声 闻香识女人 剪刀手爱德华 死亡诗社 少年派的奇幻漂流 月球旅行记 金刚 大白鲨 星球大战 怪兽电力公司'],
      ['动画电影', '狮子王 冰雪奇缘 疯狂动物城 玩具总动员 海底总动员 飞屋环游记 寻梦环游记 头脑特工队 超能陆战队 超人总动员 机器人总动员 汽车总动员 美食总动员 功夫熊猫 驯龙高手 神偷奶爸 小黄人大眼萌 怪物史瑞克 穿靴子的猫 马达加斯加 冰川时代 千与千寻 龙猫 天空之城 魔女宅急便 幽灵公主 哈尔的移动城堡 崖上的波妞 你的名字 铃芽之旅 大闹天宫 哪吒闹海 哪吒之魔童降世 大鱼海棠 白蛇：缘起 宝莲灯 长安三万里'],
      ['电视剧或动画剧集', '甄嬛传 还珠格格 武林外传 家有儿女 士兵突击 亮剑 琅琊榜 知否知否应是绿肥红瘦 狂飙 漫长的季节 繁花 山海情 父母爱情 小欢喜 大宅门 新白娘子传奇 四驱兄弟 灌篮高手 名侦探柯南 铁臂阿童木 哆啦A梦 猫和老鼠 海绵宝宝 蜡笔小新 樱桃小丸子 美少女战士 黑猫警长 葫芦兄弟 舒克和贝塔 喜羊羊与灰太狼 熊出没 迪迦奥特曼 奥特曼 七龙珠'],
      ['书名 · 中国经典', '西游记 三国演义 水浒传 红楼梦 聊斋志异 封神演义 山海经 论语 孙子兵法 史记 徐霞客游记 镜花缘 儒林外史 骆驼祥子 茶馆 朝花夕拾 呐喊 边城 围城 活着 平凡的世界 白鹿原 许三观卖血记 额尔古纳河右岸 人生 三体 球状闪电 北京折叠 城南旧事 草房子 青铜葵花 狼图腾'],
      ['书名 · 世界名著或童话', '小王子 鲁滨逊漂流记 格列佛游记 老人与海 海底两万里 八十天环游地球 地心游记 神秘岛 金银岛 爱丽丝梦游仙境 绿野仙踪 木偶奇遇记 安徒生童话 格林童话 一千零一夜 丑小鸭 卖火柴的小女孩 皇帝的新装 白雪公主 灰姑娘 小红帽 睡美人 拇指姑娘 查理和巧克力工厂 夏洛的网 彼得潘 柳林风声 汤姆·索亚历险记 阿凡提的故事 福尔摩斯探案集 傲慢与偏见 简爱 呼啸山庄 悲惨世界 巴黎圣母院 三个火枪手 基督山伯爵 堂吉诃德 伊索寓言 飘'],
      ['角色 · 神话、影视或动画', '孙悟空 猪八戒 沙和尚 唐僧 白骨精 牛魔王 铁扇公主 如来佛祖 玉皇大帝 二郎神 哮天犬 哪吒 申公豹 姜子牙 红孩儿 嫦娥 女娲 玉兔 白娘子 许仙 小青 葫芦娃 米老鼠 唐老鸭 皮卡丘 马里奥 哆啦美 大雄 柯南 樱木花道 流川枫 海绵宝宝 派大星 加菲猫 史努比 艾莎 安娜 胡迪 巴斯光年 哈利波特 赫敏 蜘蛛侠 钢铁侠 美国队长 绿巨人 超人 蝙蝠侠 芭比 功夫熊猫阿宝'],
      ['历史人物', '秦始皇 汉武帝 张骞 曹操 刘备 关羽 张飞 赵云 诸葛亮 周瑜 花木兰 武则天 李白 杜甫 苏轼 岳飞 包拯 李时珍 郑和 徐霞客'],
      ['生活物件', '雨伞 手电筒 放大镜 望远镜 闹钟 电风扇 吹风机 洗衣机 吸尘器 电饭煲 微波炉 扫地机器人 榨汁机 订书机 回形针 笔记本 台灯 电热水壶 热水袋 暖宝宝 计算器 老花镜 墨镜 耳机 麦克风 照相机 投影仪 电话亭 音响 键盘 电脑鼠标 筷子 擀面杖 平底锅 高压锅 打蛋器 午餐盒 温度计 打气筒 照相胶卷 卷尺 缝纫机 骰子 扑克牌 风车 日历 邮筒 邮票 信封 肥皂泡 牙刷 浴缸 鞋带 蝴蝶结 玻璃弹珠 万花筒 不倒翁 跳跳球 乐高积木 魔方 飞行棋 五子棋 沙漏 保龄球'],
      ['动物', '大熊猫 金丝猴 树懒 变色龙 北极熊 企鹅 猫头鹰 小刺猬 考拉 河马 犀牛 长颈鹿 袋鼠 孔雀 长臂猿 海马 海星 海豚 鲸鱼 海豹 章鱼 水母 帝王蟹 鲨鱼 电鳗 龙虾 寄居蟹 乌龟 鸵鸟 鹦鹉 天鹅 啄木鸟 蝴蝶 蜜蜂 蜻蜓 萤火虫 蚕宝宝'],
      ['美食或饮品', '糖葫芦 珍珠奶茶 火锅 饺子 小笼包 臭豆腐 螺蛳粉 羊肉串 烤鸭 蛋炒饭 煎饼果子 茶叶蛋 荷包蛋 牛肉面 肉夹馍 青团 粽子 月饼 汤圆 油条 爆米花 蛋挞 马卡龙 草莓蛋糕 薯条 汉堡 热狗 披萨 章鱼小丸子 寿司 蛋包饭 甜甜圈 冰淇淋 柠檬水 蛋糕卷 红糖糍粑 桂花糕 叉烧包'],
      ['动作或运动', '刷牙 洗头 照镜子 梳辫子 打哈欠 擦玻璃 晾衣服 缝扣子 剪指甲 系鞋带 拖地 揉面团 包饺子 捉迷藏 堆雪人 打雪仗 放风筝 吹泡泡 穿针引线 拔河 踢毽子 跳房子 转呼啦圈 立定跳远 跳绳 举重 滑雪 冲浪 跳水 击剑 击鼓 投篮 灌篮 打乒乓球 游泳 钓鱼 打地鼠 拍全家福 贴春联 扭秧歌 跳广场舞'],
      ['地标、交通或场景', '万里长城 故宫 兵马俑 天坛 东方明珠 上海迪士尼 杭州西湖 乐山大佛 黄鹤楼 三峡大坝 港珠澳大桥 珠穆朗玛峰 埃菲尔铁塔 自由女神像 金字塔 悉尼歌剧院 比萨斜塔 罗马斗兽场 泰姬陵 荷兰风车 热气球 潜水艇 直升机 太空站 降落伞 登月舱 消防车 救护车 挖掘机 洒水车 旋转木马 摩天轮 过山车 海盗船 水帘洞 蘑菇屋'],
    ];
    const questionBank = [];
    const known = new Set();
    for (const [category, labels] of categories) {
      for (const word of labels.split(' ')) {
        if (known.has(word)) continue;
        known.add(word);
        const size = [...word].filter(char => /[\p{L}\p{N}]/u.test(char)).length;
        const hint = category + ' · ' + size + ' 个字';
        questionBank.push([word,hint]);
      }
    }

    const colors = [
      ['墨黑','#1a1726'], ['红色','#db294d'], ['橙色','#e67424'], ['绿色','#17845b'],
      ['蓝色','#2563c8'], ['紫色','#7651ab'], ['棕色','#805242'],
    ];
    const widths = [['细',3], ['中',7], ['粗',14]];
    const root = document.createElement('main');
    document.body.append(root);
    const arcade = typeof createDuoArcade === 'function' ? createDuoArcade('draw') : null;
    const maxSkips = 3;
    let deck, index, solved, skipsLeft, phase, timer, deadline, limit;
    const saved = Cartridge.profile || Cartridge.state;
    let record = saved?.record, muted = saved?.muted === true;
    if (!Number.isSafeInteger(record?.score) || record.score <= 0 || typeof record.name !== 'string') record = null;
    let color = colors[0][1], width = widths[1][1];
    let canvas, drawing, observer, strokes = [];
    const hands = new Map();
    const find = selector => root.querySelector(selector);
    const startButton = label => '<button class="primary" data-action="start">' + label + '</button>';
    let dual = false, coverDirty = true, coverArt = '', coverSeconds = null;
    const hasColorCover = Cartridge.coverImages === true;
    const sample = document.createElement('canvas');
    sample.width = hasColorCover ? 420 : 38;
    sample.height = hasColorCover ? 300 : 28;
    const sampleInk = sample.getContext('2d', { willReadFrequently: !hasColorCover });
    const dots = [[1,8],[2,16],[4,32],[64,128]];
    let audio, master, pencilTexture, pencil, pencilTimer;

    function saveProfile() {
      const profile = {record,muted};
      Cartridge.save(profile);
      if (arcade) arcade.saveProfile(profile);
      else Cartridge.saveProfile?.(profile);
    }

    function prepareSound() {
      if (muted) return;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!audio) {
          audio = new Audio();
          master = audio.createGain();
          master.connect(audio.destination);
        }
        if (audio.state !== 'running' && audio.state !== 'closed') audio.resume().catch(() => {});
      } catch { /* The game also works when audio playback is unavailable. */ }
    }

    function playResult(won) {
      if (!master || muted || audio.state !== 'running') return;
      const start = audio.currentTime + .008;
      const notes = won ? [523.25,659.25,783.99,1046.5] : [392,293.66,196];
      notes.forEach((pitch,index) => {
        const time = start + index * (won ? .074 : .116);
        const tone = audio.createOscillator(), envelope = audio.createGain();
        tone.type = won ? 'square' : 'triangle';
        tone.frequency.value = pitch;
        const length = index === notes.length-1 ? .23 : .12;
        envelope.gain.setValueAtTime(.0001,time);
        envelope.gain.linearRampToValueAtTime(won ? .044 : .085,time+.012);
        envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
        tone.connect(envelope).connect(master);
        tone.start(time);
        tone.stop(time+length+.01);
      });
    }

    function stopPencil() {
      clearTimeout(pencilTimer);
      if (!pencil) return;
      const time = audio.currentTime;
      pencil.gain.gain.cancelScheduledValues(time);
      pencil.gain.gain.setTargetAtTime(0,time,.016);
      pencil.source.stop(time+.065);
      pencil = null;
    }

    function pencilSound(distance) {
      if (!master || muted || audio.state !== 'running' || distance < .5) return;
      if (!pencilTexture) {
        pencilTexture = audio.createBuffer(1,Math.round(audio.sampleRate*.72),audio.sampleRate);
        const noise = pencilTexture.getChannelData(0);
        for (let i=0; i<noise.length; i++) noise[i] = (Math.random()*2-1) * (.8+.2*Math.sin(i*.012));
      }
      if (!pencil) {
        const source = audio.createBufferSource(), brush = audio.createBiquadFilter(), gain = audio.createGain();
        source.buffer = pencilTexture;
        source.loop = true;
        brush.type = 'bandpass';
        brush.frequency.value = 1850;
        brush.Q.value = .75;
        gain.gain.value = 0;
        source.connect(brush).connect(gain).connect(master);
        source.start();
        pencil = {source,gain};
      }
      const time = audio.currentTime;
      const level = Math.min(.24,.04+distance*.011);
      pencil.gain.gain.cancelScheduledValues(time);
      pencil.gain.gain.setTargetAtTime(level,time,.019);
      clearTimeout(pencilTimer);
      pencilTimer = setTimeout(stopPencil,115);
    }

    function setMuted(button) {
      muted = !muted;
      if (muted) stopPencil();
      else prepareSound();
      if (master) master.gain.value = muted ? 0 : 1;
      button.textContent = muted ? '音效：关' : '音效：开';
      button.setAttribute('aria-pressed',String(!muted));
      saveProfile();
    }

    root.addEventListener('pointerdown',prepareSound);

    function frameArt() {
      const fit = Math.min(sample.width / canvas.width,sample.height / canvas.height);
      const w = canvas.width * fit, h = canvas.height * fit;
      sampleInk.clearRect(0,0,sample.width,sample.height);
      if (hasColorCover) {
        sampleInk.fillStyle = '#fff4d6';
        sampleInk.fillRect(0,0,sample.width,sample.height);
      }
      sampleInk.drawImage(canvas,(sample.width-w)/2,(sample.height-h)/2,w,h);
      if (hasColorCover) return sample.toDataURL('image/jpeg',.74).split(',')[1];
      const pixels = sampleInk.getImageData(0,0,38,28).data;
      const rows = [];
      for (let y=0; y<28; y+=4) {
        let row = '';
        for (let x=0; x<38; x+=2) {
          let mask = 0;
          for (let dy=0; dy<4; dy++) for (let dx=0; dx<2; dx++) {
            if (pixels[((y+dy)*38+x+dx)*4+3] > 22) mask |= dots[dy][dx];
          }
          row += String.fromCharCode(0x2800+mask);
        }
        rows.push(row);
      }
      return rows.join('\n');
    }

    function coverMessage(title, detail) {
      coverArt = '';
      coverSeconds = null;
      Cartridge.setCover?.({title,detail});
    }

    function syncCover(seconds, hinted) {
      if (!Cartridge.setCover) return;
      const status = '第 ' + (index+1) + ' 题 · ' + seconds + ' 秒 · 猜中 ' + solved;
      const hint = hinted ? deck[index][1] : '';
      const changed = dual && coverDirty;
      if (!changed && coverSeconds === seconds) return;
      if (changed) {
        coverArt = frameArt();
        coverDirty = false;
      }
      coverSeconds = seconds;
      if (hasColorCover) Cartridge.setCover({title:status,detail:hint, image:coverArt});
      else Cartridge.setCover({title:hint ? status+'\n'+hint : status,detail:coverArt});
    }

    function updateArtistWord() {
      const word = find('.artist-word');
      if (!word) return;
      word.hidden = !dual || !hasColorCover;
      word.textContent = word.hidden ? '' : '题目 · ' + deck[index][0];
    }

    window.addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'duo-camera-status') return;
      dual = event.data.state === 'dual';
      coverDirty = true;
      coverSeconds = null;
      updateArtistWord();
    });

    function showRecord() {
      find('.record').textContent = record ? '最高纪录 · ' + record.name + ' · ' + record.score + ' 题' : '最高纪录 · 暂无';
    }

    function reset() {
      deck = [...questionBank];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i],deck[j]] = [deck[j],deck[i]];
      }
      index = 0;
      solved = 0;
      skipsLeft = maxSkips;
      phase = 'ready';
      root.className = '';
      root.innerHTML = '<section class="intro"><h1>你画我猜</h1><p>画手偷偷看词，其他人看画猜答案。</p>' +
        '<p class="record"></p><p class="sub">起始 60 秒，每猜中 5 题减 10 秒，最短 5 秒。每局可换 3 次题。每题过半时给提示。</p>' +
        startButton('开始') + '</section>';
      showRecord();
      arcade?.mount(find('.intro'));
      coverMessage('你画我猜','等待开始');
    }

    function showBetween(skipped = false) {
      phase = 'between';
      root.className = '';
      const heading = skipped ? '已换题 · 剩 ' + skipsLeft + ' 次' : '已猜中 ' + solved + ' 题';
      root.innerHTML = '<section class="intro"><h1>' + heading + '</h1><p>把屏幕转向画手，准备好再显示下一题。</p>' +
        startButton('开始下一题') + '</section>';
      find('[data-action=start]').focus();
      arcade?.mount(find('.intro'));
      arcade?.flash(find('h1'),skipped?'hint':'good');
      coverMessage(skipped ? '已换题' : '猜中了！','已猜中 ' + solved + ' 题 · 等待下一题');
    }

    function toolMarkup() {
      return '<div class="set" role="group" aria-label="颜色">' + colors.map(([name,value]) =>
        '<button class="color" aria-label="' + name + '" aria-pressed="' + (color === value) +
        '" data-color="' + value + '"><i style="--swatch:' + value + '"></i></button>').join('') +
        '</div><div class="set" role="group" aria-label="笔粗">' + widths.map(([name,value]) =>
        '<button class="width" aria-label="' + name + '笔" aria-pressed="' + (width === value) +
        '" data-width="' + value + '"><i style="--preview:' + value + 'px"></i></button>').join('') +
        '</div><div class="set"><button data-action="undo" disabled>撤销</button><button data-action="clear" disabled>清空</button>' +
        '<button data-action="sound" aria-pressed="' + (!muted) + '">' + (muted ? '音效：关' : '音效：开') + '</button></div>';
    }

    const canSkip = () => skipsLeft > 0 && index + 1 < deck.length;
    const skipButton = () => '<button data-action="skip"' + (canSkip() ? '' : ' disabled') +
      '>换题（剩 ' + skipsLeft + ' 次）</button>';

    function reveal() {
      phase = 'word';
      limit = Math.max(5,60 - Math.floor(solved / 5) * 10);
      root.className = 'round';
      root.innerHTML = '<header class="status"><div class="line"><strong>第 ' + (index + 1) +
        ' 题 · 猜中 ' + solved + '</strong><span class="time">' + limit + ' 秒</span></div>' +
        '<div class="bar" aria-hidden="true"><i></i></div><p class="artist-word" hidden></p><p class="hint" aria-live="polite" hidden></p></header>' +
        '<div class="board"><canvas aria-label="画板"></canvas></div><div class="tools">' + toolMarkup() +
        '</div><div class="actions">' + skipButton() + '<button class="primary" data-action="hit">猜中了</button></div>' +
        '<dialog class="word" aria-labelledby="word-title"><h1 id="word-title">只给画手看</h1><p class="answer">' +
        deck[index][0] + '</p><p class="sub">确认后开始 ' + limit +
        ' 秒倒计时。</p><div class="actions">' + skipButton() +
        '<button class="primary" data-action="confirm">记住了，开始画</button></div></dialog>';
      canvas = find('canvas');
      drawing = canvas.getContext('2d');
      canvas.addEventListener('pointerdown', startStroke);
      canvas.addEventListener('pointermove', moveStroke);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        canvas.addEventListener(type, event => {
          hands.delete(event.pointerId);
          if (!hands.size) stopPencil();
        });
      }
      observer = new ResizeObserver(resizeCanvas);
      observer.observe(canvas);
      resizeCanvas();
      const dialog = find('dialog');
      dialog.addEventListener('cancel', event => event.preventDefault());
      arcade?.mount(dialog);
      dialog.showModal();
      arcade?.flash(find('.answer'),'enter');
      coverMessage('第 ' + (index+1) + ' 题','画手正在看题');
    }

    function resizeCanvas() {
      const size = canvas.getBoundingClientRect();
      if (!size.width || !size.height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1,Math.round(size.width * scale));
      canvas.height = Math.max(1,Math.round(size.height * scale));
      drawing.setTransform(canvas.width / size.width,0,0,canvas.height / size.height,0,0);
      renderBoard();
    }

    const bounds = () => canvas.getBoundingClientRect();
    function point(event, rect) {
      const clamp = n => Math.max(0,Math.min(1,n));
      return [clamp((event.clientX - rect.left) / rect.width),clamp((event.clientY - rect.top) / rect.height)];
    }

    function paint(stroke, a, b, rect) {
      drawing.strokeStyle = stroke.color;
      drawing.fillStyle = stroke.color;
      drawing.lineWidth = stroke.width;
      drawing.lineCap = 'round';
      drawing.beginPath();
      if (a === b) {
        drawing.arc(a[0] * rect.width,a[1] * rect.height,stroke.width / 2,0,Math.PI * 2);
        drawing.fill();
      } else {
        drawing.moveTo(a[0] * rect.width,a[1] * rect.height);
        drawing.lineTo(b[0] * rect.width,b[1] * rect.height);
        drawing.stroke();
      }
    }

    function renderBoard() {
      const rect = bounds();
      drawing.clearRect(0,0,rect.width,rect.height);
      for (const stroke of strokes) {
        paint(stroke,stroke.points[0],stroke.points[0],rect);
        for (let i=1; i<stroke.points.length; i++) paint(stroke,stroke.points[i-1],stroke.points[i],rect);
      }
      find('[data-action=undo]').disabled = !strokes.length;
      find('[data-action=clear]').disabled = !strokes.length;
      coverDirty = true;
    }

    function startStroke(event) {
      if (phase !== 'draw' || event.button !== 0) return;
      const rect = bounds();
      const start = point(event,rect);
      const stroke = { color,width,points:[start] };
      strokes.push(stroke);
      hands.set(event.pointerId,stroke);
      canvas.setPointerCapture(event.pointerId);
      paint(stroke,start,start,rect);
      coverDirty = true;
      find('[data-action=undo]').disabled = false;
      find('[data-action=clear]').disabled = false;
    }

    function moveStroke(event) {
      const stroke = hands.get(event.pointerId);
      if (!stroke || phase !== 'draw') return;
      const rect = bounds();
      let previous = stroke.points.at(-1);
      let distance = 0;
      const points = event.getCoalescedEvents?.() || [];
      for (const move of points.length ? points : [event]) {
        const next = point(move,rect);
        if (next[0] === previous[0] && next[1] === previous[1]) continue;
        distance += Math.hypot((next[0]-previous[0])*rect.width,(next[1]-previous[1])*rect.height);
        paint(stroke,previous,next,rect);
        stroke.points.push(next);
        previous = next;
        coverDirty = true;
      }
      pencilSound(distance);
    }

    function startClock() {
      phase = 'draw';
      find('dialog').remove();
      arcade?.mount(find('.line'));
      arcade?.flash(find('.board'),'good');
      updateArtistWord();
      coverDirty = true;
      deadline = performance.now() + limit * 1000;
      tick();
    }

    function tick() {
      const remaining = deadline - performance.now();
      if (remaining <= 0) { finish('时间到'); return; }
      const seconds = Math.ceil(remaining / 1000);
      const time = find('.time');
      if (time.textContent !== seconds + ' 秒') time.textContent = seconds + ' 秒';
      time.classList.toggle('urgent',seconds <= 5);
      arcade?.urgent(seconds <= 5);
      find('.bar i').style.transform = 'scaleX(' + remaining / (limit * 1000) + ')';
      const hint = find('.hint');
      if (hint.hidden && remaining <= limit * 500) {
        hint.textContent = '提示 · ' + deck[index][1];
        hint.hidden = false;
        arcade?.flash(hint,'hint');
      }
      syncCover(seconds,!hint.hidden);
      timer = setTimeout(tick,80);
    }

    function leaveRound() {
      stopPencil();
      arcade?.urgent(false);
      clearTimeout(timer);
      observer.disconnect();
      for (const id of hands.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      hands.clear();
      strokes = [];
    }

    function finish(message) {
      leaveRound();
      if (message === '时间到') playResult(false);
      phase = 'over';
      root.className = '';
      const newRecord = solved > (record?.score ?? 0);
      root.innerHTML = '<section class="intro"><h1>猜中 ' + solved + ' 题</h1><p>' + message +
        (index < deck.length ? ' · 本题答案是「' + deck[index][0] + '」' : '') +
        '</p><p class="record"></p>' +
        (newRecord ? '<div class="record-form"><label for="record-name">打破纪录了，留下名字</label>' +
          '<input id="record-name" name="name" type="text" maxlength="16" autocomplete="off" required>' +
          '<button type="button" class="primary" data-action="save-record">保存纪录</button></div>' : '') +
        '<button class="primary" data-action="restart"' + (newRecord ? ' hidden' : '') + '>再来一局</button></section>';
      showRecord();
      arcade?.mount(find('.intro'));
      arcade?.flash(find('h1'),message==='时间到'?'bad':'good');
      coverMessage(message,'本局猜中 ' + solved + ' 题');
    }

    function saveRecord() {
      const field = find('#record-name');
      if (phase !== 'over' || !field) return;
      const name = field.value.trim();
      if (!name) {
        field.setCustomValidity('请输入名字');
        field.reportValidity();
        return;
      }
      record = { name, score: solved };
      saveProfile();
      find('.record-form').remove();
      showRecord();
      find('[data-action=restart]').hidden = false;
    }
    root.addEventListener('keydown', event => {
      if (event.target.id !== 'record-name' || event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      saveRecord();
    });
    root.addEventListener('input', event => {
      if (event.target.id === 'record-name') event.target.setCustomValidity('');
    });
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const { action } = button.dataset;
      if (action === 'sound') { setMuted(button); return; }
      prepareSound();
      if (action === 'save-record') { saveRecord(); return; }
      if (action === 'start' && (phase === 'ready' || phase === 'between')) { reveal(); return; }
      if (action === 'restart' && phase === 'over') { reset(); return; }
      if (action === 'confirm' && phase === 'word') { startClock(); return; }
      if (action === 'skip' && canSkip() && (phase === 'word' || phase === 'draw')) {
        if (phase === 'draw' && performance.now() >= deadline) { finish('时间到'); return; }
        const lookingAtWord = phase === 'word';
        skipsLeft--;
        index++;
        leaveRound();
        if (lookingAtWord) reveal();
        else showBetween(true);
        return;
      }
      if (phase !== 'draw') return;
      if (performance.now() >= deadline) { finish('时间到'); return; }
      if (action === 'hit') {
        playResult(true);
        solved++;
        index++;
        if (index === deck.length) finish('题库通关');
        else { leaveRound(); showBetween(); }
        return;
      }
      const { color: ink, width: size } = button.dataset;
      if (ink) color = ink;
      if (size) width = Number(size);
      if (ink || size) {
        const selector = ink ? '[data-color]' : '[data-width]';
        root.querySelector(selector + '[aria-pressed=true]').setAttribute('aria-pressed','false');
        button.setAttribute('aria-pressed','true');
      }
      if (action === 'undo' || action === 'clear') {
        if (action === 'undo') {
          const last=strokes.pop();
          for (const [id, stroke] of hands) if (stroke === last) hands.delete(id);
        } else { hands.clear(); strokes = []; }
        if (!hands.size) stopPencil();
        renderBoard();
      }
    });
    reset();
  }).toString() + ')();',
};
