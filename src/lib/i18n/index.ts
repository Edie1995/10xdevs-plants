import { en } from "./locales/en";
import { pl, type MessageKey } from "./locales/pl";

export type { MessageKey };

export const LOCALES = ["pl", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pl";
export const LOCALE_COOKIE = "lang";

export const dictionaries: Record<Locale, Record<MessageKey, string>> = { pl, en };

export type MessageParams = Record<string, string | number>;
export type Translator = (key: MessageKey, params?: MessageParams) => string;

export const parseLocale = (value: unknown): Locale => LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;

const interpolate = (message: string, params?: MessageParams) =>
  params
    ? message.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
    : message;

const createTranslator =
  (locale: Locale): Translator =>
  (key, params) =>
    interpolate(dictionaries[locale][key], params);

// One instance per locale keeps the function identity stable for React hook dependencies.
const translators: Record<Locale, Translator> = { pl: createTranslator("pl"), en: createTranslator("en") };

export const getTranslator = (locale?: unknown): Translator => translators[parseLocale(locale)];

export const defaultTranslator = translators[DEFAULT_LOCALE];

/** Locale of the rendered document; for browser code that runs outside of React. */
export const getDocumentLocale = (): Locale =>
  parseLocale(typeof document === "undefined" ? undefined : document.documentElement.lang);

type PluralBaseKey = "plants.count";

export const translatePlural = (locale: Locale, baseKey: PluralBaseKey, count: number) => {
  const category = new Intl.PluralRules(locale).select(count);
  const key = `${baseKey}.${category}` as MessageKey;
  return getTranslator(locale)(key in dictionaries[locale] ? key : `${baseKey}.other`, { count });
};
