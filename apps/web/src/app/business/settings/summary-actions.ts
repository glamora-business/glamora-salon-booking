"use server";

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
