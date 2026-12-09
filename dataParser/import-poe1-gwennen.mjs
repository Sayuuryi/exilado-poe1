// Item bases worth gambling at Gwennen (Expedition) for the regex (renderer/public/data/regex/gwennen.json):
// bases of global drop uniques that poe.ninja prices in the PoE1 league, most valuable first.
// Usage: node dataParser/import-poe1-gwennen.mjs [league]
//
// - Which uniques Gwennen can give: Path of Building Community unique data (a "Source:" line = boss, Heist, recipe or legacy only).
// - Prices: poe.ninja (unique armour, weapons and jewellery; no Foulborn, Replica or linked versions).
// - Portuguese names: renderer/public/data/names-pt.json (poedb.tw).
// Same file format as the item base regex; "extra" holds every other base name, so each search piece finds only its base.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cacheDir = path.join(import.meta.dirname, '.cache-pob');
const out = path.join(root, 'renderer', 'public', 'data', 'regex', 'gwennen.json');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';
const league = process.argv[2] || 'Covens';
const POB = 'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding/dev/src/Data/Uniques';
// Gwennen sells armour, weapons and jewellery.
const FILES = ['amulet', 'axe', 'belt', 'body', 'boots', 'bow', 'claw', 'dagger', 'gloves', 'helmet', 'mace', 'quiver', 'ring', 'shield', 'staff', 'sword', 'wand'];
const NINJA = ['UniqueArmour', 'UniqueWeapon', 'UniqueAccessory'];
// A base is listed when its best unique is worth at least this (chaos), and shows uniques worth at least MIN_SHOW.
const MIN_BASE = 15;
const MIN_SHOW = 5;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Chaos per Divine in the league (poe.ninja exchange rates: divines per chaos). */
async function chaosPerDivine() {
  const res = await fetch(`https://poe.ninja/poe1/api/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=Currency`, {
    headers: { 'User-Agent': UA },
  });
  const rate = res.ok ? Number((await res.json()).core?.rates?.divine) : 0;
  return rate > 0 ? Math.round(1 / rate) : 0;
}

async function pobFile(name) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${name}.lua`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  await sleep(500);
  const res = await fetch(`${POB}/${name}.lua`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`PoB ${name}: HTTP ${res.status}`);
  const text = await res.text();
  fs.writeFileSync(file, text);
  return text;
}

/** Unique name → { base, global } from the PoB data. */
const pob = new Map();
for (const f of FILES) {
  for (const block of (await pobFile(f)).split('[[').slice(1)) {
    const lines = block.split(']]')[0].split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const [name, base] = lines;
    if (!name || !base) continue;
    pob.set(name, { base, global: !lines.some((l) => l.startsWith('Source:')) });
  }
}

const prices = new Map();
for (const type of NINJA) {
  await sleep(1500);
  const res = await fetch(`https://poe.ninja/poe1/api/economy/stash/current/item/overview?league=${encodeURIComponent(league)}&type=${type}`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`poe.ninja ${type}: HTTP ${res.status}`);
  for (const l of (await res.json()).lines ?? []) {
    if (l.links || /^(Foulborn|Replica) /.test(l.name)) continue;
    // Several rows of the same unique (variants): the cheapest is what a plain drop is worth.
    const cur = prices.get(l.name);
    if (!cur || l.chaosValue < cur.chaos) prices.set(l.name, { chaos: l.chaosValue, base: l.baseType });
  }
}

const names = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'names-pt.json'), 'utf8'));
const bases = new Map();
let skipped = 0;
for (const [name, p] of prices) {
  const info = pob.get(name);
  // Gwennen never sells talismans nor the plain "Ring" (only the mirrored Kalandra rings use it).
  if (/ Talisman$/.test(p.base) || p.base === 'Ring') continue;
  if (!info || !info.global || info.base !== p.base) {
    if (info && !info.global && p.chaos >= MIN_BASE) skipped++;
    continue;
  }
  if (p.chaos < MIN_SHOW) continue;
  const b = bases.get(p.base) ?? { en: p.base, pt: names.bases[p.base] ?? p.base, sub: '', uniques: [] };
  b.uniques.push({ en: name, pt: names.uniques[name] ?? name, chaos: Math.round(p.chaos) });
  bases.set(p.base, b);
}
const list = [...bases.values()]
  .map((b) => ({ ...b, uniques: b.uniques.sort((x, y) => y.chaos - x.chaos) }))
  .filter((b) => b.uniques[0].chaos >= MIN_BASE)
  .sort((x, y) => y.uniques[0].chaos - x.uniques[0].chaos);
const listed = new Set(list.map((b) => b.en));
const extra = {
  en: Object.keys(names.bases).filter((n) => !listed.has(n)),
  pt: Object.entries(names.bases).filter(([n]) => !listed.has(n)).map(([, pt]) => pt),
};
fs.writeFileSync(out, JSON.stringify({ bases: list, mods: [], extra, league, minToken: 7, chaosPerDivine: await chaosPerDivine(), date: new Date().toLocaleDateString('sv-SE') }));
console.log(`gwennen: ${list.length} bases (${league}); ${skipped} valuable uniques left out (boss, Heist or legacy only)`);
