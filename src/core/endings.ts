import type { EndingRank, EndingResult, FocusAxis, TerritoryStats } from './types';

export const ALL_ENDING_IDS = [
  'wealth_0',
  'wealth_1',
  'wealth_2',
  'population_0',
  'population_1',
  'population_2',
  'food_0',
  'food_1',
  'food_2',
  'security_0',
  'security_1',
  'security_2',
  'balance_0',
  'balance_1',
  'balance_2',
  'miracle',
] as const;

export function getEndingGalleryRank(id: string): EndingRank {
  if (id === 'miracle' || id.endsWith('_2')) return 'SSS';
  if (id.endsWith('_1')) return 'S';
  return 'A';
}

export function determineFocusAxis(
  initial: TerritoryStats,
  finalStats: TerritoryStats
): FocusAxis {
  const ratios: Record<Exclude<FocusAxis, 'balance'>, number> = {
    wealth: finalStats.wealth / Math.max(1, initial.wealth),
    population: finalStats.population / Math.max(1, initial.population),
    food: finalStats.food / Math.max(1, initial.food),
    security: finalStats.security / Math.max(1, initial.security),
  };

  const entries = Object.entries(ratios) as [Exclude<FocusAxis, 'balance'>, number][];
  entries.sort((a, b) => b[1] - a[1]);

  const top = entries[0];
  const second = entries[1];

  // If reputation is maxed and top two axes are relatively close, it's a balanced utopia
  if (finalStats.fame >= 95 && top[1] / Math.max(1, second[1]) < 1.35) {
    return 'balance';
  }
  return top[0];
}

export function evaluateEnding(
  initial: TerritoryStats,
  finalStats: TerritoryStats,
  disasterCount: number,
  unlockedEndings: string[],
  rng: () => number = Math.random
): EndingResult {
  // 16th Ending: "Miracle" (~1 in 30 chance when all 4 core stats super-inflate)
  const allSuperInflated =
    finalStats.wealth >= initial.wealth * 12 &&
    finalStats.population >= initial.population * 12 &&
    finalStats.food >= initial.food * 12 &&
    finalStats.security >= 95;

  const isMiracle =
    (allSuperInflated && disasterCount >= 3 && rng() < 0.25) ||
    (disasterCount >= 2 && rng() < 0.033);

  if (isMiracle) {
    return {
      id: 'miracle',
      rank: 'SSS',
      isNew: !unlockedEndings.includes('miracle'),
      isMiracle: true,
    };
  }

  const axis = determineFocusAxis(initial, finalStats);
  const tier = disasterCount <= 1 ? 0 : disasterCount === 2 ? 1 : 2;
  const id = `${axis}_${tier}`;

  let rank: EndingRank = 'B';
  if (disasterCount >= 3 || finalStats.fame >= 95) {
    rank = 'SSS';
  } else if (disasterCount === 2 || finalStats.fame >= 80) {
    rank = 'S';
  } else if (disasterCount === 1 || finalStats.fame >= 60) {
    rank = 'A';
  }

  return {
    id,
    rank,
    isNew: !unlockedEndings.includes(id),
    isMiracle: false,
  };
}
