import { SUPPORTED_LOCALES, type LocaleCode } from './i18n';
import type { SaveData } from './types';

const STORAGE_KEY = 'absolute_success_save_v1';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  unlockedEndings: [],
  locale: 'ja',
  bgmVolume: 0.5,
  seVolume: 0.7,
  muted: false,
};

function isSupportedLocale(val: unknown): val is LocaleCode {
  return typeof val === 'string' && SUPPORTED_LOCALES.some((l) => l.code === val);
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      locale: isSupportedLocale(parsed.locale) ? parsed.locale : 'ja',
      bgmVolume: typeof parsed.bgmVolume === 'number' ? parsed.bgmVolume : 0.5,
      seVolume: typeof parsed.seVolume === 'number' ? parsed.seVolume : 0.7,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}
