export type LocaleCode =
  | 'ja'
  | 'en'
  | 'es'
  | 'zh-TW'
  | 'zh-CN'
  | 'ko'
  | 'fr'
  | 'it'
  | 'ru';

export interface LocaleData {
  meta: {
    code: string;
    nativeName: string;
    numberLocale: string;
    currency: {
      symbol: string;
      position: 'prefix' | 'suffix';
      rate: number;
    };
    foodUnit: string;
  };
  ui: Record<string, string>;
  stats: Record<string, string>;
  events: Record<
    string,
    {
      title: string;
      desc: string;
      success: string;
      failure: string;
      reversal: string;
    }
  >;
  endings: Record<string, { title: string; epilogue: string; condition: string }>;
}

export const SUPPORTED_LOCALES: { code: LocaleCode; label: string }[] = [
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'ko', label: '한국어' },
  { code: 'fr', label: 'Français' },
  { code: 'it', label: 'Italiano' },
  { code: 'ru', label: 'Русский' },
];

export const PLANNED_LOCALES = [
  'ja',
  'en',
  'es',
  'zh-TW',
  'zh-CN',
  'ko',
  'fr',
  'it',
  'ru',
] as const;

class I18nManager {
  private currentLocale: LocaleCode = 'ja';
  private cache = new Map<LocaleCode, LocaleData>();
  private data: LocaleData | null = null;

  async load(code: LocaleCode): Promise<LocaleData> {
    this.currentLocale = code;
    const cached = this.cache.get(code);
    if (cached) {
      this.data = cached;
      return cached;
    }

    const res = await fetch(`./locales/${code}.json`);
    if (!res.ok) {
      throw new Error(`Failed to load locale: ${code} (${res.status})`);
    }
    const json = (await res.json()) as LocaleData;
    this.cache.set(code, json);
    this.data = json;
    return json;
  }

  /** Used in unit tests to inject locale data without fetch */
  setLocaleDataForTest(code: LocaleCode, data: LocaleData): void {
    this.currentLocale = code;
    this.cache.set(code, data);
    this.data = data;
  }

  get locale(): LocaleCode {
    return this.currentLocale;
  }

  getData(): LocaleData {
    if (!this.data) {
      throw new Error('Locale data not loaded yet');
    }
    return this.data;
  }

  t(key: string): string {
    const d = this.getData();
    return d.ui[key] ?? key;
  }

  formatNumber(value: number): string {
    const d = this.getData();
    return new Intl.NumberFormat(d.meta.numberLocale).format(Math.round(value));
  }

  formatWealth(baseYenValue: number): string {
    const d = this.getData();
    const { symbol, position, rate } = d.meta.currency;
    const converted = Math.round(baseYenValue * rate);
    const formatted = new Intl.NumberFormat(d.meta.numberLocale).format(converted);
    return position === 'prefix' ? `${symbol}${formatted}` : `${formatted}${symbol}`;
  }

  formatFood(tons: number): string {
    const d = this.getData();
    return `${this.formatNumber(tons)}${d.meta.foodUnit}`;
  }
}

export const i18n = new I18nManager();
