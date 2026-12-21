import { evaluateEnding } from './endings';
import { pickRandomChoices } from './events';
import type {
  Difficulty,
  GameState,
  PolicyEvent,
  TerritoryStats,
  TurnOutcomeType,
} from './types';

export const MAX_TURNS = 6;
export const EARLY_PHASE_TURNS = 3;

const DIFFICULTY_BASE: Record<Difficulty, TerritoryStats> = {
  easy: {
    population: 200,
    wealth: 30_000_000,
    food: 100,
    security: 30,
    territoryPoint: 10,
  },
  normal: {
    population: 50,
    wealth: 10_000_000,
    food: 25,
    security: 15,
    territoryPoint: 10,
  },
  hard: {
    population: 10,
    wealth: 2_000_000,
    food: 5,
    security: 5,
    territoryPoint: 10,
  },
};

function randomizeStat(base: number, variance = 0.2, rng: () => number = Math.random): number {
  const factor = 1 + (rng() * 2 - 1) * variance;
  return Math.max(1, Math.round(base * factor));
}

export function generateInitialStats(
  difficulty: Difficulty,
  rng: () => number = Math.random
): TerritoryStats {
  const base = DIFFICULTY_BASE[difficulty];
  return {
    population: randomizeStat(base.population, 0.2, rng),
    wealth: randomizeStat(base.wealth, 0.2, rng),
    food: randomizeStat(base.food, 0.2, rng),
    security: randomizeStat(base.security, 0.2, rng),
    territoryPoint: randomizeStat(base.territoryPoint, 0.2, rng),
  };
}

export function createNewGame(
  difficulty: Difficulty,
  rng: () => number = Math.random
): GameState {
  const initialStats = generateInitialStats(difficulty, rng);
  return {
    difficulty,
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
    const failChance =
      state.difficulty === 'hard' ? 0.6 : state.difficulty === 'normal' ? 0.5 : 0.4;
    if (rng() < failChance) {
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
    territoryPoint: 0,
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
    for (const key of Object.keys(delta) as (keyof TerritoryStats)[]) {
      const raw = chosen.successDelta[key] ?? 0;
      const change = key === 'territoryPoint' ? Math.round(raw) : Math.round(raw * steadyScale);
      delta[key] = change;
      nextStats[key] = nextStats[key] + change;
    }
  } else {
    // Reversal: massive inflation based on disasterCount!
    const mult = getReversalMultiplier(state.disasterCount);
    for (const key of Object.keys(delta) as (keyof TerritoryStats)[]) {
      const base = chosen.reversalBonus[key] ?? (key === 'territoryPoint' ? 15 : 0);
      const change =
        key === 'territoryPoint'
          ? Math.round(base * (1 + state.disasterCount * 0.2))
          : Math.round(base * mult);
      delta[key] = change;
      nextStats[key] = nextStats[key] + change;
    }
  }

  // Clamp territoryPoint and security to 0..100
  nextStats.security = Math.max(0, Math.min(100, nextStats.security));
  nextStats.territoryPoint = Math.max(0, Math.min(100, nextStats.territoryPoint));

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
