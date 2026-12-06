/**
 * Generates renderer/public/data/names-pt.json (English → Portuguese) for Path of Exile 1 from the poedb.tw /pt/ pages:
 * item classes (Gloves → Luvas), bases, uniques, currencies/cards/fragments (items) and campaign areas
 * (The Twilight Strand → Costa do Crepúsculo). The Portuguese client writes these names in the item text and in
 * Client.txt, so the app turns them back into English.
 * One request at a time, with a pause; pages are cached in dataParser/.cache-poedb/ (outside Git). Credit in NOTICE.md.
 *
 * Usage: node dataParser/import-poedb-names-poe1.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://poedb.tw/pt/';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)' };
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Equipment and gem pages: their items go to "bases". */
const BASE_PAGES = [
  'Claws', 'Daggers', 'Rune_Daggers', 'Wands', 'One_Hand_Swords', 'Thrusting_One_Hand_Swords', 'One_Hand_Axes',
  'One_Hand_Maces', 'Sceptres', 'Bows', 'Staves', 'Warstaves', 'Two_Hand_Swords', 'Two_Hand_Axes', 'Two_Hand_Maces',
  'Fishing_Rods', 'Quivers', 'Shields', 'Gloves', 'Boots', 'Body_Armours', 'Helmets', 'Amulets', 'Rings', 'Belts',
  'Trinkets', 'Life_Flasks', 'Mana_Flasks', 'Hybrid_Flasks', 'Utility_Flasks', 'Jewels', 'Abyss_Jewels', 'Maps',
  'Skill_Gems', 'Support_Gems',
];
/** Stackable pages: their items go to "items" (currencies, cards, fragments). */
const ITEM_PAGES = ['Stackable_Currency', 'Divination_Cards', 'Map_Fragments'];

const decode = (s) =>
  s
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();
const slugToName = (slug) => decodeURIComponent(slug).replace(/^\/pt\//, '').replace(/_/g, ' ').trim();

async function get(page) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, 'names_pt_' + page.replace(/[^\w-]/g, '_') + '.html');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8') || null;
  await sleep(700);
  const res = await fetch(BASE + page, { headers: UA });
  const html = res.ok ? await res.text() : '';
  fs.writeFileSync(file, html);
  return html || null;
}

const titleOf = (html) => /<title>([^<]+?) - PoEDB/.exec(html ?? '')?.[1];
const LINK = /<a class="(?:whiteitem|uniqueitem|currencyitem|gemitem|item_currency|divination)[^"]*"[^>]*href="([^"#?]+)"[^>]*>([^<]{2,80})<\/a>/g;

const classes = {};
const bases = {};
const items = {};
const uniques = {};
const areas = {};

for (const [pages, target] of [
  [BASE_PAGES, bases],
  [ITEM_PAGES, items],
]) {
  for (const cat of pages) {
    const html = await get(cat);
    if (!html) {
      console.warn('falhou', cat);
      continue;
    }
    const title = titleOf(html);
    if (title) classes[slugToName(cat)] = decode(title);
    let n = 0;
    for (const m of html.matchAll(LINK)) {
      const en = slugToName(m[1]);
      const pt = decode(m[2]);
      if (en && pt && !target[en] && !bases[en] && !items[en]) {
        target[en] = pt;
        n++;
      }
    }
    console.log(cat, '→', title, n);
  }
}

// Uniques: <a class="UniqueItem" href="/pt/Headhunter"><span class="uniqueName">Caçador de Cabeças</span>
const uhtml = await get('Unique_item');
for (const m of (uhtml ?? '').matchAll(/href="\/pt\/([^"#?]+)"[^>]*>\s*<span class="uniqueName">([^<]+)<\/span>/g)) {
  const en = slugToName(m[1]);
  if (!uniques[en]) uniques[en] = decode(m[2]);
}
console.log('únicos', Object.keys(uniques).length);

// Areas: poedb drops apostrophes from addresses (Lioneye's Watch → Lioneyes_Watch) and some names carry "The".
const areaData = JSON.parse(fs.readFileSync(path.resolve('renderer/public/data/areas.json'), 'utf8'));
const slug = (name) => encodeURIComponent(name.replace(/'/g, '').replace(/ /g, '_'));
for (const a of areaData.areas) {
  if (areas[a.name]) continue;
  for (const candidate of [a.name, 'The ' + a.name, a.name.replace(/^The /, '')]) {
    const title = titleOf(await get(slug(candidate)));
    if (title) {
      areas[a.name] = decode(title);
      break;
    }
  }
}
console.log('áreas', Object.keys(areas).length, '/', new Set(areaData.areas.map((a) => a.name)).size);

const out = {
  _source: 'Nomes em português do Path of Exile 1 extraídos de poedb.tw (/pt/), que por sua vez vêm dos dados do jogo.',
  classes,
  bases,
  uniques,
  areas,
  items,
  monsters: {},
};
fs.writeFileSync(path.resolve('renderer/public/data/names-pt.json'), JSON.stringify(out, null, 1) + '\n');
console.log('classes', Object.keys(classes).length, 'bases', Object.keys(bases).length, 'itens', Object.keys(items).length, 'únicos', Object.keys(uniques).length, 'áreas', Object.keys(areas).length);
