import { getMobPortraitDataUrl } from '../characters/mobTextures';
import { MOB_MAP } from '../characters/roster';
import type { GameStorage } from '../core/storage';
import type { LevelId, SaveData } from '../core/types';
import { CHAPTERS, LEVELS } from '../levels/levelData';

export interface LevelSelectCallbacks {
  onBack: () => void;
  onSelectLevel: (levelId: LevelId) => void;
}

export function renderLevelSelect(
  container: HTMLElement,
  saveData: SaveData,
  storage: GameStorage,
  callbacks: LevelSelectCallbacks,
): void {
  const chaptersHtml = CHAPTERS.map((ch) => {
    const chLevels = LEVELS.filter((l) => l.chapter === ch.id);
    const cardsHtml = chLevels
      .map((lv) => {
        const unlocked = storage.isLevelUnlocked(saveData, lv.id);
        const completed = saveData.completedLevels.includes(lv.id);
        const unlockNames = lv.unlocks.map((m) => MOB_MAP[m].nameZh).join('、');
        return `
          <button
            class="level-card ${unlocked ? '' : 'locked'}"
            data-level="${lv.id}"
            ${unlocked ? '' : 'disabled'}
          >
            <div class="level-card-top">
              <span class="level-num">第 ${lv.id} 关</span>
              <img class="pixel-art" src="${getMobPortraitDataUrl(lv.hostMob)}" alt="${lv.hostMob}" />
            </div>
            <h3>${lv.title}</h3>
            <div style="font-size:12px;color:${unlocked ? '#64748b' : '#cbd5e1'};">
              奖励：${unlockNames}
            </div>
            <div class="level-stars">
              ${completed ? '⭐⭐⭐ 已通关' : unlocked ? '▶ 点击挑战' : '🔒 通过上一关解锁'}
            </div>
          </button>
        `;
      })
      .join('');

    return `
      <section class="chapter-box">
        <div class="chapter-title">
          <h2>${ch.icon} ${ch.titleZh}</h2>
          <span>${ch.subtitleZh}</span>
        </div>
        <div class="level-grid">${cardsHtml}</div>
      </section>
    `;
  }).join('');

  container.innerHTML = `
    <div class="screen-shell">
      <div class="screen-header">
        <button class="icon-pill-btn" id="lvl-back">🏠 返回首页</button>
        <h1>🏡 益智建房闯关（${saveData.completedLevels.length}/12）</h1>
        <div style="width:96px;"></div>
      </div>
      <div class="level-chapters">${chaptersHtml}</div>
    </div>
  `;

  container.querySelector('#lvl-back')?.addEventListener('click', callbacks.onBack);
  container.querySelectorAll<HTMLButtonElement>('.level-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.level) as LevelId;
      callbacks.onSelectLevel(id);
    });
  });
}
