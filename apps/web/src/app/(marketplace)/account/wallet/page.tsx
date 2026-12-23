import { daysLeft, formatDate, formatINR, formatGiftCode, packageState, sessionsLeft } from "@app/core";
import { ArrowLeft, Gift, Wallet } from "lucide-react";
import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState } from "@/components/ui";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { giftCardSalesEnabled } from "@/lib/features";
import { createClient } from "@/lib/supabase/server";
import { getBalance, getBoughtGiftCards, getLedger, getPackagePurchases } from "@/lib/wallet";
import { RedeemForm } from "./redeem-form";

export const metadata = { title: "Wallet & gift cards" };

export default async function WalletPage() {
  const user = await requireUser("/account/wallet");
  const t = await getT();
  const db = await createClient();
  const [balance, ledger, packages, gifts] = await Promise.all([
    getBalance(db, user.id),
    getLedger(db, user.id),
    getPackagePurchases(db, user.id),
    getBoughtGiftCards(db, user.id),
  ]);
  const dateFmt = { day: "numeric", month: "short", year: "numeric" } as const;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div>
        <Link href="/account" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t("nav.myBookings")}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t("wallet.title")}</h1>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Wallet className="h-4 w-4" aria-hidden /> {t("wallet.balance")}
        </div>
        <p className="mt-1 text-3xl font-bold text-brand-700">{formatINR(balance)}</p>
        <p className="mt-1 text-xs text-neutral-500">{t("wallet.balanceHint")}</p>
        {giftCardSalesEnabled() && (
          <ButtonLink href="/gift-cards" variant="secondary" size="sm" className="mt-3">
            {t("wallet.buyGift")}
          </ButtonLink>
        )}
      </Card>

      <Card className="p-5">
        <RedeemForm />
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t("wallet.packages")}</h2>
        {packages.length === 0 ? (
          <EmptyState title={t("wallet.noPackages")} />
        ) : (
          <ul className="space-y-3">
            {packages.map((p) => {
              const state = packageState(p);
              return (
                <li key={p.id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{p.name}</p>
                      {state === "expired" && <Badge tone="red">{t("wallet.expired")}</Badge>}
                      {state === "used_up" && <Badge>{t("wallet.used")}</Badge>}
                    </div>
                    {p.business && (
                      <Link href={`/s/${p.business.slug}`} className="text-sm text-brand-700 hover:underline">
                        {p.business.name}
                      </Link>
                    )}
                    <p className="mt-1 text-sm text-neutral-600">
                      {p.kind === "sessions"
                        ? t("wallet.sessionsLeft", { n: sessionsLeft(p), total: p.sessions_total ?? 0 })
                        : t("wallet.memberOff", { percent: p.discount_percent ?? 0 })}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {t("wallet.validTill", { date: formatDate(p.expires_at, dateFmt) })}
                      {state === "active" ? ` · ${daysLeft(p.expires_at)}d` : ""}
                    </p>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {gifts.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("wallet.bought")}</h2>
          <ul className="space-y-3">
            {gifts.map((g) => (
              <li key={g.id}>
                <Card className="flex items-center gap-4 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <Gift className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {formatINR(g.amount)} · {g.recipient_name ?? ""}
                    </p>
                    <p className="select-all font-mono text-sm text-neutral-600">{formatGiftCode(g.code)}</p>
                    <p className="text-xs text-neutral-500">{t(`wallet.giftStatus.${g.status}` as "wallet.giftStatus.active")}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t("wallet.history")}</h2>
        {ledger.length === 0 ? (
          <p className="text-sm text-neutral-500">{t("wallet.noHistory")}</p>
        ) : (
          <Card className="divide-y divide-neutral-100">
            {ledger.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-medium">{t(`wallet.kind.${r.kind}` as "wallet.kind.gift_card")}</p>
                  <p className="text-xs text-neutral-500">{formatDate(r.created_at, dateFmt)}</p>
                </div>
                <p className={r.amount >= 0 ? "font-semibold text-green-700" : "font-semibold text-neutral-700"}>
                  {r.amount >= 0 ? "+" : "−"}
                  {formatINR(Math.abs(r.amount))}
                </p>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
