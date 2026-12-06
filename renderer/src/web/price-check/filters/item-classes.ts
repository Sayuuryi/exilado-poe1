// Item classes: trade site category, rune equipment type, base sockets and item level limits.
/** Item class ("Item Class:" line) → PoE1 trade site category (ids from /api/trade/data/filters). */
export const CLASS_TO_CATEGORY: Record<string, string> = {
  Helmets: 'armour.helmet',
  'Body Armours': 'armour.chest',
  Gloves: 'armour.gloves',
  Boots: 'armour.boots',
  Shields: 'armour.shield',
  Quivers: 'armour.quiver',
  Amulets: 'accessory.amulet',
  Rings: 'accessory.ring',
  Belts: 'accessory.belt',
  Trinkets: 'accessory.trinket',
  Wands: 'weapon.wand',
  Sceptres: 'weapon.sceptre',
  Staves: 'weapon.basestaff',
  Warstaves: 'weapon.warstaff',
  Bows: 'weapon.bow',
  'One Hand Maces': 'weapon.basemace',
  'Two Hand Maces': 'weapon.twomace',
  Daggers: 'weapon.basedagger',
  'Rune Daggers': 'weapon.runedagger',
  Claws: 'weapon.claw',
  'One Hand Swords': 'weapon.basesword',
  'Thrusting One Hand Swords': 'weapon.rapier',
  'Two Hand Swords': 'weapon.twosword',
  'One Hand Axes': 'weapon.oneaxe',
  'Two Hand Axes': 'weapon.twoaxe',
  'Fishing Rods': 'weapon.rod',
  Jewels: 'jewel.base',
  'Abyss Jewels': 'jewel.abyss',
  'Life Flasks': 'flask',
  'Mana Flasks': 'flask',
  'Hybrid Flasks': 'flask',
  'Utility Flasks': 'flask',
  Maps: 'map',
  'Map Fragments': 'map.fragment',
  'Skill Gems': 'gem.activegem',
  'Support Gems': 'gem.supportgem',
  Memories: 'memoryline',
};

/** Cluster jewels share the "Jewels" class with the others; the base tells them apart. */
export function categoryOf(itemClass: string, base: string): string | null {
  if (itemClass === 'Jewels' && /Cluster Jewel$/.test(base)) return 'jewel.cluster';
  return CLASS_TO_CATEGORY[itemClass] ?? null;
}

/** Item class → equipment type used in the rune data. */
const AUG_CATEGORY: Record<string, string> = {
  Staves: 'Staff',
  Quarterstaves: 'Warstaff',
  Foci: 'Focus',
  'Body Armours': 'Body Armour',
};
export const AUG_CLASSES = new Set([
  'Helmets',
  'Body Armours',
  'Gloves',
  'Boots',
  'Shields',
  'Wands',
  'Sceptres',
  'Staves',
  'Warstaves',
  'Bows',
  'One Hand Maces',
  'Two Hand Maces',
  'Daggers',
  'Rune Daggers',
  'Claws',
  'One Hand Swords',
  'Thrusting One Hand Swords',
  'Two Hand Swords',
  'One Hand Axes',
  'Two Hand Axes',
]);
export function augCategoryOf(itemClass: string): string | null {
  if (!AUG_CLASSES.has(itemClass)) return null;
  return AUG_CATEGORY[itemClass] ?? itemClass.replace(/s$/, '');
}

/** Supports where the level weighs a lot on the price (level 3 or 4 is the maximum). */
export const SPECIAL_SUPPORT = new Set(['Empower Support', 'Enlighten Support', 'Enhance Support']);

/** Weapons where physical damage per second sets the price. */
export const PDPS_CLASSES = new Set([
  'One Hand Axes',
  'Two Hand Axes',
  'One Hand Swords',
  'Thrusting One Hand Swords',
  'Two Hand Swords',
  'One Hand Maces',
  'Two Hand Maces',
  'Bows',
  'Claws',
  'Daggers',
  'Warstaves',
]);

/** Properties with decimals (the minimum cannot be rounded to an integer). */
export const DECIMAL_PROPS = new Set(['aps', 'crit', 'reload_time']);

/** PoE1 has no rune sockets: no class comes with "extra" sockets to price (kept for the shared preset logic). */
export function baseRuneSockets(_itemClass: string): number {
  return 0;
}

/** Item level from which every modifier tier can roll (PoE1: 86; 84 is enough for most bases, 83 for jewels/flasks). */
export function ilvlCap(itemClass: string): number {
  return /Flasks$|Jewels$/.test(itemClass) ? 84 : 86;
}

/** The game writes the class sometimes in plural, sometimes in singular ("Tablet", "Tablets"); finds the form the app knows. */
export function canonicalClass(cls: string): string {
  const c = cls.trim();
  if (CLASS_TO_CATEGORY[c] || AUG_CLASSES.has(c)) return c;
  for (const t of [c + 's', c.replace(/s$/, ''), c.replace(/y$/, 'ies')])
    if (CLASS_TO_CATEGORY[t] || AUG_CLASSES.has(t)) return t;
  return c;
}
