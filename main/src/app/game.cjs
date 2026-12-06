'use strict';
/**
 * Everything that ties the app to one game (Path of Exile 1 in this copy): names, window, folders and site addresses.
 * Other modules read these values instead of writing the game name themselves.
 */

/** Game name as it appears in the window title, the install folder and Documents\My Games. */
const GAME_NAME = 'Path of Exile';
/** The game's window title is exactly "Path of Exile" (PoE2 is "Path of Exile 2", which must not match). */
const GAME_TITLE_RE = /^path of exile\s*$/i;
/** Another game of the series in the title or path (Path of Exile 2): never this game. */
const OTHER_GAME_RE = /path of exile 2|pathofexile2/i;

/** Install folders under Steam, GGG standalone and Epic. */
const STEAM_FOLDER = 'Path of Exile';
const GGG_FOLDER = 'Path of Exile';
const EPIC_FOLDER = 'PathOfExile';

/** Trade site API prefix (PoE1 uses /api/trade, PoE2 /api/trade2). */
const TRADE_API = '/api/trade';
/** PoE1 trade paths carry no realm segment (PC is the default); PoE2 needs "/poe2". */
const TRADE_REALM_PATH = '';
/** Realm query of /api/trade/fetch ('' = no parameter). */
const TRADE_FETCH_REALM = '';

/** poe.ninja section of this game. */
const NINJA_GAME = 'poe1';

/** Realm that the header of followed online loot filters of the OTHER game carries: those filters are skipped. */
const FILTER_OTHER_REALM = 'poe2';

/**
 * GitHub repository ("owner/name") whose Releases the updater checks. Empty = no update checks: this copy must never
 * offer the PoE2 app's releases. Fill in once the PoE1 copy has its own repository.
 */
const UPDATE_REPO = '';

/**
 * Features of the PoE2 app that do not work in PoE1 yet (their data or engine is PoE2's): always off, whatever the
 * saved config says. Same list as FEATURES_OFF in renderer/src/web/game.ts.
 *  - layouts: PoE2 area drawings; tree, pob: Path of Building 2; gems: PoB2 gem groups; stash: PoE2 stash tab grids;
 *    runes: runeshape rewards (PoE2 only).
 */
const FEATURES_OFF = ['layouts', 'gems', 'tree', 'stash', 'runes', 'pob'];

/** Copy of the config with the features of FEATURES_OFF turned off. */
function applyFeaturesOff(config) {
  const out = { ...(config || {}) };
  for (const k of FEATURES_OFF) out[k] = { ...(out[k] && typeof out[k] === 'object' ? out[k] : {}), enabled: false };
  return out;
}

module.exports = {
  FEATURES_OFF,
  applyFeaturesOff,
  GAME_NAME,
  GAME_TITLE_RE,
  OTHER_GAME_RE,
  STEAM_FOLDER,
  GGG_FOLDER,
  EPIC_FOLDER,
  TRADE_API,
  TRADE_REALM_PATH,
  TRADE_FETCH_REALM,
  NINJA_GAME,
  FILTER_OTHER_REALM,
  UPDATE_REPO,
};
