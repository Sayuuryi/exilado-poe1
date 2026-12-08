import { ChangeDetectionStrategy, Component, inject, computed } from '@angular/core';
import { LogWatcherService } from '../background/log-watcher.service';
import { IconComponent } from '../ui/icon.component';
import { HotkeyFieldComponent, type HotkeyName } from '../ui/hotkey-field.component';
import { TPipe } from '../i18n/i18n';
import { SettingsState } from './settings.state';
import { FEATURES_OFF } from '../game';

/** Keys that belong to a feature that can be off in PoE1 (game.ts FEATURES_OFF). */
const KEY_FEATURE: Partial<Record<string, string>> = { zoneLayouts: 'layouts', passiveTree: 'tree', stashPrices: 'stash', runeshape: 'runes', pobCompare: 'pob' };

@Component({
  selector: 'app-settings-hotkeys',
  imports: [TPipe, IconComponent, HotkeyFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  templateUrl: './settings-hotkeys.component.html',
  styleUrl: './settings-sections.scss',
})
export class SettingsHotkeysComponent {
  protected readonly state = inject(SettingsState);
  protected readonly log = inject(LogWatcherService);

  protected readonly hotkeyGroups: { id: string; keys: HotkeyName[] }[] = [
    { id: 'campaign', keys: ['next', 'prev', 'pause', 'toggleHud'] },
    { id: 'game', keys: (['openGuide', 'omnikey', 'zoneLayouts', 'passiveTree', 'stashPrices', 'runeshape', 'followBuild', 'pobCompare', 'priceLocked', 'priceCheck', 'regexMenu', 'macroMenu', 'hideout'] as HotkeyName[]).filter((k) => !FEATURES_OFF.has(KEY_FEATURE[k] ?? '')) },
    // Read only while an overlay is open with the mouse over it (the game still gets them).
    { id: 'overlay', keys: ['gemSetPrev', 'gemSetNext', 'treePrev', 'treeNext', 'treeZoomIn', 'treeZoomOut', 'treeUp', 'treeDown', 'treeLeft', 'treeRight'] },
  ];

  protected readonly singleKeys = new Set<HotkeyName>(['gemSetPrev', 'gemSetNext', 'treePrev', 'treeNext', 'treeZoomIn', 'treeZoomOut', 'treeUp', 'treeDown', 'treeLeft', 'treeRight']);

  protected readonly hint: Partial<Record<HotkeyName, string>> = {
    openGuide: 'set.hk.openGuide.d',
    zoneLayouts: 'set.hk.zoneLayouts.d',
    passiveTree: 'set.hk.passiveTree.d',
    stashPrices: 'set.hk.stashPrices.d',
    runeshape: 'set.hk.runeshape.d',
    followBuild: 'set.hk.followBuild.d',
    pobCompare: 'set.pob.key.d',
    priceLocked: 'set.price.key2.d',
    priceCheck: 'set.price.key1.d',
    gemSetPrev: 'set.hk.gemSet.d',
    gemSetNext: 'set.hk.gemSet.d',
    treePrev: 'set.hk.treeBar.d',
    treeNext: 'set.hk.treeBar.d',
    treeZoomIn: 'set.hk.treeZoom.d',
    treeZoomOut: 'set.hk.treeZoom.d',
    treeUp: 'set.hk.treeMove.d',
    treeDown: 'set.hk.treeMove.d',
    treeLeft: 'set.hk.treeMove.d',
    treeRight: 'set.hk.treeMove.d',
  };

  protected readonly conflicts = computed(() => this.log.env().hotkeyConflicts ?? []);
}
