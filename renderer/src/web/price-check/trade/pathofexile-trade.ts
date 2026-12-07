import type { Listing, NumFilter, PricePlan, StatFilter } from '../filters/interfaces';

/** Base properties that the site keeps under armour_filters; the others (damage, aps, crit) are weapon_filters. */
const ARMOUR_PROPS = new Set(['ar', 'ev', 'es', 'ward', 'block']);

const STATUS: Record<Listing, string> = { securable: 'securable', available: 'available', online: 'online', any: 'any' };

/** Body of POST /api/trade/search (PoE1): filter groups as the site lists them in /api/trade/data/filters. */
/** Every site id the filter accepts: the item's own, the normal version (if "any origin") and the "(Local)" twins. */
export function statIds(s: StatFilter): string[] {
  const ids = [s.tradeId, s.localId];
  if (s.anyOrigin && s.alt) ids.push(s.alt, s.altLocal);
  return ids.filter((id): id is string => !!id);
}

/** The site merges listings of the same seller (Awakened PoE Trade: any status but instant buyout, or a non-equipment item). */
export function collapses(plan: PricePlan, listing: Listing): boolean {
  return listing !== 'securable' || !isCraftable(plan);
}

/** Equipment, jewel, flask, map or unique (not gems): the items Awakened PoE Trade calls "craftable" (the others are sold in bulk). */
export function isCraftable(plan: PricePlan): boolean {
  return !!plan.unique || (!!plan.category && !plan.gem);
}

/** `simple`: without "special OR normal" groups (each counts as 2 filters on the site); used when the site answers "Query is too complex". */
export function buildSearchQuery(plan: PricePlan, listing: Listing, currencyOption?: string, simple = false): unknown {
  // Like EE2: unchecked filters stay in the search, marked as disabled, so the player can re-enable them on the site. In the simple version they are removed.
  const withDisabled = !simple;
  const filters: Record<string, { filters: Record<string, unknown> }> = {};
  const set = (group: string, key: string, value: unknown) => {
    (filters[group] ??= { filters: {} }).filters[key] = value;
  };
  const query: Record<string, unknown> = { status: { option: STATUS[listing] }, stats: [{ type: 'and', filters: [] as unknown[] }], filters };
  const f = plan.filters;
  if (plan.unique) {
    query['name'] = plan.unique.name;
    query['type'] = plan.unique.type;
  } else if (plan.gemType) {
    query['type'] = plan.gemType;
  } else if (plan.gem) {
    query['type'] = plan.gem;
  } else if (f.byBase && plan.baseType) {
    query['type'] = plan.baseType;
  } else if (plan.category) {
    set('type_filters', 'category', { option: plan.category });
  }
  const range = (v: NumFilter, withMax = true): Record<string, number> => {
    const r: Record<string, number> = {};
    if (v.min) r['min'] = v.min;
    if (withMax && v.max) r['max'] = v.max;
    return r;
  };
  if (plan.unique) set('type_filters', 'rarity', { option: f.foil === 'yes' ? 'uniquefoil' : 'unique' });
  else if (f.rarity.enabled) set('type_filters', 'rarity', { option: f.rarity.value });
  const setRange = (group: string, key: string, v: NumFilter): void => {
    const r = range(v);
    if (v.enabled && Object.keys(r).length) set(group, key, r);
  };
  setRange('misc_filters', 'ilvl', f.ilvl);
  setRange('misc_filters', 'quality', f.quality);
  setRange('socket_filters', 'sockets', f.sockets);
  setRange('socket_filters', 'links', f.links);
  if (f.reqLevel.enabled && f.reqLevel.max) set('req_filters', 'lvl', { max: f.reqLevel.max });
  setRange('misc_filters', 'gem_level', f.gemLevel);
  setRange('map_filters', 'map_tier', f.tier);
  if (f.corrupted !== 'any') set('misc_filters', 'corrupted', { option: f.corrupted === 'yes' ? 'true' : 'false' });
  if (f.twiceCorrupted === 'yes' && f.corrupted === 'yes') set('misc_filters', 'twice_corrupted', { option: 'true' });
  else if (f.twiceCorrupted === 'no' && f.corrupted !== 'no') set('misc_filters', 'twice_corrupted', { option: 'false' });
  if (f.mirrored !== 'any') set('misc_filters', 'mirrored', { option: f.mirrored === 'yes' ? 'true' : 'false' });
  if (f.noFractured) set('misc_filters', 'fractured_item', { option: 'false' });
  if (f.foulborn !== 'any') set('misc_filters', 'foulborn_item', { option: f.foulborn === 'yes' ? 'true' : 'false' });
  // Not catalysed: quality at most 0 (only when the quality filter is not in use).
  if (f.notCatalysed && !(f.quality.enabled && f.quality.min)) set('misc_filters', 'quality', { max: 0 });
  const cur = f.currency || currencyOption;
  if (cur) set('trade_filters', 'price', { option: cur });
  if (f.listed) set('trade_filters', 'indexed', { option: f.listed });
  // Like Awakened PoE Trade: with "instant buyout" each listing of a merchant tab is its own offer, so the site does not
  // merge them (the app groups the same seller); other statuses, and items sold in bulk, are merged by the site.
  if (collapses(plan, listing)) set('trade_filters', 'collapse', { option: 'true' });

  const list = (query['stats'] as { filters: unknown[] }[])[0].filters;
  for (const s of plan.stats) {
    if (!s.enabled) {
      if (withDisabled && s.kind === 'stat' && s.tradeId && !s.hidden) {
        const v: Record<string, number | string> = {};
        if (s.option !== undefined) v['option'] = s.option;
        if (s.min !== null) v['min'] = s.min;
        if (s.max !== null) v['max'] = s.max;
        list.push({ id: s.tradeId, value: v, disabled: true });
      }
      continue;
    }
    const value: Record<string, number | string> = {};
    if (s.option !== undefined) value['option'] = s.option;
    if (s.min !== null) value['min'] = s.min;
    if (s.max !== null) value['max'] = s.max;
    if (s.kind === 'stat' && !simple && statIds(s).length > 1) {
      // Fractured/crafted/desecrated OR normal, and local OR global: "count" group with at least one.
      (query['stats'] as unknown[]).push({ type: 'count', value: { min: 1 }, filters: statIds(s).map((id) => ({ id, value, disabled: false })) });
    } else if (s.kind === 'stat') {
      // Simplified search (the site found it too complex): one id only, the normal version (most listings have it),
      // local on weapons and armour.
      const base = s.anyOrigin && s.alt ? s.alt : s.tradeId;
      const local = s.anyOrigin && s.alt ? s.altLocal : s.localId;
      list.push({ id: s.preferLocal && local ? local : base, value, disabled: false });
    }
    else if (s.kind === 'prop') set(ARMOUR_PROPS.has(s.propKey!) ? 'armour_filters' : 'weapon_filters', s.propKey!, value);
    else if (s.kind === 'misc') set('misc_filters', s.propKey!, { option: 'true' });
    else set('map_filters', s.propKey!, value);
  }
  return { query, sort: { price: 'asc' } };
}
