/**
 * Writes the PoE1 campaign files the app reads, from dataParser/poe1-campaign.mjs:
 *   renderer/public/data/guide.json            steps in Portuguese (base text)
 *   renderer/public/data/en/guide.json         English title and notes by step id
 *   renderer/public/data/campaign-bonuses.json permanent bonuses in Portuguese
 *   renderer/public/data/en/campaign-bonuses.json English of each bonus, same order
 * Refuses to write when a step or bonus points to an area that is not in areas.json.
 *
 * Usage: node dataParser/build-poe1-campaign.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { ACTS, BONUSES } from './poe1-campaign.mjs';

const dataDir = path.resolve('renderer/public/data');
const areas = new Set(JSON.parse(fs.readFileSync(path.join(dataDir, 'areas.json'), 'utf8')).areas.map((a) => a.id));
const problems = [];
const checkArea = (id, where) => {
  if (id && !areas.has(id)) problems.push(`${where}: área desconhecida "${id}"`);
};

const pair = (v, where) => {
  if (!Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]) problems.push(`${where}: texto precisa de [pt, en]`);
  return Array.isArray(v) ? v : ['', ''];
};

const guide = { meta: { name: 'Guia do Exilado — Campanha PoE1', version: '1.0.0', license: 'MIT', authors: ['Guia do Exilado'], note: 'Guia escrito para este projeto. Áreas do Exile-UI (MIT); livros de habilidade e pontos de respec conferidos no poedb.tw.' }, acts: [] };
const guideEn = {};
const ids = new Set();
for (const [actNo, steps] of Object.entries(ACTS)) {
  const act = { act: Number(actNo), steps: [] };
  for (const [id, area, kind, target, title, extra = {}] of steps) {
    if (ids.has(id)) problems.push(`${id}: id repetido`);
    ids.add(id);
    checkArea(area, id);
    checkArea(target, `${id} (destino)`);
    const [pt, en] = pair(title, id);
    const step = { id, area, kind, title: pt };
    if (target) step.target = target;
    const notes = (extra.notes ?? []).map((n, i) => pair(n, `${id} nota ${i + 1}`));
    if (notes.length) step.notes = notes.map((n) => n[0]);
    if (extra.opt?.length) {
      step.optionals = extra.opt.map((o) => {
        checkArea(o.area, `${id} opcional`);
        const out = { text: o.pt, en: o.en };
        if (o.items) out.items = o.items;
        if (o.reward) out.reward = o.reward;
        if (o.area) out.area = o.area;
        return out;
      });
    }
    if (extra.rewards?.length) step.rewards = extra.rewards;
    act.steps.push(step);
    guideEn[id] = notes.length ? { title: en, notes: notes.map((n) => n[1]) } : { title: en };
  }
  guide.acts.push(act);
}

const bonuses = [];
const bonusesEn = [];
BONUSES.forEach((b, i) => {
  const where = `bônus ${i + 1} (ato ${b.act})`;
  checkArea(b.area, where);
  const [titlePt, titleEn] = pair(b.title, where);
  const [howPt, howEn] = pair(b.how, where);
  const pt = { act: b.act, cat: b.cat, title: titlePt, where: b.where, area: b.area ?? null, how: howPt };
  const en = { title: titleEn, how: howEn };
  if (b.value !== undefined) pt.value = b.value;
  if (b.options) {
    pt.options = b.options.map((o) => pair(o, where)[0]);
    en.options = b.options.map((o) => o[1]);
  }
  if (b.atEnd) pt.atEnd = true;
  bonuses.push(pt);
  bonusesEn.push(en);
});

if (problems.length) {
  console.error('Nada foi gravado:\n- ' + problems.join('\n- '));
  process.exit(1);
}
const write = (rel, data, pretty = false) => fs.writeFileSync(path.join(dataDir, rel), JSON.stringify(data, null, pretty ? 1 : 0) + '\n');
write('guide.json', guide);
write('en/guide.json', guideEn);
write('campaign-bonuses.json', { _source: 'Bônus permanentes da campanha do PoE1, escritos para este projeto e conferidos no poedb.tw (Quest).', bonuses });
write('en/campaign-bonuses.json', bonusesEn);
const steps = guide.acts.reduce((n, a) => n + a.steps.length, 0);
console.log(`campanha PoE1: ${guide.acts.length} atos, ${steps} passos, ${bonuses.length} bônus`);
