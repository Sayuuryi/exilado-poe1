import type { StatFilter } from '../interfaces';
import { num, withRange } from '../util';
import type { ParsedItem } from '../../../../parser/item-parser';

/** PoE1 map properties → site filters (map_filters of /api/trade/data/filters). */
const MAP_PROPS: { label: RegExp; key: string; text: string; on: boolean }[] = [
  { label: /^Item Quantity$/, key: 'map_iiq', text: 'Item Quantity', on: true },
  // 3.30: map modifiers give Atlas Drops (trade map_bonus) instead of Item Quantity.
  { label: /^Atlas Drops$/, key: 'map_bonus', text: 'Atlas Drops', on: true },
  { label: /^Item Rarity$/, key: 'map_iir', text: 'Item Rarity', on: false },
  { label: /^Monster Pack Size$/, key: 'map_packsize', text: 'Monster Pack Size', on: true },
  { label: /^Area Level$/, key: 'area_level', text: 'Area Level', on: false },
];

export function mapFilters(item: ParsedItem, range: number): StatFilter[] {
  const out: StatFilter[] = [];
  for (const m of MAP_PROPS) {
    const p = item.properties.find((x) => m.label.test(x.label));
    const v = num(p?.value);
    if (v === null || v <= 0) continue;
    const r = withRange(v, range);
    out.push({ key: 'map:' + m.key, kind: 'map', tradeId: '', propKey: m.key, tag: 'property', text: `${m.text}: ${p!.value.replace(/^\+/, '')}`, value: v, enabled: m.on, min: r.min, max: r.max });
  }
  return out;
}
