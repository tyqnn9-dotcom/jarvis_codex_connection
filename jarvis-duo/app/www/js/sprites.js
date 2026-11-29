/* Pixel sprites rendered as crisp SVG. */
(function () {
  function spr(rows, pal, s, eyeChar) {
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    let r = '';
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch !== '.' && pal[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[ch]}"${ch === eyeChar ? ' class="eye"' : ''}/>`;
      });
    });
    return `<svg class="spr" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${r}</svg>`;
  }
  const ROBOT = [
    ".......yy.......", "........k.......", "..kkkkkkkkkkkk..", ".kssssssssssssk.", ".ksddddddddddsk.",
    ".ksdccddddccdsk.", ".ksdccddddccdsk.", ".ksddddddddddsk.", ".ksddpddddpddsk.", ".ksdddppppdddsk.",
    ".ksddddddddddsk.", ".kssssssssssssk.", "..kkkkkkkkkkkk..", "....kssssssk....", "...kkkkkkkkkk...",
  ];
  const ROBOT_WORK = ROBOT.map((r, i) => i === 8 ? ".ksddddddddddsk." : i === 9 ? ".ksddppppppddsk." : r);
  const ROBOT_ERR = ROBOT.map((r, i) => i === 5 ? ".ksdcdcddcdcdsk." : i === 6 ? ".ksddcddddcddsk." : i === 8 ? ".ksddddddddddsk." : i === 9 ? ".ksdddppppdddsk." : r);
  const RPAL = { k: '#0b0a14', s: '#d8cff0', d: '#1b2a4a', c: '#5ef2e0', p: '#ff5e8a', y: '#ffc94d' };
  const ICONS = {
    cat: ["k......k", "kk....kk", "kokkkkok", "kooooook", "koeooeok", "kooooook", "kooppook", ".kooook.", "..kkkk.."],
    tv: ["...k..k...", "....kk....", "kkkkkkkkkk", "kbbbbbbbgk", "kbccbbbbbk", "kbbbbbbbgk", "kbbbbbbbbk", "kkkkkkkkkk", "..k....k.."],
    printer: ["kkkkkkkkkk", "k........k", "k..kyyk..k", "k...kk...k", "k...o....k", "k..ooo...k", "k.ooooo..k", "kssssssssk", "kkkkkkkkkk"],
    cart: ["k.........", "kk........", "kkoooooook", ".koooooook", ".kooooook.", "..kooook..", "..kkkkkk..", "...k..k...", "...k..k..."],
    star: ["....k....", "...kyk...", "...kyk...", "kkkkyykkk", "kyyyyyyyk", ".kyyyyyk.", "..kyyyk..", ".kyk.kyk.", "kk.....kk"],
    bolt: ["....kkk", "...kyyk", "..kyyk.", ".kyyyk.", "kkkyyk.", "..kyk..", ".kyk...", ".kk....", "k......"],
    home: ["....k....", "...kpk...", "..kpppk..", ".kpppppk.", "kkkkkkkkk", ".kssssk..", ".ksbbsk..", ".ksbbsk..", ".kkkkkk.."],
    music: ["...kkkkk", "...kcccc", "...k...k", "...k...k", "...k...k", ".kkk.kkk", "kcck.kck", "kcck.kck", ".kk...k."],
    camera: ["..kkk.....", "kkkkkkkkkk", "kssssssssk", "ksskkkkssk", "kskccccksk", "kskccccksk", "ksskkkkssk", "kssssssssk", "kkkkkkkkkk"],
    phone: ["kkkkkk", "kddddk", "kdccdk", "kddddk", "kddddk", "kddddk", "kddddk", "kkggkk"],
    pad: ["kkkkkkkkkk", "kddddddddk", "kdccddddddk".slice(0, 10), "kddddddddk", "kddddddddk", "kkkkgkkkkk"],
    pc: ["kkkkkkkkkk", "kddddddddk", "kdccddddkk", "kddddddddk", "kkkkkkkkkk", "....kk....", "..kkkkkk.."],
    heart: [".kk...kk.", "kppk.kppk", "kpppkpppk", "kpppppppk", ".kpppppk.", "..kpppk..", "...kpk...", "....k...."],
    coin: ["..kkkk..", ".kyyyyk.", "kyykkyyk", "kyykyyyk", "kyykyyyk", "kyykkyyk", ".kyyyyk.", "..kkkk.."],
    chat: ["kkkkkkkkk", "kccccccck", "kckkkkkck", "kccccccck", "kckkkccck", "kccccccck", "kkkkkkkkk", "..kk.....", ".k......."],
  };
  const IPAL = { k: '#160f25', o: '#ff8a3d', e: '#2a1a10', p: '#ff5e8a', b: '#2b3a6b', c: '#5ef2e0', g: '#ffc94d', y: '#ffc94d', s: '#6b6496', d: '#1b2a4a' };
  const DPAL = { k: '#0b0a14', c: '#5ef2e0', s: '#d8cff0', d: '#1b2a4a', g: '#ffc94d' };
  const BALL = ["..kkkk..", ".krrrrk.", "krwrrrrk", "krrrrrrk", "krrrrrrk", "krrrrrrk", ".krrrrk.", "..kkkk..", "...kk...", "...kk...", "...kk..."];
  const CHECK = ["....k", "...k.", "k.k..", ".k..."];
  const LOGO = ["..k..", ".kck.", "kccck", ".kck.", "..k.."];

  window.Sprites = {
    spr,
    robot: (s, mood) => spr(mood === 'work' ? ROBOT_WORK : mood === 'err' ? ROBOT_ERR : ROBOT, RPAL, s, 'c'),
    icon: (name, s) => spr(ICONS[name] || ICONS.star, IPAL, s || 3),
    device: (name, s) => spr(ICONS[name] || ICONS.pc, DPAL, s || 4),
    ball: s => spr(BALL, { k: '#19151c', r: '#e0303f', w: '#ffb3b9' }, s || 6),
    check: () => spr(CHECK, { k: '#0b1a0b' }, 2),
    logo: () => spr(LOGO, { k: '#ff5e8a', c: '#ffc94d' }, 3),
    iconNames: Object.keys(ICONS).filter(n => !['phone', 'pad', 'pc'].includes(n)),
  };
})();
