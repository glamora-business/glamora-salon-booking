import { formatDate, isSubscriptionUsable } from "@app/core";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { SetupNotice } from "@/components/setup-notice";
import { getCurrentBusiness, requireUser } from "@/lib/auth";
import { BusinessNav } from "./nav";

export const metadata = { title: { default: "Dashboard", template: "%s · Dashboard" } };

export default async function BusinessLayout({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-pathname") ?? "/business";
  await requireUser(path);
  const business = await getCurrentBusiness();

  if (!business) {
    if (path !== "/business/onboarding") redirect("/business/onboarding");
    return (
      <div className="min-h-screen bg-neutral-50">
        <SetupNotice />
        <div className="mx-auto max-w-2xl px-4 py-6">
          <Logo />
        </div>
        {children}
      </div>
    );
  }

  const usable = isSubscriptionUsable(business);
  if (!usable && path !== "/business/billing") redirect("/business/billing");
  const trialDaysLeft = Math.ceil((new Date(business.trial_ends_at).getTime() - Date.now()) / 86_400_000);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 lg:flex-row">
      <aside className="border-b border-neutral-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-4 lg:block">
          <Logo href="/business/calendar" />
          <p className="truncate text-sm font-medium text-neutral-600 lg:mt-4">{business.name}</p>
        </div>
        <BusinessNav slug={business.slug} />
      </aside>
      <div className="min-w-0 flex-1">
        <SetupNotice />
        {business.subscription_status === "trialing" && usable && (
          <div className="flex flex-wrap items-center justify-center gap-2 bg-brand-600 px-4 py-2 text-center text-sm text-white">
            Free trial: {trialDaysLeft} day{trialDaysLeft === 1 ? "" : "s"} left (ends {formatDate(business.trial_ends_at, { day: "numeric", month: "short" })}).
            <Link href="/business/billing" className="font-semibold underline">
              Subscribe now
            </Link>
          </div>
        )}
        {business.subscription_status === "past_due" && (
          <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
            Your last payment failed. <Link href="/business/billing" className="font-semibold underline">Update billing</Link> to keep your account active.
          </div>
        )}
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
