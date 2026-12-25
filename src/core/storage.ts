import type { LevelId, MobId, SandboxSlot, SaveData } from './types';

export const STORAGE_KEY = 'mc-block-builder:v1';
export const MAX_SANDBOX_SLOTS = 6;
export const STARTER_MOBS: readonly MobId[] = [
  'steve',
  'alex',
  'creeper',
  'enderman',
  'cat',
  'sheep',
] as const;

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
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
      } catch {
        // Ignore quota / Safari private mode errors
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
      if (typeof m === 'string') unlockedSet.add(m as MobId);
    }
  }

  const slots: Array<SandboxSlot | null> = Array.from({ length: MAX_SANDBOX_SLOTS }, (_, i) => {
    const candidate = Array.isArray(obj.sandboxSlots) ? obj.sandboxSlots[i] : null;
    if (candidate && typeof candidate === 'object' && Array.isArray(candidate.voxels)) {
      return candidate;
    }
    return null;
  });

  return {
    version: 1,
    completedLevels,
    unlockedMobs: Array.from(unlockedSet),
    parentUnlockAll: Boolean(obj.parentUnlockAll),
    soundEnabled: typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : true,
    sandboxSlots: slots,
  };
}

export class GameStorage {
  private adapter: StorageAdapter;
  private memoryFallback: SaveData | null = null;

  constructor(adapter?: StorageAdapter) {
    this.adapter = adapter ?? createBrowserAdapter();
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

  save(data: SaveData): void {
    const normalized = normalizeSaveData(data);
    this.memoryFallback = normalized;
    try {
      this.adapter.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Memory fallback already holds latest state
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
