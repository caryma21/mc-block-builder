import { describe, it, expect } from 'vitest';
import {
  SANDBOX_MAX_Y,
  SANDBOX_WORLD_SIZE,
  buildInstancedVoxelBatches,
  createSandboxBiomeGrid,
  WORLD_LANDMARKS,
} from '../src/render/sceneHelpers';
import { applyHouseTemplate, getTemplateCompanions } from '../src/render/houseTemplates';

describe('100x100 Open World Engine (InstancedMesh + Compact Saves + Grand Kirby Continent)', () => {
  it('supports 100x100x24 sandbox worlds cleanly and fast', () => {
    expect(SANDBOX_WORLD_SIZE).toBe(100);
    expect(SANDBOX_MAX_Y).toBeGreaterThanOrEqual(20);

    const t0 = performance.now();
    const grid = createSandboxBiomeGrid('cherry');
    const elapsedMs = performance.now() - t0;

    expect(grid.sizeX).toBe(100);
    expect(grid.sizeZ).toBe(100);
    expect(grid.entries().length).toBeGreaterThanOrEqual(10000);
    expect(elapsedMs).toBeLessThan(400);
  });

  it('batches 10,000+ cube/water voxels into <= 35 InstancedMesh groups for 60 FPS iPad rendering', () => {
    const grid = createSandboxBiomeGrid('cherry');
    applyHouseTemplate(grid, 'kirby_dreamland');

    const { instancedByBlock, customEntries } = buildInstancedVoxelBatches(grid.entries());
    expect(instancedByBlock.size).toBeGreaterThan(0);
    expect(instancedByBlock.size).toBeLessThanOrEqual(35);

    let instancedTotal = 0;
    for (const list of instancedByBlock.values()) {
      instancedTotal += list.length;
    }
    expect(instancedTotal).toBeGreaterThan(10000);
    expect(customEntries.length).toBeGreaterThan(10); // doors, lanterns, cakes, flowers, carpets
  });

  it('serializeUserVoxels excludes 10,000 fixed y=0 baseplate tiles for tiny localStorage saves', () => {
    const grid = createSandboxBiomeGrid('grass');
    grid.place(50, 1, 50, 'cherry_planks');
    grid.place(50, 2, 50, 'glass');
    grid.place(51, 1, 50, 'oak_door');

    const compact = grid.serializeUserVoxels();
    expect(compact.length).toBeLessThan(100); // Not 10,000+!
    expect(compact.some((v) => v.x === 50 && v.y === 1 && v.z === 50)).toBe(true);

    const restored = createSandboxBiomeGrid('grass');
    restored.applySerializedVoxels(compact);
    expect(restored.get(50, 1, 50)?.blockId).toBe('cherry_planks');
    expect(restored.get(50, 2, 50)?.blockId).toBe('glass');
    expect(restored.get(51, 1, 50)?.doorHalf).toBe('bottom');
    expect(restored.get(51, 2, 50)?.doorHalf).toBe('top');
  });

  it('builds a massive 100x100 Kirby Dream Land continent spanning north/south/east/west zones with landmarks', () => {
    expect(WORLD_LANDMARKS.length).toBeGreaterThanOrEqual(5);
    const grid = createSandboxBiomeGrid('cherry', 100);
    const placed = applyHouseTemplate(grid, 'kirby_dreamland');
    expect(placed).toBeGreaterThan(500);

    const aboveGround = grid.entries().filter((e) => e.y >= 1);
    expect(aboveGround.some((e) => e.z <= 20)).toBe(true); // Northern snow outpost
    expect(aboveGround.some((e) => e.z >= 80)).toBe(true); // Southern beach resort
    expect(aboveGround.some((e) => e.x <= 32)).toBe(true); // Western Whispy cherry forest
    expect(aboveGround.some((e) => e.x >= 68)).toBe(true); // Eastern Starlight tower & Warp Star

    const companions = getTemplateCompanions('kirby_dreamland');
    expect(companions.length).toBeGreaterThanOrEqual(16);
  });
});
