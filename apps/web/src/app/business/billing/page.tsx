import { effectivePlan, formatDate, formatINR, FOUNDING_OFFER, isSubscriptionUsable, PLAN_IDS, PLANS, type PlanId } from "@app/core";
import { Check } from "lucide-react";
import { Alert, Badge, Card, PageHeader } from "@/components/ui";
import { site } from "@/config/site";
import { requireBusiness } from "@/lib/auth";
import { isFoundingOfferOpen } from "@/lib/founding";
import { isRazorpayConfigured, razorpayPlanId } from "@/lib/razorpay";
import { CancelSubscription, SubscribeButton } from "./subscribe-button";

export const metadata = { title: "Billing" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ upgrade?: string }> }) {
  const { business } = await requireBusiness();
  const { upgrade } = await searchParams;
  const usable = isSubscriptionUsable(business);
  const status = business.subscription_status;
  const trialOver = status === "trialing" && !usable;
  const active = status === "active";
  const configured = isRazorpayConfigured();
  const founding = !active && !business.is_founding && (await isFoundingOfferOpen());

  const currentName = status === "trialing" ? "Free trial (all Pro features)" : PLANS[effectivePlan(business)].name;
  const currentPrice =
    status === "trialing"
      ? null
      : business.billing_period === "yearly"
        ? `${formatINR(PLANS[business.plan].yearly)} / year + GST`
        : `${formatINR(business.is_founding ? FOUNDING_OFFER.monthly : PLANS[business.plan].monthly)} / month + GST`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Billing" description="Manage your subscription." />

      {!usable && (
        <Alert tone="amber">
          {trialOver ? "Your free trial has ended." : "Your subscription is inactive."} Subscribe to reopen your calendar and online bookings. Your data is safe.
        </Alert>
      )}
      {usable && upgrade && <Alert tone="amber">That section is part of Glamora Pro.</Alert>}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-neutral-500">Current plan</p>
            <p className="mt-1 text-xl font-bold">{currentName}</p>
            {currentPrice && <p className="text-sm text-neutral-500">{currentPrice}</p>}
          </div>
          <Badge tone={active ? "green" : status === "past_due" || !usable ? "red" : "brand"}>
            {status === "trialing" ? (usable ? "Free trial" : "Trial ended") : status.replace("_", " ")}
          </Badge>
        </div>
        <p className="mt-4 text-sm text-neutral-600">
          {status === "trialing" && usable && <>Your trial ends on {formatDate(business.trial_ends_at, { day: "numeric", month: "long", year: "numeric" })}.</>}
          {active && business.current_period_end && (
            <>Next renewal on {formatDate(business.current_period_end, { day: "numeric", month: "long", year: "numeric" })}.</>
          )}
          {status === "past_due" && <>Your last payment failed. Razorpay will retry automatically; you can also pay now.</>}
        </p>
        {active && (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-neutral-600">To move to another plan or to yearly billing, write to {site.supportEmail}.</p>
            <CancelSubscription />
          </div>
        )}
      </Card>

      {!active && founding && (
        <Card className="space-y-3 p-5 sm:p-6">
          <p className="font-semibold text-brand-700">Launch offer: Pro at {formatINR(FOUNDING_OFFER.monthly)} / month + GST</p>
          <p className="text-sm text-neutral-600">
            For the first {FOUNDING_OFFER.salons} salons, for {FOUNDING_OFFER.months} months. After that you choose a plan again at the regular price.
          </p>
          <SubscribeButton option="founding" label={`Subscribe at ${formatINR(FOUNDING_OFFER.monthly)} / month`} />
        </Card>
      )}

      {!active && (
        <div className="grid gap-4 sm:grid-cols-2">
          {PLAN_IDS.map((id: PlanId) => {
            const plan = PLANS[id];
            const options = (["monthly", "yearly"] as const).filter((period) => razorpayPlanId(`${id}_${period}`));
            return (
              <Card key={id} className="flex flex-col p-5 sm:p-6">
                <p className="font-semibold text-brand-700">{plan.name}</p>
                <p className="mt-1">
                  <span className="text-3xl font-extrabold">{formatINR(plan.monthly)}</span>
                  <span className="text-sm text-neutral-500"> / month + GST</span>
                </p>
                <p className="text-sm text-neutral-500">or {formatINR(plan.yearly)} / year (2 months free)</p>
                <ul className="mt-4 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2 text-sm">
                      <Check className="h-5 w-5 shrink-0 text-emerald-600" /> {f}
                    </li>
                  ))}
                </ul>
                {configured && (
                  <div className="mt-auto space-y-2 pt-5">
                    {options.map((period) => (
                      <SubscribeButton
                        key={period}
                        option={`${id}_${period}`}
                        outline={period === "yearly"}
                        label={period === "monthly" ? "Pay monthly" : "Pay yearly"}
                      />
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {!configured && <Alert tone="amber">Razorpay keys aren’t configured yet — add them to enable subscriptions (see SETUP.md).</Alert>}
      <p className="text-xs text-neutral-500">
        Payments are processed securely by Razorpay (UPI, cards, net banking). Questions? {site.supportEmail}
      </p>
    </div>
  );
}
