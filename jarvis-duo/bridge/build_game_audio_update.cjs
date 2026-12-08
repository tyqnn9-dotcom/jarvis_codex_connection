const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const output = process.argv[2];
if (!output) throw new Error('Usage: node build_game_audio_update.cjs <staging directory>');

const source = path.resolve(__dirname, '../app/www/games');
const read = name => fs.readFileSync(path.join(source, name), 'utf8');
const music = read('arcade-juice.js');
const effects = read('arcade-juice.css');
const coop = read('duo-coop.css');

function bundled(name, descriptor) {
  const sandbox = {window:{}};
  vm.runInNewContext(read(name + '.js'), sandbox, {filename:name + '.js'});
  return sandbox.window[descriptor];
}

const cartridges = [
  {...bundled('roulette','duoRouletteCartridge'), version:4},
  {...bundled('draw-and-guess','duoDrawAndGuessCartridge'), version:8},
  {id:'reactor-partners', title:'拆弹搭档', version:3, coverCamera:true, js:read('reactor-partners.js'), css:coop},
  {id:'blind-flight', title:'盲飞指挥塔', version:3, coverCamera:true, js:read('blind-flight.js'), css:coop},
];

fs.mkdirSync(output,{recursive:true});
for (const cartridge of cartridges) {
  cartridge.js = music + '\n' + cartridge.js;
  cartridge.css += '\n' + effects;
  new vm.Script(cartridge.js,{filename:cartridge.id});
  fs.writeFileSync(path.join(output,cartridge.id + '.json'),JSON.stringify(cartridge));
}
