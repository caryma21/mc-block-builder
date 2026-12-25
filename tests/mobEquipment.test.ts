import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MOB_ROSTER } from '../src/characters/roster';
import { attachHeldItemToRig, buildMobRig } from '../src/characters/mobBuilder';
import { MobController } from '../src/characters/mobController';
import { GameStorage, type StorageAdapter } from '../src/core/storage';
import { EQUIPPABLE_ITEMS } from '../src/items/itemGuide';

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

describe('mob weapon equipment & full 36-mob sandbox support', () => {
  it('provides a handAnchor on every one of the 36 mobs and equips/swaps/unequips 3D weapons cleanly', () => {
    expect(EQUIPPABLE_ITEMS.length).toBeGreaterThanOrEqual(10);
    expect(EQUIPPABLE_ITEMS).toContain('diamond_sword');
    expect(EQUIPPABLE_ITEMS).toContain('trident');
    expect(EQUIPPABLE_ITEMS).toContain('shield');
    expect(EQUIPPABLE_ITEMS).toContain('bow');

    for (const mob of MOB_ROSTER) {
      const rig = buildMobRig(mob.id, true);
      expect(rig.handAnchor, `${mob.id} must have a handAnchor`).toBeInstanceOf(THREE.Object3D);

      attachHeldItemToRig(rig, 'diamond_sword', true);
      expect(rig.heldItem).toBe('diamond_sword');
      expect(rig.handAnchor.children.length).toBe(1);

      // Swap weapon
      attachHeldItemToRig(rig, 'trident', true);
      expect(rig.heldItem).toBe('trident');
      expect(rig.handAnchor.children.length).toBe(1);

      // Unequip
      attachHeldItemToRig(rig, null, true);
      expect(rig.heldItem).toBeUndefined();
      expect(rig.handAnchor.children.length).toBe(0);
    }
  });

  it('MobController equips weapons on live actors and persists heldItem in toPlacedMobs()', () => {
    const ctrl = new MobController();
    const actor = ctrl.addMob('steve', 4, 0.5, 4, 's1', false, 'diamond_pickaxe');
    expect(actor.heldItem).toBe('diamond_pickaxe');
    expect(ctrl.toPlacedMobs()[0].heldItem).toBe('diamond_pickaxe');

    ctrl.equipMob('s1', 'netherite_sword');
    expect(ctrl.getActor('s1')?.heldItem).toBe('netherite_sword');
    expect(ctrl.toPlacedMobs()[0].heldItem).toBe('netherite_sword');

    ctrl.equipMob('s1', null);
    expect(ctrl.getActor('s1')?.heldItem).toBeUndefined();
    expect(ctrl.toPlacedMobs()[0].heldItem).toBeUndefined();
  });

  it('GameStorage persists valid heldItem on sandbox mobs and strips invalid heldItem values', () => {
    const adapter = makeMemoryAdapter();
    const storage = new GameStorage(adapter);
    storage.saveSandboxSlot(0, {
      name: '武装城堡',
      biome: 'grass',
      timeOfDay: 'day',
      voxels: [{ x: 1, y: 1, z: 1, blockId: 'oak_planks' }],
      mobs: [
        { id: 'm1', mobId: 'steve', x: 3, y: 1, z: 3, heldItem: 'diamond_sword' },
        { id: 'm2', mobId: 'creeper', x: 5, y: 1, z: 5, heldItem: 'not_a_real_item' as never },
      ],
      savedAt: 1234,
    });

    const loaded = storage.load();
    expect(loaded.sandboxSlots[0]?.mobs[0].heldItem).toBe('diamond_sword');
    expect(loaded.sandboxSlots[0]?.mobs[1].heldItem).toBeUndefined();
  });
});
