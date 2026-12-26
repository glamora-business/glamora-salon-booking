"use client";

import { canSeeSection, type BusinessRole } from "@app/core";
import { Banknote, BarChart3, CalendarDays, HandCoins, History, Package, CreditCard, ExternalLink, FileText, Megaphone, Menu, MessageSquareText, Scissors, Tag, Settings, UserRound, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notification-bell";
import { Sheet } from "@/components/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/components/ui";

const items = [
  { href: "/business/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/business/clients", label: "Clients", icon: UserRound },
  { href: "/business/cash", label: "Cash", icon: Banknote },
  { href: "/business/inventory", label: "Inventory", icon: Package },
  { href: "/business/staff-pay", label: "Staff pay", icon: HandCoins },
  { href: "/business/services", label: "Services", icon: Scissors },
  { href: "/business/team", label: "Team", icon: Users },
  { href: "/business/offers", label: "Offers", icon: Tag },
  { href: "/business/promote", label: "Promote", icon: Megaphone },
  { href: "/business/payments", label: "Payments", icon: Wallet },
  { href: "/business/reviews", label: "Reviews", icon: MessageSquareText },
  { href: "/business/reports", label: "Reports", icon: BarChart3 },
  { href: "/business/invoices", label: "Invoices", icon: FileText },
  { href: "/business/activity", label: "Activity", icon: History },
  { href: "/business/settings", label: "Settings", icon: Settings },
  { href: "/business/billing", label: "Billing", icon: CreditCard },
];

const section = (href: string) => href.split("/").pop() ?? "";
const allowed = (role: BusinessRole, href: string) => canSeeSection(role, section(href));
const PRO_SECTIONS = ["cash", "inventory", "staff-pay", "reports", "offers", "payments"];

export function BusinessNav({ slug, role, pro }: { slug: string; role: BusinessRole; pro: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 pb-3">
      {items.filter((i) => allowed(role, i.href) && (pro || role === "owner" || !PRO_SECTIONS.includes(section(i.href)))).map(({ href, label, icon: Icon }) => (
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
  const current = items.find((i) => path.startsWith(i.href))?.label ?? "Dashboard";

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
