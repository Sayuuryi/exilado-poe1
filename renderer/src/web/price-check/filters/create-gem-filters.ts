// Search plan of a skill or support gem.
import type { PricePlan } from './interfaces';
import { SPECIAL_SUPPORT } from './item-classes';
import { nf } from './util';
import type { ParsedItem } from '../../../parser/item-parser';

export function createGemPlan(item: ParsedItem, base: PricePlan, gemType?: PricePlan['gemType']): PricePlan {
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;
  const cls = item.itemClass.replace(/s$/, '');
  const lvl = Number(/^(\d+)/.exec(prop('Level') ?? '')?.[1]) || null;
  return {
    ...base,
    gem: item.name,
    gemType,
    fixedLabel: cls,
    baseType: null,
    subtitle: '',
    subtitleLevel: lvl ?? undefined,
    // PoE1: the level only counts from 19 up (2 on Empower/Enlighten/Enhance) and the quality from 16; a corrupted gem
    // (21/23 or 20/23) is priced among corrupted ones.
    filters: { ...base.filters, sockets: nf(null), links: nf(null), gemLevel: nf(lvl, !!lvl && lvl >= (SPECIAL_SUPPORT.has(item.name) ? 2 : 19)), quality: nf(item.quality, !!item.quality && item.quality >= 16), corrupted: item.corrupted && ((lvl ?? 0) > 20 || (item.quality ?? 0) > 20) ? 'yes' : 'any', mirrored: 'any', sanctified: 'any' },
  };
}
