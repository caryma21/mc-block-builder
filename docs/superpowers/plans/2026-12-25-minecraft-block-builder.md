# 《我的世界：方块小镇设计师》Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure-frontend, iPad Safari-optimized 3D voxel building puzzle web game (*Minecraft: Block Town Designer*) featuring 12 progressive building puzzles, 36 procedural 3D Minecraft-style voxel characters, and a free-build sandbox with roof cutaway, day/night lighting, local saves, and PNG photo export.

**Architecture:** Modular TypeScript + Three.js SPA bundled by Vite with zero backend and zero external asset CDNs. Pure logic engines (`VoxelGrid`, `TouchStateMachine`, `Storage`, `Roster`, `LevelValidators`, `LevelData`) live under `src/core`, `src/characters`, and `src/levels` and are exhaustively unit-tested with Vitest; procedural 16×16 Canvas textures, 3D voxel mob models, Web Audio synthesis, and Three.js rendering live under `src/render` and `src/characters`; iPad-first touch UI screens live under `src/ui`.

**Tech Stack:** Vite 6, TypeScript 5, Three.js, Vitest, HTML5 Canvas 2D (procedural textures), Web Audio API (procedural SFX), localStorage (persistence).

**Spec:** `/Users/machenlong/mc-block-builder/docs/superpowers/specs/2026-12-25-minecraft-block-builder-design.md`

## Global Constraints

- **Node/npm PATH on this Mac:** Prefix shell commands with `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH"` since `node` is installed via nvm.
- **Project directory:** `/Users/machenlong/mc-block-builder` (initialize a clean git repo here in Task 1).
- **Zero external runtime assets:** All 28 block textures (16×16 `NearestFilter`), 36 3D mob models & facial skins, and all sound effects must be generated procedurally at runtime; no CDN image/model/audio URLs.
- **iPad Safari first:** Viewport locked against pinch-zoom/rubber-band (`touch-action: none`), `Math.min(window.devicePixelRatio, 2)`, touch targets `>= 48px` (primary right-side buttons `>= 56px`), Chinese UI copy kept short (2–4 characters on buttons, 1 short sentence per level hint).
- **Exact content counts from spec:** 28 buildable blocks (4 categories × 7), 36 characters (4 factions: 6 + 12 + 10 + 8; 6 starter unlocked: `steve`, `alex`, `creeper`, `enderman`, `cat`, `sheep`), 12 levels (3 chapters × 4, unlocking the remaining 30 characters), 4 sandbox biomes (`grass`, `snow`, `cherry`, `island`), 6 sandbox save slots, max 20 placed mobs per sandbox scene, 14×14 sandbox footprint × max height 12.
- **Zero-frustration rules:** Binary pass = 3★ celebration (never deduct stars for hints, undo, or retries); failed night-tests never destroy player-built blocks; parent 2-second hold toggle unlocks all 36 characters + all 12 levels.
- **LAN + Static deployment:** `vite.config.ts` sets `server: { host: '0.0.0.0', port: 5173 }` and `base: './'`.

## Review Focus

1. **2-tall `oak_door` atomicity & bounds:** Placing an `oak_door` must occupy `(x, y, z)` and `(x, y+1, z)` atomically, auto-orient to adjacent walls, reject placement if `y+1` is occupied or out of height bounds, and remove/undo both halves when clicking either half (pinned in Task 2).
2. **iPad touch gesture separation without phantom blocks:** Dragging `> 10px` after `pointerdown`, or adding a second finger mid-tap, must cancel pending placement preview and transition to orbit/pinch with zero blocks placed or removed (pinned in Task 3).
3. **Roof cutaway (`sliceY`) hides blocks from both rendering and placement:** When `sliceY` is lowered, blocks with `y > sliceY` are excluded from raycast hits, and placing a block onto the top face of a `y === sliceY` block is rejected so players never build invisible blocks above the slice (pinned in Task 2 & Task 7).
4. **Corrupt or restricted `localStorage` (iPad Private Browsing / quota errors):** Must never throw or brick startup; must cleanly return default state with the 6 starter characters unlocked (pinned in Task 3).
5. **Every level is solvable & non-trivial:** All 12 levels must fail validation in their initial state, pass validation when their reference/ghost solution is applied, and their combined unlock rewards plus the 6 starters must cover all 36 unique characters with zero gaps or duplicates (pinned in Task 6).

---

### Task 1: Project Scaffold, PWA Config, Core Types & 28-Block Catalog

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/manifest.webmanifest`, `.gitignore`
- Create: `src/core/types.ts`
- Create: `src/core/blocks.ts`
- Test: `tests/blocks.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `src/core/types.ts`: `Vec3`, `BlockId`, `BlockCategory`, `BlockDef`, `MobId`, `MobFaction`, `MobTemplate`, `MobDef`, `PlacedMob`, `BiomeId`, `TimeOfDay`, `ToolMode`, `LevelId`, `ObjectiveResult`, `SandboxSlot`, `SaveData`
  - `src/core/blocks.ts`: `BLOCKS: readonly BlockDef[]`, `BLOCK_MAP: Record<BlockId, BlockDef>`, `BLOCK_CATEGORIES: readonly { id: BlockCategory; label: string; icon: string }[]`, `getBlocksByCategory(cat: BlockCategory): BlockDef[]`

- [ ] **Step 1: Initialize git repo, package.json, tsconfig, vite config, PWA manifest, and index.html**

Create `/Users/machenlong/mc-block-builder` with `git init`, `package.json` (`three`, `@types/three`, `typescript`, `vite`, `vitest`, scripts `dev`, `build`, `preview`, `test`), `vite.config.ts` (`base: './'`, `server: { host: '0.0.0.0', port: 5173 }`), `index.html` (Chinese title `我的世界：方块小镇设计师`, `viewport-fit=cover`, `user-scalable=no`, `apple-mobile-web-app-capable`), and `public/manifest.webmanifest`. Install dependencies via `npm install`.

- [ ] **Step 2: Write the failing test in `tests/blocks.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { BLOCKS, BLOCK_CATEGORIES, BLOCK_MAP, getBlocksByCategory } from '../src/core/blocks';

describe('blocks catalog', () => {
  it('defines exactly 28 unique blocks across 4 categories of 7', () => {
    expect(BLOCKS).toHaveLength(28);
    expect(new Set(BLOCKS.map((b) => b.id)).size).toBe(28);
    expect(BLOCK_CATEGORIES).toHaveLength(4);
    for (const cat of BLOCK_CATEGORIES) {
      expect(getBlocksByCategory(cat.id)).toHaveLength(7);
    }
  });

  it('marks light sources, doors, water, glass, and flowers accurately', () => {
    expect(BLOCK_MAP.torch.lightRadius).toBe(3);
    expect(BLOCK_MAP.glowstone.lightRadius).toBe(3);
    expect(BLOCK_MAP.redstone_lamp.lightRadius).toBe(3);
    expect(BLOCK_MAP.oak_door.heightCells).toBe(2);
    expect(BLOCK_MAP.water.isWater).toBe(true);
    expect(BLOCK_MAP.glass.isGlass).toBe(true);
    expect(BLOCK_MAP.pink_glass.isColoredGlass).toBe(true);
    expect(BLOCK_MAP.flower.isFlower).toBe(true);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/blocks.test.ts`
Expected: FAIL because `src/core/blocks.ts` does not exist.

- [ ] **Step 4: Implement `src/core/types.ts` and `src/core/blocks.ts`**

Define all shared types in `src/core/types.ts`. In `src/core/blocks.ts`, define the 28 blocks across the 4 categories (`basic`: `grass`, `dirt`, `oak_log`, `oak_planks`, `birch_planks`, `cherry_planks`, `cobblestone`; `stone`: `brick`, `quartz`, `snow`, `ice`, `obsidian`, `sandstone`, `mossy_stone`; `decor`: `glass`, `pink_glass`, `blue_glass`, `oak_door`, `fence`, `bookshelf`, `bed`; `nature`: `torch`, `redstone_lamp`, `glowstone`, `water`, `oak_leaves`, `cherry_leaves`, `flower`) with Chinese names, shapes (`cube` | `torch` | `flower` | `door` | `fence` | `water` | `bed`), `solid`, `transparent`, `lightRadius`, `isGlass`, `isColoredGlass`, `isWater`, `isFlower`, `heightCells` (2 for `oak_door`, 1 otherwise), and sound group (`wood` | `stone` | `glass` | `grass` | `water`).

- [ ] **Step 5: Run test to verify it passes**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/blocks.test.ts`
Expected: PASS (2/2 tests).

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: scaffold Vite+Three.js project and 28-block catalog"
```

---

### Task 2: VoxelGrid Engine (Atomic Doors, Cutaway Filter & Undo/Redo)

**Files:**
- Create: `src/core/voxelGrid.ts`
- Test: `tests/voxelGrid.test.ts`

**Interfaces:**
- Consumes: `Vec3`, `BlockId`, `BLOCK_MAP` from Task 1
- Produces:
  - `src/core/voxelGrid.ts`: `VoxelCell` (`{ blockId: BlockId; fixed?: boolean; doorHalf?: 'bottom' | 'top'; doorAxis?: 'x' | 'z'; doorOpen?: boolean }`), `VoxelEntry` (`Vec3 & VoxelCell`), `VoxelGrid` class with:
    - `constructor(sizeX: number, sizeZ: number, maxY?: number)` (default `maxY = 12`)
    - `key(x: number, y: number, z: number): string`
    - `inBounds(x: number, y: number, z: number): boolean`
    - `get(x: number, y: number, z: number): VoxelCell | undefined`
    - `setInitial(x: number, y: number, z: number, blockId: BlockId, fixed?: boolean): boolean`
    - `place(x: number, y: number, z: number, blockId: BlockId, sliceY?: number): boolean` (records undo action; atomic 2-cell `oak_door` with auto-aligned `doorAxis`; rejects `y <= 0` if fixed baseplate or `y > sliceY` or `y+1 > sliceY` for doors)
    - `remove(x: number, y: number, z: number): boolean` (rejects `fixed` cells including `y === 0` floor; removes both halves when targeting either half of an `oak_door`; records undo action)
    - `toggleDoor(x: number, y: number, z: number): boolean`
    - `undo(): boolean`, `redo(): boolean`, `canUndo(): boolean`, `canRedo(): boolean`
    - `entries(maxVisibleY?: number): VoxelEntry[]` (returns entries with `y <= maxVisibleY` when provided)
    - `userBlockCount(): number` (counts non-fixed blocks, counting a 2-tall door as 1 logical block)
    - `serialize(): SerializedVoxel[]` and `static deserialize(sizeX: number, sizeZ: number, data: SerializedVoxel[], maxY?: number): VoxelGrid`

- [ ] **Step 1: Write the failing tests in `tests/voxelGrid.test.ts`**

Cover:
1. `rejects placing/removing on fixed y=0 baseplate and out-of-bounds coordinates`
2. `places oak_door atomically across y and y+1, auto-orients doorAxis to adjacent walls, and rejects if y+1 is blocked or above maxY`
3. `removes both halves of oak_door when breaking top half, and restores both halves on undo`
4. `rejects placing above sliceY (including door top half) and filters entries(sliceY)` (Review Focus #3)
5. `undo and redo restore exact state and clear redo stack on new edit`
6. `serializes and deserializes grid including door halves and fixed flags`

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/voxelGrid.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `VoxelGrid` in `src/core/voxelGrid.ts`**

Store cells in `Map<string, VoxelCell>` keyed by `` `${x},${y},${z}` ``. Maintain `undoStack` and `redoStack` of cell-diff batches (`Array<{ x, y, z, before?: VoxelCell, after?: VoxelCell }>`) so 2-tall doors undo/redo atomically in one step. Auto-align `doorAxis` to `'x'` if walls exist at `(x-1, y, z)` or `(x+1, y, z)` else `'z'` if walls exist at `(x, y, z-1)` or `(x, y, z+1)` else `'x'`.

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/voxelGrid.test.ts`
Expected: PASS (all 6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/voxelGrid.ts tests/voxelGrid.test.ts
git commit -m "feat: implement VoxelGrid engine with atomic doors, slice filter, and undo/redo"
```

---

### Task 3: iPad Touch State Machine & Resilient Local Storage

**Files:**
- Create: `src/core/touchStateMachine.ts`
- Create: `src/core/storage.ts`
- Test: `tests/touchStateMachine.test.ts`
- Test: `tests/storage.test.ts`

**Interfaces:**
- Consumes: `SaveData`, `SandboxSlot`, `MobId`, `LevelId`, `BiomeId`, `PlacedMob`, `SerializedVoxel` from Tasks 1–2
- Produces:
  - `src/core/touchStateMachine.ts`: `TouchThresholds` (`MOVE_PX = 10`, `HOLD_MS = 350`), `TouchAction` (`{ type: 'none' } | { type: 'preview'; x: number; y: number } | { type: 'commit'; x: number; y: number } | { type: 'cancel_preview' } | { type: 'orbit_start' } | { type: 'pinch_start' }`), `TouchStateMachine` class (`onPointerDown(id, x, y, nowMs)`, `onPointerMove(id, x, y, nowMs)`, `onPointerUp(id, x, y, nowMs)`, `onPointerCancel(id)`, `tick(nowMs)`, `getPhase(): 'idle' | 'pending_tap' | 'holding_preview' | 'orbiting' | 'pinching'`)
  - `src/core/storage.ts`: `STARTER_MOBS: readonly MobId[]` (`['steve', 'alex', 'creeper', 'enderman', 'cat', 'sheep']`), `MAX_SANDBOX_SLOTS = 6`, `StorageAdapter` interface, `GameStorage` class (`load(): SaveData`, `save(data: SaveData): void`, `markLevelComplete(levelId: LevelId, unlockedMobs: MobId[]): SaveData`, `setParentUnlockAll(enabled: boolean, allMobs: MobId[], allLevels: LevelId[]): SaveData`, `saveSandboxSlot(slotIndex: number, slot: SandboxSlot): SaveData`, `deleteSandboxSlot(slotIndex: number): SaveData`, `setSoundEnabled(enabled: boolean): SaveData`, `isLevelUnlocked(data: SaveData, levelId: LevelId): boolean`)

- [ ] **Step 1: Write failing tests in `tests/touchStateMachine.test.ts` and `tests/storage.test.ts`**

`tests/touchStateMachine.test.ts` covers:
1. Quick tap (`<10px`, `<350ms`) emits `preview` on down and `commit` on up.
2. Dragging `>10px` emits `cancel_preview` + transitions to `orbiting` and emits `none` on up (Review Focus #2).
3. Stationary hold `>=350ms` enters `holding_preview`; releasing in place emits `commit`, while dragging `>10px` cancels without committing.
4. Adding a second pointer mid-tap cancels preview and enters `pinching`, preventing phantom commits when either finger lifts (Review Focus #2).

`tests/storage.test.ts` covers:
1. Fresh storage initializes with 6 starter mobs (`steve`, `alex`, `creeper`, `enderman`, `cat`, `sheep`), level 1 unlocked, levels 2–12 locked, 6 empty sandbox slots, `soundEnabled: true`.
2. `markLevelComplete(1, ['pig', 'chicken'])` records 3★ completion, unlocks level 2, and merges unlocked mobs without duplicates.
3. `setParentUnlockAll(true, ...)` unlocks all 36 mobs and all 12 levels; toggling back preserves earned progress.
4. Corrupt JSON or throwing `StorageAdapter` (`QuotaExceededError` / Private Browsing) falls back cleanly to defaults without throwing (Review Focus #4).
5. `saveSandboxSlot` stores up to 6 slots (index `0..5`) and rejects out-of-range indices safely.

- [ ] **Step 2: Run tests to verify they fail**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/touchStateMachine.test.ts tests/storage.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/core/touchStateMachine.ts` and `src/core/storage.ts`**

Implement `TouchStateMachine` using explicit active-pointer tracking (`Map<number, { startX, startY, x, y, downAt }>`). Implement `GameStorage` with an injectable `StorageAdapter` (defaulting to safe `window.localStorage` wrapper) under key `'mc-block-builder:v1'`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/touchStateMachine.test.ts tests/storage.test.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/touchStateMachine.ts src/core/storage.ts tests/touchStateMachine.test.ts tests/storage.test.ts
git commit -m "feat: add iPad touch gesture state machine and resilient localStorage"
```

---

### Task 4: 36-Character Roster & Procedural 3D Voxel Mob System

**Files:**
- Create: `src/characters/roster.ts`
- Create: `src/characters/mobTextures.ts`
- Create: `src/characters/mobBuilder.ts`
- Create: `src/characters/mobController.ts`
- Test: `tests/roster.test.ts`
- Test: `tests/mobBuilder.test.ts`

**Interfaces:**
- Consumes: `MobId`, `MobFaction`, `MobTemplate`, `MobDef`, `PlacedMob` from Task 1; `VoxelGrid` from Task 2
- Produces:
  - `src/characters/roster.ts`: `MOB_FACTIONS`, `MOB_ROSTER: readonly MobDef[]` (36 items), `MOB_MAP: Record<MobId, MobDef>`, `getMobsByFaction(faction: MobFaction): MobDef[]`
  - `src/characters/mobTextures.ts`: `createMobFaceCanvas(mobId: MobId): HTMLCanvasElement | null`, `getMobFaceTexture(mobId: MobId): THREE.Texture`, `MobFacePattern` (pure pixel matrix data so tests run in Node without DOM canvas)
  - `src/characters/mobBuilder.ts`: `MobRig` (`{ root: THREE.Group; head?: THREE.Object3D; limbs: THREE.Object3D[]; wings?: THREE.Object3D[]; mobId: MobId; heightBlocks: number }`), `buildMobRig(mobId: MobId, headless?: boolean): MobRig`
  - `src/characters/mobController.ts`: `MobActor`, `MobController` class (`addMob(mobId, x, y, z)`, `removeMob(actorId)`, `clear()`, `pokeMob(actorId)`, `update(dt, grid)`, `getActors()`, `count()`)

- [ ] **Step 1: Write failing tests in `tests/roster.test.ts` and `tests/mobBuilder.test.ts`**

`tests/roster.test.ts` asserts:
- `MOB_ROSTER` has length `36` with 36 unique IDs.
- Faction counts are exact: `heroes` = 6 (`steve`, `alex`, `villager`, `wandering_trader`, `iron_golem`, `snow_golem`), `animals` = 12 (`cat`, `wolf`, `sheep`, `pig`, `cow`, `chicken`, `fox`, `panda`, `bee`, `axolotl`, `rabbit`, `allay`), `overworld_mobs` = 10 (`creeper`, `enderman`, `zombie`, `skeleton`, `spider`, `slime`, `witch`, `drowned`, `phantom`, `warden`), `nether_end` = 8 (`piglin`, `zombified_piglin`, `blaze`, `ghast`, `magma_cube`, `wither_skeleton`, `wither`, `ender_dragon`).
- Every mob has non-empty `nameZh`, `nameEn`, `bioZh`, `heightBlocks`, `template`, `palette`, `soundType`.
- `enderman.heightBlocks === 3`, `steve.heightBlocks === 2`, `creeper.heightBlocks === 2`.

`tests/mobBuilder.test.ts` asserts:
- For every mob in `MOB_ROSTER`, `buildMobRig(mob.id, true)` returns a `THREE.Group` with `> 0` `THREE.Mesh` descendants and `userData.mobId === mob.id`.
- `enderman` rig bounding height is taller than `steve` rig bounding height (`> 2.5` vs `< 2.1`).
- `ender_dragon` and `bee` have non-empty `wings`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/roster.test.ts tests/mobBuilder.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `roster.ts`, `mobTextures.ts`, `mobBuilder.ts`, and `mobController.ts`**

Build the 36-character catalog with iconic palettes, pixel face patterns (Creeper iconic green camo + black sad mouth, Enderman black + glowing magenta eyes, Villager unibrow + nose, Cat big eyes + whiskers, Axolotl pink gills, Warden sculk chest + horns, Ghast tear tracks, Ender Dragon purple eyes + horns + articulated wings + tail, etc.), 4-template voxel builder (`humanoid`, `quadruped`, `tall_float`, `boss`), and `MobController` handling gentle wandering on walkable `VoxelGrid` surfaces (avoiding water for Enderman/most mobs, floating for bee/allay/ghast/phantom/blaze/wither/ender_dragon) plus poke reactions (Creeper flash-white + bounce + hearts, Enderman purple teleport hop, Dragon wing flap).

- [ ] **Step 4: Run tests to verify they pass**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/roster.test.ts tests/mobBuilder.test.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/characters/ tests/roster.test.ts tests/mobBuilder.test.ts
git commit -m "feat: add 36-character Minecraft roster and procedural 3D voxel mob builder"
```

---

### Task 5: Puzzle Rule Validators Engine

**Files:**
- Create: `src/levels/validators.ts`
- Test: `tests/validators.test.ts`

**Interfaces:**
- Consumes: `VoxelGrid` from Task 2; `BLOCK_MAP` from Task 1; `PlacedMob`, `ObjectiveResult` from Task 1
- Produces:
  - `src/levels/validators.ts`:
    - `countBlocks(grid: VoxelGrid, predicate: (blockId: BlockId, x: number, y: number, z: number) => boolean): number`
    - `checkPillarsAndRoof(grid: VoxelGrid, pillars: Array<[number, number]>, pillarHeight: number, roofBounds: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }): { pillarsOk: boolean; roofOk: boolean }`
    - `checkAxisSymmetry(grid: VoxelGrid, axisX: number, bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }): { matched: number; total: number; passed: boolean }`
    - `checkBridgeSpan(grid: VoxelGrid, riverXRange: [number, number], zRange: [number, number], leftStart: [number, number], rightEnd: [number, number]): { spansRiver: boolean; riverClear: boolean; walkable: boolean }`
    - `checkEnclosedShelter(grid: VoxelGrid, interiorBox: { minX: number; maxX: number; minZ: number; maxZ: number; wallMinY: number; wallMaxY: number; roofY: number }): { wallsClosed: boolean; roofClosed: boolean; doorCount: number; doorwayMaxClearHeight: number }`
    - `checkEndermanDoorway(grid: VoxelGrid, interiorBox: { minX: number; maxX: number; minZ: number; maxZ: number; wallMinY: number; wallMaxY: number; roofY: number }): { steveCanEnter: boolean; endermanBlocked: boolean; roofClosed: boolean }`
    - `checkCatGuardCoverage(grid: VoxelGrid, mobs: PlacedMob[], spawnPoints: Array<[number, number]>, houseTargets: Array<[number, number]>, scareRadius?: number): { catsPlaced: number; allPathsProtected: boolean; breachedPath?: Array<[number, number]> }`
    - `checkTorchLighting(grid: VoxelGrid, yardCells: Array<[number, number]>, maxTorches: number, radius?: number): { torchesUsed: number; withinBudget: boolean; litCount: number; totalCells: number; darkCells: Array<[number, number]>; allLit: boolean }`
    - `checkMoatAndWall(grid: VoxelGrid, moatSlots: Array<[number, number]>, innerWallRing: Array<[number, number]>): { moatFilled: boolean; wallTwoHigh: boolean }`
    - `checkNetherPortalAndShield(grid: VoxelGrid, portalOrigin: { x: number; y: number; z: number; axis: 'x' | 'z' }, shieldCells: Array<[number, number]>): { portalValid: boolean; shieldValid: boolean }`
    - `checkFourCornerTowers(grid: VoxelGrid, corners: Array<[number, number]>, minHeight: number): { towersOk: boolean; symmetryOk: boolean }`

- [ ] **Step 1: Write failing tests in `tests/validators.test.ts`**

Write focused unit tests for every validator above (both passing and failing edge cases):
- Shelter pillars + roof (missing 1 roof block fails; complete passes).
- Axis symmetry (exact mirrored right half passes; 1 missing or mismatched block fails).
- Bridge span (walkable arched bridge with clear river below passes; blocking river channel fails; missing step fails).
- Enderman doorway (3-high doorway fails `endermanBlocked`; 1-high doorway fails `steveCanEnter`; 2-high doorway with roof & walls passes both).
- Cat guard BFS pathing (unblocked path outside cat radius 3 fails; blocking side path with fences + 2 cats covering remaining path passes).
- Torch lighting (4 torches covering all yard cells passes; 5 torches fails `withinBudget`; 1 dark corner reports in `darkCells`).
- Moat + 2-high wall (missing 1 water or 1-high wall section fails; complete passes).
- Nether portal 4×5 obsidian frame with empty 2×3 interior + front cobble shield passes; wrong width/height fails.
- 4 symmetric corner towers `>= 4` tall passes; uneven tower fails.

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/validators.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/levels/validators.ts`**

Implement each validator as a clean, deterministic, side-effect-free function operating on `VoxelGrid` and `PlacedMob[]`. Use Manhattan/Chebyshev distance consistently (document: torch lighting and cat scare radius use Chebyshev/Euclidean `Math.hypot(dx, dz) <= radius + 0.01`, clearly shown in the live preview ring in `SceneManager`).

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/validators.test.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/levels/validators.ts tests/validators.test.ts
git commit -m "feat: implement pure geometric and Minecraft-rule puzzle validators"
```

---

### Task 6: All 12 Progressive Levels & LevelRunner

**Files:**
- Create: `src/levels/levelData.ts`
- Create: `src/levels/levelRunner.ts`
- Test: `tests/levelData.test.ts`

**Interfaces:**
- Consumes: `VoxelGrid` from Task 2; `MOB_ROSTER`, `MOB_MAP` from Task 4; `STARTER_MOBS` from Task 3; all validators from Task 5
- Produces:
  - `src/levels/levelData.ts`: `ChapterDef`, `GhostBlock`, `LevelDef` (`id: LevelId`, `chapter: 1 | 2 | 3`, `title`, `hostMob: MobId`, `introZh`, `hintZh`, `gridSize: number`, `biome: BiomeId`, `hasNightTest: boolean`, `testMobs?: MobId[]`, `allowedBlocks: BlockId[]`, `allowMobPlacement?: MobId[]`, `initialTime: TimeOfDay`, `unlocks: MobId[]`, `buildInitialGrid(): VoxelGrid`, `initialMobs: PlacedMob[]`, `ghostBlueprint: GhostBlock[]`, `referenceMobs?: PlacedMob[]`, `evaluate(grid: VoxelGrid, mobs: PlacedMob[]): ObjectiveResult[]`, `blueprintPreview?: { front: string[]; side: string[] }`), `CHAPTERS`, `LEVELS: readonly LevelDef[]`, `getLevelById(id: LevelId): LevelDef`
  - `src/levels/levelRunner.ts`: `VerificationOutcome` (`{ passed: boolean; objectives: ObjectiveResult[]; feedbackZh: string; newlyUnlocked: MobId[] }`), `LevelRunner` class (manages active level grid, live objective checklist, non-destructive verification / night-test animation state, and applying ghost hint toggle)

- [ ] **Step 1: Write failing invariant tests in `tests/levelData.test.ts`**

Assert:
1. `LEVELS` has exactly 12 levels across 3 chapters (4 per chapter).
2. `STARTER_MOBS` (6) unioned with all `level.unlocks` across the 12 levels equals **all 36 characters in `MOB_ROSTER`** with zero duplicates and zero missing characters (Review Focus #5).
3. For **every single one of the 12 levels**:
   - Its initial state (`buildInitialGrid()`, `initialMobs`) does **NOT** pass all objectives.
   - Applying its `ghostBlueprint` blocks (and `referenceMobs` if any) onto `buildInitialGrid()` **DOES** pass 100% of its objectives! (Review Focus #5).
4. `LevelRunner.verify()` never mutates or deletes any user-placed block when a level fails (including Chapter 2 night-test levels).

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/levelData.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/levels/levelData.ts` and `src/levels/levelRunner.ts`**

Author all 12 levels matching the spec's exact themes, rules, and unlock tables:
- Ch1: L1 小羊的遮雨凉亭 (`pig`, `chicken`), L2 狐狸的对称小屋 (`fox`, `rabbit`), L3 美西螈的小拱桥 (`axolotl`, `cow`, `bee`), L4 村民的二层瞭望小屋 (`villager`, `wandering_trader`, `wolf`) with `blueprintPreview` front/side mini-views.
- Ch2 (all `hasNightTest: true`): L5 挡住3格高的末影人 (`zombie`, `skeleton`), L6 苦力怕最怕小猫 (`spider`, `slime`, `panda`), L7 火把照亮整个院子 (`witch`, `drowned`, `iron_golem`), L8 护城河大防御 (`phantom`, `allay`, `snow_golem`).
- Ch3: L9 蜜蜂的玻璃温室 (`piglin`, `zombified_piglin`, `magma_cube`), L10 雪傀儡的冰晶城堡 (`blaze`, `ghast`, `wither_skeleton`), L11 点燃下界传送门 (`warden`, `wither`), L12 末影龙的星空派对城堡 (`ender_dragon`).
Verify unlock math: `6 starters + 2+2+3+3 + 2+3+3+3 + 3+3+2+1 = 6 + 30 = 36`! Exact match!

- [ ] **Step 4: Run test to verify it passes**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/levelData.test.ts`
Expected: PASS (all 12 levels verified solvable & non-trivial, all 36 mobs accounted for!).

- [ ] **Step 5: Commit**

```bash
git add src/levels/levelData.ts src/levels/levelRunner.ts tests/levelData.test.ts
git commit -m "feat: author all 12 progressive levels and LevelRunner with full solvability tests"
```

---

### Task 7: Procedural Textures, Block Meshes, Web Audio & Three.js SceneManager

**Files:**
- Create: `src/render/blockTextures.ts`
- Create: `src/render/blockGeometry.ts`
- Create: `src/render/audio.ts`
- Create: `src/render/sceneManager.ts`
- Test: `tests/renderHelpers.test.ts`

**Interfaces:**
- Consumes: `BlockId`, `BLOCK_MAP`, `BiomeId`, `TimeOfDay`, `Vec3`, `ToolMode` from Task 1; `VoxelGrid`, `VoxelEntry` from Task 2; `TouchStateMachine` from Task 3; `MobController`, `buildMobRig` from Task 4; `GhostBlock` from Task 6
- Produces:
  - `src/render/blockTextures.ts`: `getBlockMaterials(blockId: BlockId): THREE.Material | THREE.Material[]`, `updateWaterAnimation(timeSec: number): void`
  - `src/render/blockGeometry.ts`: `createBlockMesh(entry: VoxelEntry): THREE.Object3D`
  - `src/render/audio.ts`: `SoundKind`, `SoundEngine` class (`unlock()`, `setEnabled(enabled: boolean)`, `play(kind: SoundKind)`)
  - `src/render/sceneManager.ts`: `SceneCallbacks`, `SceneManager` class:
    - `mount(container: HTMLElement)` / `dispose()`
    - `syncGrid(grid: VoxelGrid)`
    - `setSliceY(sliceY: number | null)` (filters both rendered block visibility AND raycast targets so hidden roof blocks never intercept taps; clamps placement above `sliceY`)
    - `setTimeOfDay(time: TimeOfDay)` (`day` | `dusk` | `night` with sky color, sun/moon directional light, ambient, and dynamic point lights for torches/glowstone/redstone_lamp)
    - `setGhostBlocks(blocks: GhostBlock[], visible: boolean)`
    - `setTorchPreviewOverlay(enabled: boolean, grid: VoxelGrid)` (warm yellow radius-3 ground tiles for Level 7)
    - `setToolMode(mode: ToolMode)`
    - `resetCamera(gridSize?: number)`
    - `spawnBreakParticles(x, y, z, color)` / `spawnPlacePop(x, y, z)` / `spawnFireworks()`
    - `playNightTestAnimation(mobs: MobId[], passed: boolean, grid: VoxelGrid): Promise<void>`
    - `capturePhotoDataUrl(): string` (renders clean frame without preview/ghost overlays and returns PNG data URL)
    - `getMobController(): MobController`
    - Pure exported helper `computePlacementTarget(hitCell: Vec3, faceNormal: Vec3, sliceY: number | null): Vec3 | null` (returns `null` if resulting `y > sliceY`, Review Focus #3)

- [ ] **Step 1: Write failing unit tests in `tests/renderHelpers.test.ts`**

Test pure exported render helpers:
1. `computePlacementTarget` offsets along face normal accurately and returns `null` when `target.y > sliceY` (Review Focus #3).
2. `getTimeOfDayLighting(time)` returns distinct sky hex colors and brighter ambient for `day` vs `dusk` vs `night`.
3. `SoundEngine` gracefully no-ops when `AudioContext` is absent or sound is disabled without throwing.

- [ ] **Step 2: Run test to verify it fails**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/renderHelpers.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `blockTextures.ts`, `blockGeometry.ts`, `audio.ts`, and `sceneManager.ts`**

- `blockTextures.ts`: Generate crisp 16×16 procedural pixel textures with `THREE.NearestFilter` for all 28 blocks (multi-face textures for grass top/side/bottom, oak log bark/rings, bookshelf sides, bed top/sides, etc.) and animated translucent water.
- `blockGeometry.ts`: Standard 1×1×1 cubes plus custom geometry for `torch` (slender stick + glowing flame tip), `flower` (crossed pixel planes), `oak_door` (thin wooden door panel with iron knob aligned to `doorAxis` and swinging 90° when `doorOpen`), `fence` (center post + side rails), `bed` (cozy pillow + red blanket voxel).
- `sceneManager.ts`: Custom iPad-first spherical orbit/pan/zoom camera driven by `TouchStateMachine` (pointer events on canvas, `touch-action: none`, `Math.min(devicePixelRatio, 2)`), translucent white preview wireframe, raycast filtering by `y <= sliceY`, Nether portal purple swirl effect when a valid 4×5 frame is built in Level 11, firework particles, and `preserveDrawingBuffer`/on-demand render for crisp PNG screenshots.

- [ ] **Step 4: Run tests and TypeScript check**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test -- tests/renderHelpers.test.ts && npx tsc --noEmit`
Expected: PASS and zero TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/render/ tests/renderHelpers.test.ts
git commit -m "feat: add procedural pixel textures, Web Audio SFX, and iPad Three.js SceneManager"
```

---

### Task 8: iPad-First UI Screens, 36-Mob 3D Encyclopedia & AppController Wiring

**Files:**
- Create: `src/styles/app.css`
- Create: `src/ui/homeScreen.ts`
- Create: `src/ui/levelSelect.ts`
- Create: `src/ui/encyclopedia.ts`
- Create: `src/ui/gameHud.ts`
- Create: `src/ui/appController.ts`
- Create: `src/main.ts`

**Interfaces:**
- Consumes: All modules from Tasks 1–7
- Produces: Complete runnable web application mounted on `#app` in `index.html`.

- [ ] **Step 1: Create `src/styles/app.css`**

Minecraft-inspired cozy, colorful, kid-friendly UI theme (warm wooden/stone pixel-bordered cards, crisp Chinese sans-serif + pixel-accent badges, large touch targets `>= 48px`, right-side primary action buttons `56px × 56px`, safe-area inset support for iPad, smooth responsive support for both landscape `1024×768` and portrait `768×1024`, `user-select: none`, `touch-action: none` on canvas).

- [ ] **Step 2: Implement `homeScreen.ts`, `levelSelect.ts`, and `encyclopedia.ts`**

- `homeScreen.ts`: Vibrant title screen with live rotating 3D mini-diorama background (or animated hero card featuring Creeper, Enderman, Steve & cute house), 3 big entry cards (`益智建房闯关` with progress `X/12`, `自由搭积木家园`, `全角色方块图鉴` with `X/36`), plus top-right Settings button opening a modal with Sound toggle and **2-second press-and-hold "家长全解锁开关"** (with circular/bar hold progress indicator so kids don't trigger it accidentally).
- `levelSelect.ts`: 3 themed chapter tabs/sections showing all 12 levels, host mob badge, ⭐⭐⭐ completion badge, locked/unlocked visual state, and one-tap launch.
- `encyclopedia.ts`: 4 faction tabs (`冒险家与守卫 6`, `可爱伙伴与动物 12`, `主世界怪物 10`, `下界与末地 8`), card grid showing locked silhouettes vs unlocked colorful portraits, and a dedicated **3D interactive stage** (`Three.js` mini-renderer with drag-to-rotate 360°), Chinese + English name, height/trait tags, 1-sentence fun bio, and big **「👆 戳一戳」** button triggering poke animation + character SFX.

- [ ] **Step 3: Implement `gameHud.ts`, `appController.ts`, and `src/main.ts`**

- `gameHud.ts`:
  - Top bar: `[🏠 首页]`, `[↶ 撤回]`, `[↷ 重做]`, `[☀️/🌇/🌙 昼夜]`, collapsible Level Goal Card (showing host mob, short task prompt, live green-check objective rows, and for Level 4 the front/side blueprint mini-diagram), `[🔊 声音]`, `[💡 提示]` (toggles ghost wireframe in puzzle mode) or `[💾 存档][📷 拍照]` (in sandbox mode).
  - Right thumb column (`56px × 56px` buttons): `[🧱 搭方块]`, `[⛏️ 拆方块]`, `[🐾 放角色]`, `[🏠 屋顶透视]` (expands vertical slider `1层`..`全部`), `[🎯 复位]`, `[✅ 验收 / 🌙 天黑测试]` (puzzle mode) or `[🌍 换底板]` (sandbox mode: 4 biomes).
  - Bottom hotbar: 4 category tabs (`建材`, `石材`, `家具`, `自然`) displaying 7 large block thumbnails rendered straight from the procedural Canvas textures (in `放角色` mode switches cleanly to the unlocked mob picker bar!).
  - Modals: Victory celebration overlay (⭐⭐⭐ + unlocked character cards with 3D/icon badges + "下一关" / "去图鉴看看"), Failure gentle hint toast (never wipes blocks), Sandbox 6-slot save/load manager with thumbnail previews, and Photo Preview + Download modal.
- `appController.ts` & `main.ts`: Wire everything cleanly with proper WebGL/event cleanup between views so switching between Home, Encyclopedia, Puzzle, and Sandbox never leaks WebGL contexts on iPad Safari.

- [ ] **Step 4: Run full test suite & production build**

Run: `export PATH="/Users/machenlong/.nvm/versions/node/v22.23.1/bin:$PATH" && npm test && npm run build`
Expected: All Vitest suites PASS, `tsc` + `vite build` succeed with zero errors and generate `dist/`.

- [ ] **Step 5: Browser smoke verification (iPad landscape + desktop)**

Start `npm run dev` briefly and verify zero console errors, canvas renders, home screen -> level 1 -> place/undo/verify -> encyclopedia (Creeper & Enderman 3D stage) -> sandbox (4 biomes, roof cutaway, photo export) all work cleanly.

- [ ] **Step 6: Commit**

```bash
git add src/styles/ src/ui/ src/main.ts
git commit -m "feat: build iPad-first UI screens, 36-mob 3D encyclopedia, HUD, and full app wiring"
```

---

## Self-Review Summary

- **Spec coverage checked:** All 12 levels, 36 characters (6 starters + 30 unlocks), 28 blocks (4×7), 4 sandbox biomes, 6 save slots, PNG photo export, day/dusk/night lighting, roof cutaway slider, 1-tap iPad gesture state machine, 2s parent unlock switch, zero-frustration 3★, procedural 16×16 textures & Web Audio SFX, LAN + static PWA config are explicitly assigned to tasks.
- **Review Focus pinned:** All 5 high-risk failure modes have dedicated automated tests in Tasks 2, 3, 6, and 7.
- **Type & interface consistency:** Shared types defined once in Task 1 (`src/core/types.ts`) and consumed verbatim across Tasks 2–8.
