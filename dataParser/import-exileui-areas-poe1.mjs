/**
 * PoE1 campaign areas from Exile-UI (MIT, (c) 2022 Lailloken), in the Guia do Exilado format
 * (renderer/public/data/areas.json). The source data derives from Path of Building and poedb (see NOTICE.md).
 *
 * Usage: node dataParser/import-exileui-areas-poe1.mjs "<Exile-UI folder>"
 */
import fs from 'node:fs';
import path from 'node:path';

const src = process.argv[2];
if (!src) {
  console.error('Informe a pasta do Exile-UI.');
  process.exit(1);
}
const lists = JSON.parse(fs.readFileSync(path.join(src, 'data/english/[leveltracker] areas.json'), 'utf8'));

/** The source has one list per act: acts 1 to 10 and the epilogue town (act 11, after the campaign). */
const ENDGAME_ACT = 11;
if (lists.length !== ENDGAME_ACT) throw new Error(`Esperava ${ENDGAME_ACT} listas de áreas, vieram ${lists.length}.`);

const areas = [];
const seen = new Set();
lists.forEach((list, i) => {
  const act = i + 1;
  for (const a of list) {
    const id = String(a.id).toLowerCase();
    // The Labyrinth entrance (Aspirants' Plaza) is listed in every act that opens a Labyrinth: kept once, in act 3.
    if (seen.has(id)) continue;
    seen.add(id);
    const area = { id, act, name: a.name };
    if (/town/.test(id)) area.town = true;
    if (Number.isFinite(a.lvl)) {
      area.levelMin = a.lvl;
      area.levelMax = a.lvl;
    }
    areas.push(area);
  }
});

const out = {
  _source: 'Derivado do Exile-UI (MIT, (c) 2022 Lailloken) — dados originais de Path of Building e poedb. Path of Exile 1.',
  areas,
};
const file = path.resolve('renderer/public/data/areas.json');
fs.writeFileSync(file, JSON.stringify(out) + '\n');
console.log(`áreas do PoE1: ${areas.length} em ${ENDGAME_ACT} atos -> ${path.relative(process.cwd(), file)}`);
