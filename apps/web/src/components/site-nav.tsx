"use client";

// Fresha-style header actions: hamburger only on phones/tablets, inline links from `lg`,
// and one menu that is a full-screen panel on small screens and a dropdown on desktop.
import { REWARDS_ENABLED } from "@app/core";
import { ArrowRight, ChevronDown, ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import type { Translate } from "@/i18n";
import { Avatar, type AvatarGender } from "./avatar";
import { Sheet } from "./sheet";
import { buttonClass, cn } from "./ui";
import { useMediaQuery } from "./use-media-query";

export type NavProfile = { name: string | null; email: string | null; avatarUrl: string | null; gender: AvatarGender };
type Props = { signedIn: boolean; hasBusiness: boolean; profile?: NavProfile | null };
type Item = { label: string; href: string; accent?: boolean; logout?: boolean };

function menuFor(business: boolean, { signedIn, hasBusiness }: Props, t: Translate) {
  const account: Item[] = signedIn
    ? [
        { label: t("nav.myBookings"), href: "/account", accent: true },
        { label: t("nav.favourites"), href: "/account/favourites" },
        ...(REWARDS_ENABLED ? [{ label: t("nav.rewards"), href: "/account/rewards" }] : []),
        { label: t("nav.wallet"), href: "/account/wallet" },
        { label: t("nav.profile"), href: "/account/profile" },
      ]
    : [{ label: t("nav.logInOrSignUp"), href: business ? "/login?next=/business/calendar" : "/user-flow", accent: true }];
  if (business) {
    return {
      title: t("nav.forBusinesses"),
      groups: [
        [
          ...(hasBusiness ? [{ label: t("nav.goToDashboard"), href: "/business/calendar", accent: true }] : account),
          { label: t("nav.home"), href: "/for-business" },
          { label: t("nav.features"), href: "/for-business#features" },
          { label: t("nav.pricing"), href: "/pricing" },
        ],
        [{ label: t("nav.help"), href: "/contact" }, ...(signedIn ? [{ label: t("nav.logOut"), href: "", logout: true }] : [])],
      ] as Item[][],
      switchTo: { label: t("nav.forCustomers"), href: "/" },
    };
  }
  return {
    title: t("nav.forCustomers"),
    groups: [
      [
        ...account,
        { label: t("nav.findSalon"), href: "/search" },
        { label: t("nav.help"), href: "/contact" },
        ...(signedIn ? [{ label: t("nav.logOut"), href: "", logout: true }] : []),
      ],
    ] as Item[][],
    switchTo: hasBusiness ? { label: t("nav.businessDashboard"), href: "/business/calendar" } : { label: t("nav.forBusinesses"), href: "/for-business" },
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

function ProfileHeader({ profile, dense }: { profile: NavProfile; dense: boolean }) {
  return (
    <Link href="/account/profile" className={cn("flex items-center gap-3 hover:bg-neutral-50", dense ? "rounded-lg px-3 py-2" : "rounded-2xl border border-neutral-200 bg-white p-4")}>
      <Avatar url={profile.avatarUrl} name={profile.name} gender={profile.gender} size={dense ? 40 : 52} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{profile.name || profile.email}</span>
        {profile.name && <span className="block truncate text-xs text-neutral-500">{profile.email}</span>}
      </span>
    </Link>
  );
}

function MenuBody({ business, dense, ...props }: Props & { business: boolean; dense: boolean }) {
  const { t } = useI18n();
  const menu = menuFor(business, props, t);
  const head = props.signedIn && props.profile ? <ProfileHeader profile={props.profile} dense={dense} /> : null;
  if (dense)
    return (
      <div className="p-2">
        {head}
        {head && <div className="my-2 border-t border-neutral-200" />}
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
      {head}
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

/** Centre links on desktop, with the current page highlighted. Phones use the menu instead. */
export function MainNav({ hasBusiness }: { hasBusiness: boolean }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const business = pathname.startsWith("/for-business");
  const links = business
    ? [
        { label: t("nav.features"), href: "/for-business#features" },
        { label: t("nav.pricing"), href: "/pricing" },
        { label: t("nav.forCustomers"), href: "/" },
      ]
    : [
        { label: t("nav.findSalon"), href: "/search" },
        { label: hasBusiness ? t("nav.dashboard") : t("nav.forBusinesses"), href: hasBusiness ? "/business/calendar" : "/for-business" },
      ];
  return (
    <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
      {links.map((l) => {
        const active = !l.href.includes("#") && (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href));
        return (
          <Link
            key={l.label}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-semibold transition-colors hover:bg-neutral-100",
              active ? "text-brand-700 after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brand-600" : "text-neutral-700",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SiteNav(props: Props) {
  const { signedIn, hasBusiness } = props;
  const { t } = useI18n();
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
      ? { label: t("nav.dashboard"), href: "/business/calendar" }
      : { label: t("nav.signUp"), href: "/signup?next=/business/onboarding" }
    : null;

  return (
    <div className="flex items-center gap-2">
      <nav className="hidden items-center gap-1 lg:flex">
        {!business &&
          (signedIn ? (
            <Link href="/account" className={buttonClass("ghost", "md")}>
              {t("nav.myBookings")}
            </Link>
          ) : (
            <>
              <Link href="/user-flow" className={buttonClass("ghost", "md", "whitespace-nowrap hover:bg-neutral-100")}>
                {t("nav.logIn")}
              </Link>
              <Link href="/signup" className={buttonClass("primary", "md", "group whitespace-nowrap")}>
                {t("nav.signUp")}
                <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </>
          ))}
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
          className={cn("flex h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold hover:bg-neutral-100 lg:border lg:border-neutral-200", signedIn && props.profile ? "lg:pl-1.5 lg:pr-3" : "lg:px-4")}
          aria-label={t("nav.menu")}
          aria-expanded={open}
        >
          {signedIn && props.profile ? (
            <>
              <Avatar url={props.profile.avatarUrl} name={props.profile.name} gender={props.profile.gender} size={32} />
              <span className="hidden max-w-[8rem] truncate lg:inline">{props.profile.name?.split(" ")[0] || t("nav.menu")}</span>
              <ChevronDown className="hidden h-4 w-4 lg:block" aria-hidden />
            </>
          ) : (
            <>
              <span className="hidden lg:inline">{t("nav.menu")}</span>
              <Menu className="h-6 w-6 lg:h-5 lg:w-5" />
            </>
          )}
        </button>
        {open && desktop && (
          <div role="menu" className="absolute right-0 top-12 z-40 w-64 rounded-2xl border border-neutral-200 bg-white shadow-xl">
            <MenuBody {...props} business={business} dense />
          </div>
        )}
      </div>
      {open && !desktop && (
        <Sheet title={t("nav.menu")} placement="full" hideTitle onClose={() => setOpen(false)}>
          <MenuBody {...props} business={business} dense={false} />
        </Sheet>
      )}
    </div>
  );
}
