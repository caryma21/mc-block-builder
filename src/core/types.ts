import type { ItemId } from '../items/itemGuide';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type BlockCategory = 'basic' | 'stone' | 'decor' | 'nature' | 'home';

export type BlockShape =
  | 'cube'
  | 'torch'
  | 'flower'
  | 'door'
  | 'fence'
  | 'water'
  | 'bed'
  | 'enchanting'
  | 'chest'
  | 'cake'
  | 'lantern'
  | 'carpet';

export type BlockSoundGroup = 'wood' | 'stone' | 'glass' | 'grass' | 'water';

export type BlockId =
  | 'grass'
  | 'dirt'
  | 'oak_log'
  | 'oak_planks'
  | 'birch_planks'
  | 'cherry_planks'
  | 'cobblestone'
  | 'brick'
  | 'quartz'
  | 'snow'
  | 'ice'
  | 'obsidian'
  | 'sandstone'
  | 'mossy_stone'
  | 'glass'
  | 'pink_glass'
  | 'blue_glass'
  | 'oak_door'
  | 'fence'
  | 'bookshelf'
  | 'bed'
  | 'torch'
  | 'redstone_lamp'
  | 'glowstone'
  | 'water'
  | 'oak_leaves'
  | 'cherry_leaves'
  | 'flower'
  | 'crafting_table'
  | 'furnace'
  | 'enchanting_table'
  | 'chest'
  | 'cake'
  | 'lantern'
  | 'pink_carpet';

export interface BlockDef {
  id: BlockId;
  nameZh: string;
  category: BlockCategory;
  shape: BlockShape;
  solid: boolean;
  transparent: boolean;
  lightRadius: number;
  isGlass: boolean;
  isColoredGlass: boolean;
  isWater: boolean;
  isFlower: boolean;
  heightCells: 1 | 2;
  soundGroup: BlockSoundGroup;
  primaryColor: string;
  secondaryColor: string;
}

export type MobFaction = 'heroes' | 'animals' | 'overworld_mobs' | 'nether_end' | 'kirby';

export type MobTemplate = 'humanoid' | 'quadruped' | 'tall_float' | 'boss' | 'kirby';

export type MobSoundType =
  | 'cheer'
  | 'cat'
  | 'dog'
  | 'sheep'
  | 'pig'
  | 'cow'
  | 'chicken'
  | 'creeper'
  | 'enderman'
  | 'zombie'
  | 'skeleton'
  | 'spider'
  | 'slime'
  | 'ghast'
  | 'blaze'
  | 'dragon'
  | 'allay';

export type MobId =
  // heroes (6)
  | 'steve'
  | 'alex'
  | 'villager'
  | 'wandering_trader'
  | 'iron_golem'
  | 'snow_golem'
  // animals (12)
  | 'cat'
  | 'wolf'
  | 'sheep'
  | 'pig'
  | 'cow'
  | 'chicken'
  | 'fox'
  | 'panda'
  | 'bee'
  | 'axolotl'
  | 'rabbit'
  | 'allay'
  // overworld_mobs (10)
  | 'creeper'
  | 'enderman'
  | 'zombie'
  | 'skeleton'
  | 'spider'
  | 'slime'
  | 'witch'
  | 'drowned'
  | 'phantom'
  | 'warden'
  // nether_end (8)
  | 'piglin'
  | 'zombified_piglin'
  | 'blaze'
  | 'ghast'
  | 'magma_cube'
  | 'wither_skeleton'
  | 'wither'
  | 'ender_dragon'
  // kirby family (6)
  | 'kirby'
  | 'kirby_star'
  | 'kirby_creeper'
  | 'kirby_enderman'
  | 'kirby_axolotl'
  | 'kirby_hypernova';

export interface MobPalette {
  body: string;
  head: string;
  accent: string;
  limb: string;
  eye: string;
}

export interface MobDef {
  id: MobId;
  nameZh: string;
  nameEn: string;
  faction: MobFaction;
  template: MobTemplate;
  heightBlocks: number;
  flying: boolean;
  fearsWater: boolean;
  bioZh: string;
  pokeTextZh: string;
  soundType: MobSoundType;
  palette: MobPalette;
}

export interface PlacedMob {
  id: string;
  mobId: MobId;
  x: number;
  y: number;
  z: number;
  heldItem?: ItemId;
  isHero?: boolean;
  copiedAbility?: string;
  eatenMobId?: MobId;
}

export type BiomeId = 'grass' | 'snow' | 'cherry' | 'island';

export type TimeOfDay = 'day' | 'dusk' | 'night';

export type ToolMode = 'place' | 'break' | 'mob' | 'equip' | 'kirby';

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface ObjectiveResult {
  id: string;
  labelZh: string;
  passed: boolean;
  detailZh?: string;
}

export interface SerializedVoxel {
  x: number;
  y: number;
  z: number;
  blockId: BlockId;
  fixed?: boolean;
  doorHalf?: 'bottom' | 'top';
  doorAxis?: 'x' | 'z';
  doorOpen?: boolean;
}

export interface GroundPatch {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  blockId: BlockId;
}

export interface SandboxSlot {
  name: string;
  biome: BiomeId;
  timeOfDay: TimeOfDay;
  sizeX?: number;
  sizeZ?: number;
  maxY?: number;
  baseStyle?: 'biome' | 'kirby_continent';
  kirbyShiftX?: number;
  kirbyShiftZ?: number;
  groundPatches?: GroundPatch[];
  voxels: SerializedVoxel[];
  mobs: PlacedMob[];
  savedAt: number;
  thumbnail?: string;
}

export interface ExportedWorldFile {
  format: 'cyan-mc-world';
  version: 1;
  exportedAt: number;
  slot: SandboxSlot;
}

export interface SaveData {
  version: 1;
  completedLevels: LevelId[];
  unlockedMobs: MobId[];
  parentUnlockAll: boolean;
  soundEnabled: boolean;
  sandboxSlots: Array<SandboxSlot | null>;
  sandboxDraft: SandboxSlot | null;
}
