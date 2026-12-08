// One painted chart per waterway. Map coordinates stay in the sailing camera's world space.
const lakeSailCharts = new WeakMap();
function lakePixelSail(map) {
  if (lakeSailCharts.has(map)) return lakeSailCharts.get(map);
  const canvas = document.createElement('canvas');
  const width = canvas.width = 896, height = canvas.height = 704;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const idx = map.idx;
  let seed = map.seed || 1011;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const roll = n => Math.floor(random() * n);
  const field = Float32Array.from({length: 65536}, random);
  function noise(x, y, size) {
    x = x / size + 32;
    y = y / size + 32;
    const a = Math.floor(x), b = Math.floor(y);
    const dx = x - a, dy = y - b;
    const n = (a + b * 367) & 65535;
    return ((1 - dx) * field[n] + dx * field[(n + 1) & 65535]) * (1 - dy)
      + ((1 - dx) * field[(n + 367) & 65535] + dx * field[(n + 368) & 65535]) * dy;
  }
  function colors(row) {
    return row.split(' ').map(hex => {
      const v = parseInt(hex, 16);
      return 0xff000000 | (v >> 16) | (v & 65280) | ((v & 255) << 16);
    });
  }
  // Meadow, sun, trail, deep water, shallows, forest shade and new needles.
  const [grass, sun, path, deep, shallows, shade, needles] = colors([
    'adb95e dce27a c99d5d 233955 547d7c 214448 91a949',
    'b9a05a e4bf71 b27549 283e58 5e8984 643f36 e7883f',
    '9b9e62 c8b972 b18c5c 243957 65848a 3c5351 a2a960',
    '859a7b bdc39a a59074 1b3056 5b809c 20394c 739880',
    '8aa955 c7c470 bdaa79 1b4153 59a79c 194445 7eac61',
    '82a84f bbca61 b78b5d 193b4d 599684 24403e a9bf5b',
    'aead79 d8cc93 b59462 25446c 65a8bb 455361 9fada1',
    'c69a56 efcc7a aa6c3f 3b4951 a69969 52473b c68a3f',
    'a7aa57 e3c763 bb894e 263c53 6a8e7d 395845 b4b251'
  ][idx] || '90aa60 ced275 af905c 233d54 598e88 294c4e 8fa752');
  const [ink, trunk, bark, sand, rim, foam, white, rust, pink, gold] =
    colors('182b37 543b35 986541 dba768 f8d58d e3e6c3 fff8cd 9c5133 fea497 efb84c');
  function mix(a, b, t) {
    let out = 0xff000000;
    for (let shift = 0; shift < 24; shift += 8)
      out |= ((((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) | 0) << shift;
    return out;
  }
  function put(x, y, color, w = 1) {
    if (y < 0 || y >= height) return;
    for (let k = Math.max(0, x); k < Math.min(width, x + w); k++)
      pixels[y * width + k] = color;
  }
  function oval(x, y, rx, ry, color) {
    for (let j = -ry; j <= ry; j++) {
      const w = Math.round(rx * Math.sqrt(1 - j * j / ((ry + 0.3) ** 2)));
      put(x - w, y + j, color, 2 * w + 1);
    }
  }
  const bank = new Float32Array(pixels.length);
  const waterMask = new Uint8Array(pixels.length);
  const meadow = new Uint8Array(pixels.length);
  const moss = mix(grass, sun, .48);
  const cloud = mix(deep, ink, .36), glint = mix(shallows, foam, .56);
  const stone = mix(shade, path, .53), slate = mix(stone, ink, .48);
  const river = idx === 2 || idx === 7, cold = idx === 3 || idx === 6;
  const lilied = idx === 0 || idx === 5 || idx === 8;
  const rocky = cold || idx === 4;
  const distant = map.zones.reduce((a,b) => a.baseDepth > b.baseDepth ? a : b);
  const deepX = distant.cx / map.worldW, deepY = distant.cz / map.worldH;
  const clamp = n => n < 0 ? 0 : n > 1 ? 1 : n;
  const ramp = (a,b,n) => Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
  const grassTones = ramp(mix(grass,shade,.38),sun,10);
  const lake = ramp(shallows,deep,38);
  const face = ramp(rocky ? slate : mix(trunk,ink,.33),rocky ? mix(foam,stone,.18) : sand,8);
  const lip = rocky ? mix(white,stone,.35) : rim;
  const dust = mix(path,rim,.28);
  const high = mix(sun,white,.4);
  const pathEdge = mix(path,grass,.45);
  function stroke(x,y,tx,ty,color) {
    const length = Math.max(Math.abs(tx-x), Math.abs(ty-y), 1);
    for(let i=0;i<=length;i++) put(Math.round(x+(tx-x)*i/length),Math.round(y+(ty-y)*i/length),color);
  }
  // Distances use the same elliptical chart as navigation. Shoreline warping
  // and the channel mouths extend away from, never into, the navigable core.
  for (let y=0;y<height;y++) {
    const v=y/height-.5;
    for (let x=0;x<width;x++) {
      const i=y*width+x, u=x/width-.5;
      const broad=noise(x,y,102), reef=noise(x+107,y,28);
      const grain=noise(x,y,6), chip=noise(x+85,y,2.5);
      const meander=(broad-.5)*.16+(reef-.5)*.035;
      let channel=river ? Math.max(0, 212-1060*Math.abs(v+.08*Math.sin(11*u)+meander)) : 0;
      if (idx===0 || idx===8) channel+=Math.max(0,112-Math.abs(u+v*.38-.32+meander)*800);
      if (idx===1 || idx===4) channel+=Math.max(0,146-Math.abs(u+v*.72+.14+meander)*1100);
      const warp=17+91*(broad-.52)+29*(reef-.5)+6*(grain-.5)+1.5*(chip-.5);
      const d=(Math.sqrt(u*u+v*v)-.397)*height-Math.max(0,warp)-channel;
      bank[i]=d;
      if(d<0) {
        waterMask[i]=1;
        const distance=Math.sqrt((u-deepX)**2+(v-deepY)**2);
        const mottling=noise(x+y*.28,y*2,38);
        const depth=clamp(-d/110+.72-.36*distance-.28*reef-.42*(broad-.5)-.0027*channel);
        const veil=.10*(mottling-.5)+.055*(grain-.5)+.022*(chip-.5);
        let color=lake[Math.round(clamp(depth+veil)*38)];
        if(depth>.84) color=mix(color,cloud,clamp((mottling+grain*.25-.36)*.78));
        // Beneath the white margin the cliff continues in a cool, broken reflection.
        if(d>-30 && v<0) {
          const fall=clamp((d+30)/30);
          const shard=noise(x+y*.14, y*.48, 7);
          const hem=shard+.18*grain+.13*chip;
          color=mix(color,face[Math.floor(hem*5)],fall*(.40+hem*.25));
        }
        if(d<-6 && broad>.50) color=mix(color,glint,clamp((broad-.50)*2.5)*(.74+.25*mottling)*.12);
        if(d>-7) color=mix(color,glint,(d+7)*.038);
        if(d>-1.5) color=grain>.27?white:glint;
        else if(d>-2.7 && chip>.53) color=foam;
        pixels[i]=color;
        continue;
      }
      const patch=noise(x-72,y+21,48);
      const cliff=4+Math.max(0,-v*20)+8*(patch-.35)+grain*2;
      const stripe=d-cliff;
      const road=Math.abs(d-53-noise(x+61,y,95)*29+13*(grain-.5)*.24);
      const light=clamp(.26+.52*broad+.22*patch+.35*(reef-.5)+.13*(grain-.5)+.055*(chip-.5));
      let color=grassTones[Math.round(light*10)];
      if(stripe<0) {
        // Sheared strata split the shelf into facets with a lit west edge.
        const xx=x+y*.48+grain*2;
        const row=(d+noise(x,y,18)*4)/6;
        const side=xx/10+Math.floor(row)*.38;
        const split=side-Math.floor(side), seam=row-Math.floor(row);
        const facet=noise(Math.floor(side)*7,Math.floor(row)*9,5);
        const value=2.8+4*d/cliff+2.3*(facet-.5)-2*split+chip*.7;
        color=face[seam<.13||split<.12?Math.max(0,Math.floor(value)-2):Math.min(8,Math.max(0,Math.round(value)))];
        if(stripe>-1.7) color=lip;
      } else if(stripe<2+grain*2) {
        color=grain>.52?high:moss;
      } else if(road<8+chip*2) {
        color=road>6+grain?pathEdge:grain>.68?dust:mix(path,grass,patch*.18);
      } else {
        meadow[i]=1;
      }
      pixels[i]=color;
    }
  }
  function shadow(x,y,rx,ry,tint,opacity) {
    for(let j=-ry;j<=ry;j++) {
      const yy=y+j;
      if(yy<0||yy>=height)continue;
      const dy=j*j/(ry*ry);
      const span=rx*Math.sqrt(1-dy);
      for(let k=Math.ceil(-span);k<=span;k++) {
        const xx=x+k;
        if(xx<0||xx>=width)continue;
        const i=yy*width+xx;
        pixels[i]=mix(pixels[i],tint,(1-dy-k*k/(rx*rx))*opacity);
      }
    }
  }
  // Slender, curling blades and flat shingle beds are concentrated around
  // the shoals, keeping open water quiet for moving fish and their wakes.
  function grassClump(x,y,n,size,dark,mid,tip,lean) {
    for(let j=0;j<n;j++) {
      const ax=x+roll(size*2)-size, ay=y+roll(5)-2;
      const h=2+roll(size), dx=roll(5)-2+lean;
      const bend=roll(3)-1;
      for(let k=0;k<h;k++) {
        const f=k/h, xx=ax+Math.round(dx*f+bend*4*f*(1-f));
        put(xx,ay-k,k===h-1?tip:k>h*.54?mid:dark);
        if(h>7&&k<h*.72)put(xx+1,ay-k,dark);
      }
    }
  }
  for(const zone of map.zones) {
    const ox=width*(.5+zone.cx/map.worldW), oy=height*(.5+zone.cz/map.worldH);
    const weeds=['weed','wood'].includes(zone.terrain);
    const density=1-zone.baseDepth/map.maxDepth;
    for(let i=0;i<12+density*14;i++) {
      const x=Math.round(ox+roll(190)-95), y=Math.round(oy+roll(136)-68+Math.sin(x/48)*11);
      if(bank[y*width+x]>-20)continue;
      const water=pixels[y*width+x], low=mix(water,ink,.62);
      const mid=mix(water,weeds?needles:glint,.18), top=mix(water,foam,.24);
      shadow(x,y,17,8,ink,.35);
      for(let j=0;j<3+roll(4);j++) {
        const ax=x+roll(26)-13,ay=y+roll(12)-6;
        if(weeds) {
          grassClump(ax,ay,4,6+roll(6),low,mid,mix(mid,top,.32),-3);
        } else {
          const r=2+roll(6);
          oval(ax,ay,r,3,low);
          oval(ax-1,ay-1,r-1,2,mid);
          put(ax-r+1,ay-2,top,r);
        }
      }
    }
  }
  for(let i=0;i<3100;i++) {
    const x=roll(width),y=roll(height),d=bank[y*width+x];
    if(d>=-3)continue;
    const water=pixels[y*width+x];
    if(d>-27&&random()<.52) {
      const r=1+roll(5);
      oval(x,y,r,2,mix(water,ink,.28));
      put(x-r+1,y-1,mix(water,foam,.18),r);
    } else if(random()<.38) {
      const glow=random()<.10;
      put(x,y,mix(water,white,glow?.65:.14),1+roll(5));
      if(glow)put(x+1,y+1,mix(water,white,.23));
    }
  }
  const reed=mix(needles,shade,.52);
  for(let i=0;i<(lilied||river?132:62);i++) {
    const x=roll(width),y=roll(height);
    if(bank[y*width+x]<-38||bank[y*width+x]>-9)continue;
    shadow(x+2,y+4,15,11,ink,.68);
    for(let k=0;k<12;k++){
      const ax=x+roll(15)-7,ay=y+roll(5);
      const h=7+roll(18), dx=roll(9)-4;
      stroke(ax,ay,ax+dx,ay+(h>>1),mix(deep,ink,.5));
      stroke(ax,ay,ax+dx,ay-h,shade);
      stroke(ax+1,ay-2,ax+dx+1,ay-h,reed);
      stroke(ax+dx,ay-h,ax+dx,ay-h+3,sun);
      if(k%5===0)put(ax+dx,ay-h-1,gold,2);
    }
    put(x-7,y+4,glint,6);
    put(x+2,y+6,glint,4);
  }
  for(let i=0;i<(lilied?140:35);i++){
    const ox=roll(width),oy=roll(height);
    if(bank[oy*width+ox]>-14||bank[oy*width+ox]<-104)continue;
    shadow(ox+3,oy+4,28,13,ink,.35);
    for(let j=0;j<6+roll(5);j++){
      const x=ox+roll(38)-19,y=oy+roll(26)-13;
      if(bank[y*width+x]>-6) continue;
      const r=3+roll(5),h=Math.ceil(r*.52);
      oval(x+1,y+2,r,h,cloud);
      oval(x,y,r,h,shade);
      oval(x-1,y-1,r-1,h-1,reed);
      put(x-r+1,y-2,needles,r);
      put(x-2,y-h,grass,3);
      stroke(x,y,x+r,y+1,deep);
      if(lilied&&j===2){
        oval(x,y-2,4,1,rust);
        put(x-3,y-4,pink,7); put(x-2,y-5,white,4);
        put(x-1,y-4,gold,2); put(x,y-6,pink);
      }
    }
  }
  // Wind-combed flowers form recognizable clusters rather than random dots.
  for(let i=0;i<2400;i++){
    const x=roll(width),y=roll(height),i0=y*width+x;
    if(!meadow[i0]||noise(x+27,y,35)<.32)continue;
    const count=4+roll(10);
    const tint=pixels[i0], dark=mix(tint,shade,.63);
    grassClump(x,y,count,3+roll(6),dark,mix(tint,shade,.2),mix(tint,white,.4),2);
    if(random()<.17){
      const petal=[white,white,gold,pink][roll(4)];
      for(let j=0;j<3+roll(6);j++){
        const ax=x+roll(17)-8,ay=y+roll(9)-7;
        put(ax,ay+1,dark,3);put(ax-1,ay,petal,3);
        put(ax,ay-1,white);put(ax,ay,gold);
      }
    }
  }
  function boulder(x,y,r) {
    const h=Math.ceil(r*(random()*.96+.54));
    const dark=mix(slate,ink,.34),lit=mix(stone,foam,.64),dull=mix(slate,foam,.42);
    const slope=random()-.5,facet=roll(3);
    shadow(x+3,y,r+6,5,shade,.53);
    for(let j=0;j<=h;j++){
      const f=j/h, radius=r*(1-Math.max(0,f-.5)*1.04);
      const offset=Math.floor(f*r*slope);
      const a=Math.round(x-radius+offset+Math.max(0,.29-f)*r), b=Math.ceil(x+radius+offset);
      put(a,y-j,dark,b-a+1);
      if(!j||j===h)continue;
      for(let k=a+1;k<b;k++){
        const u=(k-x-offset)/r;
        let color=u<-.2?dull:u<.4?stone:slate;
        if(f>.7+u*.15)color=u<.25?lit:dull;
        if(f<.18-.21*u)color=slate;
        if(facet===0&&Math.abs(u+f*.55-.31)<.075)color=dark;
        if(facet===1&&Math.abs(f-u*.16-.43)<.085)color=dark;
        if(!cold&&f>.88&&u<.12)color=moss;
        put(k,y-j,color);
      }
    }
    put(x-r+1,y,grass,Math.round(r*.42));
  }
  const wintergreen=colors('71935e 50786b 8dad68');
  function tree(x,y,tall,round) {
    const radius=Math.round(tall*(round?.34:.30));
    const tint=random();
    const warm=idx===1||idx===7;
    let hue=tint<.20?mix(needles,warm?rust:gold,.56):tint>.71?mix(needles,shade,.25):needles;
    if(warm && !round && tint>.45) hue=wintergreen[roll(3)];
    if(!warm && tint>.90) hue=mix(needles,glint,.52);
    const shadowBlue=mix(ink,shade,.39);
    const leafDark=mix(shadowBlue,hue,.21);
    const leafMid=mix(hue,shade,.47);
    const rimLight=mix(hue,sun,.47);
    const tierColors=[shadowBlue,leafDark,leafMid,mix(hue,shade,.19),hue,rimLight,mix(rimLight,white,.24)];
    const foot=Math.max(2,Math.round(tall*.065));
    const rootColor=mix(trunk,ink,.54);
    for(let h=0;h<tall-2;h++) {
      const r=h<3?foot+2:h<6?foot+1:foot;
      put(x-r,y-h,rootColor,2*r+1);put(x-r+1,y-h,trunk,r+1);
      put(x-r+2,y-h,h<8?bark:stone);
    }
    stroke(x-1,y-4,x-foot-4,y+1,trunk);
    stroke(x+2,y-5,x+foot+3,y+1,rootColor);
    const tip=y-tall;
    if(round){
      // Lapped round crowns, with the lower foliage receding into blue shade.
      for(let tier=3;tier>=0;tier--){
        const breadth=Math.round(radius*[.57,.84,1,.80][tier]);
        const cy=tip+Math.round(tall*(.19+tier*.155));
        const n=tier?5:3;
        for(let l=0;l<n;l++){
          const side=l===n-1?0:((l%2?1:-1)*(.89-.17*l));
          const ax=x+Math.round(breadth*side*.94);
          const ay=cy+roll(5)-2-Math.round(Math.abs(side)*3);
          const rx=Math.max(4,Math.floor(breadth*(.48+random()*.19)));
          const ry=Math.max(5,Math.round(rx*.79));
          for(let k=-rx;k<=rx;k++){
            const radiusY=ry*Math.sqrt(1-k*k/(rx*rx));
            const top=ay-Math.round(radiusY)+Math.round(noise(k,ay,3)*3);
            const bottom=ay+Math.round(radiusY)+Math.round(noise(k,ax,3)*3);
            for(let yy=bottom;yy>=top;yy--){
              const t=(yy-top)/(bottom-top+1);
              const value=5.65-1.3*(k/rx+side)-t*4.45-tier*.43+noise(k,yy,3)*1.35;
              const band=Math.min(6,Math.max(1,Math.floor(value)));
              put(ax+k,yy,yy===bottom||yy===top&&tier===0?shadowBlue:tierColors[band]);
            }
          }
        }
      }
    } else {
      const levels=tall>47?5:4;
      for(let tier=levels-1;tier>=0;tier--){
        const breadth=Math.max(4,Math.round(radius*(.42+.70*tier/(levels-1))));
        const base=tip+Math.round(tall*(.2+.61*tier/(levels-1)));
        const ridge=base-Math.round(tall*(tier?.30:.21));
        const h=base-ridge;
        const lean=roll(3)-1;
        for(let k=-breadth;k<=breadth;k++){
          const v=k/breadth;
          const tooth=Math.cos(k*.86+tier)*1.3+noise(k,y+tier*5,2.2)*2;
          const top=ridge+Math.round(Math.pow(Math.abs(v),.76)*h*.71+noise(k,base,4)*1.8);
          const end=base+Math.round(tooth+Math.abs(v)*.55-Math.abs(k%5)*.27);
          for(let yy=top;yy<=end;yy++){
            const f=(yy-top)/(end-top+1);
            const ribs=Math.sin(k*.8+yy*.38*Math.sign(k))+noise(k,yy,2.2);
            const value=5.85-tier*.31-f*3.57-v*1.38+.71*ribs;
            const index=Math.min(6,Math.max(1,Math.floor(value)));
            const color=yy===end||yy===top?shadowBlue:yy===end-1?leafDark:tierColors[index];
            put(x+k+lean,yy,color);
          }
        }
      }
    }
  }
  const objects=[];
  // Plant in groups separated by clearings. Spacing is counted in painted pixels.
  const taken=new Uint8Array(pixels.length);
  for(let i=0;i<1570;i++){
    const x=roll(width),y=roll(height),p=y*width+x;
    if(!meadow[p]||bank[p]<19||taken[p]||noise(x+31,y-10,63)<(idx===6?.51:.37))continue;
    const isTree=idx!==6&&random()>(idx===7?.68:rocky?.37:.17);
    const size=isTree?32+roll(41):3+roll(10);
    const spread=isTree?Math.floor(size*.32):size+4;
    for(let j=Math.max(0,y-spread);j<=Math.min(height-1,y+spread);j++)
      taken.fill(1,j*width+Math.max(0,x-spread),j*width+Math.min(width,x+spread+1));
    objects.push([x,y,isTree,size]);
    if(isTree) {
      shadow(x+Math.floor(size*.25),y+3,Math.floor(size*.57),Math.floor(size*.22),shade,.43);
      shadow(x+5,y,Math.floor(size*.34),Math.floor(size*.14),ink,.32);
    }
  }
  objects.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,isTree,size] of objects) {
    if(isTree)tree(x,y,size,random()<(cold?.06:lilied?.54:.23));
    else {
      boulder(x,y,size);
      if(size>8)boulder(x+size-1,y+3,Math.floor(size*.55));
    }
  }
  if([0,2,5,7,8].includes(idx)){
    const dir=idx===5||idx===7?-1:1;
    const y=river?165:304+idx*13;
    let x=dir>0?0:width-1;
    while(x>=0&&x<width&&bank[y*width+x]>1)x+=dir;
    if(x>=17&&x<width-17){
      for(let p=-3;p<8;p++){
        const a=x+dir*p*6;
        const dx=Math.abs(a/width-.5)-6/width;
        const dy=Math.max(0,Math.abs(y/height-.5)-14/height);
        if(Math.hypot(dx,dy)<.393)break;
        const board=mix(path,sand,.2+random()*.58);
        for(let j=-8;j<=13;j++) {
          if(j<9)waterMask.fill(0,(y+j)*width+a,(y+j)*width+a+6);
          put(a,y+j,j>10?cloud:trunk,6);
          if(j<8){
            put(a,y+j,j===-8?rim:board,5);
            if(random()<.45)put(a+3,y+j,path);
            put(a,y+j,dust);
          }
        }
        if(p%3===0)for(const side of [-8,8]){
          const b=y+side;
          for(let h=-3;h<8;h++){
            put(a,b-h,trunk,5);put(a+1,b-h,bark,2);
          }
          oval(a+2,b-8,2,1,rim);put(a+2,b-8,bark);
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  canvas.isWater = (u,v) => u >= 0 && u < 1 && v >= 0 && v < 1 &&
    waterMask[Math.floor(v * height) * width + Math.floor(u * width)] === 1;
  lakeSailCharts.set(map, canvas);
  return canvas;
}
