"use server";

import { cleanGoogleReviewUrl, cleanOffer, clampWinBackDays, normalizeAudience } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

export async function saveWeeklySummary(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const { error } = await supabase.from("businesses").update({ weekly_summary: form.get("weekly_summary") === "on" }).eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business/settings");
  return { ok: true };
}

export async function saveReviewRequests(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const { error } = await supabase.from("businesses").update({ review_requests: form.get("review_requests") === "on" }).eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business/settings");
  return { ok: true };
}

export async function saveClientMessages(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const { error } = await supabase
    .from("businesses")
    .update({
      win_back_enabled: form.get("win_back_enabled") === "on",
      win_back_days: clampWinBackDays(form.get("win_back_days")),
      win_back_offer: cleanOffer(form.get("win_back_offer")),
      birthday_enabled: form.get("birthday_enabled") === "on",
      birthday_offer: cleanOffer(form.get("birthday_offer")),
    })
    .eq("id", business.id);
  if (error) return { error: "Could not save. If this keeps happening, contact support." };
  revalidatePath("/business/settings");
  return { ok: true };
}

export async function saveAudience(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const { error } = await supabase.from("businesses").update({ audience: normalizeAudience(form.get("audience")) }).eq("id", business.id);
  if (error) return { error: "Could not save. If this keeps happening, contact support." };
  revalidatePath("/business/settings");
  return { ok: true };
}

export async function saveGoogleReview(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const url = cleanGoogleReviewUrl(String(form.get("google_review_url") ?? ""));
  if (url === null) return { error: "Paste the full link from Google (it starts with https:// and is on google.com, g.page or maps.app.goo.gl)." };
  const { error } = await supabase.from("businesses").update({ google_review_url: url || null }).eq("id", business.id);
  if (error) return { error: "Could not save. If this keeps happening, contact support." };
  revalidatePath("/business/settings");
  revalidatePath(`/s/${business.slug}`);
  return { ok: true };
}
