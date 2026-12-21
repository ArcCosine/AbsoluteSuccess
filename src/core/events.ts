import type { PolicyEvent } from './types';

export const POLICY_EVENTS: PolicyEvent[] = [
  {
    id: 'irrigate',
    primaryAxis: 'food',
    successDelta: { food: 45, population: 35, wealth: 2_500_000, territoryPoint: 12 },
    failureDelta: { food: -4, wealth: -500_000, territoryPoint: -3 },
    reversalBonus: { food: 350, population: 180, wealth: 18_000_000, territoryPoint: 28 },
  },
  {
    id: 'merchant',
    primaryAxis: 'wealth',
    successDelta: { wealth: 8_000_000, population: 25, territoryPoint: 12 },
    failureDelta: { wealth: -1_200_000, territoryPoint: -4 },
    reversalBonus: { wealth: 65_000_000, population: 120, security: 15, territoryPoint: 30 },
  },
  {
    id: 'patrol',
    primaryAxis: 'security',
    successDelta: { security: 25, population: 20, territoryPoint: 12 },
    failureDelta: { security: -4, wealth: -400_000, territoryPoint: -3 },
    reversalBonus: { security: 160, population: 140, wealth: 12_000_000, territoryPoint: 28 },
  },
  {
    id: 'festival',
    primaryAxis: 'population',
    successDelta: { population: 80, wealth: 2_000_000, food: 10, territoryPoint: 14 },
    failureDelta: { food: -6, territoryPoint: -2 },
    reversalBonus: { population: 450, wealth: 20_000_000, food: 80, territoryPoint: 30 },
  },
  {
    id: 'mine',
    primaryAxis: 'wealth',
    successDelta: { wealth: 7_500_000, security: 12, territoryPoint: 11 },
    failureDelta: { wealth: -1_000_000, security: -2, territoryPoint: -3 },
    reversalBonus: { wealth: 70_000_000, population: 200, security: 40, territoryPoint: 32 },
  },
  {
    id: 'magicCrop',
    primaryAxis: 'food',
    successDelta: { food: 60, wealth: 3_000_000, territoryPoint: 12 },
    failureDelta: { food: -5, security: -3, territoryPoint: -3 },
    reversalBonus: { food: 420, security: 90, wealth: 25_000_000, territoryPoint: 30 },
  },
  {
    id: 'road',
    primaryAxis: 'wealth',
    successDelta: { wealth: 6_000_000, population: 50, security: 10, territoryPoint: 12 },
    failureDelta: { wealth: -800_000, territoryPoint: -2 },
    reversalBonus: { wealth: 50_000_000, population: 280, food: 90, territoryPoint: 28 },
  },
  {
    id: 'guild',
    primaryAxis: 'security',
    successDelta: { security: 30, wealth: 3_500_000, population: 30, territoryPoint: 13 },
    failureDelta: { security: -5, wealth: -600_000, territoryPoint: -3 },
    reversalBonus: { security: 200, population: 220, wealth: 24_000_000, territoryPoint: 32 },
  },
  {
    id: 'academy',
    primaryAxis: 'population',
    successDelta: { population: 65, wealth: 4_500_000, security: 15, territoryPoint: 13 },
    failureDelta: { wealth: -700_000, territoryPoint: -2 },
    reversalBonus: { population: 380, wealth: 35_000_000, security: 80, food: 110, territoryPoint: 32 },
  },
];

export function pickRandomChoices(
  usedIds: string[],
  count = 3,
  rng: () => number = Math.random
): PolicyEvent[] {
  const unused = POLICY_EVENTS.filter((e) => !usedIds.includes(e.id));
  const pool = unused.length >= count ? [...unused] : [...POLICY_EVENTS];

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
