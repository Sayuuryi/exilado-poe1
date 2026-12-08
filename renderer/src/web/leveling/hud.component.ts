import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, effect, inject, signal } from '@angular/core';
import { bridge } from '../background/bridge';
import { I18n, TPipe } from '../i18n/i18n';
import type { HudOptionKey, HudSnapshot } from '../background/models';
import { IconComponent } from '../ui/icon.component';
import { GuideTextComponent, RewardLineComponent } from '../ui/guide-text.component';
import { HudBarComponent, type HudCommand } from './hud-bar.component';
import { HudBonusComponent } from './hud-bonus.component';
import { HudOptionsComponent } from './hud-options.component';
import { hudArrowParts, hudKindIcon, hudTitleParts } from './hud-text';

/**
 * Compact HUD overlay: transparent window, always on top and click-through.
 * Only the buttons and the drag handle capture the mouse (released when the cursor hovers them).
 * Keeps no state: only shows the snapshot sent by the main window.
 */
@Component({
  selector: 'app-hud',
  imports: [TPipe, IconComponent, RewardLineComponent, GuideTextComponent, HudBarComponent, HudBonusComponent, HudOptionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.scss',
})
export class HudComponent implements AfterViewInit, OnDestroy {
  private host = inject(ElementRef<HTMLElement>);
  private ro: ResizeObserver | null = null;
  private rectsRaf = 0;
  protected i18n = inject(I18n);
  protected readonly snap = signal<HudSnapshot | null>(null);
  protected readonly dragging = signal(false);
  /** The Options screen is open in place of the guide (the "Options" button of the HUD). */
  protected readonly optsOpen = signal(false);
  private subs: (() => void)[] = [];

  constructor() {
    document.body.classList.add('hud-mode');
    this.subs.push(bridge.hud.onState((s) => this.snap.set(s)));
    bridge.hud.ready();
    effect(() => {
      this.snap();
      this.optsOpen();
      this.scheduleRects();
    });
  }

  ngAfterViewInit(): void {
    this.ro = new ResizeObserver(() => this.scheduleRects());
    this.ro.observe(this.host.nativeElement);
  }

  /** Tells the main process where the buttons are (the rest of the HUD lets clicks through). */
  private scheduleRects(): void {
    cancelAnimationFrame(this.rectsRaf);
    this.rectsRaf = requestAnimationFrame(() => {
      const els = (this.host.nativeElement as HTMLElement).querySelectorAll('.grip, .hclose, .chev, button.route, .hud-opts');
      const rects = Array.from(els).map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      });
      bridge.hud.setRects(rects);
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((u) => u());
    this.ro?.disconnect();
    cancelAnimationFrame(this.rectsRaf);
  }

  protected cmd(type: Exclude<HudCommand, 'options'>): void {
    bridge.hud.command({ type });
  }

  /** Commands of the bar look: "Options" opens the same screen as the panel's button. */
  protected barCmd(type: HudCommand): void {
    if (type === 'options') this.optsOpen.set(true);
    else this.cmd(type);
  }

  protected option(key: HudOptionKey, value: boolean | string): void {
    bridge.hud.command({ type: 'option', key, value });
  }

  protected dragStart(ev: PointerEvent): void {
    if (ev.button !== 0) return;
    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
    this.dragging.set(true);
    bridge.hud.dragStart();
  }

  protected dragEnd(ev: PointerEvent): void {
    if (!this.dragging()) return;
    (ev.target as HTMLElement).releasePointerCapture?.(ev.pointerId);
    this.dragging.set(false);
    bridge.hud.dragEnd();
  }

  protected readonly titleParts = hudTitleParts;
  protected readonly kindIcon = hudKindIcon;
  protected readonly arrows = hudArrowParts;
}
