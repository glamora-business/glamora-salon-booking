"use client";

import { canSeeAdminSection, type PlatformRole } from "@app/core";
import { History, LayoutDashboard, LifeBuoy, Menu, MessageSquareText, Store, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Sheet } from "@/components/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/components/ui";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/salons", label: "Salons", icon: Store },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
  { href: "/admin/revenue", label: "Revenue", icon: Wallet },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
  { href: "/admin/audit", label: "Audit log", icon: History },
];

const section = (href: string) => href.split("/")[2] ?? "";
const active = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

export function AdminNav({ role }: { role: PlatformRole }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 pb-3">
      {items.filter((i) => canSeeAdminSection(role, section(i.href))).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium transition-colors lg:py-2 lg:text-sm",
            active(path, href) ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100" : "text-neutral-700 hover:bg-neutral-100",
          )}
        >
          <Icon className="h-5 w-5 lg:h-4 lg:w-4" /> {label}
        </Link>
      ))}
      <form action="/auth/signout" method="post" className="mt-4">
        <button className="w-full rounded-lg px-3 py-3 text-left text-base text-neutral-500 hover:bg-neutral-100 lg:py-2 lg:text-sm">Log out</button>
      </form>
    </nav>
  );
}

export function AdminMobileBar({ role }: { role: PlatformRole }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const current = items.find((i) => active(path, i.href))?.label ?? "Admin";
  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/95 px-2 backdrop-blur sm:px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-neutral-100" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <span className="truncate text-sm font-semibold">{current}</span>
        <div className="ml-auto"><ThemeToggle /></div>
      </div>
      {open && (
        <Sheet title="Navigation" placement="left" hideTitle onClose={() => setOpen(false)}>
          <div className="mb-4">
            <Logo href="/admin" />
            <p className="mt-3 text-sm font-medium text-neutral-600">Glamora admin</p>
          </div>
          <div className="-mx-3">
            <AdminNav role={role} />
          </div>
        </Sheet>
      )}
    </>
  );
}
