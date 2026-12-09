// Generates the data of the item base regex builder (renderer/public/data/regex/*.json) for Path of Exile 1 from poedb.tw,
// in English and Portuguese. Usage: node dataParser/import-poedb-regex-poe1.mjs [id ...]
//
// Same file format as the PoE2 importer (import-poe2db-regex.mjs):
//   { bases: [{ en, pt, sub }], mods: [{ gen, en: [lines], pt: [lines], max, subs, dec? }], extra: { en, pt } }
// Pages are cached in dataParser/.cache-poedb/ (outside Git), with a pause between requests. Source credited in NOTICE.md.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
const outDir = path.join(root, 'renderer', 'public', 'data', 'regex');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';

const ATTRS = ['str', 'dex', 'int', 'str_dex', 'str_int', 'dex_int', 'str_dex_int'];
const variants = (slug, attrs) => attrs.map((a) => [a, `${slug}_${a}`]);
const single = (slug) => [['', slug]];

const decimals = (raw) => raw.flatMap((l, i) => (/\d\.\d/.test(l) ? [i] : []));

/** Output id (same ids as the vendor item classes) → poedb pages [variant, slug]; a page poedb does not have is skipped. */
const SETS = {
  helmets: variants('Helmets', ATTRS),
  body: variants('Body_Armours', ATTRS),
  gloves: variants('Gloves', ATTRS),
  boots: variants('Boots', ATTRS),
  shields: variants('Shields', ATTRS),
  quivers: single('Quivers'),
  wands: single('Wands'),
  sceptres: single('Sceptres'),
  swords1: [
    ['', 'One_Hand_Swords'],
    ['', 'Thrusting_One_Hand_Swords'],
  ],
  axes1: single('One_Hand_Axes'),
  maces1: single('One_Hand_Maces'),
  claws: single('Claws'),
  daggers: [
    ['', 'Daggers'],
    ['', 'Rune_Daggers'],
  ],
  bows: single('Bows'),
  staves: [
    ['', 'Staves'],
    ['', 'Warstaves'],
  ],
  swords2: single('Two_Hand_Swords'),
  axes2: single('Two_Hand_Axes'),
  maces2: single('Two_Hand_Maces'),
  amulets: single('Amulets'),
  rings: single('Rings'),
  belts: single('Belts'),
  lflasks: single('Life_Flasks'),
  mflasks: single('Mana_Flasks'),
  uflasks: single('Utility_Flasks'),
  tinctures: single('Tinctures'),
  // Jewel class pages list the bases but not the modifiers: those come from each base page (third item).
  jewels: [['', 'Jewels', ['Crimson_Jewel', 'Viridian_Jewel', 'Cobalt_Jewel', 'Prismatic_Jewel']]],
  ajewels: [
    [
      '',
      'Abyss_Jewels',
      ['Murderous_Eye_Jewel', 'Searching_Eye_Jewel', 'Hypnotic_Eye_Jewel', 'Ghastly_Eye_Jewel'],
    ],
  ],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(lang, slug) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${lang}_${slug}.html`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  await sleep(1500);
  const res = await fetch(`https://poedb.tw/${lang}/${slug}`, { headers: { 'User-Agent': UA } });
  if (res.status === 404) return '';
  if (!res.ok) throw new Error(`${lang}/${slug}: HTTP ${res.status}`);
  const html = await res.text();
  fs.writeFileSync(file, html);
  return html;
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const text = (html) =>
  String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<span class=.ndash.>[^<]*<\/span>/g, '—')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENT[m])
    .replace(/[ \t]+/g, ' ')
    .trim();

/** Extracts the "new ModsView({...})" object by counting braces (respecting quoted strings). */
function modsView(html) {
  const key = 'new ModsView(';
  const i = html.indexOf(key);
  if (i < 0) throw new Error('ModsView not found');
  const s = html.slice(i + key.length);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === String.fromCharCode(92)) esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') {
      depth--;
      if (depth === 0) return JSON.parse(s.slice(0, j + 1));
    }
  }
  throw new Error('ModsView not closed');
}

const NUM = /\(\s*-?[\d.]+\s*[—–-]\s*-?[\d.]+\s*\)|\d+(?:\.\d+)?/g;
/** "(5—8)% increased X" → "#% increased X". */
const template = (line) => line.replace(NUM, '#').trim();
const lines = (html) =>
  text(html)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
const maxOf = (line) =>
  Math.max(0, ...[...line.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])));

/** Implicit and property lines of a piece of HTML. */
const shown = (html) =>
  [...html.matchAll(/<div class="(?:implicitMod|property)">(.*?)<\/div>/g)].flatMap((m) =>
    lines(m[1]),
  );

/** Base items of a class page (white item cards): name, implicit and property lines. */
function cards(html) {
  return html
    .split('<div class="flex-shrink-0">')
    .slice(1)
    .map((chunk) => {
      const card = chunk.slice(0, 4000);
      const name = /<a class="whiteitem[^"]*"[^>]*>([^<]+)<\/a>/.exec(card)?.[1];
      return name ? { name: text(name), extra: shown(card) } : null;
    })
    .filter(Boolean);
}

async function build(id, pages) {
  const bases = new Map();
  const mods = new Map();
  const extra = { en: new Set(), pt: new Set() };
  for (const [sub, slug, modPages] of pages) {
    const us = await page('us', slug);
    const pt = await page('pt', slug);
    // With base pages given, only those bases (the class page also lists unique-only bases such as Timeless Jewel).
    const only = (list) => (modPages ? list.filter((c) => modPages.includes(c.name.replace(/ /g, '_'))) : list);
    const enCards = only(cards(us));
    const ptCards = cards(pt).filter((_, i) => !modPages || modPages.includes(cards(us)[i]?.name.replace(/ /g, '_')));
    // One request at a time (poedb asks for a pause between pages).
    const sources = [];
    for (const m of modPages ?? []) sources.push([await page('us', m), await page('pt', m)]);
    for (const [modUs, modPt] of modPages ? sources : [[us, pt]]) {
      if (!modUs.includes('new ModsView(')) continue;
      const en = modsView(modUs);
      const br = modsView(modPt);
      if (!enCards.length) throw new Error(`${slug}: no bases found`);
      enCards.forEach((c, i) => {
        const p = ptCards[i];
        if (!bases.has(c.name)) bases.set(c.name, { en: c.name, pt: p?.name ?? c.name, sub });
        c.extra.forEach((l) => extra.en.add(template(l)));
        p?.extra.forEach((l) => extra.pt.add(template(l)));
      });
      // Portuguese rows are matched by the modifier code (same hover id); position is the fallback.
      const byHover = new Map((br.normal ?? []).filter((r) => r.hover).map((r) => [r.hover, r]));
      (en.normal ?? []).forEach((r, i) => {
        const gen = Number(r.ModGenerationTypeID);
        if (!(Number(r.DropChance) > 0) || (gen !== 1 && gen !== 2)) return;
        const p = byHover.get(r.hover) ?? br.normal?.[i];
        const raw = lines(r.str);
        const enLines = raw.map(template);
        // Rows poedb has no game text for show the internal stat name ("some stat +% [#]").
        if (!enLines.length || enLines.some((l) => /^[a-z]/.test(l))) return;
        const key = `${gen}|${enLines.join('|')}`;
        const cur = mods.get(key) ?? {
          gen,
          en: enLines,
          pt: p ? lines(p.str).map(template) : [],
          max: 0,
          subs: new Set(),
        };
        cur.max = Math.max(cur.max, maxOf(raw[0]));
        const dec = decimals(raw);
        if (dec.length) cur.dec = [...new Set([...(cur.dec ?? []), ...dec])];
        if (sub) cur.subs.add(sub);
        mods.set(key, cur);
      });
    }
  }
  const data = {
    bases: [...bases.values()],
    mods: [...mods.values()].map((m) => ({ ...m, subs: [...m.subs] })),
    extra: { en: [...extra.en], pt: [...extra.pt] },
  };
  if (!data.bases.length) throw new Error('no bases found');
  save(id, data);
}

/** Sanctum relics: poedb has no ModsView for them, each relic page has a "Relic Mods" table instead. */
const RELICS = ['Urn_Relic', 'Amphora_Relic', 'Vase_Relic', 'Seal_Relic', 'Coffer_Relic', 'Papyrus_Relic', 'Censer_Relic', 'Tome_Relic', 'Processional_Relic', 'Candlestick_Relic'];

/** Rows of the "Relic Mods" table: [hover id, Prefix|Suffix, description html]. */
function relicRows(html) {
  const i = html.indexOf('id="RelicMods"');
  if (i < 0) return [];
  const body = html.slice(i, html.indexOf('</tbody>', i));
  return [...body.matchAll(/<tr><td>[^<]*<\/td><td>\d+<\/td><td>(\w+)<\/td><td>(.*?)<\/td>/g)].map((m) => [
    /data-hover="([^"]+)"/.exec(m[2])?.[1] ?? '',
    m[1],
    m[2].replace(/<i class="fas[^>]*><\/i>/g, ''),
  ]);
}

async function buildRelics() {
  const list = await page('us', 'Relics');
  const listPt = await page('pt', 'Relics');
  const names = cards(list).map((c) => c.name);
  const namesPt = cards(listPt).map((c) => c.name);
  const bases = [];
  const mods = new Map();
  for (const slug of RELICS) {
    const en = names.indexOf(slug.replace(/_/g, ' '));
    if (en < 0) continue;
    bases.push({ en: names[en], pt: namesPt[en] ?? names[en], sub: '' });
    const us = relicRows(await page('us', slug));
    const pt = new Map(relicRows(await page('pt', slug)).map((r) => [r[0], r]));
    for (const [hover, side, html] of us) {
      // The Portuguese table lists the side in Portuguese ("Prefixo"/"Sufixo"), so the side comes from the English row.
      const gen = side === 'Prefix' ? 1 : side === 'Suffix' ? 2 : 0;
      if (!gen) continue;
      const raw = lines(html);
      const enLines = raw.map(template);
      if (!enLines.length) continue;
      const key = `${gen}|${enLines.join('|')}`;
      const p = pt.get(hover);
      const cur = mods.get(key) ?? { gen, en: enLines, pt: p ? lines(p[2]).map(template) : [], max: 0, subs: new Set() };
      cur.max = Math.max(cur.max, maxOf(raw[0]));
      const dec = decimals(raw);
      if (dec.length) cur.dec = [...new Set([...(cur.dec ?? []), ...dec])];
      mods.set(key, cur);
    }
  }
  if (!bases.length) throw new Error('no relics found');
  save('relic', { bases, mods: [...mods.values()].map((m) => ({ ...m, subs: [] })), extra: { en: [], pt: [] } });
}

function save(id, data) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${id}.json`), JSON.stringify(data));
  console.log(`${id}: ${data.bases.length} bases, ${data.mods.length} mods`);
}

const want = process.argv.slice(2);
let failed = 0;
for (const [id, pages] of Object.entries(SETS)) {
  if (want.length && !want.includes(id)) continue;
  try {
    await build(id, pages);
  } catch (e) {
    failed++;
    console.log(`ERROR ${id}: ${e.message}`);
  }
}
if (!want.length || want.includes('relic')) {
  try {
    await buildRelics();
  } catch (e) {
    failed++;
    console.log(`ERROR relic: ${e.message}`);
  }
}
if (failed) process.exit(1);
