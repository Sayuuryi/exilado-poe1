// Betrayal (Immortal Syndicate) rewards for the Tools tab (renderer/public/data/betrayal.json), from Exile-UI
// (MIT, data/english/Betrayal.json: per member and division, the normal reward first and the Ruthless one second).
// Usage: node dataParser/import-exileui-betrayal.mjs [path to Exile-UI]
// Portuguese: translated here; a reward without a translation stops the script, so a new one is never shown in English by mistake.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const exileUi = process.argv[2] || path.resolve(root, '..', '_referencia', 'Exile-UI');
const src = JSON.parse(fs.readFileSync(path.join(exileUi, 'data', 'english', 'Betrayal.json'), 'utf8'));
const out = path.join(root, 'renderer', 'public', 'data', 'betrayal.json');

const NAMES = {
  aisling: 'Aisling', cameria: 'Cameria', elreon: 'Elreon', gravicius: 'Gravicius', guff: 'Guff', haku: 'Haku', hillock: 'Hillock',
  it: 'It That Fled', janus: 'Janus', jorgin: 'Jorgin', korell: 'Korell', leo: 'Leo', riker: 'Riker', rin: 'Rin', tora: 'Tora',
  vagan: 'Vagan', vorici: 'Vorici',
};
const DIVISIONS = ['transportation', 'fortification', 'research', 'intervention'];

// Where the reward comes from (first line in Exile-UI).
const HEADS = {
  'allflame embers:': ['Allflame Embers', 'Brasas da Chama Eterna'],
  'crafting bench:': ['Crafting bench', 'Bancada'],
  'trapped chest:': ['Trapped chest', 'Baú com armadilha'],
};
const PT = {
  // Allflame embers
  cloister: 'Claustro', divine: 'Divino', flesh: 'Carne', gilded: 'Dourado', multitude: 'Multidão', resplendence: 'Resplendor',
  toads: 'Sapos', wildwood: 'Floresta Selvagem',
  // Crafting bench
  'ancient orb': 'Orbe Ancestral', 'breach ring': 'anel de Breach', 'chaos orb + fracture': 'Orbe do Caos + fraturar',
  'djinn vaal orb': 'Orbe Vaal do Djinn', 'eldritch implicit': 'implícito eldritch', essences: 'essências', gems: 'gemas',
  'influence exalts': 'Exaltados de influência', jewels: 'joias', 'reflecting mist': 'Névoa Refletiva', 'tainted orbs': 'orbes corrompidos',
  'tainted sockets': 'soquetes corrompidos', talisman: 'talismã', 'veiled chaos': 'Orbe do Caos Velado', 'veiled exalt': 'Orbe Exaltado Velado',
  // Trapped chest
  'delve gear': 'equipamento do Delve', 'div cards': 'cartas de adivinhação', 'enshrouded uniques': 'únicos amortalhados',
  'essence gear': 'equipamento com essência', 'foulborn uniques': 'únicos Foulborn', 'influenced gear': 'equipamento influenciado',
  'rare gear': 'equipamento raro', "soul core'd qual gems": 'gemas com qualidade e núcleo de alma', threads: 'segmentos',
  'unique amulets': 'amuletos únicos', 'unique axes': 'machados únicos', 'unique belts': 'cintos únicos', 'unique body armor': 'peitorais únicos',
  'unique boots': 'botas únicas', 'unique bows': 'arcos únicos', 'unique daggers + claws': 'adagas e garras únicas', 'unique gloves': 'luvas únicas',
  'unique helmets': 'elmos únicos', 'unique items': 'itens únicos', // also a whole reward (capitalized there)
  'unique maces': 'maças únicas', 'unique maps': 'mapas únicos',
  'unique rings': 'anéis únicos', 'unique sceptres/wands': 'cetros e varinhas únicos', 'unique shields': 'escudos únicos',
  'unique staves': 'cajados únicos', 'unique swords': 'espadas únicas', 'vaaled gear': 'equipamento vaal', 'vaaled uniques': 'únicos vaal',
  // Whole rewards
  'ancient orbs': 'Orbes Ancestrais',
  "apply jeweller's / chromes / fusings to your item": 'Aplica Joalheiro, Cromático ou Fusão no seu item',
  'currency stacks': 'Pilhas de moedas', 'div card stack': 'Pilha de cartas de adivinhação', 'double-veiled items': 'Itens com dois mods velados',
  'gold piles': 'Pilhas de ouro', 'originator maps': 'Mapas do Originador', 'qual. gems / facetor\'s lens': 'Gemas com qualidade ou Lente do Lapidador',
  'random currency': 'Moedas aleatórias', 'trade 1 div card for a random one': 'Troca 1 carta de adivinhação por uma aleatória',
  'unique strongbox': 'Caixa-forte única', 'unique vendor (gold prices)': 'Vendedor de únicos (preço em ouro)',
  // Short ones (item kind of a division)
  boots: 'botas', ring: 'anel', shield: 'escudo', gloves: 'luvas', helmet: 'elmo', amulet: 'amuleto', belt: 'cinto', weapon: 'arma',
  'body armour': 'peitoral', quiver: 'aljava',
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function translate(raw) {
  const lines = raw.split('\n').map((l) => l.trim());
  const head = HEADS[lines[0]];
  const tail = (head ? lines.slice(1) : lines).join(' ').replace(/ \/ /g, ' / ').replace(/\s+/g, ' ').trim();
  const pt = PT[tail];
  if (pt === undefined) throw new Error(`sem tradução: "${tail}"`);
  if (!head) return { en: cap(tail), pt: cap(pt) };
  return { en: `${head[0]}: ${tail}`, pt: `${head[1]}: ${pt}` };
}

const members = Object.entries(src)
  .filter(([id]) => id !== '_timestamp')
  .map(([id, m]) => ({
    id,
    name: NAMES[id] ?? cap(id),
    rewards: Object.fromEntries(DIVISIONS.map((d) => [d, translate(m.rewards[d][0])])),
  }));
fs.writeFileSync(out, JSON.stringify({ source: src._timestamp, members }, null, 1));
console.log(`betrayal: ${members.length} members (Exile-UI ${src._timestamp})`);
