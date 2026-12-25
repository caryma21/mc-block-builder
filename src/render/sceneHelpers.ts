import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { BiomeId, BlockId, TimeOfDay, Vec3 } from '../core/types';
import { VoxelGrid, type VoxelEntry } from '../core/voxelGrid';

export const SANDBOX_WORLD_SIZE = 100;
export const SANDBOX_MAX_Y = 24;

export interface WorldLandmark {
  id: string;
  nameZh: string;
  icon: string;
  x: number;
  z: number;
  radius: number;
}

export const WORLD_LANDMARKS: readonly WorldLandmark[] = [
  { id: 'castle', nameZh: '卡比主城中心', icon: '🏰', x: 50, z: 46, radius: 28 },
  { id: 'forest', nameZh: '风语樱花巨树', icon: '🌸', x: 27, z: 45, radius: 24 },
  { id: 'tower', nameZh: '星光塔与传送之星', icon: '⭐', x: 71, z: 46, radius: 26 },
  { id: 'snow', nameZh: '北境冰雪堡垒', icon: '❄️', x: 50, z: 15, radius: 28 },
  { id: 'beach', nameZh: '南岸阳光海滩', icon: '🏝️', x: 50, z: 85, radius: 28 },
  { id: 'overview', nameZh: '100×100 全景鸟瞰', icon: '🌍', x: 50, z: 50, radius: 108 },
] as const;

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

export function buildInstancedVoxelBatches(entries: VoxelEntry[]): {
  instancedByBlock: Map<BlockId, VoxelEntry[]>;
  customEntries: VoxelEntry[];
} {
  const instancedByBlock = new Map<BlockId, VoxelEntry[]>();
  const customEntries: VoxelEntry[] = [];

  for (const entry of entries) {
    const shape = BLOCK_MAP[entry.blockId].shape;
    if (shape === 'cube' || shape === 'water') {
      let bucket = instancedByBlock.get(entry.blockId);
      if (!bucket) {
        bucket = [];
        instancedByBlock.set(entry.blockId, bucket);
      }
      bucket.push(entry);
    } else {
      customEntries.push(entry);
    }
  }

  return { instancedByBlock, customEntries };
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
        sunPos: [30, 56, 36],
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
        sunPos: [-32, 22, 28],
        pointLightIntensity: 1.35,
        starsVisible: true,
      };
    case 'night':
      return {
        skyHex: 0x101833,
        fogHex: 0x162247,
        ambientColor: 0x6b82c7,
        ambientIntensity: 0.34,
        sunColor: 0xbad4ff,
        sunIntensity: 0.38,
        sunPos: [-28, 44, -24],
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
    const borderWater = sizeX >= 40 ? 6 : 1;
    const borderSand = sizeX >= 40 ? 10 : 2;
    const distEdge = Math.min(x, z, sizeX - 1 - x, sizeZ - 1 - z);
    return distEdge < borderWater ? 'water' : distEdge < borderSand ? 'sandstone' : 'grass';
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

export function applyKirbyContinentBaseplate(grid: VoxelGrid): void {
  const size = grid.sizeX;
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      let block: BlockId = 'grass';
      if (size >= 60) {
        if (z <= 19) {
          // Northern Snow Kingdom + frozen glacier pond
          const inGlacier = x >= 22 && x <= 34 && z >= 8 && z <= 15;
          block = inGlacier ? 'ice' : 'snow';
        } else if (z >= 87) {
          // Southern sparkling blue ocean
          block = 'water';
        } else if (z >= 83) {
          // Golden sandy beach strip
          block = 'sandstone';
        } else if (z >= 57 && z <= 59 && x >= 2 && x <= size - 3) {
          // Crystal river cutting across the continent!
          block = 'water';
        }
      }
      grid.setInitial(x, 0, z, block, true);
    }
  }
}

export function createSandboxBiomeGrid(
  biome: BiomeId,
  size = SANDBOX_WORLD_SIZE,
  maxY = SANDBOX_MAX_Y,
): VoxelGrid {
  const grid = new VoxelGrid(size, size, maxY);
  swapSandboxBiomeBaseplate(grid, biome);

  const cx = Math.floor(size / 2);
  const placeTree = (tx: number, tz: number, leaves: BlockId) => {
    if (tx < 1 || tz < 1 || tx >= size - 1 || tz >= size - 1) return;
    grid.setInitial(tx, 1, tz, 'oak_log', false);
    grid.setInitial(tx, 2, tz, 'oak_log', false);
    grid.setInitial(tx, 3, tz, 'oak_log', false);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        grid.setInitial(tx + dx, 4, tz + dz, leaves, false);
      }
    }
    grid.setInitial(tx, 5, tz, leaves, false);
  };

  if (size >= 40) {
    // Scenic starter grove around the center plaza of the 100x100 world
    const leaves: BlockId = biome === 'cherry' ? 'cherry_leaves' : 'oak_leaves';
    if (biome !== 'snow') {
      placeTree(cx - 10, cx - 8, leaves);
      placeTree(cx + 10, cx - 8, leaves);
      placeTree(cx - 12, cx + 6, leaves);
      placeTree(cx + 12, cx + 6, leaves);
      grid.setInitial(cx - 8, 1, cx - 6, 'flower', false);
      grid.setInitial(cx + 8, 1, cx - 6, 'flower', false);
    } else {
      grid.setInitial(cx - 8, 1, cx - 8, 'ice', false);
      grid.setInitial(cx - 8, 2, cx - 8, 'ice', false);
      grid.setInitial(cx + 8, 1, cx - 8, 'snow', false);
      grid.setInitial(cx + 8, 2, cx - 8, 'glowstone', false);
    }
  } else if (biome === 'cherry') {
    placeTree(1, 1, 'cherry_leaves');
    placeTree(size - 2, 1, 'cherry_leaves');
  } else if (biome === 'grass') {
    placeTree(1, 1, 'oak_leaves');
  }

  return grid;
}
