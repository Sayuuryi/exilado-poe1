// Game window recognition (the app only sends keys and reads the clipboard with the PoE1 client in the foreground)
// and the PoE2 features kept off in this copy.
// Run: npm run test:window
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { matchGame, matchExePath, setExtraTitle } = require('../main/src/app/win32.cjs');

let checked = 0;
let errors = 0;
const test = async (name, fn) => {
  checked++;
  try {
    await fn();
  } catch (err) {
    errors++;
    console.error(`FALHOU: ${name}\n  ${err.message}`);
  }
};

const POE = 'POEWindowClass';

test('PoE1 client with its own class and title', () => {
  assert.equal(matchGame(POE, 'Path of Exile'), 'classe+título');
  assert.equal(matchGame(POE, '  Path of Exile '), 'classe+título');
});

test('PoE2 client is never the game', () => {
  assert.equal(matchGame(POE, 'Path of Exile 2'), '');
  assert.equal(matchGame('Other', 'Path of Exile 2'), '');
});

test('PoE1 title on another window class (streaming clients)', () => {
  assert.equal(matchGame('GeForceNOW', 'Path of Exile'), 'só título');
});

test('browser tabs and videos about the game are not the game', () => {
  assert.equal(matchGame('Chrome_WidgetWin_1', 'Path of Exile 3.27 - YouTube - Google Chrome'), '');
  assert.equal(matchGame('Chrome_WidgetWin_1', 'Path of Exile - Microsoft Edge'), '');
});

test('PoE class with a translated or empty title still counts', () => {
  assert.equal(matchGame(POE, ''), 'só classe');
  assert.equal(matchGame(POE, 'Путь изгнанника'), 'só classe');
});

test('title chosen by the player', () => {
  setExtraTitle('meu poe');
  try {
    assert.equal(matchGame('Any', 'Meu PoE (sandbox)'), 'título do jogador');
    assert.equal(matchGame('Chrome_WidgetWin_1', 'meu poe - Google Chrome'), '');
  } finally {
    setExtraTitle('');
  }
});

test('executable: PoE1 folders count, PoE2 folders and other programs do not', () => {
  assert.equal(matchExePath('C:\\Program Files (x86)\\Grinding Gear Games\\Path of Exile\\PathOfExile.exe', ''), 'executável');
  assert.equal(matchExePath('D:\\SteamLibrary\\steamapps\\common\\Path of Exile\\PathOfExile_x64Steam.exe', ''), 'executável');
  assert.equal(matchExePath('D:\\SteamLibrary\\steamapps\\common\\Path of Exile 2\\PathOfExileSteam.exe', ''), '');
  assert.equal(matchExePath('C:\\Games\\PoE\\PathOfExile.exe', 'Path of Exile 2'), '');
  assert.equal(matchExePath('C:\\Windows\\notepad.exe', 'Path of Exile'), '');
  assert.equal(matchExePath('', 'Path of Exile'), '');
});

await test('features off: same list in the main process and the interface, forced off in any saved config', async () => {
  const { FEATURES_OFF, applyFeaturesOff } = require('../main/src/app/game.cjs');
  const fs = await import('node:fs');
  const ts = fs.readFileSync(new URL('../renderer/src/web/game.ts', import.meta.url), 'utf8');
  const m = /export const FEATURES_OFF[^=]*= new Set\((\[[^\]]*\])\)/.exec(ts);
  assert.ok(m, 'FEATURES_OFF not found in game.ts');
  assert.deepEqual(JSON.parse(m[1].replace(/'/g, '"')), FEATURES_OFF);
  const cfg = applyFeaturesOff({ runes: { enabled: true, pos: { x: 1 } }, price: { enabled: true } });
  for (const k of FEATURES_OFF) assert.equal(cfg[k].enabled, false, k);
  assert.deepEqual(cfg.runes.pos, { x: 1 });
  assert.equal(cfg.price.enabled, true);
  assert.equal(applyFeaturesOff(null).stash.enabled, false);
});

if (errors) {
  console.error(`${errors} de ${checked} testes falharam.`);
  process.exit(1);
}
console.log(`janela do jogo: ${checked} testes OK`);
