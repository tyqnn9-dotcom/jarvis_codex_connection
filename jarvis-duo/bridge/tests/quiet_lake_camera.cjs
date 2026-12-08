// Run with node bridge/tests/quiet_lake_camera.cjs. Check the same camera
// helpers used by the WebGL and Canvas render paths, without a GPU.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const games = path.resolve(__dirname, '../../app/www/games');
const source = fs.readFileSync(path.join(games, 'quiet-lake.js'), 'utf8').replaceAll('\r', '');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a > 0 && b > a);
  return source.slice(a, b);
}
const makeCamera = new Function('file','W','H','boat','swayX','swayY', [
  source.match(/const clamp = [^;]+;/)[0],
  section('const fishingWindows =', 'function renderHalfFold('),
  "const img = {naturalWidth:1024,naturalHeight:768};",
  "const camera = fishingView(file,img,W,H,boat,swayX,swayY);",
  section('const { x: waterBaseX, y: waterBaseY', 'const depthNorm ='),
  section('const cos = Math.cos(boat.yaw), sin = Math.sin(boat.yaw);\n    // One boat-relative','const target = isFight'),
  'return {camera,projectWater,fishingWindows};',
].join('\n'));
const files = fs.readdirSync(path.join(games,'quiet-lake-assets/maps')).filter(f=>f.includes('_horizon'));
assert.equal(files.length,27);
let shots=0;
for (const file of files) {
  for (const [W,H] of [[826,330],[552,122],[486,102],[358,315],[296,262],[700,304],[420,410]]) {
    for (let i=0;i<16;i++) {
      const yaw=i*Math.PI/8, u=Math.sin(yaw), v=Math.cos(yaw);
      const boat={x:38*u,z:30*v,yaw};
      const {camera,projectWater,fishingWindows} = makeCamera(file,W,H,boat,u*8,v*5);
      const [ox,oy,w,h]=camera.uv;
      assert.ok(ox>=0 && oy>=0 && ox+w<=1.000001 && oy+h<=1.000001);
      const [l,r,t,b]=fishingWindows[file.split('_')[0]][file.includes('cove')?1:file.includes('deep')?2:0];
      for (const z of [1.7,3.54,4,6.8,8.2]) {
        for (const x of [-1.9,-1,0,1,1.9]) {
          const p=projectWater(boat.x+u*z+v*x,boat.z+v*z-u*x);
          const sx=(ox+w*p.x/W)*100, sy=(oy+h*p.y/H)*100;
          assert.ok(sx>l && sx<r && sy>t && sy<b && p.x>0 && p.x<W && p.y>H*.37 && p.y<H*.58,
            JSON.stringify({file,W,H,p,sx,sy,x,z}));
          shots++;
        }
      }
    }
  }
}
console.log('PASS',files.length,'backdrops,',shots,'projected contacts');
