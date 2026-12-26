"use client";

import { formatINR, GIFT_CARD_AMOUNTS, GIFT_CARD_MESSAGE_MAX } from "@app/core";
import { useState, useTransition } from "react";
import { Alert, Button, Card, Field, Input, Textarea, cn } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { openCheckout } from "@/lib/razorpay-checkout";
import { startGiftCardPurchase, verifyPurchase } from "../purchases/actions";

export function GiftCardForm({ email }: { email: string }) {
  const { t } = useI18n();
  const [amount, setAmount] = useState<number>(GIFT_CARD_AMOUNTS[1]);
  const [name, setName] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function buy() {
    setError(null);
    setDone(false);
    start(async () => {
      const res = await startGiftCardPurchase({ amount, recipient_name: name, recipient_email: to, message });
      if (!res.ok) return setError(res.error);
      await openCheckout(res.payment, {
        onSuccess: async (r) => {
          const v = await verifyPurchase({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          if (v.ok) setDone(true);
          else setError(v.error);
        },
        onDismiss: () => undefined,
        onFailed: setError,
      });
    });
  }

  return (
    <Card className="mt-6 space-y-4 p-5">
      <div>
        <p className="mb-2 text-sm font-medium">{t("gift.amount")}</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("gift.amount")}>
          {GIFT_CARD_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={amount === a}
              onClick={() => setAmount(a)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-semibold",
                amount === a ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 text-neutral-700 hover:border-neutral-300",
              )}
            >
              {formatINR(a)}
            </button>
          ))}
        </div>
      </div>
      <Field label={t("gift.recipientName")}>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" />
      </Field>
      <Field label={t("gift.recipientEmail")}>
        <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} maxLength={120} autoComplete="off" placeholder={email ? undefined : ""} />
      </Field>
      <Field label={t("gift.message")}>
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={GIFT_CARD_MESSAGE_MAX} rows={3} />
      </Field>
      <p className="text-xs text-neutral-500">{t("gift.validity")}</p>
      {error && <Alert>{error}</Alert>}
      {done && <Alert tone="green">{t("gift.success")}</Alert>}
      <Button className="w-full" disabled={pending || !name.trim() || !to.trim()} onClick={buy}>
        {pending ? t("gift.opening") : t("gift.buy", { amount: formatINR(amount) })}
      </Button>
    </Card>
  );
}
