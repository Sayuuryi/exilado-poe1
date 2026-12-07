import type { AnointData } from './anoint-logic';

/**
 * A few real recipes (PoB1 tree 3_30, PoE1 oils) so the tab can be looked at in the test browser (`ng serve`),
 * where the player's PoB cannot be read. The app always uses the recipes of the player's own Path of Building install.
 */
export const ANOINT_SAMPLES: readonly AnointData[] = [
  { id: 22535, name: 'Whispers of Doom', stats: ['You can apply an additional Curse'], recipe: ['Golden', 'Golden', 'Golden'] },
  { id: 55485, name: 'Constitution', stats: ['+20 to maximum Life', '10% increased maximum Life'], recipe: ['Teal', 'Violet', 'Golden'] },
  { id: 6799, name: 'Charisma', stats: ['16% increased Mana Reservation Efficiency of Skills', '6% increased effect of Non-Curse Auras from your Skills'], recipe: ['Opalescent', 'Golden', 'Golden'] },
  { id: 58218, name: 'Purity of Flesh', stats: ['8% increased maximum Energy Shield', '10% increased maximum Life', '+8% to Chaos Resistance'], recipe: ['Clear', 'Black', 'Silver'] },
  { id: 63921, name: 'Utmost Swiftness', stats: ['+40 to Dexterity', '8% increased Dexterity'], recipe: ['Sepia', 'Teal', 'Crimson'] },
  { id: 56716, name: 'Heart of Thunder', stats: ['30% increased Lightning Damage', 'Damage Penetrates 6% Lightning Resistance'], recipe: ['Sepia', 'Azure', 'Golden'] },
  { id: 29381, name: 'Ravenous Horde', stats: ['Minions have 30% increased Movement Speed', 'Minions have 30% chance to gain Onslaught for 4 seconds on Kill'], recipe: ['Verdant', 'Silver', 'Golden'] },
  { id: 26620, name: 'Corruption', stats: ['20% increased Effect of Withered'], recipe: ['Crimson', 'Black', 'Black'] },
  { id: 25970, name: 'Acrimony', stats: ['+15% to Damage over Time Multiplier'], recipe: ['Clear', 'Black', 'Black'] },
  { id: 34506, name: 'Golem Commander', stats: ['40% increased Effect of Buffs granted by your Golems', '+1 to maximum number of Summoned Golems'], recipe: ['Azure', 'Silver', 'Golden'] },
  { id: 19858, name: 'Herbalism', stats: ['10% increased maximum Life', '30% increased Flask Recovery rate'], recipe: ['Teal', 'Opalescent', 'Silver'] },
];
