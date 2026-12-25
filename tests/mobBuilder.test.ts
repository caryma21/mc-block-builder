import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MOB_ROSTER } from '../src/characters/roster';
import { buildMobRig } from '../src/characters/mobBuilder';

describe('3D voxel mob builder', () => {
  it('builds a valid Three.js Group with meshes for every one of the 36 mobs', () => {
    for (const mob of MOB_ROSTER) {
      const rig = buildMobRig(mob.id, true);
      expect(rig.root).toBeInstanceOf(THREE.Group);
      expect(rig.root.userData.mobId).toBe(mob.id);

      let meshCount = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) meshCount++;
      });
      expect(meshCount).toBeGreaterThan(0);
    }
  });

  it('scales Enderman noticeably taller than Steve and gives wings to winged mobs', () => {
    const steveRig = buildMobRig('steve', true);
    const endermanRig = buildMobRig('enderman', true);
    const steveBox = new THREE.Box3().setFromObject(steveRig.root);
    const endermanBox = new THREE.Box3().setFromObject(endermanRig.root);

    const steveHeight = steveBox.max.y - steveBox.min.y;
    const endermanHeight = endermanBox.max.y - endermanBox.min.y;
    expect(endermanHeight).toBeGreaterThan(2.5);
    expect(steveHeight).toBeLessThan(2.1);
    expect(endermanHeight).toBeGreaterThan(steveHeight);

    const dragonRig = buildMobRig('ender_dragon', true);
    const beeRig = buildMobRig('bee', true);
    expect(dragonRig.wings && dragonRig.wings.length).toBeGreaterThanOrEqual(2);
    expect(beeRig.wings && beeRig.wings.length).toBeGreaterThanOrEqual(2);
  });
});
