import { Injectable, computed, inject, signal } from '@angular/core';
import { bridge } from '../background/bridge';
import { ConfigService } from '../background/config.service';
import { DataService } from '../background/data.service';
import { IconsService } from '../background/icons.service';
import { I18n } from '../i18n/i18n';
import { SelectOption } from '../ui/select.component';

/** PoE1 poe.ninja exchange categories (the same as the price check). slug = part of the site address. */
export const KINDS: { id: string; label: string; slug: string; icon: string; section: 'exchange' | 'items' }[] = ([
  { id: 'Currency', label: 'eco.kind.Currency', slug: 'currency', icon: 'coins' },
  { id: 'Fragment', label: 'eco.kind.Fragment', slug: 'fragments', icon: 'layers' },
  // 3.30: Threads replaced Scarabs.
  { id: 'Thread', label: 'eco.kind.Thread', slug: 'threads', icon: 'layers' },
  { id: 'DivinationCard', label: 'eco.kind.DivinationCard', slug: 'divination-cards', icon: 'branch' },
  { id: 'Essence', label: 'eco.kind.Essence', slug: 'essences', icon: 'drop' },
  { id: 'Fossil', label: 'eco.kind.Fossil', slug: 'fossils', icon: 'diamond' },
  { id: 'Resonator', label: 'eco.kind.Resonator', slug: 'resonators', icon: 'target' },
  { id: 'Oil', label: 'eco.kind.Oil', slug: 'oils', icon: 'drop' },
  { id: 'Omen', label: 'eco.kind.Omen', slug: 'omens', icon: 'moon' },
  { id: 'Tattoo', label: 'eco.kind.Tattoo', slug: 'tattoos', icon: 'hood' },
  { id: 'Runegraft', label: 'eco.kind.Runegraft', slug: 'runegrafts', icon: 'spark' },
  { id: 'AllflameEmber', label: 'eco.kind.AllflameEmber', slug: 'allflame-embers', icon: 'flame' },
  { id: 'DeliriumOrb', label: 'eco.kind.DeliriumOrb', slug: 'delirium-orbs', icon: 'moon' },
  { id: 'Astrolabe', label: 'eco.kind.Astrolabe', slug: 'astrolabes', icon: 'compass' },
  { id: 'Artifact', label: 'eco.kind.Artifact', slug: 'artifacts', icon: 'skull' },
].map((k) => ({ ...k, section: 'exchange' as const })) as { id: string; label: string; slug: string; icon: string; section: 'exchange' | 'items' }[]).concat(
  // Priced from stash listings: uniques, gems and other items that only PoE1 has on poe.ninja.
  [
    { id: 'UniqueWeapon', slug: 'unique-weapons', icon: 'swords' },
    { id: 'UniqueArmour', slug: 'unique-armours', icon: 'shield' },
    { id: 'UniqueAccessory', slug: 'unique-accessories', icon: 'ringIc' },
    { id: 'UniqueJewel', slug: 'unique-jewels', icon: 'gem' },
    { id: 'UniqueFlask', slug: 'unique-flasks', icon: 'drop' },
    { id: 'UniqueMap', slug: 'unique-maps', icon: 'map' },
    { id: 'UniqueRelic', slug: 'unique-relics', icon: 'library' },
    { id: 'SkillGem', slug: 'skill-gems', icon: 'gem' },
    { id: 'ClusterJewel', slug: 'cluster-jewels', icon: 'branch' },
    { id: 'Map', slug: 'maps', icon: 'map' },
    { id: 'BlightedMap', slug: 'blighted-maps', icon: 'map' },
    { id: 'Invitation', slug: 'invitations', icon: 'scroll' },
    { id: 'Beast', slug: 'beasts', icon: 'skull' },
    { id: 'IncursionTemple', slug: 'temples', icon: 'house' },
  ].map((k) => ({ ...k, label: `eco.kind.${k.id}`, section: 'items' as const })),
);

export interface Row {
  kind: string;
  id: string;
  name: string;
  icon: string;
  div: number;
  ex: number | null;
  change: number | null;
  // Derived from the daily change.
  series: number[];
  detailsId: string;
  noPrice?: boolean;
  // Stash kinds: links, gem level/quality, map tier or cluster passives.
  variant?: string;
}

export type SortKey = 'name' | 'div' | 'ex' | 'change';

export interface Fav {
  k: string;
  id: string;
  // Kept so a favorite with no price can still be listed.
  n?: string;
}

export const FAV_KEY = 'gde.econ.fav.v1';

const CDN = 'https://web.poecdn.com';

@Injectable()
export class EconomyState {
  private cfg = inject(ConfigService);
  private game = inject(DataService);
  private i18n = inject(I18n);
  private icons = inject(IconsService);

  readonly league = signal('');
  readonly mode = signal<'currency' | 'converter'>('currency');
  readonly searching = computed(() => this.filter().trim().length > 0);
  readonly leagues = signal<{ id: string; text: string }[]>([]);

  readonly view = signal<string>(this.loadFavs().length ? 'fav' : 'Currency');

  readonly filter = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly sortKey = signal<SortKey>('div');
  readonly sortDesc = signal(true);
  readonly selected = signal<{ kind: string; id: string } | null>(null);
  readonly favs = signal<Fav[]>(this.loadFavs());

  readonly data = signal<Record<string, Row[]>>({});

  private rates: Record<string, number> = {};

  readonly times = signal<Record<string, number>>({});
  readonly unpriced = signal<Record<string, Record<string, { name: string; image: string }>>>({});

  readonly currencyRows = computed(() => this.data()['Currency'] ?? []);

  readonly quotes = computed(() => {
    const cur = this.currencyRows();
    const find = (id: string) => cur.find((r) => r.id === id);
    // PoE1: prices are quoted in Chaos (chaos per Divine).
    const exRate = this.rates['chaos'] ?? 0;
    const out: { name: string; icon: string; text: string }[] = [];
    const div = find('divine');
    if (div && exRate) out.push({ name: this.game.gameName(div.name), icon: div.icon, text: `${this.fmt(exRate)} c` });
    const mirror = cur.find((r) => /^mirror/i.test(r.id));
    if (mirror) out.push({ name: this.game.gameName(mirror.name), icon: mirror.icon, text: `${this.fmt(mirror.div)} div` });
    return out;
  });

  readonly leagueOptions = computed<SelectOption[]>(() => this.leagues().map((l) => ({ value: l.id, label: l.text })));

  readonly detail = computed<Row | null>(() => {
    const s = this.selected();
    return s ? ((this.data()[s.kind] ?? []).find((r) => r.id === s.id) ?? null) : null;
  });

  readonly convFrom = signal('divine');
  readonly convTo = signal('chaos');
  readonly convAmount = signal(1);

  async start(): Promise<void> {
    this.busy.set(true);
    try {
      const l = await bridge.price.leagues();
      if (!l.ok) throw new Error(l.error);
      this.leagues.set(l.data.list);
      const wanted = this.cfg.config().price.league;
      this.league.set(wanted && l.data.list.some((x) => x.id === wanted) ? wanted : l.data.suggested);
      await this.loadView();
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.busy.set(false);
    }
  }

  // Currency is always loaded (cards and converter).
  private async loadView(force = false): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const need = new Set<string>(['Currency']);
      if (this.view() === 'fav') this.favs().forEach((f) => need.add(f.k));
      else need.add(this.view());
      // The answer comes from memory unless the prices are old.
      await Promise.all([...need].map((k) => this.loadKind(k, force)));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.busy.set(false);
    }
  }

  async loadKind(kind: string, force = false): Promise<void> {
    await this.icons.load();
    const league = this.league();
    const r = await bridge.price.ninja(league, kind, force);
    if (!r.ok) throw new Error(r.error);
    if (!r.data || league !== this.league()) return;
    const at = r.data.at;
    const exRate = r.data.rates['chaos'];
    if (kind === 'Currency' || !Object.keys(this.rates).length) this.rates = r.data.rates;
    const rows: Row[] = Object.entries(r.data.lines).map(([id, l]) => ({
      kind,
      id,
      name: l.name,
      icon: this.icons.get(l.name) || (l.image ? (/^https:/.test(l.image) ? l.image : CDN + l.image) : ''),
      variant: l.variant || undefined,
      div: l.value,
      ex: exRate ? l.value * exRate : null,
      change: l.change,
      series: this.series(l.value, l.change, l.spark ?? []),
      detailsId: l.detailsId,
    }));
    this.data.update((d) => ({ ...d, [kind]: rows }));
    this.unpriced.update((u) => ({ ...u, [kind]: r.data!.unpriced ?? {} }));
    this.times.update((t) => ({ ...t, [kind]: at }));
  }

  // The source gives the accumulated change of each day; converted back into the price in Divine.
  private series(now: number, total: number | null, spark: number[]): number[] {
    if (!spark.length || total === null || total <= -100) return [];
    const base = now / (1 + total / 100);
    return spark.map((p) => base * (1 + p / 100));
  }

  // If it fails, the old prices stay.
  async refresh(): Promise<void> {
    if (!this.leagues().length) return this.start();
    this.busy.set(true);
    const l = await bridge.price.leagues(true);
    if (l.ok) this.leagues.set(l.data.list);
    const need = new Set<string>(['Currency', ...(this.view() === 'fav' ? this.favs().map((f) => f.k) : [this.view()])]);
    this.data.update((d) => Object.fromEntries(Object.entries(d).filter(([k]) => need.has(k))));
    this.times.update((t) => Object.fromEntries(Object.entries(t).filter(([k]) => need.has(k))));
    await this.loadView(true);
    await this.loadAllForSearch();
  }

  async setLeague(id: string): Promise<void> {
    this.league.set(id);
    this.data.set({});
    this.times.set({});
    this.selected.set(null);
    this.loadingAll = '';
    await this.loadView();
    await this.loadAllForSearch();
  }

  loadingAll = '';

  async loadAllForSearch(): Promise<void> {
    if (!this.filter().trim()) return;
    const league = this.league();
    // Item kinds (thousands of gem and unique rows) join the search once their page was opened: never all at once.
    const missing = KINDS.filter((k) => k.section === 'exchange').map((k) => k.id).filter((k) => !this.data()[k]);
    if (!missing.length || this.loadingAll === league) return;
    this.loadingAll = league;
    this.busy.set(true);
    try {
      await Promise.all(missing.map((k) => this.loadKind(k).catch(() => undefined)));
    } finally {
      if (this.loadingAll === league) this.loadingAll = '';
      this.busy.set(false);
    }
  }

  async setView(v: string): Promise<void> {
    this.view.set(v);
    this.selected.set(null);
    await this.loadView();
  }

  isFav(r: Row): boolean {
    return this.favs().some((f) => f.k === r.kind && f.id === r.id);
  }

  toggleFav(r: Row, ev?: Event): void {
    ev?.stopPropagation();
    this.favs.update((l) => (this.isFav(r) ? l.filter((f) => !(f.k === r.kind && f.id === r.id)) : [...l, { k: r.kind, id: r.id, n: r.name }]));
  }

  // A favorite with no price (unlisted, or its category failed) still gets a row, or it would count in the menu but never show.
  favRows(): Row[] {
    const all = this.data();
    const out: Row[] = [];
    for (const f of this.favs()) {
      const list = all[f.k];
      if (!list && this.busy()) continue;
      const row = list?.find((r) => r.id === f.id);
      if (row) {
        out.push(row);
        continue;
      }
      const u = this.unpriced()[f.k]?.[f.id];
      const name = u?.name || f.n || f.id;
      const icon = this.icons.get(name) || (u?.image ? CDN + u.image : '');
      out.push({ kind: f.k, id: f.id, name, icon, div: 0, ex: null, change: null, series: [], detailsId: '', noPrice: true });
    }
    return out;
  }

  orbIcon(name: string): string {
    return this.icons.get(name);
  }

  kindLabel(kind: string): string {
    return this.game.term('kind.' + kind);
  }

  nm(name: string): string {
    return this.game.gameName(name);
  }

  fmt(n: number): string {
    // Tiny prices keep two significant digits so they never show as 0.
    if (n > 0 && n < 0.01) return n.toLocaleString(this.i18n.locale(), { maximumSignificantDigits: 2 });
    const r = n >= 100 ? Math.round(n) : n >= 10 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100;
    return r.toLocaleString(this.i18n.locale());
  }

  private loadFavs(): Fav[] {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]') as Fav[];
    } catch {
      return [];
    }
  }
}
