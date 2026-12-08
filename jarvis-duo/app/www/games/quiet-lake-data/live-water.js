// The local shoal lives in the visible water window, independent of the
// world-space navigation fish. No random draws from the bite simulation.
function createLiveWater(canvas,g,attracts) {
  const {sin,cos,abs,hypot,min,max,PI}=Math, tau=2*PI;
  const fish=[],rings=[];
  let prevZone,box,mode,feed,disturb=0,clock=0;
  function leave(){
    if(!box)return;
    fish.length=rings.length=0;
    prevZone=box=mode=feed=null;
    canvas.dataset.shoal='0';
  }
  function ripple(x,y,force,food=false) {
    if(rings.length>=12) rings.shift();
    rings.push({x,y,age:0,force,food});
    if(food)return;
    for(const f of fish){
      const dx=f.u-x, dy=f.v-y;
      const d=hypot(dx,dy*.49);
      if(d>.44*force)continue;
      const kick=force*(1-d/(.5*force));
      f.vx=(dx<0?-1:1)*(.32+kick*.55);
      f.vy=(dy<0?-1:1)*(.19+kick*.55);
      f.burst=kick;
    }
  }
  function touch(clientX,clientY){
    if(!box)return;
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const x=(clientX-r.left)/r.width,y=(clientY-r.top)/r.height;
    const u=(x-box.x)/box.w,v=(y-box.y)/box.h;
    if(u<0||u>1||v<0||v>1|| (y>.585 && abs(.5-x)<.028+(y-.585)*.95))return;
    ripple(u,v,1);
    canvas.dataset.disturb=String(++disturb);
  }
  // A curved spine with a separately beating forked tail, dorsal and
  // pectoral fins. The back rolls towards the light on each turn.
  function swimmer(f,x,y,len,alpha,t) {
    const {sp,beat,vx,vy}=f;
    const flick=sin(beat),bend=sin(beat-1.1)*(.042+.045*f.burst);
    const width=sp.f===10||sp.f===11?.068:sp.f===4?.135:.103;
    const [dark,light,fin,mark]=sp.c || ['#345a63','#e5deb4','#b9814f','#365458'];
    const span=.48+.52*min(1,abs(vx)*10);
    g.save();
    g.translate(x,y);
    g.rotate(Math.atan2(vy*.31,abs(vx)+.043)*(vx<0?-1:1));
    g.scale((vx<0?-1:1)*span*len,len*width*10);
    function shape(fill,pts){
      g.fillStyle=fill;g.beginPath();g.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
      g.closePath();g.fill();
    }
    function dot(x,y,w,h,c){
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
    }
    g.globalAlpha=alpha*.37;
    dot(.044,.072,.39,.104,'#052636');
    g.globalAlpha=alpha*.96;
    const tail=bend+flick*.102;
    shape(fin,[-.22,bend-.04,-.475,tail-.126,-.441,tail,-.494,tail+.109,-.22,bend+.03]);
    shape(dark,[-.16,bend-.052,-.451,tail-.078,-.32,tail,-.44,tail+.066,-.16,bend+.045]);
    shape(dark,[.21,-.046,-.04,-.166,-.148,bend-.114,-.097,bend]);
    const body=g.createLinearGradient(0,-.108,0,.118);
    body.addColorStop(0,'#0a3541');body.addColorStop(.32,dark);
    body.addColorStop(.72,light);body.addColorStop(1,'#387379');
    g.fillStyle=body;g.strokeStyle='#0b3741';g.lineWidth=.013;
    g.beginPath();g.moveTo(.483,0);
    g.bezierCurveTo(.36,-.163,.12,-.151,-.272,bend-.031);
    g.lineTo(-.284,bend+.022);
    g.bezierCurveTo(.06,.091,.283,.188,.483,0);
    g.fill();g.stroke();
    g.save();g.clip();
    g.fillStyle='#bef5ee';g.globalAlpha=alpha*.26;
    for(let i=0;i<3;i++)g.fillRect(-.32+sin(t*1.85+f.seed+i*4.6)*.11+i*.21,-.054+i*.04,.18,.015);
    g.restore();
    g.globalAlpha=alpha*.72;
    shape(fin,[.22,.023,.096,.12+.045*flick,.017,.117,.137,.036]);
    for(let j=0;j<5;j++)dot(.175-.061*j,-.029+sin(j+beat)*.009,.013,.034,mark||dark);
    g.globalAlpha=alpha;
    dot(.362,-.026,.025,.025,'#061e2b');
    dot(.369,-.034,.009,.009,'#fff6bd');
    g.globalAlpha=alpha*(.53+.35*sin(beat*.45));
    dot(.089,.009,.177,.009,'#fcf7bf');
    dot(.265,-.072,.067,.009,'#cfffff');
    g.restore();
  }
  function draw(cam,W,H,dt,t,phase,zone,shoal,state,target,baitPos){
    if(!zone){leave();return;}
    const left=max(0,cam.left),right=min(W,cam.right);
    const far=max(H*.38,cam.far+1),near=min(H*.789,cam.near-1);
    if(right-left<12||near-far<10){leave();return;}
    if(prevZone!==zone){
      leave();prevZone=zone;
      const local=shoal.filter(f=>f.homeX===zone.cx&&f.homeZ===zone.cz);
      for(const [i,item] of local.entries()){
        const u=[.15,.74,.34,.87,.57,.18][i%6],v=[.49,.30,.17,.64,.43,.80][i%6];
        fish.push({sp:item.sp,u,v,vx:i%2?-.14:.14,vy:0,base:v,beat:item.phase,
          size:(.68+item.len*.21)*(i%3===0?1.16:.85),seed:i*3.78+item.phase,burst:0});
      }
      canvas.dataset.shoal=String(fish.length);
      canvas.dataset.disturb=String(disturb);
    }
    clock+=dt;
    const w=right-left,h=near-far;
    box={x:left/W,y:far/H,w:w/W,h:h/H};
    const u=(target.x-left)/w,v=(target.y-far)/h;
    const fighting=state.mode==='fighting'||state.mode==='netting';
    if((mode==='casting'&&state.mode==='waiting')||(state.mode==='fighting'&&mode!=='fighting'))ripple(u,v,1.13);
    const now=Date.now(),food=state.chumUntilMs>now&&!fighting?state.chum:null;
    const age=state.chumPoint?(now-state.chumPoint.at)/1000:Infinity;
    const fu=(baitPos.x-left)/w,fv=(baitPos.y-far)/h;
    if(food&&feed!==state.chumUntilMs){
      feed=state.chumUntilMs;
      if(age<.5)ripple(fu,fv,1,true);
    }
    mode=state.mode;
    const unit=min(w*.225,H*.245,102);
    g.save();
    g.beginPath();g.rect(left,far,w,h);g.clip();
    for(const [i,f] of fish.entries()){
      const a=clock*(.48+i*.039)+i*2.4+f.seed*.12, attracted=food&&(food.key==='grain'||attracts(food,f.sp)||i<2);
      const radius=attracted?.12+.034*i:.352;
      const tx=(attracted?fu:.5)+radius*sin(a);
      const ty=attracted?fv+.20*cos(a):f.base+.14*cos(a*1.47);
      let dx=tx-f.u,dy=ty-f.v;
      for(const other of fish){
        if(other===f)continue;
        const sx=f.u-other.u,sy=f.v-other.v,d=hypot(sx,sy*.64);
        if(d<.165){dx+=sx*(.165-d)*16;dy+=sy*(.165-d)*21;}
      }
      if(f.v>.48&&abs(f.u-.5)<.23)dy-=.31;
      f.burst*=Math.exp(-dt*3.2);
      const steer=1-Math.exp(-dt*(f.burst>.12?1.9:3.9));
      f.vx+=(max(-.23,min(.23,dx*1.2))-f.vx)*steer;
      f.vy+=(max(-.34,min(.34,dy*1.64))-f.vy)*steer;
      f.u+=f.vx*dt;f.v+=f.vy*dt;
      if(f.u<.095||f.u>.905){f.vx*=-.57;f.u=max(.095,min(.905,f.u));}
      if(f.v<.092||f.v>.89){f.vy*=-.55;f.v=max(.092,min(.89,f.v));}
      f.beat+=dt*(4.1+abs(f.vx)*15+f.burst*12);
      const size=unit*f.size*(.78+.39*f.v);
      const x=left+w*f.u,y=far+h*f.v;
      const fade=min(1,hypot(x-target.x,y-target.y)/max(17,size*.65));
      const alpha=(phase==='night'?.46:.61)*(.89+.11*sin(a*2))*(1-f.burst*.45)*(fighting?.34:1);
      swimmer(f,x,y,size,alpha*(.25+.75*fade),t);
      // Breathing bubbles rise with the fish and lose their rings at the surface.
      const age=(clock*.63+i*.379)%1;
      if(age<.67){
        g.globalAlpha=.68-age;
        g.strokeStyle='#d0faff';g.lineWidth=.92;g.beginPath();
        g.arc(x+Math.sign(f.vx)*size*.32-age*f.vx*size,y-age*size*.55,1+age*2,0,tau);g.stroke();
      }
    }
    // The rippled highlights pass in front of submerged fish.
    for(let i=0;i<85;i++){
      const x=left+w*(.04+.92*((i*137)%89)/89+.014*sin(i+t*.8));
      const y=far+h*(.035+.93*((i*23)%83)/83);
      g.globalAlpha=.13*(1+sin(t*1.6+i*17));
      g.fillStyle=phase==='dusk'?'#ffdf94':'#bcfafd';
      g.fillRect(x,y,2+unit*(.06+.045*cos(t+i)),.85);
    }
    for(let i=rings.length-1;i>=0;i--){
      const r=rings[i];r.age+=dt;
      const x=left+r.x*w,y=far+r.y*h;
      if(r.age>1.6){rings.splice(i,1);continue;}
      for(let j=0;j<3;j++){
        const p=(r.age-j*.16)/1.28;
        if(p<=0||p>=1)continue;
        g.globalAlpha=.88*(1-p)**1.6;
        g.lineWidth=1.55-p;g.strokeStyle=phase==='dusk'?'#fff1bd':'#e6ffff';
        const radius=unit*(.045+.93*p)*r.force;
        g.beginPath();g.ellipse(x,y,radius,radius*.265,0,0,tau);g.stroke();
      }
      const air=min(1,r.age/.4);
      g.fillStyle='#eaffff';g.globalAlpha=.9*(1-air);
      if(air<1)for(let j=0;j<9;j++)g.fillRect(x+cos(j*2.4)*unit*air*.42,y+sin(j*2.4)*air*unit*.13-sin(PI*air)*(.09+j*.016)*unit,1.8,2.5);
    }
    if(food && age<5){
      for(let i=0;i<36;i++){
        const p=age-i*.014;
        if(p<0)continue;
        const scatter=min(1,p*2.7),d=unit*(.22+i%7*.052)*scatter;
        g.globalAlpha=.96*max(0,1-p/4.3);
        g.fillStyle=i%3?'#ffda83':'#db8a46';
        g.fillRect(baitPos.x+sin(i*4.4)*d,baitPos.y+cos(i*4.4)*d*.33-sin(scatter*PI)*unit*.23+p*unit*.071,2.4,2.1);
      }
    }
    g.restore();
  }
  return {draw,touch,leave};
}
