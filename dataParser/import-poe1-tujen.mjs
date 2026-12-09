// What Tujen (Expedition) haggles for, for the regex (renderer/public/data/regex/tujen.json): currency, fragments,
// essences, fossils, resonators, oils and delirium orbs that poe.ninja prices in the PoE1 league, most valuable first.
// Usage: node dataParser/import-poe1-tujen.mjs [league]
//
// Portuguese names: renderer/public/data/names-pt.json (poedb.tw). Same file format as the item base regex;
// "extra" holds the cheaper items of the same kinds, so a search piece never finds them.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'renderer', 'public', 'data', 'regex', 'tujen.json');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';
const league = process.argv[2] || 'Covens';
const TYPES = {
  Currency: { en: 'Currency', pt: 'Moeda' },
  Fragment: { en: 'Fragment', pt: 'Fragmento' },
  Essence: { en: 'Essence', pt: 'Essência' },
  Fossil: { en: 'Fossil', pt: 'Fóssil' },
  Resonator: { en: 'Resonator', pt: 'Ressonador' },
  Oil: { en: 'Oil', pt: 'Óleo' },
  DeliriumOrb: { en: 'Delirium Orb', pt: 'Orbe de Delírio' },
};
// Worth listing from this value per unit (chaos); Chaos Orb itself is the price unit, not something to look for.
const MIN_CHAOS = 2;
const SKIP = new Set(['Chaos Orb']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const names = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'names-pt.json'), 'utf8'));
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
/** Portuguese name from the app list, else from the poedb page title (cached). */
async function pt(en) {
  const known = names.items[en] ?? names.bases[en] ?? names.uniques[en];
  if (known) return known;
  fs.mkdirSync(cacheDir, { recursive: true });
  const slug = en.replace(/ /g, '_');
  const file = path.join(cacheDir, `pt_item_${slug.replace(/[^w-]/g, '_')}.html`);
  let html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (!html) {
    await sleep(1500);
    const res = await fetch(`https://poedb.tw/pt/${encodeURIComponent(slug)}`, { headers: { 'User-Agent': UA } });
    html = res.ok ? await res.text() : '';
    if (html) fs.writeFileSync(file, html);
  }
  return /<title>([^<]+?) - PoEDB/.exec(html)?.[1]?.replace(/\s+/g, ' ').trim() || en;
}

let chaosPerDivine = 0;
const listed = [];
const cheap = [];
for (const [type, note] of Object.entries(TYPES)) {
  await sleep(1500);
  const res = await fetch(`https://poe.ninja/poe1/api/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=${type}`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`poe.ninja ${type}: HTTP ${res.status}`);
  const j = await res.json();
  const rate = Number(j.core?.rates?.divine);
  if (rate > 0) chaosPerDivine = Math.round(1 / rate);
  const value = new Map((j.lines ?? []).map((l) => [l.id, Number(l.primaryValue) || 0]));
  for (const item of j.items ?? []) {
    if (SKIP.has(item.name)) continue;
    const chaos = value.get(item.id) ?? 0;
    const row = { en: item.name, pt: await pt(item.name), sub: '', chaos: Math.round(chaos), note };
    (chaos >= MIN_CHAOS ? listed : cheap).push(row);
  }
}
listed.sort((a, b) => b.chaos - a.chaos);
const missing = [...listed, ...cheap].filter((r) => r.pt === r.en && !/^[A-Z][a-z]+'s /.test(r.en)).map((r) => r.en);
fs.writeFileSync(
  out,
  JSON.stringify({
    bases: listed,
    mods: [],
    extra: { en: cheap.map((r) => r.en), pt: cheap.map((r) => r.pt) },
    league,
    minToken: 7,
    chaosPerDivine,
    date: new Date().toLocaleDateString('sv-SE'),
  }),
);
console.log(`tujen: ${listed.length} items (${league}); ${cheap.length} cheaper ones left out; no Portuguese name: ${missing.length}`);
if (missing.length) console.log(missing.slice(0, 20).join(', '));
