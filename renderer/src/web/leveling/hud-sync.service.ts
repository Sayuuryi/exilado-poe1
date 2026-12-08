import { Injectable, Injector, effect, inject, signal } from '@angular/core';
import { bridge } from '../background/bridge';
import { ConfigService } from '../background/config.service';
import { DataService } from '../background/data.service';
import { GuideEngine } from './guide-engine.service';
import { I18n } from '../i18n/i18n';
import { LevelService } from './level.service';
import { LogWatcherService } from '../background/log-watcher.service';
import { TimerService } from './timer.service';
import { ToolsService } from '../tools/tools.service';
import { RewardsService } from './rewards.service';
import type { HudOptionKey, HudShow, HudSnapshot, RewardItem } from '../background/models';
import { normalizeAreaId } from './zone-layouts';
import { hudRewardKind, isTrialText, withoutTrial } from './hud-text';

/**
 * The main window owns the state; this class publishes a "snapshot"
 * to the HUD and runs the commands coming from it (previous, next, view route).
 */
@Injectable({ providedIn: 'root' })
export class HudSyncService {
  private guide = inject(GuideEngine);
  private timer = inject(TimerService);
  private tools = inject(ToolsService);
  private level = inject(LevelService);
  private data = inject(DataService);
  private cfg = inject(ConfigService);
  private i18n = inject(I18n);
  private rewards = inject(RewardsService);
  private log = inject(LogWatcherService);
  private injector = inject(Injector);

  /** Navigation tips by area id, in Portuguese and English (loaded once). */
  private readonly tipsPt = signal<Record<string, string[]>>({});
  private readonly tipsEn = signal<Record<string, string[]>>({});
  private readonly tips = () => (this.cfg.config().ui?.lang === 'en' && Object.keys(this.tipsEn()).length ? this.tipsEn() : this.tipsPt());

  constructor() {
    const load = (file: string, into: (v: Record<string, string[]>) => void) =>
      fetch(file)
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { areas?: Record<string, string[]> } | null) => into(j?.areas ?? {}))
        .catch(() => undefined);
    load('data/area-tips.json', (v) => this.tipsPt.set(v));
    load('data/en/area-tips.json', (v) => this.tipsEn.set(v));
  }

  init(): void {
    effect(() => bridge.hud.sendState(this.snapshot()), { injector: this.injector });
    bridge.hud.onRequestState(() => bridge.hud.sendState(this.snapshot()));
    bridge.hud.onCommand((cmd) => {
      if (cmd.type === 'next') this.guide.next();
      else if (cmd.type === 'prev') this.guide.prev();
      else if (cmd.type === 'pause') this.timer.togglePause();
      else if (cmd.type === 'close') this.cfg.patch('hud', { enabled: false });
      else if (cmd.type === 'option') this.setOption(cmd.key, cmd.value);
    });
  }

  /** A change made on the HUD's own Options screen, over the game. */
  private setOption(key: HudOptionKey, value: boolean | string): void {
    const hud = this.cfg.config().hud;
    if (key === 'layout') this.cfg.patch('hud', { layout: value === 'bar' ? 'bar' : 'panel' });
    else if (key === 'optionals') this.cfg.patch('guide', { showOptionals: !!value });
    else if (key === 'campaignOnly') this.cfg.patch('hud', { hideOutsideCampaign: !!value });
    else if (key === 'timer') this.cfg.patch('hud', { showTimers: !!value });
    else if (key in hud.show) this.cfg.patch('hud', { show: { ...hud.show, [key]: !!value } });
  }

  snapshot(): HudSnapshot {
    const step = this.guide.current();
    const reason = this.timer.pauseReason();
    const cfg = this.cfg.config();
    // Entered the area of an optional of the step (e.g. Mud Burrow): it becomes the objective until leaving it.
    const here = this.log.areaId();
    const focus =
      cfg.guide.showOptionals && here
        ? (step?.optionals ?? []).find((o) => typeof o !== 'string' && o.area === here && (cfg.hud.show.trials || !isTrialText(o.text)))
        : undefined;
    const focusInfo = focus ? this.rewards.optional(focus) : null;
    const bonuses = step ? this.rewards.bonusesOf(step).filter((b) => !focus || b.area === here) : [];
    const focusItems = focusInfo ? this.rewards.withoutBonuses({ items: focusInfo.reward }, bonuses).items : [];
    const town = !!step && (step.kind === 'town' || /town/i.test(step.area ?? '')) && !focus;
    const favs = cfg.regex.saved.filter((x) => x.fav && x.variants.length).length;
    const show: HudShow = { ...cfg.hud.show };
    // Items the player chose to see (Options of the HUD): gems, passive points, other quest items.
    const keep = (items: RewardItem[]) => items.filter((it) => show[hudRewardKind(it.icon)]);
    const shownBonuses = bonuses.filter((b) => (b.cat === 'passive' ? show.passives : show.bonuses));
    const optionals = focus || !cfg.guide.showOptionals ? [] : (step?.optionals ?? []).map((o) => this.rewards.optionalOf(step!, o));
    const title = focusInfo ? focusInfo.text : step ? this.data.localize(step.title) : '';
    const tips = here ? (this.tips()[normalizeAreaId(here)] ?? []) : [];
    return {
      actLabel: step ? this.i18n.actLabel(step.act) : '',
      areaName: focus && here ? this.data.areaName(here) : step ? this.data.areaName(step.area) : this.i18n.t('hud.waiting'),
      stepTitle: show.trials ? title : withoutTrial(title),
      stepKind: focus ? 'optional' : (step?.kind ?? 'quest'),
      stepNotes: (focus ? [] : (step?.notes ?? [])).filter((n) => show.trials || !isTrialText(n)),
      // Only for the area the player is really in (from the game log), never a guess from the step.
      areaTips: show.tips ? tips.filter((t) => show.trials || !isTrialText(t)) : [],
      optionals: optionals.filter((o) => show.trials || !isTrialText(o.text)).map((o) => ({ ...o, reward: keep(o.reward) })),
      rewards: (focusInfo ? (focusItems.length ? [{ items: focusItems }] : []) : step ? this.rewards.forStep(step) : [])
        .map((r) => ({ ...r, items: keep(r.items) }))
        .filter((r) => r.items.length),
      bonuses: shownBonuses.map((b) => ({ title: b.title, where: this.rewards.bonusPlace(b, this.data.areaName(focus && here ? here : step?.area)), items: this.rewards.questItems(b) })),
      destination: !focus && step?.target ? this.data.areaName(step.target) : '',
      optionalFocus: !!focus,
      vendorTip: town && favs ? { count: favs, key: cfg.hotkeys.regexMenu || '' } : undefined,
      progress: this.i18n.t('campaign.step', { n: this.guide.index() + 1, total: this.guide.steps().length }),
      hasPrev: this.guide.hasPrev(),
      // On the last step the arrow finishes the campaign, so it stays on until then.
      hasNext: !!step && (this.guide.hasNext() || !this.guide.finished()),
      timer: {
        enabled: cfg.timer.enabled && cfg.hud.showTimers,
        total: this.timer.totalLabel(),
        act: this.timer.actLabel(),
        state: this.timer.status(),
        reason: reason ? this.i18n.t('timer.reason.' + reason) : '',
      },
      level: {
        char: this.level.charLevel(),
        area: this.level.areaLevel(),
        diff: this.level.diffLabel(),
        state: this.level.state(),
        recommended: this.level.recommended(),
      },
      alarms: this.tools.hudAlarms(),
      opacity: cfg.hud.opacity,
      layout: cfg.hud.layout === 'bar' ? 'bar' : 'panel',
      options: {
        show,
        optionals: cfg.guide.showOptionals,
        campaignOnly: cfg.hud.hideOutsideCampaign,
        timer: cfg.hud.showTimers,
        layout: cfg.hud.layout === 'bar' ? 'bar' : 'panel',
      },
    };
  }
}
