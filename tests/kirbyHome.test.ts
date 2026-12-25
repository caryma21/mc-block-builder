import { describe, it, expect } from 'vitest';
import { createSandboxBiomeGrid, SANDBOX_WORLD_SIZE } from '../src/render/sceneHelpers';
import {
  HOUSE_TEMPLATES,
  applyHouseTemplate,
  getTemplateCompanions,
} from '../src/render/houseTemplates';

describe('Grand 24x24 Kirby Dream Land World (星之卡比梦幻王国大世界)', () => {
  it('uses an expanded 24x24 sandbox world with maxY >= 16', () => {
    expect(SANDBOX_WORLD_SIZE).toBe(24);
    const grid = createSandboxBiomeGrid('cherry');
    expect(grid.sizeX).toBe(24);
    expect(grid.sizeZ).toBe(24);
    expect(grid.maxY).toBeGreaterThanOrEqual(16);
  });

  it('builds a rich multi-zone 24x24 Kirby Dream Land kingdom with >300 editable blocks', () => {
    const kirby = HOUSE_TEMPLATES.find((t) => t.id === 'kirby_dreamland');
    expect(kirby).toBeDefined();
    expect(kirby?.nameZh).toContain('星之卡比');

    const grid = createSandboxBiomeGrid('cherry', 24);
    const placed = applyHouseTemplate(grid, 'kirby_dreamland');
    expect(placed).toBeGreaterThan(300);

    const blockIds = new Set(grid.entries().map((e) => e.blockId));
    expect(blockIds.has('cherry_planks')).toBe(true);
    expect(blockIds.has('blue_glass')).toBe(true);
    expect(blockIds.has('pink_glass')).toBe(true);
    expect(blockIds.has('brick')).toBe(true);
    expect(blockIds.has('glowstone')).toBe(true);
    expect(blockIds.has('water')).toBe(true);
    expect(blockIds.has('cake')).toBe(true);
    expect(blockIds.has('bed')).toBe(true);
    expect(blockIds.has('pink_carpet')).toBe(true);
    expect(blockIds.has('enchanting_table')).toBe(true);
    expect(blockIds.has('lantern')).toBe(true);
    expect(blockIds.has('chest')).toBe(true);
    expect(blockIds.has('crafting_table')).toBe(true);
    expect(blockIds.has('oak_door')).toBe(true);

    // Check spread across the 24x24 world (west tree, east tower, south garden)
    const entries = grid.entries().filter((e) => e.y >= 1);
    expect(entries.some((e) => e.x <= 4)).toBe(true);
    expect(entries.some((e) => e.x >= 19)).toBe(true);
    expect(entries.some((e) => e.z >= 18)).toBe(true);
  });

  it('populates the Kirby Dream Land world with all 6 Kirby family stars + classic companions', () => {
    const companions = getTemplateCompanions('kirby_dreamland');
    expect(companions.length).toBeGreaterThanOrEqual(10);
    const ids = new Set(companions.map((m) => m.mobId));
    expect(ids.has('kirby')).toBe(true);
    expect(ids.has('kirby_star')).toBe(true);
    expect(ids.has('kirby_creeper')).toBe(true);
    expect(ids.has('kirby_enderman')).toBe(true);
    expect(ids.has('kirby_axolotl')).toBe(true);
    expect(ids.has('kirby_hypernova')).toBe(true);
    expect(companions.some((m) => m.heldItem === 'warp_star')).toBe(true);
  });
});
