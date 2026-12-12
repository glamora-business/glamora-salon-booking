"use client";

import { formatINR } from "@app/core";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alert, Button, Card } from "@/components/ui";
import { openCheckout } from "@/lib/razorpay-checkout";
import { startFeaturedPurchase, verifyFeaturedPayment } from "./actions";

type Plan = { days: number; price: number; label: string; blurb: string };

export function PlanPicker({ plans, disabled }: { plans: Plan[]; disabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function buy(days: number) {
    setError(null);
    start(async () => {
      const res = await startFeaturedPurchase(days);
      if (!res.ok) return setError(res.error);
      await openCheckout(res.payment, {
        onSuccess: async (r) => {
          const v = await verifyFeaturedPayment({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          if (!v.ok) setError(v.error);
          router.refresh();
        },
        onDismiss: () => undefined,
        onFailed: setError,
      });
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <Card key={p.days} className="p-5">
            <p className="text-sm text-neutral-500">{p.label}</p>
            <p className="mt-1 text-2xl font-bold">{formatINR(p.price)}</p>
            <p className="mt-1 text-sm text-neutral-500">{p.blurb}</p>
            <Button className="mt-4 w-full" disabled={pending || disabled} onClick={() => buy(p.days)}>
              {pending ? "Opening…" : "Promote my salon"}
            </Button>
          </Card>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
