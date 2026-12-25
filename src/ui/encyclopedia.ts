import * as THREE from 'three';
import { buildMobRig, type MobRig } from '../characters/mobBuilder';
import {
  GUIDE_FILTERS,
  MOB_GUIDE_MAP,
  TEMPERAMENT_LABELS,
  WORLD_LABELS,
  buildNarrationText,
  filterGuideMobs,
  getAdjacentMobId,
  type GuideFilterKey,
} from '../characters/mobGuide';
import { getMobPortraitDataUrl } from '../characters/mobTextures';
import { MOB_MAP, MOB_ROSTER } from '../characters/roster';
import type { MobId } from '../core/types';
import { buildItemRig, type ItemRig } from '../items/itemBuilder';
import {
  ITEM_CATEGORIES,
  ITEM_FILTERS,
  ITEM_GUIDE_LIST,
  ITEM_GUIDE_MAP,
  RARITY_LABELS,
  buildItemNarrationText,
  filterGuideItems,
  type ItemFilterKey,
  type ItemId,
} from '../items/itemGuide';
import { getItemIconDataUrl } from '../items/itemTextures';
import { LEVELS } from '../levels/levelData';
import type { SoundEngine } from '../render/audio';
import { disposeObject3DResources } from '../render/sceneHelpers';

type DexSection = 'mobs' | 'items';

export class EncyclopediaView {
  private container: HTMLElement;
  private unlockedSet: Set<MobId>;
  private sound: SoundEngine;
  private onBack: () => void;

  private activeSection: DexSection = 'mobs';
  private activeMobFilter: GuideFilterKey = 'all';
  private activeItemFilter: ItemFilterKey = 'all';
  private searchQuery = '';
  private selectedMob: MobId = 'creeper';
  private selectedItem: ItemId = 'diamond_sword';
  private speaking = false;

  // Single persistent WebGLRenderer across entire Encyclopedia lifetime (prevents iPad context exhaustion)
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  private pedestalGroup = new THREE.Group();
  private currentMobRig: MobRig | null = null;
  private currentItemRig: ItemRig | null = null;
  private animFrameId = 0;
  private bubbleTimer: number | null = null;
  private rotY = 0.45;
  private pokeTimer = 0;
  private dragging = false;
  private lastX = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    unlockedMobs: readonly MobId[],
    sound: SoundEngine,
    onBack: () => void,
    initialMob: MobId = 'creeper',
  ) {
    this.container = container;
    this.unlockedSet = new Set(unlockedMobs);
    this.sound = sound;
    this.onBack = onBack;
    this.selectedMob = initialMob;

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.92));
    const dir = new THREE.DirectionalLight(0xfff6e0, 1.15);
    dir.position.set(4, 8, 6);
    this.scene.add(dir);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.35, 2.4),
      new THREE.MeshLambertMaterial({ color: '#5ea832' }),
    );
    base.position.y = -0.18;
    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.45, 2.4),
      new THREE.MeshLambertMaterial({ color: '#8b5e3c' }),
    );
    dirt.position.y = -0.58;
    this.pedestalGroup.add(base, dirt);
    this.scene.add(this.pedestalGroup);

    this.mountShellOnce();
    this.syncSectionUI();
  }

  private findUnlockHint(mobId: MobId): string {
    const lv = LEVELS.find((l) => l.unlocks.includes(mobId));
    return lv ? `通关第 ${lv.id} 关「${lv.title}」可请进家园` : '开局即可请进家园';
  }

  private stopSpeech(): void {
    this.speaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore Safari speechSynthesis quirk
      }
    }
    this.syncSpeakButton();
  }

  private toggleSpeech(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (this.speaking) {
      this.stopSpeech();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text =
        this.activeSection === 'mobs'
          ? buildNarrationText(this.selectedMob)
          : buildItemNarrationText(this.selectedItem);
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 0.95;
      utter.pitch = 1.05;
      utter.onend = () => {
        this.speaking = false;
        this.syncSpeakButton();
      };
      utter.onerror = () => {
        this.speaking = false;
        this.syncSpeakButton();
      };
      this.speaking = true;
      this.syncSpeakButton();
      window.speechSynthesis.speak(utter);
    } catch {
      this.speaking = false;
      this.syncSpeakButton();
    }
  }

  private syncSpeakButton(): void {
    const btn = this.container.querySelector('#dex-speak-btn') as HTMLButtonElement | null;
    if (!btn) return;
    btn.textContent = this.speaking ? '⏹️ 停止朗读' : '🔊 语音朗读';
  }

  private getFilteredMobs() {
    return filterGuideMobs(MOB_ROSTER, {
      filter: this.activeMobFilter,
      query: this.searchQuery,
    });
  }

  private getFilteredItems() {
    return filterGuideItems(ITEM_GUIDE_LIST, {
      filter: this.activeItemFilter,
      query: this.searchQuery,
    });
  }

  private mountShellOnce(): void {
    const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
    this.container.innerHTML = `
      <div class="screen-shell">
        <div class="screen-header">
          <button class="icon-pill-btn" id="dex-back">🏠 返回首页</button>
          <div class="dex-section-switch" role="tablist">
            <button class="dex-switch-btn active" id="sec-mobs">🐾 经典角色 (${MOB_ROSTER.length})</button>
            <button class="dex-switch-btn" id="sec-items">⚔️ 武器与物品 (${ITEM_GUIDE_LIST.length})</button>
          </div>
          <span class="dex-collected-pill">⭐ 已入住 ${this.unlockedSet.size}/${MOB_ROSTER.length}</span>
        </div>

        <div class="dex-layout">
          <div class="dex-stage-panel">
            <div class="dex-canvas-wrap" id="dex-stage">
              <div class="dex-poke-bubble" id="dex-bubble"></div>
              <div class="dex-stage-tip">👆 拖动 360° 旋转看立体模型</div>
            </div>

            <div class="dex-stage-actions">
              <button class="icon-pill-btn" id="dex-prev" title="上一个">⬅️</button>
              <button class="primary-btn purple" id="dex-poke-btn" style="flex:1;">👆 戳一戳</button>
              ${
                canSpeak
                  ? '<button class="primary-btn amber" id="dex-speak-btn">🔊 语音朗读</button>'
                  : ''
              }
              <button class="icon-pill-btn" id="dex-next" title="下一个">➡️</button>
            </div>

            <div class="dex-guide-scroll" id="dex-info"></div>
          </div>

          <div class="dex-list-panel">
            <div class="dex-search-row">
              <input
                type="search"
                id="dex-search"
                class="dex-search-input"
                placeholder="🔍 搜角色或特点（如：苦力怕、末影人、怕水、小猫）"
              />
            </div>
            <div class="tab-row" id="dex-tabs"></div>
            <div class="mob-grid" id="dex-grid"></div>
          </div>
        </div>
      </div>
    `;

    this.container.querySelector('#dex-back')?.addEventListener('click', () => {
      this.dispose();
      this.onBack();
    });

    this.container.querySelector('#sec-mobs')?.addEventListener('click', () => {
      if (this.activeSection === 'mobs') return;
      this.sound.play('ui_click');
      this.switchSection('mobs');
    });

    this.container.querySelector('#sec-items')?.addEventListener('click', () => {
      if (this.activeSection === 'items') return;
      this.sound.play('ui_click');
      this.switchSection('items');
    });

    this.container.querySelector('#dex-poke-btn')?.addEventListener('click', () => {
      this.pokeTimer = 1.0;
      const bubble = this.container.querySelector('#dex-bubble') as HTMLElement | null;
      if (this.activeSection === 'mobs') {
        const mob = MOB_MAP[this.selectedMob];
        this.sound.play(`mob_${mob.soundType}`);
        if (bubble) bubble.textContent = mob.pokeTextZh;
      } else {
        const item = ITEM_GUIDE_MAP[this.selectedItem];
        this.sound.play(item.soundKind);
        if (bubble) bubble.textContent = item.demoTextZh;
      }
      if (bubble) {
        bubble.classList.add('visible');
        if (this.bubbleTimer !== null) window.clearTimeout(this.bubbleTimer);
        this.bubbleTimer = window.setTimeout(() => bubble.classList.remove('visible'), 2400);
      }
    });

    this.container.querySelector('#dex-speak-btn')?.addEventListener('click', () => {
      this.toggleSpeech();
    });

    const stepCurrent = (delta: 1 | -1) => {
      this.sound.play('ui_click');
      if (this.activeSection === 'mobs') {
        const filtered = this.getFilteredMobs();
        const ids = (filtered.length > 0 ? filtered : MOB_ROSTER).map((m) => m.id);
        this.selectMob(getAdjacentMobId(ids, this.selectedMob, delta));
      } else {
        const filtered = this.getFilteredItems();
        const ids = (filtered.length > 0 ? filtered : ITEM_GUIDE_LIST).map((i) => i.id);
        const idx = ids.indexOf(this.selectedItem);
        const nextId = idx === -1 ? ids[0] : ids[(idx + delta + ids.length) % ids.length];
        this.selectItem(nextId);
      }
    };

    this.container.querySelector('#dex-prev')?.addEventListener('click', () => stepCurrent(-1));
    this.container.querySelector('#dex-next')?.addEventListener('click', () => stepCurrent(1));

    const searchEl = this.container.querySelector('#dex-search') as HTMLInputElement | null;
    searchEl?.addEventListener('input', () => {
      this.searchQuery = searchEl.value;
      this.updateListUI();
    });

    const stageEl = this.container.querySelector('#dex-stage') as HTMLElement;
    this.mountStageOnce(stageEl);
  }

  private switchSection(section: DexSection): void {
    this.stopSpeech();
    this.activeSection = section;
    this.searchQuery = '';
    const searchEl = this.container.querySelector('#dex-search') as HTMLInputElement | null;
    if (searchEl) {
      searchEl.value = '';
      searchEl.placeholder =
        section === 'mobs'
          ? '🔍 搜角色或特点（如：苦力怕、末影人、怕水、小猫）'
          : '🔍 搜武器工具或物品（如：钻石剑、三叉戟、鞘翅、蛋糕）';
    }
    this.syncSectionUI();
  }

  private syncSectionUI(): void {
    this.container.querySelector('#sec-mobs')?.classList.toggle('active', this.activeSection === 'mobs');
    this.container.querySelector('#sec-items')?.classList.toggle('active', this.activeSection === 'items');
    const pokeBtn = this.container.querySelector('#dex-poke-btn');
    if (pokeBtn) {
      pokeBtn.textContent = this.activeSection === 'mobs' ? '👆 戳一戳' : '✨ 试一试';
    }
    this.updateSelectionUI();
    this.updateListUI();
  }

  private selectMob(mobId: MobId): void {
    this.stopSpeech();
    this.selectedMob = mobId;
    this.updateSelectionUI();
    this.container.querySelectorAll('#dex-grid .mob-card').forEach((card) => {
      card.classList.toggle('selected', (card as HTMLElement).dataset.mob === this.selectedMob);
    });
  }

  private selectItem(itemId: ItemId): void {
    this.stopSpeech();
    this.selectedItem = itemId;
    this.updateSelectionUI();
    this.container.querySelectorAll('#dex-grid .mob-card').forEach((card) => {
      card.classList.toggle('selected', (card as HTMLElement).dataset.item === this.selectedItem);
    });
  }

  private updateSelectionUI(): void {
    const infoEl = this.container.querySelector('#dex-info');
    if (!infoEl) return;

    if (this.activeSection === 'mobs') {
      const mob = MOB_MAP[this.selectedMob];
      const guide = MOB_GUIDE_MAP[this.selectedMob];
      const world = WORLD_LABELS[guide.world];
      const temp = TEMPERAMENT_LABELS[guide.temperament];
      const isCollected = this.unlockedSet.has(this.selectedMob);

      infoEl.innerHTML = `
        <div class="dex-info">
          <h2>
            ${mob.nameZh}
            <span class="en-name">${mob.nameEn}</span>
          </h2>
          <div class="dex-tags">
            <span class="dex-tag" style="background:${temp.color};color:#fff;">${temp.labelZh}</span>
            <span class="dex-tag">${world.icon} ${world.labelZh}</span>
            <span class="dex-tag">📏 身高 ${mob.heightBlocks} 格</span>
            ${mob.flying ? '<span class="dex-tag">🪽 会飞</span>' : ''}
            ${mob.fearsWater ? '<span class="dex-tag">💧 怕水</span>' : ''}
            <span class="dex-tag ${isCollected ? 'dex-tag-gold' : ''}">
              ${isCollected ? '⭐ 已入住家园' : `🔒 ${this.findUnlockHint(mob.id)}`}
            </span>
          </div>

          <div class="dex-quick-facts">
            <div class="dex-fact-pill"><b>❤️ 最喜欢：</b>${guide.favoriteZh}</div>
            <div class="dex-fact-pill"><b>⚡ 小弱点：</b>${guide.weaknessZh}</div>
          </div>

          <div class="dex-section-card">
            <h3>✨ 习性与本领</h3>
            <p>${guide.abilitiesZh}</p>
          </div>

          <div class="dex-section-card tip">
            <h3>🏡 建房与相处秘籍</h3>
            <p>${guide.buildingTipZh}</p>
          </div>

          <div class="dex-section-card fact">
            <h3>💡 趣味冷知识</h3>
            <p>${guide.funFactZh}</p>
          </div>
        </div>
      `;
      infoEl.scrollTop = 0;
      this.swapStageMob(this.selectedMob);
    } else {
      const item = ITEM_GUIDE_MAP[this.selectedItem];
      const rarity = RARITY_LABELS[item.rarity];
      const cat = ITEM_CATEGORIES.find((c) => c.id === item.category)!;

      infoEl.innerHTML = `
        <div class="dex-info">
          <h2>
            ${item.nameZh}
            <span class="en-name">${item.nameEn}</span>
          </h2>
          <div class="dex-tags">
            <span class="dex-tag" style="background:${rarity.color};color:#fff;">${rarity.labelZh}</span>
            <span class="dex-tag">${cat.icon} ${cat.labelZh}</span>
          </div>

          <div class="dex-quick-facts">
            <div class="dex-fact-pill"><b>🧪 合成 / 获得：</b>${item.recipeZh}</div>
          </div>

          <div class="dex-section-card">
            <h3>⚔️ 用途与本领</h3>
            <p>${item.usageZh}</p>
          </div>

          <div class="dex-section-card tip">
            <h3>🏡 冒险与建房秘籍</h3>
            <p>${item.tipZh}</p>
          </div>

          <div class="dex-section-card fact">
            <h3>💡 趣味冷知识</h3>
            <p>${item.funFactZh}</p>
          </div>
        </div>
      `;
      infoEl.scrollTop = 0;
      this.swapStageItem(this.selectedItem);
    }
  }

  private updateListUI(): void {
    const tabsEl = this.container.querySelector('#dex-tabs');
    const gridEl = this.container.querySelector('#dex-grid');
    if (!tabsEl || !gridEl) return;

    if (this.activeSection === 'mobs') {
      tabsEl.innerHTML = GUIDE_FILTERS.map((f) => {
        const count = filterGuideMobs(MOB_ROSTER, { filter: f.key, query: '' }).length;
        return `
          <button class="tab-btn ${f.key === this.activeMobFilter ? 'active' : ''}" data-filter="${f.key}">
            ${f.icon} ${f.labelZh} (${count})
          </button>
        `;
      }).join('');

      const visibleMobs = this.getFilteredMobs();
      if (visibleMobs.length === 0) {
        gridEl.innerHTML = `<div class="dex-empty">没有找到匹配的角色，换个关键词试试吧～</div>`;
      } else {
        gridEl.innerHTML = visibleMobs
          .map((m) => {
            const collected = this.unlockedSet.has(m.id);
            const world = WORLD_LABELS[MOB_GUIDE_MAP[m.id].world];
            return `
              <button class="mob-card ${m.id === this.selectedMob ? 'selected' : ''}" data-mob="${m.id}">
                ${collected ? '<span class="mob-star-badge" title="已可请进家园">⭐</span>' : ''}
                <img class="pixel-art" src="${getMobPortraitDataUrl(m.id)}" alt="${m.nameZh}" />
                <span class="mob-name">${m.nameZh}</span>
                <span class="mob-sub">${world.icon} ${world.labelZh}</span>
              </button>
            `;
          })
          .join('');
      }

      tabsEl.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.play('ui_click');
          this.activeMobFilter = btn.dataset.filter as GuideFilterKey;
          this.updateListUI();
        });
      });

      gridEl.querySelectorAll<HTMLButtonElement>('[data-mob]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.play('ui_click');
          this.selectMob(btn.dataset.mob as MobId);
        });
      });
    } else {
      tabsEl.innerHTML = ITEM_FILTERS.map((f) => {
        const count = filterGuideItems(ITEM_GUIDE_LIST, { filter: f.key, query: '' }).length;
        return `
          <button class="tab-btn ${f.key === this.activeItemFilter ? 'active' : ''}" data-item-filter="${f.key}">
            ${f.icon} ${f.labelZh} (${count})
          </button>
        `;
      }).join('');

      const visibleItems = this.getFilteredItems();
      if (visibleItems.length === 0) {
        gridEl.innerHTML = `<div class="dex-empty">没有找到匹配的武器或物品，换个关键词试试吧～</div>`;
      } else {
        gridEl.innerHTML = visibleItems
          .map((it) => {
            const rarity = RARITY_LABELS[it.rarity];
            return `
              <button class="mob-card ${it.id === this.selectedItem ? 'selected' : ''}" data-item="${it.id}">
                <img class="pixel-art" src="${getItemIconDataUrl(it.id)}" alt="${it.nameZh}" />
                <span class="mob-name">${it.nameZh}</span>
                <span class="mob-sub" style="color:${rarity.color};">${rarity.labelZh}</span>
              </button>
            `;
          })
          .join('');
      }

      tabsEl.querySelectorAll<HTMLButtonElement>('[data-item-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.play('ui_click');
          this.activeItemFilter = btn.dataset.itemFilter as ItemFilterKey;
          this.updateListUI();
        });
      });

      gridEl.querySelectorAll<HTMLButtonElement>('[data-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.play('ui_click');
          this.selectItem(btn.dataset.item as ItemId);
        });
      });
    }
  }

  private clearStageModel(): void {
    if (this.currentMobRig) {
      this.pedestalGroup.remove(this.currentMobRig.root);
      disposeObject3DResources(this.currentMobRig.root);
      this.currentMobRig = null;
    }
    if (this.currentItemRig) {
      this.pedestalGroup.remove(this.currentItemRig.root);
      disposeObject3DResources(this.currentItemRig.root);
      this.currentItemRig = null;
    }
  }

  private swapStageMob(mobId: MobId): void {
    this.clearStageModel();
    const rig = buildMobRig(mobId, false);
    this.pedestalGroup.add(rig.root);
    this.currentMobRig = rig;

    const hBlocks = MOB_MAP[mobId].heightBlocks;
    const dist = Math.max(3.2, hBlocks * 1.9 + 1.2);
    this.camera.position.set(0, hBlocks * 0.65 + 0.8, dist);
    this.camera.lookAt(0, hBlocks * 0.45, 0);
  }

  private swapStageItem(itemId: ItemId): void {
    this.clearStageModel();
    const rig = buildItemRig(itemId, false);
    this.pedestalGroup.add(rig.root);
    this.currentItemRig = rig;

    this.camera.position.set(0, 1.8, 4.1);
    this.camera.lookAt(0, 0.9, 0);
  }

  private mountStageOnce(stageEl: HTMLElement): void {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    stageEl.appendChild(renderer.domElement);
    this.renderer = renderer;

    const syncSize = () => {
      const w = Math.max(200, stageEl.clientWidth);
      const h = Math.max(180, stageEl.clientHeight);
      renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    syncSize();
    this.resizeObserver = new ResizeObserver(syncSize);
    this.resizeObserver.observe(stageEl);

    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.rotY += (e.clientX - this.lastX) * 0.015;
      this.lastX = e.clientX;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    let lastT = performance.now();
    const tick = (now: number) => {
      this.animFrameId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (!this.dragging) this.rotY += dt * 0.55;
      this.pedestalGroup.rotation.y = this.rotY;

      let bounce = 0;
      if (this.pokeTimer > 0) {
        this.pokeTimer = Math.max(0, this.pokeTimer - dt * 1.6);
        bounce = Math.sin(this.pokeTimer * Math.PI) * 0.5;
        this.pedestalGroup.rotation.y += dt * 5;
      }

      if (this.currentMobRig) {
        const floatY = MOB_MAP[this.selectedMob].flying ? Math.sin(now * 0.004) * 0.14 : 0;
        this.currentMobRig.root.position.y = floatY + bounce;

        if (this.currentMobRig.wings && this.currentMobRig.wings.length >= 2) {
          const flap = Math.sin(now * 0.01) * 0.55;
          this.currentMobRig.wings[0].rotation.z = flap;
          this.currentMobRig.wings[1].rotation.z = -flap;
        }
        if (this.currentMobRig.orbitals) {
          this.currentMobRig.orbitals.forEach((rod, idx) => {
            const ang = now * 0.002 + (idx / this.currentMobRig!.orbitals!.length) * Math.PI * 2;
            rod.position.x = Math.cos(ang) * 0.45;
            rod.position.z = Math.sin(ang) * 0.45;
          });
        }
      }

      if (this.currentItemRig) {
        this.currentItemRig.root.position.y = Math.sin(now * 0.003) * 0.08 + bounce;
        if (this.currentItemRig.floatPart) {
          this.currentItemRig.floatPart.rotation.y += dt * 1.6;
        }
      }

      renderer.render(this.scene, this.camera);
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  dispose(): void {
    this.stopSpeech();
    cancelAnimationFrame(this.animFrameId);
    if (this.bubbleTimer !== null) {
      window.clearTimeout(this.bubbleTimer);
      this.bubbleTimer = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.clearStageModel();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }
  }
}
