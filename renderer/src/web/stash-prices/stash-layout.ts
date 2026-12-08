// Slots are in a 1440p reference scaled by the game window's inside height (rounding down); no x/y continues the row; a tab in a stash folder sits 47 reference px lower.

// 1440p units; x/y null = continue the row.
interface StashSlotDef {
  x: number | null;
  y: number | null;
  w: number;
  h: number;
  name: string;
  ninjaId: string;
  /** Row step in reference pixels when this slot continues the row (PoE1 "prime" resonators: 120); default one box. */
  step?: number;
}

interface StashButtonDef {
  x: number | null;
  y: number | null;
  tab: string;
  /** Height = round(client height * size[0] / size[1]); default h/20. */
  size?: [number, number];
  /** Width = height times this; default square. */
  wide?: number;
}

export interface StashTabDef {
  // floor(client height / box)
  box: number;
  /** Gap between boxes = round(client height * gap[0] / gap[1]); [n, 0] = n pixels at any height. */
  gap: [number, number];
  types: string[];
  buttons: StashButtonDef[];
  slots: StashSlotDef[];
}

export interface StashTabsData {
  ref: number;
  folder: number;
  tabs: Record<string, StashTabDef>;
}

// Physical pixels from the window's inside top left corner.
export interface PlacedSlot {
  name: string;
  ninjaId: string;
  x: number;
  y: number;
  /** The game box (one stash cell). */
  size: number;
  /** Width and height of the price tag area: the box, or larger for PoE1 resonators. */
  w: number;
  h: number;
}

export interface PlacedButton {
  tab: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutOptions {
  // The game moves a tab inside a stash folder down.
  inFolder?: boolean;
  // Physical pixels.
  offsetX?: number;
  offsetY?: number;
}

const REF = 1440;
const FOLDER = 47;

// AHK `h // n`
function boxSize(clientH: number, tab: Pick<StashTabDef, 'box'>): number {
  return Math.floor(clientH / tab.box);
}

// AHK `Round(h * a / b)`
export function gapSize(clientH: number, tab: Pick<StashTabDef, 'gap'>): number {
  const [a, b] = tab.gap;
  return b ? Math.round((clientH * a) / b) : a;
}

// The ratio is formatted to 10 decimals before multiplying, matching the reference rounding.
function scaleX(x: number, clientH: number, ref = REF): number {
  return Math.floor(Number((x / ref).toFixed(10)) * clientH);
}

// The caller already added the folder offset.
function scaleY(y: number, clientH: number, ref = REF): number {
  return Math.floor((y / ref) * clientH);
}

interface Cursor {
  x: number;
  y: number;
}

function step(def: { x: number | null; y: number | null }, prev: Cursor, clientH: number, advance: number, folder: number): Cursor {
  // Exile-UI keeps the unrounded cursor (h/12 steps); the screen position is rounded down when placed.
  const x = def.x ? scaleX(def.x, clientH) : prev.x + advance;
  const y = def.y ? scaleY(def.y + folder, clientH) : prev.y;
  return { x, y };
}

// When the same name shows up twice, the last one wins.
export function layoutTab(tab: StashTabDef, clientH: number, opts: LayoutOptions = {}): { slots: PlacedSlot[]; buttons: PlacedButton[] } {
  const h = Math.max(1, Math.round(clientH));
  const box = boxSize(h, tab);
  const gap = gapSize(h, tab);
  const folder = opts.inFolder ? FOLDER : 0;
  const ox = Math.round(opts.offsetX ?? 0);
  const oy = Math.round(opts.offsetY ?? 0);
  // Exile-UI walks the buttons and the items in one list: the cursor is shared.
  let cur: Cursor = { x: 0, y: 0 };
  const buttons: PlacedButton[] = [];
  for (const b of tab.buttons ?? []) {
    cur = step(b, cur, h, box + gap, folder);
    const [n, d] = b.size ?? [1, 20];
    const bh = Math.round((h * n) / d);
    buttons.push({ tab: b.tab, x: Math.floor(cur.x) + ox, y: cur.y + oy, w: Math.round(bh * (b.wide ?? 1)), h: bh });
  }
  const big = (ref: number) => (ref > REF / tab.box + 1 ? (h * ref) / REF : box);
  const byName = new Map<string, PlacedSlot>();
  for (const s of tab.slots ?? []) {
    cur = step(s, cur, h, (s.step ? (h * s.step) / REF : box) + gap, folder);
    byName.delete(s.name);
    byName.set(s.name, { name: s.name, ninjaId: s.ninjaId, x: Math.floor(cur.x) + ox, y: cur.y + oy, size: box, w: Math.round(big(s.w)), h: Math.round(big(s.h)) });
  }
  return { slots: [...byName.values()], buttons };
}

export type CoreCurrency = 'exalted' | 'chaos';

function inCore(div: number, rates: Record<string, number>, core: CoreCurrency): number | null {
  const per = rates[core];
  return per && Number.isFinite(per) ? div * per : null;
}

// Same rule as the price check: Divine from 0.8 up, the core currency below.
const DIVINE_FROM = 0.8;

export interface PriceText {
  n: string;
  unit: 'div' | 'ex' | 'c';
}

// Rounds like the price check: whole from 100, one decimal from 10, two below.
function roundPrice(n: number): number {
  return n >= 100 ? Math.round(n) : n >= 10 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100;
}

const SMALL_PRICE = 0.01;

export function formatPrice(div: number, rates: Record<string, number>, core: CoreCurrency, locale: string): PriceText {
  const c = inCore(div, rates, core);
  const useDiv = div >= DIVINE_FROM || c === null;
  const v = useDiv ? div : c;
  // Large numbers short: the tag is one stash box wide. Tiny prices use significant digits so they never read "0".
  const n =
    v >= 10000
      ? `${roundPrice(v / 1000).toLocaleString(locale)}k`
      : v > 0 && v < SMALL_PRICE
        ? v.toLocaleString(locale, { maximumSignificantDigits: 2 })
        : roundPrice(v).toLocaleString(locale);
  return { n, unit: useDiv ? 'div' : core === 'exalted' ? 'ex' : 'c' };
}

// No known rate: compares in Divine.
export function passesMin(div: number, rates: Record<string, number>, core: CoreCurrency, min: number): boolean {
  if (!(min > 0)) return div > 0;
  const c = inCore(div, rates, core);
  return (c ?? div) >= min;
}

/**
 * Type of the account's special stash tab behind each overlay tab (the site's stash list names them this way). The
 * currency sub-tabs are one tab in the account; threads live in the fragment tab.
 */
export const ACCOUNT_TAB_TYPE: Readonly<Record<string, string>> = {
  currency1: 'CurrencyStash',
  currency2: 'CurrencyStash',
  currency3: 'CurrencyStash',
  ultimatum: 'CurrencyStash',
  fragments: 'FragmentStash',
  threads: 'FragmentStash',
  essences: 'EssenceStash',
  blight: 'BlightStash',
  delirium: 'DeliriumStash',
  delve: 'DelveStash',
};

/** Owned count of a slot (names compared in lower case, like the site's typeLine). */
export function ownedCount(counts: Readonly<Record<string, number>>, slotName: string): number {
  return Math.max(0, Number(counts[slotName.toLowerCase()]) || 0);
}

/** Value in Divine of everything owned in these slots (slots without a price count as 0). */
export function ownedTotal(slots: readonly { name: string; ninjaId: string }[], counts: Readonly<Record<string, number>>, prices: ReadonlyMap<string, number>): number {
  let sum = 0;
  for (const s of slots) sum += ownedCount(counts, s.name) * (prices.get(s.ninjaId) ?? 0);
  return sum;
}

/** How many of the most valuable tags are highlighted. */
export const BEST_COUNT = 3;

// Ties keep the stash order.
export function bestIds(values: { id: string; div: number }[], count = BEST_COUNT): Set<string> {
  const sorted = values
    .map((v, i) => ({ ...v, i }))
    .filter((v) => v.div > 0)
    .sort((a, b) => b.div - a.div || a.i - b.i);
  return new Set(sorted.slice(0, count).map((v) => v.id));
}

export function tabIds(data: StashTabsData | null): string[] {
  return data ? Object.keys(data.tabs) : [];
}

// A saved tab that no longer exists (patch) falls back to the first one.
export function validTab(data: StashTabsData | null, tab: string): string {
  const ids = tabIds(data);
  return ids.includes(tab) ? tab : (ids[0] ?? '');
}
