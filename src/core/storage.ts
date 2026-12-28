import { BLOCK_MAP } from './blocks';
import { isValidKirbyAbilityId } from '../characters/kirbyCopySystem';
import { MOB_MAP } from '../characters/roster';
import { ITEM_GUIDE_MAP, type ItemId } from '../items/itemGuide';
import type {
  BiomeId,
  BlockId,
  ExportedWorldFile,
  GroundPatch,
  LevelId,
  MobId,
  PlacedMob,
  SandboxSlot,
  SaveData,
  SerializedVoxel,
  TimeOfDay,
} from './types';

export const STORAGE_KEY = 'mc-block-builder:v1';
export const MAX_SANDBOX_SLOTS = 6;
export const STARTER_MOBS: readonly MobId[] = [
  'steve',
  'alex',
  'creeper',
  'enderman',
  'cat',
  'sheep',
  'kirby',
  'kirby_star',
  'kirby_creeper',
  'kirby_enderman',
  'kirby_axolotl',
  'kirby_hypernova',
] as const;

const VALID_BIOMES = new Set<BiomeId>(['grass', 'snow', 'cherry', 'island']);
const VALID_TIMES = new Set<TimeOfDay>(['day', 'dusk', 'night']);

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function createBrowserAdapter(): StorageAdapter {
  return {
    getItem(key: string): string | null {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
      } catch {
        return null;
      }
      return null;
    },
    setItem(key: string, value: string): void {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    },
  };
}

export function createDefaultSaveData(): SaveData {
  return {
    version: 1,
    completedLevels: [],
    unlockedMobs: [...STARTER_MOBS],
    parentUnlockAll: false,
    soundEnabled: true,
    sandboxSlots: Array.from({ length: MAX_SANDBOX_SLOTS }, () => null),
    sandboxDraft: null,
  };
}

function isValidMobId(value: unknown): value is MobId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MOB_MAP, value);
}

function isValidBlockId(value: unknown): value is BlockId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(BLOCK_MAP, value);
}

function isValidItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ITEM_GUIDE_MAP, value);
}

function sanitizeSlot(candidate: unknown, index: number): SandboxSlot | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = candidate as Partial<SandboxSlot>;
  if (!Array.isArray(raw.voxels)) return null;

  const voxels: SerializedVoxel[] = [];
  for (const v of raw.voxels) {
    if (
      v &&
      typeof v === 'object' &&
      Number.isInteger(v.x) &&
      Number.isInteger(v.y) &&
      Number.isInteger(v.z) &&
      isValidBlockId(v.blockId)
    ) {
      voxels.push({
        x: v.x,
        y: v.y,
        z: v.z,
        blockId: v.blockId,
        fixed: Boolean(v.fixed),
        doorHalf: v.doorHalf === 'top' || v.doorHalf === 'bottom' ? v.doorHalf : undefined,
        doorAxis: v.doorAxis === 'x' || v.doorAxis === 'z' ? v.doorAxis : undefined,
        doorOpen: typeof v.doorOpen === 'boolean' ? v.doorOpen : undefined,
      });
    }
  }

  const mobs: PlacedMob[] = [];
  if (Array.isArray(raw.mobs)) {
    for (const m of raw.mobs) {
      if (
        m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        isValidMobId(m.mobId) &&
        typeof m.x === 'number' &&
        typeof m.y === 'number' &&
        typeof m.z === 'number'
      ) {
        const heldItem = isValidItemId(m.heldItem) ? m.heldItem : undefined;
        const copiedAbility = isValidKirbyAbilityId(m.copiedAbility) ? m.copiedAbility : undefined;
        const eatenMobId = isValidMobId(m.eatenMobId) ? m.eatenMobId : undefined;
        mobs.push({
          id: m.id,
          mobId: m.mobId,
          x: m.x,
          y: m.y,
          z: m.z,
          ...(heldItem ? { heldItem } : {}),
          ...(m.isHero ? { isHero: true } : {}),
          ...(copiedAbility ? { copiedAbility } : {}),
          ...(eatenMobId ? { eatenMobId } : {}),
        });
      }
    }
  }

  const biome: BiomeId = VALID_BIOMES.has(raw.biome as BiomeId) ? (raw.biome as BiomeId) : 'grass';
  const timeOfDay: TimeOfDay = VALID_TIMES.has(raw.timeOfDay as TimeOfDay) ? (raw.timeOfDay as TimeOfDay) : 'day';
  const name = typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name.slice(0, 40) : `我的方块小屋 ${index + 1}`;
  const thumbnail =
    typeof raw.thumbnail === 'string' && raw.thumbnail.startsWith('data:image/') ? raw.thumbnail : undefined;

  const sizeX =
    typeof raw.sizeX === 'number' && Number.isInteger(raw.sizeX) && raw.sizeX >= 16 && raw.sizeX <= 200
      ? raw.sizeX
      : undefined;
  const sizeZ =
    typeof raw.sizeZ === 'number' && Number.isInteger(raw.sizeZ) && raw.sizeZ >= 16 && raw.sizeZ <= 200
      ? raw.sizeZ
      : undefined;
  const maxY =
    typeof raw.maxY === 'number' && Number.isInteger(raw.maxY) && raw.maxY >= 12 && raw.maxY <= 40
      ? raw.maxY
      : undefined;
  const baseStyle = raw.baseStyle === 'kirby_continent' || raw.baseStyle === 'biome' ? raw.baseStyle : undefined;
  const kirbyShiftX = typeof raw.kirbyShiftX === 'number' && Number.isInteger(raw.kirbyShiftX) ? raw.kirbyShiftX : undefined;
  const kirbyShiftZ = typeof raw.kirbyShiftZ === 'number' && Number.isInteger(raw.kirbyShiftZ) ? raw.kirbyShiftZ : undefined;

  let groundPatches: GroundPatch[] | undefined;
  if (Array.isArray(raw.groundPatches)) {
    const valid: GroundPatch[] = [];
    for (const p of raw.groundPatches) {
      if (
        p &&
        typeof p === 'object' &&
        Number.isInteger(p.x1) &&
        Number.isInteger(p.z1) &&
        Number.isInteger(p.x2) &&
        Number.isInteger(p.z2) &&
        isValidBlockId(p.blockId)
      ) {
        valid.push({ x1: p.x1, z1: p.z1, x2: p.x2, z2: p.z2, blockId: p.blockId });
      }
    }
    if (valid.length > 0) groundPatches = valid;
  }

  return {
    name,
    biome,
    timeOfDay,
    ...(sizeX !== undefined ? { sizeX } : {}),
    ...(sizeZ !== undefined ? { sizeZ } : {}),
    ...(maxY !== undefined ? { maxY } : {}),
    ...(baseStyle !== undefined ? { baseStyle } : {}),
    ...(kirbyShiftX !== undefined ? { kirbyShiftX } : {}),
    ...(kirbyShiftZ !== undefined ? { kirbyShiftZ } : {}),
    ...(groundPatches !== undefined ? { groundPatches } : {}),
    voxels,
    mobs,
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
    thumbnail,
  };
}

function normalizeSaveData(raw: unknown): SaveData {
  const def = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<SaveData>;

  const completedLevels = Array.isArray(obj.completedLevels)
    ? Array.from(
        new Set(
          obj.completedLevels.filter(
            (n): n is LevelId => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 12,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];

  const unlockedSet = new Set<MobId>(STARTER_MOBS);
  if (Array.isArray(obj.unlockedMobs)) {
    for (const m of obj.unlockedMobs) {
      if (isValidMobId(m)) unlockedSet.add(m);
    }
  }

  const slots: Array<SandboxSlot | null> = Array.from({ length: MAX_SANDBOX_SLOTS }, (_, i) => {
    const candidate = Array.isArray(obj.sandboxSlots) ? obj.sandboxSlots[i] : null;
    return sanitizeSlot(candidate, i);
  });

  const sandboxDraft = obj.sandboxDraft ? sanitizeSlot(obj.sandboxDraft, 0) : null;

  return {
    version: 1,
    completedLevels,
    unlockedMobs: Array.from(unlockedSet),
    parentUnlockAll: Boolean(obj.parentUnlockAll),
    soundEnabled: typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : true,
    sandboxSlots: slots,
    sandboxDraft,
  };
}

export function serializeWorldExport(slot: SandboxSlot): string {
  const sanitized = sanitizeSlot(slot, 0) ?? slot;
  const payload: ExportedWorldFile = {
    format: 'cyan-mc-world',
    version: 1,
    exportedAt: Date.now(),
    slot: sanitized,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseWorldImport(rawText: string): SandboxSlot | null {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    const candidate = obj.format === 'cyan-mc-world' && obj.slot ? obj.slot : parsed;
    return sanitizeSlot(candidate, 0);
  } catch {
    return null;
  }
}

export class GameStorage {
  private adapter: StorageAdapter;
  private memoryFallback: SaveData | null = null;
  private persistedLastWrite = true;

  constructor(adapter?: StorageAdapter) {
    this.adapter = adapter ?? createBrowserAdapter();
  }

  lastWritePersisted(): boolean {
    return this.persistedLastWrite;
  }

  load(): SaveData {
    try {
      const raw = this.adapter.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = normalizeSaveData(JSON.parse(raw));
        this.memoryFallback = parsed;
        return parsed;
      }
    } catch {
      // Fallback to memory or defaults
    }
    if (!this.memoryFallback) {
      this.memoryFallback = createDefaultSaveData();
    }
    return this.memoryFallback;
  }

  save(data: SaveData): boolean {
    const normalized = normalizeSaveData(data);
    this.memoryFallback = normalized;
    try {
      this.adapter.setItem(STORAGE_KEY, JSON.stringify(normalized));
      this.persistedLastWrite = true;
      return true;
    } catch {
      this.persistedLastWrite = false;
      return false;
    }
  }

  markLevelComplete(levelId: LevelId, unlockedMobs: MobId[]): SaveData {
    const data = this.load();
    const completedLevels = Array.from(new Set([...data.completedLevels, levelId])).sort((a, b) => a - b);
    const mergedMobs = Array.from(new Set([...data.unlockedMobs, ...unlockedMobs]));
    const next: SaveData = {
      ...data,
      completedLevels,
      unlockedMobs: mergedMobs,
    };
    this.save(next);
    return next;
  }

  setParentUnlockAll(enabled: boolean): SaveData {
    const data = this.load();
    const next: SaveData = {
      ...data,
      parentUnlockAll: enabled,
    };
    this.save(next);
    return next;
  }

  setSoundEnabled(enabled: boolean): SaveData {
    const data = this.load();
    const next: SaveData = {
      ...data,
      soundEnabled: enabled,
    };
    this.save(next);
    return next;
  }

  saveSandboxSlot(slotIndex: number, slot: SandboxSlot): SaveData {
    const data = this.load();
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= MAX_SANDBOX_SLOTS) {
      return data;
    }
    const nextSlots = [...data.sandboxSlots];
    nextSlots[slotIndex] = slot;
    const next: SaveData = {
      ...data,
      sandboxSlots: nextSlots,
    };
    this.save(next);
    return next;
  }

  deleteSandboxSlot(slotIndex: number): SaveData {
    const data = this.load();
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= MAX_SANDBOX_SLOTS) {
      return data;
    }
    const nextSlots = [...data.sandboxSlots];
    nextSlots[slotIndex] = null;
    const next: SaveData = {
      ...data,
      sandboxSlots: nextSlots,
    };
    this.save(next);
    return next;
  }

  saveSandboxDraft(slot: SandboxSlot): SaveData {
    const data = this.load();
    const next: SaveData = {
      ...data,
      sandboxDraft: slot,
    };
    this.save(next);
    return next;
  }

  clearSandboxDraft(): SaveData {
    const data = this.load();
    const next: SaveData = {
      ...data,
      sandboxDraft: null,
    };
    this.save(next);
    return next;
  }

  isLevelUnlocked(data: SaveData, levelId: LevelId): boolean {
    if (data.parentUnlockAll) return true;
    if (levelId === 1) return true;
    return data.completedLevels.includes((levelId - 1) as LevelId);
  }

  getEffectiveUnlockedMobs(data: SaveData, allMobs: readonly MobId[]): MobId[] {
    if (data.parentUnlockAll) return [...allMobs];
    return [...data.unlockedMobs];
  }
}
