'use strict';
/**
 * Tray icon (next to the clock, "Show hidden icons") and interface language of the main process. The app lives here:
 * a click or double click opens the window, the menu opens the Settings (like Awakened PoE Trade); in game the window
 * opens over PoE by holding ESC or with Shift+Space.
 */
const { app, Menu, nativeImage, Tray } = require('electron');
const { setLang, tr } = require('../app/lang.cjs');
const path = require('node:path');
const shared = require('../app/shared.cjs');
const { RENDERER_DIR } = require('../app/constants.cjs');
const mainWindow = require('./main-window.cjs');

let tray = null;

/** Interface language in the main process (tray and messages): config.ui.lang, or the Windows language on first launch. */
function applyLang() {
  const l = shared.config?.ui?.lang || (String(app.getLocale()).toLowerCase().startsWith('pt') ? 'pt-BR' : 'en');
  setLang(l);
  if (!tray) return;
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: tr('Abrir o Guia', 'Open the Guide'), click: () => mainWindow.showMain() },
      { label: tr('Configurações', 'Settings'), click: () => openRoute('configuracoes') },
      { type: 'separator' },
      {
        label: tr('Sair', 'Quit'),
        click: () => {
          shared.quitting = true;
          app.quit();
        },
      },
    ]),
  );
}

function createTray() {
  const file = path.join(RENDERER_DIR, 'favicon.png');
  let img = nativeImage.createFromPath(file);
  if (!img.isEmpty()) img = img.resize({ width: 16, height: 16, quality: 'best' });
  tray = new Tray(img);
  tray.setToolTip('Guia do Exilado PoE1');
  applyLang();
  // Click or double click: the window comes to the front (a toggle would close it again on the second click).
  tray.on('click', () => mainWindow.showMain());
  tray.on('double-click', () => mainWindow.showMain());
}

/** Opens the window on one screen of the app (hash route, e.g. "configuracoes"). */
function openRoute(route) {
  mainWindow.showMain();
  shared.mainWin?.webContents.executeJavaScript(`location.hash = '#/${route}'`).catch(() => {});
}

/**
 * Windows notice on every start (like Awakened PoE Trade): the app is running, where it is and the player's own keys
 * (read from the saved config, so it never names a key that is not set).
 */
function startedNotice() {
  if (!tray || process.platform !== 'win32') return;
  const hk = shared.config?.hotkeys || {};
  const keys = [
    hk.priceCheck && `${hk.priceCheck} ${tr('preço', 'price')}`,
    hk.stashPrices && shared.config?.stash?.enabled !== false && `${hk.stashPrices} ${tr('baú', 'stash')}`,
    hk.zoneLayouts && shared.config?.layouts?.enabled !== false && `${hk.zoneLayouts} ${tr('layouts', 'layouts')}`,
    hk.passiveTree && shared.config?.tree?.enabled !== false && `${hk.passiveTree} ${tr('árvore', 'tree')}`,
  ].filter(Boolean);
  tray.displayBalloon({
    iconType: 'info',
    title: tr('Guia do Exilado PoE1 está rodando', 'Guia do Exilado PoE1 is running'),
    content:
      tr('Fica na bandeja. No jogo, segure ESC ou aperte Shift+Espaço para abrir.', 'It stays in the tray. In game, hold ESC or press Shift+Space to open it.') +
      (keys.length ? `
${keys.join(' · ')}` : ''),
  });
}

/** The native part (game window and keys) did not load: asks the player to reopen the app. */
function nativeFailedNotice() {
  if (!tray || process.platform !== 'win32') return;
  tray.displayBalloon({
    iconType: 'warning',
    title: 'Guia do Exilado PoE1',
    content: tr(
      'Os atalhos não carregaram. Feche o Guia pela bandeja (Sair) e abra de novo. Se repetir, libere o Guia no antivírus.',
      'The hotkeys did not load. Quit the Guide from the tray (Quit) and open it again. If it happens again, allow the Guide in your antivirus.',
    ),
  });
}

Object.assign(exports, { applyLang, createTray, openRoute, startedNotice, nativeFailedNotice });
