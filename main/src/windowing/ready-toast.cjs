'use strict';
/**
 * "Running" notice inside the game, like Awakened PoE Trade: a small strip at the top of the game window the first time
 * the game is in front after the app starts (hotkeys registered). It ignores the mouse, never takes focus and goes away
 * by itself after a few seconds. Keys come from the saved config, only for features that are on.
 */
const { BrowserWindow, screen } = require('electron');
const shared = require('../app/shared.cjs');
const { tr } = require('../app/lang.cjs');
const { dlog } = require('../app/debug-log.cjs');
const { gameBounds } = require('./game-place.cjs');

const SHOW_MS = 4500;
const FADE_MS = 400;
const BASE_W = 820;
const BASE_H = 46;

let shown = false;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** The player's keys for the notice: "Ctrl+D preço · F7 baú …". */
function keyList() {
  const hk = shared.config?.hotkeys || {};
  const on = (k) => shared.config?.[k]?.enabled !== false;
  // The Guide over the game: the player's open key (hotkeys.cjs), none with the ESC menu off or the key cleared.
  const openKey = shared.config?.window?.escMenu !== false && (hk.openGuide ?? 'Shift+Space');
  const menu = openKey && [tr(openKey.replace(/\bSpace\b/, 'Espaço'), openKey), tr('menu', 'menu')];
  return [
    menu,
    hk.priceCheck && [hk.priceCheck, tr('preço', 'price')],
    hk.stashPrices && on('stash') && [hk.stashPrices, tr('baú', 'stash')],
    hk.zoneLayouts && on('layouts') && [hk.zoneLayouts, tr('layouts', 'layouts')],
    hk.passiveTree && on('tree') && [hk.passiveTree, tr('árvore', 'tree')],
  ].filter(Boolean);
}

function page() {
  const keys = keyList()
    .map(([k, what]) => `<span class="k"><b>${escapeHtml(k)}</b> ${escapeHtml(what)}</span>`)
    .join('<i>·</i>');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:transparent;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;user-select:none}
.t{box-sizing:border-box;height:100%;width:max-content;max-width:100%;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 16px;
border:1px solid rgba(169,120,74,.75);border-radius:8px;background:rgba(18,15,12,.9);color:#d9cdbd;font-size:13px;
white-space:nowrap;opacity:0;transition:opacity ${FADE_MS}ms}
.t.on{opacity:1}
.n{color:#e8b04a;font-weight:600}
.dot{width:7px;height:7px;border-radius:50%;background:#5bc46b;box-shadow:0 0 6px #5bc46b}
i{color:#6b5b48;font-style:normal}
b{color:#f0e6d8;font-weight:600}
.sep{width:1px;height:16px;background:#4a3b2c}
</style></head><body><div class="t" id="t"><span class="dot"></span><span class="n">${escapeHtml(tr('Guia do Exilado pronto', 'Guia do Exilado ready'))}</span>${keys ? `<span class="sep"></span>${keys}` : ''}</div>
<script>requestAnimationFrame(()=>document.getElementById('t').classList.add('on'));setTimeout(()=>document.getElementById('t').classList.remove('on'),${SHOW_MS});</script></body></html>`;
}

/** Called when the game comes to the front; shows the notice once per app start. */
function maybeShowReadyToast() {
  if (shown || process.env.GDE_SNAPSHOT_DIR) return;
  const g = gameBounds();
  if (!g || g.width < 200) return;
  shown = true;
  // Readable size: 100% on a 1080p screen, bigger on larger screens, times the overlay size of Settings.
  const z = Math.max(0.8, Math.min(2.5, (screen.getPrimaryDisplay().bounds.height / 1080) * (Number(shared.config?.hud?.scale) || 1)));
  const w = Math.min(Math.round(BASE_W * z), g.width - 20);
  const h = Math.round(BASE_H * z);
  const win = new BrowserWindow({
    x: Math.round(g.x + (g.width - w) / 2),
    y: Math.round(g.y + Math.max(8, g.height * 0.08)),
    width: w,
    height: h,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    fullscreenable: false,
    backgroundColor: '#00000000',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, javascript: true },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true);
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(page()));
  win.webContents.once('did-finish-load', () => {
    if (win.isDestroyed()) return;
    win.webContents.setZoomFactor(z);
    win.showInactive();
  });
  setTimeout(() => {
    if (!win.isDestroyed()) win.destroy();
  }, SHOW_MS + FADE_MS + 200);
  dlog('aviso de pronto mostrado no jogo');
}

Object.assign(exports, { maybeShowReadyToast, page });
