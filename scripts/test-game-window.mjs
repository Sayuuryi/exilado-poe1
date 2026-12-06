// Game window recognition: the app only sends keys and reads the clipboard with the PoE1 client in the foreground.
// Run: npm run test:window
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { matchGame, matchExePath, setExtraTitle } = require('../main/src/app/win32.cjs');

let checked = 0;
let errors = 0;
const test = (name, fn) => {
  checked++;
  try {
    fn();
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

if (errors) {
  console.error(`${errors} de ${checked} testes falharam.`);
  process.exit(1);
}
console.log(`janela do jogo: ${checked} testes OK`);
