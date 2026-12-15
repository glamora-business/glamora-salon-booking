"use server";

import { normalizeReferralCode } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ReferralState = { error?: string; ok?: boolean } | undefined;

/** Applies a friend's referral code to the signed-in account (the database checks every rule). */
export async function applyReferralCode(_prev: ReferralState, formData: FormData): Promise<ReferralState> {
  await requireUser("/account/rewards");
  const code = normalizeReferralCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "invalid" };
  const { data, error } = await (await createClient()).rpc("apply_referral_code", { p_code: code });
  if (error || data !== true) return { error: "invalid" };
  revalidatePath("/account/rewards");
  return { ok: true };
}
