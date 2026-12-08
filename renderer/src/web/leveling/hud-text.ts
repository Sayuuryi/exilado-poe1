/** Text helpers shared by the two act tracker looks (panel and horizontal bar). */

/** Verb at the start of a step title, the name to highlight and the rest, in each interface language. */
const TITLE_PT = /^(Derrote|Abra o portão e derrote|Complete os rituais e derrote|Atravesse|Viaje para|Navegue para|Siga para|Entre n[oa]s?|Suba até|Conclua)\s+(.+?)(\s+(?:e |em |até ).*)?$/;
const TITLE_EN = /^(Defeat|Open the gate and defeat|Complete the rituals and defeat|Cross to|Cross|Travel to|Sail to|Head to|Enter the|Climb to|Complete)\s+(.+?)(\s+(?:and |to |in (?!the )).*)?$/;

/** Highlights the boss/target name ("Defeat X", "Cross X"...) in orange, like Exile-UI. */
export function hudTitleParts(title: string): { pre: string; hl: string; post: string } {
  const m = TITLE_PT.exec(title) ?? TITLE_EN.exec(title);
  return m ? { pre: m[1] + ' ', hl: m[2], post: m[3] ?? '' } : { pre: title, hl: '', post: '' };
}

export function hudKindIcon(kind: string | undefined): string {
  return kind === 'boss' ? 'skull' : kind === 'travel' ? 'route' : kind === 'optional' ? 'plus' : 'diamond';
}

/** Which HUD option shows a reward item (by its icon, see RewardsService): gems, passive points or other items. */
export function hudRewardKind(icon: string): 'gems' | 'passives' | 'items' {
  return icon === 'gem-skill' || icon === 'gem-support' ? 'gems' : icon === 'book' || icon === 'passive' ? 'passives' : 'items';
}

/** Text about the Trials of Ascendancy or the Labyrinth (hidden when the player turns them off in the HUD Options). */
export function isTrialText(text: string): boolean {
  return /\btrials?\b|labirinto|labyrinth|aspirant/i.test(text);
}

const TRIAL_LEAD = /^(?:Faça a Trial of Ascendancy|Do the Trial of Ascendancy)(?:, | e | and )/i;

/** "Faça a Trial of Ascendancy e derrote Fidelitas" → "Derrote Fidelitas" (titles that only start with the trial). */
export function withoutTrial(title: string): string {
  if (!TRIAL_LEAD.test(title)) return title;
  const rest = title.replace(TRIAL_LEAD, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** Splits a tip into text and minimap arrows (↑ ↗ → …), so the arrows can be drawn bigger and in colour. */
export function hudArrowParts(tip: string): { text: string; arrow: boolean }[] {
  return tip
    .split(/([\u2190-\u2199])/)
    .filter(Boolean)
    .map((text) => ({ text, arrow: /^[\u2190-\u2199]$/.test(text) }));
}
