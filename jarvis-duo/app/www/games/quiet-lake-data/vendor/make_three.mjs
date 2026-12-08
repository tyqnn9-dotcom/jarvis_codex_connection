import fs from 'node:fs';
import path from 'node:path';

const dir = process.env.JARVIS_THREE_SOURCE_DIR;
if (!dir) throw new Error('Set JARVIS_THREE_SOURCE_DIR to the local Three.js sources.');
const coreRaw = fs.readFileSync(path.join(dir, 'three.core.js'), 'utf8');
const modRaw = fs.readFileSync(path.join(dir, 'three.module.min.js'), 'utf8');

function parseExports(raw) {
  return raw.split(',').map(tok => {
    const m = tok.trim().match(/^(\S+)\s+as\s+(\S+)$/);
    return m ? `${m[2]}:${m[1]}` : tok.trim();
  }).join(',');
}

const cIdx = coreRaw.lastIndexOf('export{');
const cEnd = coreRaw.indexOf('};', cIdx);
const cBody = coreRaw.slice(0, cIdx);
const cExp = parseExports(coreRaw.slice(cIdx + 7, cEnd));

let mBody = modRaw
  .replace(/import\{([^}]+)\}from["']\.\/three\.core\.js["'];?/g, (_, list) => {
    const vars = list.split(',').map(tok => {
      const m = tok.trim().match(/^(\S+)\s+as\s+(\S+)$/);
      return m ? `${m[1]}:${m[2]}` : tok.trim();
    }).join(',');
    return `const {${vars}}=__CORE__;`;
  })
  .replace(/export\{([^}]+)\}from["']\.\/three\.core\.js["'];?/g, '');

const mIdx = mBody.lastIndexOf('export{');
const mEnd = mBody.indexOf('};', mIdx);
const mExp = parseExports(mBody.slice(mIdx + 7, mEnd));
mBody = mBody.slice(0, mIdx);

const out = `const THREE=(()=>{\nconst __CORE__=(()=>{\n${cBody}\nreturn {${cExp}};\n})();\n${mBody}\nreturn Object.assign({},__CORE__,{${mExp}});\n})();\n`;
const dest = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake-data/vendor/three-inline.js';
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, out, 'utf8');
console.log('Wrote combined three-inline.js:', out.length, 'bytes');

const fn = new Function(out + '; return { rev: THREE.REVISION, hasScene: !!THREE.Scene, hasTube: !!THREE.TubeGeometry, hasRay: !!THREE.Raycaster, hasLathe: !!THREE.LatheGeometry, hasInst: !!THREE.InstancedMesh, hasShader: !!THREE.ShaderMaterial, hasStandard: !!THREE.MeshStandardMaterial };');
console.log('VERIFIED THREE:', fn());
