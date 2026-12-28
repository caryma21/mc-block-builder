import { BLOCK_CATEGORIES, BLOCK_MAP, getBlocksByCategory } from '../core/blocks';
import type {
  BiomeId,
  BlockCategory,
  BlockId,
  MobFaction,
  MobId,
  ObjectiveResult,
  SandboxSlot,
  TimeOfDay,
  ToolMode,
} from '../core/types';
import { getMobPortraitDataUrl } from '../characters/mobTextures';
import type { KirbyAbilityDef } from '../characters/kirbyCopySystem';
import { MOB_FACTIONS, MOB_MAP, getMobsByFaction } from '../characters/roster';
import { EQUIPPABLE_ITEMS, ITEM_GUIDE_MAP, type ItemId } from '../items/itemGuide';
import { getItemIconDataUrl } from '../items/itemTextures';
import type { LevelDef } from '../levels/levelData';
import { getBlockIconDataUrl } from '../render/blockTextures';
import { HOUSE_TEMPLATES, type HouseTemplateId } from '../render/houseTemplates';
import {
  BIOMES,
  GROUND_FILL_OPTIONS,
  MAX_WORLD_HEIGHT,
  MAX_WORLD_SIZE,
  MIN_WORLD_HEIGHT,
  MIN_WORLD_SIZE,
  type GroundExpandOptions,
  type WorldLandmark,
} from '../render/sceneHelpers';
import { escapeHtml, formatSliceLabel } from './uiUtils';

export interface GameHudState {
  mode: 'puzzle' | 'sandbox';
  level?: LevelDef;
  objectives?: ObjectiveResult[];
  biome: BiomeId;
  timeOfDay: TimeOfDay;
  soundEnabled: boolean;
  canUndo: boolean;
  canRedo: boolean;
  toolMode: ToolMode;
  selectedBlock: BlockId;
  selectedCategory: BlockCategory;
  selectedMob: MobId;
  selectedMobFaction: MobFaction;
  selectedWeapon: ItemId | null;
  unlockedMobs: MobId[];
  placedMobCount: number;
  maxMobs: number;
  ghostVisible: boolean;
  sliceOpen: boolean;
  sliceY: number;
  maxSliceY: number;
  goalCollapsed: boolean;
  worldSizeX?: number;
  worldSizeZ?: number;
  worldMaxY?: number;
  heroAbility?: KirbyAbilityDef | null;
  heroEatenMobName?: string | null;
}

export interface GameHudCallbacks {
  onHome: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCycleTime: () => void;
  onToggleSound: () => void;
  onToggleGhost: () => void;
  onResetLevel: () => void;
  onVerifyLevel: () => void;
  onSetToolMode: (mode: ToolMode) => void;
  onSelectBlock: (blockId: BlockId) => void;
  onSelectCategory: (cat: BlockCategory) => void;
  onSelectMob: (mobId: MobId) => void;
  onSelectMobFaction: (faction: MobFaction) => void;
  onSelectWeapon: (itemId: ItemId | null) => void;
  onToggleSlice: () => void;
  onChangeSliceY: (y: number) => void;
  onResetCamera: () => void;
  onToggleGoalCollapsed: () => void;
  onCycleBiome: () => void;
  onOpenWorldSize: () => void;
  onOpenTemplates: () => void;
  onOpenLandmarks: () => void;
  onOpenSaveModal: () => void;
  onTakePhoto: () => void;
  onHeroInhaleNearest: () => void;
  onHeroUseSkill: () => void;
  onHeroSpitOut: () => void;
  onFocusHero: () => void;
}

export function renderGameHud(
  overlayRoot: HTMLElement,
  state: GameHudState,
  cb: GameHudCallbacks,
): void {
  const timeLabel = state.timeOfDay === 'day' ? '☀️ 白天' : state.timeOfDay === 'dusk' ? '🌇 黄昏' : '🌙 夜晚';
  const mobAllowed =
    state.mode === 'sandbox' || Boolean(state.level?.allowMobPlacement && state.level.allowMobPlacement.length > 0);

  const biomeInfo = BIOMES.find((b) => b.id === state.biome) ?? BIOMES[0];

  // Goal card (puzzle mode only)
  let goalCardHtml = '';
  if (state.mode === 'puzzle' && state.level && state.objectives) {
    const doneCount = state.objectives.filter((o) => o.passed).length;
    const bp = state.level.blueprintPreview
      ? `<div class="blueprint-mini">
          <div><div>正面参考</div><pre>${state.level.blueprintPreview.front.join('\n')}</pre></div>
          <div><div>侧面参考</div><pre>${state.level.blueprintPreview.side.join('\n')}</pre></div>
        </div>`
      : '';

    goalCardHtml = `
      <div class="goal-card ${state.goalCollapsed ? 'collapsed' : ''}" id="hud-goal-card">
        <div class="goal-header" id="hud-goal-toggle">
          <div class="goal-host">
            <img class="pixel-art" src="${getMobPortraitDataUrl(state.level.hostMob)}" alt="${state.level.hostMob}" />
            <div>
              <strong>第 ${state.level.id} 关：${state.level.title}</strong>
              <div style="font-size:12px;color:#16a34a;font-weight:800;">目标进度 ${doneCount}/${state.objectives.length}</div>
            </div>
          </div>
          <span style="font-size:14px;font-weight:900;">${state.goalCollapsed ? '▼' : '▲'}</span>
        </div>
        <div class="goal-body">
          <p class="goal-intro">${state.level.introZh}</p>
          <ul class="goal-list">
            ${state.objectives
              .map((o) => `<li class="${o.passed ? 'done' : ''}">${o.passed ? '✅' : '⬜'} ${o.labelZh}</li>`)
              .join('')}
          </ul>
          ${bp}
        </div>
      </div>
    `;
  }

  // Bottom hotbar: equip picker, mob picker (all 36 by faction in sandbox!), or blocks
  let tabsHtml = '';
  let slotsHtml = '';

  if (state.toolMode === 'kirby' && state.mode === 'sandbox') {
    const ab = state.heroAbility ?? null;
    const portraitMob = ab ? ab.baseMobVisual : 'kirby';
    const title = ab ? `${ab.icon} ${ab.nameZh}` : '⭐ 主角：星之卡比（原版粉红形态）';
    const sub = ab
      ? `已吃掉「${state.heroEatenMobName ?? '伙伴'}」· ${ab.descZh}`
      : '点地面让卡比跑过去，点任意伙伴张大嘴巴吸进嘴里，吃什么就变成什么能力！';
    tabsHtml = `<div class="hotbar-tab active" style="background:linear-gradient(135deg,#ec4899,#f59e0b);color:#fff;">⭐ 卡比主角模式 · 点地面移动 / 点伙伴吸入变身！</div>`;
    slotsHtml = `
      <div class="kirby-dock">
        <div class="kirby-dock-info">
          <img class="pixel-art kirby-dock-avatar" src="${getMobPortraitDataUrl(portraitMob)}" alt="Kirby" />
          <div class="kirby-dock-text">
            <strong>${escapeHtml(title)}</strong>
            <span>${escapeHtml(sub)}</span>
          </div>
        </div>
        <div class="kirby-dock-actions">
          <button class="primary-btn kirby-btn-inhale" id="kirby-inhale-btn">🌪️ 吸附近伙伴</button>
          <button class="primary-btn kirby-btn-skill" id="kirby-skill-btn">✨ ${escapeHtml(ab ? ab.skillNameZh : '星光蹦跳')}</button>
          <button class="primary-btn amber" id="kirby-spit-btn" ${ab ? '' : 'disabled'} style="min-height:42px;padding:0 12px;font-size:13px;">💫 吐出还原</button>
          <button class="icon-pill-btn" id="kirby-focus-btn" style="min-height:42px;padding:0 12px;font-size:13px;">🎯 找卡比</button>
        </div>
      </div>
    `;
  } else if (state.toolMode === 'equip') {
    tabsHtml = `<div class="hotbar-tab active">⚔️ 先选武器/工具，再点击场内任意人物装备！</div>`;
    const unequipSlot = `
      <button class="slot-btn ${state.selectedWeapon === null ? 'active' : ''}" data-pick-weapon="__none__">
        <span style="font-size:26px;line-height:34px;">✋</span>
        <span>空手卸下</span>
      </button>
    `;
    const itemSlots = EQUIPPABLE_ITEMS.map((itemId) => {
      const def = ITEM_GUIDE_MAP[itemId];
      return `
        <button class="slot-btn ${state.selectedWeapon === itemId ? 'active' : ''}" data-pick-weapon="${itemId}">
          <img class="pixel-art" src="${getItemIconDataUrl(itemId)}" alt="${def.nameZh}" />
          <span>${def.nameZh}</span>
        </button>
      `;
    }).join('');
    slotsHtml = unequipSlot + itemSlots;
  } else if (state.toolMode === 'mob' && mobAllowed) {
    if (state.mode === 'sandbox') {
      tabsHtml =
        MOB_FACTIONS.map(
          (f) => `
          <button class="hotbar-tab ${state.selectedMobFaction === f.id ? 'active' : ''}" data-pick-mob-faction="${f.id}">
            ${f.icon} ${f.labelZh} (${getMobsByFaction(f.id).length})
          </button>
        `,
        ).join('') + `<span class="hotbar-tab" style="opacity:0.85;">场内 ${state.placedMobCount}/${state.maxMobs}</span>`;

      slotsHtml = getMobsByFaction(state.selectedMobFaction)
        .map(
          (mob) => `
          <button class="slot-btn ${state.selectedMob === mob.id ? 'active' : ''}" data-pick-mob="${mob.id}">
            <img class="pixel-art" src="${getMobPortraitDataUrl(mob.id)}" alt="${mob.nameZh}" />
            <span>${mob.nameZh}</span>
          </button>
        `,
        )
        .join('');
    } else {
      const mobChoices = state.level?.allowMobPlacement ?? state.unlockedMobs;
      tabsHtml = `<div class="hotbar-tab active">🐾 选择角色放进院子 (${state.placedMobCount}/${state.maxMobs})</div>`;
      slotsHtml = mobChoices
        .map((mobId) => {
          const mob = MOB_MAP[mobId];
          return `
            <button class="slot-btn ${state.selectedMob === mobId ? 'active' : ''}" data-pick-mob="${mobId}">
              <img class="pixel-art" src="${getMobPortraitDataUrl(mobId)}" alt="${mob.nameZh}" />
              <span>${mob.nameZh}</span>
            </button>
          `;
        })
        .join('');
    }
  } else if (state.mode === 'puzzle' && state.level) {
    tabsHtml = `<div class="hotbar-tab active">🧱 本关精选积木</div>`;
    slotsHtml = state.level.allowedBlocks
      .map((bid) => {
        const def = BLOCK_MAP[bid];
        return `
          <button class="slot-btn ${state.selectedBlock === bid ? 'active' : ''}" data-pick-block="${bid}">
            <img class="pixel-art" src="${getBlockIconDataUrl(bid)}" alt="${def.nameZh}" />
            <span>${def.nameZh}</span>
          </button>
        `;
      })
      .join('');
  } else {
    tabsHtml = BLOCK_CATEGORIES.map(
      (cat) => `
        <button class="hotbar-tab ${state.selectedCategory === cat.id ? 'active' : ''}" data-pick-cat="${cat.id}">
          ${cat.icon} ${cat.label}
        </button>
      `,
    ).join('');
    slotsHtml = getBlocksByCategory(state.selectedCategory)
      .map(
        (def) => `
          <button class="slot-btn ${state.selectedBlock === def.id ? 'active' : ''}" data-pick-block="${def.id}">
            <img class="pixel-art" src="${getBlockIconDataUrl(def.id)}" alt="${def.nameZh}" />
            <span>${def.nameZh}</span>
          </button>
        `,
      )
      .join('');
  }

  overlayRoot.innerHTML = `
    <div class="hud-top">
      <div class="hud-group">
        <button class="hud-btn" id="hud-home">🏠 首页</button>
        <button class="hud-btn" id="hud-undo" ${state.canUndo ? '' : 'disabled'}>↶ 撤回</button>
        <button class="hud-btn" id="hud-redo" ${state.canRedo ? '' : 'disabled'}>↷ 重做</button>
        <button class="hud-btn" id="hud-time">${timeLabel}</button>
      </div>
      <div class="hud-group">
        ${
          state.mode === 'puzzle'
            ? `
              <button class="hud-btn ${state.ghostVisible ? 'active' : ''}" id="hud-ghost">💡 提示</button>
              <button class="hud-btn" id="hud-reset">🔄 重来</button>
            `
            : `
              <button class="hud-btn" id="hud-biome">${biomeInfo.icon} ${biomeInfo.nameZh}</button>
              <button class="hud-btn" id="hud-world-size">📐 ${state.worldSizeX ?? 100}×${state.worldSizeZ ?? 100}</button>
              <button class="hud-btn" id="hud-templates">🏰 模板</button>
              <button class="hud-btn" id="hud-landmarks">🗺️ 传送</button>
              <button class="hud-btn" id="hud-save">💾 存档</button>
              <button class="hud-btn" id="hud-photo">📷 拍照</button>
            `
        }
        <button class="hud-btn" id="hud-sound">${state.soundEnabled ? '🔊' : '🔇'}</button>
      </div>
    </div>

    ${goalCardHtml}

    <div class="hud-right">
      ${
        state.mode === 'sandbox'
          ? `<button class="rail-btn kirby-hero ${state.toolMode === 'kirby' ? 'active' : ''}" id="rail-kirby">
              <span class="ico">⭐</span><span>玩卡比</span>
            </button>`
          : ''
      }
      <button class="rail-btn ${state.toolMode === 'place' ? 'active' : ''}" id="rail-place">
        <span class="ico">🧱</span><span>搭方块</span>
      </button>
      <button class="rail-btn danger ${state.toolMode === 'break' ? 'active' : ''}" id="rail-break">
        <span class="ico">⛏️</span><span>拆方块</span>
      </button>
      ${
        mobAllowed
          ? `<button class="rail-btn ${state.toolMode === 'mob' ? 'active' : ''}" id="rail-mob">
              <span class="ico">🐾</span><span>放角色</span>
            </button>`
          : ''
      }
      <button class="rail-btn ${state.toolMode === 'equip' ? 'active' : ''}" id="rail-equip">
        <span class="ico">⚔️</span><span>给武器</span>
      </button>
      <button class="rail-btn ${state.sliceOpen ? 'active' : ''}" id="rail-slice">
        <span class="ico">🏠</span><span>屋顶透视</span>
      </button>
      ${
        state.sliceOpen
          ? `<div class="slice-panel">
              <span id="slice-label">${formatSliceLabel(state.sliceY, state.maxSliceY)}</span>
              <input type="range" id="slice-range" min="1" max="${state.maxSliceY}" value="${state.sliceY}" />
            </div>`
          : ''
      }
      <button class="rail-btn" id="rail-reset-cam">
        <span class="ico">🎯</span><span>复位</span>
      </button>
      ${
        state.mode === 'puzzle' && state.level
          ? `<button class="rail-btn ${state.level.hasNightTest ? 'night-verify' : 'verify'}" id="rail-verify">
              <span class="ico">${state.level.hasNightTest ? '🌙' : '✅'}</span>
              <span>${state.level.hasNightTest ? '天黑测试' : '验收过关'}</span>
            </button>`
          : ''
      }
    </div>

    <div class="hud-bottom">
      <div class="hotbar-tabs">${tabsHtml}</div>
      <div class="hotbar-tray">${slotsHtml}</div>
    </div>
  `;

  overlayRoot.querySelector('#hud-home')?.addEventListener('click', cb.onHome);
  overlayRoot.querySelector('#hud-undo')?.addEventListener('click', cb.onUndo);
  overlayRoot.querySelector('#hud-redo')?.addEventListener('click', cb.onRedo);
  overlayRoot.querySelector('#hud-time')?.addEventListener('click', cb.onCycleTime);
  overlayRoot.querySelector('#hud-sound')?.addEventListener('click', cb.onToggleSound);
  overlayRoot.querySelector('#hud-ghost')?.addEventListener('click', cb.onToggleGhost);
  overlayRoot.querySelector('#hud-reset')?.addEventListener('click', cb.onResetLevel);
  overlayRoot.querySelector('#hud-biome')?.addEventListener('click', cb.onCycleBiome);
  overlayRoot.querySelector('#hud-world-size')?.addEventListener('click', cb.onOpenWorldSize);
  overlayRoot.querySelector('#hud-templates')?.addEventListener('click', cb.onOpenTemplates);
  overlayRoot.querySelector('#hud-landmarks')?.addEventListener('click', cb.onOpenLandmarks);
  overlayRoot.querySelector('#hud-save')?.addEventListener('click', cb.onOpenSaveModal);
  overlayRoot.querySelector('#hud-photo')?.addEventListener('click', cb.onTakePhoto);
  overlayRoot.querySelector('#hud-goal-toggle')?.addEventListener('click', cb.onToggleGoalCollapsed);

  overlayRoot.querySelector('#rail-kirby')?.addEventListener('click', () => cb.onSetToolMode('kirby'));
  overlayRoot.querySelector('#rail-place')?.addEventListener('click', () => cb.onSetToolMode('place'));
  overlayRoot.querySelector('#rail-break')?.addEventListener('click', () => cb.onSetToolMode('break'));
  overlayRoot.querySelector('#rail-mob')?.addEventListener('click', () => cb.onSetToolMode('mob'));
  overlayRoot.querySelector('#rail-equip')?.addEventListener('click', () => cb.onSetToolMode('equip'));
  overlayRoot.querySelector('#rail-slice')?.addEventListener('click', cb.onToggleSlice);
  overlayRoot.querySelector('#rail-reset-cam')?.addEventListener('click', cb.onResetCamera);
  overlayRoot.querySelector('#rail-verify')?.addEventListener('click', cb.onVerifyLevel);
  overlayRoot.querySelector('#kirby-inhale-btn')?.addEventListener('click', cb.onHeroInhaleNearest);
  overlayRoot.querySelector('#kirby-skill-btn')?.addEventListener('click', cb.onHeroUseSkill);
  overlayRoot.querySelector('#kirby-spit-btn')?.addEventListener('click', cb.onHeroSpitOut);
  overlayRoot.querySelector('#kirby-focus-btn')?.addEventListener('click', cb.onFocusHero);

  overlayRoot.querySelector('#slice-range')?.addEventListener('input', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    cb.onChangeSliceY(val);
  });

  overlayRoot.querySelectorAll<HTMLButtonElement>('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onSelectCategory(btn.dataset.pickCat as BlockCategory));
  });
  overlayRoot.querySelectorAll<HTMLButtonElement>('[data-pick-block]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onSelectBlock(btn.dataset.pickBlock as BlockId));
  });
  overlayRoot.querySelectorAll<HTMLButtonElement>('[data-pick-mob]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onSelectMob(btn.dataset.pickMob as MobId));
  });
  overlayRoot.querySelectorAll<HTMLButtonElement>('[data-pick-mob-faction]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onSelectMobFaction(btn.dataset.pickMobFaction as MobFaction));
  });
  overlayRoot.querySelectorAll<HTMLButtonElement>('[data-pick-weapon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.pickWeapon;
      cb.onSelectWeapon(val === '__none__' ? null : (val as ItemId));
    });
  });
}

export function showVictoryModal(
  root: HTMLElement,
  level: LevelDef,
  newlyUnlocked: MobId[],
  callbacks: { onNextLevel: () => void; onOpenDex: (mobId: MobId) => void; onClose: () => void },
): void {
  const unlockedChips = (newlyUnlocked.length > 0 ? newlyUnlocked : level.unlocks)
    .map((m) => {
      const def = MOB_MAP[m];
      return `
        <div class="unlock-chip">
          <img class="pixel-art" src="${getMobPortraitDataUrl(m)}" alt="${def.nameZh}" />
          <strong>${def.nameZh}</strong>
        </div>
      `;
    })
    .join('');

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:44px;line-height:1;">⭐⭐⭐</div>
      <h2>第 ${level.id} 关通关啦！</h2>
      <p style="margin:0;color:#475569;font-size:15px;">
        ${level.id === 12 ? '恭喜毕业！星空派对大成功，终极伙伴末影龙加入你的小镇！' : `「${level.title}」完美达成，新伙伴加入图鉴啦！`}
      </p>
      <div class="unlock-strip">${unlockedChips}</div>
      <div class="modal-actions" style="justify-content:center;">
        <button class="icon-pill-btn" id="vic-stay">留在这里欣赏</button>
        <button class="primary-btn purple" id="vic-dex">📖 去图鉴看看</button>
        ${level.id < 12 ? '<button class="primary-btn" id="vic-next">下一关 ➡️</button>' : ''}
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  backdrop.querySelector('#vic-stay')?.addEventListener('click', () => {
    backdrop.remove();
    callbacks.onClose();
  });
  backdrop.querySelector('#vic-dex')?.addEventListener('click', () => {
    backdrop.remove();
    callbacks.onOpenDex(level.unlocks[0] ?? 'creeper');
  });
  backdrop.querySelector('#vic-next')?.addEventListener('click', () => {
    backdrop.remove();
    callbacks.onNextLevel();
  });
}

export function showSandboxSaveModal(
  root: HTMLElement,
  slots: Array<SandboxSlot | null>,
  draft: SandboxSlot | null,
  callbacks: {
    onSaveSlot: (idx: number) => void;
    onLoadSlot: (idx: number) => void;
    onDeleteSlot: (idx: number) => void;
    onExportSlot: (idx: number) => void;
    onExportCurrent: () => void;
    onImportJson: (rawText: string) => void;
    onLoadDraft: () => void;
  },
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const renderCards = () => {
    const cardsHtml = slots
      .map((slot, idx) => {
        if (!slot) {
          return `
            <div class="save-slot-card">
              <div style="height:86px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-weight:700;">
                空位 ${idx + 1}
              </div>
              <button class="primary-btn" data-save="${idx}" style="min-height:40px;font-size:14px;">💾 存到这里</button>
            </div>
          `;
        }
        return `
          <div class="save-slot-card">
            ${slot.thumbnail ? `<img src="${slot.thumbnail}" alt="${escapeHtml(slot.name)}" />` : '<div style="height:86px;border-radius:10px;background:#e2e8f0;"></div>'}
            <strong style="font-size:13.5px;">${escapeHtml(slot.name)}</strong>
            <div style="font-size:11.5px;color:#64748b;">
              ${slot.sizeX ?? 100}×${slot.sizeZ ?? 100} · ${slot.voxels.length} 块积木 · ${slot.mobs.length} 位伙伴
            </div>
            <div style="display:flex;gap:5px;">
              <button class="primary-btn" data-load="${idx}" style="flex:1;min-height:36px;padding:0 6px;font-size:12.5px;">读取</button>
              <button class="primary-btn amber" data-save="${idx}" style="flex:1;min-height:36px;padding:0 6px;font-size:12.5px;">覆盖</button>
              <button class="icon-pill-btn" data-export="${idx}" title="导出此槽位文件" style="min-width:34px;min-height:36px;padding:0 6px;">📤</button>
              <button class="icon-pill-btn" data-del="${idx}" title="删除此槽位" style="min-width:34px;min-height:36px;padding:0 6px;">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');

    const draftBarHtml = draft
      ? `
        <div class="draft-restore-bar">
          <div style="font-size:12.5px;line-height:1.4;">
            <strong>🔄 自动暂存草稿可用</strong>（${draft.sizeX ?? 100}×${draft.sizeZ ?? 100} · ${draft.voxels.length} 块积木）
          </div>
          <button class="primary-btn blue" id="save-load-draft" style="min-height:34px;padding:0 12px;font-size:12.5px;">恢复草稿</button>
        </div>
      `
      : `
        <div class="world-size-badge">
          ✨ 搭建时会自动暂存进度，防止误关浏览器丢失！也可以用下方按钮导出文件发给家人或跨设备继续玩。
        </div>
      `;

    backdrop.innerHTML = `
      <div class="modal-card world-size-modal">
        <h2>💾 存档管理与跨设备备份</h2>
        ${draftBarHtml}
        <div class="save-tools-bar">
          <button class="primary-btn purple" id="save-export-current" style="flex:1;min-height:42px;font-size:13.5px;">📤 导出当前世界 (.json)</button>
          <button class="primary-btn blue" id="save-import-btn" style="flex:1;min-height:42px;font-size:13.5px;">📥 导入存档文件 (.json)</button>
          <input type="file" id="save-import-input" accept=".json,application/json" style="display:none;" />
        </div>
        <div class="slot-list">${cardsHtml}</div>
        <div class="modal-actions">
          <button class="icon-pill-btn" id="save-close">关闭</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#save-close')?.addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#save-load-draft')?.addEventListener('click', () => {
      callbacks.onLoadDraft();
      backdrop.remove();
    });
    backdrop.querySelector('#save-export-current')?.addEventListener('click', () => {
      callbacks.onExportCurrent();
    });

    const fileInput = backdrop.querySelector<HTMLInputElement>('#save-import-input');
    backdrop.querySelector('#save-import-btn')?.addEventListener('click', () => {
      fileInput?.click();
    });
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          callbacks.onImportJson(reader.result);
          backdrop.remove();
        }
      };
      reader.readAsText(file);
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((b) => {
      b.addEventListener('click', () => {
        callbacks.onSaveSlot(Number(b.dataset.save));
        backdrop.remove();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-load]').forEach((b) => {
      b.addEventListener('click', () => {
        callbacks.onLoadSlot(Number(b.dataset.load));
        backdrop.remove();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((b) => {
      b.addEventListener('click', () => {
        callbacks.onExportSlot(Number(b.dataset.export));
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((b) => {
      b.addEventListener('click', () => {
        callbacks.onDeleteSlot(Number(b.dataset.del));
        backdrop.remove();
      });
    });
  };

  renderCards();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  root.appendChild(backdrop);
}

export function showPhotoModal(root: HTMLElement, dataUrl: string): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <h2>📷 纪念照拍好啦！</h2>
      <img class="photo-preview" src="${dataUrl}" alt="我的方块小屋纪念照" />
      <div style="font-size:13px;color:#64748b;">在 iPad 上也可以长按图片直接存到相册哦！</div>
      <div class="modal-actions" style="justify-content:center;">
        <button class="icon-pill-btn" id="photo-close">继续搭建</button>
        <a class="primary-btn" id="photo-dl" href="${dataUrl}" download="我的方块小屋.png" style="display:inline-flex;align-items:center;text-decoration:none;">⬇️ 下载图片</a>
      </div>
    </div>
  `;
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  backdrop.querySelector('#photo-close')?.addEventListener('click', () => backdrop.remove());
  root.appendChild(backdrop);
}

export function showTemplateModal(
  root: HTMLElement,
  onSelectTemplate: (templateId: HouseTemplateId) => void,
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  const cards = HOUSE_TEMPLATES.map(
    (t) => `
      <button class="save-slot-card" data-tpl="${t.id}" style="text-align:left;cursor:pointer;background:#f8fafc;">
        <div style="font-size:32px;line-height:1;">${t.icon}</div>
        <strong style="font-size:16px;">${t.nameZh}</strong>
        <div style="font-size:13px;color:#475569;line-height:1.45;">${t.descZh}</div>
      </button>
    `,
  ).join('');

  backdrop.innerHTML = `
    <div class="modal-card">
      <h2>🏰 一键梦幻小屋模板</h2>
      <p style="margin:0;font-size:13px;color:#64748b;">
        选一个喜欢的毛坯小屋起步，生成后每一块积木都可以自由拆改、加盖二楼或摆新家具！
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">${cards}</div>
      <div class="modal-actions">
        <button class="icon-pill-btn" id="tpl-close">取消</button>
      </div>
    </div>
  `;
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  backdrop.querySelector('#tpl-close')?.addEventListener('click', () => backdrop.remove());
  backdrop.querySelectorAll<HTMLButtonElement>('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSelectTemplate(btn.dataset.tpl as HouseTemplateId);
      backdrop.remove();
    });
  });
  root.appendChild(backdrop);
}

export function showLandmarkModal(
  root: HTMLElement,
  landmarks: WorldLandmark[],
  worldSizeLabel: string,
  onSelectLandmark: (lm: WorldLandmark) => void,
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  const cards = landmarks
    .map(
      (lm) => `
      <button class="save-slot-card" data-lm="${lm.id}" style="text-align:left;cursor:pointer;background:#f8fafc;">
        <div style="font-size:26px;line-height:1;">${lm.icon}</div>
        <strong style="font-size:15px;">${lm.nameZh}</strong>
        <div style="font-size:12px;color:#64748b;">坐标 (${lm.x}, ${lm.z})</div>
      </button>
    `,
    )
    .join('');

  backdrop.innerHTML = `
    <div class="modal-card">
      <h2>🗺️ ${escapeHtml(worldSizeLabel)} 大世界快捷传送</h2>
      <p style="margin:0;font-size:13px;color:#64748b;">
        点击任意地标瞬间飞过去！也可以双指拖动平移或双指捏合缩小看全景。
      </p>
      <div class="slot-list">${cards}</div>
      <div class="modal-actions">
        <button class="icon-pill-btn" id="lm-close">关闭</button>
      </div>
    </div>
  `;
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  backdrop.querySelector('#lm-close')?.addEventListener('click', () => backdrop.remove());
  backdrop.querySelectorAll<HTMLButtonElement>('[data-lm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lm = landmarks.find((item) => item.id === btn.dataset.lm);
      if (lm) onSelectLandmark(lm);
      backdrop.remove();
    });
  });
  root.appendChild(backdrop);
}

export function showWorldSizeModal(
  root: HTMLElement,
  current: { sizeX: number; sizeZ: number; maxY: number },
  callbacks: {
    onExpand: (opts: GroundExpandOptions) => void;
    onResizeKeep: (opts: { sizeX: number; sizeZ: number; maxY: number; fillBlock: BlockId }) => void;
    onCreateFresh: (opts: { sizeX: number; sizeZ: number; maxY: number }) => void;
  },
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  let fillBlock: BlockId = 'grass';
  let expandStep = 20;
  let customX = current.sizeX;
  let customZ = current.sizeZ;
  let customY = current.maxY;

  const presets = [
    { label: '🏡 24×24 小院', x: 24, z: 24, y: 16 },
    { label: '🏘️ 50×50 小镇', x: 50, z: 50, y: 20 },
    { label: '🌍 100×100 大陆', x: 100, z: 100, y: 24 },
    { label: '🏰 150×150 王国', x: 150, z: 150, y: 30 },
    { label: '🌌 200×200 超大', x: 200, z: 200, y: 36 },
  ];

  const render = () => {
    const canExpandX = current.sizeX < MAX_WORLD_SIZE;
    const canExpandZ = current.sizeZ < MAX_WORLD_SIZE;
    const matChips = GROUND_FILL_OPTIONS.map(
      (opt) => `
        <button class="chip-btn ${fillBlock === opt.id ? 'active' : ''}" data-fill="${opt.id}">
          ${opt.icon} ${opt.nameZh}
        </button>
      `,
    ).join('');

    const stepChips = [10, 20, 40]
      .map(
        (s) => `
        <button class="chip-btn ${expandStep === s ? 'active' : ''}" data-step="${s}">+${s} 格</button>
      `,
      )
      .join('');

    const presetChips = presets
      .map(
        (p) => `
        <button class="chip-btn ${customX === p.x && customZ === p.z ? 'active' : ''}" data-preset-x="${p.x}" data-preset-z="${p.z}" data-preset-y="${p.y}">
          ${p.label}
        </button>
      `,
      )
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card world-size-modal">
        <h2>📐 世界大小 & 地面扩容</h2>
        <div class="world-size-badge">
          当前世界：<strong>${current.sizeX} × ${current.sizeZ}</strong>（${(current.sizeX * current.sizeZ).toLocaleString()} 格地面 · 限高 ${current.maxY} 层 · 最高可扩到 ${MAX_WORLD_SIZE}×${MAX_WORLD_SIZE}）
        </div>

        <div class="world-modal-section">
          <h3>🌱 一键扩容地面（保留所有房子与伙伴）</h3>
          <div class="world-sub-label">1. 选择新添加地皮的材质：</div>
          <div class="chip-row">${matChips}</div>
          <div class="world-sub-label">2. 选择每次扩地格数：</div>
          <div class="chip-row">${stepChips}</div>
          <div class="world-sub-label">3. 点击方向立即铺设新地面：</div>
          <div class="compass-grid">
            <div></div>
            <button class="primary-btn blue compass-btn" data-dir="north" ${canExpandZ ? '' : 'disabled'}>⬆️ 向北 +${expandStep}</button>
            <div></div>
            <button class="primary-btn blue compass-btn" data-dir="west" ${canExpandX ? '' : 'disabled'}>⬅️ 向西 +${expandStep}</button>
            <button class="primary-btn compass-btn" data-dir="all" ${canExpandX || canExpandZ ? '' : 'disabled'}>🌍 四周扩一圈</button>
            <button class="primary-btn blue compass-btn" data-dir="east" ${canExpandX ? '' : 'disabled'}>➡️ 向东 +${expandStep}</button>
            <div></div>
            <button class="primary-btn blue compass-btn" data-dir="south" ${canExpandZ ? '' : 'disabled'}>⬇️ 向南 +${expandStep}</button>
            <div></div>
          </div>
        </div>

        <div class="world-modal-section">
          <h3>🎛️ 自定义世界尺寸（长 × 宽 × 限高）</h3>
          <div class="chip-row">${presetChips}</div>
          <div class="size-slider-row">
            <label>东西长度 X：<strong id="ws-val-x">${customX}</strong> 格</label>
            <input type="range" id="ws-range-x" min="${MIN_WORLD_SIZE}" max="${MAX_WORLD_SIZE}" step="2" value="${customX}" />
          </div>
          <div class="size-slider-row">
            <label>南北宽度 Z：<strong id="ws-val-z">${customZ}</strong> 格</label>
            <input type="range" id="ws-range-z" min="${MIN_WORLD_SIZE}" max="${MAX_WORLD_SIZE}" step="2" value="${customZ}" />
          </div>
          <div class="size-slider-row">
            <label>建筑限高 Y：<strong id="ws-val-y">${customY}</strong> 层</label>
            <input type="range" id="ws-range-y" min="${MIN_WORLD_HEIGHT}" max="${MAX_WORLD_HEIGHT}" step="2" value="${customY}" />
          </div>
          <div class="world-preview-area" id="ws-preview-area">
            目标面积：${customX} × ${customZ} = ${(customX * customZ).toLocaleString()} 格地面
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="primary-btn" id="ws-apply-keep" style="flex:1;min-width:150px;">✅ 保留建筑调整大小</button>
            <button class="primary-btn amber" id="ws-create-fresh" style="flex:1;min-width:150px;">✨ 新建空白该尺寸世界</button>
          </div>
        </div>

        <div class="modal-actions">
          <button class="icon-pill-btn" id="ws-close">关闭</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#ws-close')?.addEventListener('click', () => backdrop.remove());

    backdrop.querySelectorAll<HTMLButtonElement>('[data-fill]').forEach((b) => {
      b.addEventListener('click', () => {
        fillBlock = b.dataset.fill as BlockId;
        render();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => {
      b.addEventListener('click', () => {
        expandStep = Number(b.dataset.step);
        render();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-preset-x]').forEach((b) => {
      b.addEventListener('click', () => {
        customX = Number(b.dataset.presetX);
        customZ = Number(b.dataset.presetZ);
        customY = Number(b.dataset.presetY);
        render();
      });
    });

    const syncSliderLabels = () => {
      const vx = backdrop.querySelector('#ws-val-x');
      const vz = backdrop.querySelector('#ws-val-z');
      const vy = backdrop.querySelector('#ws-val-y');
      const area = backdrop.querySelector('#ws-preview-area');
      if (vx) vx.textContent = String(customX);
      if (vz) vz.textContent = String(customZ);
      if (vy) vy.textContent = String(customY);
      if (area) area.textContent = `目标面积：${customX} × ${customZ} = ${(customX * customZ).toLocaleString()} 格地面`;
    };

    backdrop.querySelector<HTMLInputElement>('#ws-range-x')?.addEventListener('input', (e) => {
      customX = Number((e.target as HTMLInputElement).value);
      syncSliderLabels();
    });
    backdrop.querySelector<HTMLInputElement>('#ws-range-z')?.addEventListener('input', (e) => {
      customZ = Number((e.target as HTMLInputElement).value);
      syncSliderLabels();
    });
    backdrop.querySelector<HTMLInputElement>('#ws-range-y')?.addEventListener('input', (e) => {
      customY = Number((e.target as HTMLInputElement).value);
      syncSliderLabels();
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((b) => {
      b.addEventListener('click', () => {
        const dir = b.dataset.dir;
        const half = Math.max(4, Math.round(expandStep / 2));
        const opts: GroundExpandOptions = { fillBlock };
        if (dir === 'north') opts.addNorth = expandStep;
        else if (dir === 'south') opts.addSouth = expandStep;
        else if (dir === 'west') opts.addWest = expandStep;
        else if (dir === 'east') opts.addEast = expandStep;
        else {
          opts.addNorth = half;
          opts.addSouth = half;
          opts.addWest = half;
          opts.addEast = half;
        }
        callbacks.onExpand(opts);
        backdrop.remove();
      });
    });

    backdrop.querySelector('#ws-apply-keep')?.addEventListener('click', () => {
      callbacks.onResizeKeep({ sizeX: customX, sizeZ: customZ, maxY: customY, fillBlock });
      backdrop.remove();
    });

    backdrop.querySelector('#ws-create-fresh')?.addEventListener('click', () => {
      callbacks.onCreateFresh({ sizeX: customX, sizeZ: customZ, maxY: customY });
      backdrop.remove();
    });
  };

  render();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  root.appendChild(backdrop);
}
