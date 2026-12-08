// Draw once, in half-pixel units. All positions use the cockpit's original hit map.
const lakeBoatParts = new Map();
function lakePixelBoat(rel) {
  if (lakeBoatParts.has(rel)) return lakeBoatParts.get(rel);
  const size = {
    'cockpit/deck_base.webp': [200,200],
    'cockpit/bow_overlay.webp': [172,77],
    'sprites/boat_top.webp': [56,128],
    'sprites/angler_top.webp': [42,46],
    'sprites/oar_left.webp': [10,79],
    'sprites/oar_right.webp': [9,83],
    'cockpit/rod_reel.webp': [32,70],
    'cockpit/landing_net.webp': [32,74]
  }[rel];
  if (!Array.isArray(size)) return null;
  const [w,h] = size, tile = document.createElement('canvas');
  tile.naturalWidth = tile.width = w*2;
  tile.naturalHeight = tile.height = h*2;
  const g = tile.getContext('2d'), tau = Math.PI*2;
  g.scale(2,2);
  g.lineCap = g.lineJoin = 'round';
  const pal = ('241c29 412230 632e2a 904434 b25c34 d88041 f4ae56 ffd47e fff2c2 '+
    '75222a b32727 e94a26 ff853f 1c2d37 33494a 607c75 9fc3a6 d5ecd0 '+
    '22465a 236e78 55aca1 d7a568 88502e b28247 ffb025 51203175 ffc77650 321428a8').split(' ').map(c=>'#'+c);
  let seed = 792;
  const rnd = n => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*n;
  const col = c => pal[c]||c;
  function grad(x,y,u,v,...cs) {
    const a = g.createLinearGradient(x,y,u,v);
    cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),col(c)));
    return a;
  }
  const V=(y,h,...cs)=>grad(0,y,0,y+h,...cs);
  const G=(x,w,...cs)=>grad(x,0,x+w,0,...cs);
  function paint(p,f,b,t=1) {
    if(f!=null){g.fillStyle=col(f);g.fill(p)}
    if(b!=null){g.strokeStyle=col(b);g.lineWidth=t;g.stroke(p)}
    return p;
  }
  function box(x,y,u,v,r,f,b,t) {
    const p=new Path2D();p.roundRect(x,y,u,v,r); return paint(p,f,b,t)
  }
  function oval(x,y,u,v,f,b,t) {
    const p=new Path2D();p.ellipse(x,y,u,v,0,0,tau);return paint(p,f,b,t)
  }
  const shape=(d,...a)=>paint(new Path2D(d),...a);
  function line(c,t,x,y,...pts){
    const p=new Path2D();p.moveTo(x,y);
    for(let j=0;j<pts.length;j+=2)p.lineTo(pts[j],pts[j+1]);
    paint(p,null,c,t)
  }
  function at(x,y,k,draw,a=0){
    g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);draw();g.restore()
  }
  function pin(x,y,r=1.4){
    oval(x,y+.4,r+.45,r+.4,1);
    oval(x,y,r,r,V(y-r,2*r,8,6,22));
    line(2,.5,x-r*.5,y+.25,x+r*.5,y-.25)
  }
  function glow(x,y,r){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,'#ffe488b0');a.addColorStop(.35,'#ff992854');a.addColorStop(1,'#ff883300');
    oval(x,y,r,r,a)
  }

  // Each plank has its own growth rings, feathered grain and amber bevel.
  function timber(x,y,u,v,i=0){
    const base=i%3?4:3;
    box(x,y,u,v,0,G(x,u,2,base,base+1,base,3),1,.65);
    line(6,.65,x+1,y,x+1,y+v);
    for(let j=0;j<v*u/37;j++){
      const a=x+1.5+rnd(u-3), b=y+rnd(v), n=rnd(15)+1;
      line(j%3?25:26,.3+rnd(.6),a,b,a+rnd(1)-.5,b+n*.4,a,b+n)
    }
    for(let j=0;j<v/47;j++){
      const a=x+u*(.3+rnd(.4)),b=y+6+rnd(v-12);
      oval(a,b,1.9,5,null,25,.6);oval(a,b,1,3,25);oval(a,b,.65,1.4,2);
      line(26,.6,a-1,b-5,a-2.8,b-1,a-2.8,b+2,a-1,b+7)
    }
  }
  function deck(d,u,step){
    const p=shape(d,2);
    g.save();g.clip(p);
    for(let x=-step*2;x<u;x+=step) timber(x,-64,step,h+128,x/step);
    box(-32,-64,u+32,h+128,0,G(0,u,27,25,26,25,27));
    g.restore();
    for(const [t,c] of [[13,1],[11,22],[9,6],[7,9],[5,10],[2,6]])paint(p,null,c,t);
    g.setLineDash([7,1,3,3,11,1,12,4]);paint(p,null,26,.8);g.setLineDash([])
  }
  function bench(x,y,u,v){
    box(x-1,y+4,u+3,v+4,3,27);
    box(x,y,u,v+3,2,2,1);
    g.save();g.clip(box(x,y,u,v,2,5));
    at(x,y+v,1,()=>timber(0,0,v,u,1),-Math.PI/2);g.restore();
    line(7,.8,x+2,y+1,x+u-2,y+1);
    for(const a of [x+3,x+u-3])pin(a,y+3,1)
  }
  function rope(x,y,k){
    at(x,y,k,()=>{
      oval(1,3,15,9,27);
      const coil=new Path2D();
      for(let t=0;t<20;t+=.07){
        const r=4+t*.52;
        coil.lineTo(Math.cos(t)*r,Math.sin(t)*r*.6)
      }
      coil.bezierCurveTo(7,12,-2,10,1,18);
      for(const [t,c] of [[4,1],[3,22],[2.2,21]])paint(coil,null,c,t);
      g.setLineDash([1,1.7]);paint(coil,null,8,1);g.setLineDash([])
    })
  }
  function lamp(x,y,k){
    at(x,y,k,()=>{
      oval(1,7,10,3,27);
      glow(0,-1,25);
      oval(0,-10,6,9,null,1,1.6);oval(-.4,-10,6,9,null,6,.6);
      box(-6,-8,12,14,5,V(-8,14,12,8,7,12),2);
      oval(0,0,3,5,8);
      shape('M-2 4Q-3 1 0 -4Q4 2 2 4Z',24);
      oval(0,2,1.3,2.4,8);
      for(const s of [-1,1]){
        line(1,2,s*5,-9,s*7,-2,s*6,5);
        line(6,.75,s*5,-9,s*7,-2,s*6,5);
        line(22,.7,s*5,-5,-s*4,4)
      }
      const brass=G(-7,14,2,6,8,5,22,2);
      box(-3,-13,6,5,1,brass,1);
      box(-7,-10,14,3,1.5,brass,1);
      box(-7,5,14,4,1.5,brass,1);
      line(8,.8,-4,-8.5,-1,-8.5);
      glow(0,0,9);
      line(8,.65,-3,-5,-4,-3);
      line(6,.7,-10,-4,-10,-7);line(8,.7,-11,-5.5,-9,-5.5)
    })
  }
  function cat(x,y,k){
    at(x,y,k,()=>{
      oval(1,4,16,6,27);
      oval(3,0,12,8,V(-8,16,7,5,3),2);
      for(let i=0;i<3;i++)line(3,1.6,2+3*i,-7+i,1+3*i,-4+i,3*i,-3+i);
      oval(-2,3,8,4,8);
      shape('M-14 0L-15 -9Q-14 -11 -9 -6Q-6 -7 -4 -6L1 -10L0 -3Q3 5 -7 6Q-15 6 -14 0Z',V(-9,14,6,5,7),2);
      line(7,1,-14,-8,-10,-5,-7,-5.8);
      for(const a of [-13,-2]){
        line(11,1.5,a,-6,a+.6,-4.5);
        const b=a*.67-2.5;line(1,1,b-1.5,0,b,1,b+1.5,0)
      }
      line(3,1,-8,-6,-7,-3,-6,-6);
      oval(-7,3,3.5,2,8);oval(-7,2,.9,.6,2);
      oval(-11,5,3,1.6,8,22,.6);
      const tail='M13 0C14 8 4 9 -3 7';
      shape(tail,null,2,5);shape(tail,null,6,3.8);
      line(4,1.5,9,4,11,6);line(4,1.5,6,5.6,7,8);line(8,3,-3,7,0,7.2)
    })
  }
  if(w===200){
    // Rod and net are separate animated layers drawn by cockpit.js.
    deck('M28 -10Q-2 63 5 211H195Q202 63 172 -10Z',200,20);
    for(const y of [56,98,146,191]){
      const x=5+23*((200-y)/210)**3;
      for(const a of [x,200-x]) pin(a,y,1.1)
    }
    for(const y of [78,125,171]){
      for(const s of [-1,1]){
        at(100,y,1,()=>{
          g.scale(s,1);
          shape('M44 7Q70 6 88 -5L89 1Q71 11 44 11Z',2,1);
          shape('M44 4Q70 4 88 -7L88 -4Q71 7 44 7Z',6,22,.6);
          pin(78,0,1.1)
        })
      }
    }
    bench(19,34,162,37);
    // Carved console with brass bezels around the live gauge and line tension bar.
    const metal=V(34,36,8,6,22,21,2);
    box(46,39,113,27,7,27);
    box(46,38,112,26,7,V(38,26,22,2,1),1);
    for(const [r,c] of [[18,1],[17,metal],[15,2],[14,21],[13,13]])oval(68,52,r,r,c);
    for(let i=0;i<8;i++)pin(68+16*Math.cos(i*tau/8),52+16*Math.sin(i*tau/8),.85);
    box(97,41,58,22,3,metal,1);box(100,44,52,16,2,0,2);
    for(const x of [90,165,173]){
      oval(x,52,3.5,3.5,metal,1);oval(x,52,2.6,2.6,x===90?20:x===165?24:11,1);
      oval(x-1,51,1,.75,8)
    }
    for(let j=0;j<5;j++) box(26+j*3,45,1.8,13,1,1,22,.6);
    for(let j=0;j<47;j++)line(2,.55,30+j*3,69,30+j*3,j%5?68:66);
    rope(29,95,.87);
    // A few small autumn leaves caught in the ribs.
    function leaf(x,y,a){
      at(x,y,1,()=>{
        shape('M-5 0Q0 -6 5 0Q0 5 -5 0Z',V(-2,5,7,12,9),3,.5);
        line(22,.6,-6,0,3,0);line(6,.5,-2,-1,0,0,2,-1.5)
      },a)
    }
    leaf(46,88,.43);leaf(150,87,-.62);leaf(154,91,.45);leaf(97,161,-.7);
    // Angled enamel tackle box, lift-out felt insert and wound silk spools.
    at(61,141,1,()=>{
      box(-31,-27,68,53,6,27);
      box(-32,-31,64,54,4,9,0,1.6);
      box(-32,-31,64,47,4,V(-31,47,12,11,9,10,12),1);
      box(-29,-28,58,18,3,V(-28,18,2,9,10),9);
      line(7,1,-27,-30,24,-30);
      for(const a of [-28,28]){
        line(6,1.2,a,-26,a,-28,a*.9,-28);
        line(12,.7,a,16,a*.79,16)
      }
      for(let i=0;i<6;i++){
        const x=i*9-22;
        line(1,1.5,x-3,-25,x+3,-13);
        line(21,.7,x-3,-25,x+3,-13);
        oval(x,-19,2.2,4,8,2,.7);oval(x,-20.4,2.1,2.1,[11,24,20][i%3]);
        line(8,.7,x-1,-21,x-1,-19)
      }
      box(-30,-7,60,20,2,14,1);
      for(let i=0;i<5;i++){
        const x=(i-2)*10.35,c=[17,20,24,11,6][i];
        box(x-5,-6,10,17,1.5,13,15,.5);
        box(x-4,-3,8,10,2,G(x-4,8,14,c,8,c,14),1,.6);
        for(let j=-2;j<7;j+=1.3)line(25,.45,x-3,j,x+3,j-.5);
        for(const y of [-4,7])oval(x,y,4.6,1.7,21,1,.6);
        oval(x,-4,2,1,1)
      }
      line(7,1,-30,14,29,14);
      for(const x of [-22,22,0]){
        const y=x?-10:13;
        box(x-4,y,8,6,1,V(y,6,17,15,14,16),0,.8);line(0,.7,x-2,y+3,x+2,y+3)
      }
      for(const x of [-28,28])pin(x,18,1)
    },-.49);
    // Celadon bait crock.
    oval(97,120,16,9,27);
    oval(95,114,13,13,G(82,26,13,19,16,15,18,13),0);
    oval(95,112,13,9,14,1);
    oval(95,110,13,8,V(102,16,17,15,16),13);
    oval(95,110,10,6,2,17,.8);
    for(let i=0;i<95;i++){
      const t=rnd(tau),r=Math.sqrt(rnd(1));
      oval(95+Math.cos(t)*8.8*r,111+Math.sin(t)*4.6*r,.5+rnd(.9),.65,3+Math.floor(rnd(5)))
    }
    line(17,1,84,116,85,119,88,121)
  }else if(w===172){
    deck('M-8 89Q30 39 86 12Q142 39 180 89Z',172,17.2);
    box(82,3,8,23,3,G(82,8,2,7,5,2),1);oval(86,4,4,2,6,1);
    for(let i=0;i<4;i++)line(21,1.2,82,16+i*2,90,15+i*2);
    bench(34,41,104,17);
    rope(56,45,1.08);cat(121,43,1.25);lamp(94,41,1.13)
  }else if(w===56){
    at(14,32,.5,()=>deck('M28 -48Q-41 9 -3 173Q25 187 59 173Q96 9 28 -48Z',100,12));
    for(const [y,x] of [[28,11],[54,7],[85,7],[106,11]])bench(x,y,56-2*x,6);
    cat(27,25,.82);
    line(1,1.6,28,7,28,2,41,2,41,6);
    lamp(41,12,.51);
    box(11,65,15,12,2,V(65,12,12,11,9),0);
    line(9,1,11,71,26,71);box(16,70,5,3,1,16,1,.6);
    rope(37,71,.51)
  }else if(w===42){
    oval(21,32,14,13,V(20,25,13,19,18),0);
    for(const s of [-1,1]){
      at(21,24,1,()=>{
        g.scale(s,1);
        oval(15,1,5,8,V(-7,15,20,19,18),0);
        oval(15,-7,3.4,4,V(-11,8,7,5),1);
        line(20,1,17,-3,18,2,16,5);
        line(1,4,10,4,8,15);line(4,2.5,10,4,8,15);pin(9,11,1);
        line(19,1,6,17,2,18)
      })
    }
    oval(21,17,17,14,27);
    oval(21,15,17,13,V(2,26,7,6,23,5),1);
    for(let i=0;i<48;i++){
      const a=i*tau/48,c=Math.cos(a),s=Math.sin(a);
      line(i%2?26:25,.8,21+11*c,15+8*s,21+16*c,15+12*s)
    }
    oval(21,14,11.5,10,V(4,20,11,12,10,9),1,.7);
    oval(21,11,10,8,V(3,16,8,6,21,22),22,.6);
    for(let i=1;i<5;i++)oval(21,10,2*i,1.5*i,null,26,.7);
    for(let i=0;i<24;i++){
      const a=tau*i/24,r=3+i%6;
      line(25,.5,21+Math.cos(a)*r,11+Math.sin(a)*r*.7,21+Math.cos(a+.18)*r,11+Math.sin(a+.18)*r*.7)
    }
    shape('M28 19Q36 9 31 6Q27 8 28 19Z',16,18,.7);
    line(19,.6,28,19,31,8);
    line(19,.5,29,15,32,13);
    shape('M20 22L17 29L20 28L21 32L23 24L28 30L28 26L31 26L24 21Z',11,9);
    oval(22,22,2.5,2,12,9)
  }else if(w<=10){
    at(w/2,0,1,()=>{
      const d='M-2 4Q0 8 -1 45C-1 53 -4 54 -4 59L-4 '+(h-4)+'Q0 '+(h+1)+' 4 '+(h-4)+'L4 59C4 54 1 53 1 45L2 4Z';
      const p=shape(d,G(-4,8,3,6,5,22,3),1,.7);
      g.clip(p);
      line(6,.55,-.45,5,-.45,56,-1.4,h-3);
      box(-4,h-14,8,16,0,G(-4,8,9,12,10,9));
      line(7,1,-4,h-12,4,h-12);line(1,2,-3,39,3,39)
    });
    box(w/2-2.5,1,5,4,1.5,V(1,4,7,5,3),1,.7)
  }else if(h===70){
    box(4,1,3.5,65,1.5,G(4,3.5,22,7,2),0);
    for(let i=0;i<7;i++)box(3,9+i*4,5.5,3,.8,G(3,5,0,15,13,0),1,.5);
    box(2.3,37,7,32,3,G(2,7,3,21,6,22,2),0);
    for(let y=41;y<68;y+=3)line(25,.8,3,y,8,y-2);
    for(const y of [37,63])box(2,y,7.5,3,.8,G(2,7,2,7,6,2),1,.7);
    line(0,4,7,24,14,33,21,35);line(6,2,7,24,14,33,21,35);
    oval(21,33,10,11,V(22,22,6,22,2),0);
    oval(21,33,8.5,9,13,7,.7);
    box(14,21,15,12,3,G(14,15,18,16,17,15,18),0);
    for(let i=0;i<6;i++)line(14,.5,15,23+i*1.5,27,22.5+i*1.5);
    for(const y of [20,31])box(12,y,18,3,1.5,G(12,18,22,7,6,22),1);
    pin(21,37,3);line(0,2,21,37,14,46);line(7,.8,21,37,14,46);
    box(10,44,8,5,2,V(44,5,6,3,2),0,.8)
  }else{
    box(13.5,30,5,43,2,G(13,5,2,7,5,3),1);
    for(const y of [41,65]) box(13,y,6,5,1,V(y,5,15,13,14),0,.7);
    const rim='M16 40C7 40 1 23 2 14C4 -2 28 -2 30 14C31 23 25 40 16 40Z';
    g.save();g.clip(shape(rim,'#16334640'));
    for(let x=-36;x<68;x+=4){
      for(const s of [-1,1]){
        line(1,.8,x,0,x+s*35,42);line(21,.5,x,0,x+s*35,42)
      }
    }
    g.restore();
    shape(rim,null,1,3.8);shape(rim,null,V(0,40,7,5,21,22),2.2);
    g.setLineDash([1,2]);shape(rim,null,8,.8)
  }
  lakeBoatParts.set(rel,tile);
  return tile;
}
