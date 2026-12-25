import type { BiomeId, BlockId, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';

export type HouseTemplateId = 'kirby_dreamland' | 'cherry_cottage' | 'snow_fort' | 'island_pavilion';

export interface HouseTemplateDef {
  id: HouseTemplateId;
  nameZh: string;
  descZh: string;
  icon: string;
  biome: BiomeId;
  featured?: boolean;
}

export const HOUSE_TEMPLATES: readonly HouseTemplateDef[] = [
  {
    id: 'kirby_dreamland',
    nameZh: '⭐ 星之卡比梦幻家园（精选样例）',
    descZh: '巨型粉红卡比笑脸圆顶小屋 + 浮空金色传送之星 + 满屋蛋糕与魔法家居 + 6 位萌宠伙伴！',
    icon: '⭐',
    biome: 'cherry',
    featured: true,
  },
  {
    id: 'cherry_cottage',
    nameZh: '樱花公主小屋',
    descZh: '粉木墙 + 彩玻璃 + 红床地毯与生日蛋糕，可直接加盖二楼！',
    icon: '🌸',
    biome: 'cherry',
  },
  {
    id: 'snow_fort',
    nameZh: '冰雪水晶堡垒',
    descZh: '四座冰晶角塔 + 温暖灯笼 + 附魔台魔法室，冰雪王国超气派！',
    icon: '❄️',
    biome: 'snow',
  },
  {
    id: 'island_pavilion',
    nameZh: '阳光海岛度假亭',
    descZh: '通透原木凉亭 + 宝箱工作台 + 鲜花围栏，海风吹拂超惬意！',
    icon: '🏝️',
    biome: 'island',
  },
] as const;

export function getTemplateCompanions(templateId: HouseTemplateId): PlacedMob[] {
  if (templateId === 'kirby_dreamland') {
    return [
      { id: 'kirby_alex', mobId: 'alex', x: 6, y: 1, z: 11, heldItem: 'enchanted_apple' },
      { id: 'kirby_axo', mobId: 'axolotl', x: 2, y: 1, z: 9 },
      { id: 'kirby_cat', mobId: 'cat', x: 5, y: 1, z: 11 },
      { id: 'kirby_allay', mobId: 'allay', x: 11, y: 4, z: 11 },
      { id: 'kirby_bee', mobId: 'bee', x: 3, y: 3, z: 7 },
      { id: 'kirby_panda', mobId: 'panda', x: 9, y: 1, z: 11 },
    ];
  }
  if (templateId === 'snow_fort') {
    return [
      { id: 'snow_g1', mobId: 'snow_golem', x: 6, y: 1, z: 11 },
      { id: 'snow_fox', mobId: 'fox', x: 8, y: 1, z: 11 },
    ];
  }
  if (templateId === 'island_pavilion') {
    return [
      { id: 'isl_steve', mobId: 'steve', x: 6, y: 1, z: 10, heldItem: 'fishing_rod' },
      { id: 'isl_axo', mobId: 'axolotl', x: 2, y: 1, z: 10 },
    ];
  }
  return [
    { id: 'ch_alex', mobId: 'alex', x: 6, y: 1, z: 10, heldItem: 'diamond_sword' },
    { id: 'ch_cat', mobId: 'cat', x: 8, y: 1, z: 10 },
  ];
}

function placeMany(grid: VoxelGrid, blocks: Array<[number, number, number, BlockId]>): number {
  let placed = 0;
  for (const [x, y, z, id] of blocks) {
    if (grid.place(x, y, z, id)) placed++;
  }
  return placed;
}

function buildKirbyDreamlandBlocks(): Array<[number, number, number, BlockId]> {
  const b: Array<[number, number, number, BlockId]> = [];

  // 1. Kirby's iconic big red shoes at front left & front right!
  for (const [sx, sz] of [
    [3, 8],
    [4, 8],
    [3, 9],
    [4, 9],
    [9, 8],
    [10, 8],
    [9, 9],
    [10, 9],
  ]) {
    b.push([sx, 1, sz, 'brick']);
  }

  // 2. Kirby's round pink body walls (x=4..9, z=3..8, y=1..5)
  for (let y = 1; y <= 5; y++) {
    for (let x = 4; x <= 9; x++) {
      for (let z = 3; z <= 8; z++) {
        const isEdge = x === 4 || x === 9 || z === 3 || z === 8;
        if (!isEdge) continue;

        // Front facade z=8: double oak doors on y=1..2, cute Kirby face on y=4..5!
        if (z === 8) {
          if (y === 1 && (x === 6 || x === 7)) {
            b.push([x, 1, z, 'oak_door']);
            continue;
          }
          if (y === 2 && (x === 6 || x === 7)) {
            continue; // Door top half placed automatically
          }
          if (y === 4) {
            if (x === 4 || x === 9) {
              b.push([x, y, z, 'pink_glass']); // Rosy Kirby cheeks!
              continue;
            }
            if (x === 5 || x === 8) {
              b.push([x, y, z, 'blue_glass']); // Sparkling blue lower eyes!
              continue;
            }
            if (x === 6 || x === 7) {
              b.push([x, y, z, 'brick']); // Happy Kirby smile!
              continue;
            }
          }
          if (y === 5) {
            if (x === 5 || x === 8) {
              b.push([x, y, z, 'obsidian']); // Deep shiny eye centers!
              continue;
            }
          }
          if (y === 2 && (x === 5 || x === 8)) {
            b.push([x, y, z, 'pink_glass']);
            continue;
          }
          b.push([x, y, z, 'cherry_planks']);
          continue;
        }

        // Side & back walls: cozy stained glass windows on y=2
        if (y === 2 && ((x === 4 || x === 9) && (z === 5 || z === 6))) {
          b.push([x, y, z, 'pink_glass']);
        } else if (y === 2 && z === 3 && (x === 6 || x === 7)) {
          b.push([x, y, z, 'blue_glass']);
        } else {
          b.push([x, y, z, y === 5 ? 'cherry_leaves' : 'cherry_planks']);
        }
      }
    }
  }

  // 3. Kirby's white eye highlights & rounded dome roof (y=6..8)
  b.push([5, 6, 8, 'quartz'], [8, 6, 8, 'quartz']); // Iconic bright white eye sparkles!
  b.push([6, 6, 8, 'cherry_planks'], [7, 6, 8, 'cherry_planks']);

  // Dome layer y=6 (x=4..9, z=3..7)
  for (let x = 4; x <= 9; x++) {
    for (let z = 3; z <= 7; z++) {
      const isCorner = (x === 4 || x === 9) && (z === 3 || z === 7);
      if (isCorner) continue;
      b.push([x, 6, z, 'cherry_planks']);
    }
  }
  // Dome layer y=7 (x=5..8, z=4..7)
  for (let x = 5; x <= 8; x++) {
    for (let z = 4; z <= 7; z++) {
      b.push([x, 7, z, 'cherry_leaves']);
    }
  }
  // Crown golden star topper at y=8!
  b.push([6, 8, 5, 'glowstone'], [7, 8, 5, 'glowstone'], [6, 8, 6, 'glowstone'], [7, 8, 6, 'glowstone']);

  // 4. Kirby's cute waving pink arms on left & right!
  b.push(
    [3, 3, 5, 'cherry_planks'],
    [2, 3, 5, 'cherry_planks'],
    [2, 4, 5, 'cherry_planks'],
    [2, 4, 6, 'cherry_planks'],
    [10, 3, 5, 'cherry_planks'],
    [11, 3, 5, 'cherry_planks'],
    [11, 4, 5, 'cherry_planks'],
    [11, 4, 6, 'cherry_planks'],
  );

  // 5. Dreamy fully-furnished interior (use 🏠 屋顶透视 to admire inside!)
  b.push([5, 1, 4, 'bed']);
  b.push([6, 1, 4, 'bookshelf'], [7, 1, 4, 'bookshelf']);
  b.push([8, 1, 4, 'enchanting_table']);
  b.push([5, 1, 5, 'crafting_table'], [5, 1, 6, 'furnace']);
  b.push([8, 1, 5, 'chest'], [8, 1, 6, 'chest']);
  // Two giant strawberry birthday cakes (Kirby's favorite feast!)
  b.push([6, 1, 6, 'cake'], [7, 1, 6, 'cake']);
  // Plush pink carpet throughout the living room
  b.push([6, 1, 5, 'pink_carpet'], [7, 1, 5, 'pink_carpet'], [5, 1, 7, 'pink_carpet'], [6, 1, 7, 'pink_carpet'], [7, 1, 7, 'pink_carpet'], [8, 1, 7, 'pink_carpet']);
  // Warm interior lanterns
  b.push([5, 2, 4, 'lantern'], [8, 2, 4, 'lantern'], [5, 3, 7, 'lantern'], [8, 3, 7, 'lantern']);

  // 6. Floating Golden Warp Star (⭐ 传送之星) in front-right garden!
  b.push(
    [11, 3, 11, 'redstone_lamp'],
    [11, 4, 11, 'glowstone'],
    [11, 2, 11, 'glowstone'],
    [10, 3, 11, 'glowstone'],
    [12, 3, 11, 'glowstone'],
    [11, 3, 10, 'glowstone'],
    [11, 3, 12, 'glowstone'],
  );

  // 7. Front-left quartz mini-pond for Pink Axolotl!
  for (let x = 1; x <= 3; x++) {
    for (let z = 10; z <= 12; z++) {
      if (x === 2 && z === 11) {
        b.push([x, 1, z, 'water']);
      } else {
        b.push([x, 1, z, 'quartz']);
      }
    }
  }
  b.push([1, 2, 10, 'lantern'], [3, 2, 12, 'flower']);

  // 8. Pink welcome carpet avenue + lanterns + flower garden
  for (let z = 9; z <= 12; z++) {
    b.push([6, 1, z, 'pink_carpet'], [7, 1, z, 'pink_carpet']);
  }
  b.push(
    [5, 1, 10, 'lantern'],
    [8, 1, 10, 'lantern'],
    [5, 1, 12, 'lantern'],
    [8, 1, 12, 'lantern'],
    [5, 1, 11, 'flower'],
    [8, 1, 11, 'flower'],
    [4, 1, 11, 'flower'],
    [9, 1, 12, 'flower'],
  );

  return b;
}

export function applyHouseTemplate(grid: VoxelGrid, templateId: HouseTemplateId): number {
  if (templateId === 'kirby_dreamland') {
    return placeMany(grid, buildKirbyDreamlandBlocks());
  }

  const blocks: Array<[number, number, number, BlockId]> = [];

  if (templateId === 'cherry_cottage') {
    for (let x = 4; x <= 8; x++) {
      for (let z = 4; z <= 8; z++) {
        const isCorner = (x === 4 || x === 8) && (z === 4 || z === 8);
        const isEdge = x === 4 || x === 8 || z === 4 || z === 8;
        if (isEdge) {
          if (x === 6 && z === 8) {
            blocks.push([x, 1, z, 'oak_door']);
            blocks.push([x, 3, z, 'cherry_planks']);
          } else {
            blocks.push([x, 1, z, isCorner ? 'oak_log' : 'cherry_planks']);
            blocks.push([
              x,
              2,
              z,
              isCorner
                ? 'oak_log'
                : (x === 5 || x === 7) && z === 8
                  ? 'pink_glass'
                  : x === 4 && z === 6
                    ? 'pink_glass'
                    : 'cherry_planks',
            ]);
            blocks.push([x, 3, z, isCorner ? 'oak_log' : 'cherry_planks']);
          }
        }
        blocks.push([x, 4, z, isEdge ? 'cherry_leaves' : 'birch_planks']);
      }
    }
    blocks.push([5, 1, 5, 'bed']);
    blocks.push([7, 1, 5, 'crafting_table']);
    blocks.push([6, 1, 6, 'pink_carpet']);
    blocks.push([7, 1, 6, 'cake']);
    blocks.push([5, 1, 7, 'lantern']);
    blocks.push([5, 1, 9, 'flower']);
    blocks.push([7, 1, 9, 'flower']);
  } else if (templateId === 'snow_fort') {
    const corners: Array<[number, number]> = [
      [4, 4],
      [9, 4],
      [4, 9],
      [9, 9],
    ];
    for (const [cx, cz] of corners) {
      blocks.push([cx, 1, cz, 'snow']);
      blocks.push([cx, 2, cz, 'ice']);
      blocks.push([cx, 3, cz, 'ice']);
      blocks.push([cx, 4, cz, 'quartz']);
      blocks.push([cx, 5, cz, 'lantern']);
    }
    for (let i = 5; i <= 8; i++) {
      blocks.push([i, 1, 4, 'snow'], [i, 2, 4, 'blue_glass'], [i, 3, 4, 'quartz']);
      blocks.push([4, 1, i, 'snow'], [4, 2, i, 'ice'], [4, 3, i, 'snow']);
      blocks.push([9, 1, i, 'snow'], [9, 2, i, 'ice'], [9, 3, i, 'snow']);
      if (i !== 6 && i !== 7) {
        blocks.push([i, 1, 9, 'snow'], [i, 2, 9, 'blue_glass'], [i, 3, 9, 'quartz']);
      } else {
        blocks.push([i, 3, 9, 'quartz']);
      }
    }
    blocks.push([6, 1, 6, 'enchanting_table']);
    blocks.push([7, 1, 6, 'chest']);
    blocks.push([5, 1, 5, 'bookshelf']);
    blocks.push([8, 1, 5, 'bookshelf']);
  } else {
    for (const [px, pz] of [
      [4, 4],
      [8, 4],
      [4, 8],
      [8, 8],
    ]) {
      blocks.push([px, 1, pz, 'oak_log'], [px, 2, pz, 'oak_log'], [px, 3, pz, 'oak_log']);
    }
    for (let x = 4; x <= 8; x++) {
      for (let z = 4; z <= 8; z++) {
        blocks.push([x, 4, z, (x + z) % 2 === 0 ? 'birch_planks' : 'oak_planks']);
      }
    }
    for (let i = 5; i <= 7; i++) {
      blocks.push([i, 1, 4, 'fence']);
      blocks.push([4, 1, i, 'fence']);
      blocks.push([8, 1, i, 'fence']);
    }
    blocks.push([5, 1, 5, 'crafting_table']);
    blocks.push([6, 1, 5, 'furnace']);
    blocks.push([7, 1, 5, 'chest']);
    blocks.push([6, 1, 6, 'cake']);
    blocks.push([5, 1, 7, 'lantern']);
    blocks.push([7, 1, 7, 'lantern']);
  }

  return placeMany(grid, blocks);
}
