import * as THREE from 'three';
import { buildMobRig, type MobRig } from '../characters/mobBuilder';
import { getMobPortraitDataUrl } from '../characters/mobTextures';
import { MOB_FACTIONS, MOB_MAP, MOB_ROSTER, getMobsByFaction } from '../characters/roster';
import type { MobFaction, MobId } from '../core/types';
import { LEVELS } from '../levels/levelData';
import type { SoundEngine } from '../render/audio';

export class EncyclopediaView {
  private container: HTMLElement;
  private unlockedSet: Set<MobId>;
  private sound: SoundEngine;
  private onBack: () => void;

  private activeFaction: MobFaction = 'overworld_mobs';
  private selectedMob: MobId = 'creeper';

  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  private pedestalGroup = new THREE.Group();
  private currentRig: MobRig | null = null;
  private animFrameId = 0;
  private rotY = 0.45;
  private pokeTimer = 0;
  private dragging = false;
  private lastX = 0;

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
    this.activeFaction = MOB_MAP[initialMob].faction;

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0xfff6e0, 1.1);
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

    this.render();
  }

  private findUnlockHint(mobId: MobId): string {
    const lv = LEVELS.find((l) => l.unlocks.includes(mobId));
    return lv ? `通过第 ${lv.id} 关「${lv.title}」即可解锁！` : '开局默认解锁！';
  }

  private render(): void {
    const mob = MOB_MAP[this.selectedMob];
    const isUnlocked = this.unlockedSet.has(this.selectedMob);
    const factionMobs = getMobsByFaction(this.activeFaction);

    const tabsHtml = MOB_FACTIONS.map((f) => {
      const count = getMobsByFaction(f.id).filter((m) => this.unlockedSet.has(m.id)).length;
      const total = getMobsByFaction(f.id).length;
      return `
        <button class="tab-btn ${f.id === this.activeFaction ? 'active' : ''}" data-faction="${f.id}">
          ${f.icon} ${f.labelZh} (${count}/${total})
        </button>
      `;
    }).join('');

    const cardsHtml = factionMobs
      .map((m) => {
        const open = this.unlockedSet.has(m.id);
        return `
          <button class="mob-card ${m.id === this.selectedMob ? 'selected' : ''} ${open ? '' : 'locked'}" data-mob="${m.id}">
            <img class="pixel-art" src="${getMobPortraitDataUrl(m.id)}" alt="${m.nameZh}" />
            <span class="mob-name">${open ? m.nameZh : '???'}</span>
          </button>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="screen-shell">
        <div class="screen-header">
          <button class="icon-pill-btn" id="dex-back">🏠 返回首页</button>
          <h1>📖 全角色方块图鉴（${this.unlockedSet.size}/${MOB_ROSTER.length}）</h1>
          <div style="width:96px;"></div>
        </div>

        <div class="dex-layout">
          <div class="dex-stage-panel">
            <div class="dex-canvas-wrap" id="dex-stage">
              <div class="dex-poke-bubble" id="dex-bubble"></div>
            </div>
            <div class="dex-info">
              <h2>
                ${isUnlocked ? mob.nameZh : '神秘未解锁角色'}
                <span class="en-name">${isUnlocked ? mob.nameEn : 'Locked'}</span>
              </h2>
              <div class="dex-tags">
                <span class="dex-tag">📏 身高 ${mob.heightBlocks} 格</span>
                ${mob.flying ? '<span class="dex-tag">🪽 会飞</span>' : ''}
                ${mob.fearsWater ? '<span class="dex-tag">💧 怕水</span>' : ''}
                ${isUnlocked ? '<span class="dex-tag">✅ 已收集</span>' : '<span class="dex-tag">🔒 待解锁</span>'}
              </div>
              <p class="dex-bio">${isUnlocked ? mob.bioZh : this.findUnlockHint(mob.id)}</p>
            </div>
            <button class="primary-btn purple" id="dex-poke-btn" ${isUnlocked ? '' : 'disabled'}>
              👆 戳一戳看专属动作！
            </button>
          </div>

          <div class="dex-list-panel">
            <div class="tab-row">${tabsHtml}</div>
            <div class="mob-grid">${cardsHtml}</div>
          </div>
        </div>
      </div>
    `;

    this.container.querySelector('#dex-back')?.addEventListener('click', () => {
      this.dispose();
      this.onBack();
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-faction]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.play('ui_click');
        this.activeFaction = btn.dataset.faction as MobFaction;
        this.disposeRendererOnly();
        this.render();
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-mob]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.play('ui_click');
        this.selectedMob = btn.dataset.mob as MobId;
        this.disposeRendererOnly();
        this.render();
      });
    });

    const bubble = this.container.querySelector('#dex-bubble') as HTMLElement | null;
    this.container.querySelector('#dex-poke-btn')?.addEventListener('click', () => {
      this.pokeTimer = 1.0;
      this.sound.play(`mob_${mob.soundType}`);
      if (bubble) {
        bubble.textContent = mob.pokeTextZh;
        bubble.classList.add('visible');
        setTimeout(() => bubble.classList.remove('visible'), 2200);
      }
    });

    const stageEl = this.container.querySelector('#dex-stage') as HTMLElement;
    this.mountStage(stageEl, isUnlocked);
  }

  private mountStage(stageEl: HTMLElement, isUnlocked: boolean): void {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const w = Math.max(240, stageEl.clientWidth);
    const h = Math.max(200, stageEl.clientHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    stageEl.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.currentRig) {
      this.pedestalGroup.remove(this.currentRig.root);
    }
    const rig = buildMobRig(this.selectedMob, false);
    if (!isUnlocked) {
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = new THREE.MeshLambertMaterial({ color: 0x0f172a });
        }
      });
    }
    this.pedestalGroup.add(rig.root);
    this.currentRig = rig;

    // Fit camera to mob height cleanly (handles tiny bee up to 3-block Enderman & Dragon!)
    const hBlocks = MOB_MAP[this.selectedMob].heightBlocks;
    const dist = Math.max(3.2, hBlocks * 1.9 + 1.2);
    this.camera.position.set(0, hBlocks * 0.65 + 0.8, dist);
    this.camera.lookAt(0, hBlocks * 0.45, 0);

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
    el.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    let lastT = performance.now();
    const tick = (now: number) => {
      this.animFrameId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (!this.dragging) this.rotY += dt * 0.55;
      this.pedestalGroup.rotation.y = this.rotY;

      if (this.currentRig) {
        let bounce = 0;
        if (this.pokeTimer > 0) {
          this.pokeTimer = Math.max(0, this.pokeTimer - dt * 1.6);
          bounce = Math.sin(this.pokeTimer * Math.PI) * 0.55;
          this.pedestalGroup.rotation.y += dt * 5;
        }
        const floatY = MOB_MAP[this.selectedMob].flying ? Math.sin(now * 0.004) * 0.14 : 0;
        this.currentRig.root.position.y = floatY + bounce;

        if (this.currentRig.wings && this.currentRig.wings.length >= 2) {
          const flap = Math.sin(now * 0.01) * 0.55;
          this.currentRig.wings[0].rotation.z = flap;
          this.currentRig.wings[1].rotation.z = -flap;
        }
        if (this.currentRig.orbitals) {
          this.currentRig.orbitals.forEach((rod, idx) => {
            const ang = now * 0.002 + (idx / this.currentRig!.orbitals!.length) * Math.PI * 2;
            rod.position.x = Math.cos(ang) * 0.45;
            rod.position.z = Math.sin(ang) * 0.45;
          });
        }
      }

      renderer.render(this.scene, this.camera);
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  private disposeRendererOnly(): void {
    cancelAnimationFrame(this.animFrameId);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  dispose(): void {
    this.disposeRendererOnly();
  }
}
