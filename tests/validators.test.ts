import { describe, it, expect } from 'vitest';
import { VoxelGrid } from '../src/core/voxelGrid';
import type { PlacedMob } from '../src/core/types';
import {
  checkAxisSymmetry,
  checkBridgeSpan,
  checkCatGuardCoverage,
  checkEndermanDoorway,
  checkFourCornerTowers,
  checkMoatAndWall,
  checkNetherPortalAndShield,
  checkPillarsAndRoof,
  checkTorchLighting,
  countBlocks,
} from '../src/levels/validators';

function flat(size = 10): VoxelGrid {
  const g = new VoxelGrid(size, size, 12);
  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
      g.setInitial(x, 0, z, 'grass', true);
    }
  }
  return g;
}

describe('puzzle rule validators', () => {
  it('validates shelter pillars and roof coverage', () => {
    const g = flat(8);
    const pillars: Array<[number, number]> = [
      [2, 2],
      [5, 2],
      [2, 5],
      [5, 5],
    ];
    for (const [x, z] of pillars) {
      g.place(x, 1, z, 'oak_log');
      g.place(x, 2, z, 'oak_log');
    }
    const roofBounds = { minX: 2, maxX: 5, minZ: 2, maxZ: 5, y: 3 };
    expect(checkPillarsAndRoof(g, pillars, 2, roofBounds)).toEqual({ pillarsOk: true, roofOk: false });

    for (let x = 2; x <= 5; x++) {
      for (let z = 2; z <= 5; z++) {
        g.place(x, 3, z, 'oak_planks');
      }
    }
    expect(checkPillarsAndRoof(g, pillars, 2, roofBounds)).toEqual({ pillarsOk: true, roofOk: true });
  });

  it('validates 3D axis symmetry across mirror line', () => {
    const g = flat(10);
    // Axis at x = 4.5 (mirrors 2 <-> 7, 3 <-> 6, 4 <-> 5)
    g.setInitial(3, 1, 3, 'oak_planks', true);
    g.setInitial(3, 2, 3, 'glass', true);
    const bounds = { minX: 3, maxX: 6, minZ: 3, maxZ: 6, minY: 1, maxY: 3 };
    expect(checkAxisSymmetry(g, 4.5, bounds).passed).toBe(false);

    g.place(6, 1, 3, 'oak_planks');
    g.place(6, 2, 3, 'glass');
    expect(checkAxisSymmetry(g, 4.5, bounds).passed).toBe(true);

    // Mismatched material breaks symmetry
    g.remove(6, 2, 3);
    g.place(6, 2, 3, 'cobblestone');
    expect(checkAxisSymmetry(g, 4.5, bounds).passed).toBe(false);
  });

  it('validates walkable arched bridge over river with clear water below', () => {
    const g = flat(10);
    // Carve river at x = 4, 5
    for (let z = 0; z < 10; z++) {
      g.clearInitial(4, 0, z);
      g.clearInitial(5, 0, z);
      g.setInitial(4, 0, z, 'water', true);
      g.setInitial(5, 0, z, 'water', true);
    }
    expect(checkBridgeSpan(g, [4, 5], [3, 5], [2, 4], [7, 4]).walkable).toBe(false);

    // Build stepped arch: x=3 y=1, x=4 y=2, x=5 y=2, x=6 y=1 at z=4
    g.place(3, 1, 4, 'oak_planks');
    g.place(4, 2, 4, 'oak_planks');
    g.place(5, 2, 4, 'oak_planks');
    g.place(6, 1, 4, 'oak_planks');
    const ok = checkBridgeSpan(g, [4, 5], [3, 5], [2, 4], [7, 4]);
    expect(ok).toEqual({ spansRiver: true, riverClear: true, walkable: true });

    // Blocking water channel at y=1 over river fails riverClear
    g.place(4, 1, 4, 'cobblestone');
    expect(checkBridgeSpan(g, [4, 5], [3, 5], [2, 4], [7, 4]).riverClear).toBe(false);
  });

  it('validates 2-high Enderman-safe doorway (blocks 3-high Enderman, lets 2-high Steve enter)', () => {
    const g = flat(10);
    const box = { minX: 2, maxX: 6, minZ: 2, maxZ: 6, wallMinY: 1, wallMaxY: 3, roofY: 4 };
    // Build full 3-high walls + roof at y=4
    for (let x = 2; x <= 6; x++) {
      for (let z = 2; z <= 6; z++) {
        g.place(x, 4, z, 'oak_planks');
        if (x === 2 || x === 6 || z === 2 || z === 6) {
          for (let y = 1; y <= 3; y++) {
            g.place(x, y, z, 'oak_planks');
          }
        }
      }
    }
    // No doorway -> Steve cannot enter
    expect(checkEndermanDoorway(g, box).steveCanEnter).toBe(false);

    // 3-high doorway -> Enderman not blocked!
    g.remove(4, 1, 6);
    g.remove(4, 2, 6);
    g.remove(4, 3, 6);
    const tooTall = checkEndermanDoorway(g, box);
    expect(tooTall.steveCanEnter).toBe(true);
    expect(tooTall.endermanBlocked).toBe(false);

    // Cap lintel at y=3 -> exact 2-high doorway!
    g.place(4, 3, 6, 'oak_planks');
    const safe = checkEndermanDoorway(g, box);
    expect(safe).toEqual({ steveCanEnter: true, endermanBlocked: true, roofClosed: true });
  });

  it('validates Creeper cat-guard coverage and fence blocking via BFS', () => {
    const g = flat(10);
    const spawns: Array<[number, number]> = [[0, 4], [0, 7]];
    const targets: Array<[number, number]> = [[8, 5]];

    // Unprotected
    expect(checkCatGuardCoverage(g, [], spawns, targets, 3).allPathsProtected).toBe(false);

    // Wall off z=0..9 at x=4 except gap at (4,5), place cat near (5,5)
    for (let z = 0; z < 10; z++) {
      if (z !== 5) g.place(4, 1, z, 'fence');
    }
    const cats: PlacedMob[] = [
      { id: 'c1', mobId: 'cat', x: 5, y: 1, z: 5 },
      { id: 'c2', mobId: 'cat', x: 4, y: 1, z: 5 },
    ];
    const res = checkCatGuardCoverage(g, cats, spawns, targets, 3);
    expect(res.catsPlaced).toBe(2);
    expect(res.allPathsProtected).toBe(true);
  });

  it('validates torch radius-3 full yard lighting and budget', () => {
    const g = flat(8);
    const yard: Array<[number, number]> = [];
    for (let x = 1; x <= 6; x++) {
      for (let z = 1; z <= 6; z++) {
        yard.push([x, z]);
      }
    }
    expect(checkTorchLighting(g, yard, 4, 3).allLit).toBe(false);

    g.place(2, 1, 2, 'torch');
    g.place(5, 1, 2, 'torch');
    g.place(2, 1, 5, 'torch');
    g.place(5, 1, 5, 'torch');
    const lit = checkTorchLighting(g, yard, 4, 3);
    expect(lit.allLit).toBe(true);
    expect(lit.withinBudget).toBe(true);
    expect(lit.torchesUsed).toBe(4);

    // 5th torch breaks budget
    g.place(3, 1, 3, 'torch');
    expect(checkTorchLighting(g, yard, 4, 3).withinBudget).toBe(false);
  });

  it('validates moat water + 2-high inner wall, 4x5 Nether portal + shield, and 4 corner towers', () => {
    const g = flat(10);
    const moatSlots: Array<[number, number]> = [[1, 1], [2, 1]];
    const innerRing: Array<[number, number]> = [[2, 2], [3, 2]];
    for (const [x, z] of moatSlots) g.clearInitial(x, 0, z);
    expect(checkMoatAndWall(g, moatSlots, innerRing)).toEqual({ moatFilled: false, wallTwoHigh: false });

    for (const [x, z] of moatSlots) g.place(x, 0, z, 'water');
    for (const [x, z] of innerRing) {
      g.place(x, 1, z, 'cobblestone');
      g.place(x, 2, z, 'cobblestone');
    }
    expect(checkMoatAndWall(g, moatSlots, innerRing)).toEqual({ moatFilled: true, wallTwoHigh: true });

    // Nether portal 4x5 at origin (3, 1, 4) along x
    const g2 = flat(10);
    for (let dx = 0; dx < 4; dx++) {
      g2.place(3 + dx, 1, 4, 'obsidian');
      g2.place(3 + dx, 5, 4, 'obsidian');
    }
    for (let dy = 1; dy < 4; dy++) {
      g2.place(3, 1 + dy, 4, 'obsidian');
      g2.place(6, 1 + dy, 4, 'obsidian');
    }
    const shield: Array<[number, number]> = [[3, 7], [4, 7], [5, 7], [6, 7]];
    for (const [x, z] of shield) {
      g2.place(x, 1, z, 'cobblestone');
      g2.place(x, 2, z, 'cobblestone');
    }
    expect(
      checkNetherPortalAndShield(g2, { x: 3, y: 1, z: 4, axis: 'x' }, shield),
    ).toEqual({ portalValid: true, shieldValid: true });

    // 4 corner towers >= 4 high
    const g3 = flat(10);
    const corners: Array<[number, number]> = [[2, 2], [7, 2], [2, 7], [7, 7]];
    for (const [x, z] of corners) {
      for (let y = 1; y <= 4; y++) g3.place(x, y, z, 'ice');
    }
    expect(checkFourCornerTowers(g3, corners, 4)).toEqual({ towersOk: true, symmetryOk: true });
    expect(countBlocks(g3, (id) => id === 'ice')).toBe(16);
  });
});
