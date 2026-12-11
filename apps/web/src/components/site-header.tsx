import { getCurrentBusiness, getUser } from "@/lib/auth";
import { Logo } from "./logo";
import { NotificationBell } from "./notification-bell";
import { SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const user = await getUser();
  const business = user ? await getCurrentBusiness() : null;

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/70 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[4.5rem] lg:px-8 xl:max-w-7xl 3xl:max-w-[96rem]">
        <Logo />
        <div className="flex items-center gap-1">
          {user && <NotificationBell userId={user.id} />}
          <ThemeToggle />
          <SiteNav signedIn={!!user} hasBusiness={!!business} />
        </div>
      </div>
    </header>
  );
}
