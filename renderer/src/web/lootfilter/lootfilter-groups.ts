// Screen order only: the file the game reads keeps its own order (the first matching block wins).
import type { LootfilterTier, LootfilterView } from '../background/bridge';

interface FilterSubGroup {
  id: string;
  // '' for an unknown kind, shown by its technical name.
  label: string;
  text?: string;
  tiers: LootfilterTier[];
}

export interface FilterGroup {
  id: string;
  label: string;
  icon: string;
  section: string;
  types: string[];
  subs: FilterSubGroup[];
  tiers: LootfilterTier[];
}

/** Groups in screen order, with their section, icon and sub-groups in screen order (NeverSink's PoE1 filter). */
const GROUPS: { id: string; section: string; icon: string; subs: string[] }[] = [
  { id: 'currency', section: 'rewards', icon: 'coins', subs: ['main', 'stacked', 'splinters'] },
  { id: 'specialcur', section: 'rewards', icon: 'gift', subs: ['campaigncur', 'essences', 'fossils', 'oils', 'delirium', 'harvest', 'leaguecur'] },
  { id: 'cards', section: 'rewards', icon: 'layers', subs: ['main'] },
  { id: 'sockets', section: 'rewards', icon: 'spark', subs: ['main', 'rgb'] },
  { id: 'gems', section: 'rewards', icon: 'gem', subs: ['special', 'exceptional', 'othergems'] },
  { id: 'uniques', section: 'rewards', icon: 'star', subs: ['main', 'replicas', 'uniquemaps'] },
  { id: 'gold', section: 'rewards', icon: 'bag', subs: ['main'] },
  { id: 'maps', section: 'endgame', icon: 'map', subs: ['maps', 'specialmaps', 'fragments', 'keys'] },
  { id: 'rares', section: 'endgame', icon: 'diamond', subs: ['hiders', 'decorators', 'influenced', 'economy', 'jewellery', 'gear', 'exceptional'] },
  { id: 'flasks', section: 'endgame', icon: 'drop', subs: ['jewels', 'cluster', 'abyss', 'flasks', 'tinctures'] },
  { id: 'campaign', section: 'campaign', icon: 'steps', subs: ['progression', 'campgear', 'campflasks'] },
  { id: 'misc', section: 'other', icon: 'list', subs: ['special', 'heist', 'technical'] },
];

// `$type` equal to the key or starting with "key->"; the first rule wins, so specific ones come first.
const RULES: [string, string, string][] = [
  ['currency->leveling', 'specialcur', 'campaigncur'],
  ['currency->levelingstacked', 'specialcur', 'campaigncur'],
  ['currency->essence', 'specialcur', 'essences'],
  ['currency->fossil', 'specialcur', 'fossils'],
  ['currency->oil', 'specialcur', 'oils'],
  ['currency->deliriumorbs', 'specialcur', 'delirium'],
  ['currency->harvest', 'specialcur', 'harvest'],
  ['currency->leagueexclusive', 'specialcur', 'leaguecur'],
  ['currency->deadmansulphur', 'specialcur', 'leaguecur'],
  ['currency->ducats', 'specialcur', 'leaguecur'],
  ['currency->trial', 'maps', 'keys'],
  ['currency->heist', 'misc', 'heist'],
  ['currency->splinter', 'currency', 'splinters'],
  ['currency->stackedsplintershigh', 'currency', 'splinters'],
  ['currency->stackedsplinterslow', 'currency', 'splinters'],
  ['currency->stackedthree', 'currency', 'stacked'],
  ['currency->stackedsix', 'currency', 'stacked'],
  ['currency->stackedsupplieshigh', 'currency', 'stacked'],
  ['currency->stackedsupplieslow', 'currency', 'stacked'],
  ['currency->stackedsuppliesportal', 'currency', 'stacked'],
  ['currency->stackedsupplieswisdom', 'currency', 'stacked'],
  ['currency', 'currency', 'main'],
  ['divination', 'cards', 'main'],
  ['socketslinks', 'sockets', 'main'],
  ['endgamergb', 'sockets', 'rgb'],
  ['gems->special', 'gems', 'special'],
  ['gems->exceptional', 'gems', 'exceptional'],
  ['gems', 'gems', 'othergems'],
  ['uniques->replicas', 'uniques', 'replicas'],
  ['uniques->maps', 'uniques', 'uniquemaps'],
  ['uniques', 'uniques', 'main'],
  ['gold', 'gold', 'main'],
  ['maps->blighted', 'maps', 'specialmaps'],
  ['maps->nightmare', 'maps', 'specialmaps'],
  ['maps->influenced', 'maps', 'specialmaps'],
  ['maps->specialmods', 'maps', 'specialmaps'],
  ['maps->vaaltemple', 'maps', 'specialmaps'],
  ['maps', 'maps', 'maps'],
  ['mapenchantments', 'maps', 'specialmaps'],
  ['fragments', 'maps', 'fragments'],
  ['miscmapitemsextra', 'maps', 'keys'],
  ['questlike', 'maps', 'keys'],
  ['hidelayer', 'rares', 'hiders'],
  ['decorators->rareeg', 'rares', 'decorators'],
  ['influenced', 'rares', 'influenced'],
  ['crafting', 'rares', 'economy'],
  ['rr->belts', 'rares', 'jewellery'],
  ['rr->amuring', 'rares', 'jewellery'],
  ['rr', 'rares', 'gear'],
  ['rareid', 'rares', 'gear'],
  ['rareblendid', 'rares', 'gear'],
  ['magicid', 'rares', 'gear'],
  ['gear', 'rares', 'gear'],
  ['rare->exotic', 'rares', 'exceptional'],
  ['exotic', 'rares', 'exceptional'],
  ['exoticmods', 'rares', 'exceptional'],
  ['exoticbases', 'rares', 'exceptional'],
  ['jewels->cluster', 'flasks', 'cluster'],
  ['jewels->clustereco', 'flasks', 'cluster'],
  ['jewels->abyss', 'flasks', 'abyss'],
  ['jewels->leveling', 'campaign', 'campgear'],
  ['jewels', 'flasks', 'jewels'],
  ['endgameflasks', 'flasks', 'flasks'],
  ['endgametinctures', 'flasks', 'tinctures'],
  ['leveling->flasks', 'campaign', 'campflasks'],
  ['leveling->tincture', 'campaign', 'campflasks'],
  ['leveling->firstlevels', 'campaign', 'progression'],
  ['leveling->weaponprogression', 'campaign', 'progression'],
  ['leveling->wandprogression', 'campaign', 'progression'],
  ['leveling', 'campaign', 'campgear'],
  ['decorators->leveling', 'campaign', 'campgear'],
  ['6l', 'sockets', 'main'],
  ['rare->exarch', 'rares', 'influenced'],
  ['rare->eater', 'rares', 'influenced'],
  ['rare->utility', 'rares', 'exceptional'],
  ['rareoptional', 'rares', 'gear'],
  ['normalcraft', 'rares', 'economy'],
  ['corruptedid', 'rares', 'exceptional'],
  ['chancing', 'rares', 'economy'],
  ['maphiders', 'maps', 'maps'],
  ['miscmapitems', 'maps', 'keys'],
  ['expedition', 'maps', 'keys'],
  ['charts', 'maps', 'keys'],
  ['exoticmap', 'maps', 'specialmaps'],
  ['questlikeexception', 'maps', 'keys'],
  ['heisttarget', 'misc', 'heist'],
  ['enshrouded', 'misc', 'special'],
  ['anyremaining', 'campaign', 'campgear'],
  ['heist', 'misc', 'heist'],
  ['animatedweapons', 'misc', 'special'],
  ['artefact', 'misc', 'special'],
  ['event', 'misc', 'special'],
  ['corpses', 'misc', 'special'],
  ['viscera', 'misc', 'special'],
  ['runesgrafts', 'misc', 'special'],
  ['special', 'misc', 'technical'],
];

function placeOf(type: string): { group: string; sub: string; unknown: boolean } {
  for (const [key, group, sub] of RULES) if (type === key || type.startsWith(key + '->')) return { group, sub, unknown: false };
  return { group: 'misc', sub: 'raw:' + type, unknown: true };
}

export const groupLabelKey = (type: string) => `lf.cat.${placeOf(type).group}`;

export function buildGroups(view: LootfilterView): FilterGroup[] {
  const parts = new Map<string, Map<string, FilterSubGroup>>();
  const types = new Map<string, Set<string>>();
  const all = view.categories.flatMap((c) => c.tiers).sort((a, b) => a.order - b.order);
  for (const t of all) {
    const place = placeOf(t.type);
    const subs = parts.get(place.group) ?? new Map<string, FilterSubGroup>();
    const sub = subs.get(place.sub) ?? (place.unknown ? { id: place.sub, label: '', text: t.type, tiers: [] } : { id: place.sub, label: `lf.sub.${place.sub}`, tiers: [] });
    subs.set(place.sub, { ...sub, tiers: [...sub.tiers, t] });
    parts.set(place.group, subs);
    types.set(place.group, (types.get(place.group) ?? new Set<string>()).add(t.type));
  }
  return GROUPS.filter((g) => parts.has(g.id)).map((g) => {
    const found = parts.get(g.id)!;
    const known = g.subs.map((id) => found.get(id)).filter((s): s is FilterSubGroup => !!s);
    const unknown = [...found.values()].filter((s) => !g.subs.includes(s.id));
    const subs = [...known, ...unknown];
    return {
      id: g.id,
      label: `lf.cat.${g.id}`,
      icon: g.icon,
      section: `lf.sec.${g.section}`,
      types: [...(types.get(g.id) ?? [])],
      subs,
      tiers: subs.flatMap((s) => s.tiers),
    };
  });
}
