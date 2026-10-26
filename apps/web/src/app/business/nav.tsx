"use client";

import { BarChart3, CalendarDays, CreditCard, ExternalLink, Scissors, Settings, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const items = [
  { href: "/business/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/business/clients", label: "Clients", icon: UserRound },
  { href: "/business/services", label: "Services", icon: Scissors },
  { href: "/business/team", label: "Team", icon: Users },
  { href: "/business/reports", label: "Reports", icon: BarChart3 },
  { href: "/business/settings", label: "Settings", icon: Settings },
  { href: "/business/billing", label: "Billing", icon: CreditCard },
];

export function BusinessNav({ slug }: { slug: string }) {
  const path = usePathname();
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:px-3">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
            path.startsWith(href) ? "bg-brand-50 text-brand-700" : "text-neutral-700 hover:bg-neutral-100",
          )}
        >
          <Icon className="h-4 w-4" /> {label}
        </Link>
      ))}
      <Link href={`/s/${slug}`} target="_blank" className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-500 hover:bg-neutral-100 lg:mt-4">
        <ExternalLink className="h-4 w-4" /> Booking page
      </Link>
      <form action="/auth/signout" method="post" className="shrink-0">
        <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-neutral-500 hover:bg-neutral-100">Log out</button>
      </form>
    </nav>
  );
}
