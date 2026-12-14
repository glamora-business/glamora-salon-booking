"use server";

import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

/** Posts, edits or (with an empty text) removes the salon's public reply to a review. */
export async function replyToReview(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const id = String(form.get("review_id") ?? "");
  const reply = String(form.get("reply") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "Review not found." };
  if (reply.length > 1000) return { error: "Please keep the reply under 1000 characters." };
  const { error } = await supabase
    .from("reviews")
    .update({ owner_reply: reply || null })
    .eq("id", id)
    .eq("business_id", business.id);
  if (error) return { error: "Could not save the reply. Please try again." };
  revalidatePath("/business/reviews");
  revalidatePath(`/s/${business.slug}`);
  return { ok: true };
}
