// Usage: npm run test:follow-import (offline: every site is answered by the trimmed captures in scripts/fixtures/follow)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const input = require('../main/src/follow/import-input.cjs');
const net = require('../main/src/follow/import-net.cjs');
const pasteMod = require('../main/src/follow/import-paste.cjs');
const mobalytics = require('../main/src/follow/import-mobalytics.cjs');
const maxroll = require('../main/src/follow/import-maxroll.cjs');
const ninja = require('../main/src/follow/import-ninja.cjs');
const common = require('../main/src/follow/import-common.cjs');
const store = require('../main/src/follow/follow-store.cjs');
const errors = require('../main/src/follow/follow-errors.cjs');
const { importBuild } = require('../main/src/follow/follow-import.cjs');

const root = path.resolve(import.meta.dirname, '..');
const fixtures = path.join(root, 'scripts', 'fixtures', 'follow');
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(fixtures, name), 'utf8'));
const pobCode = fs.readFileSync(path.join(fixtures, 'pob-poe1.txt'), 'utf8').trim();
let errorsFound = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errorsFound <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) =>
  ok(
    JSON.stringify(a) === JSON.stringify(b),
    `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`,
  );
const codeOf = async (fn) => {
  try {
    await fn();
    return 'ok';
  } catch (err) {
    return err?.code || String(err);
  }
};

// --- what the player pasted ---
const kind = (text) => {
  const c = input.classifyInput(text);
  return c.error ? `erro:${c.error}` : c.kind;
};
same(kind(''), 'erro:empty', 'texto vazio');
same(kind('   \n '), 'erro:empty', 'só espaços');
same(kind(pobCode), 'pob-code', 'código do PoB');
same(
  kind(pobCode.slice(0, 200) + '\n' + pobCode.slice(200)),
  'pob-code',
  'código do PoB com quebra de linha',
);
same(kind('<?xml version="1.0"?><PathOfBuilding2></PathOfBuilding2>'), 'pob-xml', 'XML do PoB');
same(kind('abc123'), 'erro:invalid', 'texto curto sem link');
same(kind('olá, tudo bem?'), 'erro:unsupported', 'frase qualquer');
ok(kind('https://poe.ninja/poe1/profile/%2E%2E/x/character/y').startsWith('erro:'), 'link com ".." no caminho é recusado');

const links = {
  'https://pobb.in/DttTF88yOjkA': ['paste', 'pobbin', 'https://pobb.in/DttTF88yOjkA/raw'],
  'pobb.in/pob/DttTF88yOjkA': ['paste', 'pobbin', 'https://pobb.in/DttTF88yOjkA/raw'],
  'https://www.pobb.in/DttTF88yOjkA/raw': ['paste', 'pobbin', 'https://pobb.in/DttTF88yOjkA/raw'],
  'http://pobb.in/abc': ['paste', 'pobbin', 'https://pobb.in/abc/raw'],
  'https://poe.ninja/poe1/pob/1a2b': ['paste', 'ninja', 'https://poe.ninja/poe1/pob/raw/1a2b'],
  'https://poe.ninja/poe1/pob/raw/1a2b': ['paste', 'ninja', 'https://poe.ninja/poe1/pob/raw/1a2b'],
  'https://maxroll.gg/poe/api/pob/xyz9': [
    'paste',
    'maxroll',
    'https://maxroll.gg/poe/api/pob/xyz9',
  ],
  'https://maxroll.gg/poe/pob/xyz9': ['paste', 'maxroll', 'https://maxroll.gg/poe/api/pob/xyz9'],
  'https://poedb.tw/us/pob/AbC12': ['paste', 'paste', 'https://poedb.tw/pob/AbC12/raw'],
  'https://poedb.tw/pob/AbC12/raw': ['paste', 'paste', 'https://poedb.tw/pob/AbC12/raw'],
  'https://pastebin.com/Qw3rTy': ['paste', 'paste', 'https://pastebin.com/raw/Qw3rTy'],
  'https://pastebin.com/raw/Qw3rTy': ['paste', 'paste', 'https://pastebin.com/raw/Qw3rTy'],
  'https://rentry.co/minhabuild': ['paste', 'paste', 'https://rentry.co/minhabuild/raw'],
};
for (const [link, [k, source, raw]] of Object.entries(links)) {
  const c = input.classifyInput(link);
  same([c.kind, c.sourceKind, c.rawUrl], [k, source, raw], `link "${link}"`);
}
const char = input.classifyInput(
  'https://poe.ninja/poe1/profile/Conta-1234/runesofaldur/character/Meu%20Boneco',
);
same(
  [char.kind, char.account, char.league, char.character],
  ['ninja', 'Conta-1234', 'runesofaldur', 'Meu Boneco'],
  'personagem do poe.ninja',
);
same(
  char.url,
  'https://poe.ninja/poe1/profile/Conta-1234/runesofaldur/character/Meu%20Boneco',
  'link do personagem refeito',
);
same(kind('https://maxroll.gg/poe/planner/z7coxn0y#2'), 'maxroll-planner', 'planner do Maxroll');
same(
  input.classifyInput('https://planners.maxroll.gg/profiles/poe/z7coxn0y').id,
  'z7coxn0y',
  'planner pela API',
);
same(
  kind('https://maxroll.gg/poe/build-guides/grim-pillars-spell-totem-oracle-build-guide'),
  'maxroll-guide',
  'guia do Maxroll',
);
same(
  kind('https://mobalytics.gg/poe/builds/twister-huntress-levelling'),
  'mobalytics-build',
  'build pública do Mobalytics',
);
same(
  kind('https://mobalytics.gg/pt/poe/builds/twister-huntress-levelling'),
  'mobalytics-build',
  'Mobalytics com idioma no link',
);
const prof = input.classifyInput(
  'https://mobalytics.gg/poe/profile/alguem/builds/707D6652-763E-4ACB-9AE6-DC97E934A596',
);
same(
  [prof.kind, prof.uuid],
  ['mobalytics-profile', '707d6652-763e-4acb-9ae6-dc97e934a596'],
  'build de perfil do Mobalytics',
);
const refused = [
  'https://evil.com/pob/abc',
  'https://pobb.in.evil.com/abc',
  'https://evilpobb.in/abc',
  'https://mobalytics.gg.evil.com/poe/builds/x',
  'ftp://pobb.in/abc',
  'javascript:alert(1)',
  'file:///C:/build.txt',
  'https://user:pw@pobb.in/abc',
  'https://pobb.in:8443/abc',
  'https://pobb.in/',
  'https://pobb.in/a/b/c',
  'https://mobalytics.gg/poe/profile/alguem/builds/nao-e-uuid',
  'https://maxroll.gg/d4/planner/abc',
  'https://poe.ninja/poe1/builds/vaal',
  'https://pobb.in/%2e%2e%2fetc',
];
for (const link of refused) same(kind(link), 'erro:unsupported', `link recusado "${link}"`);
ok(
  input.hostAllowed('www.poe.ninja') &&
    !input.hostAllowed('poe.ninja.evil.com') &&
    !input.hostAllowed('xpoe.ninja'),
  'lista fechada de sites',
);

// --- plain HTTPS requests (fake answers) ---
const reply = (status, body = '', headers = {}) =>
  new Response(status >= 300 && status < 400 ? null : body, { status, headers });
const fakeFetch = (routes) => async (url) => {
  const r = routes[url];
  if (r instanceof Error) throw r;
  if (!r) return reply(404);
  return typeof r === 'function' ? r() : r;
};
const hosts = ['pobb.in'];
same(
  await net.fetchText('https://pobb.in/a/raw', {
    hosts,
    fetchImpl: fakeFetch({ 'https://pobb.in/a/raw': reply(200, 'abc') }),
  }),
  'abc',
  'resposta comum',
);
same(
  await net.fetchText('https://pobb.in/a/raw', {
    hosts,
    fetchImpl: fakeFetch({
      'https://pobb.in/a/raw': reply(302, '', { location: '/b/raw' }),
      'https://pobb.in/b/raw': reply(200, 'b'),
    }),
  }),
  'b',
  'redirecionamento no mesmo site',
);
const status = (s, extra = {}) =>
  codeOf(() =>
    net.fetchText('https://pobb.in/a/raw', {
      hosts,
      fetchImpl: fakeFetch({ 'https://pobb.in/a/raw': reply(s, 'x', extra) }),
    }),
  );
same(
  await codeOf(() =>
    net.fetchText('https://pobb.in/a/raw', {
      hosts,
      fetchImpl: fakeFetch({
        'https://pobb.in/a/raw': reply(302, '', { location: 'https://evil.com/x' }),
      }),
    }),
  ),
  'unsupported',
  'redirecionamento para fora da lista',
);
same(
  await codeOf(() =>
    net.fetchText('https://pobb.in/a/raw', {
      hosts,
      fetchImpl: fakeFetch({
        'https://pobb.in/a/raw': reply(302, '', { location: 'http://pobb.in/b' }),
      }),
    }),
  ),
  'unsupported',
  'redirecionamento sem https',
);
same(
  await codeOf(() => net.fetchText('http://pobb.in/a', { hosts, fetchImpl: fakeFetch({}) })),
  'unsupported',
  'só https',
);
same(
  await codeOf(() => net.fetchText('https://poe.ninja/a', { hosts, fetchImpl: fakeFetch({}) })),
  'unsupported',
  'site fora da lista do pedido',
);
same(await status(404), 'not-found', 'HTTP 404');
same(await status(403), 'blocked', 'HTTP 403');
same(await status(429), 'blocked', 'HTTP 429');
same(await status(500), 'network', 'HTTP 500');
same(
  await codeOf(() =>
    net.fetchText('https://pobb.in/a/raw', {
      hosts,
      fetchImpl: fakeFetch({ 'https://pobb.in/a/raw': new TypeError('fetch failed') }),
    }),
  ),
  'network',
  'sem internet',
);
same(
  await status(200, { 'content-length': String(6 * 1024 * 1024) }),
  'invalid',
  'resposta anunciada grande demais',
);
same(
  await codeOf(() =>
    net.fetchText('https://pobb.in/a/raw', {
      hosts,
      maxBytes: 10,
      fetchImpl: fakeFetch({ 'https://pobb.in/a/raw': () => reply(200, 'x'.repeat(50)) }),
    }),
  ),
  'invalid',
  'resposta grande demais sem aviso',
);
let loops = 0;
same(
  await codeOf(() =>
    net.fetchText('https://pobb.in/a', {
      hosts,
      fetchImpl: async () => (loops++, reply(302, '', { location: '/a' })),
    }),
  ),
  'network',
  'redirecionamento sem fim',
);
ok(loops <= 4, 'para de seguir redirecionamentos');

// --- PoB code and paste sites ---
const sorc = pasteMod.buildFromPobText(pobCode, { id: 'x', sourceKind: 'pob' });
same(
  [sorc.className, sorc.ascendancy, sorc.stages.length, sorc.source.kind],
  ['Ranger', 'Deadeye', 1, 'pob'],
  'build pelo código do PoB',
);
same(await codeOf(() => pasteMod.buildFromPobText('A'.repeat(100))), 'invalid', 'código quebrado');
same(
  await codeOf(() => pasteMod.buildFromPobText('<html>oi</html>')),
  'invalid',
  'XML que não é do PoB',
);

// --- rich-text notes ---
const lexical = {
  root: {
    type: 'root',
    children: [
      { type: 'heading', children: [{ type: 'text', text: 'Título' }] },
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Use ' },
          { type: 'static-data-widget', label: 'Ice Shot' },
          { type: 'linebreak' },
          { type: 'text', text: 'fim' },
        ],
      },
      { type: 'list', children: [{ type: 'listitem', children: [{ type: 'text', text: 'um' }] }] },
    ],
  },
};
same(common.richText(lexical), 'Título\nUse Ice Shot\nfim\n• um', 'notas em texto simples');
same(common.richText('<p>Oi <b>você</b></p><p>a &amp; b</p>'), 'Oi você\na & b', 'notas em HTML');
same(common.richText(null), '', 'sem notas');
same(common.humanizeSlug('rage-iii'), 'Rage III', 'nome pelo slug');
same(
  common.humanizeGameId('Metadata/Items/Gems/SupportGemMagnifiedEffectTwo'),
  'Magnified Effect Two',
  'nome pelo id do jogo',
);

// --- Mobalytics ---
const mobBuild = (file, opts = {}) => {
  const j = fixture(file);
  return mobalytics.buildFromMobalyticsDoc(mobalytics.findDocument(j, opts.wantedId), {
    id: 'm',
    importedAt: 1,
    sourceUrl: j.source,
  });
};
const huntress = mobBuild('mobalytics-public-act-titles.json');
same(
  huntress.stages.map((s) => s.title),
  ['Level 1-14 (Act 1)', 'Level 15-28 (Act 2)', 'Level 29-58+ (Act 3+)'],
  'Mobalytics: títulos das etapas',
);
same(
  huntress.stages.map((s) => [s.level, s.act]),
  [
    [1, 1],
    [15, 2],
    [29, 3],
  ],
  'Mobalytics: nível e ato pelo título',
);
same(
  huntress.stages.map((s) => s.tree?.nodes.length),
  [14, 28, 60],
  'Mobalytics: pontos da árvore',
);
same(
  [huntress.className, huntress.source.kind],
  ['Ranger', 'mobalytics'],
  'Mobalytics: classe e fonte',
);
const rage = huntress.stages
  .flatMap((s) => s.groups.flatMap((g) => g.gems))
  .find((g) => g.name === 'Rage');
same(
  [rage?.support, rage?.gameId],
  [true, 'Metadata/Items/Gems/SupportGemRage'],
  'Mobalytics: suporte pelo slug (rage-support)',
);
ok(
  huntress.stages[0].notes.startsWith('Nota de exemplo') &&
    huntress.stages[0].notes.includes('• Primeiro ponto'),
  'Mobalytics: notas da etapa',
);

const many = mobBuild('mobalytics-public-many-stages.json');
same(
  [many.stages.length, many.className, many.ascendancy],
  [17, 'Duelist', 'Gladiator'],
  'Mobalytics: 17 etapas (código do PoB do documento fica de lado)',
);
same(
  [many.stages[0].title, many.stages[0].act, many.stages[5].level, many.stages[16].title],
  ['Act 1', 1, 70, 'Acts Twink Spark Leveling Setup'],
  'Mobalytics: títulos com {n} e "lvl 70"',
);

const levels = mobBuild('mobalytics-profile-levels.json', {
  wantedId: '00000000-0000-4000-8000-00000000000c',
});
same(
  levels.stages.map((s) => s.level),
  [1, 15, 31, 52, 59, 59, null, null, null, null],
  'Mobalytics perfil: níveis em português',
);
ok(
  levels.stages.some((s) =>
    s.groups.some((g) => g.gems.some((x) => x.name === 'Herald of Ash' && x.gameId)),
  ),
  'Mobalytics: slug com "-2" (herald-of-ash-2)',
);

const ice = mobBuild('mobalytics-profile-iceshot.json');
const g0 = ice.stages[0].groups[0].gems;
same(
  g0.map((g) => [g.name, g.support]),
  [
    ['Lightning Arrow', false],
    ['Added Cold Damage', true],
    ['Communion', true],
  ],
  'Mobalytics: primeiro grupo de gemas',
);
same(g0[0].gameId, 'Metadata/Items/Gems/SkillGemLightningArrow', 'Mobalytics: id do jogo da gema');
const amulet = ice.stages[0].items.find((i) => i.slot === 'amulet');
same(
  [amulet?.name, amulet?.rarity, amulet?.mods],
  ['Lapis Amulet', 'magic', ['+5 to Intelligence']],
  'Mobalytics: item por espaço',
);
same(
  ice.stages[0].items.find((i) => i.slot === 'weapon')?.name,
  'Thicket Bow',
  'Mobalytics: arma do primeiro conjunto',
);
same(
  [ice.stages.length, ice.ascendancy, ice.stages[0].tree.nodes.length],
  [6, 'Deadeye', 17],
  'Mobalytics perfil: etapas, ascensão e árvore',
);

same(
  mobalytics.findDocument(fixture('mobalytics-profile-iceshot.json'), 'outro-id'),
  null,
  'Mobalytics: documento de outra build não serve',
);
const noVariants = {
  id: 'z',
  data: { name: 'Só PoB', pobCode, buildVariants: { values: {} } },
  content: [],
};
const viaPob = mobalytics.buildFromMobalyticsDoc(noVariants, { id: 'z' });
same(
  [viaPob.name, viaPob.source.kind, viaPob.stages.length],
  ['Só PoB', 'mobalytics', 1],
  'Mobalytics sem etapas usa o código do PoB',
);
same(
  await codeOf(() => mobalytics.buildFromMobalyticsDoc({ data: {} })),
  'invalid',
  'Mobalytics: documento sem build',
);

// --- Maxroll ---
const planner = fixture('maxroll-planner.json');
const grim = maxroll.buildFromMaxrollPlanner(planner, {
  id: 'r',
  sourceUrl: 'https://maxroll.gg/poe/planner/exemplo1',
});
// PoE1 planner (Arakaali's Raise Spider, maxroll.gg/poe/planner/hbkpml0t), trimmed to its first four profiles.
same(grim.stages.length, 8, 'Maxroll: perfis visíveis divididos nas subetapas (o oculto, cópia de trabalho do autor, fica de fora)');
same(
  [grim.stages.map((s) => s.level).every((l) => l === null), grim.stages.map((s) => s.act)],
  [true, [1, 1, null, null, null, null, null, null]],
  'Maxroll: sem nível no PoE1, ato pelo título',
);
same(
  [grim.stages[0].title, grim.stages[4].title, grim.stages[7].title],
  ['Campaign: Early Act 1', 'Early Maps: Early Maps', 'Arakaali Swap: Animate Guardian Arakaali'],
  'Maxroll: títulos',
);
same(
  grim.stages.map((s) => s.tree?.nodes.length),
  [91, 91, 91, 91, 118, 118, 127, 127],
  'Maxroll: pontos da árvore (respec do histórico tira os pontos)',
);
same(
  grim.stages[0].groups[0].gems.map((g) => [g.name, g.support, g.level]),
  [
    ['Rolling Magma', false, 5],
    ['Elemental Proliferation', true, 5],
    ['Arcane Surge', true, 5],
  ],
  'Maxroll: gemas pelo id do PoB (variantId)',
);
same(
  [grim.className, grim.ascendancy, grim.name, grim.source.kind],
  ['Witch', 'Necromancer', 'Build de exemplo (Maxroll)', 'maxroll'],
  'Maxroll: classe e nome',
);
same(
  grim.stages[6].items.map((i) => [i.slot, i.name, i.rarity]),
  [
    ['weapon', "Arakaali's Fang", 'unique'],
    ['helmet', 'Ancient Skull', 'unique'],
    ['offhand', 'Severed in Sleep', 'unique'],
    ['body', "Kaom's Heart", 'unique'],
    ['flask1', 'The Writhing Jar', 'unique'],
    ['amulet', 'Impresence', 'unique'],
  ],
  'Maxroll: só únicos (raros do PoE1 têm rótulos do autor, não nomes)',
);
same(grim.stages[0].items, [], 'Maxroll: etapa só com raros fica sem itens');
same(
  maxroll.buildFromMaxrollPlanner({ data: JSON.stringify({ profiles: [{ name: 'R', class: 'DexInt', passives: { variants: [{ name: 'a', history: [1, 2, 3, { remove: [2] }, 4] }] } }], items: {} }) }).stages[0].tree.nodes,
  [1, 3, 4],
  'Maxroll: respec { remove } tira o ponto da árvore',
);
ok(
  grim.stages[0].notes.startsWith('Nota de exemplo maxroll') && !grim.stages[1].notes,
  'Maxroll: notas do perfil na primeira subetapa',
);
same(
  maxroll.plannerIdFromGuide('<div class="x" data-poe-profile="z7coxn0y"></div>'),
  'z7coxn0y',
  'Maxroll: planner no HTML do guia',
);
same(maxroll.plannerIdFromGuide('<div></div>'), null, 'Maxroll: guia sem planner');
same(
  await codeOf(() => maxroll.buildFromMaxrollPlanner({ data: '{oops' })),
  'invalid',
  'Maxroll: resposta quebrada',
);

// --- poe.ninja ---
const pathfinder = ninja.buildFromNinjaModel(fixture('ninja-character.json'), { id: 'n' });
const st = pathfinder.stages[0];
same(
  [
    pathfinder.className,
    pathfinder.ascendancy,
    pathfinder.stages.length,
    st.groups.length,
    st.tree?.nodes.length,
    st.items.length,
  ],
  ['Ranger', 'Deadeye', 1, 6, 131, 14],
  'poe.ninja: build do personagem',
);
same(
  ninja.modelPath({ account: 'Conta-1', league: 'standard', character: 'Meu Boneco' }),
  '/api/protected/characters/poe1/profile/characters/Conta-1/standard/Meu%20Boneco/model/1',
  'poe.ninja: endereço do modelo',
);
same(
  await codeOf(() => ninja.buildFromNinjaModel({ charModel: {} })),
  'not-found',
  'poe.ninja: personagem sem código do PoB',
);

// --- Update button: only a poe.ninja character changes over time ---
const withSource = (kind, url) => ({ source: { kind, url } });
ok(input.canRefresh(withSource('ninja', 'https://poe.ninja/poe1/profile/Conta-1/standard/character/Boneco')), 'personagem do poe.ninja pode atualizar');
ok(input.canRefresh(withSource('ninja', 'https://poe.ninja/poe1/builds/covens/character/Conta-1/Boneco')), 'personagem pela página de builds do poe.ninja pode atualizar');
ok(!input.canRefresh(withSource('ninja', 'https://poe.ninja/poe1/pob/abc')), 'código do PoB no poe.ninja não muda: sem atualizar');
ok(!input.canRefresh(withSource('pobbin', 'https://pobb.in/abc')), 'pobb.in não atualiza');
ok(!input.canRefresh(withSource('ninja', 'https://evil.com/poe1/profile/C/l/character/x')), 'site de fora não atualiza');
ok(!input.canRefresh(withSource('ninja', '')) && !input.canRefresh(null), 'build sem link não atualiza');
{
  let code = '';
  try {
    errors.fail('wait');
  } catch (err) {
    code = errors.toReply(err).code;
  }
  same(code, 'wait', 'clique antes da espera volta "wait"');
}

// --- whole import with fake sites ---
let seq = 0;
const deps = (over = {}) => ({
  newId: () => `t${++seq}`,
  now: () => 1000,
  fetchText: async () => {
    throw new Error('sem rede no teste');
  },
  fetchJson: async () => {
    throw new Error('sem rede no teste');
  },
  pageFetch: async () => ({ status: 500, body: '' }),
  pageCapture: async () => null,
  ...over,
});
const viaCode = await importBuild(pobCode, deps());
same(
  [viaCode.id, viaCode.importedAt, viaCode.source.kind],
  ['t1', 1000, 'pob'],
  'importar código do PoB',
);
const asked = [];
const viaPobbin = await importBuild(
  'pobb.in/abc',
  deps({ fetchText: async (url, o) => (asked.push([url, o.hosts]), pobCode) }),
);
same(
  [viaPobbin.source, asked],
  [{ kind: 'pobbin', url: 'https://pobb.in/abc' }, [['https://pobb.in/abc/raw', ['pobb.in']]]],
  'importar do pobb.in',
);
const blocked = async () => errors.fail('blocked');
const viaNinjaPaste = await importBuild(
  'https://poe.ninja/poe1/pob/abc',
  deps({
    fetchText: blocked,
    pageFetch: async (site, page, p) =>
      site === 'ninja' && p === '/poe1/pob/raw/abc'
        ? { status: 200, body: pobCode }
        : { status: 404 },
  }),
);
same(viaNinjaPaste.source.kind, 'ninja', 'poe.ninja recusa o pedido comum: busca pela janela');
same(
  await codeOf(() => importBuild('https://pastebin.com/abc', deps({ fetchText: blocked }))),
  'blocked',
  'pastebin bloqueado não tenta a janela',
);
const ninjaModel = JSON.stringify(fixture('ninja-character.json'));
const viaNinja = await importBuild(
  'https://poe.ninja/poe1/profile/Conta-1/runesofaldur/character/Boneco',
  deps({ pageFetch: async () => ({ status: 200, body: ninjaModel }) }),
);
same(
  [viaNinja.name, viaNinja.source.kind],
  ['Boneco', 'ninja'],
  'importar personagem do poe.ninja',
);
same(
  await codeOf(() =>
    importBuild(
      'https://poe.ninja/poe1/profile/C/l/character/x',
      deps({ pageFetch: async () => ({ status: 404, body: '' }) }),
    ),
  ),
  'not-found',
  'personagem que não existe',
);
const viaPlanner = await importBuild(
  'https://maxroll.gg/poe/planner/exemplo1',
  deps({
    fetchJson: async (url, o) =>
      url === 'https://planners.maxroll.gg/profiles/poe/exemplo1' &&
      o.hosts[0] === 'planners.maxroll.gg'
        ? planner
        : null,
  }),
);
same(viaPlanner.stages.length, 8, 'importar planner do Maxroll');
const viaGuide = await importBuild(
  'https://maxroll.gg/poe/build-guides/um-guia',
  deps({
    fetchText: async () => '<i data-poe-profile="exemplo1"></i>',
    fetchJson: async (url) => (url.endsWith('/exemplo1') ? planner : null),
  }),
);
same(
  [viaGuide.stages.length, viaGuide.source.url],
  [8, 'https://maxroll.gg/poe/build-guides/um-guia'],
  'importar guia do Maxroll',
);
same(
  await codeOf(() =>
    importBuild(
      'https://maxroll.gg/poe/build-guides/um-guia',
      deps({ fetchText: async () => '<p>nada</p>' }),
    ),
  ),
  'not-found',
  'guia do Maxroll sem planner',
);

// PoE1 guides: the page's own planner link wins over item boxes of other builds; older planners have only loose boxes.
const embedsOnly = (guide, skillsName = 'Leveling Gems') => ({
  name: 'rótulo do autor',
  data: JSON.stringify({
    embeds: [
      { type: 'skills', name: skillsName, steps: [{ name: 'Level 2', skills: [{ gems: [{ id: 'RollingMagma', level: 1 }] }] }, { name: 'Level 12', skills: [{ gems: [{ id: 'RollingMagma', level: 8 }, { id: 'SupportChanceToPoison', level: 1 }] }] }] },
      { type: 'skills', name: 'Skills 1', steps: [{ name: 'Early', skills: [{ gems: [{ id: 'TornadoShot', level: 20 }] }] }, { name: 'Late', skills: [{ gems: [{ id: 'TornadoShot', level: 21 }] }] }] },
      { type: 'passives', charClass: 'Dex', ascendancy: 'Deadeye', variants: [{ name: 'Leveling', history: [1, 2] }, { name: 'Early', history: [1, 2, 3] }, { name: 'Late', history: [1, 2, 3, 4, { remove: [1] }] }] },
      { type: 'equipment', name: 'Late', items: { Weapon: 1 } },
      { type: 'leveling', overview: { fullGuideLink: guide } },
    ],
    items: { 1: { name: 'Quill Rain', rarity: 'unique' } },
  }),
});
const loose = maxroll.buildFromMaxrollPlanner(embedsOnly(''), { id: 'e' });
same(
  loose.stages.map((s) => [s.title, s.level, s.tree?.nodes.length ?? 0, s.items.length]),
  [
    ['Leveling Gems: Level 2', 2, 2, 0],
    ['Leveling Gems: Level 12', 12, 2, 0],
    ['Skills 1: Early', null, 3, 1],
    ['Skills 1: Late', null, 3, 1],
  ],
  'Maxroll sem perfis: listas de skills viram etapas, árvore pelo nome, conjunto único de itens vale para a lista',
);
same(
  [loose.className, loose.ascendancy, loose.stages[1].groups[0].gems.map((g) => g.name)],
  ['Ranger', 'Deadeye', ['Rolling Magma', 'Chance to Poison']],
  'Maxroll sem perfis: classe pela árvore e gema com maiúscula diferente (ChancetoPoison)',
);
same(
  maxroll.plannerIdsFromGuide('<i data-poe-profile="outro"></i><a href="https://maxroll.gg/poe/planner/meu1">x</a><i data-poe-profile="meu1"></i>'),
  ['meu1', 'outro'],
  'Maxroll: link do próprio planner vem antes das caixas de outras builds',
);
const guideUrl = 'https://maxroll.gg/poe/build-guides/um-guia';
const asked2 = [];
const viaLoose = await importBuild(
  guideUrl,
  deps({
    fetchText: async () => '<meta property="og:title" content="Tornado Shot Deadeye League Starter - POE Maxroll.gg"><i data-poe-profile="outra"></i><i data-poe-profile="esta"></i>',
    fetchJson: async (url) => (asked2.push(url.split('/').pop()), url.endsWith('/outra') ? embedsOnly('https://maxroll.gg/poe/build-guides/outro-guia') : embedsOnly(guideUrl + '/')),
  }),
);
same(
  [viaLoose.name, viaLoose.stages.length, asked2],
  ['Tornado Shot Deadeye League Starter', 4, ['outra', 'esta']],
  'Maxroll: guia escolhe o planner que aponta para ele e usa o título da página',
);
// Public pages carry the build under userGeneratedDocumentBySlug (PAGE_STATE_JS maps each query to state.data).
const pageShape = (f) =>
  f.field === 'userGeneratedDocumentBySlug' ? [[{ game: { documents: { userGeneratedDocumentBySlug: f.document } } }]] : f;
const capture = (file) => async (site, url, o) =>
  site === 'mobalytics' ? o.pick(pageShape(fixture(file))) : null;
const viaMob = await importBuild(
  'https://mobalytics.gg/poe/builds/exemplo-a',
  deps({ pageCapture: capture('mobalytics-public-act-titles.json') }),
);
same(
  [viaMob.stages.length, viaMob.source.url],
  [3, 'https://mobalytics.gg/poe/builds/exemplo-a'],
  'importar build pública do Mobalytics',
);
same(
  await codeOf(() =>
    importBuild(
      'https://mobalytics.gg/poe/builds/exemplo-a',
      deps({ pageCapture: async (site, url, o) => o.pick([{ related: fixture('mobalytics-public-act-titles.json').document }]) }),
    ),
  ),
  'not-found',
  'build pública: outra build da página (relacionadas) não conta',
);
const viaProfile = await importBuild(
  'https://mobalytics.gg/poe/profile/alguem/builds/00000000-0000-4000-8000-00000000000d',
  deps({ pageCapture: capture('mobalytics-profile-iceshot.json') }),
);
same(viaProfile.stages.length, 6, 'importar build de perfil do Mobalytics');
same(
  await codeOf(() =>
    importBuild(
      'https://mobalytics.gg/poe/profile/alguem/builds/00000000-0000-4000-8000-0000000000ff',
      deps({ pageCapture: capture('mobalytics-profile-iceshot.json') }),
    ),
  ),
  'not-found',
  'build de perfil com outro id',
);
same(
  await codeOf(() => importBuild('https://example.com/x', deps())),
  'unsupported',
  'site fora da lista',
);
same(await codeOf(() => importBuild('', deps())), 'empty', 'nada colado');

// --- replies over IPC ---
const r1 = errors.toReply(new errors.FollowError('network', 'sem rede'));
same(r1, { ok: false, code: 'network', error: 'sem rede' }, 'resposta de erro conhecido');
const r2 = errors.toReply(new Error('boom'));
same(
  [r2.ok, r2.code, typeof r2.error],
  [false, 'invalid', 'string'],
  'erro inesperado vira "invalid"',
);
let busy;
try {
  errors.fail('busy');
} catch (err) {
  busy = err;
}
same(busy?.code, 'cancelled', 'importação em andamento usa o código "cancelled"');

// --- saved builds ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gde-follow-'));
try {
  store.initFollowStore(tmp);
  const saved = { ...huntress, id: store.newId() };
  ok(/^[a-z0-9-]+$/.test(saved.id), 'id da build salva');
  ok(store.saveBuild(saved), 'salva a build');
  same(store.loadBuild(saved.id), saved, 'lê a build igual');
  const leveled = store.withStageLevel(saved, saved.stages[1].id, 18);
  same(
    [leveled.stages[1].userLevel, saved.stages[1].userLevel],
    [18, null],
    'nível digitado numa etapa (sem mudar a original)',
  );
  same(store.withStageLevel(saved, 'nao-existe', 10), null, 'etapa que não existe');
  same(
    store.withStageLevel(saved, saved.stages[0].id, 500).stages[0].userLevel,
    null,
    'nível fora de 1-100 vira vazio',
  );
  same(store.loadBuild('../config'), null, 'id com caminho é recusado');
  same(store.loadBuild('nao-existe'), null, 'arquivo que não existe');
  fs.writeFileSync(path.join(tmp, 'quebrada.json'), '{ isso não é json');
  same(store.loadBuild('quebrada'), null, 'arquivo estragado');
  fs.writeFileSync(
    path.join(tmp, 'antiga.json'),
    JSON.stringify({ ...saved, id: 'antiga', format: 99 }),
  );
  same(store.loadBuild('antiga'), null, 'formato desconhecido');
  const edited = {
    ...saved,
    id: 'editada',
    source: { kind: 'hacker', url: 1 },
    stages: [
      {
        ...saved.stages[0],
        level: 'x',
        items: [{ slot: '../x', name: 'a' }],
        tree: { nodes: ['1', 2] },
      },
    ],
  };
  fs.writeFileSync(path.join(tmp, 'editada.json'), JSON.stringify(edited));
  const fixed = store.loadBuild('editada');
  same(
    [fixed.source, fixed.stages[0].level, fixed.stages[0].items, fixed.stages[0].tree.nodes],
    [{ kind: 'pob', url: '' }, null, [], [2]],
    'arquivo editado à mão é limpo',
  );
  ok(!store.saveBuild({ ...saved, id: '../fora' }), 'não salva com id inválido');
  const huge = store.cleanBuild({ ...saved, notes: 'x'.repeat(50000), stages: Array.from({ length: 100 }, () => saved.stages[0]) });
  same([huge.notes.length, huge.stages.length], [8000, 60], 'build enorme é cortada no limite');
  const skippedBack = store.cleanBuild(store.withStageSkip(saved, saved.stages[0].id, true));
  same([skippedBack.stages[0].skipped, store.cleanBuild(saved).stages[0].skipped], [true, false], 'etapa pulada fica guardada');
  for (const f of ['quebrada', 'antiga', 'editada']) store.removeBuild(f);
  for (let i = 0; i < 7; i++) store.saveBuild({ ...saved, id: `b${i}` });
  const left = fs.readdirSync(tmp).filter((f) => f.endsWith('.json'));
  same(left.length, store.BUILDS_KEPT, 'guarda só as últimas builds');
  ok(left.includes('b6.json'), 'a última build salva fica');
  ok(!fs.readdirSync(tmp).some((f) => f.endsWith('.tmp')), 'sem arquivo temporário sobrando');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(
  errorsFound
    ? `${errorsFound} erro(s) em ${checked} conferências`
    : `importar build: ${checked} conferências OK`,
);
process.exit(errorsFound ? 1 : 0);
