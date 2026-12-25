import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { GameStorage, type StorageAdapter } from '../src/core/storage';
import { VoxelGrid } from '../src/core/voxelGrid';
import { MobController } from '../src/characters/mobController';
import { createBlockMesh } from '../src/render/blockGeometry';
import {
  computeThumbnailDimensions,
  createSandboxBiomeGrid,
  disposeObject3DResources,
  swapSandboxBiomeBaseplate,
} from '../src/render/sceneHelpers';
import { SoundEngine } from '../src/render/audio';
import { escapeHtml, formatSliceLabel, SessionGuard } from '../src/ui/uiUtils';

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

describe('Final review regression tests (Critical & Important fixes)', () => {
  // Fix #2: GameStorage.save returns boolean + thumbnail downscale helper
  it('Fix #2: GameStorage.save returns false on QuotaExceededError and computeThumbnailDimensions downscales', () => {
    const okStorage = new GameStorage(makeMemoryAdapter());
    expect(okStorage.save(okStorage.load())).toBe(true);

    const quotaStorage = new GameStorage({
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(quotaStorage.save(quotaStorage.load())).toBe(false);

    const dims = computeThumbnailDimensions(2048, 1536, 240);
    expect(dims.width).toBe(240);
    expect(dims.height).toBe(180);
  });

  // Fix #4: Switching sandbox biome preserves player-built house blocks
  it('Fix #4: swapSandboxBiomeBaseplate changes y=0 floor without wiping player house blocks', () => {
    const grid = createSandboxBiomeGrid('grass', 10);
    grid.place(4, 1, 4, 'cherry_planks');
    grid.place(4, 2, 4, 'glass');
    grid.place(5, 1, 4, 'oak_door');

    swapSandboxBiomeBaseplate(grid, 'snow');
    expect(grid.get(0, 0, 0)?.blockId).toBe('snow');
    expect(grid.get(4, 0, 4)?.blockId).toBe('snow');
    expect(grid.get(4, 1, 4)?.blockId).toBe('cherry_planks');
    expect(grid.get(4, 2, 4)?.blockId).toBe('glass');
    expect(grid.get(5, 1, 4)?.blockId).toBe('oak_door');
    expect(grid.get(5, 2, 4)?.doorHalf).toBe('top');

    swapSandboxBiomeBaseplate(grid, 'island');
    expect(grid.get(0, 0, 0)?.blockId).toBe('water');
    expect(grid.get(1, 0, 1)?.blockId).toBe('sandstone');
    expect(grid.get(4, 1, 4)?.blockId).toBe('cherry_planks');
  });

  // Fix #5: Fixed-in-place guard cats do not wander away in Level 6
  it('Fix #5: guard cat placed with fixedInPlace=true never wanders off its post', () => {
    const grid = createSandboxBiomeGrid('grass', 10);
    const ctrl = new MobController();
    const cat = ctrl.addMob('cat', 5, 0.5, 6, 'guard_cat_1', true);
    for (let i = 0; i < 200; i++) {
      ctrl.update(0.05, grid);
    }
    expect(Math.round(cat.x)).toBe(5);
    expect(Math.round(cat.z)).toBe(6);
  });

  // Fix #7: createBlockMesh reuses cached module-level geometries (no GPU leak per rebuild)
  it('Fix #7: createBlockMesh reuses shared geometries across repeated builds for all special shapes', () => {
    const shapes = [
      { x: 1, y: 1, z: 1, blockId: 'torch' as const },
      { x: 2, y: 1, z: 1, blockId: 'flower' as const },
      { x: 3, y: 1, z: 1, blockId: 'fence' as const },
      { x: 4, y: 1, z: 1, blockId: 'bed' as const },
      { x: 5, y: 1, z: 1, blockId: 'oak_door' as const, doorHalf: 'bottom' as const, doorAxis: 'x' as const },
    ];
    for (const entry of shapes) {
      const a = createBlockMesh(entry);
      const b = createBlockMesh({ ...entry, x: entry.x + 1 });
      const geosA: THREE.BufferGeometry[] = [];
      const geosB: THREE.BufferGeometry[] = [];
      a.traverse((o) => {
        if (o instanceof THREE.Mesh) geosA.push(o.geometry);
      });
      b.traverse((o) => {
        if (o instanceof THREE.Mesh) geosB.push(o.geometry);
      });
      expect(geosA.length).toBeGreaterThan(0);
      expect(geosA.length).toBe(geosB.length);
      for (let i = 0; i < geosA.length; i++) {
        expect(geosA[i]).toBe(geosB[i]);
      }
    }
  });

  // Fix #8: Strict schema validation for unlockedMobs & sandboxSlots + HTML escaping
  it('Fix #8: GameStorage strips unknown mobIds, invalid slot voxels/mobs/biomes, and escapeHtml neutralizes tags', () => {
    const adapter = makeMemoryAdapter();
    adapter.raw['mc-block-builder:v1'] = JSON.stringify({
      version: 1,
      completedLevels: [1, 99, 'bad'],
      unlockedMobs: ['creeper', 'not_a_real_mob', 123],
      parentUnlockAll: false,
      soundEnabled: true,
      sandboxSlots: [
        {
          name: '<img src=x onerror=alert(1)>',
          biome: 'mars_invalid',
          timeOfDay: 'midnight_invalid',
          voxels: [
            { x: 1, y: 1, z: 1, blockId: 'oak_planks' },
            { x: 2, y: 1, z: 1, blockId: 'bogus_block' },
          ],
          mobs: 'not-an-array',
          savedAt: 1000,
        },
      ],
    });

    const storage = new GameStorage(adapter);
    const data = storage.load();
    expect(data.unlockedMobs).not.toContain('not_a_real_mob');
    expect(data.sandboxSlots[0]?.biome).toBe('grass');
    expect(data.sandboxSlots[0]?.timeOfDay).toBe('day');
    expect(data.sandboxSlots[0]?.voxels).toHaveLength(1);
    expect(data.sandboxSlots[0]?.mobs).toEqual([]);
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
  });

  // Fix #9: SoundEngine resumes suspended AudioContext when play() is invoked
  it('Fix #9: SoundEngine resumes a suspended AudioContext on play()', () => {
    const resume = vi.fn().mockResolvedValue(undefined);
    const fakeOsc = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const fakeGain = {
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };
    const fakeCtx = {
      state: 'suspended',
      currentTime: 0,
      sampleRate: 44100,
      destination: {},
      resume,
      createOscillator: () => fakeOsc,
      createGain: () => fakeGain,
    } as unknown as AudioContext;

    const sound = new SoundEngine(fakeCtx);
    sound.play('ui_click');
    expect(resume).toHaveBeenCalledTimes(1);
  });

  // Fix #1: Incremental slice label helper (used to update slider label without wiping DOM)
  it('Fix #1: formatSliceLabel formats slice levels cleanly without rebuilding HUD', () => {
    expect(formatSliceLabel(3, 12)).toBe('显示到 第 3 层');
    expect(formatSliceLabel(12, 12)).toBe('显示到 全部');
  });

  // Fix #3: disposeObject3DResources disposes geometries & materials on mob rig swap
  it('Fix #3: disposeObject3DResources disposes all mesh geometries and materials in a group', () => {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshBasicMaterial();
    const geoSpy = vi.spyOn(geo, 'dispose');
    const matSpy = vi.spyOn(mat, 'dispose');
    group.add(new THREE.Mesh(geo, mat));

    disposeObject3DResources(group);
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });

  // Fix #6: SessionGuard invalidates stale async verification tokens when navigating away or restarting
  it('Fix #6: SessionGuard invalidates in-flight async night-test tokens on session change', () => {
    const guard = new SessionGuard();
    const t1 = guard.current();
    expect(guard.isCurrent(t1)).toBe(true);
    guard.invalidate();
    expect(guard.isCurrent(t1)).toBe(false);
    const t2 = guard.current();
    expect(t2).not.toBe(t1);
    expect(guard.isCurrent(t2)).toBe(true);
  });
});
