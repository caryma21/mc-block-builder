import { BLOCK_MAP } from '../core/blocks';
import { GameStorage, parseWorldImport, serializeWorldExport } from '../core/storage';
import type {
  BiomeId,
  BlockCategory,
  BlockId,
  GroundPatch,
  LevelId,
  MobFaction,
  MobId,
  SandboxSlot,
  SaveData,
  TimeOfDay,
  ToolMode,
} from '../core/types';
import { VoxelGrid } from '../core/voxelGrid';
import { MOB_MAP, MOB_ROSTER } from '../characters/roster';
import { ITEM_GUIDE_MAP, type ItemId } from '../items/itemGuide';
import { getLevelById } from '../levels/levelData';
import { LevelRunner } from '../levels/levelRunner';
import { SoundEngine, soundForBlockPlace } from '../render/audio';
import {
  applyHouseTemplate,
  getTemplateCompanions,
  HOUSE_TEMPLATES,
  type HouseTemplateId,
} from '../render/houseTemplates';
import {
  applyGroundPatches,
  applyKirbyContinentBaseplate,
  BIOMES,
  createCustomSandboxGrid,
  createSandboxBiomeGrid,
  expandWorldGround,
  getDynamicLandmarks,
  resizeWorldGrid,
  SANDBOX_MAX_Y,
  SANDBOX_WORLD_SIZE,
  shiftGroundPatches,
  swapSandboxBiomeBaseplate,
} from '../render/sceneHelpers';
import { SceneManager } from '../render/sceneManager';
import { EncyclopediaView } from './encyclopedia';
import {
  renderGameHud,
  showLandmarkModal,
  showPhotoModal,
  showSandboxSaveModal,
  showTemplateModal,
  showVictoryModal,
  showWorldSizeModal,
} from './gameHud';
import { renderHomeScreen } from './homeScreen';
import { renderLevelSelect } from './levelSelect';
import { formatSliceLabel, SessionGuard } from './uiUtils';

const MAX_SANDBOX_MOBS = 50;

export class AppController {
  private root: HTMLElement;
  private storage = new GameStorage();
  private sound = new SoundEngine();
  private saveData: SaveData;

  private activeScene: SceneManager | null = null;
  private activeDex: EncyclopediaView | null = null;
  private hudRoot: HTMLElement | null = null;
  private toastEl: HTMLElement | null = null;
  private toastTimer: number | null = null;

  // Active game session state
  private mode: 'puzzle' | 'sandbox' = 'puzzle';
  private runner: LevelRunner | null = null;
  private sandboxGrid: VoxelGrid | null = null;
  private sandboxBaseStyle: 'biome' | 'kirby_continent' = 'biome';
  private sandboxKirbyShiftX = 0;
  private sandboxKirbyShiftZ = 0;
  private sandboxGroundPatches: GroundPatch[] = [];
  private sandboxDirty = false;
  private draftSaveTimer: number | null = null;
  private biome: BiomeId = 'grass';
  private timeOfDay: TimeOfDay = 'day';
  private toolMode: ToolMode = 'place';
  private selectedCategory: BlockCategory = 'basic';
  private selectedBlock: BlockId = 'oak_planks';
  private selectedMob: MobId = 'cat';
  private selectedMobFaction: MobFaction = 'heroes';
  private selectedWeapon: ItemId | null = 'diamond_sword';
  private sliceOpen = false;
  private sliceY = 12;
  private goalCollapsed = false;
  private verifying = false;
  private sessionGuard = new SessionGuard();

  constructor(root: HTMLElement) {
    this.root = root;
    this.saveData = this.storage.load();
    this.sound.setEnabled(this.saveData.soundEnabled);

    // Unlock Web Audio on first touch/click anywhere
    const unlockOnce = () => {
      this.sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('pagehide', () => this.flushSandboxDraftSave());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.flushSandboxDraftSave();
    });

    this.showHome();
  }

  private buildCurrentSandboxSlot(name: string, includeThumbnail: boolean): SandboxSlot | null {
    if (!this.sandboxGrid || !this.activeScene) return null;
    const thumb = includeThumbnail ? this.activeScene.captureThumbnailDataUrl(240) : undefined;
    return {
      name,
      biome: this.biome,
      timeOfDay: this.timeOfDay,
      sizeX: this.sandboxGrid.sizeX,
      sizeZ: this.sandboxGrid.sizeZ,
      maxY: this.sandboxGrid.maxY,
      baseStyle: this.sandboxBaseStyle,
      kirbyShiftX: this.sandboxKirbyShiftX,
      kirbyShiftZ: this.sandboxKirbyShiftZ,
      groundPatches: this.sandboxGroundPatches.length > 0 ? [...this.sandboxGroundPatches] : undefined,
      voxels: this.sandboxGrid.serializeUserVoxels(),
      mobs: this.activeScene.getMobController().toPlacedMobs(),
      savedAt: Date.now(),
      ...(thumb ? { thumbnail: thumb } : {}),
    };
  }

  private markSandboxDirty(): void {
    if (this.mode !== 'sandbox' || !this.sandboxGrid || !this.activeScene) return;
    this.sandboxDirty = true;
    if (this.draftSaveTimer !== null) window.clearTimeout(this.draftSaveTimer);
    this.draftSaveTimer = window.setTimeout(() => {
      this.flushSandboxDraftSave();
    }, 900);
  }

  private flushSandboxDraftSave(): void {
    if (this.draftSaveTimer !== null) {
      window.clearTimeout(this.draftSaveTimer);
      this.draftSaveTimer = null;
    }
    if (this.mode !== 'sandbox' || !this.sandboxDirty) return;
    const snap = this.buildCurrentSandboxSlot(
      `自动暂存 (${this.sandboxGrid?.sizeX ?? 100}×${this.sandboxGrid?.sizeZ ?? 100})`,
      false,
    );
    if (!snap) return;
    this.saveData = this.storage.saveSandboxDraft(snap);
    this.sandboxDirty = false;
  }

  private downloadWorldFile(slot: SandboxSlot): void {
    const json = serializeWorldExport(slot);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeName = slot.name.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 32) || 'Cyan的方块世界';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  private loadSandboxFromSlot(slot: SandboxSlot, toastMsg?: string): void {
    this.cleanupActiveViews();
    this.mode = 'sandbox';
    this.biome = slot.biome;
    const loadX = slot.sizeX ?? SANDBOX_WORLD_SIZE;
    const loadZ = slot.sizeZ ?? SANDBOX_WORLD_SIZE;
    const loadY = slot.maxY ?? SANDBOX_MAX_Y;
    this.sandboxBaseStyle = slot.baseStyle ?? 'biome';
    this.sandboxKirbyShiftX = slot.kirbyShiftX ?? 0;
    this.sandboxKirbyShiftZ = slot.kirbyShiftZ ?? 0;
    this.sandboxGroundPatches = slot.groundPatches ? [...slot.groundPatches] : [];
    this.sandboxDirty = false;

    this.sandboxGrid = createCustomSandboxGrid(slot.biome, loadX, loadZ, loadY);
    for (const e of this.sandboxGrid.entries()) {
      if (!e.fixed) this.sandboxGrid.clearInitial(e.x, e.y, e.z);
    }
    if (this.sandboxBaseStyle === 'kirby_continent') {
      applyKirbyContinentBaseplate(this.sandboxGrid, this.sandboxKirbyShiftX, this.sandboxKirbyShiftZ);
    }
    applyGroundPatches(this.sandboxGrid, this.sandboxGroundPatches);
    this.sandboxGrid.applySerializedVoxels(slot.voxels);
    this.mountGameScene(this.sandboxGrid, slot.timeOfDay);
    if (this.activeScene) {
      const mc = this.activeScene.getMobController();
      for (const m of slot.mobs) {
        const def = MOB_MAP[m.mobId];
        mc.addMob(m.mobId, m.x, def.flying ? Math.max(2, m.y) : m.y - 0.5, m.z, m.id, false, m.heldItem);
      }
    }
    this.sound.play('xp_ding');
    this.showToast(toastMsg ?? `📂 已读取「${slot.name}」！`);
    this.refreshHud();
  }

  private getEffectiveUnlockedMobs(): MobId[] {
    return this.storage.getEffectiveUnlockedMobs(
      this.saveData,
      MOB_ROSTER.map((m) => m.id),
    );
  }

  private cleanupActiveViews(): void {
    this.flushSandboxDraftSave();
    this.sessionGuard.invalidate();
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (this.activeScene) {
      this.activeScene.dispose();
      this.activeScene = null;
    }
    if (this.activeDex) {
      this.activeDex.dispose();
      this.activeDex = null;
    }
    this.hudRoot = null;
    this.toastEl = null;
    this.runner = null;
    this.verifying = false;
  }

  private showToast(msg: string, durationMs = 2600): void {
    if (!this.toastEl) {
      this.toastEl = document.createElement('div');
      this.toastEl.className = 'toast-banner';
      this.root.appendChild(this.toastEl);
    }
    this.toastEl.textContent = msg;
    this.toastEl.style.display = 'block';
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      if (this.toastEl) this.toastEl.style.display = 'none';
    }, durationMs);
  }

  showHome(): void {
    this.cleanupActiveViews();
    this.saveData = this.storage.load();
    renderHomeScreen(this.root, this.saveData, this.getEffectiveUnlockedMobs().length, {
      onOpenLevels: () => {
        this.sound.play('ui_click');
        this.showLevelSelect();
      },
      onOpenSandbox: () => {
        this.sound.play('ui_click');
        this.startSandbox('grass');
      },
      onResumeDraft: () => {
        if (!this.saveData.sandboxDraft) return;
        this.sound.play('victory');
        this.loadSandboxFromSlot(this.saveData.sandboxDraft, '🔄 已恢复上次自动暂存的作品，继续搭建吧！');
      },
      onOpenKirbyShowcase: () => {
        this.sound.play('victory');
        this.startSandboxWithTemplate('kirby_dreamland');
      },
      onOpenEncyclopedia: () => {
        this.sound.play('ui_click');
        this.showEncyclopedia('creeper');
      },
      onToggleSound: (enabled) => {
        this.saveData = this.storage.setSoundEnabled(enabled);
        this.sound.setEnabled(enabled);
        this.showHome();
      },
      onToggleParentUnlock: (enabled) => {
        this.saveData = this.storage.setParentUnlockAll(enabled);
        this.sound.play('xp_ding');
        this.showHome();
      },
    });
  }

  showLevelSelect(): void {
    this.cleanupActiveViews();
    this.saveData = this.storage.load();
    renderLevelSelect(this.root, this.saveData, this.storage, {
      onBack: () => {
        this.sound.play('ui_click');
        this.showHome();
      },
      onSelectLevel: (levelId) => {
        this.sound.play('ui_click');
        this.startLevel(levelId);
      },
    });
  }

  showEncyclopedia(initialMob: MobId = 'creeper'): void {
    this.cleanupActiveViews();
    this.activeDex = new EncyclopediaView(
      this.root,
      this.getEffectiveUnlockedMobs(),
      this.sound,
      () => {
        this.sound.play('ui_click');
        this.showHome();
      },
      initialMob,
    );
  }

  private getCurrentGrid(): VoxelGrid {
    if (this.mode === 'puzzle' && this.runner) return this.runner.grid;
    return this.sandboxGrid!;
  }

  private mountGameScene(grid: VoxelGrid, initialTime: TimeOfDay): void {
    this.root.innerHTML = `
      <div class="game-shell">
        <div class="canvas-host" id="canvas-host"></div>
        <div id="hud-overlay"></div>
      </div>
    `;
    const canvasHost = this.root.querySelector('#canvas-host') as HTMLElement;
    this.hudRoot = this.root.querySelector('#hud-overlay') as HTMLElement;

    this.timeOfDay = initialTime;
    this.toolMode = 'place';
    this.sliceOpen = false;
    this.sliceY = grid.maxY;
    this.goalCollapsed = false;

    const scene = new SceneManager({
      onTapPlace: (target) => {
        if (this.verifying) return;
        const g = this.getCurrentGrid();
        const activeSlice = this.sliceOpen && this.sliceY < g.maxY ? this.sliceY : null;
        if (g.place(target.x, target.y, target.z, this.selectedBlock, activeSlice)) {
          const def = BLOCK_MAP[this.selectedBlock];
          this.sound.play(soundForBlockPlace(def.soundGroup));
          scene.syncGrid(g);
          this.markSandboxDirty();
          this.refreshHud();
        } else if (this.selectedBlock === 'oak_door') {
          this.showToast('🚪 橡木门需要上下 2 格空位才能放哦！', 2000);
        }
      },
      onTapBreak: (cell) => {
        if (this.verifying) return;
        const g = this.getCurrentGrid();
        const existing = g.get(cell.x, cell.y, cell.z);
        if (!existing) return;
        if (g.remove(cell.x, cell.y, cell.z)) {
          this.sound.play('break');
          scene.spawnBreakParticles(cell.x, cell.y, cell.z, BLOCK_MAP[existing.blockId].primaryColor);
          scene.syncGrid(g);
          this.markSandboxDirty();
          this.refreshHud();
        } else if (existing.fixed) {
          this.showToast('这块底板/预设墙是固定保护的哦！', 1400);
        }
      },
      onTapDoor: (cell) => {
        if (this.verifying) return;
        const g = this.getCurrentGrid();
        if (g.toggleDoor(cell.x, cell.y, cell.z)) {
          this.sound.play('door');
          scene.syncGrid(g);
          this.markSandboxDirty();
        }
      },
      onTapPlaceMob: (cell) => {
        if (this.verifying) return;
        const ctrl = scene.getMobController();
        if (ctrl.count() >= MAX_SANDBOX_MOBS) {
          this.showToast(`院子里已经有 ${MAX_SANDBOX_MOBS} 位伙伴啦，点伙伴可以互动！`);
          return;
        }
        const def = MOB_MAP[this.selectedMob];
        const yPos = def.flying ? Math.max(2.0, cell.y + 0.5) : cell.y - 0.5;
        // Keep puzzle-placed mobs (like Level 6 guard cats) strictly on their chosen post
        const stayFixed = this.mode === 'puzzle';
        ctrl.addMob(this.selectedMob, cell.x, yPos, cell.z, undefined, stayFixed);
        this.sound.play(`mob_${def.soundType}`);
        this.showToast(`欢迎 ${def.nameZh} 住进院子！`, 1500);
        this.markSandboxDirty();
        this.refreshHud();
      },
      onTapExistingMob: (actorId, mobId) => {
        if (this.verifying) return;
        const ctrl = scene.getMobController();
        const def = MOB_MAP[mobId];
        if (this.toolMode === 'equip') {
          ctrl.equipMob(actorId, this.selectedWeapon);
          this.markSandboxDirty();
          if (this.selectedWeapon) {
            const item = ITEM_GUIDE_MAP[this.selectedWeapon];
            this.sound.play(item.soundKind);
            this.showToast(`⚔️ ${def.nameZh}拿上了「${item.nameZh}」！`, 2000);
          } else {
            this.sound.play('ui_click');
            this.showToast(`✋ ${def.nameZh}收起了手中的物品`, 1800);
          }
          return;
        }
        if (this.toolMode === 'break') {
          // Allow removing placed non-starter mobs in break mode
          const isLevelInitial =
            this.mode === 'puzzle' && this.runner?.level.initialMobs.some((m) => m.id === actorId);
          if (!isLevelInitial) {
            ctrl.removeMob(actorId);
            this.sound.play('ui_click');
            this.markSandboxDirty();
            this.refreshHud();
            return;
          }
        }
        const poked = ctrl.pokeMob(actorId);
        this.sound.play(`mob_${def.soundType}`);
        if (
          poked?.heldItem === 'enchanted_apple' ||
          poked?.heldItem === 'totem' ||
          poked?.heldItem === 'warp_star'
        ) {
          scene.spawnFireworks();
          this.sound.play('firework');
          this.showToast(`✨ ${def.nameZh}挥动了「${ITEM_GUIDE_MAP[poked.heldItem].nameZh}」，漫天星光！`, 2400);
        } else if (poked?.heldItem) {
          this.showToast(`⚔️ ${def.nameZh}挥舞着「${ITEM_GUIDE_MAP[poked.heldItem].nameZh}」：${def.pokeTextZh}`, 2400);
        } else {
          this.showToast(def.pokeTextZh, 2200);
        }
      },
    });

    scene.mount(canvasHost);
    scene.setTimeOfDay(initialTime);
    scene.syncGrid(grid);
    scene.resetCamera(grid.sizeX, grid.sizeZ);
    this.activeScene = scene;
  }

  startLevel(levelId: LevelId): void {
    this.cleanupActiveViews();
    const level = getLevelById(levelId);
    this.mode = 'puzzle';
    this.biome = level.biome;
    this.runner = new LevelRunner(level);
    this.selectedBlock = level.allowedBlocks[0] ?? 'oak_planks';
    this.selectedMob = level.allowMobPlacement?.[0] ?? 'cat';

    this.mountGameScene(this.runner.grid, level.initialTime);
    if (!this.activeScene) return;

    this.activeScene.setTorchPreviewOverlay(Boolean(level.torchPreviewOverlay));
    this.activeScene.setPortalOrigin(level.portalOrigin ?? null);
    this.activeScene.setGhostBlocks(level.ghostBlueprint, false);

    // Populate initial host/guest mobs (including iconic starting weapons!)
    const ctrl = this.activeScene.getMobController();
    for (const m of level.initialMobs) {
      const def = MOB_MAP[m.mobId];
      const yPos = def.flying ? Math.max(2.0, m.y) : m.y - 0.5;
      ctrl.addMob(m.mobId, m.x, yPos, m.z, m.id, level.id === 1 || level.id === 5, m.heldItem);
    }

    this.refreshHud();
  }

  startSandbox(biome: BiomeId, sizeX = SANDBOX_WORLD_SIZE, sizeZ = SANDBOX_WORLD_SIZE, maxY = SANDBOX_MAX_Y): void {
    this.cleanupActiveViews();
    this.mode = 'sandbox';
    this.biome = biome;
    this.sandboxBaseStyle = 'biome';
    this.sandboxKirbyShiftX = 0;
    this.sandboxKirbyShiftZ = 0;
    this.sandboxGroundPatches = [];
    this.sandboxGrid = createCustomSandboxGrid(biome, sizeX, sizeZ, maxY);
    this.selectedCategory = 'basic';
    this.selectedBlock = 'oak_planks';
    this.selectedMob = 'kirby';
    this.selectedMobFaction = 'kirby';
    this.selectedWeapon = 'warp_star';

    this.mountGameScene(this.sandboxGrid, 'day');
    if (!this.activeScene) return;

    const cx = Math.floor(this.sandboxGrid.sizeX / 2);
    const cz = Math.floor(this.sandboxGrid.sizeZ / 2);
    const ctrl = this.activeScene.getMobController();
    ctrl.addMob('steve', Math.max(1, cx - 2), 0.5, Math.min(this.sandboxGrid.sizeZ - 2, cz + 2), undefined, false, 'diamond_sword');
    ctrl.addMob('kirby', cx, 0.5, Math.min(this.sandboxGrid.sizeZ - 2, cz + 2), undefined, false, 'warp_star');
    ctrl.addMob('cat', Math.min(this.sandboxGrid.sizeX - 2, cx + 2), 0.5, Math.min(this.sandboxGrid.sizeZ - 2, cz + 2));
    this.refreshHud();
  }

  startSandboxWithTemplate(templateId: HouseTemplateId): void {
    const tpl = HOUSE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    this.cleanupActiveViews();
    this.mode = 'sandbox';
    this.biome = tpl.biome;
    this.sandboxBaseStyle = templateId === 'kirby_dreamland' ? 'kirby_continent' : 'biome';
    this.sandboxKirbyShiftX = 0;
    this.sandboxKirbyShiftZ = 0;
    this.sandboxGroundPatches = [];
    this.sandboxGrid = createSandboxBiomeGrid(tpl.biome, SANDBOX_WORLD_SIZE, SANDBOX_MAX_Y);
    applyHouseTemplate(this.sandboxGrid, templateId);
    this.selectedCategory = 'home';
    this.selectedBlock = 'cake';
    this.selectedMob = 'kirby';
    this.selectedMobFaction = 'kirby';
    this.selectedWeapon = 'warp_star';

    this.mountGameScene(this.sandboxGrid, 'day');
    if (!this.activeScene) return;

    const ctrl = this.activeScene.getMobController();
    for (const m of getTemplateCompanions(templateId)) {
      const def = MOB_MAP[m.mobId];
      const yPos = def.flying ? Math.max(2.2, m.y) : m.y - 0.5;
      ctrl.addMob(m.mobId, m.x, yPos, m.z, m.id, false, m.heldItem);
    }
    this.activeScene.spawnFireworks();
    this.showToast(`${tpl.icon} 欢迎来到「${tpl.nameZh}」！点「🏠 屋顶透视」可看屋里的大蛋糕和家具哦！`, 3400);
    this.refreshHud();
  }

  private async handleVerifyLevel(): Promise<void> {
    if (this.verifying || !this.runner || !this.activeScene) return;
    this.verifying = true;
    const token = this.sessionGuard.current();

    const mobs = this.activeScene.getMobController().toPlacedMobs();
    const outcome = this.runner.verify(mobs, this.saveData.unlockedMobs);

    if (this.runner.level.hasNightTest && this.runner.level.testMobs) {
      this.showToast('🌙 天黑啦！快看看房子能不能挡住调皮怪物……', 1600);
      await this.activeScene.playNightTestAnimation(this.runner.level.testMobs, outcome.passed);
    }

    if (!this.sessionGuard.isCurrent(token) || !this.runner || !this.activeScene) {
      return;
    }

    this.verifying = false;

    if (outcome.passed) {
      this.saveData = this.storage.markLevelComplete(this.runner.level.id, this.runner.level.unlocks);
      this.sound.play('victory');
      this.sound.play('firework');
      this.activeScene.spawnFireworks();
      this.refreshHud();

      const currentLevel = this.runner.level;
      showVictoryModal(this.root, currentLevel, outcome.newlyUnlocked, {
        onNextLevel: () => {
          const nextId = Math.min(12, currentLevel.id + 1) as LevelId;
          this.startLevel(nextId);
        },
        onOpenDex: (mobId) => {
          this.showEncyclopedia(mobId);
        },
        onClose: () => {},
      });
    } else {
      this.sound.play('gentle_fail');
      this.showToast(outcome.feedbackZh, 3600);
      this.refreshHud();
    }
  }

  private refreshHud(): void {
    if (!this.hudRoot || !this.activeScene) return;
    const grid = this.getCurrentGrid();
    const ctrl = this.activeScene.getMobController();
    const objectives =
      this.mode === 'puzzle' && this.runner ? this.runner.evaluateLive(ctrl.toPlacedMobs()) : undefined;

    renderGameHud(
      this.hudRoot,
      {
        mode: this.mode,
        level: this.runner?.level,
        objectives,
        biome: this.biome,
        timeOfDay: this.timeOfDay,
        soundEnabled: this.saveData.soundEnabled,
        canUndo: grid.canUndo(),
        canRedo: grid.canRedo(),
        toolMode: this.toolMode,
        selectedBlock: this.selectedBlock,
        selectedCategory: this.selectedCategory,
        selectedMob: this.selectedMob,
        selectedMobFaction: this.selectedMobFaction,
        selectedWeapon: this.selectedWeapon,
        // All 36 characters are immediately available in Sandbox!
        unlockedMobs:
          this.mode === 'sandbox' ? MOB_ROSTER.map((m) => m.id) : this.getEffectiveUnlockedMobs(),
        placedMobCount: ctrl.count(),
        maxMobs: MAX_SANDBOX_MOBS,
        ghostVisible: this.runner?.ghostVisible ?? false,
        sliceOpen: this.sliceOpen,
        sliceY: this.sliceY,
        maxSliceY: grid.maxY,
        goalCollapsed: this.goalCollapsed,
        worldSizeX: grid.sizeX,
        worldSizeZ: grid.sizeZ,
        worldMaxY: grid.maxY,
      },
      {
        onHome: () => {
          this.sound.play('ui_click');
          this.showHome();
        },
        onUndo: () => {
          if (grid.undo()) {
            this.sound.play('ui_click');
            this.activeScene?.syncGrid(grid);
            this.markSandboxDirty();
            this.refreshHud();
          }
        },
        onRedo: () => {
          if (grid.redo()) {
            this.sound.play('ui_click');
            this.activeScene?.syncGrid(grid);
            this.markSandboxDirty();
            this.refreshHud();
          }
        },
        onCycleTime: () => {
          const order: TimeOfDay[] = ['day', 'dusk', 'night'];
          this.timeOfDay = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
          this.sound.play('ui_click');
          this.activeScene?.setTimeOfDay(this.timeOfDay);
          this.markSandboxDirty();
          this.refreshHud();
        },
        onToggleSound: () => {
          this.saveData = this.storage.setSoundEnabled(!this.saveData.soundEnabled);
          this.sound.setEnabled(this.saveData.soundEnabled);
          this.refreshHud();
        },
        onToggleGhost: () => {
          if (!this.runner || !this.activeScene) return;
          this.runner.ghostVisible = !this.runner.ghostVisible;
          this.sound.play('ui_click');
          this.activeScene.setGhostBlocks(this.runner.level.ghostBlueprint, this.runner.ghostVisible);
          if (this.runner.ghostVisible) {
            this.showToast(`💡 ${this.runner.level.hintZh}`, 3400);
          }
          this.refreshHud();
        },
        onResetLevel: () => {
          if (!this.runner) return;
          this.sound.play('ui_click');
          this.startLevel(this.runner.level.id);
        },
        onVerifyLevel: () => {
          void this.handleVerifyLevel();
        },
        onSetToolMode: (m) => {
          this.toolMode = m;
          this.sound.play('ui_click');
          this.activeScene?.setToolMode(m);
          if (m === 'equip') {
            this.showToast('⚔️ 先在下方选武器，再点击院子里的人物就能给它装备！', 2600);
          }
          this.refreshHud();
        },
        onSelectBlock: (blockId) => {
          this.selectedBlock = blockId;
          this.toolMode = 'place';
          this.sound.play('ui_click');
          this.activeScene?.setToolMode('place');
          this.refreshHud();
        },
        onSelectCategory: (cat) => {
          this.selectedCategory = cat;
          this.sound.play('ui_click');
          this.refreshHud();
        },
        onSelectMob: (mobId) => {
          this.selectedMob = mobId;
          this.toolMode = 'mob';
          this.sound.play('ui_click');
          this.activeScene?.setToolMode('mob');
          this.refreshHud();
        },
        onSelectMobFaction: (faction) => {
          this.selectedMobFaction = faction;
          this.sound.play('ui_click');
          this.refreshHud();
        },
        onSelectWeapon: (itemId) => {
          this.selectedWeapon = itemId;
          this.toolMode = 'equip';
          this.sound.play('ui_click');
          this.activeScene?.setToolMode('equip');
          this.refreshHud();
        },
        onToggleSlice: () => {
          this.sliceOpen = !this.sliceOpen;
          if (!this.sliceOpen) {
            this.sliceY = grid.maxY;
            this.activeScene?.setSliceY(null);
          } else {
            this.sliceY = Math.min(3, grid.maxY);
            this.activeScene?.setSliceY(this.sliceY);
            this.showToast('🏠 屋顶透视已开启！拖动滑块看室内并摆放家具', 2200);
          }
          this.sound.play('ui_click');
          this.refreshHud();
        },
        onChangeSliceY: (y) => {
          this.sliceY = y;
          this.activeScene?.setSliceY(y >= grid.maxY ? null : y);
          // Update only the label text without rebuilding HUD so iPad slider drag stays uninterrupted!
          const labelEl = this.hudRoot?.querySelector('#slice-label');
          if (labelEl) {
            labelEl.textContent = formatSliceLabel(y, grid.maxY);
          }
        },
        onResetCamera: () => {
          this.sound.play('ui_click');
          this.activeScene?.resetCamera(grid.sizeX, grid.sizeZ);
        },
        onToggleGoalCollapsed: () => {
          this.goalCollapsed = !this.goalCollapsed;
          this.refreshHud();
        },
        onCycleBiome: () => {
          if (!this.sandboxGrid || !this.activeScene) return;
          const idx = BIOMES.findIndex((b) => b.id === this.biome);
          const next = BIOMES[(idx + 1) % BIOMES.length];
          this.biome = next.id;
          this.sandboxBaseStyle = 'biome';
          this.sandboxGroundPatches = [];
          // Swap only y=0 baseplate in-place so player's house & mobs are never wiped!
          swapSandboxBiomeBaseplate(this.sandboxGrid, next.id);
          this.activeScene.syncGrid(this.sandboxGrid);
          this.sound.play('ui_click');
          this.markSandboxDirty();
          this.showToast(`${next.icon} 已换上「${next.nameZh}」底板（你的房子完好保留！）`, 2000);
          this.refreshHud();
        },
        onOpenWorldSize: () => {
          if (!this.sandboxGrid || !this.activeScene) return;
          this.sound.play('ui_click');
          showWorldSizeModal(
            this.root,
            {
              sizeX: this.sandboxGrid.sizeX,
              sizeZ: this.sandboxGrid.sizeZ,
              maxY: this.sandboxGrid.maxY,
            },
            {
              onExpand: (opts) => {
                if (!this.sandboxGrid || !this.activeScene) return;
                const res = expandWorldGround(this.sandboxGrid, opts);
                if (res.addedTiles <= 0) {
                  this.showToast('🌍 地面已经达到最大 200×200 啦！', 2200);
                  return;
                }
                this.sandboxGrid = res.grid;
                this.sandboxKirbyShiftX += res.shiftX;
                this.sandboxKirbyShiftZ += res.shiftZ;
                this.sandboxGroundPatches = [
                  ...shiftGroundPatches(this.sandboxGroundPatches, res.shiftX, res.shiftZ, res.grid.sizeX, res.grid.sizeZ),
                  ...res.newGroundPatches,
                ];
                this.activeScene.getMobController().shiftAllMobs(res.shiftX, res.shiftZ, res.grid);
                this.activeScene.syncGrid(res.grid);
                this.activeScene.shiftCameraTarget(res.shiftX, res.shiftZ);
                this.sound.play('victory');
                this.markSandboxDirty();
                this.showToast(
                  `🌱 地面已扩容到 ${res.grid.sizeX}×${res.grid.sizeZ}（新增 ${res.addedTiles.toLocaleString()} 格地皮，房子与伙伴完好保留！）`,
                  3000,
                );
                this.refreshHud();
              },
              onResizeKeep: (opts) => {
                if (!this.sandboxGrid || !this.activeScene) return;
                const res = resizeWorldGrid(this.sandboxGrid, opts);
                this.sandboxGrid = res.grid;
                this.sandboxKirbyShiftX += res.shiftX;
                this.sandboxKirbyShiftZ += res.shiftZ;
                this.sandboxGroundPatches = [
                  ...shiftGroundPatches(this.sandboxGroundPatches, res.shiftX, res.shiftZ, res.grid.sizeX, res.grid.sizeZ),
                  ...res.newGroundPatches,
                ];
                if (!this.sliceOpen || this.sliceY > res.grid.maxY) {
                  this.sliceY = res.grid.maxY;
                  if (!this.sliceOpen) this.activeScene.setSliceY(null);
                }
                this.activeScene.getMobController().shiftAllMobs(res.shiftX, res.shiftZ, res.grid);
                this.activeScene.syncGrid(res.grid);
                this.activeScene.shiftCameraTarget(res.shiftX, res.shiftZ);
                this.sound.play('victory');
                this.markSandboxDirty();
                this.showToast(
                  `📐 世界已调整为 ${res.grid.sizeX}×${res.grid.sizeZ}（限高 ${res.grid.maxY} 层），房子与伙伴已保留！`,
                  2800,
                );
                this.refreshHud();
              },
              onCreateFresh: (opts) => {
                this.sound.play('victory');
                this.startSandbox(this.biome, opts.sizeX, opts.sizeZ, opts.maxY);
                this.markSandboxDirty();
                this.showToast(
                  `✨ 已创建全新的 ${opts.sizeX}×${opts.sizeZ}（限高 ${opts.maxY} 层）空白世界！`,
                  2600,
                );
              },
            },
          );
        },
        onOpenTemplates: () => {
          this.sound.play('ui_click');
          showTemplateModal(this.root, (tplId) => {
            this.sound.play('victory');
            this.startSandboxWithTemplate(tplId);
          });
        },
        onOpenLandmarks: () => {
          this.sound.play('ui_click');
          const landmarks = getDynamicLandmarks(
            grid,
            this.sandboxBaseStyle === 'kirby_continent',
            this.sandboxKirbyShiftX,
            this.sandboxKirbyShiftZ,
          );
          showLandmarkModal(this.root, landmarks, `${grid.sizeX}×${grid.sizeZ}`, (lm) => {
            this.sound.play('mob_enderman');
            this.activeScene?.focusCameraAt(lm.x, lm.z, lm.radius);
            this.showToast(`${lm.icon} 已飞到「${lm.nameZh}」！`, 2000);
          });
        },
        onOpenSaveModal: () => {
          this.flushSandboxDraftSave();
          this.sound.play('ui_click');
          showSandboxSaveModal(this.root, this.saveData.sandboxSlots, this.saveData.sandboxDraft, {
            onSaveSlot: (slotIdx) => {
              const snap = this.buildCurrentSandboxSlot(
                `Cyan的方块小屋 ${slotIdx + 1} (${this.sandboxGrid?.sizeX ?? 100}×${this.sandboxGrid?.sizeZ ?? 100})`,
                true,
              );
              if (!snap) return;
              this.saveData = this.storage.saveSandboxSlot(slotIdx, snap);
              this.sound.play('xp_ding');
              if (this.storage.lastWritePersisted()) {
                this.showToast(`💾 已保存到槽位 ${slotIdx + 1}！`);
              } else {
                this.showToast('⚠️ 浏览器存储空间不足或无痕模式，本次仅临时保存！', 3200);
              }
            },
            onLoadSlot: (slotIdx) => {
              const slot = this.saveData.sandboxSlots[slotIdx];
              if (!slot) return;
              this.loadSandboxFromSlot(slot);
            },
            onDeleteSlot: (slotIdx) => {
              this.saveData = this.storage.deleteSandboxSlot(slotIdx);
              this.sound.play('ui_click');
              this.showToast(`🗑️ 已清空槽位 ${slotIdx + 1}`);
            },
            onExportSlot: (slotIdx) => {
              const slot = this.saveData.sandboxSlots[slotIdx];
              if (!slot) return;
              this.downloadWorldFile(slot);
              this.sound.play('xp_ding');
              this.showToast(`📤 已导出「${slot.name}」备份文件！`, 2600);
            },
            onExportCurrent: () => {
              const snap = this.buildCurrentSandboxSlot(
                `Cyan的方块世界_${this.sandboxGrid?.sizeX ?? 100}x${this.sandboxGrid?.sizeZ ?? 100}`,
                true,
              );
              if (!snap) return;
              this.downloadWorldFile(snap);
              this.sound.play('xp_ding');
              this.showToast('📤 已导出当前世界 .json 文件！可存到 iCloud 或发给家人！', 3000);
            },
            onImportJson: (rawText) => {
              const parsed = parseWorldImport(rawText);
              if (!parsed) {
                this.sound.play('gentle_fail');
                this.showToast('⚠️ 这个文件不是有效的方块小镇存档哦！', 3000);
                return;
              }
              this.saveData = this.storage.saveSandboxDraft(parsed);
              this.loadSandboxFromSlot(parsed, `📥 成功导入「${parsed.name}」！点「💾 存档」可长期保存`);
            },
            onLoadDraft: () => {
              if (!this.saveData.sandboxDraft) return;
              this.loadSandboxFromSlot(this.saveData.sandboxDraft, '🔄 已恢复上次自动暂存的作品！');
            },
          });
        },
        onTakePhoto: () => {
          if (!this.activeScene) return;
          this.sound.play('xp_ding');
          const url = this.activeScene.capturePhotoDataUrl();
          if (url) showPhotoModal(this.root, url);
        },
      },
    );
  }
}
