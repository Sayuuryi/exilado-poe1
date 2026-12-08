// Usage: npm run anoints:data
// PoE1 anoint recipes for the price check ("Allocates X" on an amulet → the three oils). Source: the newest passive tree of
// Path of Building Community (PoE1), src/TreeData/<version>/tree.lua, straight from its GitHub repository.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseLuaTable } = require('../main/src/pob/pob2-data.cjs');

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'renderer', 'public', 'data', 'anoints.json');
const REPO = 'PathOfBuildingCommunity/PathOfBuilding';
const UA = { 'User-Agent': 'guia-do-exilado-poe1-import' };

// Blight oils, cheapest to rarest (same order as main/src/app/item-route.cjs); the number in "map" is the index here.
const OILS = ['Clear', 'Sepia', 'Amber', 'Verdant', 'Teal', 'Azure', 'Indigo', 'Violet', 'Crimson', 'Black', 'Opalescent', 'Silver', 'Golden', 'Prismatic'];

async function get(url, as = 'text') {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return as === 'json' ? res.json() : res.text();
}

// Newest plain tree folder ("3_30"; "3_30_ruthless" and alternate trees are left out).
const dirs = await get(`https://api.github.com/repos/${REPO}/contents/src/TreeData`, 'json');
const version = dirs
  .map((d) => d.name)
  .filter((n) => /^\d+_\d+$/.test(n))
  .sort((a, b) => {
    const [a1, a2] = a.split('_').map(Number);
    const [b1, b2] = b.split('_').map(Number);
    return a1 - b1 || a2 - b2;
  })
  .pop();
if (!version) throw new Error('Nenhuma árvore encontrada no PoB Community.');
const tree = parseLuaTable(await get(`https://raw.githubusercontent.com/${REPO}/master/src/TreeData/${version}/tree.lua`));

const ptNames = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'names-pt.json'), 'utf8'));
const pt = ptNames.bases ?? {};
const icons = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'icons.json'), 'utf8')).names;

const oils = OILS.map((o) => {
  const en = `${o} Oil`;
  return { id: `${o.toLowerCase()}-oil`, en, pt: pt[en] || en, icon: icons[en.toLowerCase()] || '' };
});
const missing = oils.filter((o) => !o.icon || o.pt === o.en).map((o) => o.en);
if (missing.length) throw new Error(`Óleo sem imagem ou nome em português: ${missing.join(', ')}`);

const map = {};
for (const n of Object.values(tree.nodes || {})) {
  const recipe = Array.isArray(n?.recipe) ? n.recipe : n?.recipe && typeof n.recipe === 'object' ? Object.values(n.recipe) : [];
  if (!n?.name || recipe.length !== 3) continue;
  const idx = recipe.map((r) => OILS.indexOf(String(r).replace(/Oil$/, '')));
  if (idx.some((i) => i < 0)) throw new Error(`Receita com óleo desconhecido em ${n.name}: ${recipe.join(', ')}`);
  map[`allocates ${String(n.name).toLowerCase()}`] = idx;
}
if (Object.keys(map).length < 200) throw new Error('Poucas receitas lidas: a árvore mudou de formato (anoints.json não foi alterado).');

fs.writeFileSync(
  out,
  JSON.stringify({
    _source: `Path of Building Community (PoE1), src/TreeData/${version}/tree.lua no GitHub; imagens e nomes dos óleos de icons.json e names-pt.json. Gerado por dataParser/build-anoints.mjs.`,
    version,
    oils,
    map,
  }) + '\n',
);
console.log(`anoints.json: árvore ${version}, ${Object.keys(map).length} receitas, ${oils.length} óleos`);
