"use server";

import { normalizeGiftCode } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type RedeemState = { error?: boolean; amount?: number } | undefined;

/** Redeems a gift card code. The database checks the code, expiry and the wrong-attempt limit. */
export async function redeemGiftCard(_prev: RedeemState, formData: FormData): Promise<RedeemState> {
  await requireUser("/account/wallet");
  const code = normalizeGiftCode(String(formData.get("code") ?? ""));
  if (!code) return { error: true };
  const { data, error } = await (await createClient()).rpc("redeem_gift_card", { p_code: code });
  const row = (Array.isArray(data) ? data[0] : data) as { ok: boolean; amount: number } | null;
  if (error || !row?.ok) return { error: true };
  revalidatePath("/account/wallet");
  return { amount: Number(row.amount) };
}
