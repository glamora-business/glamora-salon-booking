import Link from "next/link";
import { getCurrentBusiness, getUser } from "@/lib/auth";
import { Logo } from "./logo";
import { buttonClass } from "./ui";

export async function SiteHeader() {
  const user = await getUser();
  const business = user ? await getCurrentBusiness() : null;

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2">
          {!business && (
            <Link href="/for-business" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
              For business
            </Link>
          )}
          {user ? (
            <>
              <Link href="/account" className={buttonClass("ghost", "sm")}>
                My bookings
              </Link>
              {business && (
                <Link href="/business/calendar" className={buttonClass("primary", "sm")}>
                  Dashboard
                </Link>
              )}
              <form action="/auth/signout" method="post">
                <button className={buttonClass("ghost", "sm")}>Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass("ghost", "sm")}>
                Log in
              </Link>
              <Link href="/signup" className={buttonClass("primary", "sm")}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
