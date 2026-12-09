import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { bridge } from '../background/bridge';
import { ConfigService } from '../background/config.service';
import { I18n, TPipe } from '../i18n/i18n';
import type { SavedString } from '../background/models';
import { IconComponent } from '../ui/icon.component';
import { PageHeadComponent, PageHeadTab } from '../ui/page-head.component';
import { HEIST_JOBS, HEIST_MAX_LEVEL, HEIST_PORTALS, HEIST_TYPES, HeistSelection, buildHeistRegex } from './heist-regex';
import { ModRegexStore, emptySelection } from './mod-regex.store';
import { ModRegexSavedComponent } from './mod-regex-saved.component';
import { SEARCH_LIMIT } from './regex';
import { RegexSumBarComponent, SumChip } from './regex-sum-bar.component';

// The choices live in the shared regex store (same saved format as the other builders):
// attr = contract or blueprint, bases = places, mods = job → highest level, minItemLevel = lowest area level.
@Component({
  selector: 'app-heist-regex',
  imports: [TPipe, IconComponent, PageHeadComponent, ModRegexSavedComponent, RegexSumBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './heist-regex.component.html',
  styleUrls: ['./regex-common.scss', './heist-regex.component.scss'],
})
export class HeistRegexComponent implements OnInit {
  private cfg = inject(ConfigService);
  private i18n = inject(I18n);
  private state = inject(ModRegexStore);

  protected readonly types = HEIST_TYPES;
  protected readonly portals = HEIST_PORTALS;
  protected readonly jobs = HEIST_JOBS;
  protected readonly levels = Array.from({ length: HEIST_MAX_LEVEL - 1 }, (_, i) => i + 1);
  protected readonly limit = SEARCH_LIMIT;
  protected readonly tab = signal<'create' | 'saved'>('create');
  protected readonly tabs: readonly PageHeadTab[] = [
    { id: 'saved', label: 'regex.tab.mine' },
    { id: 'create', label: 'regex.tab.create' },
  ];

  protected readonly sel = computed(() => this.state.selections()['heist']);
  private readonly lang = computed<'en' | 'pt'>(() => (this.cfg.config().ui?.gameNames === 'pt' ? 'pt' : 'en'));
  private readonly heist = computed<HeistSelection>(() => {
    const s = this.sel();
    return { type: s.attr, portals: s.bases, jobs: s.mods, mode: s.mode === 'all' ? 'all' : 'any', minAreaLevel: s.minItemLevel };
  });
  protected readonly result = computed(() => (this.hasSelection() ? buildHeistRegex(this.heist(), this.lang()) : { text: '', over: false }));

  constructor() {
    effect(() => {
      if (this.state.openCreate() !== 'heist') return;
      this.state.openCreate.set(null);
      this.saveName.set(this.state.fromSaved()?.name ?? '');
      this.tab.set('create');
    });
  }

  ngOnInit(): void {
    if (this.state.openCreate() !== 'heist' && this.cfg.config().regex.saved.some((s) => s.kind === 'heist')) this.tab.set('saved');
  }

  protected name(o: { en: string; pt: string }): string {
    return this.lang() === 'pt' ? o.pt : o.en;
  }

  private patch(p: Parameters<ModRegexStore['patch']>[1]): void {
    this.state.patch('heist', p);
  }

  protected setType(id: string): void {
    this.patch({ attr: this.sel().attr === id ? '' : id });
  }

  protected togglePortal(id: string): void {
    const list = this.sel().bases;
    this.patch({ bases: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
  }

  protected toggleJob(id: string): void {
    const jobs = { ...this.sel().mods };
    if (id in jobs) delete jobs[id];
    else jobs[id] = 0;
    this.patch({ mods: jobs });
  }

  protected setJobLevel(id: string, level: number): void {
    this.patch({ mods: { ...this.sel().mods, [id]: level } });
  }

  protected setMode(mode: 'any' | 'all'): void {
    this.patch({ mode });
  }

  protected setAreaLevel(v: string): void {
    this.patch({ minItemLevel: Math.max(0, Math.min(99, Math.floor(Number(v) || 0))) });
  }

  protected readonly hasSelection = computed(() => {
    const s = this.sel();
    return !!(s.attr || s.bases.length || Object.keys(s.mods).length || s.minItemLevel);
  });

  protected reset(): void {
    this.state.patch('heist', emptySelection());
    this.state.fromSaved.set(null);
    this.saveName.set('');
  }

  protected readonly chips = computed<SumChip[]>(() => {
    const s = this.sel();
    const t = HEIST_TYPES.find((x) => x.id === s.attr);
    return [
      ...(t ? [{ id: `t:${t.id}`, name: this.name(t), eq: true }] : []),
      ...HEIST_PORTALS.filter((p) => s.bases.includes(p.id)).map((p) => ({ id: `p:${p.id}`, name: this.name(p), eq: true })),
      ...HEIST_JOBS.filter((j) => j.id in s.mods).map((j) => ({
        id: `j:${j.id}`,
        name: s.mods[j.id] ? this.i18n.t('regex.heist.jobUpTo', { job: this.name(j), n: s.mods[j.id] }) : this.name(j),
      })),
      ...(s.minItemLevel ? [{ id: 'area', name: this.i18n.t('regex.heist.areaChip', { n: s.minItemLevel }) }] : []),
    ];
  });

  protected readonly countText = computed(() => this.i18n.t('regex.heist.count', { n: Object.keys(this.sel().mods).length }));

  protected removeChip(id: string): void {
    const [kind, key] = id.split(':');
    if (kind === 't') this.patch({ attr: '' });
    else if (kind === 'p') this.togglePortal(key);
    else if (kind === 'j') this.toggleJob(key);
    else if (id === 'area') this.patch({ minItemLevel: 0 });
  }

  protected readonly suggestedName = computed(() => {
    const names = this.chips().map((c) => c.name);
    return (names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ')).slice(0, 80) || this.i18n.t('regex.cat.heist');
  });

  protected readonly saveName = signal('');
  protected readonly done = signal<'' | 'copy' | 'save' | 'star'>('');
  private confirm(which: 'copy' | 'save' | 'star'): void {
    this.done.set(which);
    setTimeout(() => this.done.update((d) => (d === which ? '' : d)), 1800);
  }

  protected async copyNow(): Promise<void> {
    if (!this.result().text || this.result().over) return;
    if (!(await bridge.clipboard.write(this.result().text).catch(() => false))) return;
    this.confirm('copy');
  }

  // Same rules as the other builders: "Customize" updates that search, saving the same one again does not duplicate it.
  protected save(fav: boolean): void {
    const text = this.result().text;
    if (!text || this.result().over) return;
    const name = this.saveName().trim() || this.suggestedName();
    const sel = { ...this.sel() };
    const from = this.state.fromSaved();
    const prev = from?.kind === 'heist' ? this.cfg.config().regex.saved.find((s) => s.id === from.id) : undefined;
    const fromId = prev && (prev.id !== this.state.justSavedId || prev.variants[0] === text) ? prev.id : null;
    const id = fromId ?? crypto.randomUUID();
    this.cfg.update((c) => {
      const old = c.regex.saved.find((s) => s.id === fromId);
      const item: SavedString = old
        ? { ...old, name, variants: [text], fav: fav || !!old.fav, sel }
        : { id, kind: 'heist', name, category: 'heist', variants: [text], fav, sel };
      const saved = old ? c.regex.saved.map((s) => (s.id === old.id ? item : s)) : [item, ...c.regex.saved];
      return { ...c, regex: { ...c.regex, saved } };
    });
    this.state.fromSaved.set({ kind: 'heist', id, name });
    this.state.justSavedId = id;
    this.confirm(fav ? 'star' : 'save');
  }
}
