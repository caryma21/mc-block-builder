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
    nameZh: '⭐ 星之卡比梦幻王国（24×24 大世界）',
    descZh: '卡比主城堡 + 风语樱花巨树 + 观星高塔 & 浮空传送之星 + 彩虹小河拱桥 + 6 位卡比全家族！',
    icon: '⭐',
    biome: 'cherry',
    featured: true,
  },
  {
    id: 'cherry_cottage',
    nameZh: '樱花公主小屋',
    descZh: '粉木墙 + 彩玻璃 + 红床地毯与生日蛋糕，周围留有超大庭院可自由扩建！',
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
      // All 6 Kirby family stars from Kirby-v1.1.mcaddon!
      { id: 'k_main', mobId: 'kirby', x: 11, y: 1, z: 11, heldItem: 'copy_ability' },
      { id: 'k_star', mobId: 'kirby_star', x: 19, y: 5, z: 10 },
      { id: 'k_creeper', mobId: 'kirby_creeper', x: 6, y: 1, z: 18 },
      { id: 'k_enderman', mobId: 'kirby_enderman', x: 18, y: 1, z: 11 },
      { id: 'k_axolotl', mobId: 'kirby_axolotl', x: 16, y: 1, z: 18 },
      { id: 'k_hyper', mobId: 'kirby_hypernova', x: 12, y: 3, z: 17, heldItem: 'warp_star' },
      // Classic Minecraft friends joining Kirby's grand kingdom!
      { id: 'k_alex', mobId: 'alex', x: 10, y: 1, z: 19, heldItem: 'enchanted_apple' },
      { id: 'k_steve', mobId: 'steve', x: 13, y: 1, z: 19, heldItem: 'diamond_sword' },
      { id: 'k_cat', mobId: 'cat', x: 9, y: 1, z: 11 },
      { id: 'k_axo', mobId: 'axolotl', x: 19, y: 2, z: 19 },
      { id: 'k_allay', mobId: 'allay', x: 11, y: 6, z: 6 },
      { id: 'k_panda', mobId: 'panda', x: 4, y: 1, z: 11 },
    ];
  }
  if (templateId === 'snow_fort') {
    return [
      { id: 'snow_g1', mobId: 'snow_golem', x: 11, y: 1, z: 16 },
      { id: 'snow_fox', mobId: 'fox', x: 13, y: 1, z: 16 },
      { id: 'snow_kirby', mobId: 'kirby', x: 9, y: 1, z: 16 },
    ];
  }
  if (templateId === 'island_pavilion') {
    return [
      { id: 'isl_steve', mobId: 'steve', x: 11, y: 1, z: 15, heldItem: 'fishing_rod' },
      { id: 'isl_axo', mobId: 'axolotl', x: 7, y: 1, z: 15 },
      { id: 'isl_kirby', mobId: 'kirby_axolotl', x: 13, y: 1, z: 15 },
    ];
  }
  return [
    { id: 'ch_alex', mobId: 'alex', x: 11, y: 1, z: 15, heldItem: 'diamond_sword' },
    { id: 'ch_cat', mobId: 'cat', x: 13, y: 1, z: 15 },
    { id: 'ch_kirby', mobId: 'kirby', x: 9, y: 1, z: 15 },
  ];
}

function placeMany(grid: VoxelGrid, blocks: Array<[number, number, number, BlockId]>): number {
  let placed = 0;
  for (const [x, y, z, id] of blocks) {
    if (grid.place(x, y, z, id)) placed++;
  }
  return placed;
}

function buildGrandKirbyKingdomBlocks(): Array<[number, number, number, BlockId]> {
  const b: Array<[number, number, number, BlockId]> = [];

  // =========================================================================
  // ZONE 1: Center-North Giant Kirby Pink Dome Castle (x=8..15, z=3..9)
  // =========================================================================
  // Kirby's iconic big red shoes at front left & right
  for (const [sx, sz] of [
    [8, 8],
    [9, 8],
    [8, 9],
    [9, 9],
    [14, 8],
    [15, 8],
    [14, 9],
    [15, 9],
  ]) {
    b.push([sx, 1, sz, 'brick']);
  }

  // Round pink Kirby castle walls (x=9..14, z=3..8, y=1..5)
  for (let y = 1; y <= 5; y++) {
    for (let x = 9; x <= 14; x++) {
      for (let z = 3; z <= 8; z++) {
        const isEdge = x === 9 || x === 14 || z === 3 || z === 8;
        if (!isEdge) continue;

        if (z === 8) {
          if (y === 1 && (x === 11 || x === 12)) {
            b.push([x, 1, z, 'oak_door']);
            continue;
          }
          if (y === 2 && (x === 11 || x === 12)) continue;
          if (y === 4) {
            if (x === 9 || x === 14) {
              b.push([x, y, z, 'pink_glass']); // Rosy cheeks
              continue;
            }
            if (x === 10 || x === 13) {
              b.push([x, y, z, 'blue_glass']); // Sparkling blue eyes
              continue;
            }
            if (x === 11 || x === 12) {
              b.push([x, y, z, 'brick']); // Happy smile
              continue;
            }
          }
          if (y === 5 && (x === 10 || x === 13)) {
            b.push([x, y, z, 'obsidian']); // Deep eye center
            continue;
          }
          if (y === 2 && (x === 10 || x === 13)) {
            b.push([x, y, z, 'pink_glass']);
            continue;
          }
          b.push([x, y, z, 'cherry_planks']);
          continue;
        }

        if (y === 2 && (x === 9 || x === 14) && (z === 5 || z === 6)) {
          b.push([x, y, z, 'pink_glass']);
        } else if (y === 2 && z === 3 && (x === 11 || x === 12)) {
          b.push([x, y, z, 'blue_glass']);
        } else {
          b.push([x, y, z, y === 5 ? 'cherry_leaves' : 'cherry_planks']);
        }
      }
    }
  }

  // White eye sparkles + rounded dome roof (y=6..8) + golden star crown
  b.push([10, 6, 8, 'quartz'], [13, 6, 8, 'quartz'], [11, 6, 8, 'cherry_planks'], [12, 6, 8, 'cherry_planks']);
  for (let x = 9; x <= 14; x++) {
    for (let z = 3; z <= 7; z++) {
      if ((x === 9 || x === 14) && (z === 3 || z === 7)) continue;
      b.push([x, 6, z, 'cherry_planks']);
    }
  }
  for (let x = 10; x <= 13; x++) {
    for (let z = 4; z <= 7; z++) {
      b.push([x, 7, z, 'cherry_leaves']);
    }
  }
  b.push([11, 8, 5, 'glowstone'], [12, 8, 5, 'glowstone'], [11, 8, 6, 'glowstone'], [12, 8, 6, 'glowstone']);
  b.push([11, 9, 5, 'redstone_lamp'], [12, 9, 6, 'redstone_lamp']);

  // Waving Kirby arms on left & right!
  b.push(
    [8, 3, 5, 'cherry_planks'],
    [7, 3, 5, 'cherry_planks'],
    [7, 4, 5, 'cherry_planks'],
    [7, 4, 6, 'cherry_planks'],
    [15, 3, 5, 'cherry_planks'],
    [16, 3, 5, 'cherry_planks'],
    [16, 4, 5, 'cherry_planks'],
    [16, 4, 6, 'cherry_planks'],
  );

  // Full cozy furnished castle interior!
  b.push([10, 1, 4, 'bed'], [11, 1, 4, 'bookshelf'], [12, 1, 4, 'bookshelf'], [13, 1, 4, 'enchanting_table']);
  b.push([10, 1, 5, 'crafting_table'], [10, 1, 6, 'furnace'], [13, 1, 5, 'chest'], [13, 1, 6, 'chest']);
  b.push([11, 1, 6, 'cake'], [12, 1, 6, 'cake']);
  b.push(
    [11, 1, 5, 'pink_carpet'],
    [12, 1, 5, 'pink_carpet'],
    [10, 1, 7, 'pink_carpet'],
    [11, 1, 7, 'pink_carpet'],
    [12, 1, 7, 'pink_carpet'],
    [13, 1, 7, 'pink_carpet'],
  );
  b.push([10, 2, 4, 'lantern'], [13, 2, 4, 'lantern'], [10, 3, 7, 'lantern'], [13, 3, 7, 'lantern']);

  // =========================================================================
  // ZONE 2: West Whispy Cherry Giant Tree & Picnic Lawn (x=2..6, z=4..10)
  // =========================================================================
  for (let y = 1; y <= 6; y++) {
    b.push([3, y, 6, 'oak_log'], [4, y, 6, 'oak_log'], [3, y, 7, 'oak_log'], [4, y, 7, 'oak_log']);
  }
  // Giant lush cherry blossom canopy (y=6..8)
  for (let x = 1; x <= 6; x++) {
    for (let z = 4; z <= 9; z++) {
      const corner = (x === 1 || x === 6) && (z === 4 || z === 9);
      if (!corner) b.push([x, 6, z, 'cherry_leaves']);
    }
  }
  for (let x = 2; x <= 5; x++) {
    for (let z = 5; z <= 8; z++) {
      b.push([x, 7, z, 'cherry_leaves']);
    }
  }
  b.push([3, 8, 6, 'cherry_leaves'], [4, 8, 6, 'cherry_leaves'], [3, 8, 7, 'cherry_leaves'], [4, 8, 7, 'cherry_leaves']);
  // Hanging tree lanterns & picnic spot under the blossoms
  b.push([2, 5, 8, 'lantern'], [5, 5, 8, 'lantern']);
  b.push([3, 1, 9, 'pink_carpet'], [4, 1, 9, 'pink_carpet'], [5, 1, 9, 'cake'], [2, 1, 9, 'flower'], [5, 1, 10, 'flower']);

  // =========================================================================
  // ZONE 3: East Starlight Observatory Tower & Giant Floating Warp Star (x=18..22, z=3..11)
  // =========================================================================
  for (let y = 1; y <= 8; y++) {
    for (let x = 19; x <= 21; x++) {
      for (let z = 4; z <= 6; z++) {
        const isEdge = x === 19 || x === 21 || z === 4 || z === 6;
        if (!isEdge) continue;
        if (y === 1 && x === 20 && z === 6) {
          b.push([x, 1, z, 'oak_door']);
          continue;
        }
        if (y === 2 && x === 20 && z === 6) continue;
        const isWindow = (y === 4 || y === 6) && (x === 20 || z === 5);
        b.push([x, y, z, isWindow ? 'blue_glass' : y % 2 === 0 ? 'quartz' : 'cherry_planks']);
      }
    }
  }
  // Observatory crown & spire
  for (let x = 18; x <= 22; x++) {
    for (let z = 3; z <= 7; z++) {
      if (x === 18 || x === 22 || z === 3 || z === 7) {
        b.push([x, 9, z, (x + z) % 2 === 0 ? 'quartz' : 'pink_glass']);
      } else {
        b.push([x, 9, z, 'quartz']);
      }
    }
  }
  b.push([20, 10, 5, 'glowstone'], [20, 11, 5, 'lantern']);
  b.push([20, 1, 5, 'enchanting_table']);

  // Giant Floating Golden Warp Star (⭐ 传送之星) hovering at (19, 3..5, 10)!
  b.push(
    [19, 4, 10, 'redstone_lamp'],
    [19, 5, 10, 'glowstone'],
    [19, 3, 10, 'glowstone'],
    [18, 4, 10, 'glowstone'],
    [20, 4, 10, 'glowstone'],
    [19, 4, 9, 'glowstone'],
    [19, 4, 11, 'glowstone'],
    [17, 4, 10, 'glowstone'],
    [21, 4, 10, 'glowstone'],
  );

  // =========================================================================
  // ZONE 4: Dreamy Crystal River (z=14) & Grand Central Arched Bridge (x=10..13)
  // =========================================================================
  for (let x = 1; x <= 22; x++) {
    b.push([x, 1, 13, x >= 10 && x <= 13 ? 'birch_planks' : 'quartz']);
    b.push([x, 1, 15, x >= 10 && x <= 13 ? 'birch_planks' : 'quartz']);
    if (x < 10 || x > 13) {
      b.push([x, 1, 14, 'water']);
    } else {
      // Water flows cleanly under the arched bridge at y=1!
      b.push([x, 1, 14, 'water']);
      b.push([x, 2, 14, 'cherry_planks']);
      b.push([x, 2, 13, 'birch_planks']);
      b.push([x, 2, 15, 'birch_planks']);
    }
  }
  // Bridge approach steps & railings + bridge lanterns
  for (let x = 10; x <= 13; x++) {
    b.push([x, 1, 12, 'birch_planks'], [x, 1, 16, 'birch_planks']);
  }
  b.push(
    [10, 3, 13, 'fence'],
    [10, 3, 14, 'fence'],
    [10, 3, 15, 'fence'],
    [13, 3, 13, 'fence'],
    [13, 3, 14, 'fence'],
    [13, 3, 15, 'fence'],
    [10, 4, 14, 'lantern'],
    [13, 4, 14, 'lantern'],
  );

  // =========================================================================
  // ZONE 5: South Welcome Arch, Candy Sweet Pavilion & Axolotl Pool (z=17..22)
  // =========================================================================
  // Pink carpet grand promenade from gate to castle
  for (let z = 9; z <= 11; z++) {
    b.push([11, 1, z, 'pink_carpet'], [12, 1, z, 'pink_carpet']);
  }
  for (let z = 17; z <= 22; z++) {
    b.push([11, 1, z, 'pink_carpet'], [12, 1, z, 'pink_carpet']);
  }

  // Grand Welcome Cherry Arch at z=21 (x=9..14)
  for (let y = 1; y <= 4; y++) {
    b.push([9, y, 21, 'quartz'], [14, y, 21, 'quartz']);
  }
  for (let x = 9; x <= 14; x++) {
    b.push([x, 5, 21, x === 11 || x === 12 ? 'glowstone' : 'cherry_planks']);
  }
  b.push([9, 5, 22, 'lantern'], [14, 5, 22, 'lantern']);

  // Southwest Candy Cake Gazebo (x=3..6, z=18..21)
  for (const [gx, gz] of [
    [3, 18],
    [6, 18],
    [3, 21],
    [6, 21],
  ]) {
    b.push([gx, 1, gz, 'birch_planks'], [gx, 2, gz, 'pink_glass'], [gx, 3, gz, 'birch_planks']);
  }
  for (let x = 3; x <= 6; x++) {
    for (let z = 18; z <= 21; z++) {
      b.push([x, 4, z, (x + z) % 2 === 0 ? 'cherry_leaves' : 'cherry_planks']);
    }
  }
  b.push([4, 1, 19, 'cake'], [5, 1, 19, 'cake'], [4, 1, 20, 'lantern'], [5, 1, 20, 'chest']);

  // Southeast Crystal Axolotl Garden Pool (x=17..21, z=17..21)
  for (let x = 17; x <= 21; x++) {
    for (let z = 17; z <= 21; z++) {
      const edge = x === 17 || x === 21 || z === 17 || z === 21;
      b.push([x, 1, z, edge ? 'quartz' : 'water']);
    }
  }
  b.push([17, 2, 17, 'lantern'], [21, 2, 17, 'lantern'], [17, 2, 21, 'flower'], [21, 2, 21, 'flower']);

  // Scattered flower garden accents across the kingdom
  for (const [fx, fz] of [
    [8, 11],
    [15, 11],
    [7, 17],
    [8, 19],
    [15, 17],
    [15, 19],
    [10, 20],
    [13, 20],
    [2, 17],
    [22, 16],
  ]) {
    b.push([fx, 1, fz, 'flower']);
  }

  return b;
}

export function applyHouseTemplate(grid: VoxelGrid, templateId: HouseTemplateId): number {
  if (templateId === 'kirby_dreamland') {
    return placeMany(grid, buildGrandKirbyKingdomBlocks());
  }

  // Center starter houses nicely on 24x24 (or 14x14) grids
  const off = grid.sizeX >= 20 ? 5 : 0;
  const blocks: Array<[number, number, number, BlockId]> = [];

  if (templateId === 'cherry_cottage') {
    for (let x = 4 + off; x <= 8 + off; x++) {
      for (let z = 4 + off; z <= 8 + off; z++) {
        const isCorner = (x === 4 + off || x === 8 + off) && (z === 4 + off || z === 8 + off);
        const isEdge = x === 4 + off || x === 8 + off || z === 4 + off || z === 8 + off;
        if (isEdge) {
          if (x === 6 + off && z === 8 + off) {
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
                : (x === 5 + off || x === 7 + off) && z === 8 + off
                  ? 'pink_glass'
                  : x === 4 + off && z === 6 + off
                    ? 'pink_glass'
                    : 'cherry_planks',
            ]);
            blocks.push([x, 3, z, isCorner ? 'oak_log' : 'cherry_planks']);
          }
        }
        blocks.push([x, 4, z, isEdge ? 'cherry_leaves' : 'birch_planks']);
      }
    }
    blocks.push([5 + off, 1, 5 + off, 'bed']);
    blocks.push([7 + off, 1, 5 + off, 'crafting_table']);
    blocks.push([6 + off, 1, 6 + off, 'pink_carpet']);
    blocks.push([7 + off, 1, 6 + off, 'cake']);
    blocks.push([5 + off, 1, 7 + off, 'lantern']);
    blocks.push([5 + off, 1, 9 + off, 'flower']);
    blocks.push([7 + off, 1, 9 + off, 'flower']);
  } else if (templateId === 'snow_fort') {
    const corners: Array<[number, number]> = [
      [4 + off, 4 + off],
      [9 + off, 4 + off],
      [4 + off, 9 + off],
      [9 + off, 9 + off],
    ];
    for (const [cx, cz] of corners) {
      blocks.push([cx, 1, cz, 'snow']);
      blocks.push([cx, 2, cz, 'ice']);
      blocks.push([cx, 3, cz, 'ice']);
      blocks.push([cx, 4, cz, 'quartz']);
      blocks.push([cx, 5, cz, 'lantern']);
    }
    for (let i = 5 + off; i <= 8 + off; i++) {
      blocks.push([i, 1, 4 + off, 'snow'], [i, 2, 4 + off, 'blue_glass'], [i, 3, 4 + off, 'quartz']);
      blocks.push([4 + off, 1, i, 'snow'], [4 + off, 2, i, 'ice'], [4 + off, 3, i, 'snow']);
      blocks.push([9 + off, 1, i, 'snow'], [9 + off, 2, i, 'ice'], [9 + off, 3, i, 'snow']);
      if (i !== 6 + off && i !== 7 + off) {
        blocks.push([i, 1, 9 + off, 'snow'], [i, 2, 9 + off, 'blue_glass'], [i, 3, 9 + off, 'quartz']);
      } else {
        blocks.push([i, 3, 9 + off, 'quartz']);
      }
    }
    blocks.push([6 + off, 1, 6 + off, 'enchanting_table']);
    blocks.push([7 + off, 1, 6 + off, 'chest']);
    blocks.push([5 + off, 1, 5 + off, 'bookshelf']);
    blocks.push([8 + off, 1, 5 + off, 'bookshelf']);
  } else {
    for (const [px, pz] of [
      [4 + off, 4 + off],
      [8 + off, 4 + off],
      [4 + off, 8 + off],
      [8 + off, 8 + off],
    ]) {
      blocks.push([px, 1, pz, 'oak_log'], [px, 2, pz, 'oak_log'], [px, 3, pz, 'oak_log']);
    }
    for (let x = 4 + off; x <= 8 + off; x++) {
      for (let z = 4 + off; z <= 8 + off; z++) {
        blocks.push([x, 4, z, (x + z) % 2 === 0 ? 'birch_planks' : 'oak_planks']);
      }
    }
    for (let i = 5 + off; i <= 7 + off; i++) {
      blocks.push([i, 1, 4 + off, 'fence']);
      blocks.push([4 + off, 1, i, 'fence']);
      blocks.push([8 + off, 1, i, 'fence']);
    }
    blocks.push([5 + off, 1, 5 + off, 'crafting_table']);
    blocks.push([6 + off, 1, 5 + off, 'furnace']);
    blocks.push([7 + off, 1, 5 + off, 'chest']);
    blocks.push([6 + off, 1, 6 + off, 'cake']);
    blocks.push([5 + off, 1, 7 + off, 'lantern']);
    blocks.push([7 + off, 1, 7 + off, 'lantern']);
  }

  return placeMany(grid, blocks);
}
