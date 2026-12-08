// Checks what the HUD Options hide: Trials/Labyrinth text, trial titles, reward types and the minimap arrows of the tips,
// against the real guide (both languages) and the area tips.
// Usage: npm run test:hud
import fs from 'node:fs';
import path from 'node:path';

const ht = await import('../renderer/src/web/leveling/hud-text.ts');
const root = path.resolve(import.meta.dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};

// Titles that start with the trial lose it, keep the rest, and nothing else changes.
ok(ht.withoutTrial('Faça a Trial of Ascendancy e derrote Fidelitas') === 'Derrote Fidelitas', 'título pt');
ok(ht.withoutTrial('Faça a Trial of Ascendancy, derrote Piety e pegue o Tolman’s Bracelet') === 'Derrote Piety e pegue o Tolman’s Bracelet', 'título pt com vírgula');
ok(ht.withoutTrial('Do the Trial of Ascendancy and head to The Quarry') === 'Head to The Quarry', 'título en');
ok(ht.withoutTrial('Derrote Hillock e siga para Lioneye’s Watch') === 'Derrote Hillock e siga para Lioneye’s Watch', 'título sem trial');

const pt = read('renderer/public/data/guide.json').acts.flatMap((a) => a.steps);
const en = read('renderer/public/data/en/guide.json');
for (const s of pt) {
  for (const title of [s.title, en[s.id]?.title].filter(Boolean)) {
    const out = ht.withoutTrial(title);
    // Every title still says what to do after the trial is taken away, and no title keeps a trial at the start.
    ok(out.length > 5, `${s.id}: título vazio sem a trial (${title})`);
    ok(!/^(Faça a|Do the) Trial/i.test(out), `${s.id}: trial ficou no começo (${out})`);
    if (!ht.isTrialText(title)) ok(out === title, `${s.id}: título mudou sem trial (${title})`);
  }
  for (const o of s.optionals ?? []) {
    const text = typeof o === 'string' ? o : o.text;
    if (/Trial of Ascendancy/.test(text)) ok(ht.isTrialText(text), `${s.id}: opcional de trial não reconhecido`);
  }
}
// Words that only look like "trial" are not hidden.
ok(!ht.isTrialText('Industrial area'), 'industrial não é trial');
ok(ht.isTrialText('O trial costuma ficar ↗ na área.'), 'dica de trial');
ok(ht.isTrialText('Com as 6 provas, o Labirinto (Aspirants’ Plaza) já pode ser feito.'), 'nota do labirinto');

// Reward kinds: the icons the rewards service gives.
ok(ht.hudRewardKind('gem-skill') === 'gems' && ht.hudRewardKind('gem-support') === 'gems', 'gemas');
ok(ht.hudRewardKind('book') === 'passives' && ht.hudRewardKind('passive') === 'passives', 'passivos');
ok(ht.hudRewardKind('potion') === 'items' && ht.hudRewardKind('relic') === 'items', 'itens');

// Every arrow of the tips is split out alone, and the text joins back unchanged.
const tips = read('renderer/public/data/area-tips.json').areas;
let arrows = 0;
for (const [id, list] of Object.entries(tips)) {
  for (const t of list) {
    const parts = ht.hudArrowParts(t);
    ok(parts.map((p) => p.text).join('') === t, `${id}: dica muda ao separar as setas`);
    for (const p of parts) {
      if (p.arrow) arrows++;
      ok(!p.arrow || /^[↑↗→↘↓↙←↖]$/.test(p.text), `${id}: seta estranha ${p.text}`);
      ok(p.arrow || !/[↑↗→↘↓↙←↖]/.test(p.text), `${id}: seta ficou no texto`);
    }
  }
}
ok(arrows > 50, `poucas setas nas dicas (${arrows})`);

console.log(`${checked} verificações, ${errors} erro(s)`);
process.exit(errors ? 1 : 0);
