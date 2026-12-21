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
 * Rich 16-bit pixel-art Canvas renderer (320x180 internal resolution).
 */
export class TerritoryCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animId: number | null = null;
  private tick = 0;
  private renderState: TerritoryRenderState | null = null;

  private readonly width = 320;
  private readonly height = 180;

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
    const s = this.renderState;

    const disasterOmen = s && !s.isReversalPhase && !s.isFinished ? s.disasterCount : 0;
    const isBrightFuture = s ? s.isReversalPhase || s.isFinished : false;

    this.drawSkyAndClouds(disasterOmen, isBrightFuture);
    this.drawMountains(disasterOmen);
    this.drawMine(s);
    this.drawGround(disasterOmen);

    if (!s) return;

    this.drawCanal(s);
    this.drawFarmsAndWindmill(s);
    this.drawBuildings(s);
    this.drawRoadAndCarriage(s);
    this.drawCitizens(s);
    this.drawWeatherAndParticles(disasterOmen, isBrightFuture);
  }

  private drawSkyAndClouds(disasterOmen: number, isBrightFuture: boolean): void {
    const ctx = this.ctx;
    const bands =
      disasterOmen >= 2
        ? ['#1e1829', '#2b223b', '#382c4d', '#473961']
        : disasterOmen === 1
          ? ['#34415e', '#46567a', '#596d96', '#6e83ad']
          : isBrightFuture
            ? ['#2f80ed', '#4fa3f7', '#7ac1ff', '#b3dcff']
            : ['#3b8beb', '#5ba4f5', '#82bfff', '#b5dcff'];

    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * 26, this.width, 28);
    });

    if (disasterOmen > 0) {
      this.drawCloudLayer(disasterOmen + 2, '#2d263b', '#413854');
    } else {
      ctx.fillStyle = isBrightFuture ? '#fff3a1' : '#fff7c2';
      ctx.fillRect(268, 16, 22, 22);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(271, 19, 16, 16);
      this.drawCloudLayer(3, '#dceeff', '#ffffff');
    }
  }

  private drawCloudLayer(count: number, shadow: string, light: string): void {
    const ctx = this.ctx;
    for (let i = 0; i < count; i++) {
      const x = Math.floor((this.tick * (0.12 + (i % 2) * 0.05) + i * 76) % (this.width + 60)) - 45;
      const y = 14 + (i % 3) * 14;
      ctx.fillStyle = shadow;
      ctx.fillRect(x, y + 4, 42, 8);
      ctx.fillStyle = light;
      ctx.fillRect(x + 2, y, 36, 9);
      ctx.fillRect(x + 8, y - 5, 22, 6);
    }
  }

  private drawMountains(disasterOmen: number): void {
    const farCol = disasterOmen > 0 ? '#323a4d' : '#5b82a6';
    const midCol = disasterOmen > 0 ? '#272e3d' : '#466a8a';
    const snowCol = disasterOmen > 0 ? '#68738a' : '#e6f2ff';

    this.drawTriangle(0, 108, 65, 52, 135, 108, farCol);
    this.drawTriangle(105, 108, 175, 46, 250, 108, farCol);
    this.drawTriangle(54, 62, 65, 52, 77, 62, snowCol);
    this.drawTriangle(162, 57, 175, 46, 189, 57, snowCol);

    this.drawTriangle(180, 110, 255, 40, 330, 110, midCol);
    this.drawTriangle(240, 54, 255, 40, 270, 54, snowCol);

    const treeCol = disasterOmen > 0 ? '#213829' : '#2a6b3b';
    for (let tx = 6; tx < 195; tx += 14) {
      this.drawPine(tx, 104, treeCol);
    }
  }

  private drawPine(x: number, baseY: number, col: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#4a321f';
    ctx.fillRect(x + 3, baseY - 3, 2, 4);
    ctx.fillStyle = col;
    ctx.fillRect(x, baseY - 7, 8, 4);
    ctx.fillRect(x + 1, baseY - 11, 6, 4);
    ctx.fillRect(x + 3, baseY - 14, 2, 3);
  }

  private drawMine(s: TerritoryRenderState | null): void {
    if (!s || !s.usedEventIds.includes('mine')) return;
    const ctx = this.ctx;
    const mineFailed = s.failedEventIds.includes('mine') && !s.isReversalPhase && !s.isFinished;

    if (mineFailed) {
      ctx.fillStyle = '#464a54';
      ctx.fillRect(236, 86, 26, 20);
      ctx.fillStyle = '#6c7280';
      ctx.fillRect(239, 95, 9, 10);
      ctx.fillRect(248, 91, 10, 14);
      return;
    }

    ctx.fillStyle = '#1b1621';
    ctx.fillRect(238, 88, 22, 18);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(236, 86, 3, 20);
    ctx.fillRect(259, 86, 3, 20);
    ctx.fillRect(235, 84, 28, 3);
    ctx.fillStyle = this.tick % 24 < 12 ? '#ffe066' : '#ff9f1c';
    ctx.fillRect(248, 90, 3, 3);
    ctx.fillStyle = '#495057';
    ctx.fillRect(220, 99, 12, 7);
    ctx.fillStyle = s.isReversalPhase ? '#ffd43b' : '#adb5bd';
    ctx.fillRect(222, 96, 8, 3);
    ctx.fillStyle = '#212529';
    ctx.fillRect(221, 105, 3, 2);
    ctx.fillRect(228, 105, 3, 2);

    if (s.isReversalPhase) {
      const sy = 76 - (Math.floor(this.tick * 0.18) % 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(265, sy, 5, 4);
      ctx.fillRect(271, sy - 5, 4, 4);
    }
  }

  private drawGround(disasterOmen: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = disasterOmen >= 2 ? '#4b5e32' : '#57ab46';
    ctx.fillRect(0, 106, this.width, 74);
    ctx.fillStyle = disasterOmen >= 2 ? '#3e4f29' : '#469436';
    ctx.fillRect(0, 134, this.width, 46);
    ctx.fillStyle = disasterOmen >= 2 ? '#334021' : '#3a7d2c';
    ctx.fillRect(0, 160, this.width, 20);

    if (disasterOmen < 2) {
      for (let i = 0; i < 18; i++) {
        const fx = (i * 37 + 11) % this.width;
        const fy = 114 + ((i * 23) % 52);
        ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#ff8fab';
        ctx.fillRect(fx, fy, 2, 2);
      }
    }
  }

  private drawCanal(s: TerritoryRenderState): void {
    if (!s.usedEventIds.includes('irrigate')) return;
    const ctx = this.ctx;
    const failed = s.failedEventIds.includes('irrigate') && !s.isReversalPhase && !s.isFinished;

    if (failed) {
      ctx.fillStyle = '#7a5938';
      ctx.fillRect(0, 114, this.width, 9);
      ctx.fillStyle = '#5c4127';
      for (let x = 6; x < this.width; x += 22) {
        ctx.fillRect(x, 117, 10, 3);
      }
      return;
    }

    ctx.fillStyle = '#247bc7';
    ctx.fillRect(0, 114, this.width, 9);
    ctx.fillStyle = '#4ea8f5';
    ctx.fillRect(0, 114, this.width, 2);
    const shift = Math.floor(this.tick * 0.35) % 16;
    ctx.fillStyle = s.isReversalPhase ? '#fff3a1' : '#bde3ff';
    for (let x = shift; x < this.width; x += 16) {
      ctx.fillRect(x, 118, 6, 1);
    }

    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(148, 112, 18, 13);
    ctx.fillStyle = '#868e96';
    ctx.fillRect(150, 112, 14, 2);
  }

  private drawFarmsAndWindmill(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const foodRatio = s.stats.food / Math.max(1, s.initialStats.food);
    const farmPlots = Math.min(5, 1 + Math.floor(Math.log2(Math.max(1, foodRatio))));

    for (let i = 0; i < farmPlots; i++) {
      const fx = 10 + i * 24;
      const fy = 127;
      ctx.fillStyle = '#7d5027';
      ctx.fillRect(fx, fy, 20, 14);
      ctx.fillStyle = '#e5c158';
      ctx.fillRect(fx + 2, fy + 2, 16, 3);
      ctx.fillRect(fx + 2, fy + 7, 16, 3);
      ctx.fillRect(fx + 2, fy + 11, 16, 2);
    }

    if (foodRatio >= 2.2) {
      const wx = 18;
      const wy = 96;
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(wx, wy, 12, 24);
      ctx.fillStyle = '#c94c4c';
      ctx.fillRect(wx - 1, wy - 5, 14, 5);
      const phase = Math.floor(this.tick * 0.08) % 2;
      ctx.fillStyle = '#f8f9fa';
      if (phase === 0) {
        ctx.fillRect(wx + 5, wy - 12, 2, 28);
        ctx.fillRect(wx - 8, wy + 1, 28, 2);
      } else {
        ctx.fillRect(wx - 3, wy - 7, 18, 2);
        ctx.fillRect(wx + 5, wy - 10, 2, 24);
      }
    }

    if (s.usedEventIds.includes('magicCrop')) {
      const cropFailed =
        s.failedEventIds.includes('magicCrop') && !s.isReversalPhase && !s.isFinished;
      if (cropFailed) {
        ctx.fillStyle = '#246329';
        ctx.fillRect(14, 106, 6, 22);
        ctx.fillRect(20, 102, 14, 6);
        ctx.fillRect(34, 108, 5, 20);
      } else {
        ctx.fillStyle = this.tick % 24 < 12 ? '#69f0ae' : '#ffe066';
        for (let cx = 14; cx < 90; cx += 11) {
          ctx.fillRect(cx, 125, 3, 4);
        }
      }
    }
  }

  private drawBuildings(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const popRatio = s.stats.population / Math.max(1, s.initialStats.population);
    const wealthRatio = s.stats.wealth / Math.max(1, s.initialStats.wealth);
    const secRatio = s.stats.security / Math.max(1, s.initialStats.security);

    const houses = Math.min(6, 1 + Math.floor(Math.log2(Math.max(1, popRatio))));
    for (let i = 0; i < houses; i++) {
      const hx = 44 + i * 26;
      const hy = i % 2 === 0 ? 88 : 92;
      ctx.fillStyle = '#f0e4cc';
      ctx.fillRect(hx, hy, 18, 16);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(hx, hy, 18, 2);
      ctx.fillStyle = i >= 3 ? '#d94e4e' : '#b56538';
      ctx.fillRect(hx - 2, hy - 5, 22, 6);
      ctx.fillRect(hx + 2, hy - 8, 14, 3);
      ctx.fillStyle = '#4a3222';
      ctx.fillRect(hx + 3, hy + 8, 5, 8);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(hx + 11, hy + 5, 4, 4);
      const smokeY = hy - 12 - (Math.floor(this.tick * 0.12 + i * 3) % 6);
      ctx.fillStyle = 'rgba(240, 244, 255, 0.65)';
      ctx.fillRect(hx + 13, smokeY, 3, 3);
    }

    if (s.usedEventIds.includes('academy')) {
      const acadFailed =
        s.failedEventIds.includes('academy') && !s.isReversalPhase && !s.isFinished;
      ctx.fillStyle = '#e6ecf5';
      ctx.fillRect(88, 76, 28, 30);
      ctx.fillStyle = '#3b5bdb';
      ctx.fillRect(85, 70, 34, 6);
      if (!acadFailed) {
        ctx.fillStyle = '#3b5bdb';
        ctx.fillRect(98, 60, 8, 10);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(101, 64, 3, 4);
      }
    }

    if (s.usedEventIds.includes('guild')) {
      const guildFailed =
        s.failedEventIds.includes('guild') && !s.isReversalPhase && !s.isFinished;
      ctx.fillStyle = guildFailed ? '#594238' : '#8c5530';
      ctx.fillRect(156, 80, 28, 26);
      ctx.fillStyle = guildFailed ? '#3d2c24' : '#c93b3b';
      ctx.fillRect(153, 74, 34, 6);
      if (!guildFailed) {
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(167, 86, 6, 6);
      }
    }

    const merchantUsed = s.usedEventIds.includes('merchant');
    const merchantFailed =
      s.failedEventIds.includes('merchant') && !s.isReversalPhase && !s.isFinished;
    if (wealthRatio >= 2.5 || (merchantUsed && !merchantFailed)) {
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(216, 76, 24, 30);
      ctx.fillStyle = '#d94e4e';
      ctx.fillRect(213, 70, 30, 6);
      if (merchantUsed) {
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(194, 92, 18, 5);
        ctx.fillStyle = '#fff3cd';
        ctx.fillRect(196, 97, 14, 9);
      }
    } else if (merchantFailed) {
      ctx.fillStyle = '#6e5840';
      ctx.fillRect(202, 98, 9, 8);
      ctx.fillRect(213, 100, 7, 6);
    }

    const patrolUsed = s.usedEventIds.includes('patrol');
    const patrolFailed =
      s.failedEventIds.includes('patrol') && !s.isReversalPhase && !s.isFinished;
    if (secRatio >= 2 || (patrolUsed && !patrolFailed)) {
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(268, 62, 38, 44);
      ctx.fillStyle = '#868e96';
      ctx.fillRect(266, 56, 8, 6);
      ctx.fillRect(283, 52, 8, 10);
      ctx.fillRect(300, 56, 8, 6);
      ctx.fillStyle = '#495057';
      ctx.fillRect(282, 88, 10, 18);
      const wave = Math.sin(this.tick * 0.14) > 0 ? 1 : 0;
      ctx.fillStyle = '#e03131';
      ctx.fillRect(288, 40 + wave, 11, 7);
      ctx.fillStyle = '#212529';
      ctx.fillRect(286, 40, 2, 12);
    } else if (patrolFailed) {
      ctx.fillStyle = '#3b3b42';
      ctx.fillRect(274, 92, 18, 14);
      const smokeY = 82 - (Math.floor(this.tick * 0.2) % 8);
      ctx.fillStyle = '#6c757d';
      ctx.fillRect(280, smokeY, 6, 5);
    }

    if (s.usedEventIds.includes('festival')) {
      const festFailed =
        s.failedEventIds.includes('festival') && !s.isReversalPhase && !s.isFinished;
      if (!festFailed) {
        ctx.fillStyle = '#ff6b35';
        ctx.fillRect(128, 124, 8, 6);
        ctx.fillStyle = this.tick % 16 < 8 ? '#ffd166' : '#ff4d4d';
        ctx.fillRect(130, 118, 4, 6);
        ctx.fillStyle = '#ff8fab';
        ctx.fillRect(114, 90, 4, 10);
        ctx.fillStyle = '#72efdd';
        ctx.fillRect(144, 90, 4, 10);
      }
    }
  }

  private drawRoadAndCarriage(s: TerritoryRenderState): void {
    if (!s.usedEventIds.includes('road')) return;
    const ctx = this.ctx;
    const roadFailed = s.failedEventIds.includes('road') && !s.isReversalPhase && !s.isFinished;

    if (roadFailed) {
      ctx.fillStyle = '#7a5c3e';
      ctx.fillRect(0, 144, 148, 14);
      ctx.fillStyle = '#5c442c';
      ctx.fillRect(20, 146, 12, 5);
      ctx.fillRect(68, 150, 16, 4);
      ctx.fillRect(116, 145, 10, 6);
      return;
    }

    ctx.fillStyle = '#8f98a6';
    ctx.fillRect(0, 144, this.width, 15);
    ctx.fillStyle = '#bcc5d4';
    ctx.fillRect(0, 144, this.width, 2);
    ctx.fillStyle = '#68707d';
    for (let rx = 4; rx < this.width; rx += 14) {
      ctx.fillRect(rx, 148, 9, 4);
      ctx.fillRect(rx + 6, 153, 8, 4);
    }

    const cx = (Math.floor(this.tick * 0.65) % (this.width + 40)) - 30;
    ctx.fillStyle = '#6e4219';
    ctx.fillRect(cx, 134, 18, 9);
    ctx.fillStyle = '#e6c28b';
    ctx.fillRect(cx + 2, 130, 14, 4);
    ctx.fillStyle = '#212529';
    ctx.fillRect(cx + 2, 142, 4, 4);
    ctx.fillRect(cx + 12, 142, 4, 4);
    ctx.fillStyle = '#8c5a32';
    ctx.fillRect(cx + 20, 136, 8, 5);
    ctx.fillRect(cx + 26, 133, 3, 4);
  }

  private drawCitizens(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const popRatio = s.stats.population / Math.max(1, s.initialStats.population);
    const citizenCount = Math.min(8, 2 + Math.floor(Math.log2(Math.max(1, popRatio))));

    for (let i = 0; i < citizenCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 0.25 + (i % 3) * 0.08;
      const rawX = (this.tick * speed * dir + i * 43 + 5000) % this.width;
      const x = Math.floor(rawX);
      const y = 136 + (i % 2) * 20;
      const colors = ['#4dabf7', '#ff8787', '#ffd43b', '#69db7c'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 3, 5);
      ctx.fillStyle = '#ffd8a8';
      ctx.fillRect(x, y - 3, 3, 3);
    }
  }

  private drawWeatherAndParticles(disasterOmen: number, isBrightFuture: boolean): void {
    const ctx = this.ctx;

    if (disasterOmen >= 2) {
      ctx.fillStyle = 'rgba(180, 200, 255, 0.45)';
      for (let i = 0; i < 18; i++) {
        const rx = (i * 23 + this.tick * 2) % this.width;
        const ry = (i * 31 + this.tick * 5) % this.height;
        ctx.fillRect(rx, ry, 1, 5);
      }
      if (this.tick % 140 < 4) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    if (isBrightFuture) {
      for (let i = 0; i < 10; i++) {
        const sx = (i * 37 + Math.floor(this.tick * 0.5)) % this.width;
        const sy = 16 + ((i * 19 + Math.floor(this.tick * 0.25)) % 92);
        if ((this.tick + i * 7) % 24 < 12) {
          ctx.fillStyle = '#fff9b0';
          ctx.fillRect(sx, sy, 3, 3);
        }
      }
    }
  }

  private drawTriangle(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    color: string
  ): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }
}
