'use strict';
/**
 * Which special item was copied in the game (English or Portuguese client), for the features that answer the omnikey
 * on it: skill/support gems, uncut gems, liquid emotions and Sanctum relics. Pure: no Electron, no other app module.
 *
 * routeItem(text) -> { kind: 'gem' | 'uncutGem' | 'emotion' | 'relic' | null, lang: 'en' | 'pt', ...fields }
 *   gem      -> name, support, level, quality, corrupted
 *   uncutGem -> type ('skill' | 'support' | 'spirit'), level
 *   emotion  -> emotion (English base name, e.g. 'Despair'), name, ancient, count, max
 *   relic    -> name, base, rarity, itemLevel, mods
 */

/**
 * PoE1 anoint ingredients: the 14 Blight oils, cheapest to rarest, by English base name ("Clear" = Clear Oil), as the
 * PoB1 tree recipes name them without "Oil". The route keeps the PoE2 name "emotion" so the stock flow stays the same.
 */
const EMOTIONS = ['Clear', 'Sepia', 'Amber', 'Verdant', 'Teal', 'Azure', 'Indigo', 'Violet', 'Crimson', 'Black', 'Opalescent', 'Silver', 'Golden', 'Prismatic'];

/** Portuguese client: official oil names (names-pt.json, poedb.tw) -> English base name. */
const PT_OILS = {
  'óleo claro': 'Clear',
  'óleo sépia': 'Sepia',
  'óleo âmbar': 'Amber',
  'óleo verdejante': 'Verdant',
  'óleo cerceta': 'Teal',
  'óleo azul-celeste': 'Azure',
  'óleo índigo': 'Indigo',
  'óleo violeta': 'Violet',
  'óleo rubro': 'Crimson',
  'óleo negro': 'Black',
  'óleo opalescente': 'Opalescent',
  'óleo prateado': 'Silver',
  'óleo dourado': 'Golden',
  'óleo prismático': 'Prismatic',
};

const SEPARATOR = /^-{8,}$/;
const EN_OIL = /^([A-Za-z]+)\s+Oil$/;

/** Splits the copied text into its header (class, rarity, name lines) and the sections between the dashed lines. */
function splitItem(text) {
  const lines = String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim());
  const sections = [[]];
  for (const line of lines) {
    if (SEPARATOR.test(line)) sections.push([]);
    else sections[sections.length - 1].push(line);
  }
  const clean = sections.map((s) => s.filter(Boolean));
  const head = clean[0] || [];
  let cls = '';
  let rarity = '';
  let lang = '';
  const names = [];
  for (const line of head) {
    let m = /^Item Class:\s*(.+)$/.exec(line);
    if (m) {
      cls = m[1];
      lang = 'en';
      continue;
    }
    m = /^Classe do Item:\s*(.+)$/.exec(line);
    if (m) {
      cls = m[1];
      lang = 'pt';
      continue;
    }
    m = /^(?:Rarity|Raridade):\s*(.+)$/.exec(line);
    if (m) {
      rarity = m[1];
      continue;
    }
    names.push(line);
  }
  return { cls, rarity, lang, names, sections: clean.slice(1) };
}

/** First number in a property line ("Level: 21 (augmented)", "Quality: +20% (augmented)"). */
function propNumber(sections, re) {
  for (const s of sections) {
    for (const line of s) {
      const m = re.exec(line);
      if (m) return Number(m[1]);
    }
  }
  return null;
}

function hasLine(sections, re) {
  return sections.some((s) => s.some((line) => re.test(line)));
}

function digits(raw) {
  const n = Number(String(raw || '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function routeGem(it) {
  return {
    kind: 'gem',
    lang: it.lang,
    name: it.names[0] || '',
    support: /support|reforço|suporte/i.test(it.cls),
    level: propNumber(it.sections, /^(?:Level|Nível):\s*(\d+)/),
    quality: propNumber(it.sections, /^(?:Quality|Qualidade):\s*\+?(\d+)%/) ?? 0,
    corrupted: hasLine(it.sections, /^(?:Corrupted|Corrompid[oa])$/),
  };
}

const UNCUT_CLASS = [
  [/^Uncut Skill Gems$|^Gemas de Habilidade Brutas$/i, 'skill'],
  [/^Uncut Support Gems$|^Gemas de (?:Reforço|Suporte) Brutas$/i, 'support'],
  [/^Uncut Spirit Gems$|^Gemas Espirituais Brutas$/i, 'spirit'],
];

function uncutType(cls) {
  for (const [re, type] of UNCUT_CLASS) if (re.test(cls)) return type;
  return '';
}

function routeUncut(it, type) {
  const m = /\((?:Level|Nível)\s+(\d+)\)/i.exec(it.names[0] || '');
  return { kind: 'uncutGem', lang: it.lang, type, level: m ? Number(m[1]) : null };
}

/** English base name of an oil from its name in either client language, or null when it is not one. */
function emotionOf(name) {
  const clean = String(name || '').trim();
  const en = EN_OIL.exec(clean);
  if (en) return EMOTIONS.includes(en[1]) ? { emotion: en[1], ancient: false } : null;
  const pt = PT_OILS[clean.toLowerCase()];
  return pt ? { emotion: pt, ancient: false } : null;
}

function routeEmotion(it, found) {
  let count = 0;
  let max = 0;
  for (const s of it.sections) {
    for (const line of s) {
      const m = /^(?:Stack Size|Tamanho da Pilha):\s*([\d.,\s]+)\/\s*([\d.,\s]+)$/.exec(line);
      if (m) {
        count = digits(m[1]);
        max = digits(m[2]);
      }
    }
  }
  return { kind: 'emotion', lang: it.lang, emotion: found.emotion, name: it.names[0] || '', ancient: found.ancient, count, max };
}

const RELIC_FOOTER = /^(?:Place this item|Coloque este item)/i;
const ITEM_LEVEL = /^(?:Item Level|Nível do Item):\s*(\d+)/;

function routeRelic(it) {
  const ilvlAt = it.sections.findIndex((s) => s.some((l) => ITEM_LEVEL.test(l)));
  const itemLevel = ilvlAt >= 0 ? propNumber([it.sections[ilvlAt]], ITEM_LEVEL) : null;
  // Modifiers: the first section after the item level that is not the altar text; "{ Prefix Modifier ... }" lines are
  // the advanced copy annotations, not modifiers.
  const modSection = it.sections.slice(ilvlAt + 1).find((s) => s.length && !s.some((l) => RELIC_FOOTER.test(l))) || [];
  const mods = modSection.filter((l) => !/^\{.*\}$/.test(l));
  return { kind: 'relic', lang: it.lang, name: it.names[0] || '', base: it.names[1] || '', rarity: it.rarity, itemLevel, mods };
}

/**
 * @param {string} text item text copied from the game (Ctrl+C or Ctrl+Alt+C)
 * @returns {{ kind: 'gem' | 'uncutGem' | 'emotion' | 'relic' | null, lang?: 'en' | 'pt' } & Record<string, unknown>}
 */
function routeItem(text) {
  const it = splitItem(text);
  if (!it.cls) return { kind: null };
  if (/^(?:Gem|Gema)$/i.test(it.rarity)) return routeGem(it);
  const uncut = uncutType(it.cls);
  if (uncut) return routeUncut(it, uncut);
  if (/^(?:Relics|Relíquias)$/i.test(it.cls)) return routeRelic(it);
  const found = /^(?:Stackable Currency|Moedas Empilháveis)$/i.test(it.cls) ? emotionOf(it.names[0] || '') : null;
  if (found) return routeEmotion(it, found);
  return { kind: null, lang: it.lang };
}

Object.assign(exports, { routeItem, emotionOf, EMOTIONS });
