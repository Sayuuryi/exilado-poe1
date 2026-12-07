// Downloads the Path of Exile 1 item icons listed by poe.ninja (currencies, fragments, oils, essences, fossils, scarabs,
// cards, maps...) into renderer/public/icons/ninja/*.png and writes renderer/public/data/icons.json (lowercase English
// name -> file). The pictures come from the official CDN (web.poecdn.com) through the addresses poe.ninja gives.
// The app uses the local file and only goes to the internet when the item is new and not here yet.
// Usage: node dataParser/import-icons.mjs [--standard] [--clean]   (npm run icons)
//   --clean removes the old files first (the PoE2 icons of the original app).
// The icons are game art (use cleared by the author, see docs/REGRAS.md). Already downloaded ones are not requested again.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'renderer', 'public', 'icons', 'ninja');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';
const NINJA = 'https://poe.ninja/poe1/api';
/** Exchange types (same list as NINJA_TYPES in main/src/trade/trade.cjs). 3.30: Threads replaced Scarabs. */
const EXCHANGE = ['Currency', 'Fragment', 'Thread', 'Oil', 'Fossil', 'Resonator', 'Essence', 'DivinationCard', 'Artifact', 'Tattoo', 'Omen', 'Runegraft', 'AllflameEmber', 'Astrolabe', 'DeliriumOrb'];
/** Item types (stash overview): maps, so the map screens have their pictures. */
const STASH = ['Map', 'UniqueMap', 'Invitation', 'Beast', 'Incubator'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
};

if (process.argv.includes('--clean')) fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
const state = await (await get(`${NINJA}/data/index-state`)).json();
// No silent fallback: icons and names would come from the wrong league. Standard only when asked (--standard).
const league = process.argv.includes('--standard') ? 'Standard' : (state.economyLeagues ?? []).find((l) => !/hardcore|standard|ruthless/i.test(l.name))?.name;
if (!league) throw new Error('poe.ninja did not list the current league (index-state changed?). icons.json was not touched; use --standard to force Standard.');
console.log('liga:', league);

const iconsFile = path.join(root, 'renderer', 'public', 'data', 'icons.json');
const names = {};
const jobs = [];
const failed = [];
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9._-]+/g, '_');
const add = (kind, id, name, url) => {
  if (!url || !name) return;
  const key = name.toLowerCase();
  if (names[key]) return;
  const file = `${slug(kind)}-${slug(id)}.png`;
  names[key] = 'icons/ninja/' + file;
  jobs.push({ url: url.startsWith('http') ? url : 'https://web.poecdn.com' + url, file });
};

for (const kind of EXCHANGE) {
  try {
    const j = await (await get(`${NINJA}/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=${kind}`)).json();
    for (const it of j.items ?? []) add(kind, it.id, it.name, it.image);
    console.log(kind, (j.items ?? []).length);
  } catch (e) {
    console.log('ERRO', kind, e.message);
    failed.push(kind);
  }
  await sleep(400);
}
for (const kind of STASH) {
  try {
    const j = await (await get(`${NINJA}/economy/stash/current/item/overview?league=${encodeURIComponent(league)}&type=${kind}`)).json();
    // Maps: one picture per base (the tier changes only the colour), named by the base.
    for (const it of j.lines ?? []) add(kind, it.detailsId ?? it.name, it.baseType && kind === 'Map' ? it.baseType : it.name, it.icon);
    console.log(kind, (j.lines ?? []).length);
  } catch (e) {
    console.log('ERRO', kind, e.message);
    failed.push(kind);
  }
  await sleep(400);
}
if (failed.length === EXCHANGE.length + STASH.length) throw new Error('poe.ninja: no category answered. icons.json was not touched.');

let done = 0;
let fresh = 0;
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const dest = path.join(outDir, job.file);
      if (!fs.existsSync(dest) || fs.statSync(dest).size < 100) {
        try {
          fs.writeFileSync(dest, Buffer.from(await (await get(job.url)).arrayBuffer()));
          fresh++;
          await sleep(60);
        } catch (e) {
          console.log('ERRO', job.file, e.message);
          for (const [n, f] of Object.entries(names)) if (f.endsWith(job.file)) delete names[n];
        }
      }
      done++;
    }
  }),
);

fs.writeFileSync(iconsFile, JSON.stringify({ league, generated: new Date().toISOString().slice(0, 10), names }));
if (failed.length) {
  console.log('ATENÇÃO: categorias com erro:', failed.join(', '));
  process.exitCode = 1;
}
const total = fs.readdirSync(outDir).reduce((s, f) => s + fs.statSync(path.join(outDir, f)).size, 0);
console.log(`${Object.keys(names).length} nomes, ${done} arquivos (${fresh} novos), ${(total / 1048576).toFixed(1)} MB em renderer/public/icons/ninja`);
