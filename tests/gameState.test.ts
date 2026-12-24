import { describe, expect, it } from 'vitest';
import enJson from '../public/locales/en.json';
import esJson from '../public/locales/es.json';
import frJson from '../public/locales/fr.json';
import itJson from '../public/locales/it.json';
import jaJson from '../public/locales/ja.json';
import koJson from '../public/locales/ko.json';
import ruJson from '../public/locales/ru.json';
import zhCnJson from '../public/locales/zh-CN.json';
import zhTwJson from '../public/locales/zh-TW.json';
import { ALL_ENDING_IDS, determineFocusAxis, evaluateEnding } from '../src/core/endings';
import { pickRandomChoices, POLICY_EVENTS } from '../src/core/events';
import {
  advanceTurn,
  applyPolicyChoice,
  createNewGame,
  EARLY_PHASE_TURNS,
  FAIL_CHANCE,
  MAX_TURNS,
} from '../src/core/gameState';
import { audio } from '../src/core/audio';
import { i18n, type LocaleData } from '../src/core/i18n';
import { buildShareText, getShareUrls } from '../src/core/share';
import { loadSaveData } from '../src/core/storage';

const ja = jaJson as LocaleData;
const en = enJson as LocaleData;
const ALL_LOCALE_FILES: Record<string, LocaleData> = {
  ja,
  en,
  es: esJson as LocaleData,
  'zh-TW': zhTwJson as LocaleData,
  'zh-CN': zhCnJson as LocaleData,
  ko: koJson as LocaleData,
  fr: frJson as LocaleData,
  it: itJson as LocaleData,
  ru: ruJson as LocaleData,
};

describe('Core 6-turn game logic', () => {
  it('generates initial stats within the random range (between old hard and normal)', () => {
    const minGame = createNewGame(() => 0);
    const maxGame = createNewGame(() => 1);

    expect(minGame.stats.population).toBe(10);
    expect(maxGame.stats.population).toBe(50);

    expect(minGame.stats.wealth).toBe(200);
    expect(maxGame.stats.wealth).toBe(1_000);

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
      if (t === 3) {
        // Should still have plenty of room to grow in the late phase
        expect(secState.stats.security).toBeLessThan(70);
      }
      if (t === 4) {
        expect(secState.stats.security).toBeLessThan(90);
      }
      if (t < MAX_TURNS) secState = advanceTurn(secState, () => 0.5);
    }
    expect(determineFocusAxis(secState.initialStats, secState.stats)).toBe('security');
    expect(secState.stats.security).toBe(100);
    expect(secState.stats.fame).toBeLessThan(95);
  });

  it('offers 3 distinct primary axes on the very first turn', () => {
    let seed = 98765;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 30; i++) {
      const firstChoices = pickRandomChoices([], 3, rng);
      const uniqueAxes = new Set(firstChoices.map((c) => c.primaryAxis));
      expect(uniqueAxes.size).toBe(3);
      expect(firstChoices.every((c) => (c.successDelta.fame ?? 0) > 0)).toBe(true);
    }
  });

  it('maintains strictly decreasing tier frequency (A > S > SSS > Miracle) and aligned ranks', () => {
    expect(FAIL_CHANCE).toBeLessThan(0.4);

    let seed = 20260401;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const runs = 3000;
    let tier0 = 0;
    let tier1 = 0;
    let tier2 = 0;
    let miracle = 0;

    for (let i = 0; i < runs; i++) {
      let state = createNewGame(rng);
      for (let t = 1; t <= MAX_TURNS; t++) {
        const choiceIdx = Math.floor(rng() * state.currentChoices.length);
        state = applyPolicyChoice(state, choiceIdx, [], rng);
        if (t < MAX_TURNS) state = advanceTurn(state, rng);
      }

      const end = state.ending!;
      if (end.isMiracle) {
        miracle++;
        expect(end.rank).toBe('SSS');
      } else if (end.id.endsWith('_0')) {
        tier0++;
        expect(['B', 'A']).toContain(end.rank);
      } else if (end.id.endsWith('_1')) {
        tier1++;
        expect(end.rank).toBe('S');
      } else if (end.id.endsWith('_2')) {
        tier2++;
        expect(end.rank).toBe('SSS');
      }
    }

    expect(tier0).toBeGreaterThan(tier1);
    expect(tier1).toBeGreaterThan(tier2);
    expect(tier2).toBeGreaterThan(miracle);
    expect(miracle / runs).toBeGreaterThan(0.015);
    expect(miracle / runs).toBeLessThan(0.045);
  });

  it('keeps security as focus axis even during a 4-failure grand comeback', () => {
    let secState = createNewGame(() => 0.5);
    const secPool = POLICY_EVENTS.filter((e) => e.primaryAxis === 'security');
    for (let t = 1; t <= MAX_TURNS; t++) {
      secState = { ...secState, currentChoices: [secPool[t - 1], secPool[t], secPool[t + 1]] };
      // Fail turns 1, 2, 3, 5; turns 4 and 6 trigger 4-disaster reversals
      const turnRng = t === MAX_TURNS ? () => 0.99 : () => 0.01;
      secState = applyPolicyChoice(secState, 0, [], turnRng);
      if (t === 4) {
        // Turn 4 reversal should not instantly cap security to 100
        expect(secState.stats.security).toBeLessThan(80);
      }
      if (t < MAX_TURNS) secState = advanceTurn(secState, () => 0.5);
    }
    expect(secState.disasterCount).toBe(4);
    expect(secState.stats.security).toBe(100);
    expect(determineFocusAxis(secState.initialStats, secState.stats)).toBe('security');
    expect(secState.ending?.id).toBe('security_2');
    expect(secState.ending?.rank).toBe('SSS');
  });

  it('aligns evaluateEnding rank strictly with ending tier', () => {
    const initial = { wealth: 500, population: 30, food: 15, security: 10, fame: 10 };
    const highFame = { wealth: 5000, population: 100, food: 50, security: 80, fame: 100 };
    const lowFame = { wealth: 5000, population: 100, food: 50, security: 80, fame: 60 };

    // Tier 0 with high fame must NOT inflate to S or SSS
    expect(evaluateEnding(initial, highFame, 0, [], () => 0.99).rank).toBe('A');
    expect(evaluateEnding(initial, highFame, 1, [], () => 0.99).rank).toBe('A');
    // Tier 0 with 0 disasters and low fame yields B
    expect(evaluateEnding(initial, lowFame, 0, [], () => 0.99).rank).toBe('B');
    // Tier 1 yields S, Tier 2 yields SSS
    expect(evaluateEnding(initial, highFame, 2, [], () => 0.99).rank).toBe('S');
    expect(evaluateEnding(initial, highFame, 3, [], () => 0.99).rank).toBe('SSS');
  });
});

describe('i18n JSON integrity (all 9 languages)', () => {
  it('has all UI keys, 32 events, and 16 endings across all 9 locales', () => {
    const requiredUiKeys = Object.keys(ja.ui);

    for (const [code, locale] of Object.entries(ALL_LOCALE_FILES)) {
      for (const uiKey of requiredUiKeys) {
        expect(locale.ui[uiKey], `Missing ui.${uiKey} in ${code}`).toBeTruthy();
      }
      for (const id of ALL_ENDING_IDS) {
        expect(locale.endings[id]?.title, `Missing ending ${id} title in ${code}`).toBeTruthy();
        expect(
          locale.endings[id]?.condition,
          `Missing ending ${id} condition in ${code}`
        ).toBeTruthy();
      }
      for (const ev of POLICY_EVENTS) {
        expect(locale.events[ev.id]?.title, `Missing event ${ev.id} in ${code}`).toBeTruthy();
      }
    }
  });

  it('builds valid SNS share text and URLs for X, Bluesky, and Facebook', () => {
    i18n.setLocaleDataForTest('ja', ja);
    let state = createNewGame(() => 0.5);
    for (let t = 1; t <= MAX_TURNS; t++) {
      state = applyPolicyChoice(state, 0, [], () => 0.99);
      if (t < MAX_TURNS) state = advanceTurn(state, () => 0.5);
    }
    const text = buildShareText(state);
    expect(text).toContain('絶対成功する領地改革');
    const urls = getShareUrls(text, 'https://example.com');
    expect(urls.x).toContain('twitter.com/intent/tweet');
    expect(urls.bluesky).toContain('bsky.app/intent/compose');
    expect(urls.facebook).toContain('facebook.com/sharer/sharer.php');
  });

  it('formats currency according to locale', () => {
    i18n.setLocaleDataForTest('ja', ja);
    expect(i18n.formatWealth(1_000)).toBe('1,000円');

    i18n.setLocaleDataForTest('en', en);
    expect(i18n.formatWealth(1_000)).toBe('$1,000');
  });

  it('toggles audio mute state cleanly and defaults SaveData.muted to false', () => {
    const save = loadSaveData();
    expect(save.muted).toBe(false);

    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);
    audio.setMuted(false);
    expect(audio.isMuted()).toBe(false);
  });
});
