// Original pixel landscapes. All geometry is rasterized on the integer grid.
// The clear channel from 27% to 73% is shared with the float camera.
const lakeInk = (() => {
  const views = new Map(), sheets = new Map();
  const schemes = {
    // sky, haze, far mountains, middle ridge, shaded trees, leaf, sunlit leaf, water surface, deep water, sparkle
    jiangnan:'75c6d8 fff2bb 95caba 509795 1f504d 539044 b4c748 56bba5 174863 b4efc6',
    mountain:'7eced6 ffe8aa 87a5a1 396b70 443842 b54632 ffa536 45b9b0 19385a 9becd5',
    yangtze:'629dbe fddb9a 99adba 536c89 293f55 8a8249 f2bb54 669cb5 212f50 ffdfac',
    north:'52b9ce deeeca 7ba8be 396a87 12344a 1f645b 80ae57 348bb0 101e43 91def0',
    karst:'73d8ca fcfac1 7ecabc 2a988f 124448 29744f a5c848 3bcbba 16435e cbffe2',
    lingnan:'55c4ca fdeaa2 9fcf9d 389673 103c47 247447 96c442 4cbe99 0e354a c8fda1',
    plateau:'4995ce fdf7cd 789dc1 446797 39445a 868949 e6bf60 4dbdd4 172c67 b1e8ee',
    yellowriver:'ef9363 ffe08a d18b56 a34e37 5d3039 975f31 efaa46 bf8653 402e42 ffd477',
    dongting:'71b6c6 ffeba3 91b4af 467684 365441 8e993c ffe072 5fabad 233953 fff3b3'
  };
  const colors = s => s.split(' ').map(h=>'#'+h);
  const mix = (a,b,t) => {
    const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);
    let c=0;
    for(const shift of [0,8,16]) c |= Math.round(((A>>shift)&255)*(1-t)+((B>>shift)&255)*t)<<shift;
    return '#'+c.toString(16).padStart(6,'0');
  };
  // Each triptych contains three independent 1254 x 418 paintings. The
  // waterline is measured per panel, so the casting channel stays on water.
  const plates={
    jiangnan:['forest',0,.58],north:['forest',1,.55],mountain:['forest',2,.58],
    karst:['cliffs',0,.57],lingnan:['cliffs',1,.56],yellowriver:['cliffs',2,.64],
    yangtze:['valley',0,.67],plateau:['valley',1,.49],dongting:['valley',2,.44]
  };
  function painting(map,zone,phase,ratio,onLoad){
    const plan=plates[map.id], a=window._qlAssets;
    if(!plan||!a)return;
    const [file,band,horizon]=plan, path='paint17/'+file+'.png';
    if(!a.hasFile(path))return;
    const art=a.img(path);
    if(!art){if(onLoad)a.img(path,onLoad);return;}
    const width=Math.min(1220,Math.max(360,Math.round(450*ratio/8)*8)),height=Math.max(172,Math.min(670,Math.round(width/ratio)));
    const key=[art.src,band,zone,phase,width,height,!!onLoad].join('|');
    if(views.has(key))return views.get(key);
    const c=document.createElement('canvas');c.width=width;c.height=height;c.painted=true;
    const g=c.getContext('2d'), panel=art.naturalHeight/3;
    const safe=panel-6, sy=band*panel+3, channel=sy+safe*horizon;
    const scale=[1,.88,.85,.8][zone]||1, center=[.5,.435,.575,.488][zone]||.5;
    const span=Math.min(art.naturalWidth*scale,Math.max(.385,ratio/2.38)*art.naturalWidth);
    const sx=Math.max(0,Math.min(art.naturalWidth-span,center*art.naturalWidth-span*.5));
    const y=Math.round(height*(onLoad ? .49 : .34));
    const sky=(channel-sy)*(zone===3?.94:1);
    g.imageSmoothingQuality='high';
    g.drawImage(art,sx,channel-sky,span,sky,0,0,width,y);
    g.drawImage(art,sx,channel,span,sy+safe-channel,0,y,width,height-y);
    // Hue-separated shadows and warm lights are baked once per view.
    const night=phase==='night', dusk=phase==='dusk';
    const wash=(mode,...stops)=>{
      const grad=g.createLinearGradient(0,0,0,height);
      for(const [pos,col] of stops)grad.addColorStop(pos,col);
      g.globalCompositeOperation=mode;g.fillStyle=grad;g.fillRect(0,0,width,height);
    };
    if(night){
      wash('multiply',[0,'#313568'],[.32,'#7399bf'],[.58,'#5395b4'],[1,'#182b55']);
      wash('source-over',[0,'#10134454'],[.32,'#30427b34'],[1,'#07143470']);
    }else if(dusk){
      wash('multiply',[0,'#bf7794'],[.32,'#ffd498'],[.64,'#e79177'],[1,'#62517b']);
      wash('screen',[0,'#703e6c'],[.31,'#ff86497a'],[.65,'#bf4e2b44'],[1,'#40154122']);
    }else{
      wash('multiply',[0,'#fff4e0'],[.32,'#ffffec'],[.6,'#cbebe6'],[1,'#6295aa']);
      wash('source-over',[0,'#f9ecce16'],[.32,'#ffebbd18'],[.65,'#124b542c'],[1,'#082c4180']);
    }
    g.globalCompositeOperation='source-over';
    const shade=g.createRadialGradient(width*.5,y,width*.14,width*.5,y,Math.hypot(width*.53,height*.6));
    shade.addColorStop(0,'#061d3000');shade.addColorStop(1,'#04132974');
    g.fillStyle=shade;g.fillRect(0,0,width,height);
    if(night||dusk){
      // Distant windows use the same camera transform as the painted panel.
      const lights={north:[[.901,.386],[.921,.39]],jiangnan:[[.185,.448],[.207,.425],[.111,.436],[.744,.494]],lingnan:[[.852,.414],[.889,.395]],dongting:[[.096,.344]],yangtze:[[.111,.266]]};
      for(const [u,v] of lights[map.id]||[]){
        const x=(u*art.naturalWidth-sx)/span*width;
        const py=y*(1-(channel-sy-safe*v)/sky);
        if(x<0||x>width||py<0)continue;
        const radius=Math.max(6,width*.014);
        const lamp=g.createRadialGradient(x,py,0,x,py,radius);
        lamp.addColorStop(0,'#fff6ad');lamp.addColorStop(.15,'#ffb540a1');lamp.addColorStop(1,'#e1742400');
        g.globalCompositeOperation='screen';g.fillStyle=lamp;
        g.fillRect(x-radius,py-radius,radius*2,radius*2);
        g.fillStyle='#ffd47d';g.fillRect(x-1.3,py-1.5,2.6,3);
        if(map.id==='north'||map.id==='jiangnan'){
          g.fillStyle='#ffc77344';
          for(let j=0;j<11;j++)g.fillRect(x-3+Math.sin(j*2)*3,y+height*(.093+j*.009),2+j%5,1);
        }
      }
      const lum=night?'#8eeaff':'#ffcf71';
      const lx=(.5*art.naturalWidth-sx)/span*width;
      const light=g.createRadialGradient(lx,y,0,lx,y,width*.24);
      light.addColorStop(0,lum+'47');light.addColorStop(.35,lum+'19');light.addColorStop(1,lum+'00');
      g.globalCompositeOperation='screen';g.fillStyle=light;g.fillRect(0,0,width,height);
      g.globalCompositeOperation='source-over';
      c.glow=lx;
    }
    if(views.size>=7)views.delete(views.keys().next().value);
    views.set(key,c);return c;
  }
  function vista(map, zone, phase, ratio, onLoad) {
    const painted=painting(map,zone,phase,ratio,onLoad);
    if(painted)return painted;
    const W=Math.min(480,Math.max(168,Math.round(159*ratio/8)*8)), H=Math.max(94,Math.round(W/ratio));
    const key=[map.id,zone,phase,W,H].join('/');
    if(views.has(key)) return views.get(key);
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d',{willReadFrequently:true});
    let seed=(map.seed || 171)*139 + (zone+2)*12347;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=n=>Math.floor(rand()*n);
    const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
    const dot=(x,y,col)=>box(x,y,1,1,col);
    function oval(x,y,rx,ry,col) {
      for(let j=-ry;j<=ry;j++){
        const e=Math.round(rx*Math.sqrt(1-j*j/(ry*ry+.1)));
        box(x-e,y+j,1+2*e,1,col);
      }
    }
    const night=phase==='night', sunset=phase==='dusk', id=map.id;
    const snow=id==='north'||id==='plateau', stone=id==='yellowriver', karst=id==='karst'||id==='lingnan';
    const wet=id==='jiangnan'||id==='dongting'||id==='lingnan';
    const pal=colors(schemes[id]||schemes.jiangnan);
    const [sky,haze,far,ridge,shade,leaf,tip,surface,deep,gloss]=night
      ?colors('0c153b 776da4 484b83 2b3767 10182f 1d3c52 418080 304478 080f2e 93c8e3')
      :sunset?colors('78578e ffbc71 ca7072 854764 321e40 853d3b ec8d42 b06376 251e43 ffd388'):pal;
    const ink=night?'#090f25':'#182a36',ice=night?'#a8dcf0':sunset?'#ffe094':'#fff8d9';
    const Y=Math.floor(H*.305), sunX=Math.round(W*(.30+rand()*.4)),sunY=Math.round(Y*(.34+rand()*.23));
    for(let j=0;j<=Y;j++)box(0,j,W,1,mix(sky,haze,Math.floor(j/Y*13)/13));
    const terrainSeed=seed;
    if(night)for(let j=0;j<W*.32;j++)dot(pick(W),pick(Y),j%5?'#7784af':ice);
    seed=terrainSeed;
    const sunR=Math.max(4,Math.round(H*.053));
    oval(sunX,sunY,sunR+3,sunR+3,night?'#d6ddff26':'#fff6be46');
    oval(sunX,sunY,sunR,sunR,night?'#d6f2ea':'#fffdc4');
    if(night)oval(sunX+3,sunY-2,sunR-1,sunR-1,mix(sky,haze,.35));
    for(let j=0;j<W/46;j++){
      const x=pick(W),y=2+pick(Math.floor(Y*.69)), r=3+pick(5);
      const cloud=night?'#9783b03b':sunset?'#ffe095':'#fff9df';
      for(let k=0;k<6;k++){
        const h=1+pick(r), u=x+k*4;
        oval(u,y-h,3+pick(5),h,cloud);
      }
      box(x-8,y,37,1,night?'#6e6a97':mix(haze,far,.23));
      box(x+8,y+2,24,1,cloud);
    }
    // Broken mountain profiles, lit facets, snowfields or limestone faces.
    for(let layer=0;layer<2;layer++){
      const n=layer?7:5, peaks=[];
      for(let j=0;j<=n;j++){
        const x=(j+.24*(rand()-.5))*W/n;
        const side=Math.abs(x/W-.5)*2;
        const height=Y*(.18+.34*side+rand()*.39)*(layer?.63:1)*(wet?.65:1);
        peaks.push({x,height,w:W/n*(karst?.38:.86)*(.7+rand()*.5)});
      }
      for(let x=0;x<W;x++){
        let h=0,lit=0;
        for(const pk of peaks){
          const u=(x-pk.x)/pk.w, v=pk.height*(1-Math.pow(Math.abs(u),karst?3.4:1.12));
          if(v>h){h=v;lit=u;}
        }
        h=Math.max(1,Math.round(h+Math.sin(x*.47)*1.4+Math.sin(x*.145+layer)*2+pick(2)));
        const col=layer?ridge:far, light=mix(col,haze,.24);
        box(x,Y-h,1,h+1,col);
        if(lit<.06)box(x,Y-h,1,Math.ceil(h*(.46+.2*Math.sin(x*.2))),light);
        if(snow&&!layer&&h>Y*.38)box(x,Y-h,1,Math.max(1,(h-Y*.38)*(.52+.28*Math.cos(x*.72))+pick(3)),lit<0?ice:mix(far,ice,.49));
        if((stone||karst)&&x%5!==0)box(x,Y-h+pick(4),1,pick(h*.65),lit<0?light:mix(col,shade,.22));
      }
    }
    function pine(x,y,h,back,base,hi) {
      box(x-1,y-h+3,2,h-2,back);
      for(let j=0;j<4;j++){
        const cy=y-h+Math.round(j*h*.19), tall=Math.max(3,Math.round(h*.31));
        for(let a=0;a<tall;a++){
          const e=Math.round((j+2)*h*.047*(a/tall)+rand()*.68);
          box(x-e,cy+a,2*e+1,1,back);
          if(a<tall-2)box(x-e,cy+a,e+1+pick(2),1,base);
          if(a<tall-3&&rand()>.32)box(x-e,cy+a,1+pick(1+e*.45),1,hi);
        }
      }
    }
    function bush(x,y,r,back,mid,hi){
      oval(x,y,r,r,back);
      for(let k=0;k<9;k++){
        const dx=pick(r*2)-r,dy=pick(r)-r;
        const rad=1+pick(r*.55);
        oval(x+dx,y+dy,rad+1,rad+1,back);
        oval(x+dx,y+dy-1,rad,rad,mid);
        if(k%3)box(x+dx-rad,y+dy-rad,rad+1,1,hi);
      }
    }
    const wood=night?'#251c36':'#633733', roof=night?'#842d40':'#c63b2a', lamp=night?'#ffcf62':'#ffdfa1';
    // Receding forest line with a gap where the river bends.
    for(let x=0;x<W;x+=2+pick(3)){
      const edge=Math.abs(x/W-.48)*2, h=2+Math.round((.25+rand())*Y*.41*edge);
      pine(x,Y,h,shade,mix(shade,ridge,.5),ridge);
    }
    box(0,Y,W,2,surface);
    function cabin(x,y,r) {
      box(x-r,y-r,r*2,r,wood);box(x-r+1,y-r+1,2*r-2,r-2,night?'#60424c':'#e19c59');
      for(let k=-r+2;k<r;k+=4)box(x+k,y-r+1,1,r-1,wood);
      box(x-3,y-r-5,2,6,ink);
      for(let j=0;j<=r*.65;j++){
        const e=Math.round(r*.55+j*.97);
        box(x-e-1,y-r*1.6+j,2*e+3,1,ink);
        box(x-e,y-r*1.6+j,e*2+1,1,j<1?'#ff9862':j%3?roof:wood);
      }
      box(x-r-2,y-r,r*2+5,1,ink);box(x-1,y-r+2,3,r-2,wood);
      for(const dx of [-r+2,r-4])box(x+dx,y-r+2,3,3,lamp);
      if(night){g.globalAlpha=.20;oval(x,y-r+3,r+3,r,'#ffc060');g.globalAlpha=1;}
    }
    const cottageX=Math.round(W*(zone%2?.79:.22));
    if(['mountain','north','lingnan'].includes(id))cabin(cottageX,Y,Math.max(6,Math.round(H*.052)));
    // Landmarks use the same integer grid as the trees and appear in reflections.
    if(id==='jiangnan'){
      const x=cottageX;
      box(x,Y-36,1,36,wood);
      for(let i=0;i<3;i++){
        const y=Y-i*9,r=10-i*2;
        box(x-r+3,y-6,2*r-5,6,wood);
        for(let j=4-r;j<=r-4;j+=3)box(x+j,y-5,2,4,lamp);
        for(let j=-r-2;j<=r+2;j++){
          const a=y-11+Math.round(5*Math.sin(Math.abs(j)/r*1.93));
          box(x+j,a,1,3,ink);dot(x+j,a,roof);
        }
      }
      box(x-1,Y-35,3,2,lamp);
    }else if(id==='plateau'){
      const x=cottageX;
      for(let i=-1;i<=1;i++){
        const z=x+12*i;
        for(let j=0;j<4;j++)box(z-6+j,Y-j*3-3,13-2*j,3,j%2?far:ice);
        box(z-2,Y-16,5,6,ice);box(z-1,Y-22,3,7,lamp);
      }
      for(let i=-24;i<24;i++){
        const y=Y-18+Math.round(Math.cos(i/16)*5);
        dot(x+i,y,ink);
        if(i%4===0)box(x+i,y,3,4,[roof,lamp,leaf,far,ice][(i+24)/4%5]);
      }
    }else if(id==='yangtze'||id==='dongting'){
      const x=cottageX;
      for(let i=-23;i<24;i++){
        const y=Y-3-Math.round(8*Math.sqrt(1-i*i/529));
        box(x+i,y,1,4,shade);dot(x+i,y,tip);
        if(i%6===0)box(x+i,y-2,1,3,wood);
        if(Math.abs(i)>18)box(x+i,y,1,Y-y+1,shade);
      }
    }else if(stone||id==='karst'){
      for(const side of [0,1])for(let j=0;j<5;j++){
        const x=side?W-j*W*.07:j*W*.07,h=Math.round(Y*(1.1-.15*j)),r=Math.round(W*.058);
        for(let a=0;a<h;a++){
          const e=Math.round(r*(.46+.54*a/h)+2*Math.sin(a*.28));
          box(x-e,Y-h+a,e*2,1,shade);
          box(x-e,Y-h+a,e*.8,1,ridge);
          box(x-e,Y-h+a,2,1,stone?tip:leaf);
        }
      }
    }
    // Pixel bands of reflected sky, mountains and distant trees.
    const reflected=document.createElement('canvas');reflected.width=W;reflected.height=Y+1;
    reflected.getContext('2d').drawImage(c,0,0);
    for(let y=Y+1;y<H;y++){
      const f=(y-Y)/(H-Y);
      box(0,y,W,1,mix(surface,deep,Math.min(1,Math.floor(Math.pow(f,.7)*19)/19)));
      if(f<.68){
        g.globalAlpha=.52*(1-f/.68);
        const dx=Math.round((rand()-.5)*(4+f*28));
        g.drawImage(reflected,0,Math.max(0,Y-1-Math.floor((y-Y)*.86)-pick(3)),W,1,dx,y,W,1);
        g.globalAlpha=1;
      }
      for(let j=0;j<W/26;j++){
        const x=pick(W), len=1+pick(2+f*12);
        g.globalAlpha=.10+rand()*.32;
        box(x,y,len,1,j%3?deep:gloss);
      }
      g.globalAlpha=1;
      if(rand()>.29&&f<.62){
        const x=sunX+(rand()-.5)*(7+f*W*.38);
        g.globalAlpha=.22+rand()*.58;
        box(x,y,1+pick(9),1,night?'#c6e5f1':ice);g.globalAlpha=1;
      }
    }
    function rock(x,y,r){
      oval(x,y,r+1,Math.ceil(r*.61),ink);
      oval(x,y-1,r,Math.ceil(r*.6),night?'#344060':stone?'#954e38':'#576071');
      oval(x-1,y-Math.ceil(r*.37),Math.ceil(r*.74),Math.ceil(r*.25),night?'#536183':stone?'#df9a57':'#939992');
      box(x-r+1,y-Math.round(r*.54),r,1,night?'#798395':ice);
    }
    // Headlands, grass shelves, rocks and tiny shore flowers. Keep the entire
    // central channel navigable, including a struggling fish on either side.
    for(const side of [0,1]){
      const flip=x=>side?W-1-x:x;
      const length=Math.round(W*(.18+.075*rand())),shore=[];
      for(let i=0;i<length;i++){
        const x=flip(i),f=1-i/length;
        const y=Y+Math.round(f*(H*.16+pick(3))+2*Math.sin(i*.19)+2);
        shore.push(y);
        const bank=night?'#29314a':stone?'#844432':'#725146';
        box(x,Y,1,y-Y,bank);
        box(x,Y,1,Math.max(1,y-Y-4),leaf);
        box(x,y-4,1,1+pick(2),rand()<.7?tip:leaf);
        box(x,y-1,1,1,shade);box(x,y,1,1,gloss);
        if(rand()<.67)box(x,y+2+pick(4),1+pick(4),1,deep);
      }
      for(let i=length-3;i>0;i-=3+pick(7)){
        const x=flip(i),y=shore[i]-3, a=1-i/length;
        const h=Math.floor((.25+rand()*.5)*Y*(.44+a));
        if(stone||id==='plateau')rock(x,y,2+pick(6));
        else if(wet) bush(x,y-3,3+pick(4),shade,leaf,tip);
        else pine(x,y,h,ink,shade,leaf);
        if(a>.25&&pick(3)===0)rock(x,y+4,2+pick(4));
      }
      for(let i=0;i<length;i++){
        const x=flip(i),y=shore[i]-5;
        if(pick(2))box(x,y-pick(3),1,2+pick(3),tip);
        if(i%5===0){const tint=pick(2)?'#ff7464':ice;dot(x,y-3,night?lamp:tint);}
      }
      if(!wet&&!stone&&id!=='plateau')pine(flip(7),Y+Math.round(.15*H),Math.round(H*.44),ink,shade,leaf);
      if(wet||zone===0){
        for(let j=0;j<22;j++){
          const x=flip(pick(Math.floor(W*.215))),y=H*.51+pick(H*.46),r=2+pick(7);
          if(wet){
            oval(x,y+1,r,2,shade); oval(x,y,r,2,leaf);
            box(x-r+1,y-1,r,1,tip);box(x,y,3,1,deep);
            if(j%5===0){box(x-2,y-4,5,3,night?'#be8097':'#ff8083');box(x-1,y-5,2,3,'#ffedbd');}
          }else rock(x,y,r);
        }
      }
    }
    if(id==='mountain' || id==='karst' && zone===2){
      const x=Math.round(W*(zone%2?.81:.18)),y=Y+7,h=Math.round(Y*.69);
      for(let i=-9;i<=9;i++){
        const top=y-h+Math.round(Math.sin(i*.4)*2);
        box(x+i,top,1,y-top,i%4===0?surface:gloss);box(x+i,top,1,3,ice);
        if(i%2===0)box(x+i,y-4-Math.abs(i%5)*2,1,8,ice);
      }
      for(let i=0;i<16;i++)oval(x+Math.round(Math.cos(i*17)*10),y+i%3,4,2,i%2?gloss:ice);
      box(x-16,y+4,32,1,gloss);
    }
    if(zone%2===0 && !stone && !snow){
      const y=Math.floor(H*.52),len=Math.round(W*.19);
      box(0,y,len,4,wood);
      for(let i=0;i<len;i+=5){box(i,y-2,4,3,'#bd7549');box(i,y-2,4,1,lamp);}
      for(const x of [len-5,len-22]){
        box(x,y-6,4,14,ink);box(x+1,y-6,2,13,wood);box(x,y-6,4,1,lamp);
        box(x-3,y+8,9,1,gloss);
      }
      box(len-6,y-19,2,16,wood);box(len-6,y-19,9,2,wood);
      box(len,y-17,1,3,ink);box(len-2,y-15,5,6,roof);box(len-1,y-14,3,4,lamp);
    }
    // A sharply stepped foreground grass fringe at the lake edge.
    for(const side of [0,1])for(let j=0;j<W*.13;j++){
      const x=side?W-1-j:j, u=1-j/(W*.13);
      const bottom=H-1, h=Math.round(u*(rand()*.27+.10)*H);
      for(let k=0;k<h;k++){
        const i=x+Math.floor(k*k/110)*(side?-1:1);
        dot(i,bottom-k, k>h*.86?tip:k>h*.51?leaf:shade);
      }
      if(j%7===0)box(x,bottom-h,2,3,night?'#654b66':'#c88c42');
    }
    if(views.size>=12)views.delete(views.keys().next().value);
    views.set(key,c);
    return c;
  }

  function lake(ctx,img,W,H,t,phase) {
    const w=img.width,h=img.height;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.scale(W/w,H/h);ctx.drawImage(img,0,0);
    if(img.painted){
      // Short, broken refraction bands. Never scroll the trees or the boat.
      ctx.globalAlpha=.48;
      for(let i=0;i<39;i++){
        const d=i/39, y=Math.floor(h*(.37+d*.59)), b=Math.max(1,Math.round(h*(.002+d*.005)));
        const x=Math.floor(w*(.29+.042*Math.sin(i*7.53))), span=Math.floor(w*.43);
        const flow=(.0007+d*.0025)*w*Math.sin(i*2.31+t*(1.02+d*.45));
        ctx.drawImage(img,x,y,span,b,x+flow,y,span,b);
      }
    }
    if(img.glow){
      ctx.globalCompositeOperation='screen';ctx.fillStyle=phase==='night'?'#a2edff':'#ffe398';
      for(let i=0;i<50;i++){
        const d=(i*31%53)/53, px=img.glow+w*(.009+d*.062)*Math.sin(i*47.52+t*.18);
        const py=h*(.35+d*.41), a=.5+.5*Math.sin(t*1.85+i*4.27);
        ctx.globalAlpha=a*(1-d)*.68;
        ctx.fillRect(px,py,w*(.002+.019*a),Math.max(1,h*.0035));
      }
      ctx.globalCompositeOperation='source-over';
    }
    // Broken highlights in the open channel only, well below the far shore.
    const tick=t*8;
    const white=phase==='dusk'?'#ffe8a1':phase==='night'?'#9ddcff':'#eaffdc';
    for(let i=0;i<88;i++) {
      const x=Math.floor(w*(.263+.474*((i*3019)%997)/997));
      const y=Math.floor(h*(.36+.59*((i*871)%991)/991));
      const pulse=Math.sin(tick*.26+i*8.92);
      if(pulse<.17)continue;
      ctx.fillStyle=white;
      ctx.globalAlpha=(img.painted?.38:.55)*pulse;
      ctx.fillRect(x+Math.round(Math.sin(tick*.14+i)*2),y,1+Math.round(pulse*(i%7)),1);
      if(pulse>.97&&i%4===0)ctx.fillRect(x+1,y-1,1,3);
    }
    ctx.restore();
  }

  function sprite(image){return image;}
  function reel(rel) {
    const part=lakePixelBoat(rel);
    if(part)return part;
    const floating=rel==='sprites/otter_float.webp';
    if(!floating&&rel!=='sprites/otter_swim.webp'&&rel!=='sprites/float_7mu.webp')return null;
    if(sheets.has(rel))return sheets.get(rel);
    const c=document.createElement('canvas'),reed=rel==='sprites/float_7mu.webp';
    c.width=c.naturalWidth=reed?9:24;c.height=c.naturalHeight=reed?90:38;
    const g=c.getContext('2d');
    const b=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
    if(reed){
      b(3,0,3,88,'#271e29');b(2,0,5,49,'#211e2d');
      for(let i=0;i<7;i++)b(3,i*7,3,6,i%2?'#f3fd58':'#ff4d23');
      b(1,50,7,14,'#262537');b(2,49,5,17,'#a74323');b(2,52,4,10,'#ffcf7d');
    }else{
      const p=['#1d1d2e','#693932','#aa6235','#fed28b','#fff0b9'];
      function disk(x,y,r,k){for(let j=-r;j<=r;j++){const a=Math.round(Math.sqrt(r*r-j*j));b(x-a,y+j,a*2+1,1,p[k]);}}
      for(let i=0;i<11;i++)b(10+Math.floor(i*.7),25+i,5-i*.25,2,p[1]);
      disk(12,19,9,0);disk(12,19,8,1);disk(12,19,6,floating?3:2);
      disk(5,5,3,0);disk(19,5,3,0);disk(12,9,9,0);disk(12,9,8,2);
      disk(9,12,3,3);disk(15,12,3,3);
      for(const x of [7,15]){b(x,7,3,3,p[0]);b(x,7,1,1,p[4]);b(x-1,18,4,4,p[1]);}
      b(10,10,4,2,p[0]);b(11,12,2,2,p[1]);
    }
    sheets.set(rel,c);return c;
  }
  return {enabled:false,sprite,vista,lake,reel};
})();
