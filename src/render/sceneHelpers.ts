import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { BiomeId, BlockId, GroundPatch, TimeOfDay, Vec3 } from '../core/types';
import { VoxelGrid, type VoxelEntry } from '../core/voxelGrid';

export const SANDBOX_WORLD_SIZE = 100;
export const SANDBOX_MAX_Y = 24;
export const MIN_WORLD_SIZE = 16;
export const MAX_WORLD_SIZE = 200;
export const MIN_WORLD_HEIGHT = 12;
export const MAX_WORLD_HEIGHT = 40;

export const GROUND_FILL_OPTIONS: readonly { id: BlockId; nameZh: string; icon: string }[] = [
  { id: 'grass', nameZh: '绿草地', icon: '🌿' },
  { id: 'snow', nameZh: '冰雪地', icon: '❄️' },
  { id: 'sandstone', nameZh: '黄金沙滩', icon: '🏖️' },
  { id: 'water', nameZh: '碧蓝水域', icon: '🌊' },
  { id: 'cherry_planks', nameZh: '樱花木台', icon: '🌸' },
  { id: 'cobblestone', nameZh: '石板广场', icon: '🪨' },
] as const;

export function clampWorldSize(n: number): number {
  if (!Number.isFinite(n)) return SANDBOX_WORLD_SIZE;
  return Math.max(MIN_WORLD_SIZE, Math.min(MAX_WORLD_SIZE, Math.round(n)));
}

export function clampWorldHeight(n: number): number {
  if (!Number.isFinite(n)) return SANDBOX_MAX_Y;
  return Math.max(MIN_WORLD_HEIGHT, Math.min(MAX_WORLD_HEIGHT, Math.round(n)));
}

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

export function applyKirbyContinentBaseplate(grid: VoxelGrid, shiftX = 0, shiftZ = 0): void {
  const baseSize = SANDBOX_WORLD_SIZE;
  for (let x = 0; x < grid.sizeX; x++) {
    for (let z = 0; z < grid.sizeZ; z++) {
      const ox = x - shiftX;
      const oz = z - shiftZ;
      let block: BlockId = 'grass';
      if (ox >= 0 && ox < baseSize && oz >= 0 && oz < baseSize) {
        if (oz <= 19) {
          // Northern Snow Kingdom + frozen glacier pond
          const inGlacier = ox >= 22 && ox <= 34 && oz >= 8 && oz <= 15;
          block = inGlacier ? 'ice' : 'snow';
        } else if (oz >= 87) {
          // Southern sparkling blue ocean
          block = 'water';
        } else if (oz >= 83) {
          // Golden sandy beach strip
          block = 'sandstone';
        } else if (oz >= 57 && oz <= 59 && ox >= 2 && ox <= baseSize - 3) {
          // Crystal river cutting across the continent!
          block = 'water';
        }
      }
      grid.setInitial(x, 0, z, block, true);
    }
  }
}

export function applyGroundPatches(grid: VoxelGrid, patches?: GroundPatch[]): void {
  if (!patches || patches.length === 0) return;
  for (const p of patches) {
    const x1 = Math.max(0, Math.min(grid.sizeX - 1, Math.min(p.x1, p.x2)));
    const x2 = Math.max(0, Math.min(grid.sizeX - 1, Math.max(p.x1, p.x2)));
    const z1 = Math.max(0, Math.min(grid.sizeZ - 1, Math.min(p.z1, p.z2)));
    const z2 = Math.max(0, Math.min(grid.sizeZ - 1, Math.max(p.z1, p.z2)));
    for (let x = x1; x <= x2; x++) {
      for (let z = z1; z <= z2; z++) {
        grid.setInitial(x, 0, z, p.blockId, true);
      }
    }
  }
}

export function shiftGroundPatches(
  patches: GroundPatch[],
  shiftX: number,
  shiftZ: number,
  sizeX: number,
  sizeZ: number,
): GroundPatch[] {
  const out: GroundPatch[] = [];
  for (const p of patches) {
    const x1 = Math.max(0, p.x1 + shiftX);
    const x2 = Math.min(sizeX - 1, p.x2 + shiftX);
    const z1 = Math.max(0, p.z1 + shiftZ);
    const z2 = Math.min(sizeZ - 1, p.z2 + shiftZ);
    if (x1 <= x2 && z1 <= z2) {
      out.push({ x1, z1, x2, z2, blockId: p.blockId });
    }
  }
  return out;
}

export function createCustomSandboxGrid(
  biome: BiomeId,
  rawSizeX: number,
  rawSizeZ: number,
  rawMaxY = SANDBOX_MAX_Y,
): VoxelGrid {
  const sizeX = clampWorldSize(rawSizeX);
  const sizeZ = clampWorldSize(rawSizeZ);
  const maxY = clampWorldHeight(rawMaxY);
  const grid = new VoxelGrid(sizeX, sizeZ, maxY);
  swapSandboxBiomeBaseplate(grid, biome);

  const cx = Math.floor(sizeX / 2);
  const cz = Math.floor(sizeZ / 2);
  const placeTree = (tx: number, tz: number, leaves: BlockId) => {
    if (tx < 1 || tz < 1 || tx >= sizeX - 1 || tz >= sizeZ - 1) return;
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

  if (Math.min(sizeX, sizeZ) >= 40) {
    const leaves: BlockId = biome === 'cherry' ? 'cherry_leaves' : 'oak_leaves';
    if (biome !== 'snow') {
      placeTree(cx - 10, cz - 8, leaves);
      placeTree(cx + 10, cz - 8, leaves);
      placeTree(cx - 12, cz + 6, leaves);
      placeTree(cx + 12, cz + 6, leaves);
      grid.setInitial(cx - 8, 1, cz - 6, 'flower', false);
      grid.setInitial(cx + 8, 1, cz - 6, 'flower', false);
    } else {
      grid.setInitial(cx - 8, 1, cz - 8, 'ice', false);
      grid.setInitial(cx - 8, 2, cz - 8, 'ice', false);
      grid.setInitial(cx + 8, 1, cz - 8, 'snow', false);
      grid.setInitial(cx + 8, 2, cz - 8, 'glowstone', false);
    }
  } else if (biome === 'cherry') {
    placeTree(1, 1, 'cherry_leaves');
    placeTree(sizeX - 2, 1, 'cherry_leaves');
  } else if (biome === 'grass') {
    placeTree(1, 1, 'oak_leaves');
  }

  return grid;
}

export function createSandboxBiomeGrid(
  biome: BiomeId,
  size = SANDBOX_WORLD_SIZE,
  maxY = SANDBOX_MAX_Y,
): VoxelGrid {
  return createCustomSandboxGrid(biome, size, size, maxY);
}

export interface GroundExpandOptions {
  addNorth?: number;
  addSouth?: number;
  addWest?: number;
  addEast?: number;
  fillBlock: BlockId;
  maxY?: number;
}

export interface WorldResizeResult {
  grid: VoxelGrid;
  shiftX: number;
  shiftZ: number;
  addedTiles: number;
  newGroundPatches: GroundPatch[];
}

export function expandWorldGround(grid: VoxelGrid, opts: GroundExpandOptions): WorldResizeResult {
  const reqWest = Math.max(0, Math.round(opts.addWest ?? 0));
  const reqEast = Math.max(0, Math.round(opts.addEast ?? 0));
  const reqNorth = Math.max(0, Math.round(opts.addNorth ?? 0));
  const reqSouth = Math.max(0, Math.round(opts.addSouth ?? 0));

  const availX = Math.max(0, MAX_WORLD_SIZE - grid.sizeX);
  const availZ = Math.max(0, MAX_WORLD_SIZE - grid.sizeZ);

  let addWest = reqWest;
  let addEast = reqEast;
  if (addWest + addEast > availX) {
    if (reqWest > 0 && reqEast > 0) {
      addWest = Math.floor(availX / 2);
      addEast = availX - addWest;
    } else if (reqWest > 0) {
      addWest = availX;
      addEast = 0;
    } else {
      addWest = 0;
      addEast = availX;
    }
  }

  let addNorth = reqNorth;
  let addSouth = reqSouth;
  if (addNorth + addSouth > availZ) {
    if (reqNorth > 0 && reqSouth > 0) {
      addNorth = Math.floor(availZ / 2);
      addSouth = availZ - addNorth;
    } else if (reqNorth > 0) {
      addNorth = availZ;
      addSouth = 0;
    } else {
      addNorth = 0;
      addSouth = availZ;
    }
  }

  const nextX = grid.sizeX + addWest + addEast;
  const nextZ = grid.sizeZ + addNorth + addSouth;
  const nextMaxY = clampWorldHeight(opts.maxY ?? grid.maxY);

  const nextGrid = new VoxelGrid(nextX, nextZ, nextMaxY);
  const newGroundPatches: GroundPatch[] = [];

  // Record rectangular patches for newly added strips
  if (addNorth > 0) {
    newGroundPatches.push({ x1: 0, z1: 0, x2: nextX - 1, z2: addNorth - 1, blockId: opts.fillBlock });
  }
  if (addSouth > 0) {
    newGroundPatches.push({
      x1: 0,
      z1: addNorth + grid.sizeZ,
      x2: nextX - 1,
      z2: nextZ - 1,
      blockId: opts.fillBlock,
    });
  }
  if (addWest > 0) {
    newGroundPatches.push({
      x1: 0,
      z1: addNorth,
      x2: addWest - 1,
      z2: addNorth + grid.sizeZ - 1,
      blockId: opts.fillBlock,
    });
  }
  if (addEast > 0) {
    newGroundPatches.push({
      x1: addWest + grid.sizeX,
      z1: addNorth,
      x2: nextX - 1,
      z2: addNorth + grid.sizeZ - 1,
      blockId: opts.fillBlock,
    });
  }

  // Fill new ground strips first
  applyGroundPatches(nextGrid, newGroundPatches);

  // Copy ALL existing voxels (ground + user buildings) shifted cleanly
  for (const e of grid.entries()) {
    const nx = e.x + addWest;
    const nz = e.z + addNorth;
    if (e.y <= nextMaxY) {
      nextGrid.setCellRaw(nx, e.y, nz, {
        blockId: e.blockId,
        fixed: e.fixed,
        doorHalf: e.doorHalf,
        doorAxis: e.doorAxis,
        doorOpen: e.doorOpen,
      });
    }
  }

  const addedTiles = nextX * nextZ - grid.sizeX * grid.sizeZ;
  return {
    grid: nextGrid,
    shiftX: addWest,
    shiftZ: addNorth,
    addedTiles,
    newGroundPatches,
  };
}

export function resizeWorldGrid(
  grid: VoxelGrid,
  opts: { sizeX: number; sizeZ: number; maxY?: number; fillBlock: BlockId },
): WorldResizeResult {
  const targetX = clampWorldSize(opts.sizeX);
  const targetZ = clampWorldSize(opts.sizeZ);
  const targetMaxY = clampWorldHeight(opts.maxY ?? grid.maxY);

  const shiftX = Math.floor((targetX - grid.sizeX) / 2);
  const shiftZ = Math.floor((targetZ - grid.sizeZ) / 2);

  const nextGrid = new VoxelGrid(targetX, targetZ, targetMaxY);
  const newGroundPatches: GroundPatch[] = [];

  // Fill entire baseplate with fillBlock first so any newly exposed border has ground
  for (let x = 0; x < targetX; x++) {
    for (let z = 0; z < targetZ; z++) {
      nextGrid.setInitial(x, 0, z, opts.fillBlock, true);
    }
  }

  // Compute border patches where new ground was added
  const oldX1 = Math.max(0, shiftX);
  const oldX2 = Math.min(targetX - 1, shiftX + grid.sizeX - 1);
  const oldZ1 = Math.max(0, shiftZ);
  const oldZ2 = Math.min(targetZ - 1, shiftZ + grid.sizeZ - 1);

  if (oldZ1 > 0) {
    newGroundPatches.push({ x1: 0, z1: 0, x2: targetX - 1, z2: oldZ1 - 1, blockId: opts.fillBlock });
  }
  if (oldZ2 < targetZ - 1) {
    newGroundPatches.push({ x1: 0, z1: oldZ2 + 1, x2: targetX - 1, z2: targetZ - 1, blockId: opts.fillBlock });
  }
  if (oldX1 > 0 && oldZ1 <= oldZ2) {
    newGroundPatches.push({ x1: 0, z1: oldZ1, x2: oldX1 - 1, z2: oldZ2, blockId: opts.fillBlock });
  }
  if (oldX2 < targetX - 1 && oldZ1 <= oldZ2) {
    newGroundPatches.push({ x1: oldX2 + 1, z1: oldZ1, x2: targetX - 1, z2: oldZ2, blockId: opts.fillBlock });
  }

  // Copy all existing cells that fit inside new bounds
  for (const e of grid.entries()) {
    const nx = e.x + shiftX;
    const nz = e.z + shiftZ;
    if (nextGrid.inBounds(nx, e.y, nz)) {
      nextGrid.setCellRaw(nx, e.y, nz, {
        blockId: e.blockId,
        fixed: e.fixed,
        doorHalf: e.doorHalf,
        doorAxis: e.doorAxis,
        doorOpen: e.doorOpen,
      });
    }
  }

  const addedTiles = Math.max(0, targetX * targetZ - grid.sizeX * grid.sizeZ);
  return {
    grid: nextGrid,
    shiftX,
    shiftZ,
    addedTiles,
    newGroundPatches,
  };
}

export function getDynamicLandmarks(
  grid: VoxelGrid,
  isKirbyContinent = false,
  kirbyShiftX = 0,
  kirbyShiftZ = 0,
): WorldLandmark[] {
  const cx = Math.floor(grid.sizeX / 2);
  const cz = Math.floor(grid.sizeZ / 2);
  const maxDim = Math.max(grid.sizeX, grid.sizeZ);
  const overviewRadius = Math.max(28, Math.min(260, Math.round(maxDim * 1.08)));

  if (isKirbyContinent) {
    const list: WorldLandmark[] = WORLD_LANDMARKS.filter((lm) => lm.id !== 'overview')
      .map((lm) => ({
        ...lm,
        x: Math.max(2, Math.min(grid.sizeX - 3, lm.x + kirbyShiftX)),
        z: Math.max(2, Math.min(grid.sizeZ - 3, lm.z + kirbyShiftZ)),
      }));
    list.push({
      id: 'overview',
      nameZh: `${grid.sizeX}×${grid.sizeZ} 全景鸟瞰`,
      icon: '🌍',
      x: cx,
      z: cz,
      radius: overviewRadius,
    });
    return list;
  }

  const padX = Math.max(4, Math.floor(grid.sizeX * 0.14));
  const padZ = Math.max(4, Math.floor(grid.sizeZ * 0.14));
  return [
    { id: 'center', nameZh: '世界中心广场', icon: '🏡', x: cx, z: cz, radius: Math.min(34, Math.max(18, Math.round(maxDim * 0.3))) },
    { id: 'north', nameZh: '北边新建地皮', icon: '⬆️', x: cx, z: padZ, radius: 28 },
    { id: 'south', nameZh: '南边新建地皮', icon: '⬇️', x: cx, z: grid.sizeZ - 1 - padZ, radius: 28 },
    { id: 'west', nameZh: '西边新建地皮', icon: '⬅️', x: padX, z: cz, radius: 28 },
    { id: 'east', nameZh: '东边新建地皮', icon: '➡️', x: grid.sizeX - 1 - padX, z: cz, radius: 28 },
    { id: 'overview', nameZh: `${grid.sizeX}×${grid.sizeZ} 全景鸟瞰`, icon: '🌍', x: cx, z: cz, radius: overviewRadius },
  ];
}
