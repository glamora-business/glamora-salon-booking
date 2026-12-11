import "server-only";
import { cookies } from "next/headers";
import { createT, DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** For server components: `const t = await getT();` */
export async function getT() {
  return createT(await getLocale());
}
