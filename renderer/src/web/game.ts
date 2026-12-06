/**
 * Site addresses of the game this copy serves (Path of Exile 1). Screens build their links from here
 * instead of writing the game's paths themselves. The main process has the same values in main/src/app/game.cjs.
 */

/** Trade site search page, followed by the league and the search id (PoE1: /trade/search/{league}/{id}). */
export const TRADE_SEARCH_BASE = 'https://www.pathofexile.com/trade/search/';
/** Recognizes a trade search link pasted by the player. */
export const TRADE_SEARCH_URL_RE = /^https:\/\/(www\.)?pathofexile\.com\/trade\/search\//i;
/** poe.ninja economy pages. */
export const NINJA_ECONOMY_BASE = 'https://poe.ninja/poe1/economy';
/** Community wiki search. */
export const WIKI_SEARCH = 'https://www.poewiki.net/index.php?search=';
/** Game database pages (English). */
export const POEDB_BASE = 'https://poedb.tw/us/';

/**
 * Features of the PoE2 app that do not work in PoE1 yet: hidden here and always off in the main process
 * (FEATURES_OFF in main/src/app/game.cjs). Config sections: layouts, gems, tree, stash, runes, pob.
 */
export const FEATURES_OFF: ReadonlySet<string> = new Set(['layouts', 'gems', 'tree', 'stash', 'runes', 'pob']);
/** Top tabs not offered in PoE1 yet (PoB2 upgrader; guides and builds written for PoE2). */
export const NAV_OFF: ReadonlySet<string> = new Set(['/upgrader', '/guias', '/builds']);
/** Tools tabs not offered in PoE1 yet (PoE2 craft data; anoints with PoE2 emotions). */
export const TOOLS_OFF: ReadonlySet<string> = new Set(['craft', 'anoints']);
/** Regex categories not offered in PoE1 yet (waystones, tablets and relics are PoE2 items). */
export const REGEX_OFF: ReadonlySet<string> = new Set(['maps', 'tablet', 'relic']);
