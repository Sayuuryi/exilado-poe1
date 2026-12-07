// Converts Exile-UI's PoE1 stash tab slot table (data/global/[stash-ninja] tabs.json, MIT) into
// renderer/public/data/stash-tabs.json, used by the stash prices overlay (#/stash-prices).
// The positions stay in Exile-UI's 1440p reference units: x/y null means "continue the row" (Exile-UI writes 0), exactly
// as its Init_stash() reads them; the overlay scales them to the game window at run time (stash-layout.ts).
// Box size and gap per tab are Exile-UI's PoE1 defaults (modules/stash-ninja.ahk, Init_stash, vars.stash.tabs).
// Usage: node dataParser/import-stash-tabs.mjs "<Exile-UI folder>"
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = process.argv[2];
if (!src) {
  console.error('Uso: node dataParser/import-stash-tabs.mjs "<pasta do Exile-UI>"');
  process.exit(1);
}
const file = path.join(src, 'data', 'global', '[stash-ninja] tabs.json');
const out = path.join(root, 'renderer', 'public', 'data', 'stash-tabs.json');

/**
 * Exile-UI PoE1 defaults: box = floor(h / box), gap = round(h * gap[0] / gap[1]). Essences use a fixed 4 px gap in
 * Exile-UI ([24, 4]): written as gap [4, 0], which stash-layout.ts reads as "4 pixels at any height".
 */
const TAB_SIZES = {
  currency1: { box: 24, gap: [1, 90] },
  currency2: { box: 24, gap: [1, 90] },
  currency3: { box: 24, gap: [1, 90] },
  fragments: { box: 24, gap: [1, 72] },
  threads: { box: 20, gap: [1, 72] },
  essences: { box: 24, gap: [4, 0] },
  blight: { box: 24, gap: [1, 60] },
  delirium: { box: 20, gap: [1, 72] },
  delve: { box: 20, gap: [1, 80] },
  ultimatum: { box: 20, gap: [1, 90] },
};

/** poe.ninja PoE1 exchange types read per tab (all are in NINJA_TYPES of main/src/trade/trade.cjs). */
const TAB_TYPES = {
  currency1: ['Currency'],
  currency2: ['Currency', 'Fragment', 'Astrolabe'],
  currency3: ['Currency', 'Fragment', 'AllflameEmber'],
  fragments: ['Fragment'],
  threads: ['Thread'],
  essences: ['Essence'],
  blight: ['Oil'],
  delirium: ['DeliriumOrb', 'Fragment'],
  delve: ['Fossil', 'Resonator'],
  ultimatum: ['Currency'],
};

/** Stash order (the selector follows it). */
const ORDER = ['currency1', 'currency2', 'currency3', 'fragments', 'threads', 'essences', 'blight', 'delirium', 'delve', 'ultimatum'];

/**
 * Sub-tab buttons of PoE1 (Exile-UI Stash()): currency buttons are round(h/36) high and 4.5 times as wide; the others
 * (fragments/threads) round(h * 19/720) high and 4 times as wide.
 */
const BUTTON = (tab) => (tab.startsWith('currency') ? { size: [1, 36], wide: 4.5 } : { size: [19, 720], wide: 4 });

const REF = 1440;
const FOLDER = 47;
/** Exile-UI: "potent", "powerful" and "prime" resonators are drawn taller; "powerful" and "prime" also wider, and the
 * row steps h/12 (120 reference pixels) after a "prime" one. */
const BIG = 120;
const round2 = (n) => Math.round(n * 100) / 100;
/** Exile-UI writes 0 for "same as the slot before" (null here, so a real 0 can never be mistaken for it). */
const coord = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n !== 0 ? n : null;
};

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const tabs = {};
const problems = [];
for (const id of [...ORDER, ...Object.keys(raw).filter((k) => !ORDER.includes(k))]) {
  const list = raw[id];
  if (!Array.isArray(list)) continue;
  const size = TAB_SIZES[id];
  if (!size) {
    problems.push(`aba sem tamanho conhecido: ${id}`);
    continue;
  }
  const w = round2(REF / size.box);
  const slots = [];
  const buttons = [];
  for (const entry of list) {
    const [x, y, name, ninjaId] = entry;
    // "tab_currency2": the game's own sub-tab button, not an item.
    if (typeof name === 'string' && name.startsWith('tab_')) {
      const b = BUTTON(id);
      buttons.push({ x: coord(x), y: coord(y), tab: name.slice(4), size: b.size, wide: b.wide });
      continue;
    }
    if (typeof ninjaId !== 'string' || !ninjaId) problems.push(`${id}: slot sem id do poe.ninja (${name})`);
    const slot = { x: coord(x), y: coord(y), w, h: w, name: String(name), ninjaId: String(ninjaId || '') };
    if (/potent|powerful|prime/i.test(slot.name)) slot.h = BIG;
    if (/powerful|prime/i.test(slot.name)) slot.w = BIG;
    if (/prime/i.test(slot.name)) slot.step = BIG;
    slots.push(slot);
  }
  if (slots[0] && (slots[0].x === null || slots[0].y === null) && !buttons.length) problems.push(`${id}: o primeiro slot precisa de x e y`);
  tabs[id] = { box: size.box, gap: size.gap, types: TAB_TYPES[id] || [], slots, buttons };
}

const data = { ref: REF, folder: FOLDER, tabs };
// One slot per line: small file, readable diffs when a patch moves a slot.
const lines = (arr) => arr.map((s) => '    ' + JSON.stringify(s)).join(',\n');
const tabText = Object.entries(tabs).map(
  ([id, t]) =>
    `  ${JSON.stringify(id)}: {"box": ${t.box}, "gap": ${JSON.stringify(t.gap)}, "types": ${JSON.stringify(t.types)},\n   "buttons": [${t.buttons.length ? '\n' + lines(t.buttons) + '\n   ' : ''}],\n   "slots": [\n${lines(t.slots)}\n   ]}`,
);
const text = `{"ref": ${data.ref}, "folder": ${data.folder}, "tabs": {\n${tabText.join(',\n')}\n}}\n`;
JSON.parse(text); // the hand-made layout must still be valid JSON
fs.writeFileSync(out, text);
const count = Object.values(tabs).reduce((n, t) => n + t.slots.length, 0);
console.log(`stash-tabs.json: ${Object.keys(tabs).length} abas, ${count} slots`);
for (const p of problems) console.log('aviso: ' + p);
