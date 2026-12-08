interface CraftBase {
  name: string;
  pt: string;
  img: string;
  props: string[];
  ptProps: string[];
  req: string;
  lvl: number;
  implicit: string[];
  ptImplicit: string[];
}

export interface CraftRow {
  id: string;
  fam: string;
  /** 1 = prefix, 2 = suffix. */
  gen: 1 | 2;
  lvl: number;
  // 0 = only through essence/desecration.
  w: number;
  tags: string[];
  en: string;
  pt: string;
  name?: { en: string; pt: string };
  lord?: string;
  essence?: { en: string; pt: string };
  /** Essences: tier, Whispering = 1 ... Deafening = 7, special essences (Horror, Hysteria...) = 8. */
  rank?: number;
  perfect?: boolean;
  alloy?: boolean;
  removes?: boolean;
  req?: number;
  items?: string[];
}

export interface CraftClassData {
  slug: string;
  group: string;
  kind: string;
  attr: string;
  code: string;
  title: { en: string; pt: string };
  bases: CraftBase[];
  mods: CraftRow[];
  essences: CraftRow[];
  /** Crafting bench (master) modifiers. */
  bench?: CraftRow[];
  desecrated: CraftRow[];
  alloys: CraftRow[];
  sockets: CraftSocket[];
  sources: CraftSource[];
}

export interface CraftSocket {
  name: { en: string; pt: string };
  fam: string;
  en: string;
  pt: string;
}

interface CraftSource {
  id: string;
  title: { en: string; pt: string };
  rows: CraftRow[];
}

export interface CraftIndex {
  source: string;
  generated: string;
  classes: { slug: string; group: string; kind: string; attr: string; title: { en: string; pt: string }; bases: number }[];
}

export type Rarity = 'normal' | 'magic' | 'rare';

export interface CraftMod {
  uid: number;
  row: CraftRow;
  // In the order of the "(a—b)" ranges of the text.
  vals: number[];
  src: 'explicit' | 'essence' | 'desecrated' | 'crafted';
  fractured: boolean;
  // Takes the slot; `row.gen` tells the side.
  unrevealed?: boolean;
  altered?: boolean;
  minLvl?: number;
  lord?: string;
}

export interface CraftItem {
  slug: string;
  base: CraftBase;
  ilvl: number;
  rarity: Rarity;
  mods: CraftMod[];
  corrupted?: boolean;
  sockets: number;
  socketed: CraftSocket[];
}

/** Material actions. */
export type Action = 'transmute' | 'augment' | 'alter' | 'regal' | 'alchemy' | 'chaos' | 'exalt' | 'annul' | 'divine' | 'scour' | 'fracture' | 'essence' | 'bench' | 'unbench' | 'desecrate' | 'flux' | 'socket';

export interface Material {
  id: string;
  action: Action;
  name: string;
  minLvl: number;
  tier: 'lesser' | 'normal' | 'greater' | 'perfect' | 'corrupted' | 'alloy';
  /** Essences: the guaranteed modifier row; bench: the crafted modifier. */
  row?: CraftRow;
  /** Essences: tier (1 Whispering ... 7 Deafening, 8 special). */
  rank?: number;
  /** Whispering to Wailing essences: the other modifiers only roll up to this level. */
  capLvl?: number;
  /** Bones: maximum item level (Gnawed). */
  maxIlvl?: number;
  altered?: boolean;
  flux?: { from: string[]; to: string };
  socket?: CraftSocket;
}

export interface Omen {
  id: string;
  name: string;
  effect: 'sinistral' | 'dextral' | 'whittling' | 'greater' | 'light' | 'homogenising' | 'putrefaction' | 'echoes' | 'kurgal' | 'amanamu' | 'ulaman';
  // 'reveal' = when revealing desecrated.
  actions: (Action | 'reveal')[];
}

export type ApplyResult =
  | { ok: true; item: CraftItem; added: CraftMod[]; removed: CraftMod[]; rerolled: boolean }
  | { ok: false; key: string; params?: Record<string, string | number> };
