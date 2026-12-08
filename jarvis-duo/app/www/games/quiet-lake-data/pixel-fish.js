// Miniature natural-history plates. Draw at journal resolution and reuse the
// transparent plate for underwater sprites, tank animation and silhouettes.
const lakeFishPlates = new WeakMap();
function lakePixelFish(sp) {
  if (lakeFishPlates.has(sp)) return lakeFishPlates.get(sp);
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 108;
  const g = canvas.getContext('2d');
  const id = sp.id, shape = sp.f || 0, pattern = sp.p || 0, flags = sp.tr || 0;
  const [back, belly, fin, mark] = sp.c || ['#506a5e','#ebe4cc','#bb7740','#8a985e'];
  const cat = shape === 6 || shape === 7, eel = shape === 10, loach = shape === 11;
  const sturgeon = shape === 9, pike = id === 73 || id === 74, puffer = id === 95;
  const whiskers = cat && id !== 81, perch = shape === 4, trout = shape === 8;
  const sail = id === 48 || id === 77, snake = shape === 5 && !pike;
  const long = id === 19 || id === 44 || id === 97;
  const fry = id === 94;
  let seed = 277 + id * 137;
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function mix(a,b,t) {
    let rgb = '#';
    for (let i=1; i<7; i+=2) {
      const n=parseInt(a.slice(i,i+2),16), m=parseInt(b.slice(i,i+2),16);
      rgb += Math.round(n + (m-n)*t).toString(16).padStart(2,'0');
    }
    return rgb;
  }
  const ivory='#fff1c3', ink='#28231e', gold='#dfa54a';
  const edge=mix(back,ink,.62), shade=mix(back,ink,.33);
  const mid=mix(back,belly,.38), pearl=mix(belly,ivory,.38);
  const ray=mix(fin,ivory,.53), finInk=mix(fin,edge,.62);
  const accents=flags&128 ? fin : mix(fin,'#e69b57',.32);
  const spot=mix(mark,edge,.28);
  g.translate(whiskers ? 17 : 11,54);
  g.lineJoin='round';
  g.lineCap='round';
  function paint(path,c,stroke,width=1) {
    if (c) { g.fillStyle=c; g.fill(path); }
    if (stroke) { g.lineWidth=width; g.strokeStyle=stroke; g.stroke(path); }
  }
  function oval(x,y,rx,ry,c,stroke,w=1,rotation=0) {
    const p=new Path2D();
    p.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);
    paint(p,c,stroke,w);
  }
  function curve(x,y,cx,cy,b,d,color,w=1) {
    const p=new Path2D();
    p.moveTo(x,y); p.quadraticCurveTo(cx,cy,b,d);
    paint(p,null,color,w);
  }
  function wash(x,y,u,v,colors) {
    const grad=g.createLinearGradient(x,y,u,v);
    for(const [stop,color] of colors) grad.addColorStop(stop,color);
    return grad;
  }
  // Section depths, fore-shoulder, tail throat and bill form the silhouette.
  // Offset the dorsal and ventral ridges independently of the lateral line.
  const profiles = [
    [24,21,53,7,9],[30,28,58,6,7],[14,13,60,5,5],[23,21,52,6,7],
    [24,19,50,8,13],[13,11,54,7,9],[14,14,39,7,13],[16,14,48,5,10],
    [16,14,62,6,8],[14,12,64,6,3],[9,7,43,5,6],[10,9,44,5,6],
    [16,13,34,6,13],[8,7,55,4,4]
  ];
  const custom={
    2:[31,22,44,7,8],3:[21,20,56,8,9],4:[19,17,61,7,7],
    6:[18,15,53,8,10],7:[18,16,51,9,9],8:[20,18,50,6,12],9:[22,21,42,8,16],
    11:[24,25,60,6,7],12:[33,25,52,5,6],14:[16,14,61,6,5],
    19:[13,12,67,5,3],23:[15,13,43,5,6],26:[31,28,52,7,8],
    31:[19,17,54,8,9],36:[18,16,50,7,8],48:[24,22,40,6,8],
    51:[23,20,47,9,13],54:[19,17,44,8,13],55:[29,27,51,8,11],
    58:[17,14,39,6,11],60:[14,13,58,5,5],65:[18,16,32,7,13],
    68:[17,16,34,6,15],73:[12,10,62,6,4],74:[13,11,69,5,4],
    75:[19,15,56,8,10],77:[14,14,50,6,8],81:[16,15,39,7,11],
    84:[17,14,54,8,5],88:[7,6,34,4,5],93:[17,13,30,6,14],
    95:[28,35,46,6,12],96:[23,22,50,8,8],97:[12,10,47,3,4],
    98:[11,9,36,5,8],100:[18,16,55,7,8]
  };
  const [up,down,peak,neck,bill]=custom[id] || profiles[shape] || profiles[0];
  const length=eel?171:id===96?123:puffer?127:134;
  const slope=(id%5-2)*.019;
  function spine(x) {
    const t=x/length;
    if (eel) return 10*Math.sin(t*6.8-2.1)+3*Math.sin(t*10+1.6);
    if (loach) return -4*Math.sin(t*5.7-.4);
    if (sturgeon) return Math.max(0,25-x)*.27-Math.max(0,x-103)*.23;
    if (flags&32) return -Math.max(0,24-x)*.36+2*Math.sin(t*3);
    return Math.sin(t*4.8+id*.46)*1.7+slope*x;
  }
  function thickness(x,r,upper) {
    const hump=peak+(upper?0:7);
    const distance=x<hump ? (hump-x)/hump : (x-hump)/(length-hump);
    const start=x<hump ? bill : (eel ? .65 : neck);
    const arch=(1-Math.min(1,distance)**(upper?1.9:2.15));
    const tail= x<hump ? .83 : (eel?1.12:puffer?1.1:1.55);
    let value=start+(r-start)*arch**tail;
    if ((pike||sturgeon||long) && x<30) {
      value*=.34+.66*(x/30)**1.6;
      if(pike) value+=Math.max(0,12-x)*.16;
    } else if (x<20) {
      const muzzle=whiskers||snake ? .55 : eel||loach ? .42 : .26;
      value*=muzzle+(1-muzzle)*Math.sqrt(x/20);
    }
    if (id===12 && upper) value-=Math.sin(distance*Math.PI)*3;
    if (shape===6 && x>62 && !upper) value+=2*Math.sin((x-62)*.043);
    return value;
  }
  const top=x=>spine(x)-thickness(x,up,true);
  const low=x=>spine(x)+thickness(x,down,false);
  const body=new Path2D();
  body.moveTo(0,top(0)+.6);
  body.quadraticCurveTo(1,top(2),4,top(4));
  for (let x=5;x<=length;x++) body.lineTo(x,top(x));
  for (let x=length;x>=3;x--) body.lineTo(x,low(x));
  body.quadraticCurveTo(-2,low(0),0,spine(0)+.5); body.closePath();

  // A curved, ribbed membrane tapers away from the base of each fin.
  function membrane(path,x,y,tipX,tipY,baseColor,spread,amount=11) {
    paint(path,wash(x,y,tipX,tipY,[[0,finInk],[.33,baseColor],[.72,mix(baseColor,ivory,.36)],[1,ray]]),finInk,1.6);
    g.save(); g.clip(path);
    for(let i=0;i<=amount;i++) {
      const t=i/amount-.5;
      const x2=tipX+t*spread[0],y2=tipY+t*spread[1];
      const midX=(x+x2)/2+(y2-y)*.12, midY=(y+y2)/2-(x2-x)*.06;
      curve(x,y,midX,midY,x2,y2,finInk+'b8',.85);
      curve(x+.9,y+.6,midX+1,midY+.7,x2+1,y2+.8,ivory+'88',.64);
    }
    g.restore();
  }
  const yTail=spine(length);
  if(!eel) {
    const fork=sturgeon||id===96||pike?15:trout?6:10;
    const tailLen=whiskers?168:174;
    const wide=puffer?12:perch||shape===1||id===96?25:loach?13:18+(id%4);
    const round=snake||shape===6||shape===12||puffer||loach&&id!==92;
    const tail=new Path2D();
    tail.moveTo(length-6,yTail-neck+1);
    if (round) {
      tail.bezierCurveTo(length+10,yTail-neck,tailLen-3,yTail-wide-5,tailLen,yTail);
      tail.bezierCurveTo(tailLen-1,yTail+wide+4,length+10,yTail+neck,length-6,yTail+neck);
    } else {
      const hi=yTail-(sturgeon?29:id===96?33:wide), lo=yTail+(sturgeon?13:id===96?32:wide);
      tail.bezierCurveTo(length+10,yTail-neck,tailLen-15,hi+3,tailLen,hi);
      tail.bezierCurveTo(tailLen-1,hi+8,tailLen-fork,hi+11,tailLen-fork,yTail);
      tail.bezierCurveTo(tailLen-fork,lo-10,tailLen-(sturgeon?8:3),lo-7,tailLen-(sturgeon?8:2),lo);
      tail.bezierCurveTo(tailLen-18,lo-3,length+10,yTail+neck,length-6,yTail+neck);
    }
    tail.closePath();
    membrane(tail,length-7,yTail,tailLen+3,yTail,fin,[0,wide*3.4],20);
    if(id===64) curve(164,yTail-wide+1,176,yTail-wide-7,178,yTail-wide-20,edge,1.3);
  }
  function finBlade(x,y,dx,dy,breadth,color) {
    const p=new Path2D();
    p.moveTo(x,y);
    p.bezierCurveTo(x+dx*.22,y+dy*.78,x+dx*.69,y+dy*1.24,x+dx,y+dy);
    p.quadraticCurveTo(x+dx*.84,y+dy*.68,x+breadth,y+Math.sign(dy));
    p.closePath();
    membrane(p,x+1,y,x+dx,y+dy,color,[dx*.62,-dy*.86],8);
  }
  if(eel) {
    if(id!==88) for(let x=42;x<167;x++) {
      const h=Math.sin((x-42)/125*Math.PI)*4;
      curve(x,top(x)+1,x+1,top(x)-h,x+3,top(x)-h,x%3===0?finInk:ray,1);
      curve(x,low(x)-1,x+1,low(x)+h*.45,x+3,low(x)+h*.45,x%3===0?finInk:fin,1);
    }
  } else {
    const start=sturgeon||pike||puffer?90:perch||snake?32:cat?35:45+(id%5)*3;
    const end=perch||snake||shape===6?116:sail?104:Math.min(125,start+36+(id%4)*3);
    const dorsal=new Path2D();
    const rise=sail?Math.min(48-up,26):perch?11:snake||shape===6?6:loach?9:12+id%4;
    dorsal.moveTo(start-2,top(start)+5);
    if(perch||snake||shape===6) {
      const spacing=perch?5:3;
      for(let x=start;x<end-2;x+=spacing) {
        const height=rise*(.62+.35*Math.sin((x-start)/(end-start)*Math.PI));
        dorsal.lineTo(x+1,top(x)-height);
        dorsal.quadraticCurveTo(x+2,top(x)-height*.55,x+spacing,top(x+spacing)-height*.59);
      }
    } else if (sail) {
      dorsal.bezierCurveTo(start+1,top(start)-13,start+3,-45,start+13,-45);
      dorsal.bezierCurveTo(start+29,-45,end-9,top(end)-5,end,top(end)-1);
    } else {
      dorsal.bezierCurveTo(start+5,top(start)-5,start+6,top(start)-rise,start+15,top(start)-rise);
      dorsal.quadraticCurveTo(start+22,top(start)-rise+2,end,top(end)-1);
    }
    dorsal.lineTo(end,top(end)+5);
    for(let x=end;x>=start;x-=2)dorsal.lineTo(x,top(x)+4);
    dorsal.closePath();
    membrane(dorsal,start,top(start)+6,end-4,top(start)-rise,fin,[end-start+30,18],18);
    if(flags&4) finBlade(101,top(101)+1,12,-7,14,fin);
    if(!puffer&&!fry) finBlade(88,low(88)-2,21,9,14,accents);
    if(!sturgeon&&!loach&&!puffer&&!fry) finBlade(54,low(54)-2,id===96?43:22,id===23?17:11,13,accents);
  }

  const colorWash=wash(0,-up,0,down,[
    [0,shade],[.16,back],[.32,mix(back,mark,.22)],[.48,mid],
    [.62,mix(back,belly,.72)],[.81,pearl],[.94,belly],[1,mix(belly,fin,.32)]
  ]);
  paint(body,colorWash);
  g.save(); g.clip(body);
  if(eel||loach) for (let x=0;x<length;x++) {
    const height=low(x)-top(x);
    g.fillStyle=wash(x,top(x),x,low(x),[[0,shade],[.36,back],[.58,mid],[.77,pearl],[1,fin]]);
    g.fillRect(x,top(x)-1,1,height+2);
  }
  const ex=sturgeon?30:pike?27:long?21:cat?17:15;
  const cheek=ex+(perch||cat||puffer?20:15);
  const ey=spine(ex)+(id===8||id===9?2:-Math.min(5,up*.29));
  const mouth=spine(0)+1;
  const throat=mix(accents,'#e98055',.38);
  // Warm gill wash, a darker crown, and ochre flushing along the belly.
  oval(cheek-9,spine(cheek)+5,14,down*.53,throat+'66');
  const stripe=new Path2D();
  for(let x=0;x<=length;x++) stripe.lineTo(x,spine(x)-1.4);
  paint(stripe,null,ivory+'63',2);
  if(pattern===5 || pattern===8) {
    paint(stripe,null,(pattern===8?'#d6f0f2':mark)+'d9',id===79?7:4);
    paint(stripe,null,pearl+'72',.9);
  }
  if(pattern===1 || pattern===6 || id===5 || id===57) {
    for(let x=cheek-7;x<length;x+=id===48?27:pattern===6?14:18) {
      const h=top(x), end=spine(x)+(low(x)-spine(x))*(.4+random()*.42);
      const c=id===5?(x%3?back:mark):pattern===6?(x%4?mark:fin):spot;
      const p=new Path2D();
      const size=id===5?16:id===48?14:7+random()*4;
      p.moveTo(x,h-3);p.bezierCurveTo(x+size*.8,h+3,x-8,end-6,x-4,end);
      p.bezierCurveTo(x+size,end+2,x+size*.7,h+9,x+size,h-4);
      paint(p,c+'d4');
    }
  }
  if(pattern===3 || pattern===7 || id===5 || pattern===2 || trout) {
    const spots=pattern===2||trout?71:pattern===7?22:18;
    for(let i=0;i<spots;i++){
      const x=cheek-5+random()*(length-cheek+3);
      const y=top(x)+random()*(low(x)-top(x))*(trout ? .58 : .78);
      const r=(.55+random()*.72)*(pattern===2||trout?1.3:pattern===7?3.2:4.5);
      const color=trout&&i%7===0?throat:id===73?ivory:spot;
      if (pattern===7&&id!==73) oval(x,y,r+1,r*.8+1,mix(belly,mark,.3),color,1.5);
      else oval(x,y,r*1.2,r*.79,color+'cc',null,1,random()*1.8-1);
      if (pattern===3) oval(x+2,y+2,r*.8,r*.87,color+'8f');
    }
  }
  if (id===5) {
    for(const [x,y,rx,ry] of [[24,-8,8,8],[52,-5,9,14],[76,-8,16,8],[92,1,8,8],[106,-5,6,9]]) {
      oval(x,y,rx,ry,pearl+'eb',null,0,.4);
    }
  }
  if (id===79 || id===80 || id===75) {
    curve(26,4,65,1,122,-2,(id===79?'#f26373':'#ec773b')+'bf',4.5);
    curve(12,4,23,10,35,9,throat+'d9',3.2);
  }
  if(id===73||id===74) for(let i=0;i<15;i++) {
    const x=49+(i%8)*10, y=spine(x)-4+Math.floor(i/8)*7;
    oval(x,y,2.9,1.95,id===73?ivory+'d1':spot+'eb',null,0,-.3);
  }
  if(id===56 || id===55 || id===49 || id===51) for(let i=0;i<7;i++){
    const x=44+i*12;
    curve(x,top(x)-1,x-3,top(x)*.25,x+2,spine(x)+4,edge+'88',3+i%3);
  }
  // Overlapping hand-etched scallops and broken glints instead of a dot grid.
  if(!eel&&!cat&&!loach&&!sturgeon&&!fry&&!puffer) {
    const scale=shape===0||shape===1?5.3:4.1;
    for(let row=-5;row<=5;row++) for(let x=cheek+2+(row%2)*scale*.5;x<length-3;x+=scale) {
      const y=spine(x)+row*scale*.72;
      if(y<top(x)+1 || y>low(x)-3)continue;
      curve(x,y-2,x+3.8,y,x,y+2,edge+(random()<.5?'55':'37'),.8);
      curve(x+.7,y+.9,x+1.9,y+.2,x+2,y-1,random()<.25?'#fff4c6dc':'#fff3cd77',.88);
    }
  }
  for(let i=0;i<88;i++){
    const x=random()*length,y=top(x)+random()*(low(x)-top(x));
    g.fillStyle=random()<.47?edge+'4d':'#fff8da72';
    g.fillRect(Math.round(x),Math.round(y),i%4===0?2:1,1);
  }
  for(let x=7;x<length-5;x+=2){
    if(random()>.3)curve(x,top(x)+2,x+2,top(x+2)+2,x+3,top(x+3)+2,ivory+'82',.9);
    if(random()>.4)curve(x,low(x)-3,x+2,low(x+2)-3,x+4,low(x+4)-3,ivory+'a1',1.15);
  }
  if(sturgeon) for(let x=32;x<127;x+=9) {
    for(const y of [top(x)+2,spine(x),low(x)-2]) {
      const p=new Path2D();p.moveTo(x-3,y);p.lineTo(x+2,y-2.6);p.lineTo(x+5,y);p.lineTo(x+1,y+2);p.closePath();
      paint(p,mix(belly,back,.32),shade,.8);
      curve(x-2,y,x+1,y-2,x+3,y-1,ivory,.9);
    }
  }
  if(!eel&&!fry) {
    curve(cheek-4,top(cheek)+5,cheek+8,spine(cheek)+4,cheek-5,low(cheek)-3,shade,1.5);
    curve(cheek-5,top(cheek)+6,cheek+5,spine(cheek)+4,cheek-7,low(cheek)-4,pearl,1.1);
    curve(ex+5,ey+2,cheek-2,ey+1,cheek-4,spine(cheek)+7,finInk+'aa',1);
  }
  g.restore();
  paint(body,null,edge,1.6);
  if(id!==88&&!fry) {
    const x=cheek+1, y=spine(x)+1;
    const fan=new Path2D();
    const dx=id===23||id===98||id===96?36:eel||loach?17:23+(id%4);
    const dy=eel?6:loach?9:shape===1?18:12;
    fan.moveTo(x,y-2);fan.bezierCurveTo(x+7,y-3,x+dx,y+dy*.4,x+dx,y+dy);
    fan.bezierCurveTo(x+dx*.55,y+dy+3,x+4,y+7,x,y-2);
    membrane(fan,x,y,x+dx,y+dy,accents,[9,-dy*1.5],8);
  }
  const jaw=cat||pike||perch||trout?17:8;
  curve(0,mouth,jaw*.6,mouth+3,jaw,mouth-.4,edge,1.55);
  curve(2,mouth+2,jaw*.53,mouth+4,jaw-1,mouth+1,ivory,1);
  if(whiskers) {
    curve(2,mouth,-15,mouth+2,-14,mouth+19,edge,1.4);
    curve(3,mouth+2,11,mouth+25,31,mouth+20,shade,1.4);
    curve(3,mouth+1,-6,mouth+8,-3,mouth+18,edge,1.2);
    curve(7,mouth+4,16,mouth+21,34,mouth+16,finInk,.8);
  } else if(sturgeon) {
    for(let i=15;i<28;i+=4)curve(i,low(i),i-1,low(i)+4,i-4,low(i)+7,edge,1.3);
  } else if(flags&1) {
    curve(1,mouth+1,-2,mouth+4,-5,mouth+6,shade,1.25);
    curve(2,mouth+1,3,mouth+8,11,mouth+8,shade,1.2);
  }
  const r=id===51||puffer?6.5:eel||loach||fry?3:4.4;
  const ring=id===20||id===46?'#eb6d37':gold;
  oval(ex,ey,r+.9,r+.7,pearl,shade,1.1);
  oval(ex,ey,r,r,ring,edge,.95);
  oval(ex-.55,ey,r*.66,r*.68,'#202325');
  oval(ex-r*.41,ey-r*.39,1.18,1.03,'#fffce6');
  if(id===55||id===96||id===72) oval(id===72?115:cheek+3,spine(cheek)-5,4.7,3.4,edge,accents,1.65);
  lakeFishPlates.set(sp,canvas);
  return canvas;
}
