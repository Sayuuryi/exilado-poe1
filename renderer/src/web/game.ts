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
