// Search plan of a skill or support gem.
import type { PricePlan } from './interfaces';
import { SPECIAL_SUPPORT } from './item-classes';
import { nf } from './util';
import type { ParsedItem } from '../../../parser/item-parser';

export function createGemPlan(item: ParsedItem, base: PricePlan, gemType?: PricePlan['gemType']): PricePlan {
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;
  const cls = item.itemClass.replace(/s$/, '');
  const lvl = Number(/^(\d+)/.exec(prop('Level') ?? '')?.[1]) || null;
  const maxLevel = SPECIAL_SUPPORT.has(item.name) ? 3 : /^Awakened /.test(item.name) ? 5 : 20;
  return {
    ...base,
    gem: item.name,
    gemType,
    fixedLabel: cls,
    baseType: null,
    subtitle: '',
    subtitleLevel: lvl ?? undefined,
    // Like Awakened PoE Trade: the level counts only at the gem's max level (20; 5 on Awakened, 3 on Empower/Enlighten/Enhance),
    // the quality from 16 (20 on transfigured, Awakened and the special supports); a clean gem is compared with clean ones,
    // a corrupted one with any but the twice corrupted. Gems sell in bulk: price in chaos or divine only.
    filters: {
      ...base.filters,
      sockets: nf(null),
      links: nf(null),
      gemLevel: nf(lvl, !!lvl && lvl >= maxLevel),
      quality: nf(item.quality, !!item.quality && item.quality >= (maxLevel === 20 && !gemType ? 16 : 20)),
      corrupted: item.corrupted ? 'any' : 'no',
      twiceCorrupted: item.corrupted && !item.twiceCorrupted ? 'no' : 'any',
      mirrored: 'any',
      sanctified: 'any',
      rarity: { ...base.filters.rarity, enabled: false },
      currency: 'chaos_divine',
    },
  };
}
