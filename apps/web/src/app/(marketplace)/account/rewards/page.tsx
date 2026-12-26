import { formatDate, formatINR, loyaltyProgress, LOYALTY_EVERY, REWARDS_ENABLED, referralLink, REWARD_AMOUNT_INR, REWARD_MIN_SPEND_INR, type RewardKind } from "@app/core";
import { redirect } from "next/navigation";
import { Gift, Sparkles } from "lucide-react";
import { site } from "@/config/site";
import { Card, EmptyState } from "@/components/ui";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ShareButton } from "../share-button";
import { ApplyReferralForm } from "./apply-referral-form";

export const metadata = { title: "Rewards" };

type RewardRow = {
  id: string;
  reward_kind: RewardKind;
  expires_at: string | null;
  min_spend: number;
  value: number;
  coupon_redemptions: { appointment: { status: string } | null }[];
};

export default async function RewardsPage() {
  if (!REWARDS_ENABLED) redirect("/account");
  const user = await requireUser("/account/rewards");
  const t = await getT();
  const db = await createClient();

  const [profile, rewards, completed, booked] = await Promise.all([
    db.from("profiles").select("referral_code, referred_by").eq("id", user.id).maybeSingle(),
    db
      .from("coupons")
      .select("id, reward_kind, expires_at, min_spend, value, coupon_redemptions(appointment:appointments(status))")
      .eq("owner_user_id", user.id)
      .not("reward_kind", "is", null)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("customer_id", user.id).eq("status", "completed"),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("customer_id", user.id).neq("status", "cancelled"),
  ]);

  const code = (profile.data?.referral_code as string | undefined) ?? "";
  const referred = !!profile.data?.referred_by;
  const now = Date.now();
  const available = ((rewards.data ?? []) as unknown as RewardRow[]).filter((r) => {
    const live = !r.expires_at || new Date(r.expires_at).getTime() > now;
    const used = r.coupon_redemptions.some((x) => x.appointment && x.appointment.status !== "cancelled");
    return live && !used;
  });
  const progress = loyaltyProgress(completed.count ?? 0);
  const link = code ? referralLink(site.url, code) : "";
  const canApplyCode = !referred && (booked.count ?? 0) === 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("rewards.title")}</h1>
      <p className="mt-2 text-neutral-600">{t("rewards.intro", { amount: formatINR(REWARD_AMOUNT_INR) })}</p>

      {code && (
        <Card className="mt-6 p-5">
          <p className="text-sm text-neutral-500">{t("rewards.yourCode")}</p>
          <p className="mt-1 select-all font-heading text-3xl font-bold tracking-wider text-brand-700">{code}</p>
          <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-neutral-600">
            <li>{t("rewards.how1")}</li>
            <li>{t("rewards.how2", { amount: formatINR(REWARD_AMOUNT_INR), min: formatINR(REWARD_MIN_SPEND_INR) })}</li>
            <li>{t("rewards.how3", { amount: formatINR(REWARD_AMOUNT_INR) })}</li>
          </ol>
          <div className="mt-4">
            <ShareButton text={t("rewards.shareText", { amount: formatINR(REWARD_AMOUNT_INR), code })} url={link} />
          </div>
        </Card>
      )}

      <Card className="mt-6 p-5">
        <div className="flex items-center gap-2 font-semibold">
          <Sparkles className="h-4 w-4 text-brand-600" aria-hidden /> {t("rewards.loyaltyTitle")}
        </div>
        <p className="mt-1 text-sm text-neutral-600">{t("rewards.loyaltyText", { n: LOYALTY_EVERY, amount: formatINR(REWARD_AMOUNT_INR) })}</p>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={LOYALTY_EVERY}
          aria-valuenow={progress.inCycle}
          aria-label={t("rewards.loyaltyTitle")}
        >
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${(progress.inCycle / LOYALTY_EVERY) * 100}%` }} />
        </div>
        <p className="mt-2 text-sm text-neutral-500">{t("rewards.progress", { done: progress.inCycle, total: LOYALTY_EVERY })}</p>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold">{t("rewards.available")}</h2>
      {available.length === 0 ? (
        <EmptyState title={t("rewards.none")} description={t("rewards.noneText")} />
      ) : (
        <ul className="space-y-3">
          {available.map((r) => (
            <li key={r.id}>
              <Card className="flex items-center gap-4 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                  <Gift className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {formatINR(r.value)} off · {t(`rewards.kind.${r.reward_kind}` as "rewards.kind.loyalty")}
                  </p>
                  <p className="text-sm text-neutral-500">
                    {t("rewards.minSpend", { amount: formatINR(r.min_spend) })}
                    {r.expires_at ? ` · ${t("rewards.expires", { date: formatDate(r.expires_at, { day: "numeric", month: "short", year: "numeric" }) })}` : ""}
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-neutral-500">{t("rewards.autoApply")}</p>

      {canApplyCode && (
        <Card className="mt-8 p-5">
          <ApplyReferralForm />
        </Card>
      )}
    </div>
  );
}
