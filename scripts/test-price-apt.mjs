// Price check (Ctrl+D) gathers prices like Awakened PoE Trade: defaults of the filters and the query sent to the site.
// Usage: npm run test:price
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

// The plan modules import each other without extensions: bundled into one temporary file first.
const root = path.resolve(import.meta.dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'price-apt-'));
const entry = path.join(dir, 'entry.ts');
const src = (p) => JSON.stringify(path.join(root, p).split(path.sep).join('/'));
fs.writeFileSync(
  entry,
  [
    `export { parseItem } from ${src('renderer/src/parser/item-parser.ts')};`,
    `export { buildPlan } from ${src('renderer/src/web/price-check/filters/create-plan.ts')};`,
    `export { buildSearchQuery } from ${src('renderer/src/web/price-check/trade/pathofexile-trade.ts')};`,
    `export { groupListings, needsMore } from ${src('renderer/src/web/price-check/trade/listing-rows.ts')};`,
    `export { withRange } from ${src('renderer/src/web/price-check/filters/util.ts')};`,
  ].join('\n'),
);
const out = path.join(dir, 'bundle.mjs');
globalThis.window ??= {};
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { parseItem, buildPlan, buildSearchQuery, groupListings, needsMore, withRange } = await import(pathToFileURL(out).href);
fs.rmSync(dir, { recursive: true, force: true });

// Site data stand-in: every line has a stat id, nothing is an option stat or a currency.
const data = {
  statId: (key, types) => (/originator/i.test(key) ? { id: 'implicit.stat_2696470877', type: 'implicit' } : { id: `${types[0]}.${key}`, type: types[0] }),
  optionStat: () => null,
  localOf: () => undefined,
  uniquesOf: () => [],
  hasType: () => true,
  transfigured: () => undefined,
  currency: () => undefined,
  exchangeId: () => null,
  exchangeOf: () => null,
};

let errors = 0;
let checked = 0;
const test = (name, fn) => {
  checked++;
  try {
    fn();
  } catch (err) {
    errors++;
    console.log(`ERRO: ${name}\n  ${String(err.message).split('\n').join('\n  ')}`);
  }
};
const plan = (text) => buildPlan(parseItem(text), data, 10);
const query = (p, listing = 'securable') => buildSearchQuery(p, listing).query;
const misc = (q) => q.filters.misc_filters?.filters ?? {};

const RARE_BOOTS = `Item Class: Boots
Rarity: Rare
Gale Stride
Two-Toned Boots
--------
Armour: 120
Energy Shield: 30
--------
Item Level: 84
--------
+12% to Fire and Lightning Resistances (implicit)
--------
+70 to maximum Life
+40 to Strength
+30% to Cold Resistance
+20% to Chaos Resistance
30% increased Movement Speed`;

const UNIQUE = `Item Class: Belts
Rarity: Unique
Foulborn Headhunter
Leather Belt
--------
Item Level: 84
--------
+35 to maximum Life (implicit)
--------
+50(40-55) to Strength
+50(40-60) to Dexterity
+60(50-60) to maximum Life
20(20-30)% increased Damage with Hits against Rare monsters
When you Kill a Rare monster, you gain its Modifiers for 60 seconds`;

const GEM = `Item Class: Skill Gems
Rarity: Gem
Cyclone
--------
Level: 20 (Max)
Quality: +20%
--------
Corrupted`;

test('raro: limpo, não espelhado, não fraturado, não único, sem colapsar no instant buyout', () => {
  const p = plan(RARE_BOOTS);
  const q = query(p);
  assert.equal(q.status.option, 'securable');
  assert.equal(q.filters.type_filters.filters.rarity.option, 'nonunique');
  assert.deepEqual(misc(q).corrupted, { option: 'false' });
  assert.deepEqual(misc(q).mirrored, { option: 'false' });
  assert.deepEqual(misc(q).fractured_item, { option: 'false' });
  assert.equal(q.filters.trade_filters?.filters?.collapse, undefined);
  assert.deepEqual(query(p, 'available').filters.trade_filters.filters.collapse, { option: 'true' });
});

test('raro: pseudo de vida PoE1 (2 de força = 1 de vida) e movimento desmarcado', () => {
  const p = plan(RARE_BOOTS);
  const life = p.stats.find((s) => s.tradeId === 'pseudo.pseudo_total_life');
  assert.equal(life.value, 90);
  assert.equal(life.enabled, true);
  const ms = p.stats.find((s) => s.tradeId === 'pseudo.pseudo_increased_movement_speed');
  assert.equal(ms.enabled, false);
  assert.ok(p.stats.filter((s) => !s.hidden && /movement speed/i.test(s.text)).length === 1, 'movimento aparece uma vez só');
  const ele = p.stats.find((s) => s.tradeId === 'pseudo.pseudo_total_elemental_resistance');
  assert.equal(ele.value, 54);
  assert.equal(ele.enabled, true);
  assert.equal(p.stats.find((s) => s.tradeId === 'pseudo.pseudo_total_chaos_resistance').enabled, true);
  assert.ok(p.stats.filter((s) => s.tag === 'explicit').every((s) => !s.enabled), 'nenhum explícito marcado');
});

test('único: foulborn reconhecido, modificadores variáveis desmarcados, implícito escondido', () => {
  const it = parseItem(UNIQUE);
  assert.equal(it.name, 'Headhunter');
  assert.equal(it.foulborn, true);
  const p = plan(UNIQUE);
  const q = query(p);
  assert.equal(q.name, 'Headhunter');
  assert.deepEqual(misc(q).foulborn_item, { option: 'true' });
  assert.deepEqual(misc(q).corrupted, { option: 'false' });
  assert.equal(misc(q).fractured_item, undefined);
  assert.ok(p.stats.filter((s) => s.tag === 'implicit').every((s) => s.hidden), 'implícito escondido');
  assert.ok(p.stats.filter((s) => s.kind === 'stat' && !s.hidden).every((s) => !s.enabled), 'nada marcado');
});

test('único: margem sobre a faixa do roll; roll perfeito busca exato', () => {
  assert.deepEqual(withRange(50, 10, { lo: 40, hi: 55 }, true), { min: 48, max: null });
  assert.deepEqual(withRange(60, 10, { lo: 50, hi: 60 }, true), { min: 60, max: null });
  assert.deepEqual(withRange(62, 10, { lo: 60, hi: 65 }), { min: 60, max: null });
  assert.deepEqual(withRange(62, 10), { min: 55, max: null });
});

test('gema corrompida 20/20: nível e qualidade, sem a duas vezes corrompida, chaos/divine, colapsada', () => {
  const p = plan(GEM);
  const q = query(p);
  assert.equal(q.type, 'Cyclone');
  assert.deepEqual(misc(q).gem_level, { min: 20 });
  assert.deepEqual(misc(q).quality, { min: 20 });
  assert.equal(misc(q).corrupted, undefined);
  assert.deepEqual(misc(q).twice_corrupted, { option: 'false' });
  assert.deepEqual(q.filters.trade_filters.filters.price, { option: 'chaos_divine' });
  assert.deepEqual(q.filters.trade_filters.filters.collapse, { option: 'true' });
});

test('anel sem qualidade: deixa os catalisados de fora', () => {
  const p = plan(`Item Class: Rings
Rarity: Rare
Doom Loop
Diamond Ring
--------
Item Level: 84
--------
20% increased Global Critical Strike Chance (implicit)
--------
+60 to maximum Life`);
  assert.deepEqual(misc(query(p)).quality, { max: 0 });
});

test('agrupamento: mesmo vendedor e preço junta; instant buyout de equipamento não junta', () => {
  const row = (account, amount, instant = false) => ({ account, amount, currency: 'chaos', instant, count: 1 });
  const rows = [row('a', 5), row('a', 5), row('b', 6), row('a', 9)];
  assert.deepEqual(groupListings(rows).map((r) => [r.account, r.count]), [['a', 3], ['b', 1]]);
  const inst = [row('a', 5, true), row('a', 5, true)];
  assert.equal(groupListings(inst, false).length, 2);
  assert.equal(groupListings(inst, true).length, 1);
  assert.equal(needsMore(groupListings(rows), 20, 50), true);
  assert.equal(needsMore(groupListings(rows), 100, 500), false);
});

test('mapa 16.5: tier pelo nome e Originator marcado', () => {
  const p = plan(`Item Class: Maps
Rarity: Normal
Map (Tier 16)
--------
Monster Level: 83
--------
Item Level: 84
--------
Area is Influenced by the Originator's Memories (implicit)
--------
Travel to a Map of this tier or lower by using this in a personal Map Device. Maps can only be used once.`);
  assert.equal(p.title, 'Map (Tier 16)');
  const q = query(p);
  assert.deepEqual(q.filters.map_filters.filters.map_tier, { min: 16, max: 16 });
  const ids = q.stats[0].filters.map((f) => f.id);
  assert.ok(ids.includes('implicit.stat_2696470877'), 'Originator na pesquisa: ' + JSON.stringify(ids));
});

test('mapa comum: sem Originator, só o tier', () => {
  const p = plan(`Item Class: Maps
Rarity: Normal
Map (Tier 16)
--------
Monster Level: 83
--------
Item Level: 84
--------
Travel to a Map of this tier or lower by using this in a personal Map Device. Maps can only be used once.`);
  const q = query(p);
  assert.deepEqual(q.filters.map_filters.filters.map_tier, { min: 16, max: 16 });
  assert.equal(q.stats[0].filters.length, 0);
});

console.log(errors ? `${errors} de ${checked} testes falharam` : `preço como o Awakened PoE Trade: ${checked} testes OK`);
process.exit(errors ? 1 : 0);
