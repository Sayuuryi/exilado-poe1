// Usage: npm run test:regex
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

// The app imports TypeScript files without extension.
registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith('./') && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const { statLines, modTokens, numberAtLeast, hasMin } = await import('../renderer/src/web/stash-search/mod-regex.ts');

const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'renderer', 'public', 'data', 'regex');
let errors = 0;
let checked = 0;
const fail = (msg) => {
  if (++errors <= 30) console.log('ERRO: ' + msg);
};

for (const n of [1, 5, 9, 10, 45, 99, 100, 105, 199, 250, 999, 1000]) {
  const rx = new RegExp(`^${numberAtLeast(n)}$`);
  for (let v = 0; v <= 2500; v++) if (rx.test(String(v)) !== v >= n) fail(`numberAtLeast(${n}) errou em ${v}`);
}

const sample = (line, n) => line.replace(/#/g, String(n));

const allBases = fs.readdirSync(dir).flatMap((file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).bases.map((b) => ({ file, ...b })));

for (const file of fs.readdirSync(dir)) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const lines = statLines(data);
  for (const lang of ['en', 'pt']) {
    const tokens = modTokens(data, lang);
    const of = (l) => (lang === 'pt' ? l.pt : l.en);
    for (const l of lines) {
      const term = tokens.term(l.key);
      if (!term) {
        fail(`${file} ${lang}: sem token para "${of(l)}"`);
        continue;
      }
      const rx = new RegExp(term, 'i');
      checked++;
      if (!rx.test(sample(of(l), 7))) fail(`${file} ${lang}: "${term}" não acha "${of(l)}"`);
      const own = [of(l), ...l.alt.map((a) => a[lang])].map((o) => o.toLowerCase());
      for (const a of l.alt) if (!rx.test(sample(a[lang], 1))) fail(`${file} ${lang}: "${term}" não acha o singular "${a[lang]}"`);
      for (const o of [...lines.map(of), ...lines.flatMap((x) => x.alt.map((a) => a[lang])), ...data.extra[lang]]) {
        if (!own.includes(o.toLowerCase()) && rx.test(sample(o, 7))) fail(`${file} ${lang}: "${term}" de "${of(l)}" também acha "${o}"`);
      }
      if (l.dec) {
        if (!rx.test(sample(of(l), 7.86))) fail(`${file} ${lang}: "${term}" não acha o decimal de "${of(l)}"`);
        if (hasMin(l)) {
          const min = new RegExp(tokens.term(l.key, 6), 'i');
          if (!min.test(sample(of(l), 6.5)) || !min.test(sample(of(l), 18.4))) fail(`${file} ${lang}: mínimo não acha decimal em "${of(l)}" (${min.source})`);
          if (min.test(sample(of(l), 5.86))) fail(`${file} ${lang}: mínimo conta a casa decimal em "${of(l)}" (${min.source})`);
        }
      }
      if (hasMin(l)) {
        const min = new RegExp(tokens.term(l.key, 45), 'i');
        if (!min.test(sample(of(l), 45)) || !min.test(sample(of(l), 120))) fail(`${file} ${lang}: mínimo não acha "${of(l)}" (${min.source})`);
        if (min.test(sample(of(l), 12))) fail(`${file} ${lang}: mínimo aceita valor menor em "${of(l)}" (${min.source})`);
      }
    }
    for (const b of data.bases) {
      const name = lang === 'pt' ? b.pt : b.en;
      const term = tokens.base(b.en);
      checked++;
      if (!new RegExp(term, 'i').test(name)) fail(`${file} ${lang}: base "${term}" não acha "${name}"`);
      // A magic item has its affixes on the base line.
      const magic = lang === 'pt' ? `${name} Robusta do Urso` : `Sturdy ${name} of the Bear`;
      if (!new RegExp(term, 'i').test(magic)) fail(`${file} ${lang}: base "${term}" não acha o mágico "${magic}"`);
      // Same name twice ("Pele de Urso") or a name inside another as whole words ("Placas" in "Placas de Cobre"): cannot be told apart.
      const inside = (o) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(o);
      for (const o of data.bases) if (o !== b && !inside(lang === 'pt' ? o.pt : o.en) && new RegExp(term, 'i').test(lang === 'pt' ? o.pt : o.en)) fail(`${file} ${lang}: base "${term}" também acha "${lang === 'pt' ? o.pt : o.en}"`);
      if (data.word) {
        const hit = allBases.find((o) => o.file !== file && new RegExp(term, 'i').test(o[lang]));
        if (hit) fail(`${file} ${lang}: base "${term}" também acha "${hit[lang]}"`);
      }
    }
  }
}

const { buildVendorRegex, VENDOR_CLASSES, VENDOR_GROUPS } = await import('../renderer/src/web/stash-search/vendor-regex.ts');
const { recoverVendorSel } = await import('../renderer/src/web/stash-search/vendor-regex-recover.ts');
const allClasses = VENDOR_CLASSES.flatMap((g) => g.options.map((o) => o.id));
const allOptions = VENDOR_GROUPS.flatMap((g) => g.options.map((o) => `${g.id}:${o.id}`));
let seed = 7;
const rand = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % n);
const pick = (list, k) => [...new Set(Array.from({ length: k }, () => list[rand(list.length)]))];
const roundTrip = (sel, lang) => {
  const text = buildVendorRegex({ ...sel, classes: new Set(sel.classes), options: new Set(sel.options), lang }).text;
  if (!text) return;
  checked++;
  const back = recoverVendorSel(text);
  const again = back && buildVendorRegex({ ...back, classes: new Set(back.classes), options: new Set(back.options), lang }).text;
  if (again !== text) fail(`vendor ${lang}: não voltou para as escolhas: ${text}`);
};
const base = { classes: [], options: [], modMode: 'any', moveSpeed: 0, minItemLevel: 0, maxReqLevel: 0 };
for (const lang of ['en', 'pt']) {
  for (const c of allClasses) roundTrip({ ...base, classes: [c] }, lang);
  for (const o of allOptions) for (const modMode of ['any', 'all']) roundTrip({ ...base, options: [o], modMode }, lang);
  for (let i = 0; i < 1500; i++)
    roundTrip(
      {
        classes: pick(allClasses, rand(4)),
        options: pick(allOptions, rand(7)),
        modMode: rand(2) ? 'all' : 'any',
        moveSpeed: rand(3) ? 0 : 1 + rand(99),
        minItemLevel: rand(3) ? 0 : 1 + rand(99),
        maxReqLevel: rand(3) ? 0 : 1 + rand(99),
      },
      lang,
    );
}
// Vendor modifiers: each pattern finds its own poedb line (en and pt) and no line of another option of the list below.
const { optPattern, optionAllowed } = await import('../renderer/src/web/stash-search/vendor-regex.ts');
const vendorLines = { en: [], pt: [] };
for (const c of allClasses) {
  const file = path.join(dir, `${c}.json`);
  if (!fs.existsSync(file)) continue;
  for (const m of JSON.parse(fs.readFileSync(file, 'utf8')).mods)
    for (const lang of ['en', 'pt']) for (const l of m[lang]) vendorLines[lang].push({ cls: c, text: sample(l, 12).toLowerCase() });
}
const OWN = {
  'defmods:liferegen': ['regenerate # life per second', '#% increased life regeneration rate'],
  'defmods:manaregen': ['#% increased mana regeneration rate'],
  'recovery:lifehit': ['gain # life per enemy hit with attacks', 'grants # life per enemy hit'],
  'recovery:leech': ['#% of physical attack damage leeched as life'],
  'damage:flatchaos': ['adds # to # chaos damage', 'adds # to # chaos damage to attacks'],
  'damage:eleattack': ['#% increased elemental damage with attack skills'],
  'damage:dotmulti': ['+#% to damage over time multiplier', '+#% to chaos damage over time multiplier', '+#% to cold damage over time multiplier', '+#% to fire damage over time multiplier', '+#% to physical damage over time multiplier', '+#% to damage over time multiplier with attack skills'],
  'speed:critmulti': ['+#% to global critical strike multiplier', '+#% to critical strike multiplier with bows'],
  'speed:accuracy': ['+# to accuracy rating', '#% increased global accuracy rating'],
  'other:minion': ['+# to level of all minion skill gems'],
};
for (const [key, own] of Object.entries(OWN)) {
  const [g, id] = key.split(':');
  const opt = VENDOR_GROUPS.find((x) => x.id === g)?.options.find((o) => o.id === id);
  if (!opt) {
    fail(`vendor: falta a opção ${key}`);
    continue;
  }
  const ownEn = new Set(own.map((l) => sample(l, 12)));
  const enRows = vendorLines.en.map((r, i) => ({ ...r, i }));
  for (const lang of ['en', 'pt']) {
    const rx = new RegExp(optPattern(opt, lang), 'i');
    // Lines are paired by position (same mod, same line) to know which Portuguese lines are this option's.
    const mine = new Set(enRows.filter((r) => ownEn.has(r.text)).map((r) => r.i));
    if (!mine.size) fail(`vendor ${key}: nenhuma linha do poedb`);
    for (const r of vendorLines[lang].map((x, i) => ({ ...x, i }))) {
      checked++;
      const hit = rx.test(r.text);
      if (mine.has(r.i) && !hit && optionAllowed(new Set([r.cls]), g, id)) fail(`vendor ${key} ${lang}: não acha "${r.text}" (${r.cls})`);
      if (!mine.has(r.i) && hit) fail(`vendor ${key} ${lang}: acha também "${r.text}" (${r.cls})`);
    }
  }
}
// Linked colours: two sockets of the colours in the same group, in any order and with others between them.
const colorCases = { rr: ['R-R', 'R-G-R', 'B-R-B-R'], gg: ['G-G', 'G-B-G'], bb: ['B-B', 'B-R-B'], rg: ['R-G', 'G-R', 'G-B-R'], rb: ['R-B', 'B-G-R'], gb: ['G-B', 'B-R-G'] };
const colorMiss = { rr: ['R G R', 'R-G R', 'G-B'], gg: ['G B G', 'G-R'], bb: ['B R B'], rg: ['R G', 'R-B G'], rb: ['R B', 'R-R B'], gb: ['G B', 'G-G B'] };
const colors = VENDOR_GROUPS.find((g) => g.id === 'colors');
for (const o of colors?.options ?? []) {
  const rx = new RegExp(optPattern(o, 'en'), 'i');
  for (const s of colorCases[o.id] ?? []) if ((checked++, !rx.test(`Sockets: ${s}`))) fail(`vendor colors:${o.id}: não acha "${s}"`);
  for (const s of colorMiss[o.id] ?? []) if ((checked++, rx.test(`Sockets: ${s}`))) fail(`vendor colors:${o.id}: acha "${s}" sem ligação`);
  for (const r of vendorLines.en) if ((checked++, rx.test(r.text))) fail(`vendor colors:${o.id}: acha o mod "${r.text}"`);
}
if (!colors) fail('vendor: falta o grupo colors');

// Heist: the search (terms joined by AND, each a regex) against contract and blueprint texts.
const { buildHeistRegex, HEIST_JOBS, HEIST_PORTALS } = await import('../renderer/src/web/stash-search/heist-regex.ts');
const heistItem = {
  en: (kind, place, area, jobs) =>
    `Item Class: ${kind === 'contract' ? 'Contracts' : 'Blueprints'}\nRarity: Rare\nShadow Hunt\n${kind === 'contract' ? 'Contract' : 'Blueprint'}: ${place}\n--------\nArea Level: ${area}\n${jobs.map(([j, n]) => `Requires ${j} (Level ${n})`).join('\n')}\n--------\nItem Level: ${area}`,
  pt: (kind, place, area, jobs) =>
    `Classe do Item: ${kind === 'contract' ? 'Contratos' : 'Plantas'}\nRaridade: Raro\nCaçada Sombria\n${kind === 'contract' ? 'Contrato' : 'Planta'}: ${place}\n--------\nNível da Área: ${area}\n${jobs.map(([j, n]) => `Requer ${j} (Nível ${n})`).join('\n')}\n--------\nNível do Item: ${area}`,
};
for (const lang of ['en', 'pt']) {
  const job = (id) => HEIST_JOBS.find((j) => j.id === id)[lang];
  const place = (id) => HEIST_PORTALS.find((p) => p.id === id)[lang];
  const item = heistItem[lang]('contract', place('laboratory'), 81, [[job('lockpicking'), 4], [job('agility'), 2]]);
  const cases = [
    [{ type: 'contract', portals: [], jobs: {}, mode: 'any', minAreaLevel: 0 }, true],
    [{ type: 'blueprint', portals: [], jobs: {}, mode: 'any', minAreaLevel: 0 }, false],
    [{ type: '', portals: ['laboratory'], jobs: {}, mode: 'any', minAreaLevel: 0 }, true],
    [{ type: '', portals: ['library', 'tunnels'], jobs: {}, mode: 'any', minAreaLevel: 0 }, false],
    [{ type: '', portals: [], jobs: { lockpicking: 4 }, mode: 'any', minAreaLevel: 0 }, true],
    [{ type: '', portals: [], jobs: { lockpicking: 3 }, mode: 'any', minAreaLevel: 0 }, false],
    [{ type: '', portals: [], jobs: { lockpicking: 3, agility: 2 }, mode: 'any', minAreaLevel: 0 }, true],
    [{ type: '', portals: [], jobs: { lockpicking: 3, agility: 2 }, mode: 'all', minAreaLevel: 0 }, false],
    [{ type: '', portals: [], jobs: { lockpicking: 0, agility: 3 }, mode: 'all', minAreaLevel: 0 }, true],
    [{ type: '', portals: [], jobs: { demolition: 0 }, mode: 'any', minAreaLevel: 0 }, false],
    [{ type: '', portals: [], jobs: {}, mode: 'any', minAreaLevel: 81 }, true],
    [{ type: '', portals: [], jobs: {}, mode: 'any', minAreaLevel: 82 }, false],
  ];
  for (const [sel, want] of cases) {
    checked++;
    const text = buildHeistRegex(sel, lang).text;
    // Each term must find a line of the item (the game ANDs the quoted terms).
    const got = [...text.matchAll(/"([^"]*)"/g)].every((m) => new RegExp(m[1], 'i').test(item));
    if (got !== want) fail(`heist ${lang}: ${text} ${want ? 'não acha' : 'acha'} o contrato`);
  }
  // Every job and place piece finds only its own name.
  for (const list of [HEIST_JOBS, HEIST_PORTALS])
    for (const x of list) {
      const own = list === HEIST_PORTALS ? `: ${x[lang].toLowerCase()}` : x[lang].toLowerCase();
      if (!new RegExp(x.token[lang], 'i').test(own)) fail(`heist ${lang}: "${x.token[lang]}" não acha "${x[lang]}"`);
      for (const o of list) if (o !== x && new RegExp(x.token[lang], 'i').test(list === HEIST_PORTALS ? `: ${o[lang]}` : o[lang])) fail(`heist ${lang}: "${x.token[lang]}" também acha "${o[lang]}"`);
      checked++;
    }
}

for (const text of ['', 'abc', '"foo"', '"s: da" extra', '"s: da" "foo|y: r"']) if (recoverVendorSel(text)) fail(`vendor: "${text}" não devia virar escolhas do Criar`);

const { buildMapTokens } = await import('../renderer/src/web/map-check/map-regex.ts');
const mapDefs = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'renderer', 'public', 'data', 'map-mods.json'), 'utf8')).mods;
const ptTokens = buildMapTokens(mapDefs, 'pt');
for (const d of mapDefs.filter((m) => m.ptPatterns?.length)) {
  checked++;
  const tok = ptTokens.get(d.id);
  if (!tok) fail(`waystone pt: mod ${d.id} sem busca`);
  else if (!d.ptPatterns.every((v) => v.some((l) => new RegExp(tok).test(l.toLowerCase())))) fail(`waystone pt: "${tok}" não acha o mod ${d.id}`);
  else {
    // PoE1 has the same line in a mod and in its combined version: a line shared word for word does not count.
    const own = new Set(d.ptPatterns.flat().map((l) => l.toLowerCase()));
    const other = mapDefs.find((o) => o.id !== d.id && (o.ptPatterns ?? []).flat().some((l) => !own.has(l.toLowerCase()) && new RegExp(tok).test(l.toLowerCase().replace(/#/g, ' '))));
    if (other) fail(`waystone pt: "${tok}" (mod ${d.id}) também acha o mod ${other.id}`);
  }
}

console.log(errors ? `${errors} erro(s) em ${checked} buscas` : `Tudo certo: ${checked} buscas conferidas.`);
process.exit(errors ? 1 : 0);
