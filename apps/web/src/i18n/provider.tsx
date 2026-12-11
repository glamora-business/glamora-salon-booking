"use client";

import { createContext, useContext, useMemo } from "react";
import { createT, DEFAULT_LOCALE, type Locale, type Translate } from "./index";

type Value = { locale: Locale; t: Translate };
const I18nContext = createContext<Value>({ locale: DEFAULT_LOCALE, t: createT(DEFAULT_LOCALE) });

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, t: createT(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** For client components: `const { t, locale } = useI18n();` */
export const useI18n = () => useContext(I18nContext);
