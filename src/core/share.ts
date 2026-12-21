import { i18n } from './i18n';
import type { GameState } from './types';

export function buildShareText(game: GameState): string {
  if (!game.ending) return '';
  const data = i18n.getData();
  const end = data.endings[game.ending.id];
  const header = game.ending.isMiracle ? `${i18n.t('shareMiraclePrefix')}\n` : '';
  const popBefore = `${i18n.formatNumber(game.initialStats.population)}${data.stats.peopleUnit}`;
  const popAfter = `${i18n.formatNumber(game.stats.population)}${data.stats.peopleUnit}`;
  const wealthBefore = i18n.formatWealth(game.initialStats.wealth);
  const wealthAfter = i18n.formatWealth(game.stats.wealth);

  return [
    `${header}👑「${end.title}」(${i18n.t('finalRank')}: ${game.ending.rank})`,
    `🏠 ${data.stats.population}: ${popBefore} → ${popAfter}`,
    `💰 ${data.stats.wealth}: ${wealthBefore} → ${wealthAfter}`,
    `${i18n.t('gameTitle')} #${i18n.t('shareHashtag')}`,
  ].join('\n');
}

export function getShareUrls(
  text: string,
  url: string
): { x: string; bluesky: string; facebook: string } {
  return {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    bluesky: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text}\n${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
  };
}

export async function generateResultCardPng(
  sourceCanvas: HTMLCanvasElement,
  game: GameState
): Promise<Blob | null> {
  if (!game.ending) return null;
  const data = i18n.getData();
  const end = data.endings[game.ending.id];

  const card = document.createElement('canvas');
  card.width = 960;
  card.height = 540;
  const ctx = card.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, 0, card.width, card.height);

  // Gold frame
  ctx.strokeStyle = game.ending.isMiracle ? '#ff79c6' : '#f5c542';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, card.width - 24, card.height - 24);

  // Header
  ctx.fillStyle = '#9aa7c7';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(i18n.t('gameTitle'), 36, 52);

  // Rank Badge
  ctx.fillStyle = '#f5c542';
  ctx.font = '900 42px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${i18n.t('finalRank')}: ${game.ending.rank}`, card.width - 36, 58);
  ctx.textAlign = 'left';

  // Ending Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(end.title, 36, 100);

  // Pixel-art Territory Snapshot (left side)
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 36, 126, 480, 270);
  ctx.restore();
  ctx.strokeStyle = '#4a5a82';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 126, 480, 270);

  // Stats Growth (right side)
  const rows = [
    {
      label: `💰 ${data.stats.wealth}`,
      val: `${i18n.formatWealth(game.initialStats.wealth)} → ${i18n.formatWealth(game.stats.wealth)}`,
    },
    {
      label: `🏠 ${data.stats.population}`,
      val: `${i18n.formatNumber(game.initialStats.population)}${data.stats.peopleUnit} → ${i18n.formatNumber(game.stats.population)}${data.stats.peopleUnit}`,
    },
    {
      label: `🌾 ${data.stats.food}`,
      val: `${i18n.formatFood(game.initialStats.food)} → ${i18n.formatFood(game.stats.food)}`,
    },
    {
      label: `🛡️ ${data.stats.security}`,
      val: `${game.initialStats.security}/100 → ${game.stats.security}/100`,
    },
    {
      label: `👑 ${data.stats.fame}`,
      val: `${game.initialStats.fame}/100 → ${game.stats.fame}/100`,
    },
  ];

  rows.forEach((r, idx) => {
    const y = 152 + idx * 52;
    ctx.fillStyle = '#9aa7c7';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(r.label, 540, y);
    ctx.fillStyle = '#4cd97b';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(r.val, 540, y + 24);
  });

  // Epilogue
  ctx.fillStyle = '#dbe4ff';
  ctx.font = '18px sans-serif';
  const epilogue = end.epilogue.length > 52 ? `${end.epilogue.slice(0, 52)}...` : end.epilogue;
  ctx.fillText(epilogue, 36, 444);

  // Copyright footer
  ctx.fillStyle = '#9aa7c7';
  ctx.font = '16px sans-serif';
  ctx.fillText('© 2026 Kindness / ArcCosine', 36, 502);

  return new Promise((resolve) => {
    card.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function nativeShare(
  text: string,
  url: string,
  pngBlob: Blob | null
): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.share) return false;
  try {
    if (pngBlob && navigator.canShare) {
      const file = new File([pngBlob], 'absolute-success-result.png', { type: 'image/png' });
      const data: ShareData = { title: i18n.t('gameTitle'), text, url, files: [file] };
      if (navigator.canShare(data)) {
        await navigator.share(data);
        return true;
      }
    }
    await navigator.share({ title: i18n.t('gameTitle'), text, url });
    return true;
  } catch {
    return false;
  }
}
