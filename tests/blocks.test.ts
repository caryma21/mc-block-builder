import { describe, it, expect } from 'vitest';
import { BLOCKS, BLOCK_CATEGORIES, BLOCK_MAP, getBlocksByCategory } from '../src/core/blocks';

describe('blocks catalog', () => {
  it('defines exactly 35 unique blocks across 5 categories of 7', () => {
    expect(BLOCKS).toHaveLength(35);
    expect(new Set(BLOCKS.map((b) => b.id)).size).toBe(35);
    expect(BLOCK_CATEGORIES).toHaveLength(5);
    for (const cat of BLOCK_CATEGORIES) {
      expect(getBlocksByCategory(cat.id)).toHaveLength(7);
    }
  });

  it('marks light sources, doors, water, glass, furniture, and flowers accurately', () => {
    expect(BLOCK_MAP.torch.lightRadius).toBe(3);
    expect(BLOCK_MAP.glowstone.lightRadius).toBe(3);
    expect(BLOCK_MAP.redstone_lamp.lightRadius).toBe(3);
    expect(BLOCK_MAP.lantern.lightRadius).toBe(3);
    expect(BLOCK_MAP.oak_door.heightCells).toBe(2);
    expect(BLOCK_MAP.water.isWater).toBe(true);
    expect(BLOCK_MAP.glass.isGlass).toBe(true);
    expect(BLOCK_MAP.pink_glass.isColoredGlass).toBe(true);
    expect(BLOCK_MAP.flower.isFlower).toBe(true);
    expect(BLOCK_MAP.cake.category).toBe('home');
    expect(BLOCK_MAP.enchanting_table.category).toBe('home');
  });
});
