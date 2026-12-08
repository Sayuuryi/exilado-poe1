import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TPipe } from '../i18n/i18n';
import type { HudOptionKey, HudOptions } from '../background/models';

/** One "show this" choice of the act tracker (pill that turns on and off). */
interface ShowChip {
  key: HudOptionKey;
  label: string;
}

const CHIPS: ShowChip[] = [
  { key: 'tips', label: 'hudopt.tips' },
  { key: 'gems', label: 'hudopt.gems' },
  { key: 'passives', label: 'hudopt.passives' },
  { key: 'bonuses', label: 'hudopt.bonuses' },
  { key: 'trials', label: 'hudopt.trials' },
  { key: 'optionals', label: 'hudopt.optionals' },
  { key: 'items', label: 'hudopt.items' },
  { key: 'timer', label: 'hudopt.timer' },
];

/**
 * Options of the act tracker, opened by its "Options" button and shown in the HUD itself, over the game: when to show it,
 * what it shows (tips, rewards by type, Trials/Labyrinth, optionals, timer) and its look. Changes are saved at once by the
 * main window; "All settings" opens the Guide over the game.
 */
@Component({
  selector: 'app-hud-options',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let o = options();
    <div class="head">
      <span class="ttl">{{ 'hudopt.title' | t }}</span>
      <button class="back" (click)="done.emit()">{{ 'hudopt.back' | t }}</button>
    </div>

    <div class="row">
      <span class="lbl">{{ 'hudopt.when' | t }}</span>
      <div class="seg">
        <button [class.on]="o.campaignOnly" (click)="set('campaignOnly', true)">{{ 'hudopt.campaign' | t }}</button>
        <button [class.on]="!o.campaignOnly" (click)="set('campaignOnly', false)">{{ 'hudopt.always' | t }}</button>
      </div>
    </div>

    <div class="row col">
      <span class="lbl">{{ 'hudopt.show' | t }}</span>
      <div class="chips">
        @for (c of chips; track c.key) {
          @let on = isOn(o, c.key);
          <button class="chip" [class.on]="on" [attr.aria-pressed]="on" (click)="set(c.key, !on)">
            <span class="box">{{ on ? '✓' : '' }}</span>{{ c.label | t }}
          </button>
        }
      </div>
    </div>

    <div class="row">
      <span class="lbl">{{ 'hudopt.look' | t }}</span>
      <div class="seg">
        <button [class.on]="o.layout === 'panel'" (click)="set('layout', 'panel')">{{ 'hudopt.panel' | t }}</button>
        <button [class.on]="o.layout === 'bar'" (click)="set('layout', 'bar')">{{ 'hudopt.bar' | t }}</button>
      </div>
      <button class="all" (click)="openSettings.emit()">{{ 'hudopt.all' | t }}</button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding: 2px 4px 8px;
      font-family: var(--font-body);
      color: #e6dccf;
      text-shadow: 0 1px 2px #000;
    }
    :host(.bar) {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 18px;
      padding: 8px 10px;
      .head {
        width: auto;
      }
      .row.col {
        flex-direction: row;
        align-items: center;
      }
    }
    .head {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-right: 60px;
    }
    .ttl {
      font-family: var(--font-title);
      font-size: 19px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #a9c9f5;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      &.col {
        flex-direction: column;
        align-items: stretch;
        gap: 5px;
      }
    }
    .lbl {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #b8a58c;
      white-space: nowrap;
    }
    button {
      font: inherit;
      cursor: pointer;
    }
    .seg {
      display: inline-flex;
      border: 1px solid #5a4733;
      border-radius: 7px;
      overflow: hidden;
      button {
        border: none;
        background: rgba(0, 0, 0, 0.25);
        color: #cdbfab;
        font-size: 15px;
        padding: 4px 11px;
        & + button {
          border-left: 1px solid #5a4733;
        }
        &.on {
          background: rgba(255, 154, 60, 0.22);
          color: #ffd0a0;
          font-weight: 600;
        }
        &:hover:not(.on) {
          background: rgba(255, 255, 255, 0.07);
        }
      }
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid #4a3d30;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.25);
      color: #9c8f80;
      font-size: 15px;
      padding: 3px 10px 3px 5px;
      .box {
        width: 15px;
        height: 15px;
        display: grid;
        place-items: center;
        border: 1px solid #5a4b3b;
        border-radius: 4px;
        font-size: 12px;
        line-height: 1;
      }
      &.on {
        border-color: #6f9f62;
        background: rgba(91, 196, 107, 0.14);
        color: #f3ebe0;
        .box {
          border-color: #5bc46b;
          background: #3f8a4c;
          color: #fff;
        }
      }
      &:hover {
        border-color: var(--copper-dim);
      }
    }
    .back,
    .all {
      border: 1px solid #5a4733;
      border-radius: 7px;
      background: rgba(255, 173, 92, 0.1);
      color: #ffad5c;
      font-size: 15px;
      padding: 3px 10px;
      &:hover {
        background: rgba(255, 173, 92, 0.2);
        color: #ffd0a0;
      }
    }
    .all {
      margin-left: auto;
      white-space: nowrap;
    }
  `,
})
export class HudOptionsComponent {
  readonly options = input.required<HudOptions>();
  readonly change = output<{ key: HudOptionKey; value: boolean | string }>();
  readonly done = output<void>();
  readonly openSettings = output<void>();

  protected readonly chips = CHIPS;

  protected isOn(o: HudOptions, key: HudOptionKey): boolean {
    if (key === 'optionals') return o.optionals;
    if (key === 'timer') return o.timer;
    if (key === 'campaignOnly') return o.campaignOnly;
    if (key === 'layout') return o.layout === 'bar';
    return o.show[key];
  }

  protected set(key: HudOptionKey, value: boolean | string): void {
    this.change.emit({ key, value });
  }
}
