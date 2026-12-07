// PoE1 craft engine test (no UI): node scripts/test-craft-engine.mjs
// Real data (renderer/public/data/craft, from poedb): Rings and Bows. Rules: see the top of craft-engine.ts.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as E from '../renderer/src/web/craft/craft-engine.ts';

const root = path.resolve(import.meta.dirname, '..');
const load = (slug) => JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/craft', slug + '.json'), 'utf8'));
const rings = load('Rings');
const bows = load('Bows');
const base = rings.bases.find((b) => b.name === 'Diamond Ring') ?? rings.bases[0];
const fresh = (ilvl = 84, data = rings) => ({ slug: data.slug, base: data === rings ? base : data.bases[0], ilvl, rarity: 'normal', mods: [], sockets: 0, socketed: [] });
const cur = (id) => E.CURRENCIES.find((m) => m.id === id);
let seed = 12345;
const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks++;
};
const sides = (it) => [it.mods.filter((m) => m.row.gen === 1).length, it.mods.filter((m) => m.row.gen === 2).length];
const legal = (it) => {
  const [p, s] = sides(it);
  const max = it.rarity === 'magic' ? 1 : it.rarity === 'rare' ? 3 : 0;
  ok(p <= max && s <= max, `lados ${p}/${s} acima do limite ${max} (${it.rarity})`);
  ok(new Set(it.mods.map((m) => m.row.fam)).size === it.mods.length, 'família repetida');
  ok(it.mods.every((m) => m.row.lvl <= it.ilvl), 'modificador acima do nível do item');
};

// Data: PoE1 classes from poedb, with bench and essences.
ok(rings.mods.length > 100 && rings.essences.length > 50 && rings.bench.length > 50, 'dados de anéis do poedb');
ok(!rings.mods.some((r) => r.w <= 0), 'só modificadores com peso');
ok(E.OMENS.length === 0 && E.FLUXES.length === 0, 'sem omens/fluxes do PoE2');

// Transmutation: normal -> magic with 1 or 2 modifiers; 1 and 2 both happen.
const counts = new Set();
for (let i = 0; i < 200; i++) {
  const r = E.apply(fresh(), rings, cur('transmute'), [], rnd);
  ok(r.ok && r.item.rarity === 'magic' && r.item.mods.length >= 1 && r.item.mods.length <= 2, 'transmute');
  legal(r.item);
  counts.add(r.item.mods.length);
}
ok(counts.has(1) && counts.has(2), 'transmute dá 1 e 2 modificadores');
ok(E.apply(E.apply(fresh(), rings, cur('transmute'), [], rnd).item, rings, cur('transmute'), [], rnd).key === 'craft.err.needNormal', 'transmute só em normal');

// Alteration rerolls a magic item; Augmentation fills it to 2; Regal makes it rare with 1 more.
let magic = E.apply(fresh(), rings, cur('transmute'), [], () => 0.1).item; // 0.1 < 0.5 -> 1 modifier
ok(magic.mods.length === 1, 'transmute com 1');
const aug = E.apply(magic, rings, cur('augment'), [], rnd);
ok(aug.ok && aug.item.mods.length === 2 && new Set(aug.item.mods.map((m) => m.row.gen)).size === 2, 'augment: um prefixo e um sufixo');
ok(E.apply(aug.item, rings, cur('augment'), [], rnd).key === 'craft.err.full', 'augment cheio');
const alt = E.apply(aug.item, rings, cur('alter'), [], rnd);
ok(alt.ok && alt.item.rarity === 'magic' && alt.removed.length === 2, 'alteration refaz');
legal(alt.item);
const reg = E.apply(aug.item, rings, cur('regal'), [], rnd);
ok(reg.ok && reg.item.rarity === 'rare' && reg.item.mods.length === 3, 'regal');

// Alchemy and Chaos: 4 to 6 modifiers, about 8/3/1 in 12.
const dist = { 4: 0, 5: 0, 6: 0 };
let rare = null;
for (let i = 0; i < 1200; i++) {
  const r = E.apply(fresh(), rings, cur('alchemy'), [], rnd);
  ok(r.ok && r.item.rarity === 'rare', 'alchemy');
  legal(r.item);
  dist[r.item.mods.length]++;
  rare = r.item;
}
ok(dist[4] > 700 && dist[5] > 220 && dist[6] > 50 && dist[6] < 160, 'alchemy 4/5/6: ' + JSON.stringify(dist));
const ch = E.apply(rare, rings, cur('chaos'), [], rnd);
ok(ch.ok && ch.removed.length === rare.mods.length && ch.item.mods.length >= 4, 'chaos refaz tudo');
legal(ch.item);

// Exalted up to 6, then full.
let it = E.apply(fresh(), rings, cur('alchemy'), [], () => 0.1).item; // 4 modifiers
while (it.mods.length < 6) {
  const x = E.apply(it, rings, cur('exalt'), [], rnd);
  ok(x.ok, 'exalt');
  it = x.item;
}
legal(it);
ok(E.apply(it, rings, cur('exalt'), [], rnd).key === 'craft.err.full', 'exalt cheio');

// Annulment removes 1; Divine rerolls values only; Scouring makes it normal.
const an = E.apply(it, rings, cur('annul'), [], rnd);
ok(an.ok && an.item.mods.length === 5 && an.removed.length === 1, 'annul');
const dv = E.apply(it, rings, cur('divine'), [], rnd);
ok(dv.ok && dv.item.mods.map((m) => m.row.id).join() === it.mods.map((m) => m.row.id).join(), 'divine mantém os modificadores');
const sc = E.apply(it, rings, cur('scour'), [], rnd);
ok(sc.ok && sc.item.rarity === 'normal' && sc.item.mods.length === 0, 'scouring');
ok(E.apply(fresh(), rings, cur('scour'), [], rnd).key === 'craft.err.needMagicOrRare', 'scouring em normal');

// Fracturing: rare with 4+; the fractured one survives Chaos and Scouring.
const fr = E.apply(it, rings, cur('fracture'), [], rnd);
ok(fr.ok && fr.item.mods.filter((m) => m.fractured).length === 1, 'fracture');
const frMod = fr.item.mods.find((m) => m.fractured);
const fch = E.apply(fr.item, rings, cur('chaos'), [], rnd);
ok(fch.ok && fch.item.mods.some((m) => m.uid === frMod.uid && m.fractured), 'fraturado fica no chaos');
const fsc = E.apply(fr.item, rings, cur('scour'), [], rnd);
ok(fsc.ok && fsc.item.mods.length === 1 && fsc.item.rarity === 'rare', 'fraturado fica no scouring');
ok(E.apply(fr.item, rings, cur('fracture'), [], rnd).key === 'craft.err.alreadyFractured', 'só uma fratura');

// Essences: tiers, normal-only for Whispering..Wailing (and their level cap), rare reroll from Screaming up.
const ess = E.essenceMaterials(rings);
const low = ess.find((m) => m.rank === 1);
const high = ess.find((m) => m.rank === 7);
ok(low && low.capLvl === 35 && high && !high.capLvl, 'essências e limites');
ok(E.essenceType(high.name).startsWith('Essence of'), 'tipo de essência');
for (let i = 0; i < 100; i++) {
  const r = E.apply(fresh(), rings, low, [], rnd);
  ok(r.ok && r.item.rarity === 'rare' && r.item.mods.some((m) => m.src === 'essence' && m.row.id === low.row.id), 'essência sussurrante');
  ok(r.item.mods.filter((m) => m.src !== 'essence').every((m) => m.row.lvl <= 35), 'essência sussurrante: outros até nível 35');
  legal(r.item);
}
ok(E.apply(rare, rings, low, [], rnd).key === 'craft.err.needNormal', 'sussurrante não refaz raro');
const hr = E.apply(rare, rings, high, [], rnd);
ok(hr.ok && hr.item.mods.some((m) => m.src === 'essence') && hr.removed.length === rare.mods.length, 'ensurdecedora refaz raro');
legal(hr.item);
ok(E.apply(magic, rings, high, [], rnd).key === 'craft.err.needNormalOrRare', 'essência não vai em mágico');

// Bench: one crafted modifier on a free side, removable; Divine leaves it alone; Annulment can take it.
const bench = E.benchMaterials(rings);
ok(bench[0].action === 'unbench' && bench.length === rings.bench.length + 1, 'materiais da bancada');
const four = E.apply(fresh(), rings, cur('alchemy'), [], () => 0.1).item;
const [p4] = sides(four);
const benchRow = bench.find((m) => m.action === 'bench' && m.row.gen === (p4 < 3 ? 1 : 2) && !four.mods.some((x) => x.row.fam === m.row.fam));
const bc = E.apply(four, rings, benchRow, [], rnd);
ok(bc.ok && bc.item.mods.filter((m) => m.src === 'crafted').length === 1, 'bancada adiciona');
ok(E.apply(bc.item, rings, benchRow, [], rnd).key === 'craft.err.benchHas', 'uma da bancada');
const crafted = bc.item.mods.find((m) => m.src === 'crafted');
const dvc = E.apply(bc.item, rings, cur('divine'), [], () => 0.999);
ok(dvc.item.mods.find((m) => m.uid === crafted.uid).vals.join() === crafted.vals.join(), 'divine não mexe na bancada');
const ub = E.apply(bc.item, rings, bench[0], [], rnd);
ok(ub.ok && !ub.item.mods.some((m) => m.src === 'crafted'), 'remove da bancada');
ok(E.apply(four, rings, bench[0], [], rnd).key === 'craft.err.noCrafted', 'nada para remover');
const bn = E.apply(fresh(), rings, benchRow, [], rnd);
ok(bn.ok && bn.item.rarity === 'magic' && bn.item.mods.length === 1 && bn.item.mods[0].src === 'crafted', 'bancada em normal vira mágico');

// Item level: a low item never rolls high-level modifiers.
for (let i = 0; i < 100; i++) legal(E.apply(fresh(20), rings, cur('alchemy'), [], rnd).item);

// Pool: the chances add up to 100% on a fresh rare; Chaos pool counts only the fractured modifier.
const pool = E.poolGroups({ ...fresh(), rarity: 'rare' }, rings);
ok(Math.abs(pool.groups.reduce((s, g) => s + g.chance, 0) - 1) < 1e-9, 'chances somam 100%');
ok(E.chaosPoolItem(fr.item).mods.length === 1, 'pool do chaos só com o fraturado');

// Another class works the same (bows).
legal(E.apply(fresh(84, bows), bows, cur('alchemy'), [], rnd).item);

console.log(`craft PoE1: ${checks} verificações OK (alquimia 4/5/6 = ${dist[4]}/${dist[5]}/${dist[6]})`);
