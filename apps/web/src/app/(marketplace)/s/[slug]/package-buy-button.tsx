"use client";

import { formatINR } from "@app/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { openCheckout } from "@/lib/razorpay-checkout";
import { startPackagePurchase, verifyPurchase } from "../../purchases/actions";

export function PackageBuyButton({ packageId, price, loginHref, loggedIn }: { packageId: string; price: number; loginHref: string; loggedIn: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  if (!loggedIn) {
    return (
      <Link href={loginHref} className="text-sm font-semibold text-brand-700 hover:underline">
        {t("pkg.login")}
      </Link>
    );
  }

  function buy() {
    setMessage(null);
    start(async () => {
      const res = await startPackagePurchase(packageId);
      if (!res.ok) return setMessage({ text: res.error, ok: false });
      await openCheckout(res.payment, {
        onSuccess: async (r) => {
          const v = await verifyPurchase({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          setMessage(v.ok ? { text: t("pkg.bought"), ok: true } : { text: v.error, ok: false });
          if (v.ok) router.refresh();
        },
        onDismiss: () => undefined,
        onFailed: (text) => setMessage({ text, ok: false }),
      });
    });
  }

  return (
    <div className="text-right">
      <Button size="sm" onClick={buy} disabled={pending}>
        {t("pkg.buy", { amount: formatINR(price) })}
      </Button>
      {message && (
        <p className={message.ok ? "mt-1 text-xs text-emerald-700" : "mt-1 text-xs text-red-600"} role="status">
          {message.text}
        </p>
      )}
    </div>
  );
}
