"use server";

import { parseCoordinates } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

/** Saves the salon's map location. An empty value clears it. */
export async function saveLocation(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const raw = String(form.get("coords") ?? "").trim();
  const coords = raw ? parseCoordinates(raw) : null;
  if (raw && !coords) return { error: "Enter coordinates like 28.6139, 77.2090 (latitude, longitude)." };
  const { error } = await supabase
    .from("businesses")
    .update({ latitude: coords ? Number(coords.lat.toFixed(6)) : null, longitude: coords ? Number(coords.lng.toFixed(6)) : null })
    .eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business/settings");
  revalidatePath(`/s/${business.slug}`);
  return { ok: true };
}
