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

export const BALANCE_FAME_THRESHOLD = 85;
export const BALANCE_RATIO_THRESHOLD = 1.6;
export const MIRACLE_SUPER_MULTIPLIER = 10;
export const MIRACLE_SUPER_SECURITY = 95;
export const MIRACLE_SUPER_CHANCE = 0.35;
export const MIRACLE_BASE_CHANCE = 0.06;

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

  // If reputation is high and top two axes are relatively close, it's a balanced utopia
  if (
    finalStats.fame >= BALANCE_FAME_THRESHOLD &&
    top[1] / Math.max(1, second[1]) < BALANCE_RATIO_THRESHOLD
  ) {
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
  // 16th Ending: "Miracle" (~3% overall rate across normal runs)
  const allSuperInflated =
    finalStats.wealth >= initial.wealth * MIRACLE_SUPER_MULTIPLIER &&
    finalStats.population >= initial.population * MIRACLE_SUPER_MULTIPLIER &&
    finalStats.food >= initial.food * MIRACLE_SUPER_MULTIPLIER &&
    finalStats.security >= MIRACLE_SUPER_SECURITY;

  const isMiracle =
    (allSuperInflated && disasterCount >= 3 && rng() < MIRACLE_SUPER_CHANCE) ||
    (disasterCount >= 2 && rng() < MIRACLE_BASE_CHANCE);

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

  // Align result rank strictly with tier difficulty so Tier 0 never inflates to S/SSS
  let rank: EndingRank;
  if (tier === 2) {
    rank = 'SSS';
  } else if (tier === 1) {
    rank = 'S';
  } else {
    rank = disasterCount === 0 && finalStats.fame < 70 ? 'B' : 'A';
  }

  return {
    id,
    rank,
    isNew: !unlockedEndings.includes(id),
    isMiracle: false,
  };
}
