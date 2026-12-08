// Usage: npm run gems:catalog
// PoE1 gem catalog for the followed build (My build): name as Path of Building writes it, colour, support flag and the
// ids the build sites use. Source: Data/Gems.lua of Path of Building Community (PoE1), straight from its GitHub repository.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseGemsLua } = require('../main/src/pob/pob2-data.cjs');

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'renderer', 'public', 'data', 'gem-catalog.json');
const SOURCE = 'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding/master/src/Data/Gems.lua';

const res = await fetch(SOURCE, { headers: { 'User-Agent': 'guia-do-exilado-poe1-import' } });
if (!res.ok) throw new Error(`HTTP ${res.status} ${SOURCE}`);
const lua = (await res.text()).replace(/\r\n?/g, '\n');
const byName = parseGemsLua(lua);
if (Object.keys(byName).length < 500) throw new Error('Gems.lua changed: too few gems read (gem-catalog.json was not touched).');

// Maxroll names a gem by its variant or effect id ("RollingMagma", "SupportChanceToPoison"); one entry per gem name.
const variantOf = new Map();
const effectOf = new Map();
for (const m of lua.matchAll(/\n\t\["Metadata[^"]*"\] = \{\n\t\tname = "([^"]+)",[\s\S]*?\n\t\tvariantId = "([^"]+)",\n\t\tgrantedEffectId = "([^"]+)",/g)) {
  if (!variantOf.has(m[1])) variantOf.set(m[1], m[2]);
  if (!effectOf.has(m[1])) effectOf.set(m[1], m[3]);
}

// Mobalytics names gems by slug of the in-game name ("elemental-proliferation-support").
const slugOf = (name) =>
  name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const gems = {};
for (const [name, g] of Object.entries(byName).sort(([a], [b]) => a.localeCompare(b))) {
  if (!name || name.startsWith('[')) continue;
  const game = g.support && !/ support$/i.test(name) ? `${name} Support` : name;
  gems[name] = { id: g.gameId || '', variant: variantOf.get(name) || '', effect: effectOf.get(name) || '', slug: slugOf(game), color: g.color || 'white', support: Boolean(g.support) };
}

fs.writeFileSync(
  out,
  JSON.stringify({ _source: 'Path of Building Community (PoE1), src/Data/Gems.lua no GitHub. Gerado por dataParser/build-gem-catalog.mjs.', generated: new Date().toISOString().slice(0, 10), gems }) + '\n',
);
console.log(`gem-catalog.json: ${Object.keys(gems).length} gemas, ${[...variantOf.keys()].length} com id do Maxroll`);
