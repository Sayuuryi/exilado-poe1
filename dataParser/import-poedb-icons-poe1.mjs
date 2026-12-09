/**
 * Path of Exile 1 item pictures from poedb.tw (official game art, served from cdn.poedb.tw):
 *  - equipment, flask, jewel and gem bases → renderer/public/icons/bases/*.webp and renderer/public/data/base-icons.json
 *    (lowercase English base name → file), used by the loot filter screen;
 *  - campaign quest rewards named in data/guide.json → renderer/public/icons/quest/*.webp and data/item-icons.json.
 * Reads the English class pages cached by import-poedb-names-poe1.mjs (dataParser/.cache-poedb/names_us_*.html) and
 * fetches the few other pages it needs, one at a time. Already downloaded pictures are not requested again.
 * Usage: node dataParser/import-poedb-icons-poe1.mjs [--clean]   (--clean removes the old PoE2 pictures first)
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
const basesDir = path.join(root, 'renderer', 'public', 'icons', 'bases');
const questDir = path.join(root, 'renderer', 'public', 'icons', 'quest');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BASE_PAGES = [
  'Claws', 'Daggers', 'Rune_Daggers', 'Wands', 'One_Hand_Swords', 'Thrusting_One_Hand_Swords', 'One_Hand_Axes',
  'One_Hand_Maces', 'Sceptres', 'Bows', 'Staves', 'Warstaves', 'Two_Hand_Swords', 'Two_Hand_Axes', 'Two_Hand_Maces',
  'Fishing_Rods', 'Quivers', 'Shields', 'Gloves', 'Boots', 'Body_Armours', 'Helmets', 'Amulets', 'Rings', 'Belts',
  'Trinkets', 'Life_Flasks', 'Mana_Flasks', 'Hybrid_Flasks', 'Utility_Flasks', 'Tinctures', 'Jewels', 'Abyss_Jewels', 'Relics',
];

async function page(name) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, 'names_us_' + name.replace(/[^\w-]/g, '_') + '.html');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  await sleep(700);
  const res = await fetch('https://poedb.tw/us/' + name, { headers: UA });
  const html = res.ok ? await res.text() : '';
  fs.writeFileSync(file, html);
  return html;
}

const decode = (s) => s.replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').trim();
const slugKey = (s) => decodeURIComponent(s).replace(/^\/us\//, '');
/** Picture next to each link: <a ... href="Iron_Gauntlets"><img ... src="https://cdn.poedb.tw/image/Art/2DItems/...webp"> */
const ICON = /href="([^"#?]+)"><img[^>]*src="(https:\/\/cdn\.poedb\.tw\/image\/Art\/2DItems\/[^"]+\.(?:webp|png))"/g;
/** Item link with its English name (normal bases only: uniques share the base picture or have their own art). */
const NAME = /<a class="(?:whiteitem|item_currency|gem_(?:red|green|blue|white))[^"]*"[^>]*href="([^"#?]+)"[^>]*>(?:<img[^>]*>)?([^<]{2,80})<\/a>/g;

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 100) return false;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  await sleep(80);
  return true;
}

if (process.argv.includes('--clean')) {
  fs.rmSync(basesDir, { recursive: true, force: true });
  fs.rmSync(questDir, { recursive: true, force: true });
}
fs.mkdirSync(basesDir, { recursive: true });
fs.mkdirSync(questDir, { recursive: true });

/* Bases */
const baseNames = {};
let fresh = 0;
for (const p of BASE_PAGES) {
  const html = await page(p);
  const iconBySlug = new Map([...html.matchAll(ICON)].map((m) => [slugKey(m[1]), m[2]]));
  let n = 0;
  for (const m of html.matchAll(NAME)) {
    const name = decode(m[2]);
    const url = iconBySlug.get(slugKey(m[1]));
    if (!url || baseNames[name.toLowerCase()]) continue;
    const file = path.basename(new URL(url).pathname);
    try {
      if (await download(url, path.join(basesDir, file))) fresh++;
      baseNames[name.toLowerCase()] = 'icons/bases/' + file;
      n++;
    } catch (e) {
      console.log('ERRO', name, e.message);
    }
  }
  console.log(p, n);
}
fs.writeFileSync(
  path.join(root, 'renderer', 'public', 'data', 'base-icons.json'),
  JSON.stringify({ generated: new Date().toISOString().slice(0, 10), source: 'poedb.tw (PoE1)', names: baseNames }),
);
console.log('bases', Object.keys(baseNames).length, 'novas', fresh);

/* Campaign quest rewards named in the guide */
const guide = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'guide.json'), 'utf8'));
// Reward lines keep the names in "items" (text or list); bonus steps keep {item, verb} objects.
const wanted = new Set();
JSON.stringify(guide, (k, v) => {
  if ((k === 'item' || k === 'items') && typeof v === 'string') wanted.add(v);
  if (k === 'items' && Array.isArray(v)) for (const x of v) if (typeof x === 'string') wanted.add(x);
  return v;
});
/** Generic rewards with no item page of their own: a common gem of each kind stands for them. */
const GENERIC = {
  'Skill Gem': 'https://cdn.poedb.tw/image/Art/2DItems/Gems/Fireball.webp',
  'Support Gem': 'https://cdn.poedb.tw/image/Art/2DItems/Gems/Support/AddedFireDamage.webp',
};
const questItems = [];
for (const name of [...wanted].sort()) {
  const slug = name.replace(/'/g, '').replace(/ /g, '_');
  const html = GENERIC[name] ? '' : await page(slug);
  // The item page shows its own picture first.
  const m = GENERIC[name] ? [, GENERIC[name]] : /<img[^>]*src="(https:\/\/cdn\.poedb\.tw\/image\/Art\/2DItems\/[^"]+\.(?:webp|png))"/.exec(html);
  if (!m) {
    console.log('sem imagem:', name);
    continue;
  }
  const file = name.replace(/'/g, '').replace(/[^A-Za-z0-9-]+/g, '_') + '.webp';
  try {
    await download(m[1], path.join(questDir, file));
    questItems.push(name);
  } catch (e) {
    console.log('ERRO', name, e.message);
  }
}
fs.writeFileSync(
  path.join(root, 'renderer', 'public', 'data', 'item-icons.json'),
  JSON.stringify({ _source: 'Imagens dos itens da campanha do PoE1 (poedb.tw), em icons/quest/. Gerado por dataParser/import-poedb-icons-poe1.mjs.', items: questItems }, null, 1) + '\n',
);
console.log('itens da campanha', questItems.length, '/', wanted.size, questItems.join(', '));
