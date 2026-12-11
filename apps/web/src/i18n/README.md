# Translations (i18n)

Glamora ships in English (`en`) and Hindi (`hi`). The active language is stored in the `glamora-locale` cookie and
read on the server, so pages render in the right language without a flash.

## Use a translation

Server components:

```tsx
import { getT } from "@/i18n/server";

const t = await getT();
<h1>{t("home.title")}</h1>
<p>{t("home.salonsIn", { city: "Pune" })}</p> // "Salons in {city}"
```

Client components:

```tsx
import { useI18n } from "@/i18n/provider";

const { t, locale } = useI18n();
```

## Add or change a string

1. Add the key and English text to `messages/en.ts` (English is the source of truth).
2. Add the Hindi text to `messages/hi.ts`. It is typed against the English keys, so a missing key fails `npm run typecheck`.
3. Use `{name}` placeholders for dynamic values and pass them as the second argument of `t()`.

Missing keys fall back to English at runtime, and then to the key itself.

## Add a new language

1. Add the code to `LOCALES`, `LOCALE_NAMES` and `HTML_LANG` in `index.ts`.
2. Create `messages/<code>.ts` typed as `Record<MessageKey, string>` and register it in `dictionaries`.

## Translated so far

Header menu, home page, search bar and footer. Still English: salon pages, booking flow, account, login/signup, legal pages,
the announcement strip and the business dashboard (follow-up work).
