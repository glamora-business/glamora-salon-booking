import { ToastProvider } from "@/components/toast";
import { effectivePlan, formatDate, isSubscriptionUsable } from "@app/core";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { NotificationBell } from "@/components/notification-bell";
import { SetupNotice } from "@/components/setup-notice";
import { ThemeToggle } from "@/components/theme-toggle";
import { getBusinessAccessClaiming, requireUser } from "@/lib/auth";
import { CommandPalette } from "./command-palette";
import { BusinessMobileBar, BusinessNav } from "./nav";

export const metadata = { title: { default: "Dashboard", template: "%s · Dashboard" } };

export default async function BusinessLayout({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-pathname") ?? "/business";
  const user = await requireUser(path);
  const access = await getBusinessAccessClaiming();
  const business = access?.business ?? null;

  if (!business) {
    if (path !== "/business/onboarding") redirect("/business/onboarding");
    return (
      <div className="min-h-screen bg-neutral-50">
        <SetupNotice />
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-4 sm:py-6">
          <Logo />
          <form action="/auth/signout" method="post">
            <button className="rounded-full px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100">Log out</button>
          </form>
        </div>
        {children}
      </div>
    );
  }

  const role = access!.role;
  const usable = isSubscriptionUsable(business);
  if (!usable && role !== "owner") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <Logo />
        <h1 className="mt-8 text-xl font-semibold">This salon&apos;s dashboard is paused</h1>
        <p className="mt-2 text-neutral-600">Ask the salon owner to renew the subscription. You can use it again as soon as they do.</p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button className="rounded-full px-4 py-2 text-sm text-neutral-600 ring-1 ring-neutral-300 hover:bg-neutral-100">Log out</button>
        </form>
      </div>
    );
  }
  if (!usable && path !== "/business/billing") redirect("/business/billing");
  const pro = effectivePlan(business) === "pro";
  const trialDaysLeft = Math.ceil((new Date(business.trial_ends_at).getTime() - Date.now()) / 86_400_000);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 lg:flex-row">
      <aside className="hidden overflow-y-auto border-r border-neutral-200 bg-white shadow-[1px_0_0_rgba(56,40,59,0.02)] lg:sticky lg:top-0 lg:block lg:h-screen lg:w-60 lg:shrink-0 xl:w-64">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <Logo href="/business/calendar" />
            <div className="flex items-center">
              <NotificationBell userId={user.id} />
              <ThemeToggle />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-neutral-50 p-2.5 ring-1 ring-neutral-200">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">{business.name.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-neutral-950">{business.name}</span>
              <span className="block truncate text-xs text-neutral-500">{business.city}</span>
            </span>
          </div>
        </div>
        <BusinessNav slug={business.slug} role={role} pro={pro} />
      </aside>
      <div className="min-w-0 flex-1">
        <BusinessMobileBar slug={business.slug} name={business.name} userId={user.id} role={role} pro={pro} />
        <CommandPalette role={role} />
        <SetupNotice />
        {role === "owner" && business.subscription_status === "trialing" && usable && (
          <div className="flex flex-wrap items-center justify-center gap-2 bg-brand-600 px-4 py-2 text-center text-sm text-white">
            Free trial: {trialDaysLeft} day{trialDaysLeft === 1 ? "" : "s"} left (ends {formatDate(business.trial_ends_at, { day: "numeric", month: "short" })}).
            <Link href="/business/billing" className="font-semibold underline">
              Subscribe now
            </Link>
          </div>
        )}
        {role === "owner" && business.subscription_status === "past_due" && (
          <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
            Your last payment failed. <Link href="/business/billing" className="font-semibold underline">Update billing</Link> to keep your account active.
          </div>
        )}
        <main className="p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 xl:p-10">
          <ToastProvider>{children}</ToastProvider>
        </main>
      </div>
    </div>
  );
}
