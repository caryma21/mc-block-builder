import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBlockMesh } from '../src/render/blockGeometry';
import { createSandboxBiomeGrid } from '../src/render/sceneHelpers';
import { HOUSE_TEMPLATES, applyHouseTemplate } from '../src/render/houseTemplates';
import { MobController } from '../src/characters/mobController';
import { getLevelById } from '../src/levels/levelData';

describe('Polish & Delight Upgrade (furniture, ecology, templates, slice & UX)', () => {
  it('builds shared-geometry 3D meshes for all 7 new furniture blocks', () => {
    const furnitureIds = [
      'crafting_table',
      'furnace',
      'enchanting_table',
      'chest',
      'cake',
      'lantern',
      'pink_carpet',
    ] as const;

    for (const blockId of furnitureIds) {
      const a = createBlockMesh({ x: 2, y: 1, z: 2, blockId });
      const b = createBlockMesh({ x: 3, y: 1, z: 2, blockId });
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

  it('provides 4 starter house templates that place editable blocks without altering y=0 baseplate', () => {
    expect(HOUSE_TEMPLATES).toHaveLength(4);
    for (const tpl of HOUSE_TEMPLATES) {
      const grid = createSandboxBiomeGrid(tpl.biome, 100);
      const placed = applyHouseTemplate(grid, tpl.id);
      expect(placed).toBeGreaterThan(20);
      // Every placed template block above y=0 must be removable by the child
      const userEntries = grid.entries().filter((e) => e.y >= 1 && !e.fixed);
      expect(userEntries.length).toBeGreaterThan(20);
      // Baseplate stays intact and fixed
      expect(grid.get(0, 0, 0)?.fixed).toBe(true);
    }
  });

  it('simulates real ecology: Creeper flees away from nearby Cat in sandbox', () => {
    const grid = createSandboxBiomeGrid('grass', 14);
    const ctrl = new MobController();
    const cat = ctrl.addMob('cat', 6, 0.5, 6, 'eco_cat', true);
    const creeper = ctrl.addMob('creeper', 7, 0.5, 6, 'eco_creeper', false);
    const startDist = Math.hypot(creeper.x - cat.x, creeper.z - cat.z);

    for (let i = 0; i < 40; i++) {
      ctrl.update(0.05, grid);
    }
    const endDist = Math.hypot(creeper.x - cat.x, creeper.z - cat.z);
    expect(endDist).toBeGreaterThan(startDist + 0.8);
  });

  it('MobController.applySliceY hides mobs above sliceY and restores them when sliceY is null', () => {
    const ctrl = new MobController();
    const groundCat = ctrl.addMob('cat', 4, 0.5, 4, 'm_low');
    const roofDragon = ctrl.addMob('ender_dragon', 4, 5.5, 4, 'm_high');

    ctrl.applySliceY(3);
    expect(groundCat.rig.root.visible).toBe(true);
    expect(roofDragon.rig.root.visible).toBe(false);

    ctrl.applySliceY(null);
    expect(roofDragon.rig.root.visible).toBe(true);
  });

  it('Level 3 bridge hint includes scaffolding tip for 8-year-olds', () => {
    const l3 = getLevelById(3);
    expect(l3.hintZh).toContain('垫');
    expect(l3.hintZh).toContain('拆');
  });
});
