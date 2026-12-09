/**
 * Vendor regex generator (PoE1 search: Ctrl+F at the vendor/stash). Modifier texts checked on poedb.tw (en and pt).
 * Game syntax: terms in quotes; "a|b" = OR; space separated terms = AND; accepts regex.
 * The patterns are short snippets of the text the game shows on the item. The search compares with the client text, so each
 * option has the English pattern (`pattern`) and the Portuguese client one (`ptPattern`, pt-BR texts from PoE2DB/trade).
 * The game language decides which (Settings → Game language).
 */
import { SEARCH_LIMIT } from './regex';

export interface VendorOption {
  id: string;
  en: string;
  pt: string;
  pattern: string;
  // If missing, the English one is used.
  ptPattern?: string;
}

export type RegexLang = 'en' | 'pt';

export interface VendorGroup {
  id: string;
  pt: string;
  en: string;
  options: VendorOption[];
}

const o = (id: string, en: string, pt: string, pattern: string, ptPattern?: string): VendorOption => ({ id, en, pt, pattern, ptPattern });

export const optPattern = (x: VendorOption, lang: RegexLang): string => (lang === 'pt' ? (x.ptPattern ?? x.pattern) : x.pattern);

export const MOVE_SPEED_NAME = { en: 'Movement Speed', pt: 'Velocidade de movimento' };

// The pattern "s: xx" matches "Item Class: Xx...".
export const VENDOR_CLASSES: VendorGroup[] = [
  {
    id: 'armour',
    en: 'Armour',
    pt: 'Armaduras',
    options: [
      o('helmets', 'Helmets', 'Elmos', 's: he', 'm: el'),
      o('body', 'Body Armours', 'Peitorais', 's: bod', 'm: pei'),
      o('gloves', 'Gloves', 'Luvas', 's: gl', 'm: lu'),
      o('boots', 'Boots', 'Botas', 's: boo', 'm: bo'),
    ],
  },
  {
    id: 'offhand',
    en: 'Off-hand',
    pt: 'Mão secundária',
    options: [
      o('shields', 'Shields', 'Escudos', 's: sh', 'm: esc'),
      o('quivers', 'Quivers', 'Aljavas', 's: qui', 'm: al'),
    ],
  },
  {
    id: 'weapon1h',
    en: 'One-handed weapons',
    pt: 'Armas de uma mão',
    options: [
      o('wands', 'Wands', 'Varinhas', 's: wa', 'm: va'),
      o('sceptres', 'Sceptres', 'Cetros', 's: sc', 'm: ce'),
      o('swords1', 'One Hand Swords', 'Espadas de Uma Mão', 's: (thrusting )?one hand sw', 'm: espadas de (estocada de )?u'),
      o('axes1', 'One Hand Axes', 'Machados de Uma Mão', 's: one hand ax', 'm: machados de u'),
      o('maces1', 'One Hand Maces', 'Maças de Uma Mão', 's: one hand m', 'm: ma.as de u'),
      o('claws', 'Claws', 'Garras', 's: cl', 'm: ga'),
      o('daggers', 'Daggers', 'Adagas', 's: (rune )?da', 'm: ad'),
    ],
  },
  {
    id: 'weapon2h',
    en: 'Two-handed weapons',
    pt: 'Armas de duas mãos',
    options: [
      o('bows', 'Bows', 'Arcos', 's: bow', 'm: arc'),
      o('staves', 'Staves', 'Cajados', 's: (stav|warst)', 'm: ca'),
      o('swords2', 'Two Hand Swords', 'Espadas de Duas Mãos', 's: two hand sw', 'm: espadas de d'),
      o('axes2', 'Two Hand Axes', 'Machados de Duas Mãos', 's: two hand ax', 'm: machados de d'),
      o('maces2', 'Two Hand Maces', 'Maças de Duas Mãos', 's: two hand m', 'm: ma.as de d'),
    ],
  },
  {
    id: 'jewellery',
    en: 'Jewellery',
    pt: 'Acessórios',
    options: [o('amulets', 'Amulets', 'Amuletos', 's: am', 'm: am'), o('rings', 'Rings', 'Anéis', 's: ri', 'm: an'), o('belts', 'Belts', 'Cintos', 's: be', 'm: ci')],
  },
];

// Each group becomes a term (OR inside, AND between groups).
export const VENDOR_GROUPS: VendorGroup[] = [
  {
    id: 'rarity',
    en: 'Rarity',
    pt: 'Raridade',
    options: [
      o('rare', 'Rare', 'Raro', 'y: r', 'de: r'),
      o('magic', 'Magic', 'Mágico', 'y: m', 'de: m'),
      o('normal', 'Normal', 'Normal', 'y: n', 'de: n'),
    ],
  },
  {
    id: 'defence',
    en: 'Base defence',
    pt: 'Defesa da base',
    options: [
      o('ar', 'Armour', 'Armadura', '^armo', '^armad'),
      o('ev', 'Evasion Rating', 'Evasão', '^eva', '^eva'),
      o('es', 'Energy Shield', 'Escudo de Energia', '^ene', '^escudo de energia:'),
    ],
  },
  {
    id: 'props',
    en: 'Additional features',
    pt: 'Características adicionais',
    options: [
      o('link3', '3 linked sockets', '3 soquetes ligados', '\\w-\\w-\\w'),
      o('link4', '4 linked sockets', '4 soquetes ligados', '\\w-\\w-\\w-\\w'),
      o('link5', '5 linked sockets', '5 soquetes ligados', '\\w-\\w-\\w-\\w-\\w'),
      o('link6', '6 linked sockets', '6 soquetes ligados', '\\w-\\w-\\w-\\w-\\w-\\w'),
      o('rgb', 'Red, green and blue linked (Chromatic)', 'Vermelho, verde e azul ligados (Cromático)', '(r-g-b|r-b-g|g-r-b|g-b-r|b-r-g|b-g-r)'),
      o('quality', 'Quality', 'Qualidade', 'y: \\+', 'de: \\+'),
    ],
  },
  {
    // Two sockets of these colours in the same link group ("Sockets: R-G-R B"): letters are the same in every client language.
    id: 'colors',
    en: 'Linked colours',
    pt: 'Cores ligadas',
    options: [
      o('rr', 'Red + red', 'Vermelho + vermelho', 'r(-\\w)*-r'),
      o('gg', 'Green + green', 'Verde + verde', 'g(-\\w)*-g'),
      o('bb', 'Blue + blue', 'Azul + azul', 'b(-\\w)*-b'),
      o('rg', 'Red + green', 'Vermelho + verde', '(r(-\\w)*-g|g(-\\w)*-r)'),
      o('rb', 'Red + blue', 'Vermelho + azul', '(r(-\\w)*-b|b(-\\w)*-r)'),
      o('gb', 'Green + blue', 'Verde + azul', '(g(-\\w)*-b|b(-\\w)*-g)'),
    ],
  },
  {
    id: 'res',
    en: 'Resistances',
    pt: 'Resistências',
    options: [
      o('fire', 'Fire Resistance', 'Resist. a fogo', 're res', 'ia a fogo'),
      o('cold', 'Cold Resistance', 'Resist. a gelo', 'ld res', 'ia a gelo'),
      o('light', 'Lightning Resistance', 'Resist. a raio', 'ng res', 'ia a raio'),
      o('chaos', 'Chaos Resistance', 'Resist. a caos', 'os res', 'ia a caos'),
      o('allres', 'All Elemental Resistances', 'Todas as resist. elementais', 'l ele', 'todas resist.ncias elementais'),
    ],
  },
  {
    id: 'defmods',
    en: 'Life, Mana & Energy Shield',
    pt: 'Vida, Mana e Escudo de Energia',
    options: [
      o('life', 'Maximum Life', 'Vida máxima', 'm life', 'vida m.xima'),
      o('mana', 'Maximum Mana', 'Mana máxima', 'm mana', 'mana m.xim'),
      o('esmod', 'Maximum Energy Shield', 'Escudo de energia máximo', 'm ene', 'escudo de energia m.xim'),
      o('liferegen', 'Life Regeneration', 'Regeneração de vida', '(life per s|life regen)', '(vida regenerada|regenera..o de vida)'),
      o('manaregen', 'Mana Regeneration Rate', 'Regeneração de mana', 'mana regen', 'regenera..o de mana'),
    ],
  },
  {
    id: 'recovery',
    en: 'Life on hit & leech',
    pt: 'Vida por acerto e dreno',
    options: [
      o('lifehit', 'Life per Enemy Hit', 'Vida por inimigo acertado', 'life per enemy h', 'vida (recebida por cada inimigo|por inimigo acertado)'),
      o('leech', 'Physical damage leeched as Life', 'Dano físico drenado como vida', 'leeched as l', 'drenado como v'),
    ],
  },
  {
    id: 'other',
    en: 'Other',
    pt: 'Outros',
    options: [
      o('rarity', 'Increased Rarity of Items', 'Raridade de itens', 'rarit', 'raridade de itens'),
      o('minion', 'Minion gems and mods', 'Gemas e mods de lacaios', 'minion', 'lacaio'),
    ],
  },
  {
    id: 'damage',
    en: 'Damage',
    pt: 'Dano',
    options: [
      o('flatphys', 'Adds Physical Damage', 'Dano físico adicional', 'adds.*phy', 'adiciona.*f.sico'),
      o('flatele', 'Adds Elemental Damage', 'Dano elemental adicional', 'adds.*(fi|co|li)', 'adiciona.*(fogo|frio|gelo|el.tric|raio)'),
      o('flatfire', 'Adds Fire Damage', 'Dano de fogo adicional', 'adds.*fire', 'adiciona.*fogo'),
      o('flatcold', 'Adds Cold Damage', 'Dano de gelo adicional', 'adds.*cold', 'adiciona.*(frio|gelo)'),
      o('flatlight', 'Adds Lightning Damage', 'Dano de raio adicional', 'adds.*lig', 'adiciona.*(el.tric|raio)'),
      o('flatchaos', 'Adds Chaos Damage', 'Dano de caos adicional', 'adds.*chaos', 'adiciona.*caos'),
      o('incphys', 'Increased Physical Damage', 'Dano físico aumentado', 'd phy', 'f.sico aumentado'),
      o('eleattack', 'Elemental Damage with Attack Skills', 'Dano elemental com ataques', 'l damage with a', 'elemental aumentado.*ataque'),
      o('dotmulti', 'Damage over Time Multiplier', 'Multiplicador de dano degenerativo', 'over time mul', 'multiplicador.*degenerativ'),
      o('spelldmg', 'Spell Damage', 'Dano de feitiço', 'ell da', 'dano m.gico'),
    ],
  },
  {
    id: 'speed',
    en: 'Speed & critical',
    pt: 'Velocidade e crítico',
    options: [
      o('aspd', 'Attack Speed', 'Velocidade de ataque', 'ck sp', 'velocidade de ataque'),
      o('cspd', 'Cast Speed', 'Velocidade de conjuração', 'st sp', 'velocidade.*conjura'),
      o('crit', 'Critical Strike Chance', 'Chance de crítico', 'ike ch', 'cr.tico.*aumentada'),
      o('critmulti', 'Critical Strike Multiplier', 'Multiplicador de crítico', 'ike mul', 'multiplicador (global )?de cr.tico'),
      o('accuracy', 'Accuracy Rating', 'Precisão', 'accur', 'precis'),
    ],
  },
  {
    id: 'skills',
    en: '+# to level of skills',
    pt: '+# nível de habilidades',
    options: [
      o('anyskill', 'Any skill gems', 'Qualquer gema', '^\\+.*gems$', '\\+\\d+ ao n.vel de todas as gemas'),
      o('spell', 'All spell skill gems', 'Gemas de magia', '^\\+.*all spell sk.*gems$', 'gemas (de )?habilidades m.gicas$'),
      o('fire', 'Fire skill gems', 'Gemas de fogo', '^\\+.*all fire .*gems$', 'magias de fogo$'),
      o('cold', 'Cold skill gems', 'Gemas de gelo', '^\\+.*all cold .*gems$', 'magias de gelo$'),
      o('light', 'Lightning skill gems', 'Gemas de raio', '^\\+.*all lightning .*gems$', 'magias de raio$'),
      o('chaos', 'Chaos skill gems', 'Gemas de caos', '^\\+.*all chaos .*gems$', 'magias de caos$'),
      o('phys', 'Physical skill gems', 'Gemas físicas', '^\\+.*all physical .*gems$', 'magias f.sicas$'),
      o('socketed', 'Socketed gems', 'Gemas encaixadas', '^\\+.*socketed', 'gemas encaixadas'),
    ],
  },
  {
    id: 'attr',
    en: 'Attributes',
    pt: 'Atributos',
    options: [
      o('str', 'Strength', 'Força', 'o (all a|str)', '\\+\\d+ (. for.a|a todos os atributos)$'),
      o('dex', 'Dexterity', 'Destreza', 'o (all a|dex)', '\\+\\d+ (. destreza|a todos os atributos)$'),
      o('int', 'Intelligence', 'Inteligência', 'o (all a|int)', '\\+\\d+ (. intelig.ncia|a todos os atributos)$'),
    ],
  },
];

const ARM = ['helmets', 'body', 'gloves', 'boots'];
const SH = ['shields'];
const JEW = ['amulets', 'rings', 'belts'];
const SPELLW = ['wands', 'sceptres', 'staves'];
const MELEEW = ['swords1', 'axes1', 'maces1', 'claws', 'daggers', 'swords2', 'axes2', 'maces2', 'staves'];
const RANGEDW = ['bows'];
const ATTACKW = [...MELEEW, ...RANGEDW];
const ALLW = [...ATTACKW, ...SPELLW];
// Only body armours and two-handed weapons have five or six sockets.
const SIX = ['body', 'bows', 'staves', 'swords2', 'axes2', 'maces2'];

// Classes each option (group:id) can exist on; unlisted = all. Hides mods a chosen class never has.
const ALLOWED: Record<string, string[]> = {
  'defence:ar': [...ARM, ...SH],
  'defence:ev': [...ARM, ...SH],
  'defence:es': [...ARM, ...SH],
  'props:link3': [...ARM, ...SH, ...ALLW],
  'props:link4': [...ARM, ...SH, ...ALLW],
  'props:rgb': [...ARM, ...SH, ...ALLW],
  'props:link5': SIX,
  'props:link6': SIX,
  'colors:rr': [...ARM, ...SH, ...ALLW],
  'colors:gg': [...ARM, ...SH, ...ALLW],
  'colors:bb': [...ARM, ...SH, ...ALLW],
  'colors:rg': [...ARM, ...SH, ...ALLW],
  'colors:rb': [...ARM, ...SH, ...ALLW],
  'colors:gb': [...ARM, ...SH, ...ALLW],
  'res:fire': [...ARM, ...SH, 'quivers', ...JEW],
  'res:cold': [...ARM, ...SH, 'quivers', ...JEW],
  'res:light': [...ARM, ...SH, 'quivers', ...JEW],
  'res:chaos': [...ARM, ...SH, 'quivers', ...JEW],
  'res:allres': [...ARM, ...SH, 'quivers', 'amulets', 'rings'],
  'defmods:life': [...ARM, ...SH, ...JEW],
  'defmods:mana': [...ARM, ...SH, ...JEW],
  'defmods:esmod': [...ARM, ...SH, 'amulets'],
  'other:rarity': [...ARM, 'amulets', 'rings'],
  'other:minion': ['helmets', 'wands'],
  'defmods:liferegen': [...ARM, ...SH, ...JEW],
  'defmods:manaregen': [...SH, ...SPELLW, 'claws', 'daggers', 'amulets', 'rings'],
  'recovery:lifehit': [...ALLW, 'gloves', 'amulets', 'rings'],
  'recovery:leech': [...ALLW, 'gloves', 'quivers', 'amulets', 'rings'],
  'damage:flatchaos': [...ALLW, 'quivers'],
  'damage:eleattack': [...ALLW, 'amulets', 'rings', 'belts'],
  'damage:dotmulti': [...ALLW, 'quivers', 'amulets'],
  'speed:critmulti': [...ALLW, 'quivers', 'amulets'],
  'speed:accuracy': [...ALLW, 'helmets', 'gloves', 'shields', 'quivers', 'amulets', 'rings'],
  'damage:flatphys': [...ALLW, 'gloves', 'quivers', 'rings'],
  'damage:flatele': [...ALLW, 'gloves', 'quivers', 'rings'],
  'damage:flatfire': [...ALLW, 'gloves', 'quivers', 'rings'],
  'damage:flatcold': [...ALLW, 'gloves', 'quivers', 'rings'],
  'damage:flatlight': [...ALLW, 'gloves', 'quivers', 'rings'],
  'damage:incphys': [...ATTACKW],
  'damage:spelldmg': [...SPELLW, 'amulets'],
  'speed:aspd': [...ATTACKW, 'gloves', 'quivers'],
  'speed:cspd': [...SPELLW, 'rings', 'amulets'],
  'speed:crit': [...ALLW, 'quivers', 'amulets'],
  'skills:anyskill': [...ALLW, 'amulets'],
  'skills:spell': [...SPELLW, 'amulets'],
  'skills:fire': [...SPELLW, 'amulets'],
  'skills:cold': [...SPELLW, 'amulets'],
  'skills:light': [...SPELLW, 'amulets'],
  'skills:chaos': [...SPELLW, 'amulets'],
  'skills:phys': [...SPELLW, 'amulets'],
  'skills:socketed': [...ARM, ...SH, ...ALLW],
};

export function optionAllowed(classes: ReadonlySet<string>, group: string, id: string): boolean {
  const list = ALLOWED[group + ':' + id];
  if (!list || !classes.size) return true;
  return [...classes].some((c) => list.includes(c));
}

/** Regex for integers >= n (up to 99), e.g. 15 → "(1[5-9]|[2-9]\d)". */
export function atLeast(n: number): string {
  n = Math.max(0, Math.min(99, Math.floor(n)));
  if (n <= 0) return '\\d+';
  const t = Math.floor(n / 10);
  const u = n % 10;
  const parts: string[] = [];
  if (t === 0) parts.push(u === 9 ? '9' : `[${u}-9]`, '[1-9]\\d');
  else {
    parts.push(u === 0 ? `${t}\\d` : u === 9 ? `${t}9` : `${t}[${u}-9]`);
    if (t < 9) parts.push(t + 1 === 9 ? '9\\d' : `[${t + 1}-9]\\d`);
  }
  return parts.length === 1 ? parts[0] : `(${parts.join('|')})`;
}

/** Regex for integers <= n (1..99), e.g. 33 → "([1-9]|[12]\d|3[0-3])". */
export function atMost(n: number): string {
  n = Math.max(1, Math.min(99, Math.floor(n)));
  const t = Math.floor(n / 10);
  const u = n % 10;
  const parts: string[] = [t === 0 ? `[1-${u}]` : '[1-9]'];
  if (t >= 2) parts.push(t === 2 ? '1\\d' : `[1-${t - 1}]\\d`);
  if (t >= 1) parts.push(u === 0 ? `${t}0` : `${t}[0-${u}]`);
  return parts.length === 1 ? parts[0] : `(${parts.join('|')})`;
}

export interface VendorSelection {
  classes: Set<string>;
  options: Set<string>;
  modMode: 'any' | 'all';
  moveSpeed: number; // 0 = off
  minItemLevel: number; // 0 = off
  maxReqLevel: number; // 0 = off
  lang?: RegexLang;
}

const MOD_GROUPS = new Set(['res', 'defmods', 'recovery', 'damage', 'speed', 'skills', 'attr', 'other']);

export function buildVendorRegex(sel: VendorSelection): { terms: string[]; text: string; over: boolean } {
  const lang: RegexLang = sel.lang ?? 'en';
  const pt = lang === 'pt';
  const terms: string[] = [];
  const cls = VENDOR_CLASSES.flatMap((g) => g.options).filter((c) => sel.classes.has(c.id));
  if (cls.length) terms.push(cls.map((c) => optPattern(c, lang)).join('|'));

  const modPieces: string[] = [];
  for (const g of VENDOR_GROUPS) {
    const picked = g.options.filter((x) => sel.options.has(`${g.id}:${x.id}`)).map((x) => optPattern(x, lang));
    if (!picked.length) continue;
    if (MOD_GROUPS.has(g.id)) {
      if (sel.modMode === 'all') terms.push(...picked);
      else modPieces.push(...picked);
    } else terms.push(picked.join('|'));
  }
  if (sel.moveSpeed > 0) {
    const ms = pt ? `movimento aumentada em ${atLeast(sel.moveSpeed)}%` : `${atLeast(sel.moveSpeed)}% i.*mov`;
    if (sel.modMode === 'all') terms.push(ms);
    else modPieces.push(ms);
  }
  if (modPieces.length) terms.push(modPieces.join('|'));
  if (sel.minItemLevel > 0) terms.push(pt ? `do item: ${atLeast(sel.minItemLevel)}` : `m level: ${atLeast(sel.minItemLevel)}`);
  // PoE1 tooltip: "Requires Level 54, 32 Str".
  if (sel.maxReqLevel > 0) terms.push(pt ? `r n.vel ${atMost(sel.maxReqLevel)}\\b` : `es level ${atMost(sel.maxReqLevel)}\\b`);

  const text = terms.map((t) => `"${t}"`).join(' ');
  return { terms, text, over: text.length > SEARCH_LIMIT };
}
