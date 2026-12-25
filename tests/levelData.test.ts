import { describe, it, expect } from 'vitest';
import { CHAPTERS, LEVELS, getLevelById } from '../src/levels/levelData';
import { LevelRunner } from '../src/levels/levelRunner';
import { MOB_ROSTER } from '../src/characters/roster';
import { STARTER_MOBS } from '../src/core/storage';

describe('12-level campaign data & LevelRunner', () => {
  it('defines exactly 12 levels across 3 chapters (4 per chapter)', () => {
    expect(CHAPTERS).toHaveLength(3);
    expect(LEVELS).toHaveLength(12);
    expect(LEVELS.filter((l) => l.chapter === 1)).toHaveLength(4);
    expect(LEVELS.filter((l) => l.chapter === 2)).toHaveLength(4);
    expect(LEVELS.filter((l) => l.chapter === 3)).toHaveLength(4);
  });

  it('starter 12 mobs (6 MC + 6 Kirby) plus all 12 level unlocks cover all 42 unique characters with zero gaps or duplicates', () => {
    const allEarned = [...STARTER_MOBS, ...LEVELS.flatMap((l) => l.unlocks)];
    expect(allEarned).toHaveLength(42);
    expect(new Set(allEarned).size).toBe(42);

    const rosterIds = new Set(MOB_ROSTER.map((m) => m.id));
    for (const id of allEarned) {
      expect(rosterIds.has(id)).toBe(true);
    }
  });

  it('every level fails initially and passes 100% when its reference ghost blueprint is built', () => {
    for (const level of LEVELS) {
      const initialGrid = level.buildInitialGrid();
      const initialResults = level.evaluate(initialGrid, level.initialMobs);
      expect(
        initialResults.every((r) => r.passed),
        `Level ${level.id} (${level.title}) should NOT pass in initial state`,
      ).toBe(false);

      // Apply ghost blueprint + reference mobs
      const solvedGrid = level.buildInitialGrid();
      for (const gb of level.ghostBlueprint) {
        // Only place if not already present (e.g. door top half auto-placed)
        if (!solvedGrid.get(gb.x, gb.y, gb.z)) {
          const ok = solvedGrid.place(gb.x, gb.y, gb.z, gb.blockId);
          expect(
            ok,
            `Level ${level.id} ghost block (${gb.x},${gb.y},${gb.z}) ${gb.blockId} should place cleanly`,
          ).toBe(true);
        }
      }
      const solvedMobs = [...level.initialMobs, ...(level.referenceMobs ?? [])];
      const solvedResults = level.evaluate(solvedGrid, solvedMobs);
      expect(
        solvedResults.every((r) => r.passed),
        `Level ${level.id} (${level.title}) failed reference solution: ${JSON.stringify(solvedResults)}`,
      ).toBe(true);
    }
  });

  it('LevelRunner.verify never destroys player blocks when verification or night-test fails', () => {
    const level5 = getLevelById(5);
    const runner = new LevelRunner(level5);
    runner.grid.place(1, 1, 1, 'oak_planks');
    const beforeSnapshot = JSON.stringify(runner.grid.serialize());

    const outcome = runner.verify(level5.initialMobs);
    expect(outcome.passed).toBe(false);
    expect(JSON.stringify(runner.grid.serialize())).toBe(beforeSnapshot);
  });
});
