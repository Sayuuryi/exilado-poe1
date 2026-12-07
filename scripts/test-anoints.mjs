// Checks the anoint finder logic (Tools › Anoints): cost, what the stock pays for, reforging (Exile-UI rule), keyword
// filters and the game search. Synthetic cases always; the real recipes too when Path of Building (PoE1) is installed.
// Usage: npm run test:anoints
import path from 'node:path';
import { registerHooks } from 'node:module';

// The app imports TypeScript files without extension.
registerHooks({
  resolve: (spec, ctx, next) => (/^\.\.?\//.test(spec) && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const lg = await import('../renderer/src/web/anoints/anoint-logic.ts');

let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const stock = (o) => lg.normalizeStock(o);

// Oils: 14, cheapest to rarest, each with its item name.
same(lg.EMOTIONS.length, 14, 'catorze óleos');
same(lg.EMOTIONS[0] + '|' + lg.EMOTIONS[13], 'Clear|Prismatic', 'ordem dos óleos');
ok(lg.EMOTIONS.every((e) => lg.EMOTION_ITEMS[e] === `${e} Oil`), 'nome do item de cada óleo');

// Counts and stock.
same([lg.clampCount(-3), lg.clampCount('12'), lg.clampCount(2.9), lg.clampCount('x'), lg.clampCount(1e9)], [0, 12, 2, 0, lg.MAX_COUNT], 'quantidade válida');
same(Object.keys(stock({ Clear: 2, Junk: 5 })).length, 14, 'estoque com os 14 óleos');
same(lg.stockTotal(stock({ Clear: 2, Violet: 3 })), 5, 'total do estoque');

// Cost: Σ 3^(place).
same(lg.recipeCost(['Clear', 'Clear', 'Clear']), 3, 'custo Clear x3');
same(lg.recipeCost(['Verdant', 'Amber', 'Black']), 27 + 9 + 19683, 'custo Fast Acting Toxins');
ok(lg.recipeCost(['Clear', 'Nope', 'Clear']) === Infinity, 'óleo desconhecido');

// Affordability without reforging: each use spends one.
same(lg.affordable(['Clear', 'Clear', 'Sepia'], stock({ Clear: 2, Sepia: 1 }), false), { ok: true, reforges: 0 }, 'paga exato');
same(lg.affordable(['Clear', 'Clear', 'Clear'], stock({ Clear: 2 }), false).ok, false, 'falta uma');
same(lg.affordable(['Clear', 'Sepia', 'Amber'], stock({ Clear: 9, Sepia: 9 }), false).ok, false, 'sem Amber e sem reforja');

// Reforging: 3 of the previous make 1; one level deeper when the previous is short; never Clear nor the Potent ones.
same(lg.affordable(['Amber', 'Clear', 'Clear'], stock({ Clear: 2, Sepia: 3 }), true), { ok: true, reforges: 1 }, 'reforja 3 Sepia → Amber');
same(lg.affordable(['Amber', 'Clear', 'Clear'], stock({ Clear: 5 }), true), { ok: false, reforges: 0 }, 'Amber não vem de Clear (dois níveis abaixo só para completar o anterior)');
same(lg.affordable(['Verdant', 'Clear', 'Clear'], stock({ Clear: 2, Sepia: 9, Amber: 0 }), true), { ok: true, reforges: 4 }, 'Sepia → Amber três vezes e Amber → Verdant');
same(lg.affordable(['Verdant'], stock({ Sepia: 6, Amber: 1 }), true), { ok: true, reforges: 3 }, 'completa o anterior com o de dois níveis abaixo');
same(lg.affordable(['Verdant'], stock({ Sepia: 5, Amber: 1 }), true).ok, false, 'não completa sem 3 do nível abaixo');
same(lg.affordable(['Clear'], stock({}), true).ok, false, 'Clear não se reforja');
same(lg.affordable(['Opalescent'], stock({ Black: 3 }), true), { ok: true, reforges: 1 }, 'Opalescent se reforja (PoE1)');
same(lg.affordable(['Prismatic'], stock({ Golden: 9 }), true).ok, false, 'Prismatic não se reforja (limite do Exile-UI no PoE1)');
same(lg.affordable(['Black'], stock({ Crimson: 3 }), true), { ok: true, reforges: 1 }, 'Black se reforja');
same(lg.affordable(['Amber', 'Amber'], stock({ Sepia: 6 }), true), { ok: true, reforges: 2 }, 'reforja de novo para o segundo uso');
same(lg.affordable(['Amber', 'Sepia'], stock({ Sepia: 3 }), true).ok, false, 'a reforja gasta o que o resto da receita usaria');

// Sorting: cost, then name.
const recipes = [
  { id: 1, name: 'Beta', stats: ['10% increased Fire Damage'], recipe: ['Sepia', 'Clear', 'Clear'] },
  { id: 2, name: 'Alpha', stats: ['10% increased Cold Damage'], recipe: ['Clear', 'Sepia', 'Clear'] },
  { id: 3, name: 'Gamma', stats: ['Minions have 10% increased Attack Speed'], recipe: ['Clear', 'Clear', 'Clear'] },
  { id: 4, name: 'Delta', stats: ['Minion Life is increased'], recipe: ['Golden', 'Golden', 'Golden'] },
];
const st = stock({ Clear: 3, Sepia: 1 });
same(lg.affordableAnoints(recipes, st, false, false).map((r) => r.anoint.name), ['Gamma', 'Alpha', 'Beta'], 'ordem crescente');
same(lg.affordableAnoints(recipes, st, false, true).map((r) => r.anoint.name), ['Alpha', 'Beta', 'Gamma'], 'ordem decrescente, empate por nome');

// Keywords.
same(lg.statWords('Damage Penetrates 15% Cold Resistance.'), ['Damage', 'Penetrates', 'Cold', 'Resistance'], 'palavras com maiúscula');
const dict = lg.buildDictionary(recipes);
ok(dict.has('Minion') && !dict.has('Minions'), '"Minions" vai para "Minion"');
same(lg.keywordOf('Minions', dict), 'Minion', 'chave de uma palavra dobrada');
same(dict.get('Damage'), 2, 'contagem no dicionário');
const f = (must = [], any = [], exclude = []) => ({ must, any, exclude });
ok(lg.matchesKeywords(recipes[2].stats, f(['Minion'])), 'obrigatória encontrada (Minion em Minions)');
ok(!lg.matchesKeywords(recipes[0].stats, f(['Cold'])), 'obrigatória ausente');
ok(lg.matchesKeywords(recipes[0].stats, f([], ['Cold', 'Fire'])), 'qualquer uma');
ok(!lg.matchesKeywords(recipes[0].stats, f([], [], ['Fire'])), 'excluída');
ok(lg.matchesKeywords(recipes[0].stats, f([], [], ['fire'])), 'palavras-chave diferenciam maiúsculas, como no Exile-UI');
ok(lg.matchesText('Fast Acting Toxins', ['Damaging Ailments'], 'acting toxins'), 'busca por nome');
ok(lg.matchesText('Coração', [], 'coracao'), 'busca sem acento');
ok(!lg.matchesText('Alpha', ['Cold'], 'fire'), 'busca sem resultado');
const chips = lg.keywordChips(recipes.map((r) => r.stats), dict, lg.EMPTY_FILTER);
ok(chips.length === 0, 'palavras raras escondidas sem escolha: ' + JSON.stringify(chips));
const chips2 = lg.keywordChips(recipes.map((r) => r.stats), dict, f(['Minion']));
ok(chips2.some((c) => c.word === 'Attack Speed') || chips2.some((c) => c.word === 'Attack'), 'chips depois de escolher');
ok(!chips2.some((c) => c.word === 'Minion'), 'escolhida não volta como chip');
const chips3 = lg.keywordChips([['20% increased Critical Hit Chance', 'Critical Damage Bonus']], new Map([['Critical', 5], ['Hit', 5], ['Damage', 5]]), f(['Critical']));
ok(chips3.some((c) => c.word === 'Critical Hit') && chips3.some((c) => c.word === 'Critical Damage'), 'grupos de duas palavras: ' + JSON.stringify(chips3));

// Game search.
same(lg.anointSearch('Fast Acting Toxins'), '^(Fast.Acting.Toxins)$', 'busca no jogo');
same(lg.anointSearch('Morgana, the Storm Seer'), '^(Morgana,.the.Storm.Seer)$', 'vírgula');
same(lg.anointSearch('A+B (x)'), '^(A\\+B.\\(x\\))$', 'caracteres de regex escapados');
same(lg.anointSearch('   '), '', 'nome vazio');
same(lg.anointSearch('x'.repeat(300)), '', 'longa demais para o jogo');

// Real recipes from the player's PoB1 (skipped when it is not installed).
const { createRequire } = await import('node:module');
const pob = createRequire(import.meta.url)('../main/src/pob/pob2-data.cjs');
const an = pob.anointRecipes('');
if (an.ok) {
  const real = an.data.recipes;
  ok(real.length > 400, `receitas reais: ${real.length}`);
  ok(real.every((r) => r.recipe.every((e) => lg.emotionIndex(e) >= 0)), 'todo óleo das receitas é conhecido');
  ok(real.every((r) => lg.anointSearch(r.name)), 'toda unção cabe na busca do jogo');
  const all = stock(Object.fromEntries(lg.EMOTIONS.map((e) => [e, 3])));
  same(lg.affordableAnoints(real, all, false, false).length, real.length, '3 de cada pagam todas');
  same(lg.affordableAnoints(real, stock({}), true, false).length, 0, 'sem estoque nada');
  const lots = stock({ Clear: 500 });
  const viaReforge = lg.affordableAnoints(real, lots, true, false);
  ok(viaReforge.length > 0 && viaReforge.every((r) => r.anoint.recipe.every((e) => ['Clear', 'Sepia', 'Amber'].includes(e))), 'só Clear chega no máximo a Amber (dois níveis)');
  const asc = lg.affordableAnoints(real, all, false, false);
  ok(asc.every((r, i) => !i || asc[i - 1].cost <= r.cost), 'crescente de verdade');
  const realDict = lg.buildDictionary(real);
  ok(realDict.size > 100 && realDict.has('Damage'), `dicionário real: ${realDict.size}`);
  const chipsReal = lg.keywordChips(asc.map((r) => r.anoint.stats), realDict, lg.EMPTY_FILTER);
  ok(chipsReal.length > 20 && chipsReal[0].count >= chipsReal[chipsReal.length - 1].count, 'chips reais ordenados');
  console.log(`PoB1 ${an.data.version}: ${real.length} receitas, ${realDict.size} palavras-chave`);
} else console.log('PoB (PoE1) não instalado: só os casos sintéticos.');

console.log(`${checked} verificações, ${errors} erro(s)`);
process.exit(errors ? 1 : 0);
