import type { PolicyEvent } from './types';

export const POLICY_EVENTS: PolicyEvent[] = [
  // --- Food / Agriculture (8) ---
  {
    id: 'irrigate',
    primaryAxis: 'food',
    successDelta: { food: 55, population: 8, wealth: 60, fame: 10 },
    failureDelta: { food: -4, wealth: -50, fame: -3 },
    reversalBonus: { food: 420, population: 25, wealth: 200, fame: 22 },
  },
  {
    id: 'magicCrop',
    primaryAxis: 'food',
    successDelta: { food: 65, wealth: 80, fame: 12 },
    failureDelta: { food: -5, security: -3, fame: -3 },
    reversalBonus: { food: 480, security: 10, wealth: 250, fame: 26 },
  },
  {
    id: 'ranch',
    primaryAxis: 'food',
    successDelta: { food: 60, wealth: 90, population: 6, fame: 7 },
    failureDelta: { food: -5, security: -3, fame: -3 },
    reversalBonus: { food: 450, wealth: 300, population: 20, fame: 18 },
  },
  {
    id: 'orchard',
    primaryAxis: 'food',
    successDelta: { food: 52, population: 8, security: 3, fame: 10 },
    failureDelta: { food: -4, wealth: -50, fame: -2 },
    reversalBonus: { food: 400, wealth: 250, population: 20, security: 8, fame: 22 },
  },
  {
    id: 'greenhouse',
    primaryAxis: 'food',
    successDelta: { food: 58, wealth: 70, fame: 9 },
    failureDelta: { wealth: -70, food: -3, fame: -2 },
    reversalBonus: { food: 440, wealth: 250, population: 20, fame: 20 },
  },
  {
    id: 'fishery',
    primaryAxis: 'food',
    successDelta: { food: 54, population: 7, fame: 7 },
    failureDelta: { food: -4, fame: -2 },
    reversalBonus: { food: 410, population: 22, wealth: 200, fame: 16 },
  },
  {
    id: 'mill',
    primaryAxis: 'food',
    successDelta: { food: 56, wealth: 60, fame: 6 },
    failureDelta: { wealth: -60, fame: -2 },
    reversalBonus: { food: 430, wealth: 220, fame: 15 },
  },
  {
    id: 'granary',
    primaryAxis: 'food',
    successDelta: { food: 62, security: 3, fame: 6 },
    failureDelta: { food: -5, wealth: -50, fame: -3 },
    reversalBonus: { food: 460, security: 10, fame: 16 },
  },

  // --- Wealth / Commerce (8) ---
  {
    id: 'merchant',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_200, population: 6, fame: 9 },
    failureDelta: { wealth: -120, fame: -4 },
    reversalBonus: { wealth: 11_000, population: 20, security: 4, fame: 20 },
  },
  {
    id: 'mine',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_100, security: 4, fame: 6 },
    failureDelta: { wealth: -100, security: -2, fame: -3 },
    reversalBonus: { wealth: 12_000, population: 20, security: 8, fame: 16 },
  },
  {
    id: 'road',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_000, population: 8, security: 3, fame: 11 },
    failureDelta: { wealth: -80, fame: -2 },
    reversalBonus: { wealth: 9_500, population: 28, food: 12, fame: 24 },
  },
  {
    id: 'smithy',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_300, security: 4, fame: 8 },
    failureDelta: { wealth: -110, security: -3, fame: -3 },
    reversalBonus: { wealth: 13_000, security: 10, population: 18, fame: 20 },
  },
  {
    id: 'bank',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_400, population: 6, fame: 6 },
    failureDelta: { wealth: -150, fame: -4 },
    reversalBonus: { wealth: 14_000, population: 24, fame: 16 },
  },
  {
    id: 'workshop',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_250, population: 6, fame: 10 },
    failureDelta: { wealth: -100, fame: -3 },
    reversalBonus: { wealth: 11_500, population: 20, fame: 22 },
  },
  {
    id: 'port',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_350, food: 5, fame: 12 },
    failureDelta: { wealth: -120, fame: -3 },
    reversalBonus: { wealth: 12_500, food: 15, population: 20, fame: 25 },
  },
  {
    id: 'silk',
    primaryAxis: 'wealth',
    successDelta: { wealth: 1_150, fame: 18 },
    failureDelta: { wealth: -90, fame: -3 },
    reversalBonus: { wealth: 10_500, fame: 36 },
  },

  // --- Security / Defense (8) ---
  {
    id: 'patrol',
    primaryAxis: 'security',
    successDelta: { security: 28, population: 4, fame: 7 },
    failureDelta: { security: -4, wealth: -40, fame: -3 },
    reversalBonus: { security: 80, population: 10, wealth: 80, fame: 16 },
  },
  {
    id: 'guild',
    primaryAxis: 'security',
    successDelta: { security: 30, wealth: 60, population: 4, fame: 9 },
    failureDelta: { security: -5, wealth: -60, fame: -3 },
    reversalBonus: { security: 85, population: 12, wealth: 120, fame: 18 },
  },
  {
    id: 'wall',
    primaryAxis: 'security',
    successDelta: { security: 32, population: 4, fame: 7 },
    failureDelta: { wealth: -90, security: -3, fame: -3 },
    reversalBonus: { security: 90, population: 10, wealth: 100, fame: 16 },
  },
  {
    id: 'golem',
    primaryAxis: 'security',
    successDelta: { security: 35, food: 4, fame: 8 },
    failureDelta: { security: -6, wealth: -80, fame: -4 },
    reversalBonus: { security: 95, wealth: 120, food: 8, fame: 18 },
  },
  {
    id: 'barrier',
    primaryAxis: 'security',
    successDelta: { security: 32, fame: 6 },
    failureDelta: { wealth: -80, security: -4, fame: -3 },
    reversalBonus: { security: 90, wealth: 90, fame: 14 },
  },
  {
    id: 'beacon',
    primaryAxis: 'security',
    successDelta: { security: 29, population: 4, fame: 6 },
    failureDelta: { security: -3, fame: -2 },
    reversalBonus: { security: 82, population: 10, fame: 14 },
  },
  {
    id: 'knights',
    primaryAxis: 'security',
    successDelta: { security: 36, fame: 15 },
    failureDelta: { wealth: -90, security: -4, fame: -3 },
    reversalBonus: { security: 95, population: 12, fame: 24 },
  },
  {
    id: 'gate',
    primaryAxis: 'security',
    successDelta: { security: 30, wealth: 50, fame: 5 },
    failureDelta: { wealth: -60, security: -3, fame: -2 },
    reversalBonus: { security: 85, wealth: 100, fame: 12 },
  },

  // --- Population / Living (8) ---
  {
    id: 'festival',
    primaryAxis: 'population',
    successDelta: { population: 85, wealth: 60, food: 4, fame: 20 },
    failureDelta: { food: -6, fame: -2 },
    reversalBonus: { population: 480, wealth: 250, food: 12, fame: 38 },
  },
  {
    id: 'academy',
    primaryAxis: 'population',
    successDelta: { population: 70, wealth: 90, security: 4, fame: 18 },
    failureDelta: { wealth: -70, fame: -2 },
    reversalBonus: { population: 420, wealth: 350, security: 12, food: 12, fame: 36 },
  },
  {
    id: 'housing',
    primaryAxis: 'population',
    successDelta: { population: 95, wealth: 70, fame: 10 },
    failureDelta: { wealth: -90, security: -2, fame: -3 },
    reversalBonus: { population: 540, wealth: 280, fame: 22 },
  },
  {
    id: 'clinic',
    primaryAxis: 'population',
    successDelta: { population: 80, security: 4, food: 4, fame: 14 },
    failureDelta: { wealth: -70, fame: -2 },
    reversalBonus: { population: 460, security: 12, wealth: 250, fame: 28 },
  },
  {
    id: 'inn',
    primaryAxis: 'population',
    successDelta: { population: 75, wealth: 100, fame: 12 },
    failureDelta: { wealth: -60, food: -3, fame: -2 },
    reversalBonus: { population: 440, wealth: 350, food: 10, fame: 26 },
  },
  {
    id: 'plaza',
    primaryAxis: 'population',
    successDelta: { population: 82, fame: 19 },
    failureDelta: { wealth: -70, fame: -2 },
    reversalBonus: { population: 470, wealth: 220, fame: 36 },
  },
  {
    id: 'theater',
    primaryAxis: 'population',
    successDelta: { population: 78, wealth: 80, fame: 20 },
    failureDelta: { wealth: -60, fame: -2 },
    reversalBonus: { population: 450, wealth: 300, fame: 38 },
  },
  {
    id: 'orphanage',
    primaryAxis: 'population',
    successDelta: { population: 88, security: 4, fame: 18 },
    failureDelta: { wealth: -70, fame: -2 },
    reversalBonus: { population: 500, security: 12, fame: 35 },
  },
];

export function pickRandomChoices(
  usedIds: string[],
  count = 3,
  rng: () => number = Math.random
): PolicyEvent[] {
  // On the very first turn (no usedIds yet), ensure 3 distinct primary axes are offered
  if (usedIds.length === 0 && count === 3) {
    const axes: Array<PolicyEvent['primaryAxis']> = ['food', 'wealth', 'security', 'population'];
    for (let i = axes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [axes[i], axes[j]] = [axes[j], axes[i]];
    }
    return axes.slice(0, 3).map((axis) => {
      const candidates = POLICY_EVENTS.filter((e) => e.primaryAxis === axis);
      return candidates[Math.floor(rng() * candidates.length)];
    });
  }

  const unused = POLICY_EVENTS.filter((e) => !usedIds.includes(e.id));
  const pool = unused.length >= count ? [...unused] : [...POLICY_EVENTS];

  // Count how many times the player has chosen each primaryAxis
  const axisCounts: Record<string, number> = {};
  for (const id of usedIds) {
    const ev = POLICY_EVENTS.find((e) => e.id === id);
    if (ev) {
      axisCounts[ev.primaryAxis] = (axisCounts[ev.primaryAxis] ?? 0) + 1;
    }
  }

  // Weighted sampling without replacement: previously chosen axes appear more often
  const picked: PolicyEvent[] = [];
  const remaining = [...pool];

  // If the player chose a main axis 3+ times, guarantee at least 1 choice from that axis if available
  const topFocusedAxis = Object.entries(axisCounts)
    .filter(([, cnt]) => cnt >= 3)
    .sort((a, b) => b[1] - a[1])[0]?.[0];

  if (topFocusedAxis) {
    const matching = remaining.filter((ev) => ev.primaryAxis === topFocusedAxis);
    if (matching.length > 0) {
      const guaranteed = matching[Math.floor(rng() * matching.length)];
      picked.push(guaranteed);
      const idx = remaining.indexOf(guaranteed);
      if (idx >= 0) remaining.splice(idx, 1);
    }
  }

  while (picked.length < count && remaining.length > 0) {
    const weights = remaining.map((ev) => 1 + (axisCounts[ev.primaryAxis] ?? 0) * 2.5);
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let r = rng() * totalWeight;
    let chosenIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(remaining[chosenIdx]);
    remaining.splice(chosenIdx, 1);
  }

  return picked;
}
