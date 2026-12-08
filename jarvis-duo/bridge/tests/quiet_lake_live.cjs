const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '../../app/www/games/quiet-lake-data/live-water.js'), 'utf8');
const noRng = Object.create(Math, {random:{value(){assert.fail('Shoal consumed gameplay RNG');}}});
const create = new Function('Math',source+';return createLiveWater;')(noRng);
const canvas = {dataset:{},getBoundingClientRect:()=>({left:20,top:15,width:500,height:250})};
const coords=[],grains=[],rings=[];
const ctx = new Proxy({
  translate(x,y){coords.push([x,y])},
  fillRect(x,y,w,h){if(w===2.4 && h===2.1) grains.push([x,y])},
  ellipse(x,y,r){if(r>1)rings.push([x,y])},
  createLinearGradient:()=>({addColorStop(){}})
},{get(target,key){return target[key]??(()=>{});}});
const live = create(canvas,ctx,()=>true);
const zone = {cx:1,cz:2}, cam={left:250,right:750,far:190,near:395};
const stock = Object.freeze([1,1,3].map((homeX,i)=>Object.freeze({homeX,homeZ:2,phase:i*.8,sp:{f:1},len:1})));
const idle = Object.freeze({mode:'idle'});
const frame = (state=idle)=>{
  coords.length=grains.length=rings.length=0;
  live.draw(cam,1000,500,.016,1,'day',zone,stock,state,{x:590,y:245},{x:435,y:222});
  return coords.map(pair=>pair.slice());
};
const first=frame();
assert.equal(first.length,2);assert.equal(canvas.dataset.shoal,'2');
assert.notDeepEqual(frame(),first);
const tap=(x,y)=>live.touch(20+x*500,15+y*250);
tap(.46,.12);tap(.2,.5);tap(.5,.66);tap(.82,.47);
assert.equal(canvas.dataset.disturb,'0');
tap(.32,.54);frame();
assert.equal(canvas.dataset.disturb,'1');
assert.deepEqual(rings[0],[320,270]);
frame({mode:'casting'});frame({mode:'waiting'});
assert.ok(rings.some(([x,y])=>x===590&&y===245));
const now=Date.now(), feeding=Object.freeze({mode:'waiting',chum:{key:'grain'},chumUntilMs:now+44000,chumPoint:{at:now-850}});
frame(feeding);
assert.equal(grains.length,36);assert.ok(grains.every(([x])=>Math.abs(x-435)<60));
live.leave();tap(.32,.54);assert.equal(canvas.dataset.disturb,'1');assert.equal(canvas.dataset.shoal,'0');
frame({...feeding,chumPoint:{at:now-9000}});assert.equal(grains.length,0);assert.equal(rings.length,0);
console.log('PASS: live fish, habitat, no RNG/state mutation, scaled hit area, cast splash, fixed chum point, no replay');
