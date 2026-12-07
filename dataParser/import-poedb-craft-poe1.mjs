// Generates the Craft simulator data for Path of Exile 1 (renderer/public/data/craft/*.json) from poedb.tw, in English and
// Portuguese: item bases, the random modifiers of each class (prefix/suffix, level and spawn weight), essences and the
// crafting bench (master) modifiers.
// Usage: node dataParser/import-poedb-craft-poe1.mjs [slug ...]      (without arguments, imports every class in the list)
// Pages are cached in dataParser/.cache-poedb/ (outside Git) so they are not requested again; pause between requests.
// Source credited in the app and in NOTICE.md: poedb.tw. The weights are the game file ones the site publishes.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cacheDir = path.join(import.meta.dirname, '.cache-poedb');
const outDir = path.join(root, 'renderer', 'public', 'data', 'craft');
const UA = 'Mozilla/5.0 (compatible; guia-do-exilado-poe1-import)';

/** PoE1 item classes: poedb page slug, group and kind (the kind picks icons and wording in the interface). */
const ARMOUR_ATTRS = ['str', 'dex', 'int', 'str_dex', 'str_int', 'dex_int'];
export const CLASSES = [
  { slug: 'Rings', group: 'jewellery', kind: 'ring' },
  { slug: 'Amulets', group: 'jewellery', kind: 'amulet' },
  { slug: 'Belts', group: 'jewellery', kind: 'belt' },
  { slug: 'Quivers', group: 'offhand', kind: 'quiver' },
  ...[...ARMOUR_ATTRS, 'str_dex_int'].map((attr) => ({ slug: `Body_Armours_${attr}`, group: 'armour', kind: 'body', attr })),
  ...ARMOUR_ATTRS.map((attr) => ({ slug: `Helmets_${attr}`, group: 'armour', kind: 'helmet', attr })),
  ...ARMOUR_ATTRS.map((attr) => ({ slug: `Gloves_${attr}`, group: 'armour', kind: 'gloves', attr })),
  ...ARMOUR_ATTRS.map((attr) => ({ slug: `Boots_${attr}`, group: 'armour', kind: 'boots', attr })),
  ...ARMOUR_ATTRS.map((attr) => ({ slug: `Shields_${attr}`, group: 'offhand', kind: 'shield', attr })),
  { slug: 'Bows', group: 'weapon', kind: 'bow' },
  { slug: 'Wands', group: 'weapon', kind: 'wand' },
  { slug: 'Daggers', group: 'weapon', kind: 'dagger' },
  { slug: 'Rune_Daggers', group: 'weapon', kind: 'dagger' },
  { slug: 'Claws', group: 'weapon', kind: 'claw' },
  { slug: 'One_Hand_Swords', group: 'weapon', kind: 'sword' },
  { slug: 'Thrusting_One_Hand_Swords', group: 'weapon', kind: 'sword' },
  { slug: 'One_Hand_Axes', group: 'weapon', kind: 'axe' },
  { slug: 'One_Hand_Maces', group: 'weapon', kind: 'mace' },
  { slug: 'Sceptres', group: 'weapon', kind: 'sceptre' },
  { slug: 'Two_Hand_Swords', group: 'weapon', kind: 'sword' },
  { slug: 'Two_Hand_Axes', group: 'weapon', kind: 'axe' },
  { slug: 'Two_Hand_Maces', group: 'weapon', kind: 'mace' },
  { slug: 'Staves', group: 'weapon', kind: 'staff' },
  { slug: 'Warstaves', group: 'weapon', kind: 'staff' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Essence name → poedb picture (every tier has its own; poe.ninja only quotes some of them). */
const ESSENCE_IMG = new Map();

async function page(lang, slug) {
  const file = path.join(cacheDir, `${lang}-${slug}.html`);
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return fs.readFileSync(file, 'utf8');
  await sleep(400);
  const res = await fetch(`https://poedb.tw/${lang}/${slug}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${lang}/${slug}`);
  const html = await res.text();
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(file, html);
  return html;
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#039;': "'", '&nbsp;': ' ' };
const text = (html) =>
  String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[#a-z0-9]+;/gi, (e) => ENT[e] ?? e)
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');

/** The JSON object passed to `new ModsView(...)` on poedb class pages. */
function modsView(html) {
  const key = 'new ModsView(';
  const i = html.indexOf(key);
  if (i < 0) throw new Error('ModsView não encontrado');
  const s = html.slice(i + key.length);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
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
  throw new Error('ModsView sem fim');
}

const idOf = (hover) => decodeURIComponent(String(hover ?? '')).replace(/^[?]s=/, '').split('/').pop().slice(0, 40);
const tagsOf = (row) => (row.mod_no ?? []).map((h) => (/data-tag="([^"]+)"/.exec(h) || [])[1]).filter(Boolean);
const linkName = (html) => text(/>([^<>]+)<\/a>/.exec(String(html))?.[1] ?? html);
/** Essence tier by its name (Whispering = 1 ... Deafening = 7); the special ones (Horror, Hysteria...) are 8. */
const ESSENCE_TIERS = ['Whispering', 'Muttering', 'Weeping', 'Wailing', 'Screaming', 'Shrieking', 'Deafening'];
const essenceRank = (name) => {
  const i = ESSENCE_TIERS.indexOf(name.split(' ')[0]);
  return i < 0 ? 8 : i + 1;
};

function modRow(r, pt, src, i) {
  const out = {
    id: `${src[0]}${i}-${(r.ModFamilyList ?? [])[0] ?? ''}-${r.Level}`,
    fam: (r.ModFamilyList ?? [])[0] ?? '',
    gen: Number(r.ModGenerationTypeID),
    lvl: Number(r.Level),
    w: Number(r.DropChance ?? 0),
    tags: tagsOf(r),
    en: text(r.str),
    pt: pt ? text(pt.str) : '',
  };
  if (src === 'normal') out.name = { en: r.Name, pt: pt?.Name ?? r.Name };
  if (src === 'essence') {
    const en = linkName(r.Name);
    out.essence = { en, pt: pt ? linkName(pt.Name) : en };
    out.rank = essenceRank(en);
    const img = /src="(https:\/\/cdn\.poedb\.tw\/image\/[^"]+\.webp)"/.exec(String(r.Name))?.[1];
    if (img) ESSENCE_IMG.set(en, img);
  }
  return out;
}

/** Merges the English and Portuguese lists (same order; a row only takes the Portuguese one with the same family and level). */
function zip(en, pt, src, filter) {
  const rows = [];
  en.forEach((r, i) => {
    const p = pt[i] && pt[i].Level === r.Level && JSON.stringify(pt[i].ModFamilyList) === JSON.stringify(r.ModFamilyList) ? pt[i] : null;
    if (filter && !filter(r)) return;
    rows.push(modRow(r, p, src, i));
  });
  return rows;
}

/** Base item cards of the class page (name, picture, properties, requirements, implicit). */
function bases(html) {
  const start = html.search(/id="[A-Za-z_]*(Item|BaseItem)"/);
  if (start < 0) return [];
  const end = html.indexOf('id="ModifiersCalc"', start);
  const block = html.slice(start, end > 0 ? end : start + 600000);
  return block
    .split('<div class="flex-shrink-0">')
    .slice(1)
    .map((card) => {
      const name = /<a class="whiteitem[^"]*"[^>]*>([^<]+)<\/a>/.exec(card)?.[1];
      if (!name) return null;
      const img = /<img[^>]*src="([^"]+)"/.exec(card)?.[1] ?? '';
      const props = [...card.matchAll(/<div class="property">(.*?)<\/div>/g)].map((m) => text(m[1]));
      const req = text(/<div class="requirements">(.*?)<\/div>/.exec(card)?.[1] ?? '');
      const implicit = [...card.matchAll(/<div class="implicitMod">(.*?)<\/div>/g)].flatMap((m) => text(m[1]).split('\n')).filter(Boolean);
      const lvl = Number(/Level:? (\d+)/.exec(req)?.[1] ?? /Nível:? (\d+)/.exec(req)?.[1] ?? 0);
      return { name: text(name), img, props, req, lvl, implicit };
    })
    .filter(Boolean);
}

const NAMES_PT = JSON.parse(fs.readFileSync(path.join(root, 'renderer', 'public', 'data', 'names-pt.json'), 'utf8'));
const ATTR_LABEL = { str: 'STR', dex: 'DEX', int: 'INT', str_dex: 'STR/DEX', str_int: 'STR/INT', dex_int: 'DEX/INT', str_dex_int: 'STR/DEX/INT' };
function classTitle({ slug, attr }) {
  const en = (attr ? slug.slice(0, -(attr.length + 1)) : slug).replace(/_/g, ' ');
  const pt = NAMES_PT.classes?.[en];
  if (!pt) throw new Error(`sem nome em português para a classe ${en}`);
  const tail = attr ? ` (${ATTR_LABEL[attr]})` : '';
  return { en: en + tail, pt: pt + tail };
}

/** Downloads the base picture into the app (renderer/public/icons/bases, shared with the regex tab); offline keeps the poedb address. */
const imgDir = path.join(root, 'renderer', 'public', 'icons', 'bases');
async function localImage(url) {
  if (!url) return '';
  const file = url.split('/').pop().replace(/[^A-Za-z0-9._-]/g, '_');
  const dest = path.join(imgDir, file);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 100) {
    try {
      fs.mkdirSync(imgDir, { recursive: true });
      await sleep(150);
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    } catch {
      return url;
    }
  }
  return 'icons/bases/' + file;
}

/**
 * Bases with the same name (Two-Stone Ring has one per resistance pair) get the implicit in brackets, so each one can be
 * picked: "Two-Stone Ring (+(12—16)% to Fire and Cold Resistances)" becomes "Two-Stone Ring (Fire/Cold)".
 */
const PT_ELEMENT = { Fire: 'Fogo', Cold: 'Gelo', Lightning: 'Raio', Chaos: 'Caos' };
function uniqueNames(all) {
  // Same name and the same implicit (numbers aside): poedb also lists an old/low-level variant (Diamond Ring lvl 2,
  // a second Crude Bow). Keep the highest level one.
  const shape = (b) => b.name + '|' + (b.implicit[0] ?? '').replace(/[\d.()—+-]+/g, '#');
  const best = new Map();
  for (const b of all) {
    const k = shape(b);
    const cur = best.get(k);
    if (!cur || b.lvl > cur.lvl) best.set(k, b);
  }
  const list = all.filter((b) => best.get(shape(b)) === b);
  const count = new Map();
  for (const b of list) count.set(b.name, (count.get(b.name) ?? 0) + 1);
  const short = (imp) =>
    (imp ?? '')
      .replace(/^[^A-Za-z]*(to )?/, '')
      .replace(/ Resistances?$/, '')
      .replace(/ and /g, '/')
      .slice(0, 30);
  // Talismans that only differ at the end of the implicit ("... taken as Cold Damage"): show the element pair.
  const label = (imp) => {
    const m = /(Fire|Cold|Lightning|Physical|Chaos) Damage from Hits taken as (Fire|Cold|Lightning|Physical|Chaos) Damage/.exec(imp ?? '');
    return m ? `${m[1]}→${m[2]}` : short(imp);
  };
  return list.map((b) => (count.get(b.name) > 1 ? { ...b, name: `${b.name} (${label(b.implicit[0])})`, pt: `${b.pt} (${label(b.implicit[0]).replace(/Fire|Cold|Lightning|Chaos|Physical/g, (w) => PT_ELEMENT[w] ?? w)})` } : b));
}

async function build(cls) {
  const [us, pt] = await Promise.all([page('us', cls.slug), page('pt', cls.slug)]);
  const en = modsView(us);
  const br = modsView(pt);
  const enBases = bases(us);
  const ptBases = bases(pt);
  if (!enBases.length) throw new Error('nenhuma base');
  const data = {
    slug: cls.slug,
    group: cls.group,
    kind: cls.kind,
    attr: cls.attr ?? '',
    code: en.opt?.ItemClassesCode ?? '',
    title: classTitle(cls),
    bases: uniqueNames(enBases.map((b, i) => ({ ...b, pt: NAMES_PT.bases?.[b.name] ?? ptBases[i]?.name ?? b.name, ptProps: ptBases[i]?.props ?? b.props, ptImplicit: ptBases[i]?.implicit ?? b.implicit }))),
    // Random modifiers that can roll (weight > 0), prefixes (1) and suffixes (2) only.
    mods: zip(en.normal ?? [], br.normal ?? [], 'normal', (r) => Number(r.DropChance) > 0 && ['1', '2'].includes(String(r.ModGenerationTypeID))),
    essences: zip(en.essence ?? [], br.essence ?? [], 'essence', (r) => ['1', '2'].includes(String(r.ModGenerationTypeID))),
    bench: zip(en.master ?? [], br.master ?? [], 'master', (r) => ['1', '2'].includes(String(r.ModGenerationTypeID))),
    desecrated: [],
    alloys: [],
    sockets: [],
    sources: [],
  };
  for (const b of data.bases) b.img = await localImage(b.img);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${cls.slug}.json`), JSON.stringify(data));
  console.log(`${cls.slug}: ${data.bases.length} bases, ${data.mods.length} tiers, ${data.essences.length} essências, ${data.bench.length} da bancada`);
  return { slug: cls.slug, group: cls.group, kind: cls.kind, attr: cls.attr ?? '', title: data.title, bases: data.bases.length };
}

const want = process.argv.slice(2);
const list = want.length ? CLASSES.filter((c) => want.includes(c.slug)) : CLASSES;
const index = [];
for (const c of list) {
  try {
    index.push(await build(c));
  } catch (e) {
    console.log(`ERRO ${c.slug}: ${e.message}`);
  }
}
// Essence pictures into the app (renderer/public/icons/essences) and their names into data/icons-extra.json, which the
// icon service reads under poe.ninja's icons.json (an essence poe.ninja has keeps poe.ninja's picture).
const essDir = path.join(root, 'renderer', 'public', 'icons', 'essences');
const extraFile = path.join(root, 'renderer', 'public', 'data', 'icons-extra.json');
const extra = fs.existsSync(extraFile) ? JSON.parse(fs.readFileSync(extraFile, 'utf8')) : {};
const names = extra.names ?? {};
fs.mkdirSync(essDir, { recursive: true });
for (const [name, url] of ESSENCE_IMG) {
  const file = url.split('/').pop().replace(/[^A-Za-z0-9._-]/g, '_');
  const dest = path.join(essDir, file);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 100) {
    await sleep(150);
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) {
      console.log('ERRO imagem', name, res.status);
      continue;
    }
    fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  }
  names[name.toLowerCase()] = 'icons/essences/' + file;
}
fs.writeFileSync(extraFile, JSON.stringify({ _source: 'Imagens que o poe.ninja não tem (essências de todos os tiers, poedb.tw). Gerado por dataParser/import-poedb-craft-poe1.mjs.', names }, null, 1) + '\n');
console.log(`essências com imagem: ${ESSENCE_IMG.size}`);

if (!want.length) {
  // Old class files (PoE2 classes) that are no longer in the list are removed.
  const keep = new Set(index.map((c) => `${c.slug}.json`).concat('index.json'));
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.json') && !keep.has(f)) fs.unlinkSync(path.join(outDir, f));
  fs.writeFileSync(
    path.join(outDir, 'index.json'),
    JSON.stringify({ source: 'poedb.tw (Path of Exile 1)', generated: new Date().toISOString().slice(0, 10), classes: index }),
  );
}
