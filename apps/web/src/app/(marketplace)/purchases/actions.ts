"use server";

import { formatINR, giftCardSchema } from "@app/core";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { giftCardSalesEnabled } from "@/lib/features";
import { sendGiftCardEmails } from "@/lib/gift-card-emails";
import type { PaymentSession } from "@/lib/payment-types";
import { createOrder, isPaymentsConfigured, verifyPaymentSignature } from "@/lib/razorpay";
import { createClient, createServiceClient } from "@/lib/supabase/server";

type Started = { ok: true; payment: PaymentSession } | { ok: false; error: string };

/** Creates the order row (the amount is fixed here, on the server) and a Razorpay order for it. */
async function startOrder(params: {
  userId: string;
  kind: "gift_card" | "package";
  amount: number;
  packageId?: string;
  details?: Record<string, string>;
  description: string;
  prefillEmail?: string;
}): Promise<Started> {
  const db = createServiceClient();
  const { data: order, error } = await db
    .from("purchase_orders")
    .insert({ user_id: params.userId, kind: params.kind, amount: params.amount, package_id: params.packageId ?? null, details: params.details ?? {} })
    .select("id")
    .single();
  if (error || !order) return { ok: false, error: "Could not start the purchase. Please try again." };
  try {
    const rzp = await createOrder({ amountInr: params.amount, receipt: order.id, notes: { kind: params.kind, purchase_order_id: order.id } });
    await db.from("purchase_orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);
    return {
      ok: true,
      payment: {
        appointmentId: order.id,
        orderId: rzp.id,
        amountPaise: Math.round(params.amount * 100),
        keyId: process.env.RAZORPAY_KEY_ID!,
        businessName: "Glamora",
        description: `${params.description} (${formatINR(params.amount)})`,
        prefill: { email: params.prefillEmail },
      },
    };
  } catch (e) {
    await db.from("purchase_orders").update({ status: "failed" }).eq("id", order.id);
    console.error("purchase order failed", e);
    return { ok: false, error: "We could not start the payment. Please try again." };
  }
}

export async function startGiftCardPurchase(input: unknown): Promise<Started> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to buy a gift card." };
  if (!giftCardSalesEnabled()) return { ok: false, error: "Gift cards are not on sale yet." };
  if (!isPaymentsConfigured()) return { ok: false, error: "Online payments are not available right now." };
  const parsed = giftCardSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details and try again." };
  const g = parsed.data;
  return startOrder({
    userId: user.id,
    kind: "gift_card",
    amount: g.amount,
    details: { recipient_name: g.recipient_name, recipient_email: g.recipient_email, message: g.message ?? "" },
    description: `Glamora gift card for ${g.recipient_name}`,
    prefillEmail: user.email ?? undefined,
  });
}

/** Buys a package or membership. The price is read from the database, never from the browser. */
export async function startPackagePurchase(packageId: string): Promise<Started> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to buy a package." };
  if (!isPaymentsConfigured()) return { ok: false, error: "Online payments are not available right now." };
  // RLS only returns active packages of live salons.
  const { data } = await (await createClient())
    .from("packages")
    .select("id, name, price, business:businesses(name)")
    .eq("id", packageId)
    .eq("is_active", true)
    .maybeSingle();
  const pkg = data as unknown as { id: string; name: string; price: number; business: { name: string } | null } | null;
  if (!pkg) return { ok: false, error: "This package is no longer available." };
  return startOrder({
    userId: user.id,
    kind: "package",
    amount: Number(pkg.price),
    packageId: pkg.id,
    description: `${pkg.name} at ${pkg.business?.name ?? "the salon"}`,
    prefillEmail: user.email ?? undefined,
  });
}

/** Called after Checkout reports success. The signature is verified here; the browser result alone is never trusted. */
export async function verifyPurchase(input: { orderId: string; paymentId: string; signature: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) return { ok: false, error: "We could not verify this payment." };
  const db = createServiceClient();
  const { data: order } = await db.from("purchase_orders").select("id, user_id, amount").eq("razorpay_order_id", input.orderId).maybeSingle();
  if (!order || order.user_id !== user.id) return { ok: false, error: "Order not found." };
  const res = await db.rpc("fulfill_purchase", { p_order_id: input.orderId, p_payment_id: input.paymentId, p_amount: order.amount });
  if (res.error || !["fulfilled", "already"].includes(res.data as string)) return { ok: false, error: "We could not confirm this payment. Please contact support." };
  if (res.data === "fulfilled") await sendGiftCardEmails(order.id);
  revalidatePath("/account/wallet");
  return { ok: true };
}
