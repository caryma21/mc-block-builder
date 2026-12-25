import { describe, expect, it } from 'vitest';
import { GameStorage, parseWorldImport, serializeWorldExport, type StorageAdapter } from '../src/core/storage';
import type { SandboxSlot } from '../src/core/types';

function createMemoryAdapter(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

const sampleSlot: SandboxSlot = {
  name: 'Cyan的星光城堡',
  biome: 'cherry',
  timeOfDay: 'dusk',
  sizeX: 120,
  sizeZ: 100,
  maxY: 30,
  baseStyle: 'kirby_continent',
  kirbyShiftX: 10,
  kirbyShiftZ: 0,
  groundPatches: [{ x1: 110, z1: 0, x2: 119, z2: 99, blockId: 'snow' }],
  voxels: [
    { x: 50, y: 1, z: 50, blockId: 'cake', fixed: false },
    { x: 51, y: 1, z: 50, blockId: 'oak_door', fixed: false, doorHalf: 'bottom', doorAxis: 'x', doorOpen: true },
  ],
  mobs: [{ id: 'm1', mobId: 'kirby', x: 50, y: 1, z: 52, heldItem: 'warp_star' }],
  savedAt: 1735123456789,
};

describe('Auto-save sandbox draft & JSON export/import', () => {
  it('saves, loads, and clears sandboxDraft independently from the 6 manual slots', () => {
    const adapter = createMemoryAdapter();
    const storage = new GameStorage(adapter);

    expect(storage.load().sandboxDraft).toBeNull();

    storage.saveSandboxDraft(sampleSlot);
    const reloaded = new GameStorage(adapter).load();
    expect(reloaded.sandboxDraft).not.toBeNull();
    expect(reloaded.sandboxDraft?.name).toBe('Cyan的星光城堡');
    expect(reloaded.sandboxDraft?.sizeX).toBe(120);
    expect(reloaded.sandboxDraft?.groundPatches).toHaveLength(1);
    expect(reloaded.sandboxDraft?.mobs[0]?.heldItem).toBe('warp_star');
    // Manual slots stay untouched
    expect(reloaded.sandboxSlots.every((s) => s === null)).toBe(true);

    storage.clearSandboxDraft();
    expect(new GameStorage(adapter).load().sandboxDraft).toBeNull();
  });

  it('round-trips a world through serializeWorldExport and parseWorldImport with full fidelity', () => {
    const json = serializeWorldExport(sampleSlot);
    const parsed = parseWorldImport(json);

    expect(parsed).not.toBeNull();
    expect(parsed?.name).toBe('Cyan的星光城堡');
    expect(parsed?.biome).toBe('cherry');
    expect(parsed?.timeOfDay).toBe('dusk');
    expect(parsed?.sizeX).toBe(120);
    expect(parsed?.sizeZ).toBe(100);
    expect(parsed?.maxY).toBe(30);
    expect(parsed?.baseStyle).toBe('kirby_continent');
    expect(parsed?.kirbyShiftX).toBe(10);
    expect(parsed?.groundPatches?.[0]?.blockId).toBe('snow');
    expect(parsed?.voxels).toHaveLength(2);
    expect(parsed?.mobs[0]?.mobId).toBe('kirby');
  });

  it('rejects malformed or hostile JSON files gracefully without throwing', () => {
    expect(parseWorldImport('')).toBeNull();
    expect(parseWorldImport('{bad json')).toBeNull();
    expect(parseWorldImport('{"hello":"world"}')).toBeNull();
    expect(parseWorldImport('{"format":"cyan-mc-world","slot":{"voxels":"nope"}}')).toBeNull();
  });

  it('sanitizes unknown blockIds and mobIds inside an imported world file', () => {
    const dirty = JSON.stringify({
      format: 'cyan-mc-world',
      version: 1,
      slot: {
        name: '脏数据测试',
        biome: 'invalid_biome',
        timeOfDay: 'midnight',
        voxels: [
          { x: 5, y: 1, z: 5, blockId: 'cake' },
          { x: 6, y: 1, z: 6, blockId: 'hacked_block' },
        ],
        mobs: [
          { id: 'a', mobId: 'kirby', x: 5, y: 1, z: 6, heldItem: 'warp_star' },
          { id: 'b', mobId: 'fake_mob', x: 6, y: 1, z: 6 },
        ],
      },
    });
    const parsed = parseWorldImport(dirty);
    expect(parsed).not.toBeNull();
    expect(parsed?.biome).toBe('grass');
    expect(parsed?.timeOfDay).toBe('day');
    expect(parsed?.voxels).toHaveLength(1);
    expect(parsed?.mobs).toHaveLength(1);
  });
});
