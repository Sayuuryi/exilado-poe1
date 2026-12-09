/**
 * Path of Exile 1 campaign: route, notes and permanent bonuses, in Portuguese and English side by side.
 * Written for this project. Area ids come from renderer/public/data/areas.json (Exile-UI, MIT); passive points,
 * respec points and the Book of Skill quests were checked against poedb.tw/us/Quest (2026-12).
 *
 * `node dataParser/build-poe1-campaign.mjs` writes guide.json, en/guide.json, campaign-bonuses.json and
 * en/campaign-bonuses.json from this file. Edit here, not in the JSON files.
 *
 * Step: [id, area, kind, target, [pt, en] title, extra]
 *   extra.notes: [[pt, en], ...]
 *   extra.rewards: [{ quest, items, from }] (items in English, as in game)
 *   extra.opt: [{ pt, en, items?, area?, reward? }]
 */

const BOOK = 'Book of Skill';

/** @type {Record<number, any[]>} */
export const ACTS = {
  1: [
    ['a1-01', '1_1_1', 'boss', '1_1_town', ['Derrote Hillock e siga para Lioneye\'s Watch', 'Defeat Hillock and head to Lioneye\'s Watch'], {
      notes: [['Pegue a arma no chão logo no começo da praia.', 'Pick up the weapon on the ground at the start of the beach.']],
    }],
    ['a1-02', '1_1_town', 'quest', '1_1_2', ['Fale com Tarkleigh e saia para The Coast', 'Talk to Tarkleigh and head out to The Coast'], {
      rewards: [{ quest: 'Enemy at the Gate', items: 'Skill Gem', from: 'Tarkleigh' }],
    }],
    ['a1-03', '1_1_2', 'travel', '1_1_3', ['Ative o waypoint e siga para Mud Flats', 'Activate the waypoint and head to Mud Flats'], {
      opt: [{ pt: 'Tidal Island: Hailrake (Mercy Mission)', en: 'Tidal Island: Hailrake (Mercy Mission)', items: 'Quicksilver Flask', area: '1_1_2a', reward: { quest: 'Mercy Mission', items: 'Quicksilver Flask', from: 'Nessa' } }],
    }],
    ['a1-04', '1_1_3', 'quest', '1_1_4_1', ['Pegue os 3 glifos nos ninhos de rhoa e abra Submerged Passage', 'Take the 3 glyphs from the rhoa nests and open Submerged Passage'], {
      notes: [['Os ninhos ficam perto da água; a porta fica no paredão.', 'The nests are near the water; the door is on the rock wall.']],
    }],
    ['a1-05', '1_1_4_1', 'travel', '1_1_5', ['Ative o waypoint e siga para The Ledge', 'Activate the waypoint and head to The Ledge'], {
      opt: [{ pt: 'Flooded Depths: The Deep Dweller', en: 'Flooded Depths: The Deep Dweller', items: BOOK, area: '1_1_4_0', reward: { quest: 'The Dweller of the Deep', items: BOOK, from: 'Tarkleigh' } }],
    }],
    ['a1-06', '1_1_5', 'travel', '1_1_6', ['Atravesse The Ledge até The Climb', 'Cross The Ledge to The Climb']],
    ['a1-07', '1_1_6', 'travel', '1_1_7_1', ['Suba The Climb até Lower Prison', 'Go up The Climb to Lower Prison']],
    ['a1-08', '1_1_7_1', 'travel', '1_1_7_2', ['Ative o waypoint e encontre Upper Prison', 'Activate the waypoint and find Upper Prison'], {
      notes: [['Aqui fica a primeira Trial of Ascendancy: faça agora para abrir o labirinto no ato 3.', 'The first Trial of Ascendancy is here: do it now to open the Labyrinth in act 3.']],
    }],
    ['a1-09', '1_1_7_2', 'boss', '1_1_town', ['Derrote Brutus e volte à cidade', 'Defeat Brutus and return to town']],
    ['a1-10', '1_1_town', 'quest', '1_1_8', ['Pegue as recompensas de Brutus e vá para Prisoner\'s Gate', 'Take the Brutus rewards and go to Prisoner\'s Gate'], {
      rewards: [
        { quest: 'The Caged Brute', items: 'Skill Gem', from: 'Tarkleigh' },
        { quest: 'The Caged Brute', items: 'Support Gem', from: 'Nessa' },
      ],
    }],
    ['a1-11', '1_1_8', 'travel', '1_1_9', ['Atravesse Prisoner\'s Gate até Ship Graveyard', 'Cross Prisoner\'s Gate to Ship Graveyard']],
    ['a1-12', '1_1_9', 'travel', '1_1_9a', ['Ative o waypoint e entre em Ship Graveyard Cave', 'Activate the waypoint and enter Ship Graveyard Cave']],
    ['a1-13', '1_1_9a', 'quest', '1_1_9', ['Pegue a Allflame com a Slave Girl', 'Take the Allflame from the Slave Girl']],
    ['a1-14', '1_1_9', 'boss', '1_1_town', ['Derrote Captain Fairgraves e volte à cidade', 'Defeat Captain Fairgraves and return to town']],
    ['a1-15', '1_1_town', 'quest', '1_1_11_1', ['Pegue o Book of Skill com Bestel e vá para Cavern of Wrath', 'Take the Book of Skill from Bestel and go to Cavern of Wrath'], {
      rewards: [{ quest: 'The Marooned Mariner', items: BOOK, from: 'Bestel' }],
    }],
    ['a1-16', '1_1_11_1', 'travel', '1_1_11_2', ['Ative o waypoint e siga para Cavern of Anger', 'Activate the waypoint and head to Cavern of Anger']],
    ['a1-17', '1_1_11_2', 'boss', '1_2_1', ['Derrote Merveil, the Siren, e siga para o ato 2', 'Defeat Merveil, the Siren, and move on to act 2'], {
      notes: [['A gema de Merveil (The Siren\'s Cadence) fica com Nessa: pegue quando voltar ao ato 1.', 'Merveil\'s gem (The Siren\'s Cadence) waits with Nessa: take it when you come back to act 1.']],
    }],
  ],
  2: [
    ['a2-01', '1_2_1', 'travel', '1_2_town', ['Siga até Forest Encampment', 'Head to Forest Encampment']],
    ['a2-02', '1_2_town', 'quest', '1_2_2', ['Fale com Greust e saia para Old Fields', 'Talk to Greust and head out to Old Fields']],
    ['a2-03', '1_2_2', 'travel', '1_2_3', ['Siga a estrada até The Crossroads', 'Follow the road to The Crossroads'], {
      opt: [{ pt: 'The Den: The Great White Beast', en: 'The Den: The Great White Beast', items: 'Quicksilver Flask', area: '1_2_2a' }],
    }],
    ['a2-04', '1_2_3', 'travel', '1_2_6_1', ['Ative o waypoint e entre em Chamber of Sins', 'Activate the waypoint and enter Chamber of Sins']],
    ['a2-05', '1_2_6_1', 'travel', '1_2_6_2', ['Ative o waypoint e desça para o segundo andar', 'Activate the waypoint and go down to the second level']],
    ['a2-06', '1_2_6_2', 'boss', '1_2_town', ['Faça a Trial of Ascendancy e derrote Fidelitas', 'Do the Trial of Ascendancy and defeat Fidelitas'], {
      notes: [['Pegue o Baleful Gem e volte à cidade.', 'Take the Baleful Gem and return to town.']],
    }],
    ['a2-07', '1_2_town', 'quest', '1_2_7', ['Entregue o Baleful Gem a Greust e vá para The Riverways', 'Hand the Baleful Gem to Greust and go to The Riverways'], {
      rewards: [{ quest: 'Intruders in Black', items: 'Skill Gem', from: 'Greust' }],
    }],
    ['a2-08', '1_2_7', 'travel', '1_2_9', ['Ative o waypoint e siga para Western Forest', 'Activate the waypoint and head to Western Forest']],
    ['a2-09', '1_2_9', 'boss', '1_2_10', ['Derrote Captain Arteri, quebre a Thaumetic Seal e entre em Weaver\'s Chambers', 'Defeat Captain Arteri, break the Thaumetic Seal and enter Weaver\'s Chambers'], {
      notes: [['Alira também fica nesta área: resolva agora ou na volta.', 'Alira is in this area too: deal with her now or on the way back.']],
    }],
    ['a2-10', '1_2_10', 'boss', '1_2_town', ['Derrote The Weaver e pegue o Maligaro\'s Spike', 'Defeat The Weaver and take Maligaro\'s Spike']],
    ['a2-11', '1_2_town', 'quest', '1_2_4', ['Entregue o Maligaro\'s Spike a Silk e vá para Broken Bridge', 'Hand Maligaro\'s Spike to Silk and go to Broken Bridge'], {
      rewards: [{ quest: 'Sharp and Cruel', items: 'Skill Gem', from: 'Silk' }],
    }],
    ['a2-12', '1_2_4', 'boss', '1_2_12', ['Resolva Kraityn em Broken Bridge', 'Deal with Kraityn in Broken Bridge'], {
      notes: [['Matar os três bandidos dá 1 ponto passivo; ajudar um deles dá o bônus dele.', 'Killing all three bandits gives 1 passive point; helping one gives their bonus.']],
    }],
    ['a2-13', '1_2_12', 'boss', '1_2_9', ['Resolva Oak em The Wetlands', 'Deal with Oak in The Wetlands']],
    ['a2-14', '1_2_9', 'boss', '1_2_town', ['Resolva Alira em Western Forest', 'Deal with Alira in Western Forest']],
    ['a2-15', '1_2_town', 'quest', '1_1_town', ['Fale com Eramir e vá ao ato 1 pelo waypoint', 'Talk to Eramir and take the waypoint to act 1']],
    ['a2-16', '1_1_town', 'quest', '1_2_3', ['Pegue o Book of Skill com Bestel e volte para The Crossroads', 'Take the Book of Skill from Bestel and go back to The Crossroads'], {
      rewards: [{ quest: 'The Way Forward', items: BOOK, from: 'Bestel' }],
      notes: [['Aproveite para pegar a gema de Merveil com Nessa.', 'Also take Merveil\'s gem from Nessa.']],
    }],
    ['a2-17', '1_2_3', 'travel', '1_2_15', ['Siga para Fellshrine Ruins', 'Head to Fellshrine Ruins']],
    ['a2-18', '1_2_15', 'travel', '1_2_5_1', ['Atravesse Fellshrine Ruins até The Crypt', 'Cross Fellshrine Ruins to The Crypt']],
    ['a2-19', '1_2_5_1', 'travel', '1_2_5_2', ['Faça a Trial of Ascendancy e desça para o segundo andar', 'Do the Trial of Ascendancy and go down to the second level']],
    ['a2-20', '1_2_5_2', 'quest', '1_2_town', ['Pegue o Golden Hand no altar e volte à cidade', 'Take the Golden Hand from the altar and return to town']],
    ['a2-21', '1_2_town', 'quest', '1_2_12', ['Entregue o Golden Hand a Yeena e vá para The Wetlands', 'Hand the Golden Hand to Yeena and go to The Wetlands'], {
      rewards: [{ quest: 'Through Sacred Ground', items: BOOK, from: 'Yeena' }],
    }],
    ['a2-22', '1_2_12', 'travel', '1_2_11', ['Abra as raízes e entre em Vaal Ruins', 'Clear the roots and enter Vaal Ruins']],
    ['a2-23', '1_2_11', 'travel', '1_2_8', ['Atravesse Vaal Ruins até Northern Forest', 'Cross Vaal Ruins to Northern Forest']],
    ['a2-24', '1_2_8', 'travel', '1_2_14_2', ['Siga até The Caverns', 'Head to The Caverns'], {
      opt: [{ pt: 'Dread Thicket', en: 'Dread Thicket', area: '1_2_13' }],
    }],
    ['a2-25', '1_2_14_2', 'travel', '1_2_14_3', ['Ative o waypoint e entre em Ancient Pyramid', 'Activate the waypoint and enter Ancient Pyramid']],
    ['a2-26', '1_2_14_3', 'boss', '1_3_1', ['Suba a pirâmide e derrote Vaal Oversoul', 'Climb the pyramid and defeat Vaal Oversoul']],
  ],
  3: [
    ['a3-01', '1_3_1', 'quest', '1_3_town', ['Salve Clarissa e siga para Sarn Encampment', 'Save Clarissa and head to Sarn Encampment']],
    ['a3-02', '1_3_town', 'quest', '1_3_2', ['Fale com Clarissa e saia para The Slums', 'Talk to Clarissa and head out to The Slums']],
    ['a3-03', '1_3_2', 'travel', '1_3_3_1', ['Encontre The Crematorium', 'Find The Crematorium']],
    ['a3-04', '1_3_3_1', 'boss', '1_3_town', ['Faça a Trial of Ascendancy, derrote Piety e pegue o Tolman\'s Bracelet', 'Do the Trial of Ascendancy, defeat Piety and take Tolman\'s Bracelet']],
    ['a3-05', '1_3_town', 'quest', '1_3_10_1', ['Entregue o bracelete a Clarissa e entre em The Sewers', 'Hand the bracelet to Clarissa and enter The Sewers'], {
      rewards: [{ quest: 'Lost in Love', items: 'Skill Gem', from: 'Maramoa' }],
      notes: [['Clarissa dá a Sewer Keys; a grade fica em The Slums.', 'Clarissa gives the Sewer Keys; the grating is in The Slums.']],
    }],
    ['a3-06', '1_3_10_1', 'quest', '1_3_5', ['Pegue os 3 bustos e siga para The Marketplace', 'Take the 3 busts and head to The Marketplace']],
    // Not optional: the normal Labyrinth needs all 6 trials of acts 1 to 3 (Exile-UI leveling guide, act 3).
    // The step stays in The Marketplace, on the route: with Trials hidden in the HUD it reads "Head to The Battlefront".
    ['a3-07', '1_3_5', 'travel', '1_3_7', ['Faça a Trial of Ascendancy (The Catacombs) e siga para The Battlefront', 'Do the Trial of Ascendancy (The Catacombs) and head to The Battlefront'], {
      notes: [
        ['Ative o waypoint desta área.', 'Activate the waypoint of this area.'],
        ['A entrada da trial fica nesta área; dentro, ela costuma estar num canto do mapa. Sem ela o Labirinto do ato 3 não abre.', 'The trial entrance is in this area; inside, it is usually in a corner of the map. Without it the act 3 Labyrinth stays closed.'],
      ],
    }],
    ['a3-08', '1_3_7', 'quest', '1_3_9', ['Ative o waypoint, pegue o Ribbon Spool e siga para The Docks', 'Activate the waypoint, take the Ribbon Spool and head to The Docks']],
    ['a3-09', '1_3_9', 'quest', '1_3_town', ['Pegue o Thaumetic Sulphite e volte à cidade', 'Take the Thaumetic Sulphite and return to town']],
    ['a3-10', '1_3_town', 'quest', '1_3_7', ['Entregue os bustos a Hargan e volte para The Battlefront', 'Hand the busts to Hargan and go back to The Battlefront'], {
      rewards: [{ quest: 'Victario\'s Secrets', items: BOOK, from: 'Hargan' }],
    }],
    ['a3-11', '1_3_7', 'travel', '1_3_8_1', ['Entre em Solaris Temple', 'Enter Solaris Temple']],
    ['a3-12', '1_3_8_1', 'travel', '1_3_8_2', ['Suba para o segundo andar', 'Go up to the second level']],
    ['a3-13', '1_3_8_2', 'quest', '1_3_10_1', ['Fale com Lady Dialla e pegue o Infernal Talc', 'Talk to Lady Dialla and take the Infernal Talc']],
    ['a3-14', '1_3_10_1', 'travel', '1_3_13', ['Queime o Undying Blockage e siga para Ebony Barracks', 'Burn the Undying Blockage and head to Ebony Barracks']],
    ['a3-15', '1_3_13', 'travel', '1_3_14_1', ['Ative o waypoint e entre em Lunaris Temple', 'Activate the waypoint and enter Lunaris Temple'], {
      opt: [{ pt: 'General Gravicius (Sever the Right Hand)', en: 'General Gravicius (Sever the Right Hand)', items: 'Skill Gem', reward: { quest: 'Sever the Right Hand', items: 'Skill Gem', from: 'Maramoa' } }],
    }],
    ['a3-16', '1_3_14_1', 'travel', '1_3_14_2', ['Siga para o segundo andar', 'Go to the second level']],
    ['a3-17', '1_3_14_2', 'boss', '1_3_town', ['Derrote Piety e pegue o Tower Key', 'Defeat Piety and take the Tower Key']],
    ['a3-18', '1_3_town', 'quest', '1_3_15', ['Pegue o Book of Skill com Grigor e vá para Imperial Gardens', 'Take the Book of Skill from Grigor and go to Imperial Gardens'], {
      rewards: [{ quest: 'Piety\'s Pets', items: BOOK, from: 'Grigor' }],
    }],
    ['a3-19', '1_3_15', 'travel', '1_3_18_1', ['Faça a Trial of Ascendancy e siga para Sceptre of God', 'Do the Trial of Ascendancy and head to Sceptre of God'], {
      opt: [{ pt: 'The Library: 4 Golden Pages para Siosa (compra de gemas)', en: 'The Library: 4 Golden Pages for Siosa (gem purchases)', area: '1_3_17_1' }],
    }],
    ['a3-20', '1_3_18_1', 'travel', '1_3_18_2', ['Suba até Upper Sceptre of God', 'Climb to Upper Sceptre of God']],
    ['a3-21', '1_3_18_2', 'boss', '1_4_1', ['Derrote Dominus no topo da torre e siga para o ato 4', 'Defeat Dominus at the top of the tower and move on to act 4'], {
      notes: [['Com as 6 Trials of Ascendancy dos atos 1 a 3, o Labirinto (Aspirants\' Plaza) já pode ser feito.', 'With the 6 Trials of Ascendancy of acts 1 to 3, the Labyrinth (Aspirants\' Plaza) is open.']],
    }],
  ],
  4: [
    ['a4-01', '1_4_1', 'travel', '1_4_town', ['Atravesse The Aqueduct até Highgate', 'Cross The Aqueduct to Highgate']],
    ['a4-02', '1_4_town', 'quest', '1_4_2', ['Fale com Oyun e saia para Dried Lake', 'Talk to Oyun and head out to Dried Lake']],
    ['a4-03', '1_4_2', 'boss', '1_4_town', ['Derrote Voll e pegue o Deshret\'s Banner', 'Defeat Voll and take Deshret\'s Banner']],
    ['a4-04', '1_4_town', 'quest', '1_4_3_1', ['Entregue a bandeira a Oyun e entre em The Mines', 'Hand the banner to Oyun and enter The Mines'], {
      rewards: [{ quest: 'Breaking the Seal', items: 'Skill Gem', from: 'Oyun' }],
    }],
    ['a4-05', '1_4_3_1', 'travel', '1_4_3_2', ['Desça para o segundo andar', 'Go down to the second level']],
    ['a4-06', '1_4_3_2', 'quest', '1_4_3_3', ['Liberte o espírito de Deshret e siga para Crystal Veins', 'Free Deshret\'s spirit and head to Crystal Veins']],
    ['a4-07', '1_4_3_3', 'travel', '1_4_4_1', ['Ative o waypoint, fale com Lady Dialla e entre em Kaom\'s Dream', 'Activate the waypoint, talk to Lady Dialla and enter Kaom\'s Dream']],
    ['a4-08', '1_4_4_1', 'travel', '1_4_4_3', ['Atravesse Kaom\'s Dream até Kaom\'s Stronghold', 'Cross Kaom\'s Dream to Kaom\'s Stronghold']],
    ['a4-09', '1_4_4_3', 'boss', '1_4_3_3', ['Derrote King Kaom e pegue o Eye of Fury', 'Defeat King Kaom and take the Eye of Fury']],
    ['a4-10', '1_4_3_3', 'travel', '1_4_5_1', ['Volte a Crystal Veins e entre em Daresso\'s Dream', 'Go back to Crystal Veins and enter Daresso\'s Dream']],
    ['a4-11', '1_4_5_1', 'travel', '1_4_5_2', ['Siga até Grand Arena', 'Head to Grand Arena']],
    ['a4-12', '1_4_5_2', 'boss', '1_4_town', ['Derrote Daresso e pegue o Eye of Desire', 'Defeat Daresso and take the Eye of Desire']],
    ['a4-13', '1_4_town', 'quest', '1_4_3_3', ['Pegue o Book of Skill com Tasuni e volte para Crystal Veins', 'Take the Book of Skill from Tasuni and go back to Crystal Veins'], {
      rewards: [{ quest: 'An Indomitable Spirit', items: BOOK, from: 'Tasuni' }],
    }],
    ['a4-14', '1_4_3_3', 'quest', '1_4_6_1', ['Coloque os dois olhos na estátua e entre em Belly of the Beast', 'Place both eyes in the statue and enter Belly of the Beast']],
    ['a4-15', '1_4_6_1', 'travel', '1_4_6_2', ['Siga para o segundo andar', 'Go to the second level']],
    ['a4-16', '1_4_6_2', 'boss', '1_4_6_3', ['Derrote Piety e siga para The Harvest', 'Defeat Piety and head to The Harvest']],
    ['a4-17', '1_4_6_3', 'boss', '1_4_7', ['Derrote Doedre, Maligaro e Shavronne, depois Malachai', 'Defeat Doedre, Maligaro and Shavronne, then Malachai'], {
      notes: [['Cada um guarda um órgão; com os três, o caminho até Malachai abre.', 'Each one guards an organ; with all three, the way to Malachai opens.']],
    }],
    ['a4-18', '1_4_7', 'travel', '1_5_1', ['Suba The Ascent até o ato 5', 'Climb The Ascent to act 5']],
  ],
  5: [
    ['a5-01', '1_5_1', 'boss', '1_5_town', ['Derrote Overseer Krow e siga para Overseer\'s Tower', 'Defeat Overseer Krow and head to Overseer\'s Tower']],
    ['a5-02', '1_5_town', 'quest', '1_5_2', ['Fale com Lani e saia para Control Blocks', 'Talk to Lani and head out to Control Blocks']],
    ['a5-03', '1_5_2', 'boss', '1_5_3', ['Derrote Justicar Casticus, pegue o Miasmeter e siga para Oriath Square', 'Defeat Justicar Casticus, take the Miasmeter and head to Oriath Square']],
    ['a5-04', '1_5_3', 'travel', '1_5_town', ['Ative o waypoint e volte à cidade', 'Activate the waypoint and return to town']],
    ['a5-05', '1_5_town', 'quest', '1_5_4', ['Entregue o Miasmeter a Vilenta e vá para Templar Courts', 'Hand the Miasmeter to Vilenta and go to Templar Courts'], {
      rewards: [{ quest: 'In Service to Science', items: BOOK, from: 'Vilenta' }],
    }],
    ['a5-06', '1_5_4', 'travel', '1_5_5', ['Ative o waypoint e siga para Chamber of Innocence', 'Activate the waypoint and head to Chamber of Innocence']],
    ['a5-07', '1_5_5', 'boss', '1_5_4b', ['Derrote High Templar Avarius e siga para Torched Courts', 'Defeat High Templar Avarius and head to Torched Courts']],
    ['a5-08', '1_5_4b', 'travel', '1_5_3b', ['Atravesse Torched Courts até Ruined Square', 'Cross Torched Courts to Ruined Square']],
    ['a5-09', '1_5_3b', 'travel', '1_5_7', ['Ative o waypoint e entre em The Reliquary', 'Activate the waypoint and enter The Reliquary'], {
      opt: [{ pt: 'Utula (The King\'s Feast)', en: 'Utula (The King\'s Feast)', items: 'Skill Gem' }],
    }],
    ['a5-10', '1_5_7', 'quest', '1_5_3b', ['Pegue os 3 tormentos de Kitava', 'Take Kitava\'s 3 torments']],
    ['a5-11', '1_5_3b', 'travel', '1_5_6', ['Entre em The Ossuary', 'Enter The Ossuary']],
    ['a5-12', '1_5_6', 'quest', '1_5_town', ['Pegue a Sign of Purity e volte à cidade', 'Take the Sign of Purity and return to town']],
    ['a5-13', '1_5_town', 'quest', '1_5_8', ['Entregue os tormentos a Lani e vá para Cathedral Rooftop', 'Hand the torments to Lani and go to Cathedral Rooftop'], {
      rewards: [{ quest: 'Kitava\'s Torments', items: BOOK, from: 'Lani' }],
    }],
    ['a5-14', '1_5_8', 'boss', '2_6_town', ['Derrote Kitava, the Insatiable', 'Defeat Kitava, the Insatiable'], {
      notes: [['Depois dele, todas as suas resistências (elementais e caos) caem 30%. Reforce o equipamento antes do ato 6.', 'After him, all your resistances (elemental and chaos) drop by 30%. Upgrade your gear before act 6.']],
    }],
  ],
  6: [
    ['a6-01', '2_6_town', 'quest', '2_6_2', ['Fale com Lilly Roth e saia para The Coast', 'Talk to Lilly Roth and head out to The Coast'], {
      opt: [{ pt: 'Twilight Strand: limpe a praia para Lilly', en: 'Twilight Strand: clear the beach for Lilly', items: 'Skill Gem', area: '2_6_1' }],
    }],
    ['a6-02', '2_6_2', 'travel', '2_6_4', ['Siga para Mud Flats', 'Head to Mud Flats'], {
      opt: [{ pt: 'Tidal Island', en: 'Tidal Island', area: '2_6_3' }],
    }],
    ['a6-03', '2_6_4', 'travel', '2_6_5', ['Siga para Karui Fortress', 'Head to Karui Fortress']],
    ['a6-04', '2_6_5', 'boss', '2_6_6', ['Derrote Tukohama e siga para The Ridge', 'Defeat Tukohama and head to The Ridge']],
    ['a6-05', '2_6_6', 'travel', '2_6_7_1', ['Atravesse The Ridge até Lower Prison', 'Cross The Ridge to Lower Prison']],
    ['a6-06', '2_6_7_1', 'travel', '2_6_7_2', ['Faça a Trial of Ascendancy e siga para Shavronne\'s Tower', 'Do the Trial of Ascendancy and head to Shavronne\'s Tower']],
    ['a6-07', '2_6_7_2', 'boss', '2_6_8', ['Derrote Shavronne e Brutus no alto da torre', 'Defeat Shavronne and Brutus at the top of the tower']],
    ['a6-08', '2_6_8', 'boss', '2_6_9', ['Derrote Abberath e siga para Western Forest', 'Defeat Abberath and head to Western Forest']],
    ['a6-09', '2_6_9', 'travel', '2_6_10', ['Siga para The Riverways', 'Head to The Riverways']],
    ['a6-10', '2_6_10', 'travel', '2_6_11', ['Ative o waypoint e siga para The Wetlands', 'Activate the waypoint and head to The Wetlands']],
    ['a6-11', '2_6_11', 'boss', '2_6_10', ['Derrote Ryslatha, the Puppet Mistress', 'Defeat Ryslatha, the Puppet Mistress']],
    ['a6-12', '2_6_10', 'travel', '2_6_12', ['Volte para The Riverways e siga para Southern Forest', 'Go back to The Riverways and head to Southern Forest']],
    ['a6-13', '2_6_12', 'travel', '2_6_13', ['Siga para Cavern of Anger', 'Head to Cavern of Anger']],
    ['a6-14', '2_6_13', 'travel', '2_6_14', ['Atravesse a caverna até The Beacon', 'Cross the cavern to The Beacon']],
    ['a6-15', '2_6_14', 'quest', '2_6_15', ['Acenda o farol e navegue até Brine King\'s Reef', 'Light the beacon and sail to Brine King\'s Reef']],
    ['a6-16', '2_6_15', 'boss', '2_7_1', ['Derrote Tsoagoth, the Brine King', 'Defeat Tsoagoth, the Brine King'], {
      // Exile-UI leveling guide: "select pantheons" right after Tsoagoth, back in Lioneye's Watch.
      notes: [['Volte para Lioneye\'s Watch pelo portal e escolha o Panteão (tecla do Panteão no jogo) antes de ir ao ato 7.', 'Take the portal back to Lioneye\'s Watch and pick your Pantheon (the Pantheon key in game) before going to act 7.']],
    }],
  ],
  7: [
    ['a7-01', '2_7_1', 'travel', '2_7_town', ['Atravesse Broken Bridge até Bridge Encampment', 'Cross Broken Bridge to Bridge Encampment']],
    ['a7-02', '2_7_town', 'quest', '2_7_2', ['Fale com os NPCs e saia para The Crossroads', 'Talk to the NPCs and head out to The Crossroads']],
    ['a7-03', '2_7_2', 'travel', '2_7_3', ['Ative o waypoint e siga para Fellshrine Ruins', 'Activate the waypoint and head to Fellshrine Ruins']],
    ['a7-04', '2_7_3', 'travel', '2_7_4', ['Atravesse Fellshrine Ruins até The Crypt', 'Cross Fellshrine Ruins to The Crypt']],
    ['a7-05', '2_7_4', 'quest', '2_7_2', ['Faça a Trial of Ascendancy e pegue o Maligaro\'s Map', 'Do the Trial of Ascendancy and take Maligaro\'s Map']],
    ['a7-06', '2_7_2', 'travel', '2_7_5_1', ['Volte para The Crossroads e entre em Chamber of Sins', 'Go back to The Crossroads and enter Chamber of Sins']],
    ['a7-07', '2_7_5_1', 'travel', '2_7_5_2', ['Use o mapa em Maligaro\'s Sanctum ou desça para o segundo andar', 'Use the map for Maligaro\'s Sanctum or go down to the second level'], {
      opt: [{ pt: 'Maligaro\'s Sanctum: Maligaro', en: 'Maligaro\'s Sanctum: Maligaro', area: '2_7_5_map' }],
    }],
    ['a7-08', '2_7_5_2', 'travel', '2_7_6', ['Faça a Trial of Ascendancy e siga para The Den', 'Do the Trial of Ascendancy and head to The Den']],
    ['a7-09', '2_7_6', 'travel', '2_7_7', ['Atravesse The Den até Ashen Fields', 'Cross The Den to Ashen Fields']],
    ['a7-10', '2_7_7', 'boss', '2_7_8', ['Derrote Ralakesh e siga para Northern Forest', 'Defeat Ralakesh and head to Northern Forest']],
    ['a7-11', '2_7_8', 'travel', '2_7_9', ['Ative o waypoint e entre em Dread Thicket', 'Activate the waypoint and enter Dread Thicket']],
    ['a7-12', '2_7_9', 'boss', '2_7_8', ['Derrote Gruthkul, Mother of Despair', 'Defeat Gruthkul, Mother of Despair']],
    ['a7-13', '2_7_8', 'travel', '2_7_10', ['Siga para The Causeway', 'Head to The Causeway']],
    ['a7-14', '2_7_10', 'quest', '2_7_11', ['Pegue Kishara\'s Star e siga para Vaal City', 'Take Kishara\'s Star and head to Vaal City'], {
      notes: [['Entregue a estrela a Weylam Roth na cidade quando puder.', 'Hand the star to Weylam Roth in town when you can.']],
      rewards: [{ quest: 'Kishara\'s Star', items: BOOK, from: 'Weylam Roth' }],
    }],
    ['a7-15', '2_7_11', 'travel', '2_7_12_1', ['Entre em Temple of Decay', 'Enter Temple of Decay']],
    ['a7-16', '2_7_12_1', 'travel', '2_7_12_2', ['Desça para o segundo andar', 'Go down to the second level']],
    ['a7-17', '2_7_12_2', 'boss', '2_8_1', ['Derrote Arakaali, Spinner of Shadows', 'Defeat Arakaali, Spinner of Shadows']],
  ],
  8: [
    ['a8-01', '2_8_1', 'travel', '2_8_town', ['Atravesse Sarn Ramparts até Sarn Encampment', 'Cross Sarn Ramparts to Sarn Encampment']],
    ['a8-02', '2_8_town', 'quest', '2_8_2_1', ['Fale com os NPCs e entre em Toxic Conduits', 'Talk to the NPCs and enter Toxic Conduits']],
    ['a8-03', '2_8_2_1', 'travel', '2_8_2_2', ['Siga para Doedre\'s Cesspool', 'Head to Doedre\'s Cesspool']],
    ['a8-04', '2_8_2_2', 'boss', '2_8_3', ['Derrote Doedre e siga para Grand Promenade', 'Defeat Doedre and head to Grand Promenade']],
    ['a8-05', '2_8_3', 'travel', '2_8_5', ['Ative o waypoint e entre em Bath House', 'Activate the waypoint and enter Bath House']],
    ['a8-06', '2_8_5', 'travel', '2_8_4', ['Faça a Trial of Ascendancy e siga para High Gardens', 'Do the Trial of Ascendancy and head to High Gardens']],
    ['a8-07', '2_8_4', 'boss', '2_8_6', ['Derrote Yugul e siga para Lunaris Concourse', 'Defeat Yugul and head to Lunaris Concourse']],
    ['a8-08', '2_8_6', 'travel', '2_8_7_1_', ['Entre em Lunaris Temple', 'Enter Lunaris Temple']],
    ['a8-09', '2_8_7_1_', 'travel', '2_8_7_2', ['Siga para o segundo andar', 'Go to the second level']],
    ['a8-10', '2_8_7_2', 'boss', '2_8_8', ['Derrote Dawn, Harbinger of Solaris', 'Defeat Dawn, Harbinger of Solaris'], {
      notes: [['Depois, use o waypoint para Grand Promenade e siga para The Quay.', 'Then take the waypoint to Grand Promenade and head to The Quay.']],
    }],
    ['a8-11', '2_8_8', 'quest', '2_8_9', ['Pegue o Ankh of Eternity e siga para Grain Gate', 'Take the Ankh of Eternity and head to Grain Gate'], {
      notes: [['Entregue o Ankh a Clarissa na cidade quando puder.', 'Hand the Ankh to Clarissa in town when you can.']],
      rewards: [{ quest: 'Love is Dead', items: BOOK, from: 'Clarissa' }],
    }],
    ['a8-12', '2_8_9', 'boss', '2_8_10', ['Derrote a Gemling Legion e siga para Imperial Fields', 'Defeat the Gemling Legion and head to Imperial Fields']],
    ['a8-13', '2_8_10', 'travel', '2_8_11', ['Siga para Solaris Concourse', 'Head to Solaris Concourse']],
    ['a8-14', '2_8_11', 'travel', '2_8_12_1', ['Ative o waypoint e entre em Solaris Temple', 'Activate the waypoint and enter Solaris Temple']],
    ['a8-15', '2_8_12_1', 'travel', '2_8_12_2', ['Siga para o segundo andar', 'Go to the second level']],
    ['a8-16', '2_8_12_2', 'boss', '2_8_13', ['Derrote Dusk, Harbinger of Lunaris', 'Defeat Dusk, Harbinger of Lunaris']],
    ['a8-17', '2_8_13', 'boss', '2_9_1', ['Derrote Solaris e Lunaris em Harbour Bridge', 'Defeat Solaris and Lunaris on Harbour Bridge']],
  ],
  9: [
    ['a9-01', '2_9_1', 'travel', '2_9_town', ['Atravesse Blood Aqueduct até Highgate', 'Cross Blood Aqueduct to Highgate']],
    ['a9-02', '2_9_town', 'quest', '2_9_2', ['Fale com Sin e saia para The Descent', 'Talk to Sin and head out to The Descent']],
    ['a9-03', '2_9_2', 'travel', '2_9_3', ['Desça até Vastiri Desert', 'Go down to Vastiri Desert']],
    ['a9-04', '2_9_3', 'quest', '2_9_4', ['Ative o waypoint, pegue a Storm Blade e siga para The Oasis', 'Activate the waypoint, take the Storm Blade and head to The Oasis']],
    ['a9-05', '2_9_4', 'boss', '2_9_5', ['Derrote Shakari e siga para The Foothills', 'Defeat Shakari and head to The Foothills']],
    ['a9-06', '2_9_5', 'travel', '2_9_6', ['Ative o waypoint e entre em Boiling Lake', 'Activate the waypoint and enter Boiling Lake']],
    ['a9-07', '2_9_6', 'boss', '2_9_5', ['Derrote The Basilisk e pegue a Basilisk Acid', 'Defeat The Basilisk and take the Basilisk Acid']],
    ['a9-08', '2_9_5', 'travel', '2_9_7', ['Volte para The Foothills e entre em The Tunnel', 'Go back to The Foothills and enter The Tunnel']],
    ['a9-09', '2_9_7', 'travel', '2_9_8', ['Faça a Trial of Ascendancy e siga para The Quarry', 'Do the Trial of Ascendancy and head to The Quarry']],
    ['a9-10', '2_9_8', 'boss', '2_9_9', ['Derrote Garukhan e siga para The Refinery', 'Defeat Garukhan and head to The Refinery']],
    ['a9-11', '2_9_9', 'boss', '2_9_town', ['Derrote General Adus e pegue o Trarthan Powder', 'Defeat General Adus and take the Trarthan Powder']],
    ['a9-12', '2_9_town', 'quest', '2_9_10_1', ['Entregue os itens a Sin e entre em Belly of the Beast', 'Hand the items to Sin and enter Belly of the Beast']],
    ['a9-13', '2_9_10_1', 'travel', '2_9_10_2', ['Siga até Rotting Core', 'Head to Rotting Core']],
    ['a9-14', '2_9_10_2', 'boss', '2_10_town', ['Derrote The Depraved Trinity', 'Defeat The Depraved Trinity']],
  ],
  10: [
    ['a10-01', '2_10_town', 'quest', '2_10_1', ['Fale com Lani e saia para Cathedral Rooftop', 'Talk to Lani and head out to Cathedral Rooftop']],
    ['a10-02', '2_10_1', 'boss', '2_10_2', ['Salve Bannon e derrote Plaguewing', 'Save Bannon and defeat Plaguewing']],
    ['a10-03', '2_10_2', 'travel', '2_10_3', ['Ative o waypoint e siga para Torched Courts', 'Activate the waypoint and head to Torched Courts']],
    ['a10-04', '2_10_3', 'travel', '2_10_4', ['Siga para Desecrated Chambers', 'Head to Desecrated Chambers']],
    ['a10-05', '2_10_4', 'boss', '2_10_2', ['Derrote Avarius e pegue o Staff of Purity', 'Defeat Avarius and take the Staff of Purity']],
    ['a10-06', '2_10_2', 'travel', '2_10_7', ['Volte para Ravaged Square e entre em Control Blocks', 'Go back to Ravaged Square and enter Control Blocks'], {
      opt: [
        { pt: 'The Reliquary: No Love for Old Ghosts', en: 'The Reliquary: No Love for Old Ghosts', area: '2_10_8' },
      ],
    }],
    ['a10-07', '2_10_7', 'boss', '2_10_town', ['Derrote Vilenta e volte à cidade', 'Defeat Vilenta and return to town']],
    ['a10-08', '2_10_town', 'quest', '2_10_2', ['Pegue o Book of Skill com Lani e volte a Ravaged Square pelo waypoint', 'Take the Book of Skill from Lani and take the waypoint back to Ravaged Square'], {
      rewards: [{ quest: 'Vilenta\'s Vengeance', items: BOOK, from: 'Lani' }],
    }],
    // Not optional: the last trial of the Merciless Labyrinth (Exile-UI leveling guide, act 10).
    // The step stays in Ravaged Square, on the route: with Trials hidden in the HUD it reads "Head to The Canals".
    ['a10-08t', '2_10_2', 'travel', '2_10_5', ['Faça a Trial of Ascendancy (The Ossuary) e siga para The Canals', 'Do the Trial of Ascendancy (The Ossuary) and head to The Canals'], {
      notes: [['As duas entradas ficam nesta área. É a última trial do Labirinto impiedoso; as outras duas são as dos atos 8 e 9.', 'Both entrances are in this area. It is the last trial of the Merciless Labyrinth; the other two are in acts 8 and 9.']],
    }],
    ['a10-09', '2_10_5', 'travel', '2_10_6', ['Atravesse The Canals até Feeding Trough', 'Cross The Canals to Feeding Trough']],
    ['a10-10', '2_10_6', 'boss', '2_11_endgame_town', ['Derrote Kitava, the Destroyer', 'Defeat Kitava, the Destroyer'], {
      notes: [['Mais −30% em todas as resistências depois dele (−60% no total). Use o Book of Skill que ele deixa (2 pontos).', 'Another −30% to all resistances after him (−60% in total). Use the Book of Skill he drops (2 points).']],
    }],
  ],
};

/**
 * Permanent campaign bonuses. `area` links the bonus to the guide step in that area (same act).
 * Category `respec` is PoE1's second counter (passive respec points); `resist` with a negative value is the penalty.
 */
export const BONUSES = [
  { act: 1, cat: 'passive', value: 1, area: '1_1_4_0', where: 'Flooded Depths', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote The Deep Dweller e fale com Tarkleigh (The Dweller of the Deep).', 'Defeat The Deep Dweller and talk to Tarkleigh (The Dweller of the Deep).'] },
  { act: 1, cat: 'passive', value: 1, area: '1_1_9', where: 'Ship Graveyard', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Captain Fairgraves e fale com Bestel (The Marooned Mariner).', 'Defeat Captain Fairgraves and talk to Bestel (The Marooned Mariner).'] },
  { act: 2, cat: 'passive', value: 1, area: '1_1_town', where: "Lioneye's Watch", title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Captain Arteri, quebre a Thaumetic Seal e fale com Bestel no ato 1 (The Way Forward).', 'Defeat Captain Arteri, break the Thaumetic Seal and talk to Bestel in act 1 (The Way Forward).'] },
  { act: 2, cat: 'passive', value: 1, area: '1_2_5_2', where: 'The Crypt', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue o Golden Hand no altar e entregue a Yeena (Through Sacred Ground).', 'Take the Golden Hand from the altar and hand it to Yeena (Through Sacred Ground).'] },
  { act: 2, cat: 'respec', value: 2, area: '1_2_5_2', where: 'The Crypt', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Yeena (Through Sacred Ground).', 'They come with Yeena\'s Book of Skill (Through Sacred Ground).'] },
  { act: 2, cat: 'choice', area: '1_2_town', where: 'Forest Encampment', title: ['Bandidos: ponto passivo ou bônus', 'Bandits: passive point or bonus'], how: ['Resolva Kraityn, Oak e Alira e fale com Eramir (Deal with the Bandits).', 'Deal with Kraityn, Oak and Alira and talk to Eramir (Deal with the Bandits).'], options: [['Matar os três: +1 ponto passivo', 'Kill all three: +1 passive point'], ['Ajudar Alira, Kraityn ou Oak: o bônus de quem você ajudar', 'Help Alira, Kraityn or Oak: the bonus of the one you help']] },
  { act: 3, cat: 'passive', value: 1, area: '1_3_10_1', where: 'The Sewers', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue os 3 bustos em The Sewers e entregue a Hargan (Victario\'s Secrets).', 'Take the 3 busts in The Sewers and hand them to Hargan (Victario\'s Secrets).'] },
  { act: 3, cat: 'respec', value: 2, area: '1_3_10_1', where: 'The Sewers', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Hargan (Victario\'s Secrets).', 'They come with Hargan\'s Book of Skill (Victario\'s Secrets).'] },
  { act: 3, cat: 'passive', value: 1, area: '1_3_14_2', where: 'Lunaris Temple', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Piety em Lunaris Temple e fale com Grigor (Piety\'s Pets).', 'Defeat Piety in Lunaris Temple and talk to Grigor (Piety\'s Pets).'] },
  { act: 3, cat: 'choice', area: '1_3_18_2', atEnd: true, where: "Aspirants' Plaza", title: ['Labirinto: 2 pontos de ascendência', 'Labyrinth: 2 ascendancy points'], how: ['Com as 6 Trials of Ascendancy dos atos 1 a 3, complete o Labirinto normal e escolha sua ascendência.', 'With the 6 Trials of Ascendancy of acts 1 to 3, complete the normal Labyrinth and choose your ascendancy.'] },
  { act: 4, cat: 'passive', value: 1, area: '1_4_3_2', where: 'The Mines', title: ['+1 ponto passivo', '+1 passive point'], how: ['Liberte o espírito de Deshret e fale com Tasuni (An Indomitable Spirit).', 'Free Deshret\'s spirit and talk to Tasuni (An Indomitable Spirit).'] },
  { act: 4, cat: 'respec', value: 2, area: '1_4_3_2', where: 'The Mines', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Tasuni (An Indomitable Spirit).', 'They come with Tasuni\'s Book of Skill (An Indomitable Spirit).'] },
  { act: 5, cat: 'passive', value: 1, area: '1_5_2', where: 'Control Blocks', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue o Miasmeter em Control Blocks e entregue a Vilenta (In Service to Science).', 'Take the Miasmeter in Control Blocks and hand it to Vilenta (In Service to Science).'] },
  { act: 5, cat: 'passive', value: 1, area: '1_5_7', where: 'The Reliquary', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue os 3 tormentos em The Reliquary e entregue a Lani (Kitava\'s Torments).', 'Take the 3 torments in The Reliquary and hand them to Lani (Kitava\'s Torments).'] },
  { act: 5, cat: 'respec', value: 2, area: '1_5_7', where: 'The Reliquary', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Lani (Kitava\'s Torments).', 'They come with Lani\'s Book of Skill (Kitava\'s Torments).'] },
  { act: 5, cat: 'resist', value: -30, area: '1_5_8', where: 'Cathedral Rooftop', title: ['−30% em todas as resistências', '−30% to all resistances'], how: ['Penalidade permanente ao derrotar Kitava no fim do ato 5 (elementais e caos).', 'Permanent penalty for defeating Kitava at the end of act 5 (elemental and chaos).'] },
  { act: 6, cat: 'passive', value: 1, area: '2_6_5', where: 'Karui Fortress', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Tukohama e use o Book of Skill (The Father of War).', 'Defeat Tukohama and use the Book of Skill (The Father of War).'] },
  { act: 6, cat: 'passive', value: 1, area: '2_6_8', where: "Prisoner's Gate", title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Abberath e use o Book of Skill (The Cloven One).', 'Defeat Abberath and use the Book of Skill (The Cloven One).'] },
  { act: 6, cat: 'passive', value: 1, area: '2_6_11', where: 'The Wetlands', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Ryslatha e use o Book of Skill (The Puppet Mistress).', 'Defeat Ryslatha and use the Book of Skill (The Puppet Mistress).'] },
  { act: 7, cat: 'passive', value: 1, area: '2_7_7', where: 'Ashen Fields', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Ralakesh e use o Book of Skill (The Master of a Million Faces).', 'Defeat Ralakesh and use the Book of Skill (The Master of a Million Faces).'] },
  { act: 7, cat: 'passive', value: 1, area: '2_7_9', where: 'Dread Thicket', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Gruthkul e use o Book of Skill (Queen of Despair).', 'Defeat Gruthkul and use the Book of Skill (Queen of Despair).'] },
  { act: 7, cat: 'passive', value: 1, area: '2_7_10', where: 'The Causeway', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue Kishara\'s Star e entregue a Weylam Roth (Kishara\'s Star).', 'Take Kishara\'s Star and hand it to Weylam Roth (Kishara\'s Star).'] },
  { act: 7, cat: 'respec', value: 2, area: '2_7_10', where: 'The Causeway', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Kishara\'s Star.', 'They come with the Kishara\'s Star Book of Skill.'] },
  { act: 7, cat: 'choice', area: '2_7_12_2', atEnd: true, where: "Aspirants' Plaza", title: ['Labirinto cruel: 2 pontos de ascendência', 'Cruel Labyrinth: 2 ascendancy points'], how: ['Com as Trials of Ascendancy dos atos 6 e 7, complete o Labirinto cruel.', 'With the Trials of Ascendancy of acts 6 and 7, complete the Cruel Labyrinth.'] },
  { act: 8, cat: 'passive', value: 1, area: '2_8_4', where: 'High Gardens', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Yugul e use o Book of Skill (Reflection of Terror).', 'Defeat Yugul and use the Book of Skill (Reflection of Terror).'] },
  { act: 8, cat: 'passive', value: 1, area: '2_8_8', where: 'The Quay', title: ['+1 ponto passivo', '+1 passive point'], how: ['Pegue o Ankh of Eternity e entregue a Clarissa (Love is Dead).', 'Take the Ankh of Eternity and hand it to Clarissa (Love is Dead).'] },
  { act: 8, cat: 'respec', value: 2, area: '2_8_8', where: 'The Quay', title: ['+2 pontos de respec', '+2 respec points'], how: ['Vêm junto com o Book of Skill de Clarissa (Love is Dead).', 'They come with Clarissa\'s Book of Skill (Love is Dead).'] },
  { act: 8, cat: 'passive', value: 1, area: '2_8_9', where: 'Grain Gate', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote a Gemling Legion e use o Book of Skill (The Gemling Legion).', 'Defeat the Gemling Legion and use the Book of Skill (The Gemling Legion).'] },
  { act: 9, cat: 'passive', value: 1, area: '2_9_4', where: 'The Oasis', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Shakari e use o Book of Skill (Queen of the Sands).', 'Defeat Shakari and use the Book of Skill (Queen of the Sands).'] },
  { act: 9, cat: 'passive', value: 1, area: '2_9_8', where: 'The Quarry', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Garukhan e use o Book of Skill (The Ruler of Highgate).', 'Defeat Garukhan and use the Book of Skill (The Ruler of Highgate).'] },
  { act: 10, cat: 'passive', value: 1, area: '2_10_7', where: 'Control Blocks', title: ['+1 ponto passivo', '+1 passive point'], how: ['Derrote Vilenta e fale com Lani (Vilenta\'s Vengeance).', 'Defeat Vilenta and talk to Lani (Vilenta\'s Vengeance).'] },
  { act: 10, cat: 'passive', value: 2, area: '2_10_6', where: 'Feeding Trough', title: ['+2 pontos passivos', '+2 passive points'], how: ['Derrote Kitava e use o Book of Skill (An End to Hunger).', 'Defeat Kitava and use the Book of Skill (An End to Hunger).'] },
  { act: 10, cat: 'resist', value: -30, area: '2_10_6', where: 'Feeding Trough', title: ['−30% em todas as resistências', '−30% to all resistances'], how: ['Segunda penalidade permanente, ao derrotar Kitava no fim do ato 10 (−60% no total).', 'Second permanent penalty, for defeating Kitava at the end of act 10 (−60% in total).'] },
  { act: 10, cat: 'choice', area: '2_10_6', atEnd: true, where: "Aspirants' Plaza", title: ['Labirinto impiedoso: 2 pontos de ascendência', 'Merciless Labyrinth: 2 ascendancy points'], how: ['Com as Trials of Ascendancy dos atos 8 a 10, complete o Labirinto impiedoso.', 'With the Trials of Ascendancy of acts 8 to 10, complete the Merciless Labyrinth.'] },
];
