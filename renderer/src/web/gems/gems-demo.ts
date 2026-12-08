import type { Pob2GemInfo, PobBuildData, PobGemData, PobSkillGroup } from '../background/bridge';

// Sample PoE1 build for the browser test only (#/gems?demo=1).
const gem = (name: string, support: boolean, level: number | null, enabled = true): PobGemData => ({ name, support, enabled, level, quality: 0, gemId: '' });
const group = (label: string, gems: PobGemData[], source = ''): PobSkillGroup => ({ label, enabled: true, slot: '', source, gems });

export const DEMO_BUILD: PobBuildData = {
  profileId: 'demo',
  name: 'Demo',
  meta: { className: 'Ranger', ascendClassName: 'Deadeye', level: 72, targetVersion: '3_0' },
  treeSpecs: [],
  skillSets: [
    {
      id: 1,
      title: 'Leveling',
      active: false,
      groups: [
        group('', [gem('Lightning Arrow', false, 12), gem('Added Lightning Damage Support', true, 8), gem('Mirage Archer Support', true, 4)]),
        group('', [gem('Herald of Ice', false, 10)]),
      ],
    },
    {
      id: 2,
      title: 'Mapping',
      active: true,
      groups: [
        group('Main', [gem('Tornado Shot', false, 19), gem('Greater Multiple Projectiles Support', true, 18), gem('Mirage Archer Support', true, 16), gem('Pierce Support', true, 1, false)]),
        group('', [gem('Lightning Arrow', false, 16), gem('Mirage Archer Support', true, 14), gem('Increased Area of Effect Support', true, 12)]),
        group('Auras', [gem('Herald of Ice', false, 18), gem('Grace', false, 14)]),
        group('', [gem('Cast when Damage Taken Support', true, 1), gem('Frost Blades', false, 12)]),
        group('', [gem('Sniper’s Mark', false, 15)], 'Item:3:Some Unique'),
      ],
    },
  ],
};

const info = (support: boolean, color: Pob2GemInfo['color'], tags: string[]): Pob2GemInfo => ({ support, attribute: 'dex', color, gemType: '', tags, tier: 1, maxLevel: 20, family: '', gameId: '' });

export const DEMO_GEMS: Record<string, Pob2GemInfo> = {
  'Lightning Arrow': info(false, 'green', ['attack', 'projectile']),
  'Tornado Shot': info(false, 'green', ['attack', 'projectile']),
  'Herald of Ice': info(false, 'green', ['buff', 'persistent', 'herald']),
  Grace: info(false, 'green', ['buff', 'aura']),
  'Frost Blades': info(false, 'green', ['attack', 'melee']),
  'Added Lightning Damage Support': info(true, 'blue', ['support']),
  'Mirage Archer Support': info(true, 'green', ['support']),
  'Greater Multiple Projectiles Support': info(true, 'green', ['support']),
  'Pierce Support': info(true, 'green', ['support']),
  'Increased Area of Effect Support': info(true, 'blue', ['support']),
  'Cast when Damage Taken Support': info(true, 'red', ['support']),
};
