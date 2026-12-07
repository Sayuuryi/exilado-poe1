// The empty plan of any item, and the item filters of equipment, uniques and waystones (name, base, rarity, tier).
import type { PricePlan } from './interfaces';
import { categoryOf } from './item-classes';
import { nf } from './util';
import type { ParsedItem } from '../../../parser/item-parser';
import type { PriceDataService } from '../trade/price-data.service';

export function createBasePlan(item: ParsedItem): PricePlan {
  const rarity = item.rarity;
  const cls = item.itemClass.replace(/s$/, '');
  const socketCount = item.socketCount;
  const base: PricePlan = {
    mode: 'search',
    title: item.name || item.base,
    // A normal item's name is already its base: no second line repeating it.
    subtitle: item.name && item.base && item.base !== item.name ? item.base : '',
    rarity,
    category: categoryOf(item.itemClass, item.base || item.name),
    categoryLabel: cls,
    isWaystone: false,
    canToggleBase: false,
    fixedLabel: '',
    unique: null,
    gem: null,
    baseType: item.base || null,
    bulk: null,
    filters: {
      byBase: false,
      rarity: { enabled: false, value: rarity === 'Normal' ? 'normal' : rarity === 'Magic' ? 'magic' : 'nonunique' },
      ilvl: nf(item.itemLevel),
      quality: nf(item.quality),
      gemLevel: nf(null),
      tier: nf(null),
      // PoE1: five or six links change the price; the socket count stays off (like Awakened PoE Trade).
      sockets: nf(socketCount || null),
      links: nf(item.links >= 5 ? item.links : null, item.links >= 5),
      gemSockets: nf(null),
      reqLevel: { enabled: false, min: null, max: item.levelReq ?? null },
      corrupted: 'any',
      twiceCorrupted: 'any',
      mirrored: 'any',
      sanctified: 'any',
      foil: 'any',
      noFractured: false,
      notCatalysed: false,
      foulborn: 'any',
      listed: '',
      currency: '',
    },
    stats: [],
    // PoE1 has no rune sockets: the rune editor stays closed.
    sockets: { total: 0, empty: 0 },
    augCategory: null,
    candidates: [],
    simQuality: null,
    itemQuality: item.quality ?? 0,
    unmatched: [],
    preset: 'pseudo',
    canBase: false,
  };
  return base;
}

/** Fills the item filters. The result has mode "unsupported" when the site cannot search the item. */
export function createItemPlan(item: ParsedItem, data: PriceDataService, base: PricePlan): PricePlan {
  const rarity = item.rarity;
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;

  const isUnique = rarity === 'Unique';
  const isWaystone = base.category === 'map';
  // PoE1 3.30 maps have no "Map Tier" line: the tier is in the name ("Map (Tier 16)").
  const tier = Number(/(\d+)/.exec(prop('Map Tier') ?? '')?.[1]) || Number(/\(Tier (\d+)\)/i.exec(`${item.name} ${item.base}`)?.[1]) || null;
  const plan: PricePlan = { ...base };
  if (item.unidentified) {
    plan.filters.byBase = true;
    plan.reason = 'price.r.unidentified';
    if (rarity === 'Unique') plan.candidates = data.uniquesOf(item.base || item.name);
  } else if (isUnique) {
    plan.unique = { name: item.name, type: item.base };
    plan.category = null;
  } else if (rarity === 'Normal') {
    plan.filters.byBase = true;
  }
  if (isWaystone) {
    plan.isWaystone = true;
    // PoE1 map: unique maps keep their name; the others are priced by tier and properties, whatever the base.
    if (!isUnique) {
      const name = item.base || item.name;
      plan.title = tier && !/\(Tier \d+\)/i.test(name) ? `${name} (Tier ${tier})` : name;
      plan.subtitle = '';
    }
    plan.fixedLabel = `${plan.categoryLabel}`;
  }
  if (isWaystone && tier) {
    plan.filters.tier = { enabled: true, min: tier, max: tier };
    plan.filters.byBase = false;
    plan.filters.mirrored = 'any';
    plan.filters.sanctified = 'any';
  }
  if (isUnique) {
    plan.foilItem = item.foil || undefined;
    plan.filters.mirrored = 'any';
    plan.filters.sanctified = 'any';
  }
  // Rarity like Awakened PoE Trade: equipment searches "any non-unique" (keeps uniques of the same base out);
  // a magic jewel (to adorn) compares only with magic ones.
  const craftable = !!plan.category && !isUnique && !isWaystone;
  if (craftable) plan.filters.rarity = { enabled: true, value: 'nonunique' };
  if (item.itemClass === 'Jewels' && rarity === 'Magic') plan.filters.rarity = { enabled: true, value: 'magic' };
  plan.canToggleBase = !!plan.baseType && !!plan.category && !isUnique && !isWaystone && !item.unidentified;
  if (isUnique) plan.fixedLabel = plan.baseType ?? '';
  if (!plan.canToggleBase && !plan.fixedLabel) plan.fixedLabel = plan.baseType ?? plan.categoryLabel;
  // Item states like Awakened PoE Trade: a clean item is compared only with clean ones (a corrupted one can
  // be any); corrupted once leaves the twice corrupted out; not mirrored and not fractured leave those out.
  const modifiable = craftable || isUnique;
  plan.filters.corrupted = modifiable && !item.corrupted ? 'no' : 'any';
  plan.filters.twiceCorrupted = modifiable && item.corrupted && !item.twiceCorrupted ? 'no' : 'any';
  if (item.mirrored) plan.filters.mirrored = 'yes';
  else if (craftable && !item.corrupted) plan.filters.mirrored = 'no';
  if (craftable && !item.corrupted && !item.mirrored && !item.mods.some((m) => m.origin === 'fractured')) plan.filters.noFractured = true;
  // Ring, amulet or belt without quality: catalysed ones are left out (Awakened PoE Trade).
  if (/^(Rings|Amulets|Belts)$/.test(item.itemClass) && !isUnique && !(item.quality ?? 0)) plan.filters.notCatalysed = true;
  if (isUnique) plan.filters.foulborn = item.foulborn ? 'yes' : 'no';

  // No category of its own in the app, but the site sells this base: searches by type (covers any item in the game).
  const typeName = item.base || item.name;
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem && typeName && data.hasType(typeName)) {
    plan.filters.byBase = true;
    plan.baseType = typeName;
    plan.fixedLabel = typeName;
    // Sold in bulk (Awakened PoE Trade): only listings priced in chaos or divine.
    plan.filters.currency = 'chaos_divine';
  }
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem) {
    return { ...plan, mode: 'unsupported', reason: 'price.r.unsupported', reasonArg: item.itemClass || '?' };
  }
  return plan;
}
