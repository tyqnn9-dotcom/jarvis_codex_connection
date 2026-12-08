/* duo-half-fold */
(() => {
  'use strict';

  const MAX_CHARS = 3000;
  const PROFILE_BYTE_LIMIT = 1920;
  const VALID_TONES = new Set(['ivory', 'studio', 'amber', 'read']);
  const DEMO_TEXT = '夜色沉下来的时候，纸轴上只留这一束始终向上的光。✨\n半折成一台掌心打字机，小机器沿着细轨咔哒滑过，把此刻一字一字印进棉纸里。';
  const QUICK_PUNCTS = ['，', '。', '？', '！', '、', '“', '”', '……'];
  const EMOJIS = [
    '✨', '😜', '🌙', '☕', '🕯️', '📝', '💭', '🍂',
    '🌧️', '🌤️', '🌊', '❤️', '😂', '🥺', '🥰', '😌',
    '🤔', '😴', '👀', '👍', '🎉', '🔥', '🌿', '🌸',
    '🎧', '📷', '✉️', '🗝️', '🕰️', '⭐', '🎵', '🥂',
  ];

  // Compact offline fallback pinyin dictionary (used only if host full dictionary IME isn't present)
  const FALLBACK_PY = {
    a: ['啊', '阿', '爱'], ai: ['爱', '哎', '矮'], an: ['安', '按', '暗'], ba: ['吧', '把', '八'],
    bai: ['白', '百', '摆'], ban: ['半', '办', '伴'], bang: ['帮', '棒', '傍'], bao: ['抱', '报', '宝'],
    bei: ['北', '被', '杯'], ben: ['本', '笨'], bi: ['比', '笔', '闭'], bian: ['边', '变', '便'],
    biao: ['表', '标'], bie: ['别', '憋'], bing: ['冰', '并', '病'], bo: ['波', '播', '薄'],
    bu: ['不', '步', '部'], cai: ['才', '彩', '猜'], can: ['残', '参'], cang: ['藏', '仓'],
    cao: ['草', '操'], ce: ['测', '侧'], ceng: ['曾', '层'], cha: ['茶', '差', '查'],
    chan: ['禅', '颤'], chang: ['长', '常', '唱', '场'], chao: ['朝', '潮', '超'], che: ['车', '彻'],
    chen: ['沉', '晨', '尘'], cheng: ['成', '城', '程'], chi: ['吃', '迟', '持'], chong: ['重', '冲', '充'],
    chou: ['抽', '愁'], chu: ['出', '初', '处'], chuan: ['窗', '船', '穿'], chuang: ['窗', '床', '创'],
    chui: ['吹', '垂'], chun: ['春', '纯'], ci: ['此', '次', '词'], cong: ['从', '匆'],
    cuo: ['错', '措'], da: ['打', '大', '答'], dai: ['带', '待', '代'], dan: ['但', '淡', '单'],
    dang: ['当', '挡'], dao: ['到', '道', '倒'], de: ['的', '得', '地'], deng: ['灯', '等', '登'],
    di: ['底', '低', '地', '第'], dian: ['点', '电', '店'], diao: ['调', '掉'], die: ['折', '叠', '跌'],
    ding: ['叮', '定', '顶'], dong: ['冬', '动', '懂', '东'], dou: ['都', '豆', '逗'], du: ['读', '独', '度'],
    duan: ['段', '短', '断'], dui: ['对', '队', '堆'], duo: ['多', '朵', '躲'], e: ['哦', '额', '鹅'],
    en: ['嗯', '恩'], er: ['而', '耳', '二'], fa: ['发', '法', '罚'], fan: ['翻', '烦', '反', '饭'],
    fang: ['房', '放', '方'], fei: ['飞', '非', '啡'], fen: ['分', '份', '纷'], feng: ['风', '封', '逢'],
    fo: ['佛'], fou: ['否'], fu: ['浮', '抚', '复', '服'], gai: ['该', '改', '盖'], gan: ['感', '干', '敢'],
    gang: ['刚', '港', '钢'], gao: ['高', '告', '稿'], ge: ['个', '歌', '格'], gei: ['给'],
    gen: ['跟', '根'], geng: ['更', '静'], gong: ['工', '共', '公'], gou: ['够', '构'],
    gu: ['故', '孤', '古'], gua: ['挂', '刮'], guai: ['怪', '乖'], guan: ['关', '光', '观'],
    guang: ['光', '广', '逛'], gui: ['轨', '归', '贵'], gun: ['滚'], guo: ['过', '国', '果'],
    ha: ['哈', '哈哈'], hai: ['还', '海', '孩'], han: ['寒', '含', '汉'], hang: ['行', '航'],
    hao: ['好', '号', '毫'], he: ['和', '喝', '合', '河'], hei: ['黑', '嘿'], hen: ['很', '痕'],
    heng: ['横', '哼'], hong: ['红', '烘', '洪'], hou: ['后', '候', '厚'], hu: ['呼', '忽', '湖'],
    hua: ['花', '画', '话', '滑'], huai: ['坏', '怀'], huan: ['换', '缓', '欢', '还'], huang: ['黄', '晃', '荒'],
    hui: ['回', '会', '灰', '挥'], hun: ['昏', '魂'], huo: ['或', '火', '活'], ji: ['机', '记', '几', '寄', '极'],
    jia: ['家', '加', '佳', '贾'], jian: ['间', '见', '键', '简', '渐'], jiang: ['将', '讲', '江'],
    jiao: ['角', '交', '叫', '焦'], jie: ['街', '节', '接', '解'], jin: ['进', '今', '近', '紧', '金'],
    jing: ['静', '镜', '景', '精'], jiu: ['就', '久', '旧', '酒'], ju: ['句', '局', '聚'], juan: ['卷', '倦'],
    jue: ['觉', '决', '绝'], jun: ['均', '君'], ka: ['咔', '卡', '咖'], kai: ['开', '凯'],
    kan: ['看', '刊'], kang: ['康'], kao: ['靠', '烤'], ke: ['可', '刻', '客', '颗'],
    ken: ['肯'], kong: ['空', '控'], kou: ['口', '扣'], ku: ['酷', '苦', '哭'], kuai: ['快', '块'],
    kuan: ['宽', '款'], kuang: ['框', '况'], kui: ['愧'], kun: ['困'], kuo: ['扩', '阔'],
    la: ['啦', '拉', '蜡'], lai: ['来', '赖'], lan: ['蓝', '懒', '栏'], lang: ['浪', '朗', '廊'],
    lao: ['老', '劳'], le: ['了', '乐'], lei: ['泪', '累', '类'], leng: ['冷', '棱'],
    li: ['里', '离', '力', '礼', '立'], lian: ['连', '脸', '恋'], liang: ['亮', '凉', '两', '量'],
    liao: ['聊', '了', '料'], lie: ['列', '烈'], lin: ['林', '临', '邻'], ling: ['铃', '灵', '零'],
    liu: ['留', '流', '六'], long: ['龙', '笼'], lou: ['楼', '漏'], lu: ['路', '露', '录', '炉'],
    lv: ['绿', '旅', '律'], luan: ['乱', '暖'], lue: ['略'], lun: ['轮', '论'], luo: ['落', '络', '罗'],
    ma: ['吗', '嘛', '妈'], mai: ['买', '卖', '麦'], man: ['慢', '满', '漫'], mang: ['忙', '茫'],
    mao: ['猫', '毛', '帽'], me: ['么'], mei: ['美', '没', '每', '眉'], men: ['们', '门', '闷'],
    meng: ['梦', '蒙'], mi: ['迷', '密', '米'], mian: ['面', '棉', '眠'], miao: ['秒', '妙', '描'],
    mie: ['灭'], min: ['敏', '民'], ming: ['明', '名', '鸣'], mo: ['墨', '默', '摸', '磨'],
    mou: ['某'], mu: ['木', '幕', '目'], na: ['那', '哪', '拿'], nai: ['耐', '奶'],
    nan: ['难', '南', '暖'], nang: ['囊'], nao: ['闹', '脑'], ne: ['呢'], nei: ['内'],
    neng: ['能'], ni: ['你', '泥', '拟'], nian: ['念', '年', '粘'], niang: ['酿'],
    niao: ['鸟'], nie: ['捏'], nin: ['您'], ning: ['宁', '凝'], niu: ['牛', '扭'],
    nong: ['浓', '弄'], nu: ['努'], nv: ['女'], nuan: ['暖'], nuo: ['挪', '诺'],
    o: ['哦', '噢'], ou: ['偶', '欧'], pa: ['怕', '爬'], pai: ['拍', '排', '派'],
    pan: ['盘', '盼', '畔'], pang: ['旁', '胖'], pao: ['泡', '跑', '抛'], pei: ['陪', '配', '佩'],
    pen: ['喷', '盆'], peng: ['碰', '朋', '捧'], pi: ['皮', '批', '疲'], pian: ['片', '骗', '偏'],
    piao: ['飘', '票'], pie: ['撇'], pin: ['品', '拼', '频'], ping: ['屏', '平', '瓶'],
    po: ['破', '坡', '泼'], pu: ['铺', '朴', '谱'], qi: ['起', '气', '期', '奇', '七'],
    qia: ['恰'], qian: ['浅', '前', '千', '签'], qiang: ['墙', '强', '抢'], qiao: ['敲', '悄', '桥', '巧'],
    qie: ['切', '且'], qin: ['亲', '琴', '勤'], qing: ['轻', '清', '情', '晴', '请'], qiong: ['穷'],
    qiu: ['秋', '求', '球'], qu: ['趣', '去', '曲', '取'], quan: ['全', '圈', '泉'], que: ['却', '确', '缺'],
    qun: ['群'], ran: ['然', '燃', '染'], rang: ['让', '嚷'], rao: ['绕', '扰'], re: ['热'],
    ren: ['人', '认', '任', '忍'], reng: ['仍', '扔'], ri: ['日'], rong: ['融', '容', '绒'],
    rou: ['柔', '肉'], ru: ['如', '入'], ruan: ['软'], rui: ['锐', '瑞'], run: ['润'],
    ruo: ['若', '弱'], sa: ['洒', '撒'], sai: ['赛'], san: ['散', '三', '伞'], sang: ['桑'],
    sao: ['扫'], se: ['色', '涩'], sen: ['森'], sha: ['沙', '纱', '啥'], shai: ['晒'],
    shan: ['闪', '山', '删', '善'], shang: ['上', '赏', '商', '伤'], shao: ['少', '烧', '稍'],
    she: ['设', '舍', '射', '社'], shen: ['深', '身', '什', '神', '甚'], sheng: ['声', '生', '升', '剩'],
    shi: ['是', '时', '事', '实', '十', '诗', '室', '始'], shou: ['手', '收', '守', '首'],
    shu: ['书', '舒', '数', '束', '树'], shua: ['刷'], shuai: ['帅', '甩'], shuan: ['栓'],
    shuang: ['双', '霜', '爽'], shui: ['水', '睡', '谁'], shun: ['顺', '瞬'], shuo: ['说', '硕'],
    si: ['思', '丝', '似', '四'], song: ['松', '送', '宋'], sou: ['搜'], su: ['素', '速', '宿', '苏'],
    suan: ['算', '酸'], sui: ['随', '碎', '岁'], sun: ['损'], suo: ['所', '缩', '锁'],
    ta: ['他', '她', '它', '踏'], tai: ['台', '太', '态'], tan: ['谈', '弹', '探', '叹'],
    tang: ['躺', '糖', '堂'], tao: ['逃', '陶', '套'], te: ['特'], teng: ['疼', '腾'],
    ti: ['体', '提', '替', '题'], tian: ['天', '甜', '填', '田'], tiao: ['条', '调', '跳'],
    tie: ['贴', '铁'], ting: ['听', '停', '厅', '挺'], tong: ['同', '通', '痛', '铜'],
    tou: ['透', '头', '投'], tu: ['图', '途', '突'], tuan: ['团'], tui: ['推', '退'],
    tun: ['吞'], tuo: ['托', '脱'], wa: ['哇', '挖'], wai: ['外', '歪'], wan: ['晚', '玩', '完', '弯', '万'],
    wang: ['望', '忘', '往', '网'], wei: ['微', '为', '味', '未', '位', '维'], wen: ['温', '文', '问', '闻', '稳'],
    weng: ['翁'], wo: ['我', '握', '窝'], wu: ['雾', '无', '物', '屋', '午', '五'],
    xi: ['细', '喜', '息', '夕', '西', '系', '吸'], xia: ['下', '夏', '霞'], xian: ['线', '现', '先', '闲', '显'],
    xiang: ['向', '想', '响', '香', '像', '相'], xiao: ['小', '笑', '消', '效', '晓'],
    xie: ['写', '些', '斜', '谢'], xin: ['心', '新', '信', '欣'], xing: ['星', '行', '醒', '兴', '形'],
    xiong: ['胸', '兄'], xiu: ['休', '修', '袖'], xu: ['许', '虚', '需', '序'], xuan: ['选', '悬', '旋'],
    xue: ['雪', '学'], xun: ['寻', '循', '讯'], ya: ['压', '呀', '雅'], yan: ['眼', '沿', '颜', '烟', '言'],
    yang: ['样', '阳', '光', '仰'], yao: ['要', '摇', '遥', '邀'], ye: ['夜', '也', '页', '叶'],
    yi: ['一', '以', '意', '已', '移', '依', '仪'], yin: ['印', '音', '阴', '因', '引', '隐'],
    ying: ['影', '映', '应', '硬', '迎'], yong: ['用', '永', '拥'], you: ['有', '又', '由', '游', '友', '幽'],
    yu: ['与', '雨', '语', '遇', '余', '于'], yuan: ['远', '原', '圆', '愿', '院'],
    yue: ['月', '越', '约', '阅'], yun: ['云', '晕', '韵'], za: ['杂'], zai: ['在', '再', '载'],
    zan: ['暂', '赞'], zang: ['藏', '脏'], zao: ['早', '造', '噪'], ze: ['则', '择'],
    zen: ['怎'], zeng: ['增', '曾'], zha: ['札', '眨', '扎'], zhai: ['窄', '摘', '宅'],
    zhan: ['展', '站', '盏', '占'], zhang: ['张', '章', '长', '掌'], zhao: ['照', '找', '朝', '着'],
    zhe: ['这', '折', '着', '遮'], zhen: ['真', '阵', '帧', '珍'], zheng: ['正', '整', '争'],
    zhi: ['纸', '只', '之', '指', '知', '止', '质', '直'], zhong: ['中', '钟', '终', '重', '种'],
    zhou: ['轴', '周', '昼'], zhu: ['住', '注', '主', '烛', '逐'], zhua: ['抓'], zhuan: ['转', '专', '砖'],
    zhuang: ['装', '状', '撞'], zhui: ['追', '坠'], zhun: ['准'], zhuo: ['桌', '捉', '着'],
    zi: ['字', '自', '紫', '姿', '资'], zong: ['总', '纵', '踪'], zou: ['走', '奏'],
    zu: ['组', '足', '阻'], zuan: ['钻'], zui: ['最', '醉', '嘴'], zun: ['尊'], zuo: ['做', '作', '坐', '左', '座'],
    nihao: ['你好'], xiexie: ['谢谢'], jintian: ['今天'], wanshang: ['晚上'], yese: ['夜色'],
    dengguang: ['灯光'], dazi: ['打字'], daziji: ['打字机'], kaixin: ['开心'], youqu: ['有趣'],
    zhenyouqu: ['真有趣'], kafei: ['咖啡'], jiaweisi: ['贾维斯'], zhizhou: ['纸轴'], banche: ['半折'],
    banzhe: ['半折'], jianpan: ['键盘'], guangying: ['光影'], yinshua: ['印刷'], kadai: ['卡带'],
    kada: ['咔哒'], xiaozi: ['小资'], jingzhi: ['精致'], shenmei: ['审美'], shouji: ['手机'],
  };

  function fallbackCandidates(buf) {
    if (!buf) return [];
    const out = [], seen = new Set();
    const add = (word, len) => { if (!seen.has(word)) { seen.add(word); out.push({ word, len }); } };
    if (FALLBACK_PY[buf]) FALLBACK_PY[buf].forEach(w => add(w, buf.length));
    for (let L = buf.length - 1; L >= 1 && out.length < 18; L--) {
      const sub = buf.slice(0, L);
      if (FALLBACK_PY[sub]) FALLBACK_PY[sub].slice(0, 6).forEach(w => add(w, L));
    }
    if (out.length < 8) {
      for (const k of Object.keys(FALLBACK_PY)) {
        if (k.startsWith(buf) && k !== buf) {
          FALLBACK_PY[k].slice(0, 2).forEach(w => add(w, buf.length));
          if (out.length >= 16) break;
        }
      }
    }
    return out;
  }

  const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
    : null;
  const splitGraphemes = text => {
    if (!text) return [];
    if (segmenter) {
      const out = [];
      for (const s of segmenter.segment(text)) out.push(s.segment);
      return out;
    }
    return [...text];
  };
  const clipText = value => {
    const raw = typeof value === 'string' ? value.replace(/\r\n?/g, '\n') : '';
    const g = splitGraphemes(raw);
    return g.length > MAX_CHARS ? g.slice(0, MAX_CHARS).join('') : raw;
  };
  const isEmoji = ch => /[\p{Extended_Pictographic}]/u.test(ch);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const utf8Bytes = str => new TextEncoder().encode(str).length;
  const formatNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const todayStamp = () => {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `NO.01 · ${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  };

  /* ==================== LOAD SAVED STATE ==================== */
  const saved = Cartridge.state || Cartridge.profile || {};
  const savedProfile = Cartridge.profile || {};
  let lit = (saved.lit ?? savedProfile.lit) !== false;
  let soundOn = (saved.sound ?? savedProfile.sound) !== false;
  let tone = VALID_TONES.has(saved.tone ?? savedProfile.tone) ? (saved.tone ?? savedProfile.tone) : 'ivory';
  let kbVisible = (saved.kb ?? savedProfile.kb) !== false; // Default ON: upper display + lower keyboard!
  let langZh = (saved.zh ?? savedProfile.zh) !== false;
  let initialNote = clipText(typeof saved.note === 'string' ? saved.note : savedProfile.note);

  let hostPosture = Cartridge.posture || { posture: 'flat', halfFolded: false, axis: null, foldStart: null, foldEnd: null };

  /* ==================== BUILD DOM ==================== */
  document.body.innerHTML =
    '<main class="platen" data-tone="' + tone + '" data-lit="' + (lit ? '1' : '0') + '" data-kb="' + (kbVisible ? '1' : '0') + '" data-posture="' + (hostPosture.halfFolded ? 'half' : 'flat') + '">' +
      '<div class="upper-half">' +
        '<section class="stage" aria-label="纸轴打字舞台">' +
          '<div class="paper-field">' +
            '<div class="paper-grain" aria-hidden="true"></div>' +
            '<div class="paper-scroll"><div class="sheet" aria-live="polite"></div></div>' +
          '</div>' +
          '<canvas class="light-map" aria-hidden="true"></canvas>' +
          '<canvas class="light-bloom" aria-hidden="true"></canvas>' +
          '<header class="hud">' +
            '<div class="hud-left">' +
              '<button class="hud-btn lamp-pill" type="button" aria-pressed="' + lit + '" aria-label="台灯开关">' +
                '<span class="pilot" aria-hidden="true"></span>' +
                '<span class="brand">PLATEN</span>' +
              '</button>' +
            '</div>' +
            '<div class="hud-right">' +
              '<output class="counter" aria-label="字数">0 / 3,000</output>' +
              '<button class="hud-btn icon-btn" data-act="sound" type="button" aria-pressed="' + soundOn + '" aria-label="机械音效"></button>' +
            '</div>' +
          '</header>' +
          '<textarea id="typer" class="typer-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="enter" aria-label="输入内容"></textarea>' +
        '</section>' +
        '<div class="rail-zone" aria-hidden="true">' +
          '<div class="rail-lip-top"></div>' +
          '<div class="rail-track"><div class="rail-rod"></div></div>' +
          '<div class="rail-lip-bottom"></div>' +
          '<div class="carriage">' +
            '<div class="hammer">' +
              '<div class="hammer-cue"></div>' +
              '<div class="hammer-head"></div>' +
              '<div class="hammer-stem"></div>' +
            '</div>' +
            '<div class="emitter"></div>' +
            '<div class="pill">' +
              '<span class="leds"><i class="led led-g"></i><i class="led led-y"></i><i class="led led-o"></i></span>' +
              '<span class="pill-vent"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<footer class="apron">' +
          '<div class="apron-glow" aria-hidden="true"></div>' +
          '<span class="sheet-stamp">' + todayStamp() + '</span>' +
          '<button class="more-btn" type="button" aria-expanded="false" aria-label="纸轴设置"><i></i><i></i><i></i></button>' +
        '</footer>' +
        '<aside class="popover" role="dialog" aria-label="纸轴设置">' +
          '<div class="pop-row">' +
            '<span class="pop-label">光影氛围</span>' +
            '<div class="tone-group">' +
              '<button type="button" class="tone-btn" data-tone="ivory">暖雾</button>' +
              '<button type="button" class="tone-btn" data-tone="studio">冷月</button>' +
              '<button type="button" class="tone-btn" data-tone="amber">琥珀</button>' +
              '<button type="button" class="tone-btn" data-tone="read">全页</button>' +
            '</div>' +
          '</div>' +
          '<div class="pop-row">' +
            '<span class="pop-label">咔哒音效</span>' +
            '<button type="button" class="switch-btn" data-act="sound-pop" aria-pressed="' + soundOn + '"></button>' +
          '</div>' +
          '<div class="pop-row">' +
            '<span class="pop-label">向上追光</span>' +
            '<button type="button" class="switch-btn" data-act="lamp-pop" aria-pressed="' + lit + '"></button>' +
          '</div>' +
          '<div class="pop-row">' +
            '<span class="pop-label">下半屏键盘</span>' +
            '<button type="button" class="switch-btn" data-act="kb-pop" aria-pressed="' + kbVisible + '"></button>' +
          '</div>' +
          '<div class="pop-divider"></div>' +
          '<div class="pop-actions">' +
            '<button type="button" class="act-btn" data-act="replay">印字演示</button>' +
            '<button type="button" class="act-btn danger" data-act="clear">换一张纸</button>' +
          '</div>' +
        '</aside>' +
      '</div>' +
      '<div class="hinge-seam" aria-hidden="true"></div>' +
      '<section class="kb-deck" aria-label="半折键盘">' +
        '<div class="kb-spill" aria-hidden="true"></div>' +
        '<div class="kb-bar">' +
          '<div class="kb-cands" role="listbox" aria-label="候选词"></div>' +
          '<div class="kb-tools">' +
            '<button type="button" class="kb-mini" data-tool="left" aria-label="光标左移">←</button>' +
            '<button type="button" class="kb-mini" data-tool="right" aria-label="光标右移">→</button>' +
            '<button type="button" class="kb-mini" data-tool="syskb" aria-label="系统键盘">' +
              '<svg class="k-ico sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9.5h1M10 9.5h1M13.5 9.5h1M17 9.5h1M7.5 13h9"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="kb-body"></div>' +
      '</section>' +
    '</main>';

  const $ = sel => document.querySelector(sel);
  const rootEl = $('.platen');
  const stageEl = $('.stage');
  const paperGrainEl = $('.paper-grain');
  const paperScrollEl = $('.paper-scroll');
  const sheetEl = $('.sheet');
  const lightCanvas = $('.light-map');
  const bloomCanvas = $('.light-bloom');
  const lctx = lightCanvas.getContext('2d');
  const bctx = bloomCanvas.getContext('2d');
  const inputEl = $('#typer');
  const counterEl = $('.counter');
  const lampPillBtn = $('.lamp-pill');
  const soundHudBtn = $('[data-act="sound"]');
  const moreBtn = $('.more-btn');
  const popoverEl = $('.popover');
  const carriageEl = $('.carriage');
  const soundPopBtn = $('[data-act="sound-pop"]');
  const lampPopBtn = $('[data-act="lamp-pop"]');
  const kbPopBtn = $('[data-act="kb-pop"]');
  const replayBtn = $('[data-act="replay"]');
  const clearBtn = $('[data-act="clear"]');
  const toneBtns = [...document.querySelectorAll('.tone-btn')];
  const kbCandsEl = $('.kb-cands');
  const kbBodyEl = $('.kb-body');
  const kbToolsEl = $('.kb-tools');

  const ICON_SOUND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.6 5.8a9 9 0 0 1 0 12.4"/></svg>';
  const ICON_SOUND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M21 9l-6 6"/><path d="M15 9l6 6"/></svg>';
  const ICON_SHIFT = '<svg class="k-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l8 8h-5v7H9v-7H4l8-8z"/></svg>';
  const ICON_BACK = '<svg class="k-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1z"/><path d="M13 10l4 4"/><path d="M17 10l-4 4"/></svg>';
  const ICON_EMOJI = '<svg class="k-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.2 4.2 0 0 0 7 0"/><circle cx="9.2" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10" r="1" fill="currentColor" stroke="none"/></svg>';
  const ICON_RET = '<svg class="k-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7v5a2 2 0 0 1-2 2H6"/><path d="M10 10l-4 4 4 4"/></svg>';
  const ICON_SYSKB = '<svg class="k-ico sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9.5h1M10 9.5h1M13.5 9.5h1M17 9.5h1M7.5 13h9"/></svg>';

  /* ==================== PROCEDURAL COTTON PAPER GRAIN ==================== */
  (() => {
    try {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      const img = g.createImageData(128, 128);
      const d = img.data;
      let seed = 13379;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < d.length; i += 4) {
        const v = 232 + Math.floor((rnd() - 0.5) * 30);
        d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 6; d[i + 3] = 48;
      }
      g.putImageData(img, 0, 0);
      g.strokeStyle = 'rgba(130, 120, 104, 0.085)';
      g.lineWidth = 0.7;
      for (let i = 0; i < 46; i++) {
        const x = rnd() * 128, y = rnd() * 128, ang = rnd() * Math.PI * 2, len = 3 + rnd() * 7;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
      }
      paperGrainEl.style.backgroundImage = 'url(' + c.toDataURL('image/png') + ')';
      paperGrainEl.style.backgroundSize = '128px 128px';
    } catch {}
  })();

  /* ==================== SEAMLESS FILMIC UPWARD CONE SPRITES ==================== */
  const TONE_PROFILES = {
    ivory: {
      ambCenter: [82, 85, 89], ambEdge: [52, 55, 59],
      coneCore: [255, 250, 236], coneMid: [220, 215, 204], coneEdge: [152, 155, 160],
      bloom: [255, 248, 224], bloomAlpha: 0.21,
    },
    studio: {
      ambCenter: [76, 82, 90], ambEdge: [46, 51, 58],
      coneCore: [248, 252, 255], coneMid: [208, 218, 232], coneEdge: [142, 155, 170],
      bloom: [230, 244, 255], bloomAlpha: 0.19,
    },
    amber: {
      ambCenter: [74, 67, 62], ambEdge: [44, 39, 36],
      coneCore: [255, 236, 198], coneMid: [226, 194, 148], coneEdge: [146, 124, 100],
      bloom: [255, 222, 160], bloomAlpha: 0.23,
    },
    read: {
      ambCenter: [234, 230, 220], ambEdge: [188, 184, 176],
      coneCore: [255, 252, 244], coneMid: [245, 241, 231], coneEdge: [222, 218, 208],
      bloom: [255, 250, 238], bloomAlpha: 0.10,
    },
  };

  const coneSprites = {};
  function buildConeSprite(toneKey) {
    if (coneSprites[toneKey]) return coneSprites[toneKey];
    const p = TONE_PROFILES[toneKey] || TONE_PROFILES.ivory;
    const W = 640, H = 220;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    const data = img.data;
    const ox = W * 0.5, oy = H + 4;

    for (let y = 0; y < H; y++) {
      const dy = oy - y;
      const topSoft = smoothstep(0, 0.12, y / H);
      for (let x = 0; x < W; x++) {
        const dx = x - ox;
        const nr = Math.hypot(dx, dy) / H;
        const angle = Math.atan2(Math.abs(dx), dy);
        const mainBaffle = 1 - smoothstep(0.74, 1.13, angle);
        const coreBaffle = 1 - smoothstep(0.26, 0.88, angle);
        const outerHaze = 1 - smoothstep(0.90, 1.34, angle);
        const radialMain = Math.exp(-nr * 2.05) * (1 - smoothstep(0.64, 1.16, nr));
        const radialCore = Math.exp(-nr * 3.85) * (1 - smoothstep(0.32, 0.80, nr));
        const radialHaze = Math.exp(-nr * 2.65) * (1 - smoothstep(0.46, 0.98, nr));
        const edgeX = smoothstep(0, 0.12, x / W) * smoothstep(0, 0.12, (W - 1 - x) / W);

        const rawIntensity =
          (mainBaffle * radialMain * 1.12 +
           coreBaffle * radialCore * 0.52 +
           outerHaze * radialHaze * 0.14) * topSoft * edgeX;
        const intensity = clamp(1 - Math.exp(-rawIntensity * 1.48), 0, 1);

        const warmMix = clamp(Math.exp(-nr * 2.2), 0, 1);
        const edgeMix = clamp((angle - 0.68) / 0.5, 0, 1);
        const rCol = (p.coneCore[0] * warmMix + p.coneMid[0] * (1 - warmMix)) * (1 - edgeMix * 0.24) + p.coneEdge[0] * (edgeMix * 0.24);
        const gCol = (p.coneCore[1] * warmMix + p.coneMid[1] * (1 - warmMix)) * (1 - edgeMix * 0.24) + p.coneEdge[1] * (edgeMix * 0.24);
        const bCol = (p.coneCore[2] * warmMix + p.coneMid[2] * (1 - warmMix)) * (1 - edgeMix * 0.24) + p.coneEdge[2] * (edgeMix * 0.24);

        const idx = (y * W + x) * 4;
        data[idx] = Math.round(rCol);
        data[idx + 1] = Math.round(gCol);
        data[idx + 2] = Math.round(bCol);
        data[idx + 3] = Math.round(intensity * 255);
      }
    }
    g.putImageData(img, 0, 0);
    coneSprites[toneKey] = c;
    return c;
  }

  /* ==================== VINTAGE TYPEWRITER AUDIO ENGINE ==================== */
  let audioCtx = null, noiseBuf = null, masterGain = null;

  function ensureAudio() {
    if (!soundOn) return null;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      if (!audioCtx) {
        audioCtx = new Ctor();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.85;
        masterGain.connect(audioCtx.destination);
        const len = Math.floor(audioCtx.sampleRate * 0.8);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch { return null; }
  }

  function playNoiseBurst(ctx, when, duration, filterType, freq, q, peakGain) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, when);
    filter.Q.setValueAtTime(q, when);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peakGain, when + 0.0018);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(filter); filter.connect(env); env.connect(masterGain);
    src.start(when, Math.random() * 0.45, duration + 0.01);
  }

  function playTypeSound(kind) {
    if (!soundOn || document.hidden) return;
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + 0.002;
    const jitter = 0.92 + Math.random() * 0.16;

    if (kind === 'char') {
      playNoiseBurst(ctx, now, 0.014, 'bandpass', 2950 * jitter, 2.1, 0.22);
      const hit = now + 0.013 + Math.random() * 0.004;
      playNoiseBurst(ctx, hit, 0.026, 'bandpass', 1280 * jitter, 1.35, 0.34);
      playNoiseBurst(ctx, hit, 0.014, 'highpass', 4200 * jitter, 0.9, 0.08);
      const body = ctx.createOscillator(), bEnv = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(295 * jitter, hit);
      body.frequency.exponentialRampToValueAtTime(102, hit + 0.025);
      bEnv.gain.setValueAtTime(0.0001, hit);
      bEnv.gain.linearRampToValueAtTime(0.18, hit + 0.002);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, hit + 0.028);
      body.connect(bEnv); bEnv.connect(masterGain);
      body.start(hit); body.stop(hit + 0.032);
    } else if (kind === 'pinyin') {
      playNoiseBurst(ctx, now, 0.011, 'bandpass', 3300 * jitter, 2.4, 0.15);
      playNoiseBurst(ctx, now + 0.008, 0.014, 'bandpass', 1650 * jitter, 1.6, 0.13);
    } else if (kind === 'space') {
      playNoiseBurst(ctx, now, 0.024, 'bandpass', 760 * jitter, 1.2, 0.26);
      playNoiseBurst(ctx, now + 0.015, 0.016, 'bandpass', 2100 * jitter, 1.8, 0.14);
      const bar = ctx.createOscillator(), g = ctx.createGain();
      bar.type = 'sine';
      bar.frequency.setValueAtTime(175 * jitter, now);
      bar.frequency.exponentialRampToValueAtTime(72, now + 0.036);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      bar.connect(g); g.connect(masterGain);
      bar.start(now); bar.stop(now + 0.045);
    } else if (kind === 'back') {
      playNoiseBurst(ctx, now, 0.012, 'bandpass', 3500 * jitter, 2.6, 0.17);
      playNoiseBurst(ctx, now + 0.016, 0.011, 'bandpass', 2400 * jitter, 2.2, 0.12);
    } else if (kind === 'return') {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(2550, now + 0.12);
      bp.Q.value = 3.0;
      const zg = ctx.createGain();
      zg.gain.setValueAtTime(0.0001, now);
      zg.gain.linearRampToValueAtTime(0.11, now + 0.02);
      zg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      src.connect(bp); bp.connect(zg); zg.connect(masterGain);
      src.start(now, Math.random() * 0.3, 0.14);

      const bellAt = now + 0.02;
      for (const [freq, amp, dur] of [[2260, 0.082, 0.58], [4545, 0.032, 0.30], [6820, 0.012, 0.14]]) {
        const osc = ctx.createOscillator(), eg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, bellAt);
        eg.gain.setValueAtTime(0.0001, bellAt);
        eg.gain.linearRampToValueAtTime(amp, bellAt + 0.0025);
        eg.gain.exponentialRampToValueAtTime(0.0001, bellAt + dur);
        osc.connect(eg); eg.connect(masterGain);
        osc.start(bellAt); osc.stop(bellAt + dur + 0.02);
      }
    }
  }

  /* ==================== PERSISTENCE ==================== */
  let saveTimer = 0;
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const noteText = clipText(committedText);
    const fullState = { note: noteText, lit, sound: soundOn, tone, kb: kbVisible, zh: langZh };
    Cartridge.save(fullState);

    let payload = { note: noteText, lit, sound: soundOn, tone, kb: kbVisible, zh: langZh };
    if (utf8Bytes(JSON.stringify(payload)) > PROFILE_BYTE_LIMIT) {
      const gs = splitGraphemes(noteText);
      let lo = 0, hi = gs.length;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        payload.note = gs.slice(0, mid).join('');
        if (utf8Bytes(JSON.stringify(payload)) <= PROFILE_BYTE_LIMIT) lo = mid;
        else hi = mid - 1;
      }
      payload.note = gs.slice(0, lo).join('');
    }
    Cartridge.saveProfile?.(payload);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 180);
  }

  /* ==================== CORE TYPEWRITER STATE ==================== */
  let committedText = initialNote;
  let printedGraphemes = splitGraphemes(initialNote);
  let caretIndex = printedGraphemes.length;
  let pendingQueue = [];
  let printTimer = 0;
  let composing = false;
  let compText = '';
  let lastLineY = null;
  let popoverOpen = false;
  let clearArmed = false;
  let clearArmTimer = 0;
  let replayActive = false;

  // Built-in clamshell keyboard state
  let kbLayer = 'alpha'; // 'alpha' | 'sym' | 'emoji'
  let kbShift = false;
  let pyBuf = '';
  let pyCands = [];
  let imeReqId = 0;

  // Physics & lighting state
  let stageW = 0, stageH = 0, dpr = 1;
  let curX = null, velX = 0, targetX = 120;
  let sheetY = 90, targetSheetY = 90, userScrollOffset = 0;
  let lampLevel = lit ? 1 : 0;
  let strikeEnergy = 0, returnEnergy = 0;
  let strikeTimer = 0, ledTimer = 0, returnLedTimer = 0;
  let rafId = 0, lastTs = 0;
  let caretDomNode = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let syncingInput = false;
  function syncTextareaFromState(endOfCommitted = false) {
    syncingInput = true;
    try {
      inputEl.value = committedText;
      const offset = endOfCommitted
        ? committedText.length
        : printedGraphemes.slice(0, clamp(caretIndex, 0, printedGraphemes.length)).join('').length;
      try { inputEl.setSelectionRange(offset, offset); } catch {}
    } finally {
      syncingInput = false;
    }
  }

  function inkMetrics(index, ch) {
    const code = ch.codePointAt(0) || 65;
    const h = ((index * 2654435761) ^ (code * 2246822519)) >>> 0;
    return {
      a: (0.87 + ((h % 11) / 100)).toFixed(2),
      y: ((((h >> 4) % 7) - 3) * 0.11).toFixed(2) + 'px',
    };
  }

  function makeCharSpan(ch, idx, stamped) {
    if (ch === '\n') {
      const br = document.createElement('br');
      br.dataset.idx = String(idx);
      return br;
    }
    const span = document.createElement('span');
    span.dataset.idx = String(idx);
    if (ch === ' ' || ch === '\t') {
      span.className = 'ch space';
      span.textContent = ch;
      return span;
    }
    const emo = isEmoji(ch);
    const m = inkMetrics(idx, ch);
    span.className = 'ch' + (emo ? ' emoji' : '') + (stamped ? ' stamp' : (emo ? '' : ' jitter'));
    span.style.setProperty('--ink-a', m.a);
    span.style.setProperty('--ink-y', m.y);
    span.textContent = ch;
    return span;
  }

  function activeCompDisplay() {
    return pyBuf || compText;
  }

  function renderFullSheet(stampIndex = -1) {
    const frag = document.createDocumentFragment();
    const cIdx = (pendingQueue.length > 0 || replayActive)
      ? printedGraphemes.length
      : clamp(caretIndex, 0, printedGraphemes.length);
    const liveComp = activeCompDisplay();
    const hasContent = printedGraphemes.length > 0 || liveComp.length > 0;

    const anchor = document.createElement('span');
    anchor.className = 'caret-anchor';
    anchor.textContent = '\u200b';
    caretDomNode = anchor;

    if (!hasContent) {
      frag.appendChild(anchor);
      const ph = document.createElement('span');
      ph.className = 'placeholder';
      ph.textContent = '轻敲键盘，落字生光…';
      frag.appendChild(ph);
    } else {
      for (let i = 0; i < printedGraphemes.length; i++) {
        if (i === cIdx) {
          if (liveComp) {
            const cs = document.createElement('span');
            cs.className = 'ch-comp';
            cs.textContent = liveComp;
            frag.appendChild(cs);
          }
          frag.appendChild(anchor);
        }
        frag.appendChild(makeCharSpan(printedGraphemes[i], i, i === stampIndex));
      }
      if (cIdx >= printedGraphemes.length) {
        if (liveComp) {
          const cs = document.createElement('span');
          cs.className = 'ch-comp';
          cs.textContent = liveComp;
          frag.appendChild(cs);
        }
        frag.appendChild(anchor);
      }
    }

    sheetEl.replaceChildren(frag);
    updateCounter();
    measureAndAim(false);
  }

  function appendStampedChar(ch) {
    const wasEmpty = printedGraphemes.length === 0 && !activeCompDisplay();
    const idx = printedGraphemes.length;
    printedGraphemes.push(ch);
    caretIndex = printedGraphemes.length;

    if (wasEmpty || !caretDomNode || caretDomNode.parentNode !== sheetEl) {
      renderFullSheet(idx);
    } else {
      const ph = sheetEl.querySelector('.placeholder');
      if (ph) ph.remove();
      const compNode = sheetEl.querySelector('.ch-comp');
      if (compNode) compNode.remove();
      const node = makeCharSpan(ch, idx, true);
      sheetEl.insertBefore(node, caretDomNode);
      updateCounter();
      measureAndAim(true, ch === '\n');
    }
  }

  function updateCounter() {
    const count = (replayActive || pendingQueue.length > 0)
      ? printedGraphemes.length
      : splitGraphemes(committedText).length;
    counterEl.textContent = formatNum(count) + ' / ' + formatNum(MAX_CHARS);
  }

  function triggerStrikeFX(kind) {
    strikeEnergy = 1;
    carriageEl.classList.remove('striking', 'recoil', 'active-hit');
    void carriageEl.offsetWidth;
    carriageEl.classList.add('striking', 'recoil', 'active-hit');
    clearTimeout(strikeTimer);
    strikeTimer = setTimeout(() => carriageEl.classList.remove('striking', 'recoil'), 66);
    clearTimeout(ledTimer);
    ledTimer = setTimeout(() => carriageEl.classList.remove('active-hit'), 155);
    playTypeSound(kind);
    kickRender();
  }

  function triggerReturnFX() {
    returnEnergy = 1;
    carriageEl.classList.add('active-return');
    clearTimeout(returnLedTimer);
    returnLedTimer = setTimeout(() => carriageEl.classList.remove('active-return'), 340);
    playTypeSound('return');
    kickRender();
  }

  function measureAndAim(checkWrap, forcedReturn) {
    if (!stageW || !stageH || !caretDomNode) return;
    const stageRect = stageEl.getBoundingClientRect();
    const sheetRect = sheetEl.getBoundingClientRect();
    const anchorRect = caretDomNode.getBoundingClientRect();

    const relBottom = anchorRect.bottom - sheetRect.top;
    const lineHeight = Math.max(20, anchorRect.height || 26);
    const activeBaselineFromBottom = stageH < 240 ? 20 : 25;

    targetSheetY = Math.round((stageH - activeBaselineFromBottom) - relBottom);
    const appliedY = targetSheetY + userScrollOffset;
    if (Math.abs(appliedY - sheetY) > 0.25) {
      sheetY = appliedY;
      paperScrollEl.style.setProperty('--sheet-y', sheetY + 'px');
    }

    const rawX = anchorRect.left - stageRect.left;
    const minMargin = 40;
    const maxMargin = Math.max(minMargin + 1, stageW - 40);
    const nextX = clamp(rawX, minMargin, maxMargin);

    const wrapped = checkWrap && lastLineY !== null && (relBottom - lastLineY > lineHeight * 0.55);
    if (forcedReturn || wrapped) triggerReturnFX();
    lastLineY = relBottom;

    targetX = nextX;
    if (curX === null) {
      curX = targetX;
      applyCarriageCSS(curX);
    }
    kickRender();
  }

  function drainPrintQueue() {
    printTimer = 0;
    if (!pendingQueue.length) {
      if (replayActive) {
        replayActive = false;
        committedText = printedGraphemes.join('');
        caretIndex = printedGraphemes.length;
        syncTextareaFromState();
        updateCounter();
        saveNow();
      }
      return;
    }

    const nextCh = pendingQueue.shift();
    appendStampedChar(nextCh);

    if (nextCh === '\n') {
      // Return bell handled on line advance
    } else if (nextCh === ' ' || nextCh === '\t') {
      triggerStrikeFX('space');
    } else {
      triggerStrikeFX('char');
    }

    if (pendingQueue.length > 0) {
      const baseDelay = pendingQueue.length > 70 ? 24 : pendingQueue.length > 24 ? 38 : 54;
      const organicJitter = nextCh === '\n' ? 145 : (nextCh === '，' || nextCh === '。' || nextCh === '、' ? 48 : Math.random() * 18);
      printTimer = setTimeout(drainPrintQueue, baseDelay + organicJitter);
    } else {
      if (replayActive) {
        replayActive = false;
        committedText = printedGraphemes.join('');
        caretIndex = printedGraphemes.length;
        syncTextareaFromState();
        updateCounter();
        saveNow();
      } else if (pyBuf) {
        // Restore any remaining uncommitted Pinyin underlined at the caret!
        renderFullSheet();
      }
    }
  }

  function cancelReplay() {
    if (!replayActive) return;
    replayActive = false;
    clearTimeout(printTimer);
    printTimer = 0;
    pendingQueue = [];
    printedGraphemes = splitGraphemes(committedText);
    caretIndex = printedGraphemes.length;
    renderFullSheet();
  }

  function flushPendingQueueNow() {
    if (!pendingQueue.length) return;
    clearTimeout(printTimer);
    printTimer = 0;
    printedGraphemes.push(...pendingQueue);
    pendingQueue = [];
    caretIndex = printedGraphemes.length;
    renderFullSheet();
  }

  /* ==================== TEXT INSERT / DELETE API (USED BY BOTH KEYBOARDS) ==================== */
  function insertTextAtCaret(text) {
    if (!text) return;
    cancelReplay();
    userScrollOffset = 0;
    paperScrollEl.classList.remove('dragging');

    const incoming = splitGraphemes(text.replace(/\r\n?/g, '\n'));
    if (!incoming.length) return;

    const currentTotal = splitGraphemes(committedText).length;
    const room = Math.max(0, MAX_CHARS - currentTotal);
    if (room <= 0) return;
    const allowed = incoming.slice(0, room);

    const atEnd = caretIndex >= printedGraphemes.length && pendingQueue.length === 0;
    if (atEnd || pendingQueue.length > 0) {
      committedText = committedText + allowed.join('');
      if (allowed.length === 1 && pendingQueue.length === 0) {
        const ch = allowed[0];
        appendStampedChar(ch);
        if (ch !== '\n') triggerStrikeFX(ch === ' ' ? 'space' : 'char');
      } else {
        pendingQueue.push(...allowed);
        if (!printTimer) drainPrintQueue();
      }
      syncTextareaFromState(true);
      scheduleSave();
      return;
    }

    // Mid-document insertion
    const before = printedGraphemes.slice(0, caretIndex);
    const after = printedGraphemes.slice(caretIndex);
    printedGraphemes = [...before, ...allowed, ...after];
    const stampAt = caretIndex + allowed.length - 1;
    caretIndex += allowed.length;
    committedText = printedGraphemes.join('');
    syncTextareaFromState();
    renderFullSheet(stampAt);
    const lastCh = allowed[allowed.length - 1];
    if (lastCh === '\n') triggerReturnFX();
    else triggerStrikeFX(lastCh === ' ' ? 'space' : 'char');
    scheduleSave();
  }

  function backspaceAtCaret() {
    cancelReplay();
    flushPendingQueueNow();
    userScrollOffset = 0;

    if (pyBuf.length > 0) {
      pyBuf = pyBuf.slice(0, -1);
      queryPinyin(pyBuf);
      renderFullSheet();
      playTypeSound('back');
      strikeEnergy = Math.max(strikeEnergy, 0.3);
      kickRender();
      return;
    }

    if (caretIndex <= 0 || printedGraphemes.length === 0) {
      playTypeSound('back');
      return;
    }
    printedGraphemes.splice(caretIndex - 1, 1);
    caretIndex--;
    committedText = printedGraphemes.join('');
    syncTextareaFromState();
    renderFullSheet();
    playTypeSound('back');
    strikeEnergy = Math.max(strikeEnergy, 0.35);
    kickRender();
    scheduleSave();
  }

  function moveCaret(delta) {
    cancelReplay();
    flushPendingQueueNow();
    if (pyBuf) commitRawPinyin();
    const next = clamp(caretIndex + delta, 0, printedGraphemes.length);
    if (next === caretIndex) return;
    caretIndex = next;
    userScrollOffset = 0;
    syncTextareaFromState();
    renderFullSheet();
    playTypeSound('back');
    strikeEnergy = Math.max(strikeEnergy, 0.22);
    kickRender();
  }

  /* ==================== BUILT-IN PINYIN IME ENGINE ==================== */
  function queryPinyin(buf) {
    if (!buf) {
      pyCands = [];
      renderCandBar();
      return;
    }
    // Immediate local fallback while awaiting full host dictionary (<2ms)
    pyCands = fallbackCandidates(buf);
    renderCandBar();
    if (Cartridge.imeAvailable && Cartridge.imeQuery) {
      const id = ++imeReqId;
      Cartridge.imeQuery(buf, id);
    }
  }

  function commitCandidate(index) {
    const c = pyCands[index];
    if (!c) {
      commitRawPinyin();
      return;
    }
    const usedBuf = pyBuf;
    if (Cartridge.imeAvailable && Cartridge.imeLearn) {
      Cartridge.imeLearn(usedBuf, c.word, c.len);
    }
    pyBuf = pyBuf.slice(c.len);
    insertTextAtCaret(c.word);
    queryPinyin(pyBuf);
    if (pyBuf) renderFullSheet();
  }

  function commitRawPinyin() {
    if (!pyBuf) return;
    const raw = pyBuf;
    pyBuf = '';
    pyCands = [];
    renderCandBar();
    insertTextAtCaret(raw);
  }

  function renderCandBar() {
    const frag = document.createDocumentFragment();
    if (pyBuf) {
      if (pyCands.length > 0) {
        pyCands.slice(0, 24).forEach((c, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cand-btn' + (idx === 0 ? ' first' : '');
          btn.dataset.cand = String(idx);
          btn.textContent = c.word;
          frag.appendChild(btn);
        });
      }
      const rawBtn = document.createElement('button');
      rawBtn.type = 'button';
      rawBtn.className = 'cand-btn' + (pyCands.length === 0 ? ' first' : ' punct');
      rawBtn.dataset.candRaw = '1';
      rawBtn.textContent = pyBuf;
      frag.appendChild(rawBtn);
    } else {
      for (const p of QUICK_PUNCTS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cand-btn punct';
        btn.dataset.punct = p;
        btn.textContent = p;
        frag.appendChild(btn);
      }
    }
    kbCandsEl.replaceChildren(frag);
    kbCandsEl.scrollLeft = 0;

    // Update spacebar label smoothly
    const sp = kbBodyEl.querySelector('[data-k="space"]');
    if (sp) sp.textContent = pyBuf ? '选词' : (langZh ? '空格' : 'space');
  }

  /* ==================== BUILT-IN BOUTIQUE DARK KEYBOARD RENDER ==================== */
  function makeKey(label, code, extraClass = '') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'k' + (extraClass ? ' ' + extraClass : '');
    btn.dataset.k = code;
    btn.innerHTML = label;
    return btn;
  }

  function renderKeyboard() {
    kbBodyEl.innerHTML = '';

    if (kbLayer === 'emoji') {
      const grid = document.createElement('div');
      grid.className = 'kb-emoji-grid';
      for (const emo of EMOJIS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'k-emo';
        b.dataset.emo = emo;
        b.textContent = emo;
        grid.appendChild(b);
      }
      const foot = document.createElement('div');
      foot.className = 'kb-emoji-foot';
      foot.append(
        makeKey('ABC', 'alpha', 'fn w-num'),
        makeKey('<span class="lang-dot' + (langZh ? '' : ' en') + '"></span>' + (langZh ? '中' : 'EN'), 'lang', 'fn w-lang'),
        makeKey(ICON_EMOJI, 'emoji', 'fn w-emo active'),
        makeKey(langZh ? '空格' : 'space', 'space', 'w-space'),
        makeKey(ICON_BACK, 'back', 'fn w-del'),
        makeKey(ICON_RET, 'enter', 'fn w-ret')
      );
      kbBodyEl.append(grid, foot);
      renderCandBar();
      return;
    }

    const rows = kbLayer === 'sym'
      ? [
          ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
          ['，', '。', '？', '！', '：', '；', '“', '”', '（', '）'],
          ['、', '—', '…', '~', '·', '@', '#', '/'],
        ]
      : [
          ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
          ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
          ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
        ];

    // Row 1
    const r1 = document.createElement('div');
    r1.className = 'kb-row';
    for (const ch of rows[0]) {
      const disp = (kbLayer === 'alpha' && kbShift && !langZh) ? ch.toUpperCase() : ch;
      r1.appendChild(makeKey(disp, 'ch:' + disp));
    }

    // Row 2
    const r2 = document.createElement('div');
    r2.className = 'kb-row' + (kbLayer === 'alpha' ? ' inset' : '');
    for (const ch of rows[1]) {
      const disp = (kbLayer === 'alpha' && kbShift && !langZh) ? ch.toUpperCase() : ch;
      r2.appendChild(makeKey(disp, 'ch:' + disp));
    }

    // Row 3
    const r3 = document.createElement('div');
    r3.className = 'kb-row';
    if (kbLayer === 'alpha') {
      r3.appendChild(makeKey(ICON_SHIFT, 'shift', 'fn w-shift' + (kbShift ? ' active' : '')));
    }
    for (const ch of rows[2]) {
      const disp = (kbLayer === 'alpha' && kbShift && !langZh) ? ch.toUpperCase() : ch;
      r3.appendChild(makeKey(disp, 'ch:' + disp));
    }
    r3.appendChild(makeKey(ICON_BACK, 'back', 'fn w-del'));

    // Row 4
    const r4 = document.createElement('div');
    r4.className = 'kb-row';
    r4.append(
      makeKey(kbLayer === 'sym' ? 'ABC' : '123', kbLayer === 'sym' ? 'alpha' : 'sym', 'fn w-num'),
      makeKey('<span class="lang-dot' + (langZh ? '' : ' en') + '"></span>' + (langZh ? '中' : 'EN'), 'lang', 'fn w-lang'),
      makeKey(ICON_EMOJI, 'emoji', 'fn w-emo'),
      makeKey(pyBuf ? '选词' : (langZh ? '空格' : 'space'), 'space', 'w-space'),
      makeKey(ICON_RET, 'enter', 'fn w-ret')
    );

    kbBodyEl.append(r1, r2, r3, r4);
    renderCandBar();
  }

  let backHoldTimer = 0, backRepeatTimer = 0;
  function stopBackRepeat() {
    clearTimeout(backHoldTimer);
    clearInterval(backRepeatTimer);
    backHoldTimer = 0;
    backRepeatTimer = 0;
  }

  function handleVirtualKey(code) {
    ensureAudio();
    closePopover();

    if (code === 'shift') {
      if (langZh) {
        // Quick toggle to EN uppercase when Shift tapped in zh mode
        if (pyBuf) commitRawPinyin();
        langZh = false;
        kbShift = true;
      } else {
        kbShift = !kbShift;
      }
      playTypeSound('pinyin');
      renderKeyboard();
      return;
    }

    if (code === 'lang') {
      if (pyBuf) commitRawPinyin();
      langZh = !langZh;
      kbShift = false;
      if (kbLayer === 'emoji') kbLayer = 'alpha';
      playTypeSound('pinyin');
      renderKeyboard();
      scheduleSave();
      return;
    }

    if (code === 'sym' || code === 'alpha' || code === 'emoji') {
      if (pyBuf) commitRawPinyin();
      kbLayer = (code === 'emoji' && kbLayer === 'emoji') ? 'alpha' : code;
      playTypeSound('pinyin');
      renderKeyboard();
      return;
    }

    if (code === 'back') {
      backspaceAtCaret();
      return;
    }

    if (code === 'space') {
      if (pyBuf) {
        if (pyCands.length > 0) commitCandidate(0);
        else commitRawPinyin();
      } else {
        insertTextAtCaret(' ');
      }
      return;
    }

    if (code === 'enter') {
      if (pyBuf) {
        commitRawPinyin();
      } else {
        insertTextAtCaret('\n');
      }
      return;
    }

    if (code.startsWith('ch:')) {
      const ch = code.slice(3);
      if (kbLayer === 'alpha' && langZh && /^[a-z]$/i.test(ch)) {
        cancelReplay();
        flushPendingQueueNow();
        userScrollOffset = 0;
        if (pyBuf.length < 28) {
          pyBuf += ch.toLowerCase();
          queryPinyin(pyBuf);
          renderFullSheet();
          playTypeSound('pinyin');
          strikeEnergy = Math.max(strikeEnergy, 0.34);
          kickRender();
        }
        return;
      }
      insertTextAtCaret(ch);
      if (kbShift) {
        kbShift = false;
        renderKeyboard();
      }
    }
  }

  kbBodyEl.addEventListener('pointerdown', ev => {
    const keyBtn = ev.target.closest('.k, .k-emo');
    if (!keyBtn) return;
    ev.preventDefault();
    keyBtn.classList.add('down');
    setTimeout(() => keyBtn.classList.remove('down'), 110);

    if (keyBtn.dataset.emo) {
      ensureAudio();
      closePopover();
      if (pyBuf) commitRawPinyin();
      insertTextAtCaret(keyBtn.dataset.emo);
      return;
    }
    const code = keyBtn.dataset.k;
    if (!code) return;
    handleVirtualKey(code);
    if (code === 'back') {
      stopBackRepeat();
      backHoldTimer = setTimeout(() => {
        backRepeatTimer = setInterval(() => backspaceAtCaret(), 68);
      }, 360);
    }
  });

  window.addEventListener('pointerup', stopBackRepeat);
  window.addEventListener('pointercancel', stopBackRepeat);

  kbCandsEl.addEventListener('pointerdown', ev => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    ensureAudio();
    if (btn.dataset.cand !== undefined) {
      ev.preventDefault();
      commitCandidate(Number(btn.dataset.cand));
    } else if (btn.dataset.candRaw) {
      ev.preventDefault();
      commitRawPinyin();
    } else if (btn.dataset.punct) {
      ev.preventDefault();
      insertTextAtCaret(btn.dataset.punct);
    }
  });

  kbToolsEl.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-tool]');
    if (!btn) return;
    ev.stopPropagation();
    ensureAudio();
    const t = btn.dataset.tool;
    if (t === 'left') moveCaret(-1);
    else if (t === 'right') moveCaret(1);
    else if (t === 'syskb') {
      if (pyBuf) commitRawPinyin();
      try { inputEl.focus({ preventScroll: true }); } catch { inputEl.focus(); }
    }
  });

  /* ==================== NATIVE TEXTAREA / HARDWARE KEYBOARD SYNC ==================== */
  function handleNativeInputSync(newRaw) {
    cancelReplay();
    userScrollOffset = 0;
    paperScrollEl.classList.remove('dragging');
    if (pyBuf) { pyBuf = ''; pyCands = []; renderCandBar(); }

    const clipped = clipText(newRaw);
    if (clipped !== inputEl.value) {
      const sel = Math.min(inputEl.selectionEnd ?? clipped.length, clipped.length);
      inputEl.value = clipped;
      try { inputEl.setSelectionRange(sel, sel); } catch {}
    }
    if (clipped === committedText) return;

    const prevCommitted = committedText;
    committedText = clipped;
    const prevG = splitGraphemes(prevCommitted);
    const nextG = splitGraphemes(clipped);
    const isEndAppend = nextG.length > prevG.length && clipped.startsWith(prevCommitted);

    if (isEndAppend) {
      const added = nextG.slice(prevG.length);
      if (added.length === 1 && pendingQueue.length === 0) {
        const ch = added[0];
        appendStampedChar(ch);
        if (ch !== '\n') triggerStrikeFX(ch === ' ' ? 'space' : 'char');
      } else if (added.length > 180) {
        clearTimeout(printTimer);
        printTimer = 0;
        pendingQueue = [];
        printedGraphemes = nextG.slice(0, nextG.length - 10);
        caretIndex = printedGraphemes.length;
        renderFullSheet();
        pendingQueue.push(...nextG.slice(nextG.length - 10));
        drainPrintQueue();
      } else {
        pendingQueue.push(...added);
        if (!printTimer) drainPrintQueue();
      }
      scheduleSave();
      return;
    }

    clearTimeout(printTimer);
    printTimer = 0;
    pendingQueue = [];
    const deleted = nextG.length < prevG.length;
    let insertedIdx = -1;
    if (!deleted && nextG.length > prevG.length) {
      let k = 0;
      while (k < prevG.length && prevG[k] === nextG[k]) k++;
      insertedIdx = k;
    }
    printedGraphemes = nextG;
    const pos = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : clipped.length;
    caretIndex = splitGraphemes(clipped.slice(0, pos)).length;
    renderFullSheet(insertedIdx);
    if (deleted) {
      playTypeSound('back');
      strikeEnergy = Math.max(strikeEnergy, 0.35);
      kickRender();
    } else if (insertedIdx >= 0) {
      const ch = nextG[insertedIdx];
      triggerStrikeFX(ch === ' ' ? 'space' : 'char');
    }
    scheduleSave();
  }

  inputEl.addEventListener('compositionstart', () => {
    cancelReplay();
    ensureAudio();
    composing = true;
    compText = '';
    flushPendingQueueNow();
  });

  inputEl.addEventListener('compositionupdate', ev => {
    composing = true;
    compText = typeof ev.data === 'string' ? ev.data : '';
    renderFullSheet();
    playTypeSound('pinyin');
    strikeEnergy = Math.max(strikeEnergy, 0.32);
    kickRender();
  });

  inputEl.addEventListener('compositionend', () => {
    composing = false;
    compText = '';
    handleNativeInputSync(inputEl.value);
  });

  inputEl.addEventListener('input', ev => {
    ensureAudio();
    if (composing || ev.isComposing) {
      const val = inputEl.value;
      if (val.startsWith(committedText)) {
        compText = val.slice(committedText.length);
        renderFullSheet();
        playTypeSound('pinyin');
        strikeEnergy = Math.max(strikeEnergy, 0.28);
        kickRender();
      }
      return;
    }
    handleNativeInputSync(inputEl.value);
  });

  for (const evt of ['keyup', 'select', 'focus', 'pointerup']) {
    inputEl.addEventListener(evt, () => {
      if (!syncingInput && !composing && pendingQueue.length === 0 && !replayActive && !pyBuf) {
        const pos = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : inputEl.value.length;
        caretIndex = splitGraphemes(inputEl.value.slice(0, pos)).length;
        renderFullSheet();
      }
    });
  }

  /* ==================== STAGE TOUCH, CARET PICK & PAPER DRAG ==================== */
  let touchStartY = 0, touchStartX = 0, startScroll = 0, isDraggingPaper = false, suppressClickUntil = 0;

  stageEl.addEventListener('pointerdown', ev => {
    if (ev.target.closest('.hud')) return;
    ensureAudio();
    closePopover();
    touchStartY = ev.clientY;
    touchStartX = ev.clientX;
    startScroll = userScrollOffset;
    isDraggingPaper = false;
  });

  stageEl.addEventListener('pointermove', ev => {
    if (!(ev.buttons & 1) && ev.pointerType === 'mouse') return;
    if (touchStartY === 0 && touchStartX === 0) return;
    const dy = ev.clientY - touchStartY;
    const dx = ev.clientX - touchStartX;
    if (!isDraggingPaper && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      isDraggingPaper = true;
      paperScrollEl.classList.add('dragging');
    }
    if (isDraggingPaper) {
      const sheetH = sheetEl.offsetHeight;
      const maxDown = Math.max(0, sheetH - 36);
      userScrollOffset = clamp(startScroll + dy, -36, maxDown);
      sheetY = targetSheetY + userScrollOffset;
      paperScrollEl.style.setProperty('--sheet-y', sheetY + 'px');
    }
  });

  stageEl.addEventListener('pointerup', () => {
    if (isDraggingPaper) suppressClickUntil = performance.now() + 260;
    isDraggingPaper = false;
    touchStartY = 0;
    touchStartX = 0;
    paperScrollEl.classList.remove('dragging');
  });

  stageEl.addEventListener('click', ev => {
    if (ev.target.closest('.hud')) return;
    if (performance.now() < suppressClickUntil) return;
    ensureAudio();
    closePopover();

    const chEl = ev.target.closest('[data-idx]');
    if (chEl && !replayActive && pendingQueue.length === 0) {
      if (pyBuf) commitRawPinyin();
      const gIdx = Number(chEl.dataset.idx);
      if (Number.isInteger(gIdx)) {
        const rect = chEl.getBoundingClientRect();
        const after = ev.clientX > rect.left + rect.width * 0.52;
        caretIndex = clamp(gIdx + (after ? 1 : 0), 0, printedGraphemes.length);
        userScrollOffset = 0;
        syncTextareaFromState();
        renderFullSheet();
        playTypeSound('back');
      }
    }

    // Only auto-focus hidden native input (popping iOS system keyboard) when built-in lower keyboard is hidden!
    if (!kbVisible) {
      try { inputEl.focus({ preventScroll: true }); } catch { inputEl.focus(); }
    }
  });

  const unlockOnce = () => ensureAudio();
  document.addEventListener('touchstart', unlockOnce, { passive: true, capture: true });
  document.addEventListener('keydown', unlockOnce, { capture: true });

  /* ==================== HOST POSTURE & IME MESSAGES ==================== */
  function applyHostPosture(p) {
    if (!p) return;
    hostPosture = p;
    const isHalf = !!p.halfFolded || (p.posture === 'half' && p.axis === 'horizontal');
    rootEl.dataset.posture = isHalf ? 'half' : 'flat';
    if (isHalf && !kbVisible) {
      kbVisible = true;
      syncControlsUI();
    }
    const totalH = rootEl.clientHeight || window.innerHeight;
    if (isHalf && Number.isFinite(p.foldStart) && Number.isFinite(p.foldEnd) && totalH > 320) {
      const upperPx = clamp(Math.round(p.foldStart), 150, totalH - 175);
      const gapPx = clamp(Math.round(p.foldEnd - p.foldStart), 4, 28);
      rootEl.style.setProperty('--upper-h', upperPx + 'px');
      rootEl.style.setProperty('--hinge-h', gapPx + 'px');
    } else {
      rootEl.style.setProperty('--upper-h', '52%');
      rootEl.style.setProperty('--hinge-h', '5px');
    }
    syncViewport();
  }

  window.addEventListener('message', ev => {
    const data = ev.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'duo-posture') {
      applyHostPosture(data);
    } else if (data.type === 'duo-ime-result') {
      if (data.id === imeReqId && data.buf === pyBuf && Array.isArray(data.items) && data.items.length > 0) {
        pyCands = data.items;
        renderCandBar();
      }
    }
  });

  /* ==================== HUD & POPOVER CONTROLS ==================== */
  function syncControlsUI() {
    rootEl.dataset.lit = lit ? '1' : '0';
    rootEl.dataset.tone = tone;
    rootEl.dataset.kb = kbVisible ? '1' : '0';
    lampPillBtn.setAttribute('aria-pressed', String(lit));
    lampPopBtn.setAttribute('aria-pressed', String(lit));
    lampPopBtn.textContent = lit ? '点亮中' : '已熄灯';

    soundHudBtn.setAttribute('aria-pressed', String(soundOn));
    soundHudBtn.innerHTML = soundOn ? ICON_SOUND_ON : ICON_SOUND_OFF;
    soundPopBtn.setAttribute('aria-pressed', String(soundOn));
    soundPopBtn.textContent = soundOn ? '咔哒 · 开' : '静音';

    kbPopBtn.setAttribute('aria-pressed', String(kbVisible));
    kbPopBtn.textContent = kbVisible ? '已开启' : '全屏纸面';

    for (const btn of toneBtns) btn.classList.toggle('on', btn.dataset.tone === tone);
    kickRender();
  }

  function setPopover(open) {
    popoverOpen = !!open;
    popoverEl.classList.toggle('open', popoverOpen);
    moreBtn.setAttribute('aria-expanded', String(popoverOpen));
    if (!popoverOpen) disarmClear();
  }

  function closePopover() {
    if (popoverOpen) setPopover(false);
  }

  function disarmClear() {
    clearArmed = false;
    clearTimeout(clearArmTimer);
    clearBtn.classList.remove('confirm');
    clearBtn.textContent = '换一张纸';
  }

  function toggleLamp() {
    ensureAudio();
    lit = !lit;
    playTypeSound('pinyin');
    syncControlsUI();
    scheduleSave();
  }

  function toggleSound() {
    soundOn = !soundOn;
    if (soundOn) { ensureAudio(); playTypeSound('char'); }
    syncControlsUI();
    scheduleSave();
  }

  function startReplay() {
    ensureAudio();
    closePopover();
    clearTimeout(printTimer);
    printTimer = 0;
    pendingQueue = [];
    pyBuf = '';
    pyCands = [];
    renderCandBar();
    userScrollOffset = 0;

    const sourceText = committedText.trim() ? committedText : DEMO_TEXT;
    const gs = splitGraphemes(sourceText);
    committedText = sourceText;
    printedGraphemes = [];
    caretIndex = 0;
    lastLineY = null;
    replayActive = true;
    renderFullSheet();
    pendingQueue = gs.slice();
    printTimer = setTimeout(drainPrintQueue, 120);
  }

  lampPillBtn.addEventListener('click', ev => { ev.stopPropagation(); toggleLamp(); });
  lampPopBtn.addEventListener('click', ev => { ev.stopPropagation(); toggleLamp(); });
  soundHudBtn.addEventListener('click', ev => { ev.stopPropagation(); toggleSound(); });
  soundPopBtn.addEventListener('click', ev => { ev.stopPropagation(); toggleSound(); });
  kbPopBtn.addEventListener('click', ev => {
    ev.stopPropagation();
    ensureAudio();
    if (pyBuf) commitRawPinyin();
    kbVisible = !kbVisible;
    playTypeSound('pinyin');
    syncControlsUI();
    scheduleSave();
    requestAnimationFrame(syncViewport);
  });

  moreBtn.addEventListener('click', ev => {
    ev.stopPropagation();
    ensureAudio();
    const opening = !popoverOpen;
    setPopover(opening);
    if (opening) playTypeSound('pinyin');
  });

  for (const btn of toneBtns) {
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      ensureAudio();
      tone = btn.dataset.tone;
      if (!lit) lit = true;
      playTypeSound('pinyin');
      syncControlsUI();
      scheduleSave();
    });
  }

  replayBtn.addEventListener('click', ev => { ev.stopPropagation(); startReplay(); });

  clearBtn.addEventListener('click', ev => {
    ev.stopPropagation();
    ensureAudio();
    if (!clearArmed) {
      clearArmed = true;
      clearBtn.classList.add('confirm');
      clearBtn.textContent = '再点确认清空';
      clearArmTimer = setTimeout(disarmClear, 2600);
      return;
    }
    disarmClear();
    cancelReplay();
    committedText = '';
    pyBuf = '';
    pyCands = [];
    renderCandBar();
    printedGraphemes = [];
    caretIndex = 0;
    lastLineY = null;
    userScrollOffset = 0;
    syncTextareaFromState();
    renderFullSheet();
    triggerReturnFX();
    closePopover();
    saveNow();
  });

  document.addEventListener('pointerdown', ev => {
    if (popoverOpen && !ev.target.closest('.popover') && !ev.target.closest('.more-btn')) {
      closePopover();
    }
  });

  /* ==================== 60FPS LIGHT, SHADOW & CARRIAGE PHYSICS ==================== */
  function applyCarriageCSS(x) {
    rootEl.style.setProperty('--cx', x.toFixed(2) + 'px');
    rootEl.style.setProperty('--lamp-on', lampLevel.toFixed(3));
  }

  function kickRender() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function renderFrame(ts) {
    rafId = 0;
    if (!stageW || !stageH) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (reducedMotion.matches || curX === null) {
      curX = targetX;
      velX = 0;
    } else {
      const force = (targetX - curX) * 235;
      velX = (velX + force * dt) * Math.exp(-26 * dt);
      curX += velX * dt;
      if (Math.abs(targetX - curX) < 0.15 && Math.abs(velX) < 1.2) { curX = targetX; velX = 0; }
    }

    const targetLamp = lit ? 1 : 0;
    lampLevel += (targetLamp - lampLevel) * Math.min(1, dt * 11);
    if (Math.abs(targetLamp - lampLevel) < 0.002) lampLevel = targetLamp;

    strikeEnergy *= Math.exp(-dt * 12.5);
    if (strikeEnergy < 0.003) strikeEnergy = 0;
    returnEnergy *= Math.exp(-dt * 5.8);
    if (returnEnergy < 0.003) returnEnergy = 0;

    applyCarriageCSS(curX);

    const p = TONE_PROFILES[tone] || TONE_PROFILES.ivory;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, stageW, stageH);

    const ambScale = lit ? 1 : (tone === 'read' ? 0.30 : 0.80);
    const cR = Math.round(p.ambCenter[0] * ambScale);
    const cG = Math.round(p.ambCenter[1] * ambScale);
    const cB = Math.round(p.ambCenter[2] * ambScale);
    const eR = Math.round(p.ambEdge[0] * ambScale);
    const eG = Math.round(p.ambEdge[1] * ambScale);
    const eB = Math.round(p.ambEdge[2] * ambScale);

    const ambFocusX = stageW * 0.5 + (curX - stageW * 0.5) * 0.28 * lampLevel;
    const vignette = lctx.createRadialGradient(
      ambFocusX, stageH * 0.78, stageW * 0.08,
      stageW * 0.5, stageH * 0.36, Math.max(stageW, stageH) * 0.92
    );
    vignette.addColorStop(0, `rgb(${cR},${cG},${cB})`);
    vignette.addColorStop(1, `rgb(${eR},${eG},${eB})`);
    lctx.fillStyle = vignette;
    lctx.fillRect(0, 0, stageW, stageH);

    if (lampLevel > 0.005) {
      const breath = reducedMotion.matches ? 0 : Math.sin(ts * 0.0022) * 0.014;
      const surge = strikeEnergy * 0.09 + returnEnergy * 0.055;
      const coneAlpha = clamp(lampLevel * (tone === 'read' ? 0.38 : 0.95 + breath + surge), 0, 1);

      const sprite = buildConeSprite(tone);
      const coneH = Math.max(210, stageH * 1.18);
      const coneW = Math.max(stageW * 1.65, coneH * 2.9 * (1 + strikeEnergy * 0.025));

      lctx.save();
      lctx.globalCompositeOperation = 'lighter';
      lctx.globalAlpha = coneAlpha;
      lctx.drawImage(sprite, curX - coneW * 0.5, stageH - coneH + 4, coneW, coneH);

      const normX = curX / stageW;
      if (normX < 0.26 || normX > 0.74) {
        const edgeStrength = (normX < 0.26 ? (0.26 - normX) : (normX - 0.74)) / 0.26;
        const wallX = normX < 0.26 ? 0 : stageW;
        const bounce = lctx.createRadialGradient(wallX, stageH * 0.74, 8, wallX, stageH * 0.62, stageW * 0.36);
        bounce.addColorStop(0, `rgba(${p.coneMid[0]},${p.coneMid[1]},${p.coneMid[2]},${(0.16 * edgeStrength * lampLevel).toFixed(3)})`);
        bounce.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = bounce;
        lctx.fillRect(0, 0, stageW, stageH);
      }

      if (tone !== 'read') {
        lctx.globalCompositeOperation = 'source-over';
        const shadowH = 28 + strikeEnergy * 12;
        const shGrad = lctx.createLinearGradient(curX, stageH, curX, stageH - shadowH);
        shGrad.addColorStop(0, `rgba(26,24,22,${(0.14 * lampLevel).toFixed(3)})`);
        shGrad.addColorStop(1, 'rgba(26,24,22,0)');
        lctx.fillStyle = shGrad;
        lctx.beginPath();
        lctx.moveTo(curX - 3.2, stageH);
        lctx.lineTo(curX - 7.2, stageH - shadowH);
        lctx.lineTo(curX + 7.2, stageH - shadowH);
        lctx.lineTo(curX + 3.2, stageH);
        lctx.closePath();
        lctx.fill();
      }
      lctx.restore();
    }

    bctx.clearRect(0, 0, stageW, stageH);
    if (lampLevel > 0.005) {
      const [br, bg, bb] = p.bloom;
      const bAlpha = (p.bloomAlpha + strikeEnergy * 0.12) * lampLevel;
      const haloR = Math.max(66, Math.min(stageH * 0.34, 124));
      const halo = bctx.createRadialGradient(curX, stageH + 3, 2, curX, stageH - 8, haloR);
      halo.addColorStop(0, `rgba(${br},${bg},${bb},${bAlpha.toFixed(3)})`);
      halo.addColorStop(0.38, `rgba(${br},${bg},${bb},${(bAlpha * 0.36).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
      bctx.fillStyle = halo;
      bctx.fillRect(curX - haloR, stageH - haloR - 10, haloR * 2, haloR + 14);

      if (strikeEnergy > 0.04) {
        const sr = 22 + (1 - strikeEnergy) * 15;
        const spark = bctx.createRadialGradient(curX, stageH - 18, 1, curX, stageH - 18, sr);
        spark.addColorStop(0, `rgba(${br},${bg},${bb},${(strikeEnergy * 0.25 * lampLevel).toFixed(3)})`);
        spark.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
        bctx.fillStyle = spark;
        bctx.fillRect(curX - sr, stageH - 18 - sr, sr * 2, sr * 2);
      }
    }

    const settling =
      Math.abs(targetX - curX) > 0.15 || Math.abs(velX) > 1.2 ||
      Math.abs(targetLamp - lampLevel) > 0.002 ||
      strikeEnergy > 0.003 || returnEnergy > 0.003;

    if (settling) {
      rafId = requestAnimationFrame(renderFrame);
    } else if (lit && !reducedMotion.matches && !document.hidden) {
      setTimeout(() => { if (!rafId && lit && !document.hidden) kickRender(); }, 60);
    }
  }

  /* ==================== VIEWPORT & HINGE SYNC ==================== */
  function syncViewport() {
    const vv = window.visualViewport;
    if (!kbVisible && vv && vv.height >= 180 && vv.height < window.innerHeight - 24) {
      rootEl.style.height = Math.round(vv.height) + 'px';
      window.scrollTo(0, 0);
    } else {
      rootEl.style.height = '100%';
    }
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    if (!w || !h) return;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== stageW || h !== stageH || nextDpr !== dpr) {
      stageW = w;
      stageH = h;
      dpr = nextDpr;
      lightCanvas.width = Math.round(w * dpr);
      lightCanvas.height = Math.round(h * dpr);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bloomCanvas.width = Math.round(w * dpr);
      bloomCanvas.height = Math.round(h * dpr);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paperScrollEl.classList.add('instant');
      measureAndAim(false);
      requestAnimationFrame(() => paperScrollEl.classList.remove('instant'));
    }
  }

  new ResizeObserver(syncViewport).observe(stageEl);
  new ResizeObserver(() => applyHostPosture(hostPosture)).observe(rootEl);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kickRender(); });
  window.addEventListener('pagehide', () => { if (audioCtx) audioCtx.close().catch(() => {}); }, { once: true });

  /* ==================== INIT ==================== */
  syncTextareaFromState();
  renderKeyboard();
  syncControlsUI();
  renderFullSheet();
  applyHostPosture(hostPosture);
})();
