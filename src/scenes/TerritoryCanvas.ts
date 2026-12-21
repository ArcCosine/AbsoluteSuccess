import type { TerritoryStats } from '../core/types';

export interface TerritoryRenderState {
  stats: TerritoryStats;
  initialStats: TerritoryStats;
  disasterCount: number;
  isReversalPhase: boolean;
  isFinished: boolean;
  usedEventIds: string[];
  failedEventIds: string[];
}

/**
 * Pixel-art style Canvas renderer for the territory view.
 * Draws a low-resolution pixel grid (160x90) scaled crisply for retro aesthetics.
 */
export class TerritoryCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animId: number | null = null;
  private tick = 0;
  private renderState: TerritoryRenderState | null = null;

  private readonly width = 160;
  private readonly height = 90;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
  }

  setState(state: TerritoryRenderState): void {
    this.renderState = state;
  }

  start(): void {
    if (this.animId !== null) return;
    const loop = () => {
      this.tick++;
      this.draw();
      this.animId = window.requestAnimationFrame(loop);
    };
    this.animId = window.requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.animId !== null) {
      window.cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const s = this.renderState;

    const disasterOmen = s && !s.isReversalPhase && !s.isFinished ? s.disasterCount : 0;
    const isBrightFuture = s ? s.isReversalPhase || s.isFinished : false;

    // Sky
    if (disasterOmen >= 2) {
      ctx.fillStyle = '#2d243b';
    } else if (disasterOmen === 1) {
      ctx.fillStyle = '#475577';
    } else if (isBrightFuture) {
      ctx.fillStyle = '#4fa8ff';
    } else {
      ctx.fillStyle = '#6ec2ff';
    }
    ctx.fillRect(0, 0, this.width, 58);

    // Sun / Storm Clouds
    if (disasterOmen > 0) {
      this.drawClouds(disasterOmen, '#3b334f');
    } else {
      ctx.fillStyle = isBrightFuture ? '#ffe875' : '#fff3a8';
      ctx.fillRect(130, 10, 14, 14);
      this.drawClouds(2, '#ffffff');
    }

    // Distant Mountains
    ctx.fillStyle = disasterOmen > 0 ? '#3f495e' : '#5e88a6';
    this.drawTriangle(0, 58, 45, 32, 90, 58);
    this.drawTriangle(60, 58, 110, 26, 160, 58);

    // Mine Shaft in the right mountain (when 'mine' policy was executed)
    if (s && s.usedEventIds.includes('mine')) {
      const mineFailed = s.failedEventIds.includes('mine') && !s.isReversalPhase && !s.isFinished;
      if (mineFailed) {
        // Collapsed / blocked mine entrance
        ctx.fillStyle = '#4a4e59';
        ctx.fillRect(102, 46, 14, 12);
        ctx.fillStyle = '#6c7280';
        ctx.fillRect(104, 51, 5, 5);
        ctx.fillRect(109, 49, 5, 7);
      } else {
        // Lit mine entrance with wooden frame & ore sparkle
        ctx.fillStyle = '#221c26';
        ctx.fillRect(103, 47, 12, 11);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(102, 46, 2, 12);
        ctx.fillRect(114, 46, 2, 12);
        ctx.fillRect(102, 45, 14, 2);
        // Glowing lantern / treasure shimmer
        ctx.fillStyle = (this.tick % 24) < 12 ? '#ffd95a' : '#ffaa33';
        ctx.fillRect(108, 48, 2, 2);
        // Ore cart outside the mine
        ctx.fillStyle = '#555e6e';
        ctx.fillRect(94, 53, 6, 4);
        ctx.fillStyle = s.isReversalPhase ? '#ffe066' : '#c9d1de';
        ctx.fillRect(95, 52, 4, 2);
        // Hot spring steam on reversal
        if (s.isReversalPhase) {
          const steamY = 40 - (Math.floor(this.tick * 0.15) % 6);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.fillRect(117, steamY, 3, 3);
          ctx.fillRect(120, steamY - 3, 2, 2);
        }
      }
    }

    // Ground
    ctx.fillStyle = disasterOmen >= 2 ? '#546638' : '#57a846';
    ctx.fillRect(0, 58, this.width, 32);
    ctx.fillStyle = '#428735';
    ctx.fillRect(0, 78, this.width, 12);

    if (!s) return;

    // Grand Canal (when 'irrigate' policy was executed)
    const irrigateUsed = s.usedEventIds.includes('irrigate');
    const irrigateFailed = s.failedEventIds.includes('irrigate') && !s.isReversalPhase && !s.isFinished;
    if (irrigateUsed) {
      if (irrigateFailed) {
        // Flooded muddy canal
        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(0, 61, this.width, 5);
        ctx.fillStyle = '#5e4329';
        for (let wx = 4; wx < this.width; wx += 14) {
          ctx.fillRect(wx, 62, 6, 2);
        }
      } else {
        // Sparkling blue grand irrigation canal with animated ripples
        ctx.fillStyle = '#2d8bd6';
        ctx.fillRect(0, 61, this.width, 5);
        ctx.fillStyle = '#58b4ff';
        ctx.fillRect(0, 61, this.width, 1);
        const rippleShift = Math.floor(this.tick * 0.25) % 12;
        ctx.fillStyle = s.isReversalPhase ? '#fff2a6' : '#a8deff';
        for (let wx = rippleShift; wx < this.width; wx += 12) {
          ctx.fillRect(wx, 63, 4, 1);
        }
      }
    }

    // Road / Highway (when 'road' policy was executed)
    const roadUsed = s.usedEventIds.includes('road');
    const roadFailed = s.failedEventIds.includes('road') && !s.isReversalPhase && !s.isFinished;
    if (roadUsed) {
      if (roadFailed) {
        // Half-built bumpy dirt road
        ctx.fillStyle = '#7a5c3e';
        ctx.fillRect(0, 72, 72, 7);
        ctx.fillStyle = '#5c442c';
        ctx.fillRect(10, 73, 6, 3);
        ctx.fillRect(34, 75, 8, 2);
        ctx.fillRect(58, 72, 5, 4);
      } else {
        // Paved stone highway across the territory
        ctx.fillStyle = '#8f98a6';
        ctx.fillRect(0, 72, this.width, 8);
        ctx.fillStyle = '#b4bdcc';
        ctx.fillRect(0, 72, this.width, 1);
        ctx.fillStyle = '#6b7380';
        for (let rx = 2; rx < this.width; rx += 8) {
          ctx.fillRect(rx, 74, 5, 2);
          ctx.fillRect(rx + 3, 77, 4, 2);
        }
        // Moving carriage along the paved highway
        const cartX = Math.floor(this.tick * 0.45) % (this.width + 16) - 12;
        ctx.fillStyle = '#6e4219';
        ctx.fillRect(cartX, 67, 10, 5);
        ctx.fillStyle = '#d9b382';
        ctx.fillRect(cartX + 1, 65, 8, 2);
        ctx.fillStyle = '#2b2b2b';
        ctx.fillRect(cartX + 1, 71, 2, 2);
        ctx.fillRect(cartX + 7, 71, 2, 2);
      }
    }

    // Growth ratios
    const wealthRatio = s.stats.wealth / Math.max(1, s.initialStats.wealth);
    const popRatio = s.stats.population / Math.max(1, s.initialStats.population);
    const foodRatio = s.stats.food / Math.max(1, s.initialStats.food);
    const secRatio = s.stats.security / Math.max(1, s.initialStats.security);

    // Farms (Food)
    const farmPlots = Math.min(5, 1 + Math.floor(Math.log2(Math.max(1, foodRatio))));
    for (let i = 0; i < farmPlots; i++) {
      const fx = 8 + i * 14;
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(fx, 66, 11, 8);
      ctx.fillStyle = '#e5c158';
      ctx.fillRect(fx + 1, 67, 9, 2);
      ctx.fillRect(fx + 1, 71, 9, 2);
    }

    // Houses (Population)
    const houses = Math.min(6, 1 + Math.floor(Math.log2(Math.max(1, popRatio))));
    for (let i = 0; i < houses; i++) {
      const hx = 22 + i * 16;
      const hy = i % 2 === 0 ? 48 : 51;
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(hx, hy, 10, 9);
      ctx.fillStyle = i >= 3 ? '#d94e4e' : '#a86434';
      ctx.fillRect(hx - 1, hy - 3, 12, 3);
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(hx + 4, hy + 4, 3, 5);
    }

    // Market / Gold Tower (Wealth)
    if (wealthRatio >= 2.5) {
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(118, 42, 14, 16);
      ctx.fillStyle = '#d94e4e';
      ctx.fillRect(116, 39, 18, 3);
    }

    // Castle / Walls (Security)
    if (secRatio >= 2) {
      ctx.fillStyle = '#9aa7b8';
      ctx.fillRect(136, 34, 18, 24);
      ctx.fillStyle = '#6c7a89';
      ctx.fillRect(136, 31, 4, 3);
      ctx.fillRect(143, 31, 4, 3);
      ctx.fillRect(150, 31, 4, 3);
      // Flag
      const wave = Math.sin(this.tick * 0.12) > 0 ? 1 : 0;
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(145, 24 + wave, 6, 4);
      ctx.fillStyle = '#333';
      ctx.fillRect(144, 24, 1, 7);
    }

    // Reversal / Finish Sparkles
    if (isBrightFuture) {
      for (let i = 0; i < 6; i++) {
        const sx = (i * 29 + Math.floor(this.tick * 0.4)) % this.width;
        const sy = 12 + ((i * 17 + Math.floor(this.tick * 0.2)) % 42);
        if ((this.tick + i * 7) % 20 < 10) {
          ctx.fillStyle = '#fff9b0';
          ctx.fillRect(sx, sy, 2, 2);
        }
      }
    }
  }

  private drawClouds(count: number, color: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const offset = Math.floor(this.tick * 0.15 + i * 48) % (this.width + 30) - 20;
      const y = 8 + (i % 2) * 9;
      ctx.fillRect(offset, y, 22, 6);
      ctx.fillRect(offset + 4, y - 3, 14, 3);
    }
  }

  private drawTriangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }
}
