import { describe, it, expect } from 'vitest';
import { createSandboxBiomeGrid } from '../src/render/sceneHelpers';
import {
  HOUSE_TEMPLATES,
  applyHouseTemplate,
  getTemplateCompanions,
} from '../src/render/houseTemplates';

describe('Kirby Dream Land showcase home (星之卡比梦幻家园)', () => {
  it('registers kirby_dreamland template with iconic Kirby exterior, Warp Star, and full cozy interior', () => {
    const kirby = HOUSE_TEMPLATES.find((t) => t.id === 'kirby_dreamland');
    expect(kirby).toBeDefined();
    expect(kirby?.nameZh).toContain('星之卡比');

    const grid = createSandboxBiomeGrid('cherry', 14);
    const placed = applyHouseTemplate(grid, 'kirby_dreamland');
    expect(placed).toBeGreaterThan(100);

    const blockIds = new Set(grid.entries().map((e) => e.blockId));
    // Kirby pink body & eyes/blush/shoes
    expect(blockIds.has('cherry_planks')).toBe(true);
    expect(blockIds.has('blue_glass')).toBe(true);
    expect(blockIds.has('pink_glass')).toBe(true);
    expect(blockIds.has('brick')).toBe(true);
    // Glowing Warp Star
    expect(blockIds.has('glowstone')).toBe(true);
    // Full furnished interior (cake, bed, carpet, enchanting table, lantern, chest, crafting table, door)
    expect(blockIds.has('cake')).toBe(true);
    expect(blockIds.has('bed')).toBe(true);
    expect(blockIds.has('pink_carpet')).toBe(true);
    expect(blockIds.has('enchanting_table')).toBe(true);
    expect(blockIds.has('lantern')).toBe(true);
    expect(blockIds.has('chest')).toBe(true);
    expect(blockIds.has('crafting_table')).toBe(true);
    expect(blockIds.has('oak_door')).toBe(true);
  });

  it('provides cute themed companions for kirby_dreamland including axolotl, allay, and armed alex', () => {
    const companions = getTemplateCompanions('kirby_dreamland');
    expect(companions.length).toBeGreaterThanOrEqual(5);
    expect(companions.some((m) => m.mobId === 'axolotl')).toBe(true);
    expect(companions.some((m) => m.mobId === 'allay')).toBe(true);
    expect(companions.some((m) => m.heldItem === 'enchanted_apple')).toBe(true);
  });
});
