import { evaluateEnding } from './endings';
import { pickRandomChoices } from './events';
import type {
  GameState,
  PolicyEvent,
  TerritoryStats,
  TurnOutcomeType,
} from './types';

export const MAX_TURNS = 6;
export const EARLY_PHASE_TURNS = 3;
export const FAIL_CHANCE = 0.35;

export const INITIAL_STAT_RANGES: Record<keyof TerritoryStats, { min: number; max: number }> = {
  population: { min: 10, max: 50 },
  wealth: { min: 200, max: 1_000 },
  food: { min: 5, max: 25 },
  security: { min: 5, max: 15 },
  fame: { min: 8, max: 12 },
};

function randomInRange(min: number, max: number, rng: () => number = Math.random): number {
  return Math.round(min + rng() * (max - min));
}

export function generateInitialStats(rng: () => number = Math.random): TerritoryStats {
  return {
    population: randomInRange(
      INITIAL_STAT_RANGES.population.min,
      INITIAL_STAT_RANGES.population.max,
      rng
    ),
    wealth: randomInRange(
      INITIAL_STAT_RANGES.wealth.min,
      INITIAL_STAT_RANGES.wealth.max,
      rng
    ),
    food: randomInRange(INITIAL_STAT_RANGES.food.min, INITIAL_STAT_RANGES.food.max, rng),
    security: randomInRange(
      INITIAL_STAT_RANGES.security.min,
      INITIAL_STAT_RANGES.security.max,
      rng
    ),
    fame: randomInRange(INITIAL_STAT_RANGES.fame.min, INITIAL_STAT_RANGES.fame.max, rng),
  };
}

export function createNewGame(rng: () => number = Math.random): GameState {
  const initialStats = generateInitialStats(rng);
  return {
    turn: 1,
    maxTurns: MAX_TURNS,
    initialStats: { ...initialStats },
    stats: { ...initialStats },
    disasterCount: 0,
    bgmMood: 'normal',
    failedEventIds: [],
    usedEventIds: [],
    currentChoices: pickRandomChoices([], 3, rng),
    lastTurnResult: null,
    ending: null,
  };
}

function getReversalMultiplier(disasterCount: number): number {
  if (disasterCount <= 0) return 1;
  if (disasterCount === 1) return 2.4;
  if (disasterCount === 2) return 4.8;
  return 9.5;
}

function getReversalBoundedMultiplier(disasterCount: number): number {
  if (disasterCount <= 0) return 1;
  if (disasterCount === 1) return 0.95;
  if (disasterCount === 2) return 1.3;
  if (disasterCount === 3) return 1.85;
  return 2.5;
}

export function applyPolicyChoice(
  state: GameState,
  choiceIndex: number,
  unlockedEndings: string[],
  rng: () => number = Math.random
): GameState {
  const chosen: PolicyEvent | undefined = state.currentChoices[choiceIndex];
  if (!chosen) {
    throw new Error(`Invalid choice index: ${choiceIndex}`);
  }

  const isEarlyPhase = state.turn <= EARLY_PHASE_TURNS;
  const canFail = isEarlyPhase || state.turn === 5;
  let outcome: TurnOutcomeType;

  if (canFail) {
    if (rng() < FAIL_CHANCE) {
      outcome = 'failure';
    } else {
      outcome = !isEarlyPhase && state.disasterCount > 0 ? 'reversal' : 'success';
    }
  } else {
    // Late phase turns 4 and 6 NEVER fail! Reversal if disasterCount > 0
    outcome = state.disasterCount > 0 ? 'reversal' : 'success';
  }

  const nextStats: TerritoryStats = { ...state.stats };
  const delta: TerritoryStats = {
    wealth: 0,
    population: 0,
    food: 0,
    security: 0,
    fame: 0,
  };

  let nextDisasterCount = state.disasterCount;
  const nextFailedIds = [...state.failedEventIds];

  if (outcome === 'failure') {
    nextDisasterCount += 1;
    nextFailedIds.push(chosen.id);
    for (const key of Object.keys(delta) as (keyof TerritoryStats)[]) {
      const change = chosen.failureDelta[key] ?? 0;
      delta[key] = change;
      nextStats[key] = Math.max(1, nextStats[key] + change);
    }
  } else if (outcome === 'success') {
    const steadyScale = isEarlyPhase ? 1 : 1.3;
    const steadyFameScale = isEarlyPhase ? 1 : 1.25;
    for (const key of Object.keys(delta) as (keyof TerritoryStats)[]) {
      const raw = chosen.successDelta[key] ?? 0;
      const change =
        key === 'fame' ? Math.round(raw * steadyFameScale) : Math.round(raw * steadyScale);
      delta[key] = change;
      nextStats[key] = nextStats[key] + change;
    }
  } else {
    // Reversal: massive inflation for unbounded stats, natural 0..100 curve for security & fame
    const mult = getReversalMultiplier(state.disasterCount);
    const boundedMult = getReversalBoundedMultiplier(state.disasterCount);
    for (const key of Object.keys(delta) as (keyof TerritoryStats)[]) {
      const base = chosen.reversalBonus[key] ?? (key === 'fame' ? 15 : 0);
      const change =
        key === 'fame' || key === 'security'
          ? Math.round(base * boundedMult)
          : Math.round(base * mult);
      delta[key] = change;
      nextStats[key] = nextStats[key] + change;
    }
  }

  // Clamp fame and security to 0..100, and sync displayed delta to actual clamped change
  nextStats.security = Math.max(0, Math.min(100, nextStats.security));
  nextStats.fame = Math.max(0, Math.min(100, nextStats.fame));
  delta.security = nextStats.security - state.stats.security;
  delta.fame = nextStats.fame - state.stats.fame;

  const nextUsedIds = [...state.usedEventIds, chosen.id];
  const nextBgmMood =
    outcome === 'failure' ? 'disaster' : outcome === 'reversal' ? 'reversal' : 'normal';
  const isFinished = state.turn >= state.maxTurns;

  const ending = isFinished
    ? evaluateEnding(
        state.initialStats,
        nextStats,
        nextDisasterCount,
        unlockedEndings,
        rng
      )
    : null;

  return {
    ...state,
    stats: nextStats,
    disasterCount: nextDisasterCount,
    bgmMood: nextBgmMood,
    failedEventIds: nextFailedIds,
    usedEventIds: nextUsedIds,
    lastTurnResult: {
      eventId: chosen.id,
      outcome,
      delta,
      messageKey: outcome,
    },
    ending,
  };
}

export function advanceTurn(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.turn >= state.maxTurns) {
    return state;
  }
  return {
    ...state,
    turn: state.turn + 1,
    currentChoices: pickRandomChoices(state.usedEventIds, 3, rng),
    lastTurnResult: null,
  };
}
