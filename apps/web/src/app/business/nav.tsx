"use client";

import { bottomBarSections, canSeeSection, type BusinessRole } from "@app/core";
import { Banknote, BarChart3, CalendarDays, Gift, CalendarOff, Ellipsis, HandCoins, History, LayoutDashboard, Lightbulb, Package, QrCode, CreditCard, ExternalLink, FileText, Megaphone, Menu, MessageSquareText, Scissors, Search, Tag, Settings, UserRound, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notification-bell";
import { Sheet } from "@/components/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/components/ui";

export const navItems = [
  { href: "/business/today", label: "Today", icon: LayoutDashboard },
  { href: "/business/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/business/clients", label: "Clients", icon: UserRound },
  { href: "/business/cash", label: "Cash", icon: Banknote },
  { href: "/business/inventory", label: "Inventory", icon: Package },
  { href: "/business/staff-pay", label: "Staff pay", icon: HandCoins },
  { href: "/business/services", label: "Services", icon: Scissors },
  { href: "/business/team", label: "Team", icon: Users },
  { href: "/business/closures", label: "Closed days", icon: CalendarOff },
  { href: "/business/offers", label: "Offers", icon: Tag },
  { href: "/business/packages", label: "Packages", icon: Gift },
  { href: "/business/share", label: "Share", icon: QrCode },
  { href: "/business/promote", label: "Promote", icon: Megaphone },
  { href: "/business/payments", label: "Payments", icon: Wallet },
  { href: "/business/reviews", label: "Reviews", icon: MessageSquareText },
  { href: "/business/reports", label: "Reports", icon: BarChart3 },
  { href: "/business/insights", label: "Insights", icon: Lightbulb },
  { href: "/business/invoices", label: "Invoices", icon: FileText },
  { href: "/business/activity", label: "Activity", icon: History },
  { href: "/business/settings", label: "Settings", icon: Settings },
  { href: "/business/billing", label: "Billing", icon: CreditCard },
];

const section = (href: string) => href.split("/").pop() ?? "";
export const sectionAllowed = (role: BusinessRole, href: string) => canSeeSection(role, section(href));
const allowed = sectionAllowed;
const PRO_SECTIONS = ["cash", "inventory", "staff-pay", "reports", "offers", "payments", "insights"];

export function BusinessNav({ slug, role, pro }: { slug: string; role: BusinessRole; pro: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 pb-3">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("glamora:open-palette"))}
        className="mb-1 flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2.5 text-left text-sm text-neutral-500 hover:bg-neutral-50"
      >
        <Search className="h-4 w-4" aria-hidden /> Search
        <kbd className="ml-auto hidden rounded border border-neutral-200 px-1.5 text-[11px] lg:block">Ctrl K</kbd>
      </button>
      {navItems.filter((i) => allowed(role, i.href) && (pro || role === "owner" || !PRO_SECTIONS.includes(section(i.href)))).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium transition-colors lg:py-2 lg:text-sm",
            path.startsWith(href) ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100" : "text-neutral-700 hover:bg-neutral-100",
          )}
        >
          <Icon className="h-5 w-5 lg:h-4 lg:w-4" /> {label}
          {!pro && PRO_SECTIONS.includes(section(href)) && <span className="ml-auto text-xs font-semibold text-brand-700">Pro</span>}
        </Link>
      ))}
      <Link
        href={`/s/${slug}`}
        target="_blank"
        className="mt-4 flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium text-neutral-500 hover:bg-neutral-100 lg:py-2 lg:text-sm"
      >
        <ExternalLink className="h-5 w-5 lg:h-4 lg:w-4" /> Booking page
      </Link>
      <form action="/auth/signout" method="post">
        <button className="w-full rounded-lg px-3 py-3 text-left text-base text-neutral-500 hover:bg-neutral-100 lg:py-2 lg:text-sm">Log out</button>
      </form>
    </nav>
  );
}

/** Below `lg`: sticky top bar with the current section and a slide-in drawer for the full nav. */
export function BusinessMobileBar({ slug, name, userId, role, pro }: { slug: string; name: string; userId: string; role: BusinessRole; pro: boolean }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const current = navItems.find((i) => path.startsWith(i.href))?.label ?? "Dashboard";

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/95 px-2 backdrop-blur sm:px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-neutral-100"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold leading-tight">{current}</p>
          <p className="truncate text-xs text-neutral-500">{name}</p>
        </div>
        <NotificationBell userId={userId} />
        <ThemeToggle />
      </div>
      <BottomBar role={role} path={path} onMore={() => setOpen(true)} />
      {open && (
        <Sheet title="Navigation" placement="left" hideTitle onClose={() => setOpen(false)}>
          <div className="mb-4 px-0">
            <Logo href="/business/calendar" />
            <p className="mt-3 truncate text-sm font-medium text-neutral-600">{name}</p>
          </div>
          <div className="-mx-3">
            <BusinessNav slug={slug} role={role} pro={pro} />
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Phone-only bar fixed to the bottom with the sections used every day, plus More for the rest. */
function BottomBar({ role, path, onMore }: { role: BusinessRole; path: string; onMore: () => void }) {
  const pinned = bottomBarSections(role)
    .map((section) => navItems.find((i) => i.href.endsWith(`/${section}`)))
    .filter((i): i is (typeof navItems)[number] => !!i);
  const tab = "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors";
  return (
    <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-neutral-200 bg-white/95 backdrop-blur lg:hidden">
      {pinned.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(tab, active ? "text-brand-700" : "text-neutral-500")}>
            <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-brand-50")}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
      <button type="button" onClick={onMore} className={cn(tab, "cursor-pointer text-neutral-500")}>
        <span className="grid h-8 w-14 place-items-center rounded-full">
          <Ellipsis className="h-5 w-5" aria-hidden />
        </span>
        <span>More</span>
      </button>
    </nav>
  );
}
