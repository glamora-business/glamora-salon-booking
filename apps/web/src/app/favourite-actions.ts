"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Saves or removes a salon from the signed-in customer's favourites. */
export async function setFavourite(businessId: string, saved: boolean): Promise<{ error?: string }> {
  const user = await requireUser("/account/favourites");
  const db = await createClient();
  const res = saved
    ? await db.from("favourites").upsert({ user_id: user.id, business_id: businessId }, { onConflict: "user_id,business_id", ignoreDuplicates: true })
    : await db.from("favourites").delete().eq("user_id", user.id).eq("business_id", businessId);
  if (res.error) return { error: res.error.message };
  revalidatePath("/account/favourites");
  return {};
}
