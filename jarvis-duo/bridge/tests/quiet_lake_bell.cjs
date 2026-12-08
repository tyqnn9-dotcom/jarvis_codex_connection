// Exercise the game's own motion branches and bell PCM without any speakers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../../app/www/games/quiet-lake.js'),'utf8');
function part(start,end) {
  const i=src.indexOf(start), j=src.indexOf(end,i+start.length);
  assert.ok(i>=0 && j>i);
  return src.slice(i,j);
}
const doc={hidden:false};
const sfx=new Function('document','return { '+part('    playFloatBell() {','    playBigSplash()')+' }')(doc);
let plays=[], now=0, created=0;
sfx.enabled=true;
sfx.master={};
sfx.ctx={
  sampleRate:48000,state:'running',
  createBuffer(ch,n,sr) {
    assert.equal(ch,1);assert.equal(sr,48000);created++;
    const data=new Float32Array(n);
    return {getChannelData:()=>data};
  },
  createBufferSource() {
    return {connect(target){assert.equal(target,sfx.master);},
      start(){assert.equal(this.buffer,sfx.floatBell);plays.push(now);}};
  }
};
const step=new Function('audio',part('  const bellAnchor =','  // The bell calls')+
  'const lerp=(a,b,t)=>a+(b-a)*t,addRipple=()=>{},updateConsoleDisplay=()=>{};'+
  'return (fishState,dt,t)=>{const nowMs=0;fishState.timer+=dt;if(false){'+
  part("    } else if (fishState.mode === 'waiting') {","    } else if (fishState.mode === 'fighting') {")+
  '}}')(sfx);
function run(sig,fps) {
  const fake=typeof sig==='string';
  const f={mode:fake?'false_sig':'bite',timer:0,falseKind:sig,falseDur:sig==='brush'?.55:1.35,
    biteWindow:sig===0?2.85:3.55,biteSig:sig,biteGlideDir:1,castDirYaw:1.55,
    bobX:0,bobZ:0,bobY:0,bobTiltZ:0,bobTiltX:0,bobBaseX:0,bobBaseZ:0,
    soakStartMs:0,hazardAcc:-20,rodBend:0};
  plays=[];
  for(let i=1;i<=fps*5;i++){now=i/fps;step(f,1/fps,now);}
  assert.equal(f.mode,'waiting');
  assert.ok(plays.every((t,i)=>t<=(fake?f.falseDur:f.biteWindow)+1/fps+1e-8 && (!i||t-plays[i-1]>.259)),JSON.stringify({sig,fps,plays}));
  return plays.length;
}
for(const fps of [20,30,60,120]){
  const counts=[0,1,2,3,4,5,'brush','nuisance'].map(sig=>{
    const n=run(sig,fps);
    assert.ok(n>0 && plays[0]===1/fps);
    if([1,2,3,4,5,'nuisance'].includes(sig))assert.ok(n>1);
    if(sig===0)assert.equal(n,2); // initial twitch, decisive drop, then a hold
    return n;
  });
  console.log(fps+' fps',counts.join('/'));
}
assert.equal(created,1);
const data=sfx.floatBell.getChannelData(0);
const peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
assert.ok(peak>.1 && peak<1 && Math.abs(data.at(-1))<.001);
sfx.enabled=false;assert.equal(run(5,60),0);
sfx.enabled=true;doc.hidden=true;assert.equal(run(2,60),0);
doc.hidden=false;sfx.ctx.state='suspended';assert.equal(run('brush',60),0);
sfx.ctx.state='running';assert.ok(run(0,60)>0);
console.log('PASS: 8 float motions, idle, mute, suspend, re-arm, one cached bell, peak',peak);
