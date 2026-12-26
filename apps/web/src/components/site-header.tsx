import { Search } from "lucide-react";
import Link from "next/link";
import { getBusinessAccess, getProfile, getUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { HeaderShell } from "./header-shell";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { NotificationBell } from "./notification-bell";
import { MainNav, SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const user = await getUser();
  const [access, profile] = user ? await Promise.all([getBusinessAccess(), getProfile()]) : [null, null];
  const business = access?.business ?? null;
  const t = await getT();

  return (
    <HeaderShell>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-neutral-950 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-3"
      >
        {t("nav.skip")}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:h-[4.5rem] lg:px-8 xl:max-w-7xl 3xl:max-w-[96rem]">
        <Logo />
        <MainNav hasBusiness={!!business} />
        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <Link
            href="/search"
            aria-label={t("nav.searchSalons")}
            title={t("nav.searchSalons")}
            className="grid h-10 w-10 place-items-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 lg:hidden"
          >
            <Search className="h-5 w-5" />
          </Link>
          <LanguageSwitcher variant="header" />
          <ThemeToggle />
          <span className="mx-1 hidden h-6 w-px bg-neutral-200 lg:block" aria-hidden />
          {user && <NotificationBell userId={user.id} />}
          <SiteNav
            signedIn={!!user}
            hasBusiness={!!business}
            profile={user ? { name: profile?.full_name ?? null, email: profile?.email ?? user.email ?? null, avatarUrl: profile?.avatar_url ?? null, gender: profile?.gender } : null}
          />
        </div>
      </div>
    </HeaderShell>
  );
}
