import './style.css';
import { audio } from './core/audio';
import { ALL_ENDING_IDS, getEndingGalleryRank } from './core/endings';
import { advanceTurn, applyPolicyChoice, createNewGame } from './core/gameState';
import { i18n, SUPPORTED_LOCALES, type LocaleCode } from './core/i18n';
import {
  buildShareText,
  downloadBlob,
  generateResultCardPng,
  getShareUrls,
  nativeShare,
} from './core/share';
import { loadSaveData, saveSaveData } from './core/storage';
import type { GameState, SaveData, StatKey } from './core/types';
import { FLAG_ICONS, SHARE_ICONS, SOUND_ICONS } from './ui/icons';

const STAT_ICONS: Record<StatKey, string> = {
  wealth: '💰',
  population: '🏠',
  food: '🌾',
  security: '🛡️',
  fame: '👑',
};
import { TerritoryCanvas } from './scenes/TerritoryCanvas';

type Screen =
  | 'title'
  | 'game'
  | 'result'
  | 'encyclopedia'
  | 'settings'
  | 'howToPlay';

class App {
  private root: HTMLElement;
  private screen: Screen = 'title';
  private save: SaveData;
  private game: GameState | null = null;
  private territoryCanvas: TerritoryCanvas | null = null;
  private focusIndex = 0;
  private keyboardActive = false;
  private bgmDelayTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.save = loadSaveData();
    audio.setVolumes(this.save.bgmVolume, this.save.seVolume);
    audio.setMuted(this.save.muted);
    this.bindKeyboard();
  }

  async init(): Promise<void> {
    await i18n.load(this.save.locale);
    this.render();
  }

  private isSoundOn(): boolean {
    return !this.save.muted && (this.save.bgmVolume > 0 || this.save.seVolume > 0);
  }

  private syncSoundFab(btn: HTMLButtonElement): void {
    const soundOn = this.isSoundOn();
    const label = soundOn ? i18n.t('soundToggleOn') : i18n.t('soundToggleOff');
    btn.classList.toggle('sound-on', soundOn);
    btn.classList.toggle('sound-off', !soundOn);
    btn.setAttribute('aria-pressed', String(soundOn));
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.innerHTML = `${soundOn ? SOUND_ICONS.on : SOUND_ICONS.off}<span class="sound-fab-dot" aria-hidden="true"></span>`;
  }

  private toggleSound(btn?: HTMLButtonElement | null): void {
    const nextSoundOn = !this.isSoundOn();
    if (nextSoundOn) {
      this.save.muted = false;
      if (this.save.bgmVolume <= 0 && this.save.seVolume <= 0) {
        this.save.bgmVolume = 0.5;
        this.save.seVolume = 0.7;
        audio.setVolumes(this.save.bgmVolume, this.save.seVolume);
      }
      audio.setMuted(false);
      audio.unlock();
      audio.playSe('select');
      if (this.screen === 'game' && this.game) {
        this.updateBgmForGame(0);
      }
    } else {
      this.save.muted = true;
      audio.setMuted(true);
    }
    saveSaveData(this.save);
    if (btn) {
      this.syncSoundFab(btn);
    }
  }

  private bindKeyboard(): void {
    window.addEventListener('pointerdown', () => {
      if (this.keyboardActive) {
        this.keyboardActive = false;
        this.root
          .querySelectorAll<HTMLButtonElement>('button.nav-item.focused')
          .forEach((btn) => btn.classList.remove('focused'));
      }
    });

    window.addEventListener('keydown', (e) => {
      audio.unlock();
      const items = Array.from(this.root.querySelectorAll<HTMLButtonElement>('button.nav-item'));
      if (items.length === 0) return;

      const key = e.key;
      if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'j' || key === 'l') {
        e.preventDefault();
        if (!this.keyboardActive) {
          this.keyboardActive = true;
          this.focusIndex = 0;
        } else {
          this.focusIndex = (this.focusIndex + 1) % items.length;
        }
        this.updateFocusHighlight(items);
      } else if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'k' || key === 'h') {
        e.preventDefault();
        if (!this.keyboardActive) {
          this.keyboardActive = true;
          this.focusIndex = items.length - 1;
        } else {
          this.focusIndex = (this.focusIndex - 1 + items.length) % items.length;
        }
        this.updateFocusHighlight(items);
      } else if (key === 'Enter' || key === ' ') {
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.classList.contains('sound-fab'))) return;
        e.preventDefault();
        this.keyboardActive = true;
        const target = items[this.focusIndex] ?? items[0];
        target?.click();
      } else if (key === 'Escape') {
        if (this.screen === 'game') {
          this.goTo('settings');
        } else if (this.screen !== 'title') {
          this.goTo(this.game && !this.game.ending ? 'game' : 'title');
        }
      }
    });
  }

  private updateFocusHighlight(items: HTMLButtonElement[]): void {
    items.forEach((btn, idx) => {
      btn.classList.toggle('focused', idx === this.focusIndex);
    });
  }

  private goTo(screen: Screen): void {
    this.screen = screen;
    this.focusIndex = 0;
    this.render();
  }

  private clearBgmDelay(): void {
    if (this.bgmDelayTimer !== null) {
      window.clearTimeout(this.bgmDelayTimer);
      this.bgmDelayTimer = null;
    }
  }

  private updateBgmForGame(delayMs = 0): void {
    this.clearBgmDelay();
    if (!this.game) return;
    if (this.screen === 'result' && this.game.ending) {
      audio.playJingle();
      return;
    }
    const targetTrack = this.game.bgmMood;
    if (delayMs > 0) {
      audio.stopBgm();
      this.bgmDelayTimer = window.setTimeout(() => {
        this.bgmDelayTimer = null;
        if (this.screen === 'game' && this.game) {
          audio.playBgm(targetTrack);
        }
      }, delayMs);
    } else {
      audio.playBgm(targetTrack);
    }
  }

  private startGame(): void {
    audio.unlock();
    audio.playSe('select');
    this.game = createNewGame();
    this.goTo('game');
    this.updateBgmForGame(0);
  }

  private choosePolicy(index: number): void {
    if (!this.game) return;
    audio.unlock();
    this.game = applyPolicyChoice(this.game, index, this.save.unlockedEndings);
    const outcome = this.game.lastTurnResult?.outcome ?? 'success';
    audio.playSe(outcome);

    if (this.game.ending) {
      const fame = this.game.stats.fame;
      if (fame > this.save.highScore) {
        this.save.highScore = fame;
      }
      if (!this.save.unlockedEndings.includes(this.game.ending.id)) {
        this.save.unlockedEndings.push(this.game.ending.id);
      }
      saveSaveData(this.save);
    }
    // Option B: switch BGM right on outcome, after ~400ms so outcome SE plays cleanly first
    this.updateBgmForGame(400);

    this.focusIndex = 0;
    this.render();
  }

  private nextTurnOrResult(): void {
    if (!this.game) return;
    this.clearBgmDelay();
    audio.playSe('select');
    if (this.game.ending) {
      this.goTo('result');
      audio.playJingle();
      return;
    }
    this.game = advanceTurn(this.game);
    this.updateBgmForGame(0);
    this.focusIndex = 0;
    this.render();
  }

  private render(): void {
    this.territoryCanvas?.stop();
    this.territoryCanvas = null;

    if (this.screen === 'title') {
      audio.playBgm('title');
      this.renderTitle();
    } else if (this.screen === 'game') {
      this.renderGame();
    } else if (this.screen === 'result') {
      this.renderResult();
    } else if (this.screen === 'encyclopedia') {
      this.renderEncyclopedia();
    } else if (this.screen === 'settings') {
      this.renderSettings();
    } else if (this.screen === 'howToPlay') {
      this.renderHowToPlay();
    }

    const items = Array.from(this.root.querySelectorAll<HTMLButtonElement>('button.nav-item'));
    if (items.length > 0 && this.keyboardActive) {
      this.focusIndex = Math.min(this.focusIndex, items.length - 1);
      this.updateFocusHighlight(items);
    }
  }

  private renderTitle(): void {
    this.root.innerHTML = `
      <div class="card title-screen" style="max-width: 640px;">
        <div class="title-hero-wrap">
          <img class="title-hero-img" src="./images/title-hero.jpg" alt="${i18n.t('gameTitle')}" />
        </div>
        <h1>${i18n.t('gameTitle')}</h1>
        <p class="subtitle">${i18n.t('subtitle')}</p>
        <p class="subtitle" style="font-size: 0.82rem;">${i18n.t('soundNotice')}</p>
        <div class="stat-box" style="flex-direction: row; justify-content: center;">
          <span>${i18n.t('unlockedEndings')}: <strong>${this.save.unlockedEndings.length}/${ALL_ENDING_IDS.length}</strong></span>
        </div>
        <div class="btn-group">
          <button class="nav-item primary" data-action="start">${i18n.t('start')}</button>
          <button class="nav-item" data-action="encyclopedia">${i18n.t('encyclopedia')}</button>
          <button class="nav-item" data-action="howToPlay">${i18n.t('howToPlay')}</button>
          <button class="nav-item" data-action="settings">${i18n.t('settings')}</button>
        </div>
        <div class="lang-links" aria-label="${i18n.t('language')}">
          ${SUPPORTED_LOCALES.map(
            (loc) => `
            <button type="button" class="lang-link ${this.save.locale === loc.code ? 'active' : ''}" data-title-locale="${loc.code}">
              ${FLAG_ICONS[loc.code]}<span>${loc.label}</span>
            </button>
          `
          ).join('')}
        </div>
        <p class="subtitle" style="font-size: 0.78rem; margin-top: 4px;">© 2026 Kindness / ArcCosine</p>
      </div>
      <div class="controls-hint">${i18n.t('controlsHint')}</div>
    `;

    this.root.querySelector('[data-action="start"]')?.addEventListener('click', () => {
      this.startGame();
    });
    this.root.querySelector('[data-action="encyclopedia"]')?.addEventListener('click', () => {
      audio.unlock();
      audio.playSe('select');
      this.goTo('encyclopedia');
    });
    this.root.querySelector('[data-action="howToPlay"]')?.addEventListener('click', () => {
      audio.unlock();
      audio.playSe('select');
      this.goTo('howToPlay');
    });
    this.root.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
      audio.unlock();
      audio.playSe('select');
      this.goTo('settings');
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-title-locale]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.titleLocale as LocaleCode;
        if (code === this.save.locale) return;
        this.save.locale = code;
        saveSaveData(this.save);
        await i18n.load(code);
        audio.unlock();
        audio.playSe('select');
        this.render();
      });
    });
  }

  private renderGame(): void {
    if (!this.game) return;
    const g = this.game;
    const data = i18n.getData();
    const s = g.stats;
    const isReversalActive = g.bgmMood === 'reversal';

    let omenHtml = '';
    if (isReversalActive) {
      omenHtml = `<div class="omen-banner reversal">${i18n.t('reversalActive')}</div>`;
    } else if (g.disasterCount >= 2) {
      omenHtml = `<div class="omen-banner">${i18n.t('disasterSevere')}</div>`;
    } else if (g.disasterCount === 1) {
      omenHtml = `<div class="omen-banner">${i18n.t('disasterOmen')}</div>`;
    }

    const hudItems = [
      {
        label: `${STAT_ICONS.wealth} ${data.stats.wealth}`,
        val: i18n.formatWealth(s.wealth),
        delta: g.lastTurnResult?.delta.wealth ?? 0,
        deltaFmt: (v: number) => i18n.formatWealth(v),
      },
      {
        label: `${STAT_ICONS.population} ${data.stats.population}`,
        val: `${i18n.formatNumber(s.population)}${data.stats.peopleUnit}`,
        delta: g.lastTurnResult?.delta.population ?? 0,
        deltaFmt: (v: number) => `${i18n.formatNumber(v)}${data.stats.peopleUnit}`,
      },
      {
        label: `${STAT_ICONS.food} ${data.stats.food}`,
        val: i18n.formatFood(s.food),
        delta: g.lastTurnResult?.delta.food ?? 0,
        deltaFmt: (v: number) => i18n.formatFood(v),
      },
      {
        label: `${STAT_ICONS.security} ${data.stats.security}`,
        val: `${s.security}/100`,
        delta: g.lastTurnResult?.delta.security ?? 0,
        deltaFmt: (v: number) => i18n.formatNumber(v),
      },
      {
        label: `${STAT_ICONS.fame} ${data.stats.fame}`,
        val: `${s.fame}/100`,
        delta: g.lastTurnResult?.delta.fame ?? 0,
        deltaFmt: (v: number) => i18n.formatNumber(v),
      },
    ];

    const hudHtml = hudItems
      .map((item) => {
        const cls = item.delta > 0 ? 'stat-up' : item.delta < 0 ? 'stat-down' : '';
        const deltaBadge =
          item.delta !== 0
            ? `<span class="stat-delta ${item.delta > 0 ? 'pos' : 'neg'}">${item.delta > 0 ? '▲ +' : '▼ '}${item.deltaFmt(item.delta)}</span>`
            : '';
        return `
          <div class="stat-box ${cls}">
            <span class="stat-label">${item.label}</span>
            <span class="stat-val">${item.val}</span>
            ${deltaBadge}
          </div>
        `;
      })
      .join('');

    let bottomHtml = '';
    if (g.lastTurnResult) {
      const r = g.lastTurnResult;
      const ev = data.events[r.eventId];
      const msg = ev[r.messageKey];
      const deltas = [
        { label: data.stats.wealth, val: r.delta.wealth, fmt: (v: number) => i18n.formatWealth(v) },
        { label: data.stats.population, val: r.delta.population, fmt: (v: number) => `${i18n.formatNumber(v)}${data.stats.peopleUnit}` },
        { label: data.stats.food, val: r.delta.food, fmt: (v: number) => i18n.formatFood(v) },
        { label: data.stats.security, val: r.delta.security, fmt: (v: number) => i18n.formatNumber(v) },
        { label: data.stats.fame, val: r.delta.fame, fmt: (v: number) => i18n.formatNumber(v) },
      ].filter((d) => d.val !== 0);

      bottomHtml = `
        <div class="card cushion-box">
          <span class="outcome-badge ${r.outcome}">${ev.title}</span>
          <p>${msg}</p>
          <div class="delta-row">
            ${deltas
              .map((d) => {
                const sign = d.val > 0 ? '+' : '';
                const cls = d.val > 0 ? 'delta-pos' : 'delta-neg';
                return `<span class="${cls}">${d.label}: ${sign}${d.fmt(d.val)}</span>`;
              })
              .join('')}
          </div>
          <button class="nav-item primary" data-action="next">${i18n.t('next')}</button>
        </div>
      `;
    } else {
      bottomHtml = `
        <div class="card" style="display: flex; flex-direction: column; gap: 10px;">
          <div style="font-size: 0.9rem; color: var(--muted);">${i18n.t('choosePolicy')}</div>
          <div class="choices-grid">
            ${g.currentChoices
              .map((ev, idx) => {
                const text = data.events[ev.id];
                const statKeys: StatKey[] = ['wealth', 'population', 'food', 'security', 'fame'];
                const subKeys = statKeys.filter(
                  (k) => k !== ev.primaryAxis && (ev.successDelta[k] ?? 0) > 0
                );
                const mainIconHtml = `<span title="${data.stats[ev.primaryAxis]}">${STAT_ICONS[ev.primaryAxis]}</span>`;
                const subIconsHtml = subKeys
                  .map(
                    (k) =>
                      `<span title="${data.stats[k]}">${STAT_ICONS[k]}</span>`
                  )
                  .join('');
                const upIcons = `${mainIconHtml}${subIconsHtml}`;
                return `
                  <button class="nav-item choice-btn" data-choice="${idx}">
                    <div class="choice-header">
                      <span class="choice-title">${text.title}</span>
                      <span class="choice-icons">${upIcons}</span>
                    </div>
                    <span class="choice-desc">${text.desc}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          <button class="nav-item" data-action="toTitle" style="margin-top: 10px;">${i18n.t('toTitle')}</button>
        </div>
      `;
    }

    const soundOn = this.isSoundOn();
    const soundLabel = soundOn ? i18n.t('soundToggleOn') : i18n.t('soundToggleOff');

    this.root.innerHTML = `
      <div class="card hud">
        ${hudHtml}
        <button class="nav-item" data-action="settings" style="padding: 8px 12px; font-size: 0.85rem;">${i18n.t('settings')}</button>
      </div>
      <div class="canvas-wrap">
        <canvas id="territory-canvas"></canvas>
        ${omenHtml}
      </div>
      ${bottomHtml}
      <div class="controls-hint game-controls-hint">${i18n.t('controlsHint')}</div>
      <button
        type="button"
        class="sound-fab ${soundOn ? 'sound-on' : 'sound-off'}"
        data-action="toggleSound"
        aria-pressed="${soundOn}"
        aria-label="${soundLabel}"
        title="${soundLabel}"
      >${soundOn ? SOUND_ICONS.on : SOUND_ICONS.off}<span class="sound-fab-dot" aria-hidden="true"></span></button>
    `;

    const canvas = this.root.querySelector<HTMLCanvasElement>('#territory-canvas');
    if (canvas) {
      this.territoryCanvas = new TerritoryCanvas(canvas);
      this.territoryCanvas.setState({
        stats: g.stats,
        initialStats: g.initialStats,
        disasterCount: g.disasterCount,
        isReversalPhase: isReversalActive,
        isFinished: Boolean(g.ending),
        usedEventIds: g.usedEventIds,
        failedEventIds: g.failedEventIds,
      });
      this.territoryCanvas.start();
    }

    const soundFab = this.root.querySelector<HTMLButtonElement>('[data-action="toggleSound"]');
    soundFab?.addEventListener('click', () => {
      this.toggleSound(soundFab);
    });
    this.root.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
      audio.playSe('select');
      this.goTo('settings');
    });
    this.root.querySelector('[data-action="toTitle"]')?.addEventListener('click', () => {
      this.clearBgmDelay();
      audio.playSe('select');
      this.game = null;
      this.goTo('title');
    });
    this.root.querySelector('[data-action="next"]')?.addEventListener('click', () => {
      this.nextTurnOrResult();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.choice);
        this.choosePolicy(idx);
      });
    });
  }

  private renderResult(): void {
    if (!this.game || !this.game.ending) return;
    const g = this.game;
    const end = g.ending!;
    const data = i18n.getData();
    const endText = data.endings[end.id];

    const rows = [
      {
        label: data.stats.wealth,
        before: i18n.formatWealth(g.initialStats.wealth),
        after: i18n.formatWealth(g.stats.wealth),
        pct: Math.round(((g.stats.wealth - g.initialStats.wealth) / Math.max(1, g.initialStats.wealth)) * 100),
      },
      {
        label: data.stats.population,
        before: `${i18n.formatNumber(g.initialStats.population)}${data.stats.peopleUnit}`,
        after: `${i18n.formatNumber(g.stats.population)}${data.stats.peopleUnit}`,
        pct: Math.round(((g.stats.population - g.initialStats.population) / Math.max(1, g.initialStats.population)) * 100),
      },
      {
        label: data.stats.food,
        before: i18n.formatFood(g.initialStats.food),
        after: i18n.formatFood(g.stats.food),
        pct: Math.round(((g.stats.food - g.initialStats.food) / Math.max(1, g.initialStats.food)) * 100),
      },
      {
        label: data.stats.security,
        before: `${g.initialStats.security}/100`,
        after: `${g.stats.security}/100`,
        pct: Math.round(((g.stats.security - g.initialStats.security) / Math.max(1, g.initialStats.security)) * 100),
      },
      {
        label: data.stats.fame,
        before: `${g.initialStats.fame}/100`,
        after: `${g.stats.fame}/100`,
        pct: Math.round(((g.stats.fame - g.initialStats.fame) / Math.max(1, g.initialStats.fame)) * 100),
      },
    ];

    this.root.innerHTML = `
      <div class="card center-screen" style="max-width: 680px;">
        <div class="subtitle">${i18n.t('resultTitle')}</div>
        ${end.isNew ? `<div><span class="new-badge">${i18n.t('newEnding')}</span></div>` : ''}
        <h1>${endText.title}</h1>
        <p>${endText.epilogue}</p>
        <div>
          <span class="subtitle">${i18n.t('finalRank')}:</span>
          <span class="rank-badge">${end.rank}</span>
        </div>
        <div class="canvas-wrap" style="max-height: 180px;">
          <canvas id="result-canvas"></canvas>
        </div>
        <div>
          <h2 style="font-size: 1rem; margin-bottom: 6px;">${i18n.t('beforeAfter')}</h2>
          <table class="growth-table">
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td>${r.label}</td>
                  <td class="num">${r.before}</td>
                  <td class="num">→</td>
                  <td class="num"><strong>${r.after}</strong></td>
                  <td class="num delta-pos">+${i18n.formatNumber(r.pct)}%</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <div style="padding-top: 10px;">
          <div class="subtitle" style="font-size: 0.8rem; margin-bottom: 6px;">${i18n.t('shareTitle')}</div>
          <div class="share-row">
            <button class="nav-item share-btn" data-share="x" title="${i18n.t('shareX')}">${SHARE_ICONS.x}<span>X</span></button>
            <button class="nav-item share-btn" data-share="bluesky" title="${i18n.t('shareBluesky')}">${SHARE_ICONS.bluesky}<span>Bluesky</span></button>
            <button class="nav-item share-btn" data-share="facebook" title="${i18n.t('shareFacebook')}">${SHARE_ICONS.facebook}<span>Facebook</span></button>
            <button class="nav-item share-btn" data-share="copy" title="${i18n.t('shareCopy')}">${SHARE_ICONS.copy}<span data-copy-label>${i18n.t('shareCopy')}</span></button>
            <button class="nav-item share-btn" data-share="png" title="${i18n.t('shareSaveImage')}">${SHARE_ICONS.download}<span>PNG</span></button>
            ${typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? `<button class="nav-item share-btn" data-share="native" title="${i18n.t('shareNative')}">${SHARE_ICONS.share}<span>${i18n.t('shareNative')}</span></button>` : ''}
          </div>
        </div>
        <div class="btn-row">
          <button class="nav-item primary" data-action="retry">${i18n.t('retry')}</button>
          <button class="nav-item" data-action="encyclopedia">${i18n.t('encyclopedia')}</button>
          <button class="nav-item" data-action="title">${i18n.t('toTitle')}</button>
        </div>
      </div>
    `;

    const canvas = this.root.querySelector<HTMLCanvasElement>('#result-canvas');
    if (canvas) {
      this.territoryCanvas = new TerritoryCanvas(canvas);
      this.territoryCanvas.setState({
        stats: g.stats,
        initialStats: g.initialStats,
        disasterCount: g.disasterCount,
        isReversalPhase: true,
        isFinished: true,
        usedEventIds: g.usedEventIds,
        failedEventIds: g.failedEventIds,
      });
      this.territoryCanvas.start();
    }

    const shareUrl = window.location.href;
    const shareText = buildShareText(g);
    const urls = getShareUrls(shareText, shareUrl);

    this.root.querySelector('[data-share="x"]')?.addEventListener('click', () => {
      audio.playSe('select');
      window.open(urls.x, '_blank', 'noopener,noreferrer');
    });
    this.root.querySelector('[data-share="bluesky"]')?.addEventListener('click', () => {
      audio.playSe('select');
      window.open(urls.bluesky, '_blank', 'noopener,noreferrer');
    });
    this.root.querySelector('[data-share="facebook"]')?.addEventListener('click', () => {
      audio.playSe('select');
      window.open(urls.facebook, '_blank', 'noopener,noreferrer');
    });
    this.root.querySelector('[data-share="copy"]')?.addEventListener('click', async (e) => {
      audio.playSe('select');
      try {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        const btn = e.currentTarget as HTMLButtonElement;
        const label = btn.querySelector('[data-copy-label]');
        if (label) label.textContent = i18n.t('shareCopied');
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    });
    this.root.querySelector('[data-share="png"]')?.addEventListener('click', async () => {
      audio.playSe('select');
      if (!canvas) return;
      const blob = await generateResultCardPng(canvas, g);
      if (blob) downloadBlob(blob, 'absolute-success-result.png');
    });
    this.root.querySelector('[data-share="native"]')?.addEventListener('click', async () => {
      audio.playSe('select');
      const blob = canvas ? await generateResultCardPng(canvas, g) : null;
      await nativeShare(shareText, shareUrl, blob);
    });

    this.root.querySelector('[data-action="retry"]')?.addEventListener('click', () => {
      this.startGame();
    });
    this.root.querySelector('[data-action="encyclopedia"]')?.addEventListener('click', () => {
      audio.playSe('select');
      this.goTo('encyclopedia');
    });
    this.root.querySelector('[data-action="title"]')?.addEventListener('click', () => {
      audio.playSe('select');
      this.game = null;
      this.goTo('title');
    });
  }

  private renderEncyclopedia(): void {
    const data = i18n.getData();
    const unlockedCount = this.save.unlockedEndings.length;
    const totalCount = ALL_ENDING_IDS.length;
    const pct = Math.round((unlockedCount / totalCount) * 100);
    this.root.innerHTML = `
      <div class="card center-screen" style="max-width: 740px;">
        <h2>${i18n.t('encyclopedia')} (${unlockedCount}/${totalCount} - ${pct}%)</h2>
        <div style="width: 100%; height: 8px; background: #1a2136; border-radius: 999px; overflow: hidden; border: 1px solid #38466b;">
          <div style="width: ${pct}%; height: 100%; background: var(--accent);"></div>
        </div>
        <div class="gallery-grid">
          ${ALL_ENDING_IDS.map((id) => {
            const unlocked = this.save.unlockedEndings.includes(id);
            const end = data.endings[id];
            const rank = getEndingGalleryRank(id);
            const cls = [
              'gallery-item',
              unlocked ? 'unlocked' : '',
              unlocked && id === 'miracle' ? 'miracle' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return `
              <div class="${cls}">
                <div style="font-weight: 700; color: ${unlocked ? 'var(--accent)' : 'var(--muted)'}; margin-bottom: 4px;">
                  <span class="ending-rank-tag">${rank}</span>${unlocked ? end.title : i18n.t('unknownEnding')}
                </div>
                <div style="font-size: 0.8rem; color: var(--muted); line-height: 1.4;">
                  ${unlocked ? end.epilogue : i18n.t('unknownCondition')}
                </div>
                <div style="font-size: 0.74rem; color: ${unlocked ? '#7ee7a8' : '#8da2cf'}; margin-top: 6px; padding-top: 6px; border-top: 1px solid #2e3b5e;">
                  <strong>${i18n.t('conditionLabel')}:</strong> ${end.condition}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <button class="nav-item" data-action="back">${this.game?.ending ? i18n.t('toTitle') : i18n.t('back')}</button>
      </div>
    `;

    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      audio.playSe('select');
      if (this.game?.ending) {
        this.goTo('result');
      } else {
        this.goTo('title');
      }
    });
  }

  private renderSettings(): void {
    const inGame = Boolean(this.game && !this.game.ending);
    this.root.innerHTML = `
      <div class="card center-screen">
        <h2>${i18n.t('settings')}</h2>
        <div class="setting-row">
          <span>${i18n.t('bgmVolume')}</span>
          <input type="range" id="bgm-vol" min="0" max="1" step="0.1" value="${this.save.bgmVolume}" />
        </div>
        <div class="setting-row">
          <span>${i18n.t('seVolume')}</span>
          <input type="range" id="se-vol" min="0" max="1" step="0.1" value="${this.save.seVolume}" />
        </div>
        <div class="btn-group">
          <button class="nav-item primary" data-action="back">${inGame ? i18n.t('resume') : i18n.t('back')}</button>
          ${!inGame ? `<button class="nav-item" data-action="reset" style="border-color: var(--danger); color: #ff9c9c;">${i18n.t('resetSave')}</button>` : ''}
        </div>
      </div>
    `;

    this.root.querySelector<HTMLInputElement>('#bgm-vol')?.addEventListener('input', (e) => {
      this.save.bgmVolume = Number((e.target as HTMLInputElement).value);
      if (this.save.bgmVolume > 0 && this.save.muted) {
        this.save.muted = false;
        audio.setMuted(false);
      }
      audio.setVolumes(this.save.bgmVolume, this.save.seVolume);
      saveSaveData(this.save);
    });

    this.root.querySelector<HTMLInputElement>('#se-vol')?.addEventListener('input', (e) => {
      this.save.seVolume = Number((e.target as HTMLInputElement).value);
      if (this.save.seVolume > 0 && this.save.muted) {
        this.save.muted = false;
        audio.setMuted(false);
      }
      audio.setVolumes(this.save.bgmVolume, this.save.seVolume);
      saveSaveData(this.save);
      audio.playSe('select');
    });

    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      audio.playSe('select');
      this.goTo(inGame ? 'game' : 'title');
    });

    this.root.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
      if (window.confirm(i18n.t('resetConfirm'))) {
        this.save.highScore = 0;
        this.save.unlockedEndings = [];
        saveSaveData(this.save);
        audio.playSe('select');
        this.render();
      }
    });
  }

  private renderHowToPlay(): void {
    this.root.innerHTML = `
      <div class="card center-screen">
        <h2>${i18n.t('howToPlay')}</h2>
        <p style="white-space: pre-line; text-align: left; line-height: 1.7;">${i18n.t('howToPlayBody')}</p>
        <button class="nav-item primary" data-action="back">${i18n.t('back')}</button>
      </div>
    `;
    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      audio.playSe('select');
      this.goTo('title');
    });
  }
}

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  const app = new App(root);
  void app.init();
}
