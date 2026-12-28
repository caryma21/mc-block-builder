import { describe, expect, it } from 'vitest';
import { MOB_ROSTER } from '../src/characters/roster';
import { MobController } from '../src/characters/mobController';
import {
  getKirbyAbilityForMob,
  KIRBY_ABILITY_MAP,
  type KirbyAbilityId,
} from '../src/characters/kirbyCopySystem';
import { buildKirbyHeroRig } from '../src/characters/mobBuilder';
import { createCustomSandboxGrid } from '../src/render/sceneHelpers';

describe('Kirby protagonist & inhale copy-ability system', () => {
  it('maps every single one of the 42 roster characters to a valid Kirby copy ability', () => {
    expect(MOB_ROSTER.length).toBe(42);
    const seen = new Set<KirbyAbilityId>();
    for (const mob of MOB_ROSTER) {
      const ability = getKirbyAbilityForMob(mob.id);
      expect(ability).toBeDefined();
      expect(ability.id).toBeTruthy();
      expect(ability.nameZh.length).toBeGreaterThan(2);
      expect(ability.skillNameZh.length).toBeGreaterThan(1);
      expect(ability.descZh.length).toBeGreaterThan(4);
      seen.add(ability.id);
    }
    // Rich variety of distinct copy abilities
    expect(seen.size).toBeGreaterThanOrEqual(12);
  });

  it('builds a valid 3D Kirby hero rig with protagonist halo for normal and every copied ability', () => {
    const baseRig = buildKirbyHeroRig(null, true);
    expect(baseRig.root.children.length).toBeGreaterThan(3);

    for (const abilityId of Object.keys(KIRBY_ABILITY_MAP) as KirbyAbilityId[]) {
      const rig = buildKirbyHeroRig(abilityId, true);
      expect(rig.root.children.length).toBeGreaterThan(3);
      expect(rig.handAnchor).toBeDefined();
    }
  });

  it('spawns Hero Kirby, inhales a target character to transform, and safely spits the character back out', () => {
    const grid = createCustomSandboxGrid('grass', 30, 30, 16);
    const mc = new MobController();

    const hero = mc.spawnHeroKirby(15, 0.5, 15, true);
    expect(hero.isHero).toBe(true);
    expect(mc.getHeroKirby()?.id).toBe(hero.id);
    expect(hero.copiedAbility).toBeUndefined();

    const creeper = mc.addMob('creeper', 17, 0.5, 15);
    const inhaleResult = mc.startHeroInhale(creeper.id);
    expect(inhaleResult).not.toBeNull();
    expect(inhaleResult?.targetMobId).toBe('creeper');

    // Step animation until inhale finishes (~0.5s)
    let completed = null;
    for (let i = 0; i < 20; i++) {
      const evt = mc.update(0.05, grid);
      if (evt.completedInhale) completed = evt.completedInhale;
    }

    expect(completed).not.toBeNull();
    expect(completed?.eatenMobId).toBe('creeper');
    expect(completed?.ability.id).toBe('creeper');
    expect(mc.getHeroKirby()?.copiedAbility).toBe('creeper');
    expect(mc.getHeroKirby()?.eatenMobId).toBe('creeper');
    // Creeper was eaten into Kirby's belly
    expect(mc.getActor(creeper.id)).toBeUndefined();

    // Spit out restores the eaten creeper safely and returns Kirby to normal form!
    const spit = mc.spitOutHeroAbility(grid, true);
    expect(spit).not.toBeNull();
    expect(spit?.restoredMobId).toBe('creeper');
    expect(mc.getHeroKirby()?.copiedAbility).toBeUndefined();
    expect(mc.getActors().some((a) => a.mobId === 'creeper')).toBe(true);
  });

  it('swaps cleanly when Kirby inhales a second character without losing the first one', () => {
    const grid = createCustomSandboxGrid('grass', 30, 30, 16);
    const mc = new MobController();

    mc.spawnHeroKirby(15, 0.5, 15, true);
    const enderman = mc.addMob('enderman', 16, 0.5, 15);
    const dragon = mc.addMob('ender_dragon', 14, 2.5, 15);

    // Eat enderman first
    mc.startHeroInhale(enderman.id);
    for (let i = 0; i < 20; i++) mc.update(0.05, grid);
    expect(mc.getHeroKirby()?.copiedAbility).toBe('enderman');

    // Eat ender_dragon next -> enderman pops back out, Kirby becomes Dragon Kirby!
    mc.startHeroInhale(dragon.id);
    for (let i = 0; i < 20; i++) mc.update(0.05, grid);
    expect(mc.getHeroKirby()?.copiedAbility).toBe('dragon');
    expect(mc.getActors().some((a) => a.mobId === 'enderman')).toBe(true);
  });
});
