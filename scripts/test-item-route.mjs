// Checks which special item the omnikey copied in PoE1 (skill/support gem, anoint oil), with texts in the format the game
// copies in English and Portuguese (scripts/fixtures/itens-gemas-oleos-poe1.txt, blocks separated by =====).
// Usage: npm run test:items
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { routeItem, emotionOf, EMOTIONS } = require('../main/src/app/item-route.cjs');

const root = path.resolve(import.meta.dirname, '..');
let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

const fixture = fs.readFileSync(path.join(root, 'scripts/fixtures/itens-gemas-oleos-poe1.txt'), 'utf8');
const blocks = fixture.split(/^=====\s*$/m).map((b) => b.trim()).filter(Boolean);

/** Expected result of each fixture block, in file order (only the fields that matter). */
const expected = [
  { kind: 'gem', lang: 'en', name: 'Lightning Arrow of Electrocution', support: false, level: 21, quality: 23, corrupted: true },
  { kind: 'gem', lang: 'en', name: 'Added Fire Damage Support', support: true, level: 20, quality: 20, corrupted: false },
  { kind: 'emotion', lang: 'en', emotion: 'Golden', ancient: false, count: 3, max: 10 },
  { kind: 'emotion', lang: 'en', emotion: 'Clear', ancient: false, count: 25 },
  { kind: 'emotion', lang: 'pt', emotion: 'Golden', ancient: false, count: 2 },
  { kind: 'gem', lang: 'pt', name: 'Suporte: Dano Adicional de Fogo', support: true, level: 3, quality: 0 },
];

same(blocks.length, expected.length, 'número de blocos do fixture');
blocks.forEach((text, i) => {
  const got = routeItem(text);
  const want = expected[i] || {};
  const label = `bloco ${i + 1} (${text.split('\n')[2] || ''})`;
  for (const [k, v] of Object.entries(want)) same(got[k], v, `${label}.${k}`);
  // CRLF from the Windows clipboard gives the same answer.
  same(routeItem(text.replace(/\n/g, '\r\n')), got, `${label} com CRLF`);
});

// Not special items: nothing is routed.
same(routeItem('').kind, null, 'texto vazio');
same(routeItem('qualquer texto\ncopiado').kind, null, 'texto que não é item');
same(routeItem('Item Class: Stackable Currency\nRarity: Currency\nExalted Orb\n--------\nStack Size: 3/20').kind, null, 'moeda comum');
same(routeItem('Item Class: Rings\nRarity: Rare\nLiquid Band\nRuby Ring').kind, null, 'anel com "Liquid" no nome');

// Every oil (English and the Portuguese names stored in names-pt.json) maps to the same base name.
const names = JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/names-pt.json'), 'utf8'));
const all = { ...names.items, ...names.bases };
let ptFound = 0;
for (const oil of EMOTIONS) {
  same(emotionOf(`${oil} Oil`), { emotion: oil, ancient: false }, `${oil} Oil`);
  const pt = all[`${oil} Oil`];
  ok(pt, `${oil} Oil sem nome em português`);
  if (pt) {
    same(emotionOf(pt), { emotion: oil, ancient: false }, `${oil} Oil = ${pt}`);
    ptFound++;
  }
}
// Other oils are not anoint ingredients.
same(emotionOf('Tainted Oil'), null, 'Tainted Oil');
same(emotionOf('Reflective Oil'), null, 'Reflective Oil');
same(EMOTIONS.length, 14, '14 óleos');

if (errors) {
  console.log(`\n${errors} de ${checked} conferências falharam.`);
  process.exit(1);
}
console.log(`itens especiais: ${blocks.length} textos do jogo e ${ptFound} óleos em português, ${checked} conferências OK`);
