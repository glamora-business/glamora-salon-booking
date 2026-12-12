import { en, type MessageKey } from "./messages/en";
import { hi } from "./messages/hi";

export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "glamora-locale";

/** Name of each language in its own script, shown in the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी" };
/** Short label for the compact header switcher. */
export const LOCALE_SHORT: Record<Locale, string> = { en: "EN", hi: "हि" };
/** Value for <html lang>. */
export const HTML_LANG: Record<Locale, string> = { en: "en-IN", hi: "hi-IN" };

export const dictionaries: Record<Locale, Record<string, string>> = { en, hi };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export type Translate = (key: MessageKey | (string & {}), vars?: Record<string, string | number>) => string;

/** Builds a translate function. Missing keys fall back to English, then to the key itself. */
export function createT(locale: Locale): Translate {
  return (key, vars) => {
    const text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
    return vars ? text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? `{${name}}`)) : text;
  };
}
