export type Difficulty = 'easy' | 'normal' | 'hard';

export type StatKey = 'wealth' | 'population' | 'food' | 'security' | 'territoryPoint';

export interface TerritoryStats {
  wealth: number;
  population: number;
  food: number;
  security: number;
  territoryPoint: number; // max 100
}

export type FocusAxis = 'wealth' | 'population' | 'food' | 'security' | 'balance';

export interface PolicyEvent {
  id: string;
  primaryAxis: Exclude<FocusAxis, 'balance'>;
  successDelta: Partial<TerritoryStats>;
  failureDelta: Partial<TerritoryStats>;
  reversalBonus: Partial<TerritoryStats>;
}

export type TurnOutcomeType = 'success' | 'failure' | 'reversal';

export interface TurnResult {
  eventId: string;
  outcome: TurnOutcomeType;
  delta: TerritoryStats;
  messageKey: 'success' | 'failure' | 'reversal';
}

export type EndingRank = 'B' | 'A' | 'S' | 'SSS';

export interface EndingResult {
  id: string;
  rank: EndingRank;
  isNew: boolean;
  isMiracle: boolean;
}

export type BgmMood = 'normal' | 'disaster' | 'reversal';

export interface GameState {
  difficulty: Difficulty;
  turn: number; // 1 to 6 (internal only, never shown on HUD)
  maxTurns: number;
  initialStats: TerritoryStats;
  stats: TerritoryStats;
  disasterCount: number; // hidden stat
  bgmMood: BgmMood;
  failedEventIds: string[];
  usedEventIds: string[];
  currentChoices: PolicyEvent[];
  lastTurnResult: TurnResult | null;
  ending: EndingResult | null;
}

export interface SaveData {
  highScore: number;
  unlockedEndings: string[];
  locale: 'ja' | 'en';
  bgmVolume: number;
  seVolume: number;
}
