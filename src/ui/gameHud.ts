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
import { MOB_FACTIONS, MOB_MAP, getMobsByFaction } from '../characters/roster';
import { EQUIPPABLE_ITEMS, ITEM_GUIDE_MAP, type ItemId } from '../items/itemGuide';
import { getItemIconDataUrl } from '../items/itemTextures';
import type { LevelDef } from '../levels/levelData';
import { getBlockIconDataUrl } from '../render/blockTextures';
import { HOUSE_TEMPLATES, type HouseTemplateId } from '../render/houseTemplates';
import { BIOMES, WORLD_LANDMARKS, type WorldLandmark } from '../render/sceneHelpers';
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
  onOpenTemplates: () => void;
  onOpenLandmarks: () => void;
  onOpenSaveModal: () => void;
  onTakePhoto: () => void;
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

  if (state.toolMode === 'equip') {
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
  overlayRoot.querySelector('#hud-templates')?.addEventListener('click', cb.onOpenTemplates);
  overlayRoot.querySelector('#hud-landmarks')?.addEventListener('click', cb.onOpenLandmarks);
  overlayRoot.querySelector('#hud-save')?.addEventListener('click', cb.onOpenSaveModal);
  overlayRoot.querySelector('#hud-photo')?.addEventListener('click', cb.onTakePhoto);
  overlayRoot.querySelector('#hud-goal-toggle')?.addEventListener('click', cb.onToggleGoalCollapsed);

  overlayRoot.querySelector('#rail-place')?.addEventListener('click', () => cb.onSetToolMode('place'));
  overlayRoot.querySelector('#rail-break')?.addEventListener('click', () => cb.onSetToolMode('break'));
  overlayRoot.querySelector('#rail-mob')?.addEventListener('click', () => cb.onSetToolMode('mob'));
  overlayRoot.querySelector('#rail-equip')?.addEventListener('click', () => cb.onSetToolMode('equip'));
  overlayRoot.querySelector('#rail-slice')?.addEventListener('click', cb.onToggleSlice);
  overlayRoot.querySelector('#rail-reset-cam')?.addEventListener('click', cb.onResetCamera);
  overlayRoot.querySelector('#rail-verify')?.addEventListener('click', cb.onVerifyLevel);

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
  callbacks: { onSaveSlot: (idx: number) => void; onLoadSlot: (idx: number) => void; onDeleteSlot: (idx: number) => void },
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
            ${slot.thumbnail ? `<img src="${slot.thumbnail}" alt="${slot.name}" />` : '<div style="height:86px;border-radius:10px;background:#e2e8f0;"></div>'}
            <strong style="font-size:14px;">${escapeHtml(slot.name)}</strong>
            <div style="display:flex;gap:6px;">
              <button class="primary-btn" data-load="${idx}" style="flex:1;min-height:38px;padding:0 8px;font-size:13px;">读取</button>
              <button class="primary-btn amber" data-save="${idx}" style="flex:1;min-height:38px;padding:0 8px;font-size:13px;">覆盖</button>
              <button class="icon-pill-btn" data-del="${idx}" style="min-width:38px;min-height:38px;padding:0 8px;">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card">
        <h2>💾 我的房子存档（6 个槽位）</h2>
        <div class="slot-list">${cardsHtml}</div>
        <div class="modal-actions">
          <button class="icon-pill-btn" id="save-close">关闭</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#save-close')?.addEventListener('click', () => backdrop.remove());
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
  onSelectLandmark: (lm: WorldLandmark) => void,
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  const cards = WORLD_LANDMARKS.map(
    (lm) => `
      <button class="save-slot-card" data-lm="${lm.id}" style="text-align:left;cursor:pointer;background:#f8fafc;">
        <div style="font-size:26px;line-height:1;">${lm.icon}</div>
        <strong style="font-size:15px;">${lm.nameZh}</strong>
        <div style="font-size:12px;color:#64748b;">坐标 (${lm.x}, ${lm.z})</div>
      </button>
    `,
  ).join('');

  backdrop.innerHTML = `
    <div class="modal-card">
      <h2>🗺️ 100×100 大世界快捷传送</h2>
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
      const lm = WORLD_LANDMARKS.find((item) => item.id === btn.dataset.lm);
      if (lm) onSelectLandmark(lm);
      backdrop.remove();
    });
  });
  root.appendChild(backdrop);
}
