import type { BiomeId, BlockId, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';
import { applyKirbyContinentBaseplate } from './sceneHelpers';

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
    nameZh: '⭐ 星之卡比梦幻大陆（100×100 开放世界）',
    descZh: '卡比主城 + 风语樱花森林 + 星光观星塔 & 传送之星 + 跨河拱桥 + 北境冰雪堡 + 南岸阳光海滩 + 20 位全明星伙伴！',
    icon: '⭐',
    biome: 'cherry',
    featured: true,
  },
  {
    id: 'cherry_cottage',
    nameZh: '樱花公主小屋',
    descZh: '位于 100×100 超大草地中央的粉红小屋，带红床地毯与生日蛋糕，四周随便扩建一整座城！',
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
      // All 6 Kirby family stars!
      { id: 'k_main', mobId: 'kirby', x: 50, y: 1, z: 51, heldItem: 'copy_ability' },
      { id: 'k_star', mobId: 'kirby_star', x: 70, y: 7, z: 50 },
      { id: 'k_creeper', mobId: 'kirby_creeper', x: 40, y: 1, z: 66 },
      { id: 'k_enderman', mobId: 'kirby_enderman', x: 68, y: 1, z: 52 },
      { id: 'k_axolotl', mobId: 'kirby_axolotl', x: 59, y: 2, z: 66 },
      { id: 'k_hyper', mobId: 'kirby_hypernova', x: 51, y: 3, z: 62, heldItem: 'warp_star' },
      // Classic Minecraft friends across all 7 zones of the 100x100 continent!
      { id: 'k_alex', mobId: 'alex', x: 48, y: 1, z: 67, heldItem: 'enchanted_apple' },
      { id: 'k_steve', mobId: 'steve', x: 52, y: 1, z: 67, heldItem: 'diamond_sword' },
      { id: 'k_cat', mobId: 'cat', x: 48, y: 1, z: 51 },
      { id: 'k_wolf', mobId: 'wolf', x: 53, y: 1, z: 51 },
      { id: 'k_villager', mobId: 'villager', x: 49, y: 1, z: 69 },
      { id: 'k_golem', mobId: 'iron_golem', x: 46, y: 1, z: 71 },
      { id: 'k_panda', mobId: 'panda', x: 28, y: 1, z: 48 },
      { id: 'k_fox', mobId: 'fox', x: 26, y: 1, z: 45 },
      { id: 'k_bee', mobId: 'bee', x: 30, y: 4, z: 44 },
      { id: 'k_allay', mobId: 'allay', x: 50, y: 7, z: 45 },
      { id: 'k_snow', mobId: 'snow_golem', x: 50, y: 1, z: 18 },
      { id: 'k_axo', mobId: 'axolotl', x: 50, y: 2, z: 85 },
      { id: 'k_creeper_real', mobId: 'creeper', x: 36, y: 1, z: 72 },
      { id: 'k_dragon', mobId: 'ender_dragon', x: 50, y: 14, z: 34 },
    ];
  }
  if (templateId === 'snow_fort') {
    return [
      { id: 'snow_g1', mobId: 'snow_golem', x: 50, y: 1, z: 56 },
      { id: 'snow_fox', mobId: 'fox', x: 52, y: 1, z: 56 },
      { id: 'snow_kirby', mobId: 'kirby', x: 48, y: 1, z: 56 },
    ];
  }
  if (templateId === 'island_pavilion') {
    return [
      { id: 'isl_steve', mobId: 'steve', x: 50, y: 1, z: 55, heldItem: 'fishing_rod' },
      { id: 'isl_axo', mobId: 'axolotl', x: 46, y: 1, z: 55 },
      { id: 'isl_kirby', mobId: 'kirby_axolotl', x: 52, y: 1, z: 55 },
    ];
  }
  return [
    { id: 'ch_alex', mobId: 'alex', x: 50, y: 1, z: 55, heldItem: 'diamond_sword' },
    { id: 'ch_cat', mobId: 'cat', x: 52, y: 1, z: 55 },
    { id: 'ch_kirby', mobId: 'kirby', x: 48, y: 1, z: 55 },
  ];
}

function placeMany(grid: VoxelGrid, blocks: Array<[number, number, number, BlockId]>): number {
  let placed = 0;
  for (const [x, y, z, id] of blocks) {
    if (grid.place(x, y, z, id)) placed++;
  }
  return placed;
}

function addTree(
  b: Array<[number, number, number, BlockId]>,
  tx: number,
  tz: number,
  trunkH: number,
  leaves: BlockId,
): void {
  for (let y = 1; y <= trunkH; y++) {
    b.push([tx, y, tz, 'oak_log']);
  }
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      b.push([tx + dx, trunkH + 1, tz + dz, leaves]);
    }
  }
  b.push([tx, trunkH + 2, tz, leaves]);
}

function buildKirbyContinentBlocks(): Array<[number, number, number, BlockId]> {
  const b: Array<[number, number, number, BlockId]> = [];

  // =========================================================================
  // ZONE 1: Central Giant Kirby Pink Dome Castle (x=46..54, z=41..48)
  // =========================================================================
  for (const [sx, sz] of [
    [46, 48],
    [47, 48],
    [46, 49],
    [47, 49],
    [53, 48],
    [54, 48],
    [53, 49],
    [54, 49],
  ]) {
    b.push([sx, 1, sz, 'brick']);
  }

  for (let y = 1; y <= 5; y++) {
    for (let x = 47; x <= 53; x++) {
      for (let z = 42; z <= 48; z++) {
        const isEdge = x === 47 || x === 53 || z === 42 || z === 48;
        if (!isEdge) continue;

        if (z === 48) {
          if (y === 1 && (x === 50 || x === 51)) {
            b.push([x, 1, z, 'oak_door']);
            continue;
          }
          if (y === 2 && (x === 50 || x === 51)) continue;
          if (y === 4) {
            if (x === 47 || x === 53) {
              b.push([x, y, z, 'pink_glass']); // Rosy Kirby cheeks
              continue;
            }
            if (x === 48 || x === 52) {
              b.push([x, y, z, 'blue_glass']); // Blue eyes
              continue;
            }
            if (x === 49 || x === 50 || x === 51) {
              b.push([x, y, z, x === 50 ? 'brick' : 'cherry_planks']);
              continue;
            }
          }
          if (y === 5 && (x === 48 || x === 52)) {
            b.push([x, y, z, 'obsidian']);
            continue;
          }
          if (y === 2 && (x === 48 || x === 52)) {
            b.push([x, y, z, 'pink_glass']);
            continue;
          }
          b.push([x, y, z, 'cherry_planks']);
          continue;
        }

        if (y === 2 && (x === 47 || x === 53) && (z === 44 || z === 46)) {
          b.push([x, y, z, 'pink_glass']);
        } else if (y === 2 && z === 42 && (x === 49 || x === 51)) {
          b.push([x, y, z, 'blue_glass']);
        } else {
          b.push([x, y, z, y === 5 ? 'cherry_leaves' : 'cherry_planks']);
        }
      }
    }
  }

  // White eye highlights + pink dome roof (y=6..8) + golden crown
  b.push([48, 6, 48, 'quartz'], [52, 6, 48, 'quartz'], [49, 6, 48, 'cherry_planks'], [50, 6, 48, 'cherry_planks'], [51, 6, 48, 'cherry_planks']);
  for (let x = 47; x <= 53; x++) {
    for (let z = 42; z <= 47; z++) {
      if ((x === 47 || x === 53) && (z === 42 || z === 47)) continue;
      b.push([x, 6, z, 'cherry_planks']);
    }
  }
  for (let x = 48; x <= 52; x++) {
    for (let z = 43; z <= 47; z++) {
      b.push([x, 7, z, 'cherry_leaves']);
    }
  }
  for (let x = 49; x <= 51; x++) {
    for (let z = 44; z <= 46; z++) {
      b.push([x, 8, z, 'glowstone']);
    }
  }
  b.push([50, 9, 45, 'redstone_lamp'], [50, 10, 45, 'glowstone']);

  // Waving Kirby arms!
  b.push(
    [46, 3, 45, 'cherry_planks'],
    [45, 3, 45, 'cherry_planks'],
    [45, 4, 45, 'cherry_planks'],
    [45, 4, 46, 'cherry_planks'],
    [54, 3, 45, 'cherry_planks'],
    [55, 3, 45, 'cherry_planks'],
    [55, 4, 45, 'cherry_planks'],
    [55, 4, 46, 'cherry_planks'],
  );

  // Fully furnished Kirby interior!
  b.push([48, 1, 43, 'bed'], [49, 1, 43, 'bookshelf'], [50, 1, 43, 'bookshelf'], [51, 1, 43, 'bookshelf'], [52, 1, 43, 'enchanting_table']);
  b.push([48, 1, 44, 'crafting_table'], [48, 1, 45, 'furnace'], [52, 1, 44, 'chest'], [52, 1, 45, 'chest']);
  b.push([49, 1, 45, 'cake'], [50, 1, 45, 'cake'], [51, 1, 45, 'cake']);
  for (let x = 48; x <= 52; x++) {
    b.push([x, 1, 46, 'pink_carpet'], [x, 1, 47, 'pink_carpet']);
  }
  b.push([48, 2, 43, 'lantern'], [52, 2, 43, 'lantern'], [48, 3, 47, 'lantern'], [52, 3, 47, 'lantern']);

  // =========================================================================
  // ZONE 2: West Whispy Cherry Giant Tree & Enchanted Forest (x=14..34, z=36..54)
  // =========================================================================
  for (let y = 1; y <= 8; y++) {
    b.push([27, y, 44, 'oak_log'], [28, y, 44, 'oak_log'], [27, y, 45, 'oak_log'], [28, y, 45, 'oak_log']);
  }
  for (let x = 24; x <= 31; x++) {
    for (let z = 41; z <= 48; z++) {
      if ((x === 24 || x === 31) && (z === 41 || z === 48)) continue;
      b.push([x, 8, z, 'cherry_leaves']);
    }
  }
  for (let x = 25; x <= 30; x++) {
    for (let z = 42; z <= 47; z++) {
      b.push([x, 9, z, 'cherry_leaves']);
    }
  }
  for (let x = 26; x <= 29; x++) {
    for (let z = 43; z <= 46; z++) {
      b.push([x, 10, z, 'cherry_leaves']);
    }
  }
  b.push([25, 7, 47, 'lantern'], [30, 7, 47, 'lantern'], [27, 1, 48, 'cake'], [28, 1, 48, 'pink_carpet'], [26, 1, 48, 'flower']);

  // Surrounding enchanted forest trees
  const forestCoords: Array<[number, number, BlockId]> = [
    [16, 38, 'cherry_leaves'],
    [20, 46, 'cherry_leaves'],
    [18, 52, 'oak_leaves'],
    [24, 34, 'cherry_leaves'],
    [33, 38, 'cherry_leaves'],
    [34, 49, 'oak_leaves'],
    [14, 44, 'cherry_leaves'],
    [22, 53, 'cherry_leaves'],
  ];
  for (const [fx, fz, lf] of forestCoords) {
    addTree(b, fx, fz, 3, lf);
  }

  // =========================================================================
  // ZONE 3: East Starlight Observatory Tower (13 tall!) & Giant Floating Warp Star
  // =========================================================================
  for (let y = 1; y <= 11; y++) {
    for (let x = 70; x <= 73; x++) {
      for (let z = 43; z <= 46; z++) {
        const isEdge = x === 70 || x === 73 || z === 43 || z === 46;
        if (!isEdge) continue;
        if (y === 1 && x === 71 && z === 46) {
          b.push([x, 1, z, 'oak_door']);
          continue;
        }
        if (y === 2 && x === 71 && z === 46) continue;
        const win = (y === 4 || y === 7 || y === 10) && (x === 71 || x === 72 || z === 44 || z === 45);
        b.push([x, y, z, win ? 'blue_glass' : y % 2 === 0 ? 'quartz' : 'cherry_planks']);
      }
    }
  }
  for (let x = 69; x <= 74; x++) {
    for (let z = 42; z <= 47; z++) {
      b.push([x, 12, z, x === 69 || x === 74 || z === 42 || z === 47 ? 'pink_glass' : 'quartz']);
    }
  }
  b.push([71, 13, 44, 'glowstone'], [72, 13, 45, 'glowstone'], [71, 14, 44, 'lantern'], [71, 1, 44, 'enchanting_table']);

  // Giant Floating Golden Warp Star (⭐ 传送之星) hovering at (70, 5, 50)
  b.push(
    [70, 5, 50, 'redstone_lamp'],
    [70, 6, 50, 'glowstone'],
    [70, 7, 50, 'glowstone'],
    [70, 4, 50, 'glowstone'],
    [70, 3, 50, 'glowstone'],
    [69, 5, 50, 'glowstone'],
    [68, 5, 50, 'glowstone'],
    [71, 5, 50, 'glowstone'],
    [72, 5, 50, 'glowstone'],
    [70, 5, 49, 'glowstone'],
    [70, 5, 51, 'glowstone'],
  );

  // =========================================================================
  // ZONE 4: Grand Central Arched Bridge over the Crystal River (z=56..60)
  // =========================================================================
  for (let x = 48; x <= 52; x++) {
    b.push([x, 1, 56, 'birch_planks'], [x, 1, 60, 'birch_planks']);
    b.push([x, 2, 57, 'cherry_planks'], [x, 2, 58, 'cherry_planks'], [x, 2, 59, 'cherry_planks']);
  }
  for (let z = 57; z <= 59; z++) {
    b.push([48, 3, z, 'fence'], [52, 3, z, 'fence']);
  }
  b.push([48, 4, 58, 'lantern'], [52, 4, 58, 'lantern']);

  // Secondary West & East bridges so the whole 100x100 continent connects!
  for (const bx of [27, 71]) {
    for (let dx = 0; dx <= 1; dx++) {
      b.push([bx + dx, 1, 56, 'oak_planks'], [bx + dx, 1, 60, 'oak_planks']);
      b.push([bx + dx, 2, 57, 'oak_planks'], [bx + dx, 2, 58, 'oak_planks'], [bx + dx, 2, 59, 'oak_planks']);
    }
    b.push([bx, 3, 58, 'lantern']);
  }

  // =========================================================================
  // ZONE 5: South Royal Boulevard, Welcome Arch, Cake Gazebo & Axolotl Pool
  // =========================================================================
  for (let z = 50; z <= 55; z++) {
    b.push([50, 1, z, 'pink_carpet'], [51, 1, z, 'pink_carpet']);
  }
  for (let z = 61; z <= 73; z++) {
    b.push([50, 1, z, 'pink_carpet'], [51, 1, z, 'pink_carpet']);
  }

  // Grand Welcome Cherry Arch at z=70 (x=47..54)
  for (let y = 1; y <= 5; y++) {
    b.push([47, y, 70, 'quartz'], [54, y, 70, 'quartz']);
  }
  for (let x = 47; x <= 54; x++) {
    b.push([x, 6, 70, x === 50 || x === 51 ? 'glowstone' : 'cherry_planks']);
  }
  b.push([47, 6, 71, 'lantern'], [54, 6, 71, 'lantern']);

  // Southwest Candy Cake Gazebo (x=38..42, z=64..68)
  for (const [gx, gz] of [
    [38, 64],
    [42, 64],
    [38, 68],
    [42, 68],
  ]) {
    b.push([gx, 1, gz, 'birch_planks'], [gx, 2, gz, 'pink_glass'], [gx, 3, gz, 'birch_planks']);
  }
  for (let x = 38; x <= 42; x++) {
    for (let z = 64; z <= 68; z++) {
      b.push([x, 4, z, (x + z) % 2 === 0 ? 'cherry_leaves' : 'cherry_planks']);
    }
  }
  b.push([40, 1, 66, 'cake'], [39, 1, 66, 'lantern'], [41, 1, 66, 'chest']);

  // Southeast Crystal Axolotl Pool (x=57..61, z=64..68)
  for (let x = 57; x <= 61; x++) {
    for (let z = 64; z <= 68; z++) {
      const edge = x === 57 || x === 61 || z === 64 || z === 68;
      b.push([x, 1, z, edge ? 'quartz' : 'water']);
    }
  }
  b.push([57, 2, 64, 'lantern'], [61, 2, 64, 'lantern'], [57, 2, 68, 'flower'], [61, 2, 68, 'flower']);

  // =========================================================================
  // ZONE 6: Northern Snow Kingdom Ice Castle Outpost (x=46..54, z=11..18)
  // =========================================================================
  for (const [cx, cz] of [
    [46, 11],
    [54, 11],
    [46, 18],
    [54, 18],
  ]) {
    for (let y = 1; y <= 6; y++) {
      b.push([cx, y, cz, y <= 2 ? 'snow' : y <= 5 ? 'ice' : 'quartz']);
    }
    b.push([cx, 7, cz, 'lantern']);
  }
  for (let x = 47; x <= 53; x++) {
    b.push([x, 1, 11, 'snow'], [x, 2, 11, 'blue_glass'], [x, 3, 11, 'quartz']);
    if (x < 49 || x > 51) {
      b.push([x, 1, 18, 'snow'], [x, 2, 18, 'blue_glass'], [x, 3, 18, 'quartz']);
    } else {
      b.push([x, 3, 18, 'quartz']);
    }
  }
  for (let z = 12; z <= 17; z++) {
    b.push([46, 1, z, 'snow'], [46, 2, z, 'ice'], [46, 3, z, 'snow']);
    b.push([54, 1, z, 'snow'], [54, 2, z, 'ice'], [54, 3, z, 'snow']);
  }
  b.push([50, 1, 14, 'enchanting_table'], [49, 1, 13, 'chest'], [51, 1, 13, 'bookshelf']);

  // =========================================================================
  // ZONE 7: Southern Sunny Beach Pier & Ocean Pavilion (x=47..53, z=81..92)
  // =========================================================================
  for (let z = 82; z <= 92; z++) {
    b.push([49, 1, z, 'birch_planks'], [50, 1, z, 'birch_planks'], [51, 1, z, 'birch_planks']);
  }
  // Ocean pavilion at the end of the pier (z=88..92)
  for (const [px, pz] of [
    [48, 88],
    [52, 88],
    [48, 92],
    [52, 92],
  ]) {
    b.push([px, 1, pz, 'oak_log'], [px, 2, pz, 'oak_log'], [px, 3, pz, 'oak_log']);
  }
  for (let x = 48; x <= 52; x++) {
    for (let z = 88; z <= 92; z++) {
      b.push([x, 4, z, (x + z) % 2 === 0 ? 'birch_planks' : 'oak_planks']);
    }
  }
  b.push([50, 2, 90, 'cake'], [49, 2, 89, 'lantern'], [51, 2, 89, 'lantern']);

  // Flowers scattered around central meadows
  for (const [fx, fz] of [
    [45, 52],
    [55, 52],
    [47, 63],
    [53, 63],
    [45, 72],
    [55, 72],
    [35, 62],
    [65, 62],
    [44, 82],
    [56, 82],
  ]) {
    b.push([fx, 1, fz, 'flower']);
  }

  return b;
}

export function applyHouseTemplate(grid: VoxelGrid, templateId: HouseTemplateId): number {
  if (templateId === 'kirby_dreamland') {
    applyKirbyContinentBaseplate(grid);
    return placeMany(grid, buildKirbyContinentBlocks());
  }

  // Center starter houses nicely on 100x100, 24x24, or 14x14 grids
  const off = grid.sizeX >= 60 ? 44 : grid.sizeX >= 20 ? 5 : 0;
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
