import type { MobId, ObjectiveResult, PlacedMob } from '../core/types';
import type { VoxelGrid } from '../core/voxelGrid';
import type { LevelDef } from './levelData';

export interface VerificationOutcome {
  passed: boolean;
  objectives: ObjectiveResult[];
  feedbackZh: string;
  newlyUnlocked: MobId[];
}

export class LevelRunner {
  readonly level: LevelDef;
  grid: VoxelGrid;
  ghostVisible = false;

  constructor(level: LevelDef) {
    this.level = level;
    this.grid = level.buildInitialGrid();
  }

  reset(): void {
    this.grid = this.level.buildInitialGrid();
  }

  evaluateLive(mobs: PlacedMob[]): ObjectiveResult[] {
    return this.level.evaluate(this.grid, mobs);
  }

  verify(mobs: PlacedMob[], alreadyUnlocked: readonly MobId[] = []): VerificationOutcome {
    // Strictly read-only evaluation: NEVER mutates or destroys player-built blocks!
    const objectives = this.level.evaluate(this.grid, mobs);
    const passed = objectives.every((o) => o.passed);

    if (passed) {
      const unlockedSet = new Set(alreadyUnlocked);
      const newlyUnlocked = this.level.unlocks.filter((m) => !unlockedSet.has(m));
      return {
        passed: true,
        objectives,
        feedbackZh: this.level.hasNightTest
          ? '太棒啦！成功挡住了所有怪物的恶作剧！'
          : '太厉害啦！完美完成了建造委托！',
        newlyUnlocked,
      };
    }

    const firstFailed = objectives.find((o) => !o.passed);
    const feedbackZh = firstFailed
      ? `差一点点就成功啦：${firstFailed.labelZh}（你的房子完好保留，直接调整再试吧！）`
      : '再检查一下目标清单吧，你的房子完好保留！';

    return {
      passed: false,
      objectives,
      feedbackZh,
      newlyUnlocked: [],
    };
  }
}
