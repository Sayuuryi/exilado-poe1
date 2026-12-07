/**
 * Path of Exile 1 Atlas maps (current patch) and their bosses from poedb.tw/us/Atlas_of_Worlds ("Atlas" tab), into
 * renderer/public/data/atlas-maps.json, used by the map tracker (map-tracker.service.ts), and the official picture of each
 * map into renderer/public/atlas/<id>.webp (atlas screen). Pictures already there are not requested again.
 * id = the map name in lowercase letters only ("Underground River" → "undergroundriver"): the tracker gets the same key
 * from the Client.txt area id by dropping its "MapWorlds" or "MapAtlas" prefix ("MapWorldsUndergroundRiver").
 * Usage: node dataParser/import-poedb-atlas-poe1.mjs   (run again after a patch that changes the Atlas)
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'renderer', 'public', 'data', 'atlas-maps.json');
const res = await fetch('https://poedb.tw/us/Atlas_of_Worlds', { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)' } });
if (!res.ok) throw new Error(`poedb: HTTP ${res.status}`);
const page = await res.text();

const start = page.indexOf('id="Atlas"');
if (start < 0) throw new Error('poedb: aba "Atlas" não encontrada (a página mudou?). atlas-maps.json não foi tocado.');
const end = page.indexOf('class="tab-pane', start + 20);
const block = page.slice(start, end > 0 ? end : undefined);

const text = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const key = (name) => name.toLowerCase().replace(/[^a-z]/g, '');

const maps = new Map();
for (const card of block.split('<div class="col">').slice(1)) {
  const name = /<div class="flex-grow-1 ms-2"><div class="">([^<]+)<\/div>/.exec(card);
  if (!name) continue;
  const tier = /Tier: <span[^>]*>(\d+)</.exec(card);
  if (!tier) continue; // unique and special maps have no tier on the Atlas
  const fights = /Boss Fights: <span class='colourDefault'>(.*?)<\/span><\/div>/.exec(card);
  const bosses = fights ? [...fights[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => text(m[1]).toLowerCase()) : [];
  const n = text(name[1]);
  const img = /src="(https:\/\/cdn\.poedb\.tw\/image\/Art\/2DItems\/Maps\/[^"]+\.webp)"/.exec(card);
  maps.set(key(n), { id: key(n), name: n, tier: Number(tier[1]), boss: bosses.length ? bosses.join(' + ') : null, img: img?.[1] });
}
if (maps.size < 50) throw new Error(`poedb: só ${maps.size} mapas lidos (a página mudou?). atlas-maps.json não foi tocado.`);

const picDir = path.join(root, 'renderer', 'public', 'atlas');
fs.mkdirSync(picDir, { recursive: true });
let pics = 0;
for (const m of maps.values()) {
  const dest = path.join(picDir, m.id + '.webp');
  if (!m.img || (fs.existsSync(dest) && fs.statSync(dest).size > 100)) continue;
  const r = await fetch(m.img, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)' } });
  if (r.ok) {
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
    pics++;
  } else console.log('ERRO imagem', m.name, r.status);
  await new Promise((ok) => setTimeout(ok, 80));
}
console.log(`imagens novas: ${pics}`);

const list = [...maps.values()].map(({ img, ...m }) => m).sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(
  out,
  JSON.stringify(
    {
      _source: `Atlas do PoE1 (poedb.tw/us/Atlas_of_Worlds, ${new Date().toISOString().slice(0, 10)}): mapas, tier e chefes. Gerado por dataParser/import-poedb-atlas-poe1.mjs.`,
      maps: list,
    },
    null,
    1,
  ) + '\n',
);
console.log(`atlas-maps.json: ${list.length} mapas`);
