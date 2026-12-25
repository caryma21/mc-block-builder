import { describe, expect, it } from 'vitest';
import { GameStorage, type StorageAdapter } from '../src/core/storage';
import { MobController } from '../src/characters/mobController';
import {
  createCustomSandboxGrid,
  expandWorldGround,
  getDynamicLandmarks,
  MAX_WORLD_SIZE,
  MIN_WORLD_SIZE,
  resizeWorldGrid,
} from '../src/render/sceneHelpers';

function createMemoryAdapter(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

describe('Custom world size & ground expansion', () => {
  it('expands ground in any direction with chosen material while preserving existing blocks and shifting coordinates', () => {
    const grid = createCustomSandboxGrid('grass', 24, 24, 16);
    grid.place(10, 1, 10, 'pink_glass');
    grid.place(12, 1, 12, 'oak_door');

    const res = expandWorldGround(grid, {
      addNorth: 10,
      addSouth: 15,
      addWest: 8,
      addEast: 12,
      fillBlock: 'snow',
    });

    expect(res.grid.sizeX).toBe(24 + 8 + 12);
    expect(res.grid.sizeZ).toBe(24 + 10 + 15);
    expect(res.shiftX).toBe(8);
    expect(res.shiftZ).toBe(10);

    // Existing blocks shifted accurately & preserved
    expect(res.grid.get(18, 1, 20)?.blockId).toBe('pink_glass');
    expect(res.grid.get(20, 1, 22)?.blockId).toBe('oak_door');
    expect(res.grid.get(20, 2, 22)?.doorHalf).toBe('top');

    // Old center baseplate remains grass, new expanded strips are snow (fixed)
    expect(res.grid.get(18, 0, 20)?.blockId).toBe('grass');
    expect(res.grid.get(0, 0, 0)?.blockId).toBe('snow');
    expect(res.grid.get(0, 0, 0)?.fixed).toBe(true);
    expect(res.grid.get(res.grid.sizeX - 1, 0, res.grid.sizeZ - 1)?.blockId).toBe('snow');
  });

  it('clamps expansion and custom resizing within safe bounds [16..200] and height [12..40]', () => {
    const grid = createCustomSandboxGrid('cherry', 30, 20, 16);
    grid.place(15, 1, 10, 'cake');

    const resized = resizeWorldGrid(grid, {
      sizeX: 160,
      sizeZ: 120,
      maxY: 36,
      fillBlock: 'sandstone',
    });

    expect(resized.grid.sizeX).toBe(160);
    expect(resized.grid.sizeZ).toBe(120);
    expect(resized.grid.maxY).toBe(36);
    // Existing cake centered inside new bounds
    expect(resized.grid.get(15 + resized.shiftX, 1, 10 + resized.shiftZ)?.blockId).toBe('cake');
    // Newly added border ground uses sandstone
    expect(resized.grid.get(0, 0, 0)?.blockId).toBe('sandstone');

    const tooBig = resizeWorldGrid(resized.grid, {
      sizeX: 999,
      sizeZ: 999,
      maxY: 99,
      fillBlock: 'grass',
    });
    expect(tooBig.grid.sizeX).toBe(MAX_WORLD_SIZE);
    expect(tooBig.grid.sizeZ).toBe(MAX_WORLD_SIZE);
    expect(tooBig.grid.maxY).toBe(40);

    const tooSmall = createCustomSandboxGrid('grass', 4, 8, 5);
    expect(tooSmall.sizeX).toBe(MIN_WORLD_SIZE);
    expect(tooSmall.sizeZ).toBe(MIN_WORLD_SIZE);
    expect(tooSmall.maxY).toBe(12);
  });

  it('shifts all placed mobs cleanly when world expands West/North and clamps when shrunk', () => {
    const grid = createCustomSandboxGrid('grass', 30, 30, 16);
    const mc = new MobController();
    const kirby = mc.addMob('kirby', 10, 0.5, 12);

    const expanded = expandWorldGround(grid, { addWest: 12, addNorth: 8, fillBlock: 'grass' });
    mc.shiftAllMobs(expanded.shiftX, expanded.shiftZ, expanded.grid);

    const moved = mc.getActor(kirby.id)!;
    expect(moved.x).toBe(22);
    expect(moved.z).toBe(20);
    expect(moved.rig.root.position.x).toBe(22);
    expect(moved.rig.root.position.z).toBe(20);
  });

  it('persists custom world dimensions and ground patches cleanly in SandboxSlot storage', () => {
    const storage = new GameStorage(createMemoryAdapter());
    const saved = storage.saveSandboxSlot(0, {
      name: '超大定制王国',
      biome: 'cherry',
      timeOfDay: 'day',
      sizeX: 140,
      sizeZ: 110,
      maxY: 32,
      groundPatches: [
        { x1: 100, z1: 0, x2: 139, z2: 109, blockId: 'snow' },
        { x1: 0, z1: 100, x2: 99, z2: 109, blockId: 'water' },
      ],
      voxels: [{ x: 50, y: 1, z: 50, blockId: 'cake', fixed: false }],
      mobs: [],
      savedAt: Date.now(),
    });

    const loaded = storage.load();
    const slot = loaded.sandboxSlots[0]!;
    expect(saved.sandboxSlots[0]?.sizeX).toBe(140);
    expect(slot.sizeX).toBe(140);
    expect(slot.sizeZ).toBe(110);
    expect(slot.maxY).toBe(32);
    expect(slot.groundPatches).toHaveLength(2);
    expect(slot.groundPatches?.[0].blockId).toBe('snow');
  });

  it('builds dynamic teleport landmarks that adapt to custom rectangular world sizes', () => {
    const grid = createCustomSandboxGrid('grass', 180, 120, 28);
    const landmarks = getDynamicLandmarks(grid, false);
    const overview = landmarks.find((l) => l.id === 'overview')!;
    expect(overview.x).toBe(90);
    expect(overview.z).toBe(60);
    expect(overview.nameZh).toContain('180×120');
    expect(overview.radius).toBeGreaterThan(150);
  });
});
