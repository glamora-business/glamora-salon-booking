"use client";

// Fresha-style header actions: hamburger only on phones/tablets, inline links from `lg`,
// and one menu that is a full-screen panel on small screens and a dropdown on desktop.
import { ArrowRight, ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "./sheet";
import { buttonClass, cn } from "./ui";
import { useMediaQuery } from "./use-media-query";

type Props = { signedIn: boolean; hasBusiness: boolean };
type Item = { label: string; href: string; accent?: boolean; logout?: boolean };

function menuFor(business: boolean, { signedIn, hasBusiness }: Props) {
  const account: Item[] = signedIn
    ? [{ label: "My bookings", href: "/account", accent: true }]
    : [{ label: "Log in or sign up", href: business ? "/login?next=/business/calendar" : "/user-flow", accent: true }];
  if (business) {
    return {
      title: "For businesses",
      groups: [
        [
          ...(hasBusiness ? [{ label: "Go to dashboard", href: "/business/calendar", accent: true }] : account),
          { label: "Home", href: "/for-business" },
          { label: "Features", href: "/for-business#features" },
          { label: "Pricing", href: "/for-business#pricing" },
        ],
        [{ label: "Help and support", href: "/legal/contact" }, ...(signedIn ? [{ label: "Log out", href: "", logout: true }] : [])],
      ] as Item[][],
      switchTo: { label: "For customers", href: "/" },
    };
  }
  return {
    title: "For customers",
    groups: [
      [
        ...account,
        { label: "Find a salon", href: "/search" },
        { label: "Help and support", href: "/legal/contact" },
        ...(signedIn ? [{ label: "Log out", href: "", logout: true }] : []),
      ],
    ] as Item[][],
    switchTo: hasBusiness ? { label: "Business dashboard", href: "/business/calendar" } : { label: "For businesses", href: "/for-business" },
  };
}

function Row({ item, dense }: { item: Item; dense: boolean }) {
  const cls = cn(
    "flex w-full items-center justify-between gap-3 text-left font-medium hover:bg-neutral-50",
    dense ? "rounded-lg px-3 py-2 text-sm" : "px-5 py-3.5 text-base",
    item.accent && "text-brand-700",
  );
  const chevron = !dense && <ChevronRight className="h-4 w-4 shrink-0 text-neutral-500" />;
  if (item.logout)
    return (
      <form action="/auth/signout" method="post">
        <button className={cls}>
          {item.label} {chevron}
        </button>
      </form>
    );
  return (
    <Link href={item.href} className={cls}>
      {item.label} {chevron}
    </Link>
  );
}

function MenuBody({ business, dense, ...props }: Props & { business: boolean; dense: boolean }) {
  const menu = menuFor(business, props);
  if (dense)
    return (
      <div className="p-2">
        <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-neutral-400">{menu.title}</p>
        {menu.groups.flat().map((item) => (
          <Row key={item.label} item={item} dense />
        ))}
        <div className="my-2 border-t border-neutral-200" />
        <Link href={menu.switchTo.href} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold hover:bg-neutral-50">
          {menu.switchTo.label} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  return (
    <div className="space-y-4">
      <p className="text-[1.75rem] font-bold tracking-tight">{menu.title}</p>
      {menu.groups.map((group, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white py-1.5">
          {group.map((item) => (
            <Row key={item.label} item={item} dense={false} />
          ))}
        </div>
      ))}
      <Link
        href={menu.switchTo.href}
        className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-5 py-5 text-base font-semibold hover:bg-neutral-50"
      >
        {menu.switchTo.label} <ArrowRight className="h-5 w-5" />
      </Link>
    </div>
  );
}

export function SiteNav(props: Props) {
  const { signedIn, hasBusiness } = props;
  const pathname = usePathname();
  const business = pathname.startsWith("/for-business");
  const desktop = useMediaQuery("(min-width: 1024px)", false);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  // Desktop dropdown: close on outside click / Esc (the sheet handles its own).
  useEffect(() => {
    if (!open || !desktop) return;
    const onDown = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, desktop]);

  const primary = business
    ? hasBusiness
      ? { label: "Dashboard", href: "/business/calendar" }
      : { label: "Sign up", href: "/signup?next=/business/onboarding" }
    : null;

  return (
    <div className="flex items-center gap-2">
      <nav className="hidden items-center gap-1 lg:flex">
        {business ? (
          <>
            <Link href="/for-business#features" className={buttonClass("ghost", "md")}>
              Features
            </Link>
            <Link href="/for-business#pricing" className={buttonClass("ghost", "md")}>
              Pricing
            </Link>
          </>
        ) : (
          <>
            {signedIn ? (
              <Link href="/account" className={buttonClass("ghost", "md")}>
                My bookings
              </Link>
            ) : (
              <Link href="/user-flow" className={buttonClass("ghost", "md")}>
                Log in
              </Link>
            )}
            <Link href={hasBusiness ? "/business/calendar" : "/for-business"} className={buttonClass("outline", "md")}>
              {hasBusiness ? "Dashboard" : "For businesses"}
            </Link>
          </>
        )}
      </nav>
      {primary && (
        <Link href={primary.href} className={buttonClass("primary", "md")}>
          {primary.label}
        </Link>
      )}
      <div ref={wrap} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold hover:bg-neutral-100 lg:border lg:border-neutral-200 lg:px-4"
          aria-label="Menu"
          aria-expanded={open}
        >
          <span className="hidden lg:inline">Menu</span>
          <Menu className="h-6 w-6 lg:h-5 lg:w-5" />
        </button>
        {open && desktop && (
          <div role="menu" className="absolute right-0 top-12 z-40 w-64 rounded-2xl border border-neutral-200 bg-white shadow-xl">
            <MenuBody {...props} business={business} dense />
          </div>
        )}
      </div>
      {open && !desktop && (
        <Sheet title="Menu" placement="full" hideTitle onClose={() => setOpen(false)}>
          <MenuBody {...props} business={business} dense={false} />
        </Sheet>
      )}
    </div>
  );
}
