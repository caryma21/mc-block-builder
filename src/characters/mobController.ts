import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { MobId, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';
import type { ItemId } from '../items/itemGuide';
import { attachHeldItemToRig, buildMobRig, type MobRig } from './mobBuilder';
import { MOB_MAP } from './roster';

export interface MobActor {
  id: string;
  mobId: MobId;
  rig: MobRig;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  animTime: number;
  pokeTimer: number;
  fixedInPlace?: boolean;
  heldItem?: ItemId;
}

export class MobController {
  readonly group = new THREE.Group();
  private actors = new Map<string, MobActor>();
  private counter = 0;

  addMob(
    mobId: MobId,
    x: number,
    y: number,
    z: number,
    id?: string,
    fixedInPlace = false,
    heldItem?: ItemId,
  ): MobActor {
    const actorId = id ?? `mob_${++this.counter}`;
    const rig = buildMobRig(mobId, false);
    rig.root.position.set(x, y, z);
    rig.root.userData.actorId = actorId;
    if (heldItem) {
      attachHeldItemToRig(rig, heldItem, false);
    }
    rig.root.traverse((obj) => {
      obj.userData.actorId = actorId;
      obj.userData.mobId = mobId;
    });
    this.group.add(rig.root);

    const actor: MobActor = {
      id: actorId,
      mobId,
      rig,
      x,
      y,
      z,
      targetX: x,
      targetZ: z,
      waitTimer: 0.8 + Math.random() * 1.5,
      animTime: Math.random() * 6.28,
      pokeTimer: 0,
      fixedInPlace,
      heldItem,
    };
    this.actors.set(actorId, actor);
    return actor;
  }

  equipMob(actorId: string, itemId: ItemId | null): MobActor | undefined {
    const actor = this.actors.get(actorId);
    if (!actor) return undefined;
    attachHeldItemToRig(actor.rig, itemId, false);
    actor.heldItem = itemId ?? undefined;
    actor.pokeTimer = 0.75; // Celebratory swing & bounce!
    return actor;
  }

  removeMob(actorId: string): boolean {
    const actor = this.actors.get(actorId);
    if (!actor) return false;
    this.group.remove(actor.rig.root);
    this.actors.delete(actorId);
    return true;
  }

  clear(): void {
    for (const actor of this.actors.values()) {
      this.group.remove(actor.rig.root);
    }
    this.actors.clear();
  }

  getActor(actorId: string): MobActor | undefined {
    return this.actors.get(actorId);
  }

  getActors(): MobActor[] {
    return Array.from(this.actors.values());
  }

  toPlacedMobs(): PlacedMob[] {
    return this.getActors().map((a) => ({
      id: a.id,
      mobId: a.mobId,
      x: Math.round(a.x),
      y: Math.round(a.y),
      z: Math.round(a.z),
      ...(a.heldItem ? { heldItem: a.heldItem } : {}),
    }));
  }

  count(): number {
    return this.actors.size;
  }

  applySliceY(sliceY: number | null): void {
    for (const actor of this.actors.values()) {
      actor.rig.root.visible = sliceY === null || Math.round(actor.y) <= sliceY;
    }
  }

  shiftAllMobs(dx: number, dz: number, grid: VoxelGrid): void {
    const minX = 1;
    const maxX = Math.max(1, grid.sizeX - 2);
    const minZ = 1;
    const maxZ = Math.max(1, grid.sizeZ - 2);
    for (const actor of this.actors.values()) {
      actor.x = Math.max(minX, Math.min(maxX, actor.x + dx));
      actor.z = Math.max(minZ, Math.min(maxZ, actor.z + dz));
      actor.targetX = Math.max(minX, Math.min(maxX, actor.targetX + dx));
      actor.targetZ = Math.max(minZ, Math.min(maxZ, actor.targetZ + dz));
      actor.rig.root.position.x = actor.x;
      actor.rig.root.position.z = actor.z;
    }
  }

  pokeMob(actorId: string): MobActor | undefined {
    const actor = this.actors.get(actorId);
    if (!actor) return undefined;
    actor.pokeTimer = 1.0;
    return actor;
  }

  private findSurfaceY(grid: VoxelGrid, gx: number, gz: number, fearsWater: boolean): number | null {
    if (gx < 0 || gz < 0 || gx >= grid.sizeX || gz >= grid.sizeZ) return null;
    for (let y = grid.maxY; y >= 0; y--) {
      const cell = grid.get(gx, y, gz);
      if (!cell) continue;
      const def = BLOCK_MAP[cell.blockId];
      if (def.isWater) return fearsWater ? null : y + 0.6;
      if (!def.solid) continue;
      // Check headroom
      if (grid.get(gx, y + 1, gz) && BLOCK_MAP[grid.get(gx, y + 1, gz)!.blockId].solid) {
        return null;
      }
      return y + 0.5;
    }
    return null;
  }

  update(dt: number, grid?: VoxelGrid): void {
    const clampedDt = Math.min(dt, 0.05);
    for (const actor of this.actors.values()) {
      const def = MOB_MAP[actor.mobId];
      actor.animTime += clampedDt * 4;

      // Real Minecraft ecology: Creeper flees nearby Cat; Skeleton flees nearby Wolf!
      let fleeSpeed = 0;
      if (grid && !actor.fixedInPlace && (actor.mobId === 'creeper' || actor.mobId === 'skeleton')) {
        const scarerType = actor.mobId === 'creeper' ? 'cat' : 'wolf';
        const scareRadius = actor.mobId === 'creeper' ? 3.5 : 3.2;
        let nearestDist = Infinity;
        let awayX = 0;
        let awayZ = 0;
        for (const other of this.actors.values()) {
          if (other.mobId !== scarerType) continue;
          const d = Math.hypot(actor.x - other.x, actor.z - other.z);
          if (d < scareRadius && d < nearestDist) {
            nearestDist = d;
            awayX = actor.x - other.x;
            awayZ = actor.z - other.z;
          }
        }
        if (nearestDist < scareRadius) {
          const norm = Math.max(0.01, Math.hypot(awayX, awayZ));
          actor.targetX = Math.max(0, Math.min(grid.sizeX - 1, actor.x + (awayX / norm) * 2.5));
          actor.targetZ = Math.max(0, Math.min(grid.sizeZ - 1, actor.z + (awayZ / norm) * 2.5));
          actor.waitTimer = 0;
          fleeSpeed = 2.2;
        }
      }

      // Wander on valid grid cells
      let moving = false;
      if (grid && !actor.fixedInPlace) {
        const dx = actor.targetX - actor.x;
        const dz = actor.targetZ - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.05) {
          moving = true;
          const speed = fleeSpeed > 0 ? fleeSpeed : def.flying ? 1.6 : 1.1;
          const step = Math.min(dist, speed * clampedDt);
          actor.x += (dx / dist) * step;
          actor.z += (dz / dist) * step;
          actor.rig.root.rotation.y = Math.atan2(dx, dz);
          if (!def.flying) {
            const surf = this.findSurfaceY(grid, Math.round(actor.x), Math.round(actor.z), def.fearsWater);
            if (surf !== null) actor.y += (surf - actor.y) * Math.min(1, clampedDt * 10);
          }
        } else {
          actor.waitTimer -= clampedDt;
          if (actor.waitTimer <= 0) {
            actor.waitTimer = 1.6 + Math.random() * 2.4;
            const nx = Math.round(actor.x) + Math.floor(Math.random() * 5) - 2;
            const nz = Math.round(actor.z) + Math.floor(Math.random() * 5) - 2;
            const surf = def.flying
              ? Math.max(2.2, actor.y)
              : this.findSurfaceY(grid, nx, nz, def.fearsWater);
            if (
              surf !== null &&
              nx >= 0 &&
              nz >= 0 &&
              nx < grid.sizeX &&
              nz < grid.sizeZ &&
              Math.abs(surf - actor.y) <= 1.2
            ) {
              actor.targetX = nx;
              actor.targetZ = nz;
            }
          }
        }
      }

      // Idle / walk / flying animations
      const bob = def.flying ? Math.sin(actor.animTime * 1.1) * 0.16 : 0;
      let pokeBounce = 0;
      if (actor.pokeTimer > 0) {
        actor.pokeTimer = Math.max(0, actor.pokeTimer - clampedDt * 1.6);
        pokeBounce = Math.sin(actor.pokeTimer * Math.PI) * 0.45;
        actor.rig.root.rotation.y += clampedDt * 6;
      }

      actor.rig.root.position.set(actor.x, actor.y + bob + pokeBounce, actor.z);

      // Limb swing
      const swing = moving ? Math.sin(actor.animTime * 2) * 0.55 : Math.sin(actor.animTime * 0.5) * 0.08;
      actor.rig.limbs.forEach((limb, idx) => {
        limb.rotation.x = idx % 2 === 0 ? swing : -swing;
      });

      // Wing flap
      if (actor.rig.wings && actor.rig.wings.length >= 2) {
        const flap = Math.sin(actor.animTime * 3.2) * 0.55;
        actor.rig.wings[0].rotation.z = flap;
        actor.rig.wings[1].rotation.z = -flap;
      }

      // Blaze orbiting rods
      if (actor.rig.orbitals) {
        actor.rig.orbitals.forEach((rod, idx) => {
          const ang = actor.animTime * 0.7 + (idx / actor.rig.orbitals!.length) * Math.PI * 2;
          rod.position.x = Math.cos(ang) * 0.45;
          rod.position.z = Math.sin(ang) * 0.45;
        });
      }
    }
  }
}
