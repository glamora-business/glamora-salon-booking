"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay"));
    document.body.appendChild(s);
  });
}

export function SubscribeButton({ option, label, outline }: { option: string; label: string; outline?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function subscribe() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/razorpay/subscribe", { method: "POST", body: JSON.stringify({ option }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadCheckout();
      const checkout = new window.Razorpay!({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: data.businessName,
        description: label,
        prefill: data.prefill,
        theme: { color: "#7c3aed" },
        handler: async (payment: Record<string, string>) => {
          const v = await fetch("/api/razorpay/verify", { method: "POST", body: JSON.stringify(payment) });
          if (v.ok) {
            setDone(true);
            router.refresh();
          } else setError("Payment received but verification failed. It will update automatically in a few minutes.");
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      checkout.open();
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  if (done) return <Alert tone="green">You’re subscribed — thank you! 🎉</Alert>;
  return (
    <div className="space-y-3">
      <Button variant={outline ? "outline" : "primary"} className="w-full" onClick={subscribe} disabled={loading}>
        {loading ? "Opening checkout…" : label}
      </Button>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

export function CancelSubscription() {
  const [state, setState] = useState<"idle" | "loading" | "done" | string>("idle");
  if (state === "done") return <Alert tone="green">Cancelled. You keep access until the end of this billing period.</Alert>;
  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        disabled={state === "loading"}
        onClick={async () => {
          if (!confirm("Cancel your subscription at the end of this billing period?")) return;
          setState("loading");
          const res = await fetch("/api/razorpay/cancel", { method: "POST" });
          setState(res.ok ? "done" : (await res.json()).error);
        }}
      >
        Cancel subscription
      </Button>
      {!["idle", "loading", "done"].includes(state) && <Alert>{state}</Alert>}
    </div>
  );
}
