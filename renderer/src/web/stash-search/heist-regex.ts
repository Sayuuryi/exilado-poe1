// Heist contracts and blueprints search (PoE1). Texts checked on poedb.tw, en and pt:
//   "Contract: Bunker" / "Contrato: Abrigo", "Blueprint: Bunker" / "Planta: Abrigo", "Area Level: 68" / "Nível da Área: 68",
//   "Requires Lockpicking (Level 3)" (the job name is followed by its level, the first number after it in both languages).
// Tests: npm run test:regex.
import { atLeast } from './vendor-regex';
import { SEARCH_LIMIT } from './regex';

export type HeistLang = 'en' | 'pt';

export interface HeistName {
  id: string;
  en: string;
  pt: string;
  // Piece of the name that only this one has, in each client language.
  token: { en: string; pt: string };
}

export interface HeistPortal extends HeistName {
  target: { en: string; pt: string };
}

export const HEIST_TYPES: HeistName[] = [
  { id: 'contract', en: 'Contracts', pt: 'Contratos', token: { en: 'contract', pt: 'contrato' } },
  { id: 'blueprint', en: 'Blueprints', pt: 'Plantas', token: { en: 'blueprint', pt: 'planta' } },
];

const ARMS = { en: 'Enchanted Armaments', pt: 'Armamentos Encantados' };
const TRINKETS = { en: "Thieves' Trinkets or Currency", pt: 'Adornos de Ladrão ou Itens Monetários' };
const REPLICAS = { en: 'Replicas or Experimented Items', pt: 'Réplicas ou Itens Experimentais' };

// The place follows "Contract: " or "Blueprint: " on the item.
export const HEIST_PORTALS: HeistPortal[] = [
  { id: 'bunker', en: 'Bunker', pt: 'Abrigo', token: { en: ': bunker', pt: ': abrigo' }, target: ARMS },
  { id: 'records', en: 'Records Office', pt: 'Escritório de Registros', token: { en: ': records', pt: ': escrit' }, target: ARMS },
  { id: 'mansion', en: 'Mansion', pt: 'Mansão', token: { en: ': mansion', pt: ': mans' }, target: ARMS },
  { id: 'smuggler', en: "Smuggler's Den", pt: 'Covil do Contrabandista', token: { en: ': smuggler', pt: ': covil' }, target: TRINKETS },
  { id: 'repository', en: 'Repository', pt: 'Repositório', token: { en: ': repos', pt: ': repos' }, target: TRINKETS },
  { id: 'underbelly', en: 'Underbelly', pt: 'Entranhas', token: { en: ': underb', pt: ': entran' }, target: TRINKETS },
  { id: 'laboratory', en: 'Laboratory', pt: 'Laboratório', token: { en: ': labor', pt: ': labor' }, target: REPLICAS },
  { id: 'library', en: 'Prohibited Library', pt: 'Biblioteca Proibida', token: { en: ': prohib', pt: ': biblio' }, target: REPLICAS },
  { id: 'tunnels', en: 'Tunnels', pt: 'Túneis', token: { en: ': tunnel', pt: ': t.neis' }, target: REPLICAS },
];

export const HEIST_JOBS: HeistName[] = [
  { id: 'lockpicking', en: 'Lockpicking', pt: 'Arrombamento', token: { en: 'lockp', pt: 'arromb' } },
  { id: 'bruteforce', en: 'Brute Force', pt: 'Força Bruta', token: { en: 'brute', pt: 'a bruta' } },
  { id: 'perception', en: 'Perception', pt: 'Percepção', token: { en: 'percep', pt: 'percep' } },
  { id: 'demolition', en: 'Demolition', pt: 'Demolição', token: { en: 'demol', pt: 'demoli' } },
  { id: 'counter', en: 'Counter-Thaumaturgy', pt: 'Contrataumaturgia', token: { en: 'thaum', pt: 'taumat' } },
  { id: 'trap', en: 'Trap Disarmament', pt: 'Desarme de Armadilhas', token: { en: 'trap d', pt: 'desarme' } },
  { id: 'agility', en: 'Agility', pt: 'Agilidade', token: { en: 'agili', pt: 'agilid' } },
  { id: 'deception', en: 'Deception', pt: 'Trapaça', token: { en: 'decep', pt: 'trapa.a' } },
  { id: 'engineering', en: 'Engineering', pt: 'Engenharia', token: { en: 'engin', pt: 'engenh' } },
];

/** Highest job level a contract or blueprint asks for. */
export const HEIST_MAX_LEVEL = 5;

export interface HeistSelection {
  type: string; // '' = both
  portals: string[];
  // Job id → highest level wanted (0 = any level).
  jobs: Record<string, number>;
  mode: 'any' | 'all';
  minAreaLevel: number;
}

/** Job with a level at most `max`: the first number after the job name is its level. */
export function jobTerm(job: HeistName, max: number, lang: HeistLang): string {
  const t = job.token[lang];
  return max > 0 && max < HEIST_MAX_LEVEL ? `${t}\\D*[1-${max}]\\b` : t;
}

export function buildHeistRegex(sel: HeistSelection, lang: HeistLang): { terms: string[]; text: string; over: boolean } {
  const terms: string[] = [];
  const type = HEIST_TYPES.find((t) => t.id === sel.type);
  if (type) terms.push(type.token[lang]);
  const portals = HEIST_PORTALS.filter((p) => sel.portals.includes(p.id)).map((p) => p.token[lang]);
  if (portals.length) terms.push(portals.join('|'));
  const jobs = HEIST_JOBS.filter((j) => j.id in sel.jobs).map((j) => jobTerm(j, sel.jobs[j.id], lang));
  if (jobs.length) {
    if (sel.mode === 'all') terms.push(...jobs);
    else terms.push(jobs.join('|'));
  }
  if (sel.minAreaLevel > 0) terms.push(`${lang === 'pt' ? 'da .rea: ' : 'a level: '}${atLeast(sel.minAreaLevel)}`);
  const text = terms.map((t) => `"${t}"`).join(' ');
  return { terms, text, over: text.length > SEARCH_LIMIT };
}
