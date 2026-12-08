// Run with node bridge/tests/quiet_lake_chum.cjs. Sample evenly spaced quantiles to avoid flaky odds checks.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').resolve(__dirname,'../../app/www/games/quiet-lake.js'),'utf8');
function section(start,end){
 const i=source.indexOf(start), j=source.indexOf(end,i+start.length);
 assert.ok(i>=0 && j>i,start);
 return source.slice(i,j);
}
const rawTables=source.split(/\r?\n/).filter(s=>/^const (MAPS|SPECIES)\s*=/.test(s));
assert.equal(rawTables.length,2);
const factory=new Function('clock','rng',[
 'const Date={now:()=>clock.ms}; const Math=Object.create(globalThis.Math); Math.random=rng;',
 ...rawTables,
 'const profile={pace:0,d:{},dep:2}; const boat={zoneIdx:0,spotDepth:3}; const fishState={chumUntilMs:0,chum:null}; const renderer={map:MAPS[0],getMap(){return this.map;}};',
 source.match(/const clamp = [^;]+;/)[0],
 section('const LINES = [','// ===================== DYNAMIC MAPS'),
 section('function speciesInMap(', 'function formatHabText('),
 section('function biteHazardPerSec(', '// ===================== UI SYNC'),
 'return {MAPS,SPECIES,CHUM,attracts,profile,boat,fishState,renderer,speciesInZone,currentFishPool,rollFishAtBite,biteHazardPerSec,targetWeight,chumSeconds};'
].join('\n'));
const clock={ms:1000000};
let u=0;
const {MAPS,SPECIES,CHUM,attracts,profile,boat,fishState,renderer,speciesInZone,currentFishPool,rollFishAtBite,biteHazardPerSec,targetWeight,chumSeconds}=factory(clock,()=>u);
assert.equal(SPECIES.length,104);
assert.equal(new Set(SPECIES.map(sp=>sp.id)).size,104);
assert.equal(CHUM.length,13);
assert.equal(new Set(CHUM.map(ch=>ch.key)).size,13);
assert.equal(targetWeight,4);
assert.equal(chumSeconds,45);
const directed=CHUM.filter(ch=>ch.key!=='grain');
const grain=CHUM.find(ch=>ch.key==='grain');
const hist={};
for(const sp of SPECIES){
 const matches=directed.filter(ch=>attracts(ch,sp));
 assert.equal(matches.length,1,JSON.stringify([sp.id,sp.n,sp.fam,matches]));
 assert.ok(!attracts(grain,sp));
 const key=matches[0].key;
 hist[key]=(hist[key]||0)+1;
}
console.log('SPECIES',JSON.stringify(hist));
const coverage=[new Set(),new Set()], poolCounts=[[],[]], groupChecks=new Set(),samples=[];
let draws=0, compared=0, expiryChecked=0,maxError=0, eligibleCases=0, visitorChecked=0, emptyPools=0;
for(const map of MAPS){
 renderer.map=map;
 const summary=[];
 for(const [index,zone] of map.zones.entries()){
  boat.zoneIdx=index;
  profile.dep=boat.spotDepth=Math.max(1,zone.baseDepth);
  const pair=[];
  for(const pace of [0,1]){
   profile.pace=pace;
   const pool=currentFishPool();
   pair.push(pool.length);
   const expected=SPECIES.filter(sp=>{
    const mapped=Array.isArray(sp.maps)?sp.maps.includes(map.id)||sp.maps.includes(map.idx):(sp.maps & (1<<map.idx))!==0;
    return (mapped || map.extraSpecies?.includes(sp.id)) && (!sp.hab?.length||sp.hab.includes(zone.terrain)) && (pace===1||sp.r<=1);
   });
   assert.deepEqual(pool.map(s=>s.id), expected.map(s=>s.id));
   poolCounts[pace].push(pool.length);
   if(!pool.length){emptyPools++;assert.equal(rollFishAtBite(2,null),null);continue;}
   for(const s of pool)coverage[pace].add(s.id);
   const out=SPECIES.find(s=>!pool.includes(s));
   const soak=pace?65:4;
   fishState.chumUntilMs=0;
   const h0=biteHazardPerSec(boat.spotDepth,1,soak);
   fishState.chumUntilMs=clock.ms+1;
   const h1=biteHazardPerSec(boat.spotDepth,1,soak);
   assert.ok(Math.abs(h1-Math.min(0.38,h0*2.35))<1e-10);
   for(const bait of directed){
    const targets=pool.filter(sp=>attracts(bait,sp));
    if(!targets.length)continue;
    groupChecks.add(bait.key);eligibleCases++;
    const visitor=targets[0],other=pool.find(sp=>!attracts(bait,sp));
    for(const choice of [null,visitor,...(other?[other]:[])]){
     const n=map.idx===0 && !index && pace===0 && bait.key==='rice'?8192:256;
     const rows=[0,0], route=[0,0];
     for(const active of [0,1]){
      fishState.chum=bait; fishState.chumUntilMs=clock.ms+active;
      for(let i=0;i<n;i++){
       u=(i+0.5)/n;
       const r=rollFishAtBite(soak,choice);draws++;
       assert.ok(pool.includes(r.sp));
       assert.ok(Number.isFinite(r.weightKg) && Number.isFinite(r.cm));
       if(attracts(bait,r.sp))rows[active]++;
       if(!r.isHidden){assert.equal(r.sp.id,choice.id);route[active]++;}
      }
     }
     const p=rows[0]/n,q=rows[1]/n, expectedP=4*p/(1+3*p);
     const err=Math.abs(q-expectedP);
     maxError=Math.max(maxError,err);
     assert.ok(err<5*(targets.length+1)/n+1e-9,JSON.stringify({map:map.id,index,pace,bait:bait.key,rows,expectedP,targets:targets.length}));
     if(choice){
      visitorChecked++;
      const expectedVis=(route[0]/n)*(attracts(bait,choice)?4:1)/(1+3*p);
      assert.ok(Math.abs(route[1]/n-expectedVis)<5*(targets.length+1)/n+1e-9);
     }else assert.deepEqual(route,[0,0]);
     compared++;
     if(n>256)samples.push({visitor:choice?.id??null,bait:bait.key,n,rows,route,expectedP,actual:q});
    }
   }
   for(let i=0;i<32;i++){
    u=(i+0.5)/32;fishState.chum=null;fishState.chumUntilMs=0;
    const r=rollFishAtBite(soak,null);
    for(const [bait,until,visible] of [[grain,clock.ms+5000,out],[directed[i%directed.length],clock.ms,out],[directed[i%directed.length],clock.ms-1,null]]){
     fishState.chum=bait;fishState.chumUntilMs=until;
     const q=rollFishAtBite(soak,visible);
     assert.deepEqual(q,r);expiryChecked++;
    }
   }
  }
  summary.push(zone.name+' '+pair.join('/'));
 }
 console.log(map.id,summary.join(' | '));
}
console.log(JSON.stringify({coverage:coverage.map(s=>s.size),missing:SPECIES.filter(s=>!coverage[1].has(s.id)).map(s=>[s.id,s.n]),minMax:poolCounts.map(xs=>[Math.min(...xs),Math.max(...xs)]),emptyPools,eligibleCases,directedBaits:groupChecks.size,compared,visitorChecked,expiryChecked,draws,maxError,samples},null,2));

assert.equal(groupChecks.size,directed.length);
assert.equal(coverage[1].size,SPECIES.length);
