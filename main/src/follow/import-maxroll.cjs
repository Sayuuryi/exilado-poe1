'use strict';
// Maxroll planner → followed build. Each profile ("Leveling", "Endgame") splits into its sub-steps (Act1, Act2...) when it has them.
const model = require('./follow-model.cjs');
const common = require('./import-common.cjs');
const { pairStages } = require('./pob-follow.cjs');
const { HOSTS } = require('./import-input.cjs');
const { fail } = require('./follow-errors.cjs');

// PoE1 planners (maxroll.gg/poe/planner/<id>); the guide pages mark theirs with data-poe-profile.
const PLANNER_API = 'https://planners.maxroll.gg/profiles/poe/';
const RE_GUIDE_PROFILE = /data-poe-profile=["']([A-Za-z0-9_-]{1,80})["']/g;
const RE_GUIDE_PLANNER_LINK = /maxroll\.gg\/poe\/planner\/([A-Za-z0-9_-]{1,80})/g;
// A PoE1 guide embeds several planners (gem links, gear boxes); only the full one has profiles. Few are tried, in page order.
const MAX_GUIDE_PLANNERS = 6;
// Maxroll slot names that slotOf does not read; the second weapon set is left out like in PoB.
const SLOT_NAMES = {
  BodyArmour: 'Body Armour',
  Helm: 'Helmet',
  Offhand: 'Offhand',
  Weapon2: null,
  Offhand2: null,
};
const PLACEHOLDER_ITEM_NAME = 'New Item';

const arr = (v) => (Array.isArray(v) ? v : []);
const minLevel = (o) =>
  Number.isInteger(o?.buildMetadata?.minLevel) && o.buildMetadata.minLevel > 0
    ? o.buildMetadata.minLevel
    : null;

function gemOf(g) {
  const known = common.gemById(g?.id);
  return {
    name: known?.name || common.humanizeGameId(g?.id),
    support: known ? known.support : /SupportGem/.test(String(g?.id)),
    level: Number.isInteger(g?.level) && g.level > 0 ? g.level : null,
    gameId: String(g?.id || ''),
  };
}

function groupsOf(step) {
  return arr(step?.skills)
    .map((s) => ({
      label: '',
      enabled: true,
      gems: arr(s?.gems)
        .filter((g) => g?.id)
        .map(gemOf),
    }))
    .filter((g) => g.gems.length);
}

// The history is the order the points were taken; a PoE1 respec shows up as { remove: [ids] } and takes those points out.
function treeOf(variant) {
  const taken = new Set();
  for (const h of arr(variant?.history)) {
    if (h && typeof h === 'object' && Array.isArray(h.remove)) {
      for (const n of h.remove) taken.delete(Number(n));
      continue;
    }
    const n = typeof h === 'number' ? h : Number(h?.id);
    if (Number.isInteger(n) && n > 0) taken.add(n);
  }
  const nodes = [...taken];
  return nodes.length ? { version: '', nodes } : null;
}

// PoE1 planners name rare items with the author's labels ("Campaign", "Early") and keep bases as internal ids: only uniques carry a real name.
function itemsOf(variant, items) {
  const out = [];
  for (const [rawSlot, itemId] of Object.entries(variant?.items || {})) {
    const name = Object.hasOwn(SLOT_NAMES, rawSlot) ? SLOT_NAMES[rawSlot] : rawSlot;
    const slot = name ? model.slotOf(name) : null;
    const it = items?.[itemId];
    if (!slot || !it?.name || it.name === PLACEHOLDER_ITEM_NAME || it.rarity !== 'unique') continue;
    out.push({
      slot,
      name: String(it.name),
      base: '',
      rarity: String(it.rarity || ''),
      mods: [],
      implicitCount: 0,
    });
  }
  return out;
}

function profileNotes(profile) {
  const w = profile?.widgetNotes || {};
  return common.joinNotes([
    common.richText(w.skills),
    common.richText(w.passives),
    common.richText(w.equipment),
  ]);
}

// Older PoE1 planners have no profiles, only loose boxes (embeds): skill lists, passive trees and gear sets.
// Each skill list becomes a profile; a tree or gear set joins the list whose steps carry its name ("Early", "Mid"),
// the rest join the list that matched none (the leveling one). Leveling lists come first.
function profilesFromEmbeds(data) {
  const embeds = arr(data?.embeds);
  const skills = embeds.filter((e) => e?.type === 'skills' && arr(e.steps).length);
  if (!skills.length) return [];
  const passives = embeds.filter((e) => e?.type === 'passives');
  const trees = passives.flatMap((e) => arr(e.variants));
  const gear = embeds.filter((e) => e?.type === 'equipment').map((e) => ({ name: e.name, items: e.items }));
  const key = (v) => model.fold(String(v?.name || ''));
  const out = skills.map((e) => ({ embed: e, names: new Set(arr(e.steps).map(key)), trees: [], gear: [] }));
  const home = out.find((p) => ![...trees, ...gear].some((v) => p.names.has(key(v)))) || out[0];
  for (const v of trees) (out.find((p) => p.names.has(key(v))) || home).trees.push(v);
  for (const v of gear) (out.find((p) => p.names.has(key(v))) || home).gear.push(v);
  const leveling = (p) => (/level/i.test(String(p.embed.name || '')) ? 0 : 1);
  const tree = passives[0] || {};
  return out
    .sort((a, b) => leveling(a) - leveling(b))
    .map((p) => ({
      name: String(p.embed.name || ''),
      class: tree.charClass,
      ascendancy: tree.ascendancy,
      skills: { steps: p.embed.steps },
      passives: { variants: p.trees },
      equipment: { variants: p.gear },
    }));
}

function stagesOfProfile(profile, index, items) {
  const steps = arr(profile?.skills?.steps).map((s) => ({ ...s, title: String(s?.name || '') }));
  const trees = arr(profile?.passives?.variants).map((v) => ({
    ...v,
    title: String(v?.name || ''),
  }));
  const gear = arr(profile?.equipment?.variants).map((v) => ({
    ...v,
    title: String(v?.name || ''),
  }));
  const pairs =
    steps.length || trees.length || gear.length ? pairStages(steps, trees, gear) : [{ title: '' }];
  const name = String(profile?.name || '');
  return pairs.map((p, i) => {
    // The profile's level starts its first sub-step; the others use the equipment or skill step level.
    const level =
      i === 0
        ? (minLevel(profile) ?? minLevel(p.itemSet) ?? minLevel(p.skills))
        : (minLevel(p.itemSet) ?? minLevel(p.skills));
    const sub = pairs.length > 1 ? p.title : '';
    return model.makeStage({
      id: `${index + 1}.${i + 1}`,
      title: sub && name ? `${name}: ${sub}` : name || sub,
      level,
      groups: groupsOf(p.skills),
      tree: treeOf(p.spec),
      items: itemsOf(p.itemSet, items),
      notes: i === 0 ? profileNotes(profile) : '',
    });
  });
}

// PoE1 planners keep the class as its attributes ("Int") and the ascendancy by name ("Occultist").
const CLASS_BY_ATTR = { Str: 'Marauder', Dex: 'Ranger', Int: 'Witch', StrDex: 'Duelist', StrInt: 'Templar', DexInt: 'Shadow', StrDexInt: 'Scion' };
function classOf(profile) {
  return CLASS_BY_ATTR[String(profile?.class || '')] || '';
}
function ascendancyOf(profile) {
  const a = String(profile?.ascendancy || '');
  return /^[A-Za-z ]{1,40}$/.test(a) && a !== 'None' ? a : '';
}

// planner = the JSON from planners.maxroll.gg (its "data" is JSON text).
function buildFromMaxrollPlanner(planner, opts = {}) {
  let data = planner?.data;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      fail('invalid');
    }
  }
  const all = arr(data?.profiles);
  // The hidden profile is the author's working copy with every step: the visible ones are the guide.
  const shown = all.filter((p) => !p?.hidden);
  const profiles = shown.length ? shown : all.length ? all : profilesFromEmbeds(data);
  if (!profiles.length) fail('invalid');
  const stages = profiles.flatMap((p, i) => stagesOfProfile(p, i, data.items || {}));
  return model.makeBuild({
    id: opts.id,
    name: model.cleanTitle(planner?.name) || String(profiles[0]?.name || ''),
    className: classOf(profiles[0]),
    ascendancy: ascendancyOf(profiles[profiles.length - 1]),
    sourceKind: 'maxroll',
    sourceUrl: opts.sourceUrl,
    importedAt: opts.importedAt,
    stages,
  });
}

// The guide's own "open in planner" links come first; data-poe-profile also marks gem and item boxes from other builds.
function plannerIdsFromGuide(html) {
  const text = String(html || '');
  const ids = [...text.matchAll(RE_GUIDE_PLANNER_LINK), ...text.matchAll(RE_GUIDE_PROFILE)].map((m) => m[1]);
  return [...new Set(ids)].slice(0, MAX_GUIDE_PLANNERS);
}

function plannerIdFromGuide(html) {
  return plannerIdsFromGuide(html)[0] || null;
}

// 2 = full build (profiles), 1 = loose boxes with skills and a tree, 0 = a gem or gear box only.
function plannerScore(planner) {
  try {
    const data = typeof planner?.data === 'string' ? JSON.parse(planner.data) : planner?.data;
    if (arr(data?.profiles).length) return 2;
    const types = new Set(arr(data?.embeds).map((e) => e?.type));
    return types.has('skills') && types.has('passives') ? 1 : 0;
  } catch {
    return 0;
  }
}

// "https://www.maxroll.gg/poe/build-guides/x/?a" → "maxroll.gg/poe/build-guides/x".
const pageKey = (url) =>
  String(url || '')
    .toLowerCase()
    .replace(/^https?:\/\/(?:www\.)?/, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');

// A guide page also embeds planners of other guides; the leveling box of each planner names the guide it belongs to.
function belongsTo(planner, guideUrl) {
  try {
    const data = typeof planner?.data === 'string' ? JSON.parse(planner.data) : planner?.data;
    return arr(data?.embeds).some((e) => e?.type === 'leveling' && pageKey(e.overview?.fullGuideLink) === pageKey(guideUrl));
  } catch {
    return false;
  }
}

// "Holy Flame Totem Hierophant League Starter - POE Maxroll.gg" → "Holy Flame Totem Hierophant League Starter".
function guideTitle(html) {
  const m = /<meta property="og:title" content="([^"]{1,160})"/.exec(String(html || ''));
  const t = m ? m[1].replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/\s*[-|]\s*POE Maxroll\.gg\s*$/i, '').trim() : '';
  return t.length > 2 ? t : '';
}

const fetchPlanner = (deps, id) => deps.fetchJson(PLANNER_API + encodeURIComponent(id), { hosts: [HOSTS.maxrollPlanner] });

// Only on the player's request (Maxroll's terms forbid automated collection): one guide page and its planners, stopping at the first full one.
async function importMaxroll(target, opts, deps) {
  const sourceUrl = target.url;
  if (target.kind !== 'maxroll-guide') return buildFromMaxrollPlanner(await fetchPlanner(deps, target.id), { ...opts, sourceUrl });
  const html = await deps.fetchText(target.url, { hosts: [HOSTS.maxroll], accept: 'text/html' });
  // The guide title names the build better than the planner ("3.30", "KineticFusilladeNEW").
  const named = (planner) => ({ ...planner, name: opts.name || guideTitle(html) || planner?.name });
  let loose = null;
  for (const id of plannerIdsFromGuide(html)) {
    const planner = await fetchPlanner(deps, id);
    const score = plannerScore(planner);
    if (score === 2 || (score === 1 && belongsTo(planner, target.url))) return buildFromMaxrollPlanner(named(planner), { ...opts, sourceUrl });
    if (score === 1 && !loose) loose = planner;
  }
  if (!loose) fail('not-found');
  return buildFromMaxrollPlanner(named(loose), { ...opts, sourceUrl });
}

Object.assign(exports, { buildFromMaxrollPlanner, plannerIdFromGuide, plannerIdsFromGuide, importMaxroll });
