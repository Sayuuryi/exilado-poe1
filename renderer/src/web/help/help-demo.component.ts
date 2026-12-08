import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DataService } from '../background/data.service';
import { I18n, TPipe } from '../i18n/i18n';
import { IconComponent } from '../ui/icon.component';
import type { HelpDemo } from './help-types';

// A PoE1 campaign run (Act 2, Chamber of Sins), shown as static examples. Areas and steps come from the real guide data.
const RUN = {
  character: 'ExiladoDoRanger',
  className: 'Ranger',
  level: 13,
  actSeconds: [1260, 905],
  stepId: 'a2-20',
  area: '1_2_5_2',
  next: '1_2_town',
  build: 'Pathfinder ice shot',
  filter: 'Campanha Ranger',
  favorites: ['Boots with movement speed', 'Helmets, Body Armours, Gloves', 'Bows — Adds Physical Damage + Adds Fire Damage'],
  filterMoves: [
    { base: 'Exalted Orb', from: 's', to: 'd' },
    { base: 'Orb of Fusing', from: 'c', to: 'b' },
  ],
  macros: [
    { key: 'help.demo.m.hideout', cmd: '/hideout' },
    { key: 'help.demo.m.exit', cmd: '/exit' },
    { key: 'help.demo.m.dnd', cmd: '/dnd' },
    { key: 'help.demo.m.afk', cmd: '/afk' },
    { key: 'help.demo.m.played', cmd: '/played' },
    { key: 'help.demo.m.deaths', cmd: '/deaths' },
  ],
};

const clock = (s: number): string => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

@Component({
  selector: 'app-help-demo',
  imports: [TPipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './help-demo.component.html',
  styleUrl: './help-demo.component.scss',
})
export class HelpDemoComponent {
  readonly demo = input.required<HelpDemo>();
  private data = inject(DataService);
  protected i18n = inject(I18n);
  protected readonly run = RUN;

  protected readonly total = clock(RUN.actSeconds.reduce((a, b) => a + b, 0));
  protected readonly actTime = clock(RUN.actSeconds[RUN.actSeconds.length - 1]);
  protected readonly gap = computed(() => RUN.level - (this.data.area(RUN.area)?.levelMin ?? RUN.level));

  protected readonly className = computed(() => this.data.gameName(RUN.className, 'classes'));
  protected readonly areaName = computed(() => this.data.areaName(RUN.area));
  protected readonly nextName = computed(() => this.data.areaName(RUN.next));
  protected readonly goal = computed(() => {
    for (const act of this.data.guide()?.acts ?? []) {
      const step = act.steps.find((s) => s.id === RUN.stepId);
      if (step) return this.data.localize(step.title);
    }
    return '';
  });
  protected readonly bonus = computed(() => this.data.bonuses().find((b) => b.area === RUN.area && b.cat === 'passive')?.title ?? '');
  protected readonly moves = computed(() => RUN.filterMoves.map((m) => ({ ...m, name: this.data.gameName(m.base, 'items') })));
  protected readonly skill = computed(() => this.data.gameName('Ice Shot', 'items'));
  protected readonly base = computed(() => this.data.gameName('Spine Bow', 'bases'));
}
