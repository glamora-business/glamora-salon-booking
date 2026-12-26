import { FOUNDING_OFFER } from "@app/core";
import { razorpayPlanId } from "./razorpay";
import { createServiceClient } from "./supabase/server";

/**
 * Whether the launch offer can still be bought: it is set up in Razorpay and places are left.
 * Places are counted on payment, so a few checkouts open at the same moment can go slightly over.
 */
export async function isFoundingOfferOpen(): Promise<boolean> {
  if (!razorpayPlanId("founding") || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const { count, error } = await createServiceClient().from("businesses").select("id", { count: "exact", head: true }).eq("is_founding", true);
  return !error && (count ?? 0) < FOUNDING_OFFER.salons;
}
