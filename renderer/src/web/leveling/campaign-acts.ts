// Campaign act numbers shared by the guide, the timer and the act bar.

/** Story acts of Path of Exile 1 (1 to 10). An act with no steps in the guide is not shown. */
export const CAMPAIGN_ACTS = 10;

/** Act number of the epilogue town (Karui Shores) in the area data, after the campaign. */
export const ENDGAME_ACT = 11;

/** Roman numerals for the act bar. */
export const ACT_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** First area of the campaign (The Twilight Strand): entering it starts the timer of a new run. */
export const FIRST_AREA = '1_1_1';

/**
 * Act of a PoE1 area id that is not in the area data. The game numbers acts 1 to 5 under part 1 ("1_3_5" = act 3) and
 * acts 6 to 10, plus the epilogue (11), under part 2 ("2_8_2" = act 8). Anything else (hideouts, maps) is null.
 */
export function actFromAreaId(areaId: string): number | null {
  const m = /^([12])_(\d{1,2})_/.exec(areaId);
  if (!m) return null;
  const act = Number(m[2]);
  if (m[1] === '1') return act >= 1 && act <= 5 ? act : null;
  return act >= 6 && act <= ENDGAME_ACT ? act : null;
}

// Campaign labyrinths (normal, cruel, merciless) and their entrance count; the Eternal one ("EndGame_...") is endgame.
const CAMPAIGN_LAB_RE = /^([123]_Labyrinth|Labyrinth_Airlock)/i;

/** Area of the campaign (acts 1-10 and their labyrinths); maps, Synthesis, Maven and the rest are endgame. */
export function isCampaignArea(areaId: string, act: number | null): boolean {
  if (CAMPAIGN_LAB_RE.test(areaId)) return true;
  return act !== null && act < ENDGAME_ACT;
}
