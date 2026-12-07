import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { bridge, type StashShow } from '../background/bridge';
import { ConfigService } from '../background/config.service';
import { I18n, TPipe } from '../i18n/i18n';
import { ACCOUNT_TAB_TYPE, bestIds, formatPrice, layoutTab, ownedCount, ownedTotal, passesMin, tabIds, validTab, type CoreCurrency, type StashTabsData } from './stash-layout';

/** Sample only: overlay zoom of a 1080p screen at size 100% (BASE_SCALE in main/src/windowing/zoom.cjs). */
const DEMO_ZOOM = 0.576;

type Status = 'idle' | 'loading' | 'ready' | 'offline';

interface Tag {
  key: string;
  left: number;
  top: number;
  width: number;
  n: string;
  unit: string;
  best: boolean;
  /** How many the player has in the slot (only with the account read); 0 = unit price. */
  count: number;
}

/** What the account read said: no login, no such tab, the counts, or a failed read (unit prices stay). */
type Owned = { state: 'idle' | 'login' | 'notab' | 'error' } | { state: 'ok'; counts: Record<string, number> };

/** Browser sample (#/stash-prices?demo=1): made-up prices, Divine worth 400 exalted / 30 chaos. */
const DEMO_RATES = { exalted: 400, chaos: 30 };

/** Stable made-up price per item (0.001 to ~3 Divine), so the sample looks the same on every reload. */
function demoPrice(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Math.round(Math.pow((h % 1000) / 1000, 4) * 3000) / 1000 + 0.001;
}

/**
 * Prices over a special stash tab (#/stash-prices), shown while the player holds the stash prices key.
 * The window covers the game window; each slot of the chosen tab gets a small tag with the poe.ninja price (cached by the
 * main process; nothing new is downloaded here and nothing is read from the screen). A strip at the top switches the tab.
 */
@Component({
  selector: 'app-stash-overlay',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stash-overlay.component.html',
  styleUrl: './stash-overlay.component.scss',
})
export class StashOverlayComponent implements OnDestroy {
  private host = inject(ElementRef<HTMLElement>);
  private cfg = inject(ConfigService);
  private i18n = inject(I18n);

  protected readonly demo = /[?&]demo=1/.test(location.hash);
  protected readonly frame = signal<StashShow | null>(null);
  private readonly data = signal<StashTabsData | null>(null);
  protected readonly status = signal<Status>('idle');
  /** Price in Divine by poe.ninja id. */
  private readonly prices = signal<Map<string, number>>(new Map());
  private readonly rates = signal<Record<string, number>>({});
  /** The player's own items in this tab (read from the account with the trade login). */
  protected readonly owned = signal<Owned>({ state: 'idle' });
  /** CSS px per game pixel: 1 / devicePixelRatio (screen scale and this window's zoom). The sample uses 1 (a 1080p screen at 100%). */
  protected readonly scale = signal(1);
  /** Sample only: the whole 1920x1080 frame is shrunk to fit the browser tab, text included (like the real screen). */
  protected readonly fit = signal(1);

  private readonly stash = computed(() => this.cfg.config().stash);
  protected readonly tab = computed(() => validTab(this.data(), this.stash().tab));
  protected readonly tabs = computed(() => tabIds(this.data()).map((id) => ({ id, label: 'stashov.tab.' + id })));
  private readonly core = computed<CoreCurrency>(() => (this.cfg.config().price.coreCurrency === 'chaos' ? 'chaos' : 'exalted'));

  private readonly placed = computed(() => {
    const d = this.data();
    const f = this.frame();
    const tab = d?.tabs[this.tab()];
    if (!tab || !f) return null;
    const s = this.stash();
    return layoutTab(tab, f.clientH, { inFolder: !!s.folders?.[this.tab()], offsetX: s.offsetX, offsetY: s.offsetY });
  });

  /** Frame of the game window in CSS px. */
  protected readonly box = computed(() => {
    const f = this.frame();
    const k = this.scale();
    return f ? { w: f.clientW * k, h: f.clientH * k } : { w: 0, h: 0 };
  });

  protected readonly tags = computed<Tag[]>(() => {
    const p = this.placed();
    if (!p || this.status() !== 'ready') return [];
    const prices = this.prices();
    const rates = this.rates();
    const core = this.core();
    const min = Number(this.stash().min) || 0;
    const locale = this.i18n.lang() === 'en' ? 'en-US' : 'pt-BR';
    const k = this.scale();
    const own = this.owned();
    // With the account read: only what the player has, each tag worth the whole stack. Otherwise the unit price.
    const counts = own.state === 'ok' ? own.counts : null;
    const value = (s: { name: string; ninjaId: string }) => (prices.get(s.ninjaId) ?? 0) * (counts ? ownedCount(counts, s.name) : 1);
    const shown = p.slots.filter((s) => (!counts || ownedCount(counts, s.name) > 0) && passesMin(value(s), rates, core, min));
    const best = bestIds(shown.map((s) => ({ id: s.ninjaId, div: value(s) })));
    return shown.map((s) => {
      const text = formatPrice(value(s), rates, core, locale);
      // Anchored at the box's bottom right corner: a longer price grows to the left, like Exile-UI's right-aligned text.
      return { key: s.name, left: (s.x + s.w) * k, top: (s.y + s.h) * k, width: s.w * k, n: text.n, unit: text.unit, best: best.has(s.ninjaId), count: counts ? ownedCount(counts, s.name) : 0 };
    });
  });

  /** Value of everything the player has in this tab (only with the account read). */
  protected readonly total = computed(() => {
    const p = this.placed();
    const own = this.owned();
    if (!p || own.state !== 'ok' || this.status() !== 'ready') return null;
    const div = ownedTotal(p.slots, own.counts, this.prices());
    const items = p.slots.reduce((n, s) => n + (ownedCount(own.counts, s.name) > 0 ? 1 : 0), 0);
    return { ...formatPrice(div, this.rates(), this.core(), this.i18n.lang() === 'en' ? 'en-US' : 'pt-BR'), items };
  });

  /** Sample only: the slot outlines, to see where the tags land. */
  protected readonly outlines = computed(() => {
    const p = this.placed();
    const k = this.scale();
    return this.demo && p ? p.slots.map((s) => ({ key: s.name, left: s.x * k, top: s.y * k, size: s.size * k, w: s.w * k, h: s.h * k })) : [];
  });

  protected readonly message = computed(() => {
    const st = this.status();
    if (st === 'loading') return 'stashov.loading';
    if (st === 'offline') return 'stashov.offline';
    const own = this.owned().state;
    if (own === 'login') return 'stashov.login';
    if (own === 'notab') return 'stashov.notab';
    if (own === 'error') return 'stashov.ownedError';
    if (st === 'ready' && this.placed() && !this.tags().length) return own === 'ok' ? 'stashov.noneOwned' : 'stashov.empty';
    return '';
  });

  private subs: (() => void)[] = [];
  private league = '';
  private loadToken = 0;
  private readonly onResize = () => this.fitScale();

  constructor() {
    document.body.classList.add('hud-mode');
    fetch('data/stash-tabs.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((j: StashTabsData | null) => this.data.set(j && j.tabs ? j : null))
      .catch(() => this.data.set(null));
    this.subs.push(
      bridge.stash.onShow((s) => {
        this.frame.set(s);
        this.fitScale();
      }),
    );
    window.addEventListener('resize', this.onResize);
    // Each key press (new frame) and each tab picked on the strip or on the game's rune sub-tabs asks for the prices again
    // (from the app's memory; the main process only downloads when they are old).
    effect(() => {
      this.tab();
      if (this.frame()) untracked(() => void this.loadPrices());
    });
    // After each drawing, tell the main process where the strip and the game's sub-tab buttons are.
    effect(() => {
      this.tab();
      this.box();
      this.message();
      setTimeout(() => this.sendRects(), 0);
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((u) => u());
    window.removeEventListener('resize', this.onResize);
  }

  protected pick(tab: string): void {
    if (bridge.isElectron) bridge.stash.setTab(tab);
    else this.cfg.patch('stash', { tab });
  }

  private fitScale(): void {
    const f = this.frame();
    if (!f) return;
    // In the app one game pixel is 1/devicePixelRatio CSS px (the overlay zoom is part of it). The sample uses the
    // default zoom of a 1080p screen, so tags and strip have the size they have in the game, and is shrunk as a whole.
    if (!this.demo) return this.scale.set(1 / (window.devicePixelRatio || 1));
    const k = 1 / DEMO_ZOOM;
    this.scale.set(k);
    this.fit.set(Math.min(1, window.innerWidth / (f.clientW * k), window.innerHeight / (f.clientH * k)));
  }

  private async loadPrices(): Promise<void> {
    const types = this.data()?.tabs[this.tab()]?.types ?? [];
    const my = ++this.loadToken;
    if (this.demo) {
      const all = Object.values(this.data()?.tabs ?? {}).flatMap((t) => t.slots);
      this.prices.set(new Map(all.map((s) => [s.ninjaId, demoPrice(s.ninjaId)])));
      this.rates.set(DEMO_RATES);
      // Made-up stacks in about a third of the slots, as if read from the account.
      const counts: Record<string, number> = {};
      for (const sl of all) {
        const h = Math.round(demoPrice(sl.name) * 1000);
        if (h % 3 === 0) counts[sl.name.toLowerCase()] = 1 + (h % 40);
      }
      this.owned.set({ state: 'ok', counts });
      this.status.set('ready');
      return;
    }
    if (!types.length) return this.status.set('offline');
    // Prices already shown stay while the new ones arrive (they come from the app's memory, usually at once).
    if (!this.prices().size) this.status.set('loading');
    try {
      const league = await this.currentLeague();
      void this.loadOwned(league, my);
      const replies = await Promise.all(types.map((t) => bridge.price.ninja(league, t)));
      if (my !== this.loadToken) return;
      const map = new Map<string, number>();
      let rates: Record<string, number> = {};
      for (const r of replies) {
        if (!r.ok || !r.data) continue;
        if (!Object.keys(rates).length) rates = r.data.rates;
        for (const [id, l] of Object.entries(r.data.lines)) if (!map.has(id)) map.set(id, l.value);
      }
      if (!map.size) return this.status.set('offline');
      this.prices.set(map);
      this.rates.set(rates);
      this.status.set('ready');
    } catch {
      if (my === this.loadToken) this.status.set('offline');
    }
  }

  /** Opens the official site's login window; once signed in the items are read on the next key press (and now). */
  protected async login(): Promise<void> {
    const r = await bridge.price.login().catch(() => null);
    if (r?.ok && r.data.loggedIn) void this.loadPrices();
  }

  /** The player's own items of this tab, from the account (the main process keeps them 1 min). */
  private async loadOwned(league: string, my: number): Promise<void> {
    const type = ACCOUNT_TAB_TYPE[this.tab()];
    if (!type) return this.owned.set({ state: 'idle' });
    const r = await bridge.stash.owned(league, type).catch(() => null);
    if (my !== this.loadToken) return;
    if (!r || !r.ok) return this.owned.set({ state: 'error' });
    if (!r.data.loggedIn) return this.owned.set({ state: 'login' });
    this.owned.set(r.data.found ? { state: 'ok', counts: r.data.counts } : { state: 'notab' });
  }

  /** League of the price check (Settings), or the current one poe.ninja suggests. */
  private async currentLeague(): Promise<string> {
    const wanted = this.cfg.config().price.league;
    if (wanted) return wanted;
    if (this.league) return this.league;
    const l = await bridge.price.leagues();
    if (!l.ok) throw new Error(l.error);
    this.league = l.data.suggested;
    return this.league;
  }

  private sendRects(): void {
    if (!bridge.isElectron) return;
    const el = this.host.nativeElement as HTMLElement;
    const strip = el.querySelector('.strip') as HTMLElement | null;
    const rect = (r: DOMRect) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
    const k = this.scale();
    const follow = (this.placed()?.buttons ?? []).map((b) => ({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k, tab: b.tab }));
    bridge.stash.rects({ strip: strip ? [rect(strip.getBoundingClientRect())] : [], follow });
  }
}
