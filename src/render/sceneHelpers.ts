import * as THREE from 'three';
import type { BiomeId, BlockId, TimeOfDay, Vec3 } from '../core/types';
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

export function computeThumbnailDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth = 240,
): { width: number; height: number } {
  if (srcWidth <= 0 || srcHeight <= 0) {
    return { width: maxWidth, height: Math.round((maxWidth * 3) / 4) };
  }
  const scale = Math.min(1, maxWidth / srcWidth);
  return {
    width: Math.max(1, Math.round(srcWidth * scale)),
    height: Math.max(1, Math.round(srcHeight * scale)),
  };
}

export function disposeObject3DResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        for (const m of mat) m.dispose();
      } else if (mat) {
        mat.dispose();
      }
    }
  });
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

function biomeFloorBlock(biome: BiomeId, x: number, z: number, sizeX: number, sizeZ: number): BlockId {
  if (biome === 'snow') return 'snow';
  if (biome === 'island') {
    const edge = x === 0 || z === 0 || x === sizeX - 1 || z === sizeZ - 1;
    const innerSand = x === 1 || z === 1 || x === sizeX - 2 || z === sizeZ - 2;
    return edge ? 'water' : innerSand ? 'sandstone' : 'grass';
  }
  return 'grass';
}

export function swapSandboxBiomeBaseplate(grid: VoxelGrid, biome: BiomeId): void {
  for (let x = 0; x < grid.sizeX; x++) {
    for (let z = 0; z < grid.sizeZ; z++) {
      grid.setInitial(x, 0, z, biomeFloorBlock(biome, x, z, grid.sizeX, grid.sizeZ), true);
    }
  }
}

export const SANDBOX_WORLD_SIZE = 24;
export const SANDBOX_MAX_Y = 16;

export function createSandboxBiomeGrid(
  biome: BiomeId,
  size = SANDBOX_WORLD_SIZE,
  maxY = SANDBOX_MAX_Y,
): VoxelGrid {
  const grid = new VoxelGrid(size, size, maxY);
  swapSandboxBiomeBaseplate(grid, biome);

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
