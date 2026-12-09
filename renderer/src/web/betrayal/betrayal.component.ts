import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ConfigService } from '../background/config.service';
import { TPipe } from '../i18n/i18n';
import { IconComponent } from '../ui/icon.component';

interface Reward {
  en: string;
  pt: string;
}
interface Member {
  id: string;
  name: string;
  rewards: Record<string, Reward>;
}

export const DIVISIONS = ['transportation', 'fortification', 'research', 'intervention'] as const;
/** 0 = not marked, 1 = wanted, 2 = fine, 3 = avoid. */
type Mark = 0 | 1 | 2 | 3;
const MARKS_KEY = 'gde.betrayal.v1';

// Immortal Syndicate (Betrayal) rewards per member and division, from Exile-UI (data/betrayal.json).
@Component({
  selector: 'app-betrayal',
  imports: [TPipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './betrayal.component.html',
  styleUrl: './betrayal.component.scss',
})
export class BetrayalComponent implements OnInit {
  private cfg = inject(ConfigService);

  protected readonly divisions = DIVISIONS;
  protected readonly members = signal<Member[]>([]);
  protected readonly source = signal('');
  protected readonly failed = signal(false);
  protected readonly query = signal('');
  protected readonly marks = signal<Record<string, Mark>>(this.loadMarks());

  private readonly lang = computed<'en' | 'pt'>(() => (this.cfg.config().ui?.gameNames === 'pt' ? 'pt' : 'en'));

  ngOnInit(): void {
    fetch('data/betrayal.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { source: string; members: Member[] }) => {
        this.members.set(j.members);
        this.source.set(j.source.slice(0, 10));
      })
      .catch(() => this.failed.set(true));
  }

  protected reward(m: Member, d: string): string {
    const r = m.rewards[d];
    return r ? r[this.lang()] : '';
  }

  /** Cells the search finds (in both languages, so an English word works with Portuguese names too). */
  protected hit(m: Member, d: string): boolean {
    const q = this.query().trim().toLowerCase();
    if (!q) return false;
    const r = m.rewards[d];
    return !!r && (r.en.toLowerCase().includes(q) || r.pt.toLowerCase().includes(q) || m.name.toLowerCase().includes(q));
  }

  protected readonly searching = computed(() => !!this.query().trim());

  protected mark(m: Member, d: string): Mark {
    return this.marks()[`${m.id}:${d}`] ?? 0;
  }

  protected cycle(m: Member, d: string): void {
    const key = `${m.id}:${d}`;
    const next = (((this.marks()[key] ?? 0) + 1) % 4) as Mark;
    this.marks.update((all) => {
      const copy = { ...all };
      if (next) copy[key] = next;
      else delete copy[key];
      return copy;
    });
    this.saveMarks();
  }

  protected readonly anyMark = computed(() => Object.keys(this.marks()).length > 0);

  protected clearMarks(): void {
    this.marks.set({});
    this.saveMarks();
  }

  private loadMarks(): Record<string, Mark> {
    try {
      const raw = JSON.parse(localStorage.getItem(MARKS_KEY) ?? '{}') as Record<string, unknown>;
      return Object.fromEntries(Object.entries(raw).filter(([, v]) => v === 1 || v === 2 || v === 3)) as Record<string, Mark>;
    } catch {
      return {};
    }
  }

  private saveMarks(): void {
    try {
      localStorage.setItem(MARKS_KEY, JSON.stringify(this.marks()));
    } catch {
      /* no space left */
    }
  }
}
