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
 * Intricate 16-bit pixel-art Canvas renderer (480x270 internal resolution).
 */
export class TerritoryCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animId: number | null = null;
  private tick = 0;
  private renderState: TerritoryRenderState | null = null;

  private readonly width = 480;
  private readonly height = 270;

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
    this.drawMountainsAndForest(disasterOmen);
    this.drawMine(s);
    this.drawGroundAndFoliage(disasterOmen);

    if (!s) return;

    this.drawCanalAndBridge(s);
    this.drawFarmsAndWindmill(s);
    this.drawTownBuildings(s);
    this.drawRoadAndCarriage(s);
    this.drawCitizens(s);
    this.drawWeatherAndParticles(disasterOmen, isBrightFuture);
  }

  private drawSkyAndClouds(disasterOmen: number, isBrightFuture: boolean): void {
    const ctx = this.ctx;
    const bands =
      disasterOmen >= 2
        ? ['#171221', '#221b30', '#2e2440', '#3a2e52', '#473963']
        : disasterOmen === 1
          ? ['#2c3752', '#3a486b', '#495a85', '#5a6e9e', '#6d82b3']
          : isBrightFuture
            ? ['#236cd4', '#3986eb', '#5ba5ff', '#87c3ff', '#b8deff']
            : ['#2f7ae0', '#4893f0', '#69aeff', '#94caff', '#c2e2ff'];

    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * 32, this.width, 34);
    });

    if (disasterOmen > 0) {
      this.drawCloudLayer(disasterOmen + 3, '#251f33', '#362e4a', '#493f63');
    } else {
      // Multi-ring glowing pixel sun
      ctx.fillStyle = isBrightFuture ? 'rgba(255, 240, 150, 0.25)' : 'rgba(255, 248, 190, 0.2)';
      ctx.fillRect(402, 16, 40, 40);
      ctx.fillStyle = '#fff5ad';
      ctx.fillRect(408, 22, 28, 28);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(412, 26, 20, 20);
      this.drawCloudLayer(4, '#c7e2ff', '#eaf4ff', '#ffffff');
    }
  }

  private drawCloudLayer(count: number, shadow: string, mid: string, light: string): void {
    const ctx = this.ctx;
    for (let i = 0; i < count; i++) {
      const speed = 0.1 + (i % 3) * 0.04;
      const x = Math.floor((this.tick * speed + i * 118) % (this.width + 90)) - 70;
      const y = 18 + (i % 3) * 20;
      ctx.fillStyle = shadow;
      ctx.fillRect(x, y + 8, 64, 9);
      ctx.fillStyle = mid;
      ctx.fillRect(x + 3, y + 3, 58, 10);
      ctx.fillStyle = light;
      ctx.fillRect(x + 8, y - 4, 42, 10);
      ctx.fillRect(x + 16, y - 9, 24, 6);
    }
  }

  private drawMountainsAndForest(disasterOmen: number): void {
    const farLight = disasterOmen > 0 ? '#3a4257' : '#6c93b8';
    const farShade = disasterOmen > 0 ? '#2b3242' : '#53789c';
    const midLight = disasterOmen > 0 ? '#2b3140' : '#51799c';
    const midShade = disasterOmen > 0 ? '#1f2430' : '#3d5f7d';
    const snow = disasterOmen > 0 ? '#6e788f' : '#eef6ff';

    // Distant ridge with shaded right slopes
    this.drawShadedMountain(0, 160, 92, 74, 185, 160, farLight, farShade, snow);
    this.drawShadedMountain(145, 160, 248, 64, 355, 160, farLight, farShade, snow);

    // Closer right mountain (hosts mine)
    this.drawShadedMountain(265, 162, 380, 56, 495, 162, midLight, midShade, snow);

    // Layered pine forest along foothills
    const treeDark = disasterOmen > 0 ? '#192b20' : '#1e542c';
    const treeLight = disasterOmen > 0 ? '#243d2d' : '#2d7540';
    for (let tx = 4; tx < 290; tx += 15) {
      const hOffset = (tx * 7) % 6;
      this.drawPine(tx, 158 + (tx % 3), treeDark, treeLight, hOffset);
    }
  }

  private drawShadedMountain(
    x1: number,
    y1: number,
    px: number,
    py: number,
    x2: number,
    y2: number,
    light: string,
    shade: string,
    snow: string
  ): void {
    this.drawTriangle(x1, y1, px, py, px + 8, y2, light);
    this.drawTriangle(px, py, x2, y2, px + 6, y2, shade);
    // Snow cap
    const capX1 = px - Math.round((px - x1) * 0.2);
    const capX2 = px + Math.round((x2 - px) * 0.2);
    const capY = py + Math.round((y1 - py) * 0.2);
    this.drawTriangle(capX1, capY, px, py, capX2, capY, snow);
  }

  private drawPine(x: number, baseY: number, dark: string, light: string, extraH: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#47301d';
    ctx.fillRect(x + 4, baseY - 4, 2, 5);
    ctx.fillStyle = dark;
    ctx.fillRect(x, baseY - 9 - extraH, 10, 5);
    ctx.fillRect(x + 2, baseY - 14 - extraH, 6, 5);
    ctx.fillStyle = light;
    ctx.fillRect(x + 1, baseY - 9 - extraH, 5, 4);
    ctx.fillRect(x + 3, baseY - 18 - extraH, 4, 4);
  }

  private drawMine(s: TerritoryRenderState | null): void {
    if (!s || !s.usedEventIds.includes('mine')) return;
    const ctx = this.ctx;
    const failed = s.failedEventIds.includes('mine') && !s.isReversalPhase && !s.isFinished;

    if (failed) {
      ctx.fillStyle = '#434752';
      ctx.fillRect(352, 128, 38, 28);
      ctx.fillStyle = '#686f7d';
      ctx.fillRect(356, 140, 14, 15);
      ctx.fillRect(370, 134, 16, 21);
      return;
    }

    // Timber-framed mine tunnel with rails & ore piles
    ctx.fillStyle = '#17121c';
    ctx.fillRect(356, 130, 30, 26);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(353, 127, 4, 29);
    ctx.fillRect(385, 127, 4, 29);
    ctx.fillRect(351, 124, 40, 4);
    // Support crossbeam
    ctx.fillStyle = '#6b4220';
    ctx.fillRect(357, 131, 28, 2);
    // Flickering lantern
    ctx.fillStyle = this.tick % 24 < 12 ? '#ffe066' : '#ff9f1c';
    ctx.fillRect(369, 133, 4, 4);
    // Rails
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(322, 154, 38, 2);
    // Ore cart
    ctx.fillStyle = '#495057';
    ctx.fillRect(326, 144, 16, 9);
    ctx.fillStyle = s.isReversalPhase ? '#ffd43b' : '#ced4da';
    ctx.fillRect(328, 140, 12, 4);
    ctx.fillStyle = '#212529';
    ctx.fillRect(328, 152, 4, 3);
    ctx.fillRect(336, 152, 4, 3);

    // Hot spring steam on reversal
    if (s.isReversalPhase) {
      const sy = 114 - (Math.floor(this.tick * 0.2) % 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(396, sy, 7, 5);
      ctx.fillRect(405, sy - 7, 6, 5);
    }
  }

  private drawGroundAndFoliage(disasterOmen: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = disasterOmen >= 2 ? '#45572e' : '#58ad47';
    ctx.fillRect(0, 156, this.width, 114);
    ctx.fillStyle = disasterOmen >= 2 ? '#3a4a26' : '#489638';
    ctx.fillRect(0, 198, this.width, 72);
    ctx.fillStyle = disasterOmen >= 2 ? '#2f3c1e' : '#3a7d2c';
    ctx.fillRect(0, 238, this.width, 32);

    // Grass tufts & flowers
    if (disasterOmen < 2) {
      for (let i = 0; i < 28; i++) {
        const fx = (i * 43 + 13) % this.width;
        const fy = 166 + ((i * 29) % 86);
        ctx.fillStyle = i % 3 === 0 ? '#69c255' : i % 2 === 0 ? '#ffe066' : '#ff8fab';
        ctx.fillRect(fx, fy, 2, 2);
      }
    }
  }

  private drawCanalAndBridge(s: TerritoryRenderState): void {
    if (!s.usedEventIds.includes('irrigate')) return;
    const ctx = this.ctx;
    const failed = s.failedEventIds.includes('irrigate') && !s.isReversalPhase && !s.isFinished;

    if (failed) {
      ctx.fillStyle = '#755535';
      ctx.fillRect(0, 168, this.width, 14);
      ctx.fillStyle = '#593e24';
      for (let x = 8; x < this.width; x += 26) {
        ctx.fillRect(x, 173, 14, 4);
      }
      return;
    }

    // Stone canal embankments
    ctx.fillStyle = '#868e96';
    ctx.fillRect(0, 166, this.width, 2);
    ctx.fillRect(0, 182, this.width, 2);
    // Flowing water
    ctx.fillStyle = '#2274bd';
    ctx.fillRect(0, 168, this.width, 14);
    ctx.fillStyle = '#4da6f5';
    ctx.fillRect(0, 168, this.width, 3);
    const shift = Math.floor(this.tick * 0.45) % 22;
    ctx.fillStyle = s.isReversalPhase ? '#fff3a1' : '#c2e5ff';
    for (let x = shift; x < this.width; x += 22) {
      ctx.fillRect(x, 174, 8, 1);
      ctx.fillRect((x + 11) % this.width, 178, 5, 1);
    }

    // Sailboat gliding on the canal
    const boatX = (Math.floor(this.tick * 0.3) % (this.width + 40)) - 20;
    ctx.fillStyle = '#7d4e2d';
    ctx.fillRect(boatX, 172, 14, 5);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(boatX + 5, 162, 6, 9);
    ctx.fillStyle = '#d94e4e';
    ctx.fillRect(boatX + 4, 160, 4, 2);

    // Arched stone bridge with railings
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(216, 163, 28, 22);
    ctx.fillStyle = '#dee2e6';
    ctx.fillRect(216, 163, 28, 3);
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(218, 166, 4, 16);
    ctx.fillRect(238, 166, 4, 16);
  }

  private drawFarmsAndWindmill(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const foodRatio = s.stats.food / Math.max(1, s.initialStats.food);
    const farmPlots = Math.min(5, 1 + Math.floor(Math.log2(Math.max(1, foodRatio))));

    for (let i = 0; i < farmPlots; i++) {
      const fx = 12 + i * 34;
      const fy = 190;
      // Wooden fence border
      ctx.fillStyle = '#6b4220';
      ctx.fillRect(fx - 1, fy - 1, 30, 22);
      ctx.fillStyle = '#7d5027';
      ctx.fillRect(fx, fy, 28, 20);
      // Wheat rows swaying slightly
      const sway = Math.sin(this.tick * 0.08 + i) > 0 ? 1 : 0;
      ctx.fillStyle = '#e5c158';
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(fx + 2 + sway, fy + 2 + r * 4, 23, 2);
      }
    }

    // Detailed Windmill
    if (foodRatio >= 2.2) {
      const wx = 26;
      const wy = 140;
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(wx, wy, 18, 38);
      ctx.fillStyle = '#d4c3a3';
      ctx.fillRect(wx + 12, wy, 6, 38);
      ctx.fillStyle = '#c94c4c';
      ctx.fillRect(wx - 2, wy - 7, 22, 7);
      ctx.fillRect(wx + 2, wy - 11, 14, 4);
      // Door
      ctx.fillStyle = '#4a3222';
      ctx.fillRect(wx + 6, wy + 26, 6, 12);

      // Rotating lattice blades
      const phase = Math.floor(this.tick * 0.07) % 2;
      ctx.fillStyle = '#f8f9fa';
      if (phase === 0) {
        ctx.fillRect(wx + 8, wy - 20, 3, 44);
        ctx.fillRect(wx - 12, wy + 1, 44, 3);
      } else {
        ctx.fillRect(wx - 5, wy - 12, 28, 3);
        ctx.fillRect(wx + 8, wy - 16, 3, 36);
      }
    }

    // Magic Crop ('magicCrop')
    if (s.usedEventIds.includes('magicCrop')) {
      const cropFailed =
        s.failedEventIds.includes('magicCrop') && !s.isReversalPhase && !s.isFinished;
      if (cropFailed) {
        ctx.fillStyle = '#246329';
        ctx.fillRect(20, 158, 8, 34);
        ctx.fillRect(28, 152, 20, 8);
        ctx.fillRect(48, 160, 7, 32);
      } else {
        ctx.fillStyle = this.tick % 24 < 12 ? '#69f0ae' : '#ffe066';
        for (let cx = 16; cx < 140; cx += 15) {
          ctx.fillRect(cx, 187, 4, 5);
        }
      }
    }
  }

  private drawTownBuildings(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const popRatio = s.stats.population / Math.max(1, s.initialStats.population);
    const wealthRatio = s.stats.wealth / Math.max(1, s.initialStats.wealth);
    const secRatio = s.stats.security / Math.max(1, s.initialStats.security);

    // Timber-framed Cottages & Houses
    const houses = Math.min(6, 1 + Math.floor(Math.log2(Math.max(1, popRatio))));
    for (let i = 0; i < houses; i++) {
      const hx = 64 + i * 38;
      const hy = i % 2 === 0 ? 130 : 136;
      // Walls + shadow side
      ctx.fillStyle = '#f2e6cf';
      ctx.fillRect(hx, hy, 26, 24);
      ctx.fillStyle = '#d9cab0';
      ctx.fillRect(hx + 20, hy, 6, 24);
      // Timber beams
      ctx.fillStyle = '#795548';
      ctx.fillRect(hx, hy, 26, 2);
      ctx.fillRect(hx + 12, hy, 2, 24);
      // Shingled roof
      ctx.fillStyle = i >= 3 ? '#c93b3b' : '#b56538';
      ctx.fillRect(hx - 3, hy - 7, 32, 7);
      ctx.fillRect(hx + 2, hy - 12, 22, 5);
      ctx.fillRect(hx + 7, hy - 15, 12, 3);
      // Door & warm glowing window
      ctx.fillStyle = '#4a3222';
      ctx.fillRect(hx + 4, hy + 13, 6, 11);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(hx + 16, hy + 7, 6, 6);
      // Chimney & drifting smoke
      ctx.fillStyle = '#6c757d';
      ctx.fillRect(hx + 20, hy - 14, 4, 6);
      const smokeY = hy - 19 - (Math.floor(this.tick * 0.14 + i * 4) % 9);
      ctx.fillStyle = 'rgba(240, 244, 255, 0.7)';
      ctx.fillRect(hx + 20, smokeY, 4, 4);
    }

    // Academy ('academy')
    if (s.usedEventIds.includes('academy')) {
      const acadFailed =
        s.failedEventIds.includes('academy') && !s.isReversalPhase && !s.isFinished;
      ctx.fillStyle = '#e6ecf5';
      ctx.fillRect(132, 114, 40, 44);
      ctx.fillStyle = '#c5d0e3';
      ctx.fillRect(164, 114, 8, 44);
      ctx.fillStyle = '#3b5bdb';
      ctx.fillRect(128, 106, 48, 8);
      if (!acadFailed) {
        ctx.fillStyle = '#3b5bdb';
        ctx.fillRect(146, 92, 12, 14);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(150, 97, 4, 6);
      }
    }

    // Adventurer Guild ('guild')
    if (s.usedEventIds.includes('guild')) {
      const guildFailed =
        s.failedEventIds.includes('guild') && !s.isReversalPhase && !s.isFinished;
      ctx.fillStyle = guildFailed ? '#594238' : '#8c5530';
      ctx.fillRect(236, 120, 40, 38);
      ctx.fillStyle = guildFailed ? '#3d2c24' : '#c93b3b';
      ctx.fillRect(232, 112, 48, 8);
      if (!guildFailed) {
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(252, 128, 8, 8);
      }
    }

    // Market / Gold Tower ('merchant' or high wealth)
    const merchantUsed = s.usedEventIds.includes('merchant');
    const merchantFailed =
      s.failedEventIds.includes('merchant') && !s.isReversalPhase && !s.isFinished;
    if (wealthRatio >= 2.5 || (merchantUsed && !merchantFailed)) {
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(322, 114, 34, 44);
      ctx.fillStyle = '#d99b16';
      ctx.fillRect(348, 114, 8, 44);
      ctx.fillStyle = '#d94e4e';
      ctx.fillRect(318, 106, 42, 8);
      if (merchantUsed) {
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(290, 138, 26, 7);
        ctx.fillStyle = '#fff3cd';
        ctx.fillRect(292, 145, 22, 13);
      }
    } else if (merchantFailed) {
      ctx.fillStyle = '#6e5840';
      ctx.fillRect(302, 146, 14, 12);
      ctx.fillRect(318, 150, 10, 8);
    }

    // Castle Keep ('patrol' or high security)
    const patrolUsed = s.usedEventIds.includes('patrol');
    const patrolFailed =
      s.failedEventIds.includes('patrol') && !s.isReversalPhase && !s.isFinished;
    if (secRatio >= 2 || (patrolUsed && !patrolFailed)) {
      // Main keep + side towers
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(402, 92, 56, 66);
      ctx.fillStyle = '#868e96';
      ctx.fillRect(446, 92, 12, 66);
      // Battlements
      ctx.fillRect(399, 84, 12, 8);
      ctx.fillRect(424, 76, 12, 16);
      ctx.fillRect(449, 84, 12, 8);
      // Arched Gatehouse
      ctx.fillStyle = '#343a40';
      ctx.fillRect(422, 132, 16, 26);
      // Royal Banner
      const wave = Math.sin(this.tick * 0.14) > 0 ? 1 : 0;
      ctx.fillStyle = '#e03131';
      ctx.fillRect(432, 58 + wave, 16, 10);
      ctx.fillStyle = '#212529';
      ctx.fillRect(429, 58, 3, 18);
    } else if (patrolFailed) {
      ctx.fillStyle = '#3b3b42';
      ctx.fillRect(410, 138, 26, 20);
      const smokeY = 122 - (Math.floor(this.tick * 0.2) % 12);
      ctx.fillStyle = '#6c757d';
      ctx.fillRect(420, smokeY, 8, 7);
    }

    // Festival ('festival')
    if (s.usedEventIds.includes('festival')) {
      const festFailed =
        s.failedEventIds.includes('festival') && !s.isReversalPhase && !s.isFinished;
      if (!festFailed) {
        ctx.fillStyle = '#ff6b35';
        ctx.fillRect(190, 184, 12, 8);
        ctx.fillStyle = this.tick % 16 < 8 ? '#ffd166' : '#ff4d4d';
        ctx.fillRect(193, 174, 6, 10);
        ctx.fillStyle = '#ff8fab';
        ctx.fillRect(170, 134, 6, 14);
        ctx.fillStyle = '#72efdd';
        ctx.fillRect(216, 134, 6, 14);
      }
    }
  }

  private drawRoadAndCarriage(s: TerritoryRenderState): void {
    if (!s.usedEventIds.includes('road')) return;
    const ctx = this.ctx;
    const roadFailed = s.failedEventIds.includes('road') && !s.isReversalPhase && !s.isFinished;

    if (roadFailed) {
      ctx.fillStyle = '#7a5c3e';
      ctx.fillRect(0, 214, 220, 20);
      ctx.fillStyle = '#5c442c';
      ctx.fillRect(30, 218, 18, 7);
      ctx.fillRect(102, 224, 24, 6);
      ctx.fillRect(172, 216, 14, 8);
      return;
    }

    // Cobblestone highway with curbs
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(0, 212, this.width, 2);
    ctx.fillRect(0, 236, this.width, 2);
    ctx.fillStyle = '#8f98a6';
    ctx.fillRect(0, 214, this.width, 22);
    ctx.fillStyle = '#68707d';
    for (let rx = 6; rx < this.width; rx += 20) {
      ctx.fillRect(rx, 218, 12, 6);
      ctx.fillRect(rx + 8, 226, 11, 6);
    }

    // Detailed horse-drawn covered wagon
    const cx = (Math.floor(this.tick * 0.85) % (this.width + 64)) - 48;
    ctx.fillStyle = '#6e4219';
    ctx.fillRect(cx, 200, 26, 13);
    ctx.fillStyle = '#f2dec2';
    ctx.fillRect(cx + 2, 193, 22, 7);
    // Wheels
    ctx.fillStyle = '#212529';
    ctx.fillRect(cx + 3, 211, 6, 6);
    ctx.fillRect(cx + 17, 211, 6, 6);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(cx + 5, 213, 2, 2);
    ctx.fillRect(cx + 19, 213, 2, 2);
    // Horse
    ctx.fillStyle = '#8c5a32';
    ctx.fillRect(cx + 29, 203, 12, 7);
    ctx.fillRect(cx + 38, 198, 4, 6);
    ctx.fillRect(cx + 30, 210, 2, 5);
    ctx.fillRect(cx + 38, 210, 2, 5);
  }

  private drawCitizens(s: TerritoryRenderState): void {
    const ctx = this.ctx;
    const popRatio = s.stats.population / Math.max(1, s.initialStats.population);
    const citizenCount = Math.min(12, 3 + Math.floor(Math.log2(Math.max(1, popRatio))));

    for (let i = 0; i < citizenCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 0.32 + (i % 3) * 0.1;
      const rawX = (this.tick * speed * dir + i * 54 + 8000) % this.width;
      const x = Math.floor(rawX);
      const y = 204 + (i % 3) * 18;
      const colors = ['#4dabf7', '#ff8787', '#ffd43b', '#69db7c', '#da77f2'];
      // Tunic & head
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 4, 7);
      ctx.fillStyle = '#ffd8a8';
      ctx.fillRect(x, y - 4, 4, 4);
      // Walking legs
      const step = Math.floor(this.tick * 0.2 + i) % 2;
      ctx.fillStyle = '#343a40';
      ctx.fillRect(x + step, y + 7, 2, 3);
    }
  }

  private drawWeatherAndParticles(disasterOmen: number, isBrightFuture: boolean): void {
    const ctx = this.ctx;

    if (disasterOmen >= 2) {
      ctx.fillStyle = 'rgba(180, 200, 255, 0.45)';
      for (let i = 0; i < 28; i++) {
        const rx = (i * 27 + this.tick * 3) % this.width;
        const ry = (i * 37 + this.tick * 6) % this.height;
        ctx.fillRect(rx, ry, 1, 7);
      }
      if (this.tick % 140 < 4) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    if (isBrightFuture) {
      for (let i = 0; i < 14; i++) {
        const sx = (i * 41 + Math.floor(this.tick * 0.6)) % this.width;
        const sy = 20 + ((i * 23 + Math.floor(this.tick * 0.3)) % 130);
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
