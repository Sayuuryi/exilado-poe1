// Browser test only: a sample followed build (Minha build, #/follow?demo=1, #/notice?demo=1). Tree ids match passive-tree/tree-demo.ts.
import type { FollowCardState, FollowNotice } from '../../../../../ipc/types';
import type { FollowBuild, FollowGem, FollowGroup, FollowItem, FollowStage } from '../../../../../ipc/models';

const DEMO_FOLLOW_ID = 'demo-ice-shot';

const gem = (name: string, support = false, level: number | null = null): FollowGem => ({ name, support, level, gameId: '' });
const group = (label: string, ...gems: FollowGem[]): FollowGroup => ({ label, enabled: true, gems });
const item = (slot: FollowItem['slot'], name: string, base: string, rarity: FollowItem['rarity'], mods: string[] = [], implicitCount = 0): FollowItem => ({
  slot,
  name,
  base,
  rarity,
  mods,
  implicitCount,
});

const TREE_1 = [10, 11, 12, 100, 101, 102, 109];
const TREE_2 = [...TREE_1, 13, 14, 15, 16, 110, 111, 112, 300, 301, 302];
const TREE_3 = [...TREE_2, 17, 18, 19, 20, 120, 121, 122, 129, 103, 104, 105, 200, 303, 304];
const TREE_4 = [...TREE_3, 21, 22, 23, 24, 113, 114, 115, 119, 123, 124, 305, 306, 307];
const tree = (nodes: number[]) => ({ version: 'demo', classId: 2, ascendClassId: 1, nodes });

function stage(id: string, title: string, start: Partial<Pick<FollowStage, 'level' | 'levelFrom' | 'act'>>, rest: Pick<FollowStage, 'groups' | 'tree' | 'items' | 'notes'>): FollowStage {
  return { id, title, level: null, levelFrom: null, act: null, userLevel: null, ...start, ...rest };
}

export function demoFollowBuild(en: boolean): FollowBuild {
  const t = (pt: string, eng: string) => (en ? eng : pt);
  const stages: FollowStage[] = [
    stage('s1', t('Ato 1', 'Act 1'), { level: 1, levelFrom: 'source' }, {
      groups: [group('', gem('Ice Shot', false, 3), gem('Pierce', true)), group('', gem('Blink Arrow', false, 2))],
      tree: tree(TREE_1),
      items: [item('weapon', 'Crude Bow', 'Crude Bow', 'normal'), item('body', 'Agile Shabby Jerkin', 'Shabby Jerkin', 'magic', ['+9% to Cold Resistance'])],
      notes: t('Use o primeiro arco que cair.\nPegue o Blink Arrow assim que puder.', 'Use the first bow that drops.\nGrab Blink Arrow as soon as you can.'),
    }),
    stage('s2', t('Ato 2', 'Act 2'), { act: 2, levelFrom: 'title' }, {
      groups: [
        group('', gem('Ice Shot', false, 8), gem('Pierce', true), gem('Cold Penetration', true), gem('Added Cold Damage', true)),
        group('', gem('Herald of Ice', false, 6)),
        group('', gem('Blink Arrow', false, 6), gem('Faster Attacks', true)),
      ],
      tree: tree(TREE_2),
      items: [
        item('weapon', 'Storm Thirst', 'Short Bow', 'rare', ['Adds 4 to 8 Cold Damage', '+12% increased Attack Speed', '+21 to Dexterity']),
        item('body', 'Agile Shabby Jerkin', 'Shabby Jerkin', 'magic', ['+9% to Cold Resistance']),
        item('gloves', 'Goathide Gloves', 'Goathide Gloves', 'normal'),
        item('ring1', 'Glacier Coil', 'Sapphire Ring', 'rare', ['+18% to Cold Resistance', '+14% to Fire Resistance', '+31 to maximum Life'], 1),
        item('belt', 'Heavy Belt of the Whelk', 'Heavy Belt', 'magic', ['+12% to Lightning Resistance']),
      ],
      notes: t(
        'Fique com resistência a fogo acima de 30% antes do chefe do ato.\n\nTroque o arco assim que achar um com dano de gelo. Velocidade nas botas vale mais que vida agora.',
        'Keep fire resistance above 30% before the act boss.\n\nSwap the bow as soon as you find one with cold damage. Movement speed on boots matters more than life right now.',
      ),
    }),
    stage('s3', t('Nível 33+ (Ato 4)', 'Level 33+ (Act 4)'), { level: 33, levelFrom: 'title', act: 4 }, {
      groups: [
        group('', gem('Ice Shot', false, 14), gem('Pierce', true), gem('Cold Penetration', true), gem('Added Cold Damage', true), gem('Hypothermia', true)),
        group('', gem('Barrage', false, 12), gem('Volley', true)),
        group('', gem('Herald of Ice', false, 12), gem('Mirage Archer', true)),
        group('', gem('Blink Arrow', false, 11)),
      ],
      tree: tree(TREE_3),
      items: [
        item('weapon', 'Gale Fletch', 'Recurve Bow', 'rare', ['Adds 11 to 19 Cold Damage', '+16% increased Attack Speed', '+1 to Level of all Projectile Skills']),
        item('body', 'Dusk Shell', 'Buckskin Tunic', 'rare', ['+64 to maximum Life', '+24% to Fire Resistance']),
        item('gloves', 'Goathide Gloves', 'Goathide Gloves', 'magic', ['+12% increased Attack Speed']),
        item('ring1', 'Glacier Coil', 'Sapphire Ring', 'rare', ['+18% to Cold Resistance', '+14% to Fire Resistance', '+31 to maximum Life'], 1),
        item('ring2', 'Ruby Ring', 'Ruby Ring', 'normal', ['+20% to Fire Resistance'], 1),
        item('amulet', 'Amber Amulet of Skill', 'Amber Amulet', 'magic', ['+12 to Strength', '+8% increased Attack Speed'], 1),
        item('belt', 'Heavy Belt of the Whelk', 'Heavy Belt', 'magic', ['+12% to Lightning Resistance']),
        item('boots', 'Fleet Boots', 'Goathide Boots', 'magic', ['20% increased Movement Speed']),
      ],
      notes: '',
    }),
    stage('s4', 'Endgame', {}, {
      groups: [
        group('', gem('Ice Shot', false, 19), gem('Pierce', true), gem('Cold Penetration', true), gem('Added Cold Damage', true), gem('Hypothermia', true), gem('Greater Multiple Projectiles', true)),
        group('', gem('Barrage', false, 18), gem('Volley', true), gem('Elemental Damage with Attacks', true)),
        group('', gem('Herald of Ice', false, 18), gem('Mirage Archer', true)),
        group('', gem('Grace', false, 16)),
        group('', gem('Blink Arrow', false, 16)),
      ],
      tree: tree(TREE_4),
      items: [
        item('weapon', 'Gale Fletch', 'Spine Bow', 'rare', ['Adds 24 to 41 Cold Damage', '+24% increased Attack Speed', '+2 to Level of all Projectile Skills']),
        item('offhand', 'Broadhead Arrow Quiver', 'Broadhead Arrow Quiver', 'magic', ['+40 to maximum Life']),
        item('helmet', 'Grim Visage', 'Lion Pelt', 'rare', ['+82 to maximum Life', '+30% to Cold Resistance']),
        item('body', 'Dusk Shell', 'Zodiac Leather', 'rare', ['+110 to maximum Life', '+35% to Fire Resistance', '+18% to Chaos Resistance']),
        item('gloves', 'Doom Grip', 'Eelskin Gloves', 'rare', ['Adds 6 to 11 Cold Damage to Attacks', '+14% increased Attack Speed']),
        item('ring1', 'Glacier Coil', 'Sapphire Ring', 'rare', ['+38% to Cold Resistance', '+34% to Fire Resistance', '+61 to maximum Life'], 1),
        item('ring2', 'Ember Band', 'Ruby Ring', 'rare', ['+40% to Fire Resistance', '+12% increased Attack Speed'], 1),
        item('amulet', 'Rune Charm', 'Lapis Amulet', 'rare', ['+2 to Level of all Projectile Skills', '+24 to Dexterity'], 1),
        item('belt', 'Heavy Belt of the Whelk', 'Heavy Belt', 'magic', ['+32% to Lightning Resistance']),
        item('boots', 'Fleet Boots', 'Two-Toned Boots', 'rare', ['30% increased Movement Speed', '+60 to maximum Life']),
        item('flask1', 'Divine Life Flask', 'Divine Life Flask', 'magic', []),
        item('flask2', 'Quicksilver Flask', 'Quicksilver Flask', 'normal', []),
      ],
      notes: t('Etapa sem nível: digite o nível em que você quer começar.', 'Stage without a level: type the level you want it to start at.'),
    }),
  ];
  return {
    format: 1,
    id: DEMO_FOLLOW_ID,
    name: 'Ice Shot',
    className: 'Ranger',
    ascendancy: 'Deadeye',
    source: { kind: 'ninja', url: 'https://poe.ninja/poe1/profile/Demo-0000/standard/character/Demo' },
    importedAt: Date.now(),
    notes: t('Build de exemplo para testar a tela no navegador.', 'Sample build to try the screen in the browser.'),
    stages,
  };
}

export function demoFollowCardState(en: boolean): FollowCardState {
  return { build: demoFollowBuild(en), current: 1, level: 17, starts: [1, 13, 33, null] };
}

export function demoFollowNotice(en: boolean): FollowNotice {
  return {
    buildName: 'Explosive Arrow Ballista',
    stageTitle: en ? 'Level 15 to 30' : 'Do 15 ao 30',
    level: 15,
    addedGems: ['Ballista Totem', 'Combustion', 'Swift Assembly', 'Greater Multiple Projectiles', 'Herald of Ash', 'Burning Damage', 'Faster Projectiles', 'Arrow Nova', 'Infused Channelling'],
    removedGems: ['Volley', 'Added Fire Damage'],
    addedNodes: 32,
    iconGem: 'Ballista Totem',
    fromLevel: 15,
    toLevel: 30,
    groups: [
      { skill: 'Herald of Ash', isNew: true, supports: [] },
      { skill: 'Explosive Arrow', isNew: false, supports: ['Ballista Totem', 'Combustion', 'Swift Assembly'] },
      { skill: 'Blink Arrow', isNew: false, supports: ['Faster Projectiles'] },
      { skill: 'Flame Dash', isNew: false, supports: ['Arrow Nova'] },
      { skill: 'Toxic Rain', isNew: false, supports: ['Greater Multiple Projectiles', 'Burning Damage'] },
      { skill: 'Wrath', isNew: false, supports: ['Infused Channelling'] },
      { skill: 'Grace', isNew: false, supports: ['Greater Multiple Projectiles'] },
    ],
  };
}
