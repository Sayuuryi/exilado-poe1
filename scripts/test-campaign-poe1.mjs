// PoE1 campaign data: every step and bonus points to a real area of its act, the English matches the Portuguese,
// the permanent bonus totals match the game (poedb.tw) and the act of an area id is read right.
// Run: npm run test:campaign
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = (rel) => JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data', rel), 'utf8'));
const { CAMPAIGN_ACTS, ENDGAME_ACT, FIRST_AREA, ACT_ROMAN, actFromAreaId } = await import('../renderer/src/web/leveling/campaign-acts.ts');

let checked = 0;
let errors = 0;
const { withoutTrial, isTrialText } = await import('../renderer/src/web/leveling/hud-text.ts');
const test = (name, fn) => {
  checked++;
  try {
    fn();
  } catch (err) {
    errors++;
    console.error(`FALHOU: ${name}\n  ${err.message}`);
  }
};

const areas = data('areas.json').areas;
const areaById = new Map(areas.map((a) => [a.id, a]));
const guide = data('guide.json');
const guideEn = data('en/guide.json');
const bonuses = data('campaign-bonuses.json').bonuses;
const bonusesEn = data('en/campaign-bonuses.json');
const steps = guide.acts.flatMap((a) => a.steps.map((s) => ({ ...s, act: a.act })));

test('ten story acts, the epilogue after them and the run starting on The Twilight Strand', () => {
  assert.equal(CAMPAIGN_ACTS, 10);
  assert.equal(ENDGAME_ACT, 11);
  assert.equal(ACT_ROMAN.length, CAMPAIGN_ACTS);
  assert.deepEqual(guide.acts.map((a) => a.act), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(areaById.get(FIRST_AREA)?.name, 'Twilight Strand');
  assert.equal(steps[0].area, FIRST_AREA);
  assert.equal(areas.find((a) => a.act === ENDGAME_ACT)?.id, '2_11_endgame_town');
});

// The 12 Trials of Ascendancy (Exile-UI leveling guide): 6 for the normal Labyrinth, 3 cruel, 3 merciless.
// A trial off the route (The Catacombs, The Ossuary) is named in the title of the step where its door is.
test('every Trial of Ascendancy is on the route, never only an optional detour', () => {
  const trials = ['1_1_7_1', '1_2_5_1', '1_2_6_2', '1_3_3_1', '1_3_6', '1_3_15', '2_6_7_1', '2_7_4', '2_7_5_2', '2_8_5', '2_9_7', '2_10_9'];
  for (const area of trials) {
    const name = areaById.get(area).name;
    const s = steps.find((x) => /Trial of Ascendancy/.test([x.title, ...(x.notes ?? [])].join(' ')) && (x.area === area || x.title.includes(`(${name})`)));
    assert.ok(s, `falta o passo da trial em ${area} (${name})`);
  }
});

test('with Trials hidden in the HUD, no step title still mentions a trial', () => {
  for (const st of [...steps, ...steps.map((x) => ({ ...x, title: guideEn[x.id].title }))]) {
    const shown = withoutTrial(st.title);
    assert.ok(!isTrialText(shown), `${st.id}: "${shown}"`);
  }
});

test('the act of an area id', () => {
  assert.equal(actFromAreaId('1_1_1'), 1);
  assert.equal(actFromAreaId('1_3_18_2'), 3);
  assert.equal(actFromAreaId('1_5_town'), 5);
  assert.equal(actFromAreaId('2_6_town'), 6);
  assert.equal(actFromAreaId('2_8_7_1_'), 8);
  assert.equal(actFromAreaId('2_10_6'), 10);
  assert.equal(actFromAreaId('2_11_endgame_town'), 11);
  assert.equal(actFromAreaId('1_6_1'), null);
  assert.equal(actFromAreaId('2_5_1'), null);
  assert.equal(actFromAreaId('HideoutFelled'), null);
  assert.equal(actFromAreaId('MapWorldsStrand'), null);
  assert.equal(actFromAreaId('g1_1'), null);
  // The area data agrees with the id for every campaign area.
  for (const a of areas) if (a.id !== 'labyrinth_airlock') assert.equal(actFromAreaId(a.id), a.act, a.id);
});

test('every step: known area of its own act, known target, unique id, English text', () => {
  const ids = new Set();
  for (const s of steps) {
    assert.ok(!ids.has(s.id), `id repetido ${s.id}`);
    ids.add(s.id);
    const a = areaById.get(s.area);
    assert.ok(a, `${s.id}: área ${s.area}`);
    // A step may happen in an earlier act's town (act 2 sends the player back to Bestel in act 1).
    assert.ok(a.act === s.act || (a.town && a.act < s.act), `${s.id}: ${s.area} é do ato ${a.act}`);
    if (s.target) assert.ok(areaById.has(s.target), `${s.id}: destino ${s.target}`);
    assert.ok(['boss', 'quest', 'travel', 'optional', 'town'].includes(s.kind), `${s.id}: tipo ${s.kind}`);
    assert.ok(guideEn[s.id]?.title, `${s.id}: sem inglês`);
    assert.equal((guideEn[s.id].notes ?? []).length, (s.notes ?? []).length, `${s.id}: notas em inglês`);
    for (const o of s.optionals ?? []) {
      assert.ok(o.text && o.en, `${s.id}: opcional sem texto`);
      if (o.area) assert.ok(areaById.has(o.area), `${s.id}: opcional ${o.area}`);
    }
  }
});

test('each step leads to the area of the next one (or a step of the same area follows)', () => {
  for (let i = 0; i + 1 < steps.length; i++) {
    const s = steps[i];
    const next = steps[i + 1];
    assert.ok(s.target === next.area || s.area === next.area, `${s.id} vai para ${s.target}, mas ${next.id} está em ${next.area}`);
  }
});

test('bonus totals match the game: 23 passive points from quests (+1 for the bandits), 12 respec, -60% resistances', () => {
  const sum = (cat) => bonuses.filter((b) => b.cat === cat).reduce((n, b) => n + (b.value ?? 0), 0);
  assert.equal(sum('passive'), 23);
  assert.equal(sum('respec'), 12);
  assert.equal(sum('resist'), -60);
  assert.ok(bonuses.some((b) => b.cat === 'choice' && /bandid/i.test(b.title) && b.options?.some((o) => /\+1 ponto passivo/.test(o))));
  assert.equal(bonuses.filter((b) => /Labirinto/i.test(b.title)).length, 3);
});

test('each bonus: area of its act shown by a step, English in the same order', () => {
  assert.equal(bonuses.length, bonusesEn.length);
  bonuses.forEach((b, i) => {
    assert.ok(bonusesEn[i].title && bonusesEn[i].how, `bônus ${i}: inglês`);
    assert.equal((bonusesEn[i].options ?? []).length, (b.options ?? []).length, `bônus ${i}: opções em inglês`);
    const actSteps = steps.filter((s) => s.act === b.act);
    if (b.atEnd) return;
    const shown = actSteps.some((s) => s.area === b.area || s.target === b.area || s.optionals?.some((o) => o.area === b.area));
    assert.ok(shown, `bônus ${i} (${b.title}, ato ${b.act}): nenhum passo mostra ${b.area}`);
  });
});

test('the HUD treats every step area as campaign, and maps/hideouts as not (main/src/host-files/log-session.cjs)', () => {
  const Module = createRequire(import.meta.url)('node:module');
  const load = Module._load;
  Module._load = function (req, ...rest) {
    if (req === 'electron') return { ipcMain: { handle() {}, on() {} }, dialog: {}, app: { getPath: () => '.' } };
    return load.call(this, req, ...rest);
  };
  const { isCampaignArea } = createRequire(import.meta.url)('../main/src/host-files/log-session.cjs');
  Module._load = load;
  for (const s of steps) if (s.area) assert.ok(isCampaignArea(s.area), `passo fora da campanha para o HUD: ${s.area}`);
  for (const id of ['MapWorldsAcademy', 'MapAtlasAlleyways', 'HideoutCoral', '1_SideArea5_6', 'Labyrinth_Airlock']) assert.ok(!isCampaignArea(id), id);
});

if (errors) {
  console.error(`${errors} de ${checked} testes falharam.`);
  process.exit(1);
}
console.log(`campanha PoE1: ${checked} testes OK (${steps.length} passos, ${bonuses.length} bônus)`);
