import { describe, it, expect } from 'vitest';
import { MOB_FACTIONS, MOB_MAP, MOB_ROSTER, getMobsByFaction } from '../src/characters/roster';

describe('36-character Minecraft roster', () => {
  it('contains exactly 36 unique mobs across 4 factions (6 + 12 + 10 + 8)', () => {
    expect(MOB_ROSTER).toHaveLength(36);
    expect(new Set(MOB_ROSTER.map((m) => m.id)).size).toBe(36);
    expect(MOB_FACTIONS).toHaveLength(4);

    expect(getMobsByFaction('heroes')).toHaveLength(6);
    expect(getMobsByFaction('animals')).toHaveLength(12);
    expect(getMobsByFaction('overworld_mobs')).toHaveLength(10);
    expect(getMobsByFaction('nether_end')).toHaveLength(8);
  });

  it('has complete metadata and accurate canonical heights for iconic mobs', () => {
    for (const mob of MOB_ROSTER) {
      expect(mob.nameZh.length).toBeGreaterThan(0);
      expect(mob.nameEn.length).toBeGreaterThan(0);
      expect(mob.bioZh.length).toBeGreaterThan(0);
      expect(mob.pokeTextZh.length).toBeGreaterThan(0);
      expect(mob.heightBlocks).toBeGreaterThan(0);
    }
    expect(MOB_MAP.enderman.heightBlocks).toBe(3);
    expect(MOB_MAP.enderman.fearsWater).toBe(true);
    expect(MOB_MAP.steve.heightBlocks).toBe(2);
    expect(MOB_MAP.creeper.heightBlocks).toBe(2);
    expect(MOB_MAP.ender_dragon.flying).toBe(true);
  });
});
