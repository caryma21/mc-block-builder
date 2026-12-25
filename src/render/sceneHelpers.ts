import type { BiomeId, TimeOfDay, Vec3 } from '../core/types';
import { VoxelGrid } from '../core/voxelGrid';

export interface TimeLightingConfig {
  skyHex: number;
  fogHex: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  pointLightIntensity: number;
  starsVisible: boolean;
}

export function computePlacementTarget(
  hitCell: Vec3,
  faceNormal: Vec3,
  sliceY: number | null,
): Vec3 | null {
  const target: Vec3 = {
    x: hitCell.x + Math.round(faceNormal.x),
    y: hitCell.y + Math.round(faceNormal.y),
    z: hitCell.z + Math.round(faceNormal.z),
  };
  if (sliceY !== null && target.y > sliceY) {
    return null;
  }
  return target;
}

export function getTimeOfDayLighting(time: TimeOfDay): TimeLightingConfig {
  switch (time) {
    case 'day':
      return {
        skyHex: 0x87cefa,
        fogHex: 0xa6dcff,
        ambientColor: 0xffffff,
        ambientIntensity: 0.78,
        sunColor: 0xfff8e1,
        sunIntensity: 1.05,
        sunPos: [14, 24, 16],
        pointLightIntensity: 0.45,
        starsVisible: false,
      };
    case 'dusk':
      return {
        skyHex: 0xf08c55,
        fogHex: 0xd97d60,
        ambientColor: 0xffd2a6,
        ambientIntensity: 0.52,
        sunColor: 0xff9b54,
        sunIntensity: 0.75,
        sunPos: [-16, 10, 14],
        pointLightIntensity: 1.35,
        starsVisible: true,
      };
    case 'night':
      return {
        skyHex: 0x101833,
        fogHex: 0x162247,
        ambientColor: 0x6b82c7,
        ambientIntensity: 0.32,
        sunColor: 0xbad4ff,
        sunIntensity: 0.35,
        sunPos: [-12, 20, -10],
        pointLightIntensity: 2.3,
        starsVisible: true,
      };
  }
}

export const BIOMES: readonly { id: BiomeId; nameZh: string; icon: string }[] = [
  { id: 'grass', nameZh: '绿意草地', icon: '🌿' },
  { id: 'snow', nameZh: '冰雪王国', icon: '❄️' },
  { id: 'cherry', nameZh: '樱花山谷', icon: '🌸' },
  { id: 'island', nameZh: '阳光海岛', icon: '🏝️' },
] as const;

export function createSandboxBiomeGrid(biome: BiomeId, size = 14): VoxelGrid {
  const grid = new VoxelGrid(size, size, 12);
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      if (biome === 'snow') {
        grid.setInitial(x, 0, z, 'snow', true);
      } else if (biome === 'island') {
        const edge = x === 0 || z === 0 || x === size - 1 || z === size - 1;
        const innerSand = x === 1 || z === 1 || x === size - 2 || z === size - 2;
        grid.setInitial(x, 0, z, edge ? 'water' : innerSand ? 'sandstone' : 'grass', true);
      } else {
        grid.setInitial(x, 0, z, 'grass', true);
      }
    }
  }

  // Cute signature starter trees / decor on corners so sandbox feels alive immediately!
  if (biome === 'cherry') {
    const placeCherryTree = (tx: number, tz: number) => {
      grid.setInitial(tx, 1, tz, 'oak_log', false);
      grid.setInitial(tx, 2, tz, 'oak_log', false);
      grid.setInitial(tx, 3, tz, 'oak_log', false);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.setInitial(tx + dx, 4, tz + dz, 'cherry_leaves', false);
        }
      }
      grid.setInitial(tx, 5, tz, 'cherry_leaves', false);
    };
    placeCherryTree(1, 1);
    placeCherryTree(size - 2, 1);
    grid.setInitial(2, 1, 2, 'flower', false);
    grid.setInitial(size - 3, 1, 2, 'flower', false);
  } else if (biome === 'grass') {
    grid.setInitial(1, 1, 1, 'oak_log', false);
    grid.setInitial(1, 2, 1, 'oak_log', false);
    grid.setInitial(1, 3, 1, 'oak_leaves', false);
    grid.setInitial(0, 3, 1, 'oak_leaves', false);
    grid.setInitial(2, 3, 1, 'oak_leaves', false);
    grid.setInitial(1, 3, 0, 'oak_leaves', false);
    grid.setInitial(1, 3, 2, 'oak_leaves', false);
    grid.setInitial(1, 4, 1, 'oak_leaves', false);
    grid.setInitial(2, 1, 2, 'flower', false);
  } else if (biome === 'snow') {
    grid.setInitial(1, 1, 1, 'ice', false);
    grid.setInitial(1, 2, 1, 'ice', false);
    grid.setInitial(size - 2, 1, 1, 'snow', false);
    grid.setInitial(size - 2, 2, 1, 'glowstone', false);
  } else if (biome === 'island') {
    grid.setInitial(2, 1, 2, 'oak_log', false);
    grid.setInitial(2, 2, 2, 'oak_log', false);
    grid.setInitial(2, 3, 2, 'oak_leaves', false);
    grid.setInitial(1, 3, 2, 'oak_leaves', false);
    grid.setInitial(3, 3, 2, 'oak_leaves', false);
    grid.setInitial(2, 3, 1, 'oak_leaves', false);
    grid.setInitial(2, 3, 3, 'oak_leaves', false);
  }

  return grid;
}
