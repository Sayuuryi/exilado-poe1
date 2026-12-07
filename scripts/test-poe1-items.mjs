// PoE1 price check: the Ctrl+Alt+C text of PoE1 items (scripts/fixtures/itens-poe1.txt, blocks separated by =====) is
// read right (influences, links, eldritch implicits, maps, transfigured gems) and the search goes in the PoE1 trade
// filter groups (socket_filters, misc_filters, armour_filters/weapon_filters).
// Usage: npm run test:poe1-items
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const { parseItem, readSockets } = await import('../renderer/src/parser/item-parser.ts');
const { buildSearchQuery } = await import('../renderer/src/web/price-check/trade/pathofexile-trade.ts');
const { influenceFilters } = await import('../renderer/src/web/price-check/filters/pseudo/influence.ts');

let checked = 0;
let errors = 0;
const test = (name, fn) => {
  checked++;
  try {
    fn();
  } catch (err) {
    errors++;
    console.error(`FALHOU: ${name}\n  ${err.message}`);
  }
};

const blocks = fs.readFileSync(path.join(root, 'scripts/fixtures/itens-poe1.txt'), 'utf8').split(/^=====\s*$/m).map((b) => b.trim()).filter(Boolean);
const [armour, ring, starforge, gem, map, cluster] = blocks.map(parseItem);

test('sockets and links', () => {
  assert.deepEqual(readSockets('R-R-R-R-B-G'), { count: 6, links: 6 });
  assert.deepEqual(readSockets('R-G-B B'), { count: 4, links: 3 });
  assert.deepEqual(readSockets('R G B'), { count: 3, links: 0 });
  assert.deepEqual(readSockets('A A'), { count: 2, links: 0 });
  assert.deepEqual(readSockets('W-W'), { count: 2, links: 2 });
});

test('rare body armour: two influences, 6 links, tiers and crafted mod', () => {
  assert.equal(armour.base, 'Astral Plate');
  assert.equal(armour.itemLevel, 86);
  assert.equal(armour.quality, 20);
  assert.deepEqual(armour.influences, ['shaper', 'elder']);
  assert.equal(armour.socketCount, 6);
  assert.equal(armour.links, 6);
  assert.equal(armour.prefixes, 1);
  assert.equal(armour.suffixes, 2);
  assert.equal(armour.mods.find((m) => m.name === 'Prime')?.tier, 1);
  assert.equal(armour.mods.find((m) => m.name === 'of Craft')?.origin, 'crafted');
  assert.equal(armour.levelReq, 62);
});

test('ring: eldritch implicits read as implicits, Exarch and Eater influences', () => {
  assert.deepEqual(ring.influences, ['searing', 'eater']);
  assert.equal(ring.mods.filter((m) => m.kind === 'implicit').length, 3);
  assert.ok(ring.mods.some((m) => m.kind === 'implicit' && m.lines[0].some((p) => /increased Damage/.test(p.text ?? ''))));
});

test('corrupted unique weapon: properties of PoE1', () => {
  assert.equal(starforge.rarity, 'Unique');
  assert.equal(starforge.name, 'Starforge');
  assert.equal(starforge.corrupted, true);
  assert.equal(starforge.links, 6);
  assert.ok(starforge.properties.some((p) => p.label === 'Critical Strike Chance'));
  assert.deepEqual(starforge.influences, []);
});

test('transfigured gem and map', () => {
  assert.equal(gem.rarity, 'Gem');
  assert.equal(gem.name, 'Lightning Arrow of Electrocution');
  assert.equal(gem.quality, 23);
  assert.equal(gem.corrupted, true);
  assert.equal(map.itemClass, 'Maps');
  assert.equal(map.base, 'Strand Map');
  assert.ok(map.properties.some((p) => p.label === 'Map Tier' && p.value === '16'));
  // 3.30: map modifiers give Atlas Drops (trade map_bonus) instead of Item Quantity; More Threads replaced More Scarabs.
  assert.ok(map.properties.some((p) => p.label === 'Atlas Drops'));
  assert.ok(map.properties.some((p) => p.label === 'More Threads'));
});

test('synthesised and fractured flags in separate sections', () => {
  assert.equal(cluster.synthesised, true);
  assert.equal(cluster.fractured, true);
  assert.equal(cluster.base, 'Large Cluster Jewel');
});

test('influence filters: pseudo for the six, misc flags for Exarch, Eater and synthesised', () => {
  const a = influenceFilters(armour);
  assert.deepEqual(a.map((f) => f.tradeId), ['pseudo.pseudo_has_shaper_influence', 'pseudo.pseudo_has_elder_influence']);
  assert.ok(a.every((f) => f.enabled));
  const r = influenceFilters(ring);
  assert.deepEqual(r.map((f) => [f.kind, f.propKey]), [['misc', 'searing_item'], ['misc', 'tangled_item']]);
  const c = influenceFilters(cluster);
  // Synthesised base comes on (its implicits set the price); fractured stays off (the fractured mod already filters).
  assert.deepEqual(c.map((f) => [f.propKey, f.enabled]), [['synthesised_item', true], ['fractured_item', false]]);
  assert.equal(influenceFilters(starforge).length, 0);
});

const nf = (min = null, enabled = false, max = null) => ({ enabled, min, max });
const basePlan = (over = {}) => ({
  mode: 'search', title: '', subtitle: '', rarity: 'Rare', category: 'armour.chest', categoryLabel: '', isWaystone: false, canToggleBase: false,
  fixedLabel: '', unique: null, gem: null, baseType: 'Astral Plate', bulk: null, stats: [], sockets: { total: 0, empty: 0 }, augCategory: null,
  candidates: [], simQuality: null, itemQuality: 0, unmatched: [], preset: 'pseudo', canBase: false,
  filters: { byBase: false, rarity: { enabled: false, value: 'nonunique' }, ilvl: nf(86, true), quality: nf(20, true), gemLevel: nf(), tier: nf(),
    sockets: nf(6, true), links: nf(6, true), gemSockets: nf(), reqLevel: { enabled: false, min: null, max: 62 }, corrupted: 'any', twiceCorrupted: 'any',
    mirrored: 'any', sanctified: 'no', foil: 'any', noFractured: false, listed: '', currency: 'chaos' },
  ...over,
});

test('search body: PoE1 filter groups', () => {
  const plan = basePlan({ stats: [
    { key: 'prop:ar', kind: 'prop', tradeId: '', propKey: 'ar', tag: 'property', text: '', value: 1265, enabled: true, min: 1200, max: null },
    { key: 'prop:pdps', kind: 'prop', tradeId: '', propKey: 'pdps', tag: 'property', text: '', value: 400, enabled: true, min: 380, max: null },
    ...influenceFilters(armour), ...influenceFilters(ring),
  ] });
  const { query } = buildSearchQuery(plan, 'securable');
  const f = query.filters;
  assert.deepEqual(f.socket_filters.filters, { sockets: { min: 6 }, links: { min: 6 } });
  assert.deepEqual(f.misc_filters.filters.ilvl, { min: 86 });
  assert.deepEqual(f.misc_filters.filters.quality, { min: 20 });
  assert.deepEqual(f.misc_filters.filters.searing_item, { option: 'true' });
  assert.deepEqual(f.misc_filters.filters.tangled_item, { option: 'true' });
  assert.equal(f.misc_filters.filters.sanctified, undefined);
  assert.equal(f.type_filters.filters.ilvl, undefined);
  assert.deepEqual(f.armour_filters.filters.ar, { min: 1200 });
  assert.deepEqual(f.weapon_filters.filters.pdps, { min: 380 });
  assert.equal(f.equipment_filters, undefined);
  assert.deepEqual(f.trade_filters.filters.price, { option: 'chaos' });
  const ids = query.stats[0].filters.map((s) => s.id);
  assert.ok(ids.includes('pseudo.pseudo_has_shaper_influence') && ids.includes('pseudo.pseudo_has_elder_influence'));
});

test('transfigured gem searched with its discriminator', () => {
  const plan = basePlan({ category: null, baseType: null, gem: gem.name, gemType: { option: 'Lightning Arrow', discriminator: 'alt_x' } });
  const { query } = buildSearchQuery(plan, 'online');
  assert.deepEqual(query.type, { option: 'Lightning Arrow', discriminator: 'alt_x' });
});

const { buildMapTokens } = await import('../renderer/src/web/map-check/map-regex.ts');
const mapDefs = JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/map-mods.json'), 'utf8')).mods.filter((m) => m.patterns.length && Number(m.id) < 204);
test('map search tokens', () => {
  const en = buildMapTokens(mapDefs, 'en');
  const pt = buildMapTokens(mapDefs, 'pt');
  assert.ok(en.size >= 140, `inglês: ${en.size} de ${mapDefs.length}`);
  assert.ok(pt.size >= 90, `português: ${pt.size}`);
  // Reflect, no regen and max res are the mods everyone excludes: they must have a token.
  for (const id of ['001', '002', '003', '006']) assert.ok(en.get(id), `sem token ${id}`);
  // A token never hits the lines every map shows.
  for (const t of en.values()) for (const common of ['map tier', 'item quantity', 'item rarity', 'monster pack size']) assert.ok(!common.includes(t), `${t} pega "${common}"`);
});

if (errors) {
  console.error(`${errors} de ${checked} testes falharam.`);
  process.exit(1);
}
console.log(`itens PoE1: ${checked} testes OK`);
