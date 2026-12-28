import * as THREE from 'three';
import { BLOCK_MAP } from '../core/blocks';
import type { MobId, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';
import type { ItemId } from '../items/itemGuide';
import { attachHeldItemToRig, buildKirbyHeroRig, buildMobRig, type MobRig } from './mobBuilder';
import {
  getKirbyAbilityForMob,
  KIRBY_ABILITY_MAP,
  type KirbyAbilityDef,
  type KirbyAbilityId,
} from './kirbyCopySystem';
import { MOB_MAP } from './roster';
import { disposeObject3DResources } from '../render/sceneHelpers';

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
  isHero?: boolean;
  copiedAbility?: KirbyAbilityId;
  eatenMobId?: MobId;
  eatenHeldItem?: ItemId;
  jumpOffset?: number;
  jumpVel?: number;
  skillSpinTimer?: number;
}

interface ActiveInhale {
  targetActorId: string;
  targetMobId: MobId;
  targetHeldItem?: ItemId;
  startX: number;
  startY: number;
  startZ: number;
  progress: number;
  headless: boolean;
}

export interface MobUpdateEvents {
  completedInhale?: {
    eatenMobId: MobId;
    ability: KirbyAbilityDef;
    x: number;
    y: number;
    z: number;
  };
}

export const HERO_KIRBY_ID = 'hero_kirby';

export class MobController {
  readonly group = new THREE.Group();
  private actors = new Map<string, MobActor>();
  private counter = 0;
  private activeInhale: ActiveInhale | null = null;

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
      disposeObject3DResources(actor.rig.root);
    }
    this.actors.clear();
    this.activeInhale = null;
  }

  spawnHeroKirby(
    x: number,
    y: number,
    z: number,
    headless = false,
    copiedAbility?: KirbyAbilityId,
    eatenMobId?: MobId,
    heldItem?: ItemId,
  ): MobActor {
    const existing = this.actors.get(HERO_KIRBY_ID);
    if (existing) {
      this.group.remove(existing.rig.root);
      disposeObject3DResources(existing.rig.root);
      this.actors.delete(HERO_KIRBY_ID);
    }

    const rig = buildKirbyHeroRig(copiedAbility ?? null, headless);
    const ability = copiedAbility ? KIRBY_ABILITY_MAP[copiedAbility] : undefined;
    const startY = ability?.flying ? Math.max(2.0, y) : y;
    rig.root.position.set(x, startY, z);
    if (heldItem && !ability?.heldItem) {
      attachHeldItemToRig(rig, heldItem, headless);
    }
    rig.root.traverse((obj) => {
      obj.userData.actorId = HERO_KIRBY_ID;
      obj.userData.mobId = 'kirby';
      obj.userData.isHero = true;
    });
    this.group.add(rig.root);

    const actor: MobActor = {
      id: HERO_KIRBY_ID,
      mobId: 'kirby',
      rig,
      x,
      y: startY,
      z,
      targetX: x,
      targetZ: z,
      waitTimer: 999,
      animTime: 0,
      pokeTimer: 0.65,
      fixedInPlace: false,
      heldItem: ability?.heldItem ?? heldItem,
      isHero: true,
      copiedAbility,
      eatenMobId,
      jumpOffset: 0,
      jumpVel: 0,
      skillSpinTimer: 0,
    };
    this.actors.set(HERO_KIRBY_ID, actor);
    return actor;
  }

  getHeroKirby(): MobActor | undefined {
    return this.actors.get(HERO_KIRBY_ID);
  }

  isHeroInhaling(): boolean {
    return this.activeInhale !== null;
  }

  commandHeroMoveTo(tx: number, tz: number, grid?: VoxelGrid): { teleported: boolean; x: number; y: number; z: number } | null {
    const hero = this.getHeroKirby();
    if (!hero) return null;
    const clampedX = grid ? Math.max(0.5, Math.min(grid.sizeX - 1.5, tx)) : tx;
    const clampedZ = grid ? Math.max(0.5, Math.min(grid.sizeZ - 1.5, tz)) : tz;

    // Enderman Kirby can blink-teleport directly when tapping > 3.5 blocks away!
    const dist = Math.hypot(clampedX - hero.x, clampedZ - hero.z);
    if (hero.copiedAbility === 'enderman' && dist > 3.5) {
      const surf = grid ? this.findSurfaceY(grid, Math.round(clampedX), Math.round(clampedZ), false) : hero.y;
      hero.x = clampedX;
      hero.z = clampedZ;
      hero.targetX = clampedX;
      hero.targetZ = clampedZ;
      if (surf !== null) hero.y = surf;
      hero.pokeTimer = 0.7;
      hero.rig.root.position.set(hero.x, hero.y, hero.z);
      return { teleported: true, x: hero.x, y: hero.y, z: hero.z };
    }

    hero.targetX = clampedX;
    hero.targetZ = clampedZ;
    return { teleported: false, x: clampedX, y: hero.y, z: clampedZ };
  }

  findNearestEdibleMob(maxDist = 10): MobActor | null {
    const hero = this.getHeroKirby();
    if (!hero) return null;
    let best: MobActor | null = null;
    let bestDist = maxDist;
    for (const actor of this.actors.values()) {
      if (actor.isHero) continue;
      const d = Math.hypot(actor.x - hero.x, actor.z - hero.z);
      if (d <= bestDist) {
        bestDist = d;
        best = actor;
      }
    }
    return best;
  }

  startHeroInhale(targetActorId: string, headless = false): { targetActorId: string; targetMobId: MobId } | null {
    const hero = this.getHeroKirby();
    const target = this.actors.get(targetActorId);
    if (!hero || !target || target.isHero || this.activeInhale) return null;

    hero.rig.root.rotation.y = Math.atan2(target.x - hero.x, target.z - hero.z);
    if (hero.rig.inhaleMouth) hero.rig.inhaleMouth.visible = true;
    hero.targetX = hero.x;
    hero.targetZ = hero.z;

    this.activeInhale = {
      targetActorId: target.id,
      targetMobId: target.mobId,
      targetHeldItem: target.heldItem,
      startX: target.x,
      startY: target.y,
      startZ: target.z,
      progress: 0,
      headless,
    };
    return { targetActorId: target.id, targetMobId: target.mobId };
  }

  private replaceHeroRig(hero: MobActor, abilityId: KirbyAbilityId | undefined, headless: boolean): void {
    const prevRot = hero.rig.root.rotation.y;
    this.group.remove(hero.rig.root);
    disposeObject3DResources(hero.rig.root);

    const newRig = buildKirbyHeroRig(abilityId ?? null, headless);
    newRig.root.position.set(hero.x, hero.y, hero.z);
    newRig.root.rotation.y = prevRot;
    newRig.root.traverse((obj) => {
      obj.userData.actorId = HERO_KIRBY_ID;
      obj.userData.mobId = 'kirby';
      obj.userData.isHero = true;
    });
    this.group.add(newRig.root);
    hero.rig = newRig;
    hero.copiedAbility = abilityId;
    const ability = abilityId ? KIRBY_ABILITY_MAP[abilityId] : undefined;
    hero.heldItem = ability?.heldItem;
    hero.pokeTimer = 1.0;
    hero.skillSpinTimer = 0.85;
  }

  spitOutHeroAbility(
    grid?: VoxelGrid,
    headless = false,
  ): { restoredMobId: MobId; x: number; y: number; z: number } | null {
    const hero = this.getHeroKirby();
    if (!hero || (!hero.copiedAbility && !hero.eatenMobId)) return null;

    const restoredMobId = hero.eatenMobId ?? 'kirby_star';
    const restoredHeld = hero.eatenHeldItem;
    const angle = hero.rig.root.rotation.y;
    let sx = hero.x + Math.sin(angle) * 2.1;
    let sz = hero.z + Math.cos(angle) * 2.1;
    if (grid) {
      sx = Math.max(1, Math.min(grid.sizeX - 2, sx));
      sz = Math.max(1, Math.min(grid.sizeZ - 2, sz));
    }
    const def = MOB_MAP[restoredMobId];
    const surf = grid ? this.findSurfaceY(grid, Math.round(sx), Math.round(sz), def.fearsWater) : 0.5;
    const sy = def.flying ? Math.max(2.2, (surf ?? 0.5) + 1.5) : (surf ?? 0.5);

    const restored = this.addMob(restoredMobId, sx, sy, sz, undefined, false, restoredHeld);
    restored.pokeTimer = 1.0;

    hero.eatenMobId = undefined;
    hero.eatenHeldItem = undefined;
    if (grid) {
      const heroSurf = this.findSurfaceY(grid, Math.round(hero.x), Math.round(hero.z), false);
      if (heroSurf !== null) hero.y = heroSurf;
    }
    this.replaceHeroRig(hero, undefined, headless);
    return { restoredMobId, x: sx, y: sy, z: sz };
  }

  triggerHeroSkillMotion(grid?: VoxelGrid): {
    abilityId: KirbyAbilityId | 'base';
    x: number;
    y: number;
    z: number;
    facingAngle: number;
  } | null {
    const hero = this.getHeroKirby();
    if (!hero) return null;
    const abilityId = hero.copiedAbility ?? 'base';
    const angle = hero.rig.root.rotation.y;

    hero.pokeTimer = 0.9;
    hero.skillSpinTimer = 0.85;

    if (abilityId === 'enderman') {
      const dist = 7;
      let nx = hero.x + Math.sin(angle) * dist;
      let nz = hero.z + Math.cos(angle) * dist;
      if (grid) {
        nx = Math.max(1, Math.min(grid.sizeX - 2, nx));
        nz = Math.max(1, Math.min(grid.sizeZ - 2, nz));
        const surf = this.findSurfaceY(grid, Math.round(nx), Math.round(nz), false);
        if (surf !== null) hero.y = surf;
      }
      hero.x = nx;
      hero.z = nz;
      hero.targetX = nx;
      hero.targetZ = nz;
    } else if (abilityId === 'bounce') {
      hero.jumpVel = 12.5;
    } else if (abilityId === 'giant') {
      hero.jumpVel = 8.5;
      for (const other of this.actors.values()) {
        if (!other.isHero && Math.hypot(other.x - hero.x, other.z - hero.z) < 12) {
          other.pokeTimer = 1.0;
        }
      }
    } else if (abilityId === 'speed' || abilityId === 'sword') {
      const dist = abilityId === 'speed' ? 6 : 4;
      let nx = hero.x + Math.sin(angle) * dist;
      let nz = hero.z + Math.cos(angle) * dist;
      if (grid) {
        nx = Math.max(1, Math.min(grid.sizeX - 2, nx));
        nz = Math.max(1, Math.min(grid.sizeZ - 2, nz));
      }
      hero.targetX = nx;
      hero.targetZ = nz;
      hero.jumpVel = 5.5;
    } else if (abilityId === 'dragon' || abilityId === 'fly_nature' || abilityId === 'hypernova') {
      hero.y = Math.min((grid?.maxY ?? 24) - 2, Math.max(hero.y + 1.2, 3.4));
    } else {
      hero.jumpVel = 6.2;
    }

    return { abilityId, x: hero.x, y: hero.y, z: hero.z, facingAngle: angle };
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
      ...(a.isHero ? { isHero: true } : {}),
      ...(a.copiedAbility ? { copiedAbility: a.copiedAbility } : {}),
      ...(a.eatenMobId ? { eatenMobId: a.eatenMobId } : {}),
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

  update(dt: number, grid?: VoxelGrid): MobUpdateEvents {
    const clampedDt = Math.min(dt, 0.05);
    const events: MobUpdateEvents = {};

    // Process active Kirby inhale animation!
    if (this.activeInhale) {
      const hero = this.getHeroKirby();
      const target = this.actors.get(this.activeInhale.targetActorId);
      if (!hero || !target) {
        if (hero?.rig.inhaleMouth) hero.rig.inhaleMouth.visible = false;
        this.activeInhale = null;
      } else {
        this.activeInhale.progress = Math.min(1, this.activeInhale.progress + clampedDt * 2.35);
        const p = this.activeInhale.progress;
        const ease = p * p;
        const swirl = (1 - p) * 0.45;
        const tx = this.activeInhale.startX + (hero.x - this.activeInhale.startX) * ease + Math.cos(p * 18) * swirl;
        const ty = this.activeInhale.startY + (hero.y + 0.55 - this.activeInhale.startY) * ease + Math.sin(p * Math.PI) * 0.6;
        const tz = this.activeInhale.startZ + (hero.z - this.activeInhale.startZ) * ease + Math.sin(p * 18) * swirl;
        target.x = tx;
        target.y = ty;
        target.z = tz;
        target.rig.root.position.set(tx, ty, tz);
        target.rig.root.rotation.y += clampedDt * 18;
        target.rig.root.scale.setScalar(Math.max(0.12, 1 - ease * 0.88));
        hero.rig.root.rotation.y = Math.atan2(this.activeInhale.startX - hero.x, this.activeInhale.startZ - hero.z);

        if (p >= 1) {
          const eatenMobId = this.activeInhale.targetMobId;
          const eatenHeldItem = this.activeInhale.targetHeldItem;
          const headless = this.activeInhale.headless;
          const targetId = this.activeInhale.targetActorId;

          this.group.remove(target.rig.root);
          disposeObject3DResources(target.rig.root);
          this.actors.delete(targetId);

          // If Kirby already held a previous eaten character, pop them safely back out first!
          if (hero.eatenMobId) {
            const prevMobId = hero.eatenMobId;
            const prevHeld = hero.eatenHeldItem;
            const prevDef = MOB_MAP[prevMobId];
            const px = grid ? Math.max(1, Math.min(grid.sizeX - 2, hero.x - 1.8)) : hero.x - 1.8;
            const pz = grid ? Math.max(1, Math.min(grid.sizeZ - 2, hero.z + 1.2)) : hero.z + 1.2;
            const psurf = grid ? this.findSurfaceY(grid, Math.round(px), Math.round(pz), prevDef.fearsWater) : 0.5;
            const py = prevDef.flying ? Math.max(2.2, (psurf ?? 0.5) + 1.4) : (psurf ?? 0.5);
            const restored = this.addMob(prevMobId, px, py, pz, undefined, false, prevHeld);
            restored.pokeTimer = 1.0;
          }

          const ability = getKirbyAbilityForMob(eatenMobId);
          hero.eatenMobId = eatenMobId;
          hero.eatenHeldItem = eatenHeldItem;
          if (ability.flying) {
            hero.y = Math.max(hero.y, 2.3);
          }
          this.replaceHeroRig(hero, ability.id, headless);
          this.activeInhale = null;
          events.completedInhale = {
            eatenMobId,
            ability,
            x: hero.x,
            y: hero.y,
            z: hero.z,
          };
        }
      }
    }

    for (const actor of this.actors.values()) {
      if (this.activeInhale && actor.id === this.activeInhale.targetActorId) {
        continue;
      }

      const def = MOB_MAP[actor.mobId];
      const heroAbility = actor.isHero && actor.copiedAbility ? KIRBY_ABILITY_MAP[actor.copiedAbility] : undefined;
      const isFlying = actor.isHero ? Boolean(heroAbility?.flying) : def.flying;
      const fearsWater = actor.isHero ? false : def.fearsWater;
      actor.animTime += clampedDt * 4;

      // Real Minecraft ecology: Creeper flees nearby Cat; Skeleton flees nearby Wolf!
      let fleeSpeed = 0;
      if (grid && !actor.fixedInPlace && !actor.isHero && (actor.mobId === 'creeper' || actor.mobId === 'skeleton')) {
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

      // Move / wander on valid grid cells
      let moving = false;
      if (grid && !actor.fixedInPlace) {
        const dx = actor.targetX - actor.x;
        const dz = actor.targetZ - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.05) {
          moving = true;
          const baseSpeed = actor.isHero
            ? 4.2 * (heroAbility?.speedMult ?? 1.0)
            : fleeSpeed > 0
              ? fleeSpeed
              : isFlying
                ? 1.6
                : 1.1;
          const step = Math.min(dist, baseSpeed * clampedDt);
          actor.x += (dx / dist) * step;
          actor.z += (dz / dist) * step;
          actor.rig.root.rotation.y = Math.atan2(dx, dz);
          if (!isFlying) {
            const surf = this.findSurfaceY(grid, Math.round(actor.x), Math.round(actor.z), fearsWater);
            if (surf !== null) actor.y += (surf - actor.y) * Math.min(1, clampedDt * 12);
          } else if (actor.isHero) {
            const surf = this.findSurfaceY(grid, Math.round(actor.x), Math.round(actor.z), false) ?? 0.5;
            const targetFlyY = Math.max(2.4, surf + 1.8);
            actor.y += (targetFlyY - actor.y) * Math.min(1, clampedDt * 4);
          }
        } else if (!actor.isHero) {
          actor.waitTimer -= clampedDt;
          if (actor.waitTimer <= 0) {
            actor.waitTimer = 1.6 + Math.random() * 2.4;
            const nx = Math.round(actor.x) + Math.floor(Math.random() * 5) - 2;
            const nz = Math.round(actor.z) + Math.floor(Math.random() * 5) - 2;
            const surf = isFlying
              ? Math.max(2.2, actor.y)
              : this.findSurfaceY(grid, nx, nz, fearsWater);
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

      // Hero jump arc physics
      if (actor.isHero && ((actor.jumpVel ?? 0) !== 0 || (actor.jumpOffset ?? 0) > 0)) {
        let jv = actor.jumpVel ?? 0;
        let jo = (actor.jumpOffset ?? 0) + jv * clampedDt;
        jv -= 22 * clampedDt;
        if (jo <= 0) {
          jo = 0;
          jv = 0;
        }
        actor.jumpOffset = jo;
        actor.jumpVel = jv;
      }

      // Idle / walk / flying animations
      const bob = isFlying
        ? Math.sin(actor.animTime * 1.1) * 0.18
        : actor.isHero && moving
          ? Math.abs(Math.sin(actor.animTime * 2.6)) * 0.16
          : 0;
      let pokeBounce = 0;
      if (actor.pokeTimer > 0) {
        actor.pokeTimer = Math.max(0, actor.pokeTimer - clampedDt * 1.6);
        pokeBounce = Math.sin(actor.pokeTimer * Math.PI) * 0.45;
        actor.rig.root.rotation.y += clampedDt * 6;
      }
      if (actor.skillSpinTimer && actor.skillSpinTimer > 0) {
        actor.skillSpinTimer = Math.max(0, actor.skillSpinTimer - clampedDt);
        actor.rig.root.rotation.y += clampedDt * 10;
      }

      actor.rig.root.position.set(actor.x, actor.y + bob + pokeBounce + (actor.jumpOffset ?? 0), actor.z);

      // Rotate protagonist halo ring smoothly
      if (actor.rig.heroHalo) {
        actor.rig.heroHalo.rotation.y += clampedDt * 1.6;
      }

      // Limb swing
      const swing = moving ? Math.sin(actor.animTime * 2.2) * 0.6 : Math.sin(actor.animTime * 0.5) * 0.08;
      actor.rig.limbs.forEach((limb, idx) => {
        limb.rotation.x = idx % 2 === 0 ? swing : -swing;
      });

      // Wing flap
      if (actor.rig.wings && actor.rig.wings.length >= 2) {
        const flap = Math.sin(actor.animTime * 3.2) * 0.55;
        actor.rig.wings[0].rotation.z = flap;
        actor.rig.wings[1].rotation.z = -flap;
      }

      // Orbiting blaze rods / rainbow stars
      if (actor.rig.orbitals) {
        actor.rig.orbitals.forEach((rod, idx) => {
          const ang = actor.animTime * 0.8 + (idx / actor.rig.orbitals!.length) * Math.PI * 2;
          const r = actor.isHero ? 0.72 : 0.45;
          rod.position.x = Math.cos(ang) * r;
          rod.position.z = Math.sin(ang) * r;
        });
      }
    }
    return events;
  }
}
