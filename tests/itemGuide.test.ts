import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  ITEM_CATEGORIES,
  ITEM_GUIDE_LIST,
  ITEM_GUIDE_MAP,
  buildItemNarrationText,
  filterGuideItems,
} from '../src/items/itemGuide';
import { buildItemRig } from '../src/items/itemBuilder';

describe('26-item classic Minecraft + Kirby weapons, tools & items guidebook', () => {
  it('defines 26 unique items across 4 categories including Kirby Warp Star and Copy Ability', () => {
    expect(ITEM_GUIDE_LIST).toHaveLength(26);
    expect(new Set(ITEM_GUIDE_LIST.map((i) => i.id)).size).toBe(26);
    expect(ITEM_CATEGORIES).toHaveLength(4);
    expect(ITEM_GUIDE_MAP.warp_star.category).toBe('magic');
    expect(ITEM_GUIDE_MAP.copy_ability.category).toBe('magic');

    for (const item of ITEM_GUIDE_LIST) {
      expect(item.nameZh.length).toBeGreaterThan(0);
      expect(item.nameEn.length).toBeGreaterThan(0);
      expect(item.recipeZh.length).toBeGreaterThan(4);
      expect(item.usageZh.length).toBeGreaterThan(10);
      expect(item.tipZh.length).toBeGreaterThan(8);
      expect(item.funFactZh.length).toBeGreaterThan(10);
      expect(item.demoTextZh.length).toBeGreaterThan(4);
    }

    expect(ITEM_GUIDE_MAP.diamond_sword.category).toBe('weapons');
    expect(ITEM_GUIDE_MAP.diamond_pickaxe.category).toBe('tools');
    expect(ITEM_GUIDE_MAP.elytra.category).toBe('magic');
    expect(ITEM_GUIDE_MAP.crafting_table.category).toBe('daily');
  });

  it('filters items by category, rarity, and search query, and builds narration text', () => {
    expect(filterGuideItems(ITEM_GUIDE_LIST, { filter: 'all', query: '' })).toHaveLength(26);
    expect(filterGuideItems(ITEM_GUIDE_LIST, { filter: 'weapons', query: '' })).toHaveLength(6);
    expect(filterGuideItems(ITEM_GUIDE_LIST, { filter: 'legendary', query: '' }).length).toBeGreaterThanOrEqual(5);

    const swords = filterGuideItems(ITEM_GUIDE_LIST, { filter: 'all', query: '剑' });
    expect(swords.map((i) => i.id)).toContain('diamond_sword');
    expect(swords.map((i) => i.id)).toContain('netherite_sword');

    const enSearch = filterGuideItems(ITEM_GUIDE_LIST, { filter: 'all', query: 'trident' });
    expect(enSearch.map((i) => i.id)).toContain('trident');

    const speech = buildItemNarrationText('diamond_sword');
    expect(speech).toContain('钻石剑');
    expect(speech).toContain(ITEM_GUIDE_MAP.diamond_sword.recipeZh);
  });

  it('builds a valid 3D Three.js Group with meshes for every one of the 24 items', () => {
    for (const item of ITEM_GUIDE_LIST) {
      const rig = buildItemRig(item.id, true);
      expect(rig.root).toBeInstanceOf(THREE.Group);
      expect(rig.root.userData.itemId).toBe(item.id);
      let meshCount = 0;
      rig.root.traverse((o) => {
        if (o instanceof THREE.Mesh) meshCount++;
      });
      expect(meshCount).toBeGreaterThan(0);
    }
  });
});
