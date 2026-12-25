import { describe, it, expect } from 'vitest';
import { GameStorage, MAX_SANDBOX_SLOTS, STARTER_MOBS, type StorageAdapter } from '../src/core/storage';
import type { LevelId, MobId, SandboxSlot } from '../src/core/types';

function makeMemoryAdapter(): StorageAdapter & { raw: Record<string, string> } {
  const raw: Record<string, string> = {};
  return {
    raw,
    getItem: (k) => (k in raw ? raw[k] : null),
    setItem: (k, v) => {
      raw[k] = v;
    },
  };
}

describe('GameStorage', () => {
  it('initializes with 6 starter mobs, level 1 unlocked, 6 empty sandbox slots, and sound enabled', () => {
    const storage = new GameStorage(makeMemoryAdapter());
    const data = storage.load();
    expect(data.unlockedMobs).toEqual([...STARTER_MOBS]);
    expect(data.unlockedMobs).toContain('creeper');
    expect(data.unlockedMobs).toContain('enderman');
    expect(data.completedLevels).toEqual([]);
    expect(data.sandboxSlots).toHaveLength(MAX_SANDBOX_SLOTS);
    expect(data.sandboxSlots.every((s) => s === null)).toBe(true);
    expect(data.soundEnabled).toBe(true);
    expect(storage.isLevelUnlocked(data, 1)).toBe(true);
    expect(storage.isLevelUnlocked(data, 2)).toBe(false);
  });

  it('marks level complete, unlocks next level, and deduplicates newly unlocked mobs', () => {
    const storage = new GameStorage(makeMemoryAdapter());
    const updated = storage.markLevelComplete(1, ['pig', 'chicken', 'creeper']);
    expect(updated.completedLevels).toEqual([1]);
    expect(storage.isLevelUnlocked(updated, 2)).toBe(true);
    expect(storage.isLevelUnlocked(updated, 3)).toBe(false);
    expect(updated.unlockedMobs.filter((m) => m === 'creeper')).toHaveLength(1);
    expect(updated.unlockedMobs).toContain('pig');
    expect(updated.unlockedMobs).toContain('chicken');
  });

  it('parent unlock all enables all levels and all mobs, and toggling off keeps earned progress', () => {
    const storage = new GameStorage(makeMemoryAdapter());
    storage.markLevelComplete(1, ['pig']);
    const allMobs: MobId[] = [...STARTER_MOBS, 'pig', 'ender_dragon'];
    const allLevels: LevelId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    const unlocked = storage.setParentUnlockAll(true);
    expect(unlocked.parentUnlockAll).toBe(true);
    expect(storage.isLevelUnlocked(unlocked, 12)).toBe(true);
    expect(storage.getEffectiveUnlockedMobs(unlocked, allMobs)).toEqual(allMobs);
    expect(allLevels.every((id) => storage.isLevelUnlocked(unlocked, id))).toBe(true);

    const reverted = storage.setParentUnlockAll(false);
    expect(reverted.parentUnlockAll).toBe(false);
    expect(storage.isLevelUnlocked(reverted, 2)).toBe(true);
    expect(storage.isLevelUnlocked(reverted, 12)).toBe(false);
    expect(storage.getEffectiveUnlockedMobs(reverted, allMobs)).toContain('pig');
    expect(storage.getEffectiveUnlockedMobs(reverted, allMobs)).not.toContain('ender_dragon');
  });

  it('handles corrupt JSON and throwing storage adapters gracefully without crashing', () => {
    const corruptAdapter = makeMemoryAdapter();
    corruptAdapter.raw['mc-block-builder:v1'] = '{not-valid-json';
    const s1 = new GameStorage(corruptAdapter);
    expect(s1.load().unlockedMobs).toEqual([...STARTER_MOBS]);

    const throwingAdapter: StorageAdapter = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const s2 = new GameStorage(throwingAdapter);
    expect(() => s2.load()).not.toThrow();
    expect(() => s2.markLevelComplete(1, ['pig'])).not.toThrow();
    expect(s2.load().completedLevels).toEqual([1]); // preserved in memory fallback
  });

  it('saves and deletes sandbox slots within 0..5 bounds', () => {
    const storage = new GameStorage(makeMemoryAdapter());
    const slot: SandboxSlot = {
      name: '我的小屋 1',
      biome: 'cherry',
      timeOfDay: 'day',
      voxels: [{ x: 1, y: 1, z: 1, blockId: 'cherry_planks' }],
      mobs: [],
      savedAt: 123456,
    };
    const saved = storage.saveSandboxSlot(2, slot);
    expect(saved.sandboxSlots[2]?.name).toBe('我的小屋 1');
    expect(storage.saveSandboxSlot(99, slot).sandboxSlots).toHaveLength(6);
    const deleted = storage.deleteSandboxSlot(2);
    expect(deleted.sandboxSlots[2]).toBeNull();
  });
});
