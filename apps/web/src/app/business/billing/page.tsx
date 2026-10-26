import { formatDate, formatINR, isSubscriptionUsable } from "@app/core";
import { Check } from "lucide-react";
import { Alert, Badge, Card, PageHeader } from "@/components/ui";
import { site } from "@/config/site";
import { requireBusiness } from "@/lib/auth";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { CancelSubscription, SubscribeButton } from "./subscribe-button";

export const metadata = { title: "Billing" };

export default async function BillingPage() {
  const { business } = await requireBusiness();
  const usable = isSubscriptionUsable(business);
  const status = business.subscription_status;
  const trialOver = status === "trialing" && !usable;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Billing" description="Manage your subscription." />

      {!usable && (
        <Alert tone="amber">
          {trialOver ? "Your free trial has ended." : "Your subscription is inactive."} Subscribe to reopen your calendar and online bookings. Your data is safe.
        </Alert>
      )}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-neutral-500">Current plan</p>
            <p className="mt-1 text-xl font-bold">{site.plan.name}</p>
            <p className="text-sm text-neutral-500">
              {formatINR(site.plan.priceInr)} / month + GST
            </p>
          </div>
          <Badge tone={status === "active" ? "green" : status === "past_due" || !usable ? "red" : "brand"}>
            {status === "trialing" ? (usable ? "Free trial" : "Trial ended") : status.replace("_", " ")}
          </Badge>
        </div>
        <p className="mt-4 text-sm text-neutral-600">
          {status === "trialing" && usable && <>Your trial ends on {formatDate(business.trial_ends_at, { day: "numeric", month: "long", year: "numeric" })}.</>}
          {status === "active" && business.current_period_end && (
            <>Next renewal on {formatDate(business.current_period_end, { day: "numeric", month: "long", year: "numeric" })}.</>
          )}
          {status === "past_due" && <>Your last payment failed. Razorpay will retry automatically; you can also pay now.</>}
        </p>

        <ul className="mt-6 grid gap-2 sm:grid-cols-2">
          {site.plan.features.map((f) => (
            <li key={f} className="flex gap-2 text-sm">
              <Check className="h-5 w-5 shrink-0 text-emerald-600" /> {f}
            </li>
          ))}
        </ul>

        <div className="mt-6">
          {status === "active" ? (
            <CancelSubscription />
          ) : isRazorpayConfigured() ? (
            <SubscribeButton />
          ) : (
            <Alert tone="amber">Razorpay keys aren’t configured yet — add them to enable subscriptions (see SETUP.md).</Alert>
          )}
        </div>
      </Card>
      <p className="text-xs text-neutral-500">
        Payments are processed securely by Razorpay (UPI, cards, net banking). Questions? {site.supportEmail}
      </p>
    </div>
  );
}
