import type { Action, ApplyResult, CraftClassData, CraftItem, CraftMod, CraftRow, Material, Omen, Rarity } from './craft-types';

/**
 * Path of Exile 1 craft rules (patch 3.30). Pure functions: nothing here touches the screen. Weights, levels, essences
 * and bench modifiers come from poedb.tw (dataParser/import-poedb-craft-poe1.mjs).
 *
 * Currency effects (poedb item texts): Transmutation normal → magic; Augmentation adds a modifier to a magic item;
 * Alteration rerolls a magic item; Regal magic → rare plus one modifier; Alchemy normal → rare; Chaos rerolls a rare;
 * Exalted adds a modifier to a rare; Annulment removes a random modifier; Divine rerolls the values of the random
 * modifiers; Scouring removes all modifiers; Fracturing locks one modifier of a rare with at least 4.
 * Essences: Whispering to Wailing only on normal items, and the other modifiers are limited to level 35/45/60/75;
 * Screaming and above (and the special ones) also reforge a rare item, always with the essence modifier.
 */

/** Limit of explicit modifiers per side (prefix or suffix). Jewels take 2 per side on rares. */
const MAX_PER_SIDE: Record<Rarity, number> = { normal: 0, magic: 1, rare: 3 };
const isJewel = (item: CraftItem): boolean => /^Jewels/.test(item.slug);

/** Not used in PoE1 (PoE2 runes); kept so the shared screens compile. */
export const SERLE_FAM = '';
export const ASTRID_FAM = '';
export const isBound = (_s: { fam: string }): boolean => false;

/** Crafted (bench) modifiers the item accepts: 1. */
export const essenceMax = (_item: CraftItem): number => 1;

/** Side limit (1 = prefix, 2 = suffix). */
export const sideMax = (item: CraftItem, _gen: 1 | 2, rarity: Rarity = item.rarity): number => (rarity === 'rare' && isJewel(item) ? 2 : MAX_PER_SIDE[rarity]);

export const totalMax = (item: CraftItem): number => sideMax(item, 1, 'rare') + sideMax(item, 2, 'rare');

/* ------------------------------------------------------------------ how many modifiers */

/**
 * Number of modifiers rolled. The game does not publish these odds; these are the values the crafting community
 * measured (and Craft of Exile uses): magic 1 or 2 about half and half; rare 4/5/6 in 8/3/1 out of 12; rare jewels 3 or 4.
 */
function magicCount(rnd: () => number): number {
  return rnd() < 0.5 ? 1 : 2;
}
function rareCount(item: CraftItem, rnd: () => number): number {
  if (isJewel(item)) return rnd() < 0.5 ? 3 : 4;
  const x = rnd() * 12;
  return x < 8 ? 4 : x < 11 ? 5 : 6;
}

/* ------------------------------------------------------------------ materials */

const orb = (id: Action, name: string): Material => ({ id, action: id, name, minLvl: 0, tier: 'normal' });

/** PoE1 currencies, in the order of the stash tab. */
export const CURRENCIES: Material[] = [
  orb('transmute', 'Orb of Transmutation'),
  orb('augment', 'Orb of Augmentation'),
  orb('alter', 'Orb of Alteration'),
  orb('regal', 'Regal Orb'),
  orb('alchemy', 'Orb of Alchemy'),
  orb('chaos', 'Chaos Orb'),
  orb('exalt', 'Exalted Orb'),
  orb('annul', 'Orb of Annulment'),
  orb('divine', 'Divine Orb'),
  orb('scour', 'Orb of Scouring'),
  orb('fracture', 'Fracturing Orb'),
];

/** PoE1 has no craft omens (the PoE2 omens do not exist here). */
export const OMENS: Omen[] = [];

/** PoE2 only (desecration, alloys, fluxes, runes): empty in PoE1. */
export const boneMaterials = (_data: CraftClassData): Material[] => [];
export const alloyMaterials = (_data: CraftClassData): Material[] => [];
export const FLUXES: Material[] = [];
export const maxSockets = (_data: CraftClassData): number => 0;
export const defaultSockets = (_data: CraftClassData): number => 0;
export const socketMaterials = (_data: CraftClassData): Material[] => [];

/** Essence tier names, Whispering (1) to Deafening (7); the special essences (Horror, Hysteria...) are 8. */
export const ESSENCE_TIERS = ['Whispering', 'Muttering', 'Weeping', 'Wailing', 'Screaming', 'Shrieking', 'Deafening'];
/** Whispering to Wailing: highest level of the other modifiers they roll (poedb: "Properties restricted to level N and below"). */
const ESSENCE_CAP: Record<number, number> = { 1: 35, 2: 45, 3: 60, 4: 75 };

/** Essences of the class, one material per essence (the tiers of the same type go together in one group on screen). */
export function essenceMaterials(data: CraftClassData): Material[] {
  const out: Material[] = [];
  const seen = new Set<string>();
  for (const r of data.essences) {
    const name = r.essence?.en ?? '';
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const rank = r.rank ?? 8;
    out.push({ id: 'essence:' + name, action: 'essence', name, minLvl: 0, tier: rank <= 4 ? 'lesser' : rank <= 7 ? 'normal' : 'corrupted', rank, capLvl: ESSENCE_CAP[rank], row: r });
  }
  return out.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
}

/** Crafting bench: one material per bench modifier (all tiers), plus taking the crafted modifier off. */
export function benchMaterials(data: CraftClassData): Material[] {
  const list: Material[] = (data.bench ?? []).map((r) => ({ id: 'bench:' + r.id, action: 'bench' as const, name: 'Crafting Bench', minLvl: 0, tier: 'normal' as const, row: r }));
  return list.length ? [{ id: 'unbench', action: 'unbench', name: 'Crafting Bench', minLvl: 0, tier: 'normal' }, ...list] : [];
}

/** Essence type without the tier ("Deafening Essence of Greed" → "Essence of Greed"). */
export const essenceType = (name: string): string => name.replace(new RegExp(`^(${ESSENCE_TIERS.join('|')}) `), '');

const RANGE = /\((-?\d+(?:\.\d+)?)[—–-](-?\d+(?:\.\d+)?)\)/g;

function rangesOf(text: string): [number, number][] {
  return [...text.matchAll(RANGE)].map((m) => [Number(m[1]), Number(m[2])]);
}

const roll = (min: number, max: number, rnd: () => number): number => {
  const dec = Math.max(String(min).split('.')[1]?.length ?? 0, String(max).split('.')[1]?.length ?? 0);
  if (dec) return Math.round((min + rnd() * (max - min)) * 10 ** dec) / 10 ** dec;
  return Math.floor(min + rnd() * (max - min + 1));
};

const rollValues = (row: CraftRow, rnd: () => number): number[] => rangesOf(row.en).map(([a, b]) => roll(a, b, rnd));

export function modText(m: CraftMod, lang: 'en' | 'pt'): string {
  const t = lang === 'pt' && m.row.pt ? m.row.pt : m.row.en;
  let i = 0;
  return t.replace(RANGE, () => String(m.vals[i++] ?? ''));
}

export const genericText = (row: CraftRow, lang: 'en' | 'pt'): string => (lang === 'pt' && row.pt ? row.pt : row.en).replace(RANGE, '#');

export type TierMap = Map<string, number>;

// T1 = the family's highest level (as in game).
export function tierMap(data: CraftClassData): TierMap {
  const byFam = new Map<string, Set<number>>();
  for (const r of [...data.mods, ...data.essences]) {
    const k = r.fam + '|' + r.gen;
    (byFam.get(k) ?? byFam.set(k, new Set()).get(k)!).add(r.lvl);
  }
  const out: TierMap = new Map();
  for (const [k, set] of byFam) [...set].sort((a, b) => b - a).forEach((lvl, i) => out.set(k + '|' + lvl, i + 1));
  return out;
}

export const tierOf = (tm: TierMap, r: CraftRow): number => tm.get(r.fam + '|' + r.gen + '|' + r.lvl) ?? 1;

let uidSeq = 1;
const newUid = (): number => uidSeq++;

const count = (item: CraftItem, gen: 1 | 2): number => item.mods.filter((m) => m.row.gen === gen).length;

const slotOpen = (item: CraftItem, gen: 1 | 2, rarity: Rarity = item.rarity): boolean => count(item, gen) < sideMax(item, gen, rarity);

/**
 * Rows that can be rolled right now: item level, family not yet on the item, side with a free slot, and the essence
 * cap (`maxLvl`). `side` restricts to prefix (1) or suffix (2).
 */
function eligibleRows(item: CraftItem, data: CraftClassData, opts: { minLvl?: number; maxLvl?: number; side?: 1 | 2; rarity?: Rarity } = {}): CraftRow[] {
  const fams = new Set(item.mods.map((m) => m.row.fam));
  const rarity = opts.rarity ?? item.rarity;
  return data.mods.filter(
    (r) =>
      r.w > 0 &&
      r.lvl <= item.ilvl &&
      r.lvl >= (opts.minLvl ?? 0) &&
      r.lvl <= (opts.maxLvl ?? 999) &&
      !fams.has(r.fam) &&
      (!opts.side || r.gen === opts.side) &&
      slotOpen(item, r.gen, rarity),
  );
}

function pickWeighted<T extends { w: number }>(rows: T[], rnd: () => number): T | null {
  const total = rows.reduce((s, r) => s + r.w, 0);
  if (!total) return null;
  let x = rnd() * total;
  for (const r of rows) {
    x -= r.w;
    if (x < 0) return r;
  }
  return rows[rows.length - 1];
}

const clone = (item: CraftItem): CraftItem => ({ ...item, mods: item.mods.map((m) => ({ ...m, vals: [...m.vals] })), socketed: [...(item.socketed ?? [])], sockets: item.sockets ?? 0 });
const fail = (key: string, params?: Record<string, string | number>): ApplyResult => ({ ok: false, key, params });
const sideFull = (item: CraftItem, gen: 1 | 2): ApplyResult => fail(gen === 1 ? 'craft.err.noPrefix' : 'craft.err.noSuffix', { n: sideMax(item, gen) });

const makeMod = (row: CraftRow, rnd: () => number, src: CraftMod['src'] = 'explicit'): CraftMod => ({ uid: newUid(), row, vals: rollValues(row, rnd), src, fractured: false });

/** Rolls and puts a modifier on the item (returns null if the pool is empty). */
function addRandom(item: CraftItem, data: CraftClassData, rnd: () => number, maxLvl?: number): CraftMod | null {
  const row = pickWeighted(eligibleRows(item, data, { maxLvl }), rnd);
  if (!row) return null;
  const m = makeMod(row, rnd);
  item.mods.push(m);
  return m;
}

/** Adds random modifiers until the item has `total` (or nothing else fits). */
function fillTo(item: CraftItem, data: CraftClassData, rnd: () => number, total: number, added: CraftMod[], maxLvl?: number): void {
  while (item.mods.length < total) {
    const m = addRandom(item, data, rnd, maxLvl);
    if (!m) break;
    added.push(m);
  }
}

/** Takes every modifier off except the fractured one (reroll and Scouring). */
function clearMods(item: CraftItem, removed: CraftMod[]): void {
  removed.push(...item.mods.filter((m) => !m.fractured));
  item.mods = item.mods.filter((m) => m.fractured);
}

/** Removes one random modifier that is not fractured. Returns it, or null. */
function removeOne(item: CraftItem, rnd: () => number): CraftMod | null {
  const cand = item.mods.filter((m) => !m.fractured);
  if (!cand.length) return null;
  const m = cand[Math.floor(rnd() * cand.length)];
  item.mods.splice(item.mods.indexOf(m), 1);
  return m;
}

/** Item the Chaos Orb rolls on: in PoE1 it rerolls everything, so only the fractured modifier stays (pool panel). */
export function chaosPoolItem(item: CraftItem, _side?: 1 | 2): CraftItem {
  return { ...item, rarity: 'rare', mods: item.mods.filter((m) => m.fractured) };
}

export const sideOf = (_omens: Omen[]): 1 | 2 | undefined => undefined;

export function whyNot(item: CraftItem, data: CraftClassData, mat: Material, omen: Omen[]): { key: string; params?: Record<string, string | number> } | null {
  const r = apply(item, data, mat, omen, () => 0.5);
  return r.ok ? null : { key: r.key, params: r.params };
}

/** Applies the material to the item (new copy; the original does not change). */
export function apply(src: CraftItem, data: CraftClassData, mat: Material, _omens: Omen[], rnd: () => number = Math.random): ApplyResult {
  if (src.corrupted) return fail('craft.err.corrupted');
  const item = clone(src);
  const added: CraftMod[] = [];
  const removed: CraftMod[] = [];
  switch (mat.action) {
    case 'transmute': {
      if (src.rarity !== 'normal') return fail('craft.err.needNormal');
      item.rarity = 'magic';
      fillTo(item, data, rnd, magicCount(rnd), added);
      if (!added.length) return fail('craft.err.noPool');
      break;
    }
    case 'augment': {
      if (src.rarity !== 'magic') return fail('craft.err.needMagic');
      if (item.mods.length >= 2) return fail('craft.err.full');
      const m = addRandom(item, data, rnd);
      if (!m) return fail('craft.err.noPool');
      added.push(m);
      break;
    }
    case 'alter': {
      if (src.rarity !== 'magic') return fail('craft.err.needMagic');
      clearMods(item, removed);
      fillTo(item, data, rnd, Math.max(item.mods.length, magicCount(rnd)), added);
      if (!item.mods.length) return fail('craft.err.noPool');
      break;
    }
    case 'regal': {
      if (src.rarity !== 'magic') return fail('craft.err.needMagic');
      item.rarity = 'rare';
      const m = addRandom(item, data, rnd);
      if (!m) return fail('craft.err.noPool');
      added.push(m);
      break;
    }
    case 'alchemy': {
      if (src.rarity !== 'normal') return fail('craft.err.needNormal');
      item.rarity = 'rare';
      fillTo(item, data, rnd, rareCount(item, rnd), added);
      if (!added.length) return fail('craft.err.noPool');
      break;
    }
    case 'chaos': {
      if (src.rarity !== 'rare') return fail('craft.err.needRare');
      clearMods(item, removed);
      fillTo(item, data, rnd, rareCount(item, rnd), added);
      if (!added.length) return fail('craft.err.noPool');
      break;
    }
    case 'exalt': {
      if (src.rarity !== 'rare') return fail('craft.err.needRare');
      if (item.mods.length >= totalMax(item)) return fail('craft.err.full');
      const m = addRandom(item, data, rnd);
      if (!m) return fail('craft.err.noPool');
      added.push(m);
      break;
    }
    case 'annul': {
      if (src.rarity === 'normal') return fail('craft.err.needMagicOrRare');
      const out = removeOne(item, rnd);
      if (!out) return fail('craft.err.noRemovable');
      removed.push(out);
      break;
    }
    case 'divine': {
      // Only the random modifiers: crafted (bench) and fractured ones keep their values.
      const random = item.mods.filter((m) => m.src !== 'crafted' && !m.fractured);
      if (!random.length) return fail('craft.err.noMods');
      for (const m of random) m.vals = rollValues(m.row, rnd);
      return { ok: true, item, added, removed, rerolled: true };
    }
    case 'scour': {
      if (src.rarity === 'normal') return fail('craft.err.needMagicOrRare');
      if (!item.mods.some((m) => !m.fractured)) return fail('craft.err.noRemovable');
      clearMods(item, removed);
      if (!item.mods.length) item.rarity = 'normal';
      break;
    }
    case 'fracture': {
      if (src.rarity !== 'rare' || src.mods.length < 4) return fail('craft.err.fractureNeed4');
      if (src.mods.some((m) => m.fractured)) return fail('craft.err.alreadyFractured');
      const cand = item.mods.filter((x) => x.src !== 'crafted');
      if (!cand.length) return fail('craft.err.noRemovable');
      cand[Math.floor(rnd() * cand.length)].fractured = true;
      return { ok: true, item, added, removed, rerolled: false };
    }
    case 'essence': {
      const row = mat.row;
      if (!row) return fail('craft.err.noPool');
      const low = (mat.rank ?? 8) <= 4;
      if (low ? src.rarity !== 'normal' : src.rarity === 'magic') return fail(low ? 'craft.err.needNormal' : 'craft.err.needNormalOrRare');
      if (row.lvl > item.ilvl) return fail('craft.err.ilvlLow', { n: row.lvl });
      // On a rare: rerolls it like a Chaos Orb, always with the essence modifier.
      clearMods(item, removed);
      item.rarity = 'rare';
      if (item.mods.some((m) => m.row.fam === row.fam)) return fail('craft.err.sameFamily');
      if (!slotOpen(item, row.gen)) return fail(row.gen === 1 ? 'craft.err.noPrefix' : 'craft.err.noSuffix');
      const m = makeMod(row, rnd, 'essence');
      item.mods.push(m);
      added.push(m);
      fillTo(item, data, rnd, rareCount(item, rnd), added, mat.capLvl);
      break;
    }
    case 'bench': {
      const row = mat.row;
      if (!row) return fail('craft.err.noPool');
      if (src.mods.some((m) => m.src === 'crafted')) return fail('craft.err.benchHas');
      // On a normal item the bench craft makes it magic (a cheap way to add resistances while levelling).
      if (src.rarity === 'normal') item.rarity = 'magic';
      if (item.mods.some((m) => m.row.fam === row.fam)) return fail('craft.err.sameFamily');
      if (!slotOpen(item, row.gen)) return fail(row.gen === 1 ? 'craft.err.noPrefix' : 'craft.err.noSuffix');
      const m = makeMod(row, rnd, 'crafted');
      item.mods.push(m);
      added.push(m);
      break;
    }
    case 'unbench': {
      const crafted = item.mods.filter((m) => m.src === 'crafted');
      if (!crafted.length) return fail('craft.err.noCrafted');
      removed.push(...crafted);
      item.mods = item.mods.filter((m) => m.src !== 'crafted');
      break;
    }
    default:
      return fail('craft.err.noPool');
  }
  return { ok: true, item, added, removed, rerolled: false };
}

/** PoE2 desecration reveal: never happens in PoE1. */
export const firstUnrevealed = (item: CraftItem): CraftMod | undefined => item.mods.find((m) => m.unrevealed);
export const revealOptions = (_item: CraftItem, _data: CraftClassData, _rnd: () => number = Math.random): CraftRow[] => [];
export const reveal = (_src: CraftItem, _row: CraftRow, _rnd: () => number = Math.random): { item: CraftItem; added: CraftMod } | null => null;

export interface PoolGroup {
  fam: string;
  gen: 1 | 2;
  rows: { row: CraftRow; chance: number }[];
  // 0..1, sum of the eligible tiers.
  chance: number;
  onItem: boolean;
  total: number;
}

/**
 * Family chances for the next modifier addition. `opts` reflects the chosen material (minimum level, side, essence
 * cap). With no free slot, the chance is 0 and the list shows what exists in the pool.
 */
export function poolGroups(item: CraftItem, data: CraftClassData, opts: { minLvl?: number; maxLvl?: number; side?: 1 | 2; rarity?: Rarity } = {}): { groups: PoolGroup[]; totalWeight: number } {
  const elig = eligibleRows(item, data, opts);
  const total = elig.reduce((s, r) => s + r.w, 0);
  const eligSet = new Set(elig);
  const onItem = new Set(item.mods.map((m) => m.row.fam));
  const byKey = new Map<string, PoolGroup>();
  for (const r of data.mods) {
    if (r.w <= 0) continue;
    const k = r.fam + '|' + r.gen;
    let g = byKey.get(k);
    if (!g) byKey.set(k, (g = { fam: r.fam, gen: r.gen, rows: [], chance: 0, onItem: onItem.has(r.fam), total: 0 }));
    const can = eligSet.has(r);
    g.rows.push({ row: r, chance: can && total ? r.w / total : 0 });
    if (can && total) g.chance += r.w / total;
    g.total += r.w;
  }
  for (const g of byKey.values()) g.rows.sort((a, b) => b.row.lvl - a.row.lvl);
  const groups = [...byKey.values()].sort((a, b) => a.gen - b.gen || b.chance - a.chance || b.total - a.total);
  return { groups, totalWeight: total };
}

/**
 * Picks a modifier straight from the pool (like Craft of Exile): the rarity goes up only as far as the new modifier
 * needs (normal → magic → rare), within the PoE1 limits of each side.
 */
export function addManual(src: CraftItem, row: CraftRow, rnd: () => number = Math.random): ApplyResult {
  if (src.corrupted) return fail('craft.err.corrupted');
  if (src.mods.some((m) => m.row.fam === row.fam)) return fail('craft.err.sameFamily');
  if (row.lvl > src.ilvl) return fail('craft.err.ilvlLow', { n: row.lvl });
  const fits = (r: Rarity): boolean => ([1, 2] as const).every((g) => count(src, g) + (row.gen === g ? 1 : 0) <= sideMax(src, g, r));
  const order: Rarity[] = src.rarity === 'rare' ? ['rare'] : ['magic', 'rare'];
  const rarity = order.find(fits);
  if (!rarity) return fail(row.gen === 1 ? 'craft.err.noPrefix' : 'craft.err.noSuffix', { n: sideMax(src, row.gen, 'rare') });
  const item = clone(src);
  item.rarity = rarity;
  const m = makeMod(row, rnd);
  item.mods.push(m);
  return { ok: true, item, added: [m], removed: [], rerolled: false };
}
