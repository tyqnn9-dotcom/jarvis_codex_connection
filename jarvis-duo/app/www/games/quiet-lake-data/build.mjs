// V0.2.41 Installed-App Bundler for Quiet Lake (静湖垂钓)
// Bundles Studio Ghibli HD + GPU WebGL2 Water FX + Zero-Crop Wooden Cockpit + 104 Naturalist Watercolor Fish
// + 19-Track 24kHz Stereo Wilderness Audio into D:/antigravity/jarvis-duo/app/www/games/quiet-lake-builtin.js
// (Installed directly inside JarvisDuo.ipa V0.2.41 — zero 256 KiB OTA ceiling!)
import fs from 'node:fs';
import path from 'node:path';

const VERSION = 11;
const dataDir = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake-data';
const outBuiltin = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake-builtin.js';
const outJs = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake.js';
const outCss = 'D:/antigravity/jarvis-duo/app/www/games/quiet-lake.css';
const srcCss = path.join(dataDir, 'style.css');

const maps = JSON.parse(fs.readFileSync(path.join(dataDir, 'maps.json'), 'utf8'));
const species = JSON.parse(fs.readFileSync(path.join(dataDir, 'species.json'), 'utf8'));

function stripModuleSyntax(src) {
  return src
    .replace(/^\s*import\s+[^;]+;\s*$/gm, '')
    .replace(/^export\s+(?=(function|const|let|var|class)\b)/gm, '');
}

const mods = [
  'water-fx.js',
  'asset-loader.js',
  'audio-wild.js',
  'cockpit.js',
  'fish-art.js',
  'renderer-studio.js',
  'aquarium.js',
  'engine.js',
].map(f => `\n/* === ${f} === */\n` + stripModuleSyntax(fs.readFileSync(path.join(dataDir, f), 'utf8')));

const speciesTuples = species.map(s => [s.id, s.n, s.fam, s.r, s.maps, s.d, s.cm, s.wt, s.vis, s.f ?? 0, s.c, s.p ?? 0, s.sig ?? 0, s.note, s.hab || []]);

const bundle = [
  '/* duo-half-fold */',
  '(() => {',
  "'use strict';",
  `const MAPS=${JSON.stringify(maps)};`,
  `const SPECIES=${JSON.stringify(speciesTuples)}.map(([id,n,fam,r,maps,d,cm,wt,vis,f,c,p,sig,note,hab])=>({id,n,fam,r,maps,d,cm,wt,vis,f,c,p,sig,note,hab}));`,
  ...mods,
  'bootQuietLake(MAPS,SPECIES);',
  '})();',
].join('\n');

const cssRaw = fs.readFileSync(srcCss, 'utf8');
fs.writeFileSync(outJs, bundle, 'utf8');
fs.writeFileSync(outCss, cssRaw, 'utf8');

const BUILTIN_NOSEL_CSS = `\n/* duo-no-selection */\nhtml,body,body *{-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important;}`;
const BUILTIN_NOSEL_JS = `\n/* duo-no-selection */\n(()=>{const b=e=>e.preventDefault();for(const t of['contextmenu','selectstart','copy','cut'])document.addEventListener(t,b,true);document.addEventListener('selectionchange',()=>{const s=document.getSelection();if(s&&!s.isCollapsed)s.removeAllRanges();});})();`;

const builtinObj = {
  id: 'quiet-lake',
  title: '静湖垂钓',
  version: VERSION,
  halfFold: true,
  css: cssRaw + BUILTIN_NOSEL_CSS,
  js: bundle + BUILTIN_NOSEL_JS,
};
fs.writeFileSync(outBuiltin, `window.duoQuietLakeCartridge = ${JSON.stringify(builtinObj)};\n`, 'utf8');

if (/<\/script/i.test(bundle)) throw new Error('Forbidden </script inside JS bundle!');
if (/<\/style/i.test(cssRaw)) throw new Error('Forbidden </style inside CSS bundle!');
console.log(`Built Studio Ghibli Living Water Quiet Lake v${VERSION} (V0.2.41):`);
console.log(`  quiet-lake.js        = ${(bundle.length / 1024).toFixed(1)} KB`);
console.log(`  quiet-lake.css       = ${(cssRaw.length / 1024).toFixed(1)} KB`);
console.log(`  quiet-lake-builtin.js = ${(fs.statSync(outBuiltin).size / 1024).toFixed(1)} KB`);
