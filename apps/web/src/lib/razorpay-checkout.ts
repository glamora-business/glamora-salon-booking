import type { PaymentSession } from "./payment-types";

type CheckoutResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: string, cb: (r: { error?: { description?: string } }) => void): void };

type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;
const getRazorpay = () => (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (getRazorpay()) return resolve();
    const el = document.createElement("script");
    el.src = "https://checkout.razorpay.com/v1/checkout.js";
    el.onload = () => resolve();
    el.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.body.appendChild(el);
  });
}

/** Opens Razorpay Checkout. Success is only a hint: the server re-verifies the signature before confirming. */
export async function openCheckout(
  s: PaymentSession,
  handlers: { onSuccess: (r: CheckoutResponse) => void; onDismiss: () => void; onFailed: (message: string) => void },
) {
  try {
    await loadScript();
  } catch (e) {
    return handlers.onFailed((e as Error).message);
  }
  const rzp = new (getRazorpay()!)({
    key: s.keyId,
    order_id: s.orderId,
    amount: s.amountPaise,
    currency: "INR",
    name: s.businessName,
    description: s.description,
    prefill: s.prefill,
    theme: { color: "#7c3aed" },
    handler: handlers.onSuccess,
    modal: { ondismiss: handlers.onDismiss },
  });
  rzp.on("payment.failed", (r) => handlers.onFailed(r.error?.description ?? "Payment failed. Please try again."));
  rzp.open();
}
