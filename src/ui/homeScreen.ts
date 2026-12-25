import { getMobPortraitDataUrl } from '../characters/mobTextures';
import { MOB_ROSTER } from '../characters/roster';
import type { SaveData } from '../core/types';

export interface HomeScreenCallbacks {
  onOpenLevels: () => void;
  onOpenSandbox: () => void;
  onResumeDraft: () => void;
  onOpenKirbyShowcase: () => void;
  onOpenEncyclopedia: () => void;
  onToggleSound: (enabled: boolean) => void;
  onToggleParentUnlock: (enabled: boolean) => void;
}

export function renderHomeScreen(
  container: HTMLElement,
  saveData: SaveData,
  effectiveUnlockedCount: number,
  callbacks: HomeScreenCallbacks,
): void {
  const mascots = (['kirby', 'creeper', 'enderman', 'steve', 'cat'] as const)
    .map(
      (id) => `
      <div class="mascot-chip">
        <img class="pixel-art" src="${getMobPortraitDataUrl(id)}" alt="${id}" />
      </div>`,
    )
    .join('');

  container.innerHTML = `
    <div class="home-screen">
      <div class="home-topbar">
        <span class="home-badge">✨ iPad 3D 触屏益智建房</span>
        <button class="icon-pill-btn" id="btn-settings">⚙️ 家长设置</button>
      </div>

      <div class="home-hero">
        <div class="home-mascots">${mascots}</div>
        <h1 class="home-title">我的世界：Cyan的方块小镇</h1>
        <p class="home-subtitle">可自由扩容至 200×200 的开放大世界！搭积木、盖城堡、玩转苦力怕/末影人与星之卡比家族！</p>
      </div>

      <div class="home-cards">
        <button class="mode-card puzzle" id="btn-puzzle">
          <div class="mode-icon">🏡</div>
          <h2>益智建房闯关</h2>
          <p>帮小羊、狐狸、村民盖房，用 2 格门和小猫挡住末影人与苦力怕！</p>
          <span class="mode-stat">已通关 ${saveData.completedLevels.length} / 12 关</span>
        </button>

        <button class="mode-card sandbox" id="btn-sandbox">
          <div class="mode-icon">🧱</div>
          <h2>自由搭积木家园</h2>
          <p>支持自定义大小与地面扩容 + 35 种积木家居 + 全 42 位角色与武器装备 + 地标传送！</p>
          <span class="mode-stat">支持 6 个作品存档 + 拍照</span>
        </button>

        <button class="mode-card dex" id="btn-dex">
          <div class="mode-icon">📖</div>
          <h2>我的世界大百科</h2>
          <p>42 位经典与星之卡比角色 + 26 件武器与道具，全 3D 观赏、合成秘籍与语音朗读！</p>
          <span class="mode-stat">角色 42 + 武器物品 26 · 全部开放</span>
        </button>
      </div>

      ${
        saveData.sandboxDraft
          ? `<div class="home-showcase-row">
              <button class="resume-draft-btn" id="btn-resume-draft">
                <span class="kirby-star">🔄</span>
                <div style="text-align:left;">
                  <strong>继续上次自动暂存的作品（${saveData.sandboxDraft.sizeX ?? 100}×${saveData.sandboxDraft.sizeZ ?? 100}）</strong>
                  <div>已保存 ${saveData.sandboxDraft.voxels.length} 块积木与 ${saveData.sandboxDraft.mobs.length} 位伙伴，点击立即接着盖！</div>
                </div>
                <span class="kirby-go">接着盖 ➡️</span>
              </button>
            </div>`
          : ''
      }

      <div class="home-showcase-row">
        <button class="kirby-banner-btn" id="btn-kirby-showcase">
          <span class="kirby-star">⭐</span>
          <div style="text-align:left;">
            <strong>参观开放世界：星之卡比梦幻大陆（100×100）</strong>
            <div>卡比主城 + 风语樱花林 + 观星高塔 & 传送之星 + 跨河拱桥 + 北境冰雪堡 + 南岸海滩 + 20 位伙伴！</div>
          </div>
          <span class="kirby-go">去看看 ➡️</span>
        </button>
      </div>

      <div class="home-footer">提示：在 iPad Safari 点分享 →「添加到主屏幕」可离线全屏游玩</div>
    </div>
  `;

  container.querySelector('#btn-puzzle')?.addEventListener('click', callbacks.onOpenLevels);
  container.querySelector('#btn-sandbox')?.addEventListener('click', callbacks.onOpenSandbox);
  container.querySelector('#btn-resume-draft')?.addEventListener('click', callbacks.onResumeDraft);
  container.querySelector('#btn-kirby-showcase')?.addEventListener('click', callbacks.onOpenKirbyShowcase);
  container.querySelector('#btn-dex')?.addEventListener('click', callbacks.onOpenEncyclopedia);
  container.querySelector('#btn-settings')?.addEventListener('click', () => {
    openSettingsModal(container, saveData, callbacks);
  });
}

function openSettingsModal(
  root: HTMLElement,
  saveData: SaveData,
  callbacks: HomeScreenCallbacks,
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-card">
      <h2>⚙️ 家长设置</h2>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <strong>🔊 游戏音效</strong>
          <div style="font-size:13px;color:#64748b;">搭方块、小猫喵叫、烟花庆祝声音</div>
        </div>
        <button class="icon-pill-btn" id="modal-sound-btn">${saveData.soundEnabled ? '已开启' : '已静音'}</button>
      </div>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:4px 0;" />
      <div style="display:flex;flex-direction:column;gap:8px;">
        <strong>🔓 家长全解锁彩蛋开关</strong>
        <div style="font-size:13px;color:#64748b;line-height:1.5;">
          当前状态：<b>${saveData.parentUnlockAll ? '已全开（全部 36 位角色 + 12 关已开放）' : '循序闯关解锁中'}</b><br/>
          为防小朋友误触，请<b>长按下方按钮 2 秒</b>切换开关。
        </div>
        <button class="hold-btn" id="parent-hold-btn">
          <span class="hold-fill" id="parent-hold-fill"></span>
          <span style="position:relative;z-index:1;">
            ${saveData.parentUnlockAll ? '长按 2 秒恢复闯关进度解锁' : '长按 2 秒一键解锁全部 36 位角色 + 12 关'}
          </span>
        </button>
      </div>
      <div class="modal-actions">
        <button class="primary-btn" id="modal-close-btn">完成</button>
      </div>
    </div>
  `;

  root.appendChild(backdrop);

  // 2-second press-and-hold guard with pointer capture & cleanup
  const holdBtn = backdrop.querySelector('#parent-hold-btn') as HTMLButtonElement | null;
  const fill = backdrop.querySelector('#parent-hold-fill') as HTMLElement | null;
  let rafId = 0;
  let startMs = 0;
  const HOLD_MS = 2000;

  const cancelHold = () => {
    cancelAnimationFrame(rafId);
    startMs = 0;
    if (fill) fill.style.width = '0%';
  };

  const close = () => {
    cancelHold();
    backdrop.remove();
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('#modal-close-btn')?.addEventListener('click', close);

  backdrop.querySelector('#modal-sound-btn')?.addEventListener('click', () => {
    callbacks.onToggleSound(!saveData.soundEnabled);
    close();
  });

  holdBtn?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    holdBtn.setPointerCapture(e.pointerId);
    startMs = performance.now();
    const step = (now: number) => {
      const pct = Math.min(100, ((now - startMs) / HOLD_MS) * 100);
      if (fill) fill.style.width = `${pct}%`;
      if (pct >= 100) {
        cancelHold();
        callbacks.onToggleParentUnlock(!saveData.parentUnlockAll);
        close();
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  });

  holdBtn?.addEventListener('pointerup', cancelHold);
  holdBtn?.addEventListener('pointercancel', cancelHold);
}
