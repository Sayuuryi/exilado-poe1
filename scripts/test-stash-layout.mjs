// Checks the stash prices overlay: slot positions against Exile-UI's formulas (Init_stash in modules/stash-ninja.ahk)
// at 1080p, 1440p and 2160p, the data file, and the price text/threshold rules.
// Usage: npm run test:stash   (with the Exile-UI clone next to the project, every slot of every tab is compared too)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

// The app imports TypeScript files without extension.
registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith('./') && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const sl = await import('../renderer/src/web/stash-prices/stash-layout.ts');

const root = path.resolve(import.meta.dirname, '..');
let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

const data = JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/stash-tabs.json'), 'utf8'));
const slot = (tab, h, name, opts) => {
  const s = sl.layoutTab(data.tabs[tab], h, opts).slots.find((x) => x.name === name);
  return s ? [s.x, s.y, s.size] : null;
};

/* 1) A few slots worked out by hand from Exile-UI's PoE1 formulas */
// currency1: box h//24, gap Round(h/90). 1440p: box 60, gap 16; 1080p: box 45, gap 12.
same(slot('currency1', 1440, 'scroll fragment'), [83, 248, 60], '1440p fragmento de pergaminho (Floor 83,99999: razão com 10 casas, como o Exile-UI)');
same(slot('currency1', 1440, 'scroll of wisdom'), [159, 248, 60], '1440p segue a linha (83 + 60 + 16)');
same(slot('currency1', 1080, 'scroll fragment'), [62, 186, 45], '1080p fragmento de pergaminho');
same(slot('currency1', 1080, 'scroll of wisdom'), [119, 186, 45], '1080p segue a linha (62 + 45 + 12)');
same(slot('currency1', 1080, 'scroll fragment', { inFolder: true }), [62, 221, 45], '1080p aba em pasta (Floor 221,25)');
same(slot('currency1', 1080, 'scroll of wisdom', { offsetX: 3, offsetY: -2 }), [122, 184, 45], 'ajuste fino');
// Essences: fixed 4 px gap at any height (Exile-UI [24, 4]).
same(sl.gapSize(1080, data.tabs.essences), 4, 'essências: 4 px em 1080p');
same(sl.gapSize(2160, data.tabs.essences), 4, 'essências: 4 px em 2160p');
// Delve resonators: "powerful"/"prime" tags are h/12 wide and tall, "potent" only tall (1440p: 120).
const delve = new Map(sl.layoutTab(data.tabs.delve, 1440).slots.map((x) => [x.name, x]));
same([delve.get('prime chaotic resonator').w, delve.get('prime chaotic resonator').h], [120, 120], 'ressonador prime maior');
same([delve.get('potent chaotic resonator').w, delve.get('potent chaotic resonator').h], [72, 120], 'ressonador potent só mais alto');
// Sub-tab buttons: currency ones Round(h/36) high and 4.5 times as wide; fragments/threads Round(h*19/720) and 4 times.
const btn = sl.layoutTab(data.tabs.currency1, 1440).buttons;
same(btn.map((b) => [b.tab, b.x, b.y, b.w, b.h]), [['currency1', 125, 186, 180, 40], ['currency2', 351, 186, 180, 40], ['currency3', 580, 186, 180, 40]], '1440p botões das abas de moedas');
const fbtn = sl.layoutTab(data.tabs.fragments, 1440).buttons;
same(fbtn.map((b) => [b.tab, b.w, b.h]), [['fragments', 152, 38], ['threads', 152, 38]], '1440p botões de fragmentos e segmentos');

/* 2) Data file */
const tabs = sl.tabIds(data);
same(tabs.length, 10, 'abas do Exile-UI (PoE1)');
for (const id of tabs) {
  const t = data.tabs[id];
  ok(t.slots.length > 0, `${id}: sem slots`);
  ok(t.slots[0].x && t.slots[0].y, `${id}: primeiro slot sem x/y`);
  // Shards and the scroll fragment have no poe.ninja id (no price, as in Exile-UI).
  ok(t.slots.every((s) => s.ninjaId === '' || /^[a-z0-9-]+$/.test(s.ninjaId)), `${id}: id do poe.ninja estranho`);
  ok(t.types.length > 0, `${id}: sem tipo do poe.ninja`);
  // Every slot stays inside a 16:9 game window and inside the stash's left part (Exile-UI: width h * 37/60).
  for (const h of [1080, 1440, 2160]) {
    const placed = sl.layoutTab(t, h).slots;
    ok(placed.every((s) => s.x >= 0 && s.y >= 0 && s.x + s.w <= Math.floor((h * 37) / 60) + s.w && s.y + s.h <= h), `${id} ${h}p: slot fora do baú`);
  }
}
same(sl.validTab(data, 'nada'), 'currency1', 'aba que sumiu volta para a primeira');
same(sl.validTab(data, 'threads'), 'threads', 'aba que existe');

/* 3) Every slot of every tab against an independent copy of Exile-UI's loop, reading its own file */
// EXILE_UI=<folder>, or a _referencia/Exile-UI folder next to the project (also from a git worktree inside it).
const findExileUi = () => {
  if (process.env.EXILE_UI) return process.env.EXILE_UI;
  for (let dir = root; ; dir = path.dirname(dir)) {
    const p = path.join(dir, '_referencia', 'Exile-UI');
    if (fs.existsSync(p)) return p;
    if (path.dirname(dir) === dir) return '';
  }
};
const rawFile = path.join(findExileUi(), 'data', 'global', '[stash-ninja] tabs.json');
if (fs.existsSync(rawFile)) {
  const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
  // vars.stash.tabs (PoE1): [box divisor, gap]; gap is written per height below (essences: a fixed 4).
  const TABS = { delve: [20, (h) => Math.round(h / 80)], essences: [24, () => 4], fragments: [24, (h) => Math.round(h / 72)], threads: [20, (h) => Math.round(h / 72)], currency1: [24, (h) => Math.round(h / 90)], currency2: [24, (h) => Math.round(h / 90)], currency3: [24, (h) => Math.round(h / 90)], blight: [24, (h) => Math.round(h / 60)], delirium: [20, (h) => Math.round(h / 72)], ultimatum: [20, (h) => Math.round(h / 90)] };
  let compared = 0;
  for (const h of [720, 1080, 1200, 1440, 1600, 2160]) {
    for (const folder of [false, true]) {
      for (const [tab, list] of Object.entries(raw)) {
        const [div, gapOf] = TABS[tab];
        const dBox = Math.floor(h / div);
        const gap = gapOf(h);
        const expect = new Map();
        let xC = 0;
        let yC = 0;
        for (const a of list) {
          const x0 = Number(a[0]);
          const y0 = Number(a[1]);
          // A "prime" resonator steps h/12 instead of one box.
          xC = x0 ? Math.floor(Number((x0 / 1440).toFixed(10)) * h) : xC + (/prime/.test(a[2]) ? h / 12 : dBox) + gap;
          yC = y0 ? Math.floor(((y0 + (folder ? 47 : 0)) / 1440) * h) : yC;
          if (!String(a[2]).startsWith('tab_')) expect.set(a[2], [Math.floor(xC), yC]);
        }
        const got = new Map(sl.layoutTab(data.tabs[tab], h, { inFolder: folder }).slots.map((s) => [s.name, [s.x, s.y]]));
        same(got.size, expect.size, `${tab} ${h}p: número de slots`);
        for (const [name, xy] of expect) {
          compared++;
          same(got.get(name), xy, `${tab} ${h}p${folder ? ' pasta' : ''}: ${name}`);
        }
      }
    }
  }
  console.log(`(comparado com o Exile-UI: ${compared} posições)`);
} else console.log('(Exile-UI não encontrado em _referencia: só as posições escritas à mão)');

/* 4) Price text and the player's minimum */
const rates = { exalted: 400, chaos: 30 };
same(sl.formatPrice(1.5, rates, 'exalted', 'pt-BR'), { n: '1,5', unit: 'div' }, 'a partir de 0,8 div em Divine');
same(sl.formatPrice(0.8, rates, 'exalted', 'en-US'), { n: '0.8', unit: 'div' }, 'limite de 0,8 div');
same(sl.formatPrice(0.05, rates, 'exalted', 'en-US'), { n: '20', unit: 'ex' }, 'abaixo em exalted');
same(sl.formatPrice(0.05, rates, 'chaos', 'en-US'), { n: '1.5', unit: 'c' }, 'abaixo em chaos');
same(sl.formatPrice(0.0001, rates, 'exalted', 'en-US'), { n: '0.04', unit: 'ex' }, 'valor pequeno com 2 casas');
same(sl.formatPrice(0.00001, rates, 'exalted', 'en-US'), { n: '0.004', unit: 'ex' }, 'abaixo de 0,01 não vira 0');
same(sl.formatPrice(0.0000123, rates, 'exalted', 'pt-BR'), { n: '0,0049', unit: 'ex' }, 'abaixo de 0,01 com 2 dígitos');
same(sl.formatPrice(0.1, {},'exalted', 'en-US'), { n: '0.1', unit: 'div' }, 'sem câmbio fica em Divine');
same(sl.formatPrice(25000, rates, 'exalted', 'en-US'), { n: '25k', unit: 'div' }, 'número grande encurtado');
ok(sl.passesMin(0.01, rates, 'exalted', 1), '4 ex passa do mínimo 1');
ok(!sl.passesMin(0.001, rates, 'exalted', 1), '0,4 ex não passa do mínimo 1');
ok(sl.passesMin(0.001, rates, 'exalted', 0), 'sem mínimo mostra tudo com preço');
ok(!sl.passesMin(0, rates, 'exalted', 0), 'sem preço não aparece');
same([...sl.bestIds([{ id: 'a', div: 1 }, { id: 'b', div: 3 }, { id: 'c', div: 2 }, { id: 'd', div: 3 }, { id: 'e', div: 0 }])], ['b', 'd', 'c'], 'os 3 mais caros, empate na ordem do baú');

// Items read from the account: names in lower case, stacks summed, every overlay tab mapped to an account tab.
{
  const counts = { 'chaos orb': 120, 'divine orb': 3 };
  ok(sl.ownedCount(counts, 'Chaos Orb') === 120, 'nome do baú em minúsculas casa com o da conta');
  ok(sl.ownedCount(counts, 'Exalted Orb') === 0, 'item que não tem = 0');
  const prices = new Map([['chaos', 0.005], ['divine', 1]]);
  const slots = [{ name: 'chaos orb', ninjaId: 'chaos' }, { name: 'divine orb', ninjaId: 'divine' }, { name: 'mirror of kalandra', ninjaId: 'mirror' }];
  ok(Math.abs(sl.ownedTotal(slots, counts, prices) - 3.6) < 1e-9, 'total = soma de quantidade × preço');
  for (const t of sl.tabIds(data)) ok(!!sl.ACCOUNT_TAB_TYPE[t], `aba ${t} tem tipo na conta`);
}

console.log(errors ? `\n${errors} erro(s) em ${checked} checagens` : `ok: ${checked} checagens`);
process.exit(errors ? 1 : 0);
