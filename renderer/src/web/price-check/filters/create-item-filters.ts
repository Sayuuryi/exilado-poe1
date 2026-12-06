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
      // PoE1: six sockets and five or six links are what change the price of a piece of equipment.
      sockets: nf(socketCount || null, socketCount >= 6),
      links: nf(item.links >= 5 ? item.links : null, item.links >= 5),
      gemSockets: nf(null),
      reqLevel: { enabled: false, min: null, max: item.levelReq ?? null },
      corrupted: 'any',
      twiceCorrupted: 'any',
      mirrored: 'any',
      sanctified: 'any',
      foil: 'any',
      noFractured: false,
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
  const tier = Number(/(\d+)/.exec(prop('Map Tier') ?? '')?.[1]) || null;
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
      plan.title = tier ? `${item.base || item.name} (Tier ${tier})` : item.base || item.name;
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
  // Magic jewel (to adorn): only magic ones enter the comparison (EE2).
  if (item.itemClass === 'Jewels' && rarity === 'Magic') plan.filters.rarity = { enabled: true, value: 'magic' };
  // Normal: the exact rarity comes already on (only it accepts a Chance Orb, as in Exiled Exchange 2).
  if (rarity === 'Normal' && !isWaystone) plan.filters.rarity.enabled = true;
  plan.canToggleBase = !!plan.baseType && !!plan.category && !isUnique && !isWaystone && !item.unidentified;
  if (isUnique) plan.fixedLabel = plan.baseType ?? '';
  if (!plan.canToggleBase && !plan.fixedLabel) plan.fixedLabel = plan.baseType ?? plan.categoryLabel;
  // Corrupted, mirrored and sanctified start off (any); the player turns on whichever chip they want.
  // "Corrupted" already includes the twice corrupted ones: there is no separate filter for them.
  plan.filters.corrupted = 'any';
  plan.filters.twiceCorrupted = 'any';

  // No category of its own in the app, but the site sells this base: searches by type (covers any item in the game).
  const typeName = item.base || item.name;
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem && typeName && data.hasType(typeName)) {
    plan.filters.byBase = true;
    plan.baseType = typeName;
    plan.fixedLabel = typeName;
  }
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem) {
    return { ...plan, mode: 'unsupported', reason: 'price.r.unsupported', reasonArg: item.itemClass || '?' };
  }
  return plan;
}
