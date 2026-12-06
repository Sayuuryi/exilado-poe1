// PoE1 influences and special bases: each one is a filter the player can turn on or off.
import type { StatFilter } from '../interfaces';
import type { Influence, ParsedItem } from '../../../../parser/item-parser';

const NAMES: Record<Influence, string> = {
  shaper: 'Shaper',
  elder: 'Elder',
  crusader: 'Crusader',
  redeemer: 'Redeemer',
  hunter: 'Hunter',
  warlord: 'Warlord',
  searing: 'Searing Exarch',
  eater: 'Eater of Worlds',
};

/** Searing Exarch and Eater of Worlds are item flags on the site (misc_filters); the six others are pseudo modifiers. */
const MISC: Partial<Record<Influence, string>> = { searing: 'searing_item', eater: 'tangled_item' };

/**
 * Influence, synthesised and fractured filters. On a non-unique item they come on: an influenced or synthesised base
 * is worth more than the same item without it.
 */
export function influenceFilters(item: ParsedItem): StatFilter[] {
  const on = item.rarity !== 'Unique';
  const out: StatFilter[] = [];
  const misc = (propKey: string, text: string, enabled: boolean): StatFilter => ({ key: 'misc:' + propKey, kind: 'misc', tradeId: '', propKey, tag: 'property', text, value: null, enabled, min: null, max: null });
  for (const inf of item.influences) {
    const key = MISC[inf];
    if (key) out.push(misc(key, `${NAMES[inf]} Item`, on));
    else out.push({ key: 'influence:' + inf, kind: 'stat', tradeId: `pseudo.pseudo_has_${inf}_influence`, tag: 'pseudo', text: `Has ${NAMES[inf]} Influence`, value: null, enabled: on, min: null, max: null });
  }
  if (item.synthesised) out.push(misc('synthesised_item', 'Synthesised Item', on));
  if (item.fractured && item.rarity !== 'Unique') out.push(misc('fractured_item', 'Fractured Item', false));
  return out;
}
