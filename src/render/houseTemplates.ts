import type { BiomeId, BlockId } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';

export type HouseTemplateId = 'cherry_cottage' | 'snow_fort' | 'island_pavilion';

export interface HouseTemplateDef {
  id: HouseTemplateId;
  nameZh: string;
  descZh: string;
  icon: string;
  biome: BiomeId;
}

export const HOUSE_TEMPLATES: readonly HouseTemplateDef[] = [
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

function placeMany(grid: VoxelGrid, blocks: Array<[number, number, number, BlockId]>): number {
  let placed = 0;
  for (const [x, y, z, id] of blocks) {
    if (grid.place(x, y, z, id)) placed++;
  }
  return placed;
}

export function applyHouseTemplate(grid: VoxelGrid, templateId: HouseTemplateId): number {
  const blocks: Array<[number, number, number, BlockId]> = [];

  if (templateId === 'cherry_cottage') {
    // 5x5 cozy cherry cottage at x=4..8, z=4..8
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
              isCorner ? 'oak_log' : (x === 5 || x === 7) && z === 8 ? 'pink_glass' : x === 4 && z === 6 ? 'pink_glass' : 'cherry_planks',
            ]);
            blocks.push([x, 3, z, isCorner ? 'oak_log' : 'cherry_planks']);
          }
        }
        // Cozy pink roof border (leaves center open or roofed)
        blocks.push([x, 4, z, isEdge ? 'cherry_leaves' : 'birch_planks']);
      }
    }
    // Cute interior furniture!
    blocks.push([5, 1, 5, 'bed']);
    blocks.push([7, 1, 5, 'crafting_table']);
    blocks.push([6, 1, 6, 'pink_carpet']);
    blocks.push([7, 1, 6, 'cake']);
    blocks.push([5, 1, 7, 'lantern']);
    blocks.push([5, 1, 9, 'flower']);
    blocks.push([7, 1, 9, 'flower']);
  } else if (templateId === 'snow_fort') {
    // 6x6 snow & ice castle shell at x=4..9, z=4..9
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
      // Back wall
      blocks.push([i, 1, 4, 'snow'], [i, 2, 4, 'blue_glass'], [i, 3, 4, 'quartz']);
      // Left & right walls
      blocks.push([4, 1, i, 'snow'], [4, 2, i, 'ice'], [4, 3, i, 'snow']);
      blocks.push([9, 1, i, 'snow'], [9, 2, i, 'ice'], [9, 3, i, 'snow']);
      // Front wall with wide gate at x=6,7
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
    // Island pavilion at x=4..8, z=4..8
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
