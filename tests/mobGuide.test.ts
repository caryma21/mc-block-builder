import { describe, it, expect } from 'vitest';
import { MOB_ROSTER } from '../src/characters/roster';
import {
  MOB_GUIDE_MAP,
  buildNarrationText,
  filterGuideMobs,
  getAdjacentMobId,
} from '../src/characters/mobGuide';

describe('36-character classic Minecraft guidebook', () => {
  it('provides rich structured guide entries for every one of the 36 characters', () => {
    for (const mob of MOB_ROSTER) {
      const entry = MOB_GUIDE_MAP[mob.id];
      expect(entry, `Missing guide entry for ${mob.id}`).toBeDefined();
      expect(['overworld', 'nether', 'end']).toContain(entry.world);
      expect(['friendly', 'neutral', 'mischief', 'boss']).toContain(entry.temperament);
      expect(entry.abilitiesZh.length).toBeGreaterThan(10);
      expect(entry.buildingTipZh.length).toBeGreaterThan(8);
      expect(entry.funFactZh.length).toBeGreaterThan(10);
      expect(entry.favoriteZh.length).toBeGreaterThan(1);
      expect(entry.weaknessZh.length).toBeGreaterThan(1);
    }

    // Spot-check iconic Minecraft lore
    expect(MOB_GUIDE_MAP.creeper.weaknessZh).toContain('猫');
    expect(MOB_GUIDE_MAP.enderman.weaknessZh).toContain('水');
    expect(MOB_GUIDE_MAP.ender_dragon.world).toBe('end');
    expect(MOB_GUIDE_MAP.ghast.world).toBe('nether');
  });

  it('filters characters by faction, world, trait, and search query', () => {
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'all', query: '' })).toHaveLength(42);
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'heroes', query: '' })).toHaveLength(6);
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'animals', query: '' })).toHaveLength(12);
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'overworld_mobs', query: '' })).toHaveLength(10);
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'nether_end', query: '' })).toHaveLength(8);
    expect(filterGuideMobs(MOB_ROSTER, { filter: 'kirby', query: '' })).toHaveLength(6);

    const endMobs = filterGuideMobs(MOB_ROSTER, { filter: 'end', query: '' });
    expect(endMobs.map((m) => m.id)).toContain('ender_dragon');
    expect(endMobs.map((m) => m.id)).toContain('enderman');

    const netherMobs = filterGuideMobs(MOB_ROSTER, { filter: 'nether', query: '' });
    expect(netherMobs.map((m) => m.id)).toContain('ghast');
    expect(netherMobs.map((m) => m.id)).toContain('blaze');

    const waterFear = filterGuideMobs(MOB_ROSTER, { filter: 'fearsWater', query: '' });
    expect(waterFear.every((m) => m.fearsWater)).toBe(true);
    expect(waterFear.map((m) => m.id)).toContain('enderman');

    const flying = filterGuideMobs(MOB_ROSTER, { filter: 'flying', query: '' });
    expect(flying.every((m) => m.flying)).toBe(true);
    expect(flying.map((m) => m.id)).toContain('bee');

    const searchCreeper = filterGuideMobs(MOB_ROSTER, { filter: 'all', query: '苦力怕' });
    expect(searchCreeper.map((m) => m.id)).toContain('creeper');

    const searchEn = filterGuideMobs(MOB_ROSTER, { filter: 'all', query: 'enderman' });
    expect(searchEn.map((m) => m.id)).toContain('enderman');
  });

  it('navigates previous/next cleanly with wrap-around and builds Chinese narration text', () => {
    const ids = ['steve', 'creeper', 'enderman'] as const;
    expect(getAdjacentMobId(ids, 'steve', 1)).toBe('creeper');
    expect(getAdjacentMobId(ids, 'enderman', 1)).toBe('steve');
    expect(getAdjacentMobId(ids, 'steve', -1)).toBe('enderman');

    const speech = buildNarrationText('creeper');
    expect(speech).toContain('苦力怕');
    expect(speech).toContain(MOB_GUIDE_MAP.creeper.funFactZh);
  });
});
