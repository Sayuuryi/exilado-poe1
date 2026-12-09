// Beasts of the Bestiary regex (renderer/public/data/regex/beast.json): the beasts poe.ninja prices in the PoE1 league,
// most valuable first, with the Portuguese name from poedb.tw. Usage: node dataParser/import-poe1-beasts.mjs [league]
//
// Same file format as the item base regex ({ bases, mods, extra }); there are no modifiers to pick.
// Pages are cached in dataParser/.cache-poedb/ (outside Git), with a pause between requests. Sources credited in NOTICE.md.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
const out = path.join(root, 'renderer', 'public', 'data', 'regex', 'beast.json');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';
const league = process.argv[2] || 'Covens';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Chaos per Divine in the league (poe.ninja exchange rates: divines per chaos). */
async function chaosPerDivine() {
  const res = await fetch(`https://poe.ninja/poe1/api/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=Currency`, {
    headers: { 'User-Agent': UA },
  });
  const rate = res.ok ? Number((await res.json()).core?.rates?.divine) : 0;
  return rate > 0 ? Math.round(1 / rate) : 0;
}

async function poedbTitle(slug) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `pt_beast_${slug.replace(/[^\w-]/g, '_')}.html`);
  let html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (!html) {
    await sleep(1500);
    const res = await fetch(`https://poedb.tw/pt/${encodeURIComponent(slug)}`, { headers: { 'User-Agent': UA } });
    if (!res.ok) return '';
    html = await res.text();
    fs.writeFileSync(file, html);
  }
  return /<title>([^<]+?) - PoEDB/.exec(html)?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
}

const res = await fetch(`https://poe.ninja/poe1/api/economy/stash/current/item/overview?league=${encodeURIComponent(league)}&type=Beast`, {
  headers: { 'User-Agent': UA },
});
if (!res.ok) throw new Error(`poe.ninja: HTTP ${res.status}`);
const lines = (await res.json()).lines ?? [];
if (!lines.length) throw new Error(`poe.ninja: no beasts in ${league}`);

const bases = [];
const genus = new Set();
for (const l of [...lines].sort((a, b) => b.chaosValue - a.chaosValue)) {
  const pt = await poedbTitle(l.name.replace(/ /g, '_'));
  // A beast poedb does not name in Portuguese keeps the English name (the game shows it that way too).
  bases.push({ en: l.name, pt: pt && pt !== l.name.replace(/_/g, ' ') ? pt : l.name, sub: '', chaos: Math.round(l.chaosValue) });
  for (const g of String(l.baseType ?? '').split('|')) if (g && g !== 'undefined') genus.add(g);
  if (!pt) console.log(`no Portuguese name: ${l.name}`);
}
fs.writeFileSync(out, JSON.stringify({ bases, mods: [], extra: { en: [...genus], pt: [] }, league, minToken: 6, chaosPerDivine: await chaosPerDivine(), date: new Date().toLocaleDateString('sv-SE') }));
console.log(`beast: ${bases.length} beasts (${league})`);
