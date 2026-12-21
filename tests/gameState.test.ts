import { describe, expect, it } from 'vitest';
import enJson from '../public/locales/en.json';
import jaJson from '../public/locales/ja.json';
import { ALL_ENDING_IDS, determineFocusAxis } from '../src/core/endings';
import { pickRandomChoices, POLICY_EVENTS } from '../src/core/events';
import {
  advanceTurn,
  applyPolicyChoice,
  createNewGame,
  EARLY_PHASE_TURNS,
  MAX_TURNS,
} from '../src/core/gameState';
import { i18n, type LocaleData } from '../src/core/i18n';

const ja = jaJson as LocaleData;
const en = enJson as LocaleData;

describe('Core 6-turn game logic', () => {
  it('generates initial stats within the random range (between old hard and normal)', () => {
    const minGame = createNewGame(() => 0);
    const maxGame = createNewGame(() => 1);

    expect(minGame.stats.population).toBe(10);
    expect(maxGame.stats.population).toBe(50);

    expect(minGame.stats.wealth).toBe(2_000_000);
    expect(maxGame.stats.wealth).toBe(10_000_000);

    expect(minGame.stats.food).toBe(5);
    expect(maxGame.stats.food).toBe(25);

    expect(minGame.stats.security).toBe(5);
    expect(maxGame.stats.security).toBe(15);
  });

  it('only allows failures in early phase and turn 5, while turns 4 and 6 always succeed', () => {
    // Run 1: always succeed (rng = 0.99)
    let steady = createNewGame(() => 0.99);
    for (let t = 1; t <= MAX_TURNS; t++) {
      steady = applyPolicyChoice(steady, 0, [], () => 0.99);
      if (t < MAX_TURNS) steady = advanceTurn(steady, () => 0.99);
    }
    expect(steady.disasterCount).toBe(0);
    expect(steady.ending).not.toBeNull();

    // Run 2: rng = 0.01 everywhere -> turns 1,2,3,5 fail; turns 4 and 6 MUST succeed with reversal!
    let comeback = createNewGame(() => 0.5);
    for (let t = 1; t <= MAX_TURNS; t++) {
      const turnRng = t === MAX_TURNS ? () => 0.5 : () => 0.01;
      comeback = applyPolicyChoice(comeback, 0, [], turnRng);
      if (t <= EARLY_PHASE_TURNS || t === 5) {
        expect(comeback.lastTurnResult?.outcome).toBe('failure');
      } else {
        expect(comeback.lastTurnResult?.outcome).toBe('reversal');
      }
      expect(comeback.lastTurnResult?.delta.security ?? 0).toBeLessThanOrEqual(100);
      expect(comeback.lastTurnResult?.delta.fame ?? 0).toBeLessThanOrEqual(100);
      if (t < MAX_TURNS) comeback = advanceTurn(comeback, () => 0.5);
    }

    expect(comeback.disasterCount).toBe(4);
    expect(comeback.stats.security).toBeLessThanOrEqual(100);
    expect(comeback.stats.fame).toBeLessThanOrEqual(100);
    expect(comeback.stats.wealth).toBeGreaterThan(steady.stats.wealth);
    expect(comeback.ending).not.toBeNull();
  });

  it('transitions bgmMood accurately on success, failure, and late-phase reversal', () => {
    let state = createNewGame(() => 0.5);
    expect(state.bgmMood).toBe('normal');

    // Turn 1: success -> normal
    state = applyPolicyChoice(state, 0, [], () => 0.99);
    expect(state.bgmMood).toBe('normal');
    state = advanceTurn(state, () => 0.5);

    // Turn 2: failure -> disaster
    state = applyPolicyChoice(state, 0, [], () => 0.01);
    expect(state.bgmMood).toBe('disaster');
    state = advanceTurn(state, () => 0.5);

    // Turn 3: success -> back to bright normal BGM!
    state = applyPolicyChoice(state, 0, [], () => 0.99);
    expect(state.bgmMood).toBe('normal');

    // Now test failing into late phase (turn 3 failure -> turn 4 starts still disaster until turn 4 succeeds)
    let lateTest = createNewGame(() => 0.5);
    for (let t = 1; t <= 3; t++) {
      lateTest = applyPolicyChoice(lateTest, 0, [], () => 0.01);
      lateTest = advanceTurn(lateTest, () => 0.5);
    }
    expect(lateTest.turn).toBe(4);
    expect(lateTest.bgmMood).toBe('disaster'); // NOT forced to bright BGM on entering turn 4!

    // Turn 4 choice succeeds -> switches to reversal BGM
    lateTest = applyPolicyChoice(lateTest, 0, [], () => 0.5);
    expect(lateTest.bgmMood).toBe('reversal');
  });

  it('favors previously chosen axes when picking next 3 choices', () => {
    let seed = 12345;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let foodSeenCount = 0;
    const trials = 100;
    for (let i = 0; i < trials; i++) {
      const choices = pickRandomChoices(['irrigate'], 3, rng);
      if (choices.some((c) => c.primaryAxis === 'food')) {
        foodSeenCount++;
      }
    }
    expect(foodSeenCount).toBeGreaterThan(60);
  });

  it('keeps the chosen policy primary axis as the dominant growth stat', () => {
    // Choosing wealth policies consistently should make 'wealth' the top focus axis
    let state = createNewGame(() => 0.5);
    for (let t = 1; t <= MAX_TURNS; t++) {
      const wealthPool = POLICY_EVENTS.filter((e) => e.primaryAxis === 'wealth');
      state = { ...state, currentChoices: wealthPool.slice(0, 3) };
      state = applyPolicyChoice(state, 0, [], () => 0.99);
      if (t < MAX_TURNS) state = advanceTurn(state, () => 0.5);
    }
    expect(determineFocusAxis(state.initialStats, state.stats)).toBe('wealth');
  });

  it('has 8 policies per axis and guarantees a 3x-chosen axis appears in choices', () => {
    const axes = ['food', 'wealth', 'security', 'population'] as const;
    for (const axis of axes) {
      expect(POLICY_EVENTS.filter((e) => e.primaryAxis === axis)).toHaveLength(8);
    }

    const choices = pickRandomChoices(['irrigate', 'magicCrop', 'ranch'], 3, () => 0.5);
    expect(choices.some((c) => c.primaryAxis === 'food')).toBe(true);
  });

  it('keeps security-focused runs distinct from balance/fame runs', () => {
    let secState = createNewGame(() => 0.5);
    const secPool = POLICY_EVENTS.filter((e) => e.primaryAxis === 'security');
    for (let t = 1; t <= MAX_TURNS; t++) {
      secState = { ...secState, currentChoices: [secPool[t - 1], secPool[t], secPool[t + 1]] };
      secState = applyPolicyChoice(secState, 0, [], () => 0.99);
      if (t < MAX_TURNS) secState = advanceTurn(secState, () => 0.5);
    }
    expect(determineFocusAxis(secState.initialStats, secState.stats)).toBe('security');
    expect(secState.stats.security).toBe(100);
    expect(secState.stats.fame).toBeLessThan(95);
  });
});

describe('i18n JSON integrity', () => {
  it('has all 16 endings and all events in ja and en', () => {
    for (const id of ALL_ENDING_IDS) {
      expect(ja.endings[id]?.title).toBeTruthy();
      expect(en.endings[id]?.title).toBeTruthy();
    }

    for (const ev of POLICY_EVENTS) {
      expect(ja.events[ev.id]?.title).toBeTruthy();
      expect(en.events[ev.id]?.title).toBeTruthy();
    }
  });

  it('formats currency according to locale', () => {
    i18n.setLocaleDataForTest('ja', ja);
    expect(i18n.formatWealth(10_000_000)).toBe('10,000,000円');

    i18n.setLocaleDataForTest('en', en);
    expect(i18n.formatWealth(10_000_000)).toBe('$100,000');
  });
});
